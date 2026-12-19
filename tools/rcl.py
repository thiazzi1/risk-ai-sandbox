#!/usr/bin/env python3
"""Risk Compact Log (RCL v1) — zero-dependency Python codec, search, replay, and training-position exporter.

Exact wire-format parity with js/rcl.js. Spec & AI key: docs/RCL_KEY.md

CLI examples:
  python3 tools/rcl.py encode games.json logs.json -o archive.rcl.jsonl [--gz]
  python3 tools/rcl.py encode seer-logs-sw-caps.json -o archive.rcl.jsonl
  python3 tools/rcl.py search archive.rcl.jsonl --map sw --mode caps --result loss
  python3 tools/rcl.py decode archive.rcl.jsonl --id <game_id>
  python3 tools/rcl.py replay archive.rcl.jsonl --id <game_id> --turn 5
  python3 tools/rcl.py positions archive.rcl.jsonl --map ca --mode caps -o pos_ca.jsonl
  python3 tools/rcl.py stats archive.rcl.jsonl
"""
from __future__ import annotations

import argparse
import gzip
import json
import os
import re
import sys
from collections import Counter
from datetime import datetime, timezone
from typing import Any

VERSION = 1
REPO_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MAPS_DIR = os.path.join(REPO_ROOT, "maps")

SYM_TO_CODE = {"Infantry": "I", "Cavalry": "C", "Artillery": "A", "Wild": "W"}
CODE_TO_SYM = {v: k for k, v in SYM_TO_CODE.items()}
TRADE_SEQ = [4, 6, 8, 10, 12, 15]


def trade_val(k: int) -> int:
    return TRADE_SEQ[k] if k < len(TRADE_SEQ) else 15 + (k - 5) * 5


def trade_idx_for(tv: int) -> int:
    if tv in TRADE_SEQ:
        return TRADE_SEQ.index(tv)
    if tv >= 20 and (tv - 15) % 5 == 0:
        return 5 + (tv - 15) // 5
    return 0


def load_map_names(map_id: str, maps_dir: str = MAPS_DIR) -> list[str]:
    path = os.path.join(maps_dir, f"{map_id}.json")
    if not os.path.exists(path):
        raise FileNotFoundError(f"Map file not found: {path}")
    d = json.load(open(path, encoding="utf-8"))
    if "keys" in d and "name" in d:
        return [d["name"][k] for k in d["keys"]]
    if "nodes" in d:
        return [" ".join(v[2]) for v in d["nodes"].values()]
    if "names" in d:
        return list(d["names"])
    raise ValueError(f"Unrecognized map JSON schema in {path}")


def esc_text(s: str) -> str:
    return str(s).replace("\\", "\\\\").replace(";", "\\;").replace("\n", "\\n")


def unesc_text(s: str) -> str:
    out = []
    i = 0
    while i < len(s):
        if s[i] == "\\" and i + 1 < len(s):
            i += 1
            out.append("\n" if s[i] == "n" else s[i])
        else:
            out.append(s[i])
        i += 1
    return "".join(out)


def split_events(ev_str: str) -> list[str]:
    if not ev_str:
        return []
    out, cur, esc = [], [], False
    for ch in ev_str:
        if esc:
            cur.append("\\" + ch)
            esc = False
        elif ch == "\\":
            esc = True
        elif ch == ";":
            if cur:
                out.append("".join(cur))
                cur = []
        else:
            cur.append(ch)
    if esc:
        cur.append("\\")
    if cur:
        out.append("".join(cur))
    return out


def split_meta(tok: str) -> tuple[str, dict[str, Any] | None]:
    if not tok or tok[0] == "!":
        return tok, None
    at = tok.find("@")
    if at < 0:
        return tok, None
    meta: dict[str, Any] = {}
    for part in tok[at + 1 :].split(","):
        if not part:
            continue
        if "=" in part:
            k, v = part.split("=", 1)
            meta[k] = v
        else:
            meta[part] = True
    return tok[:at], meta


def fmt_meta(meta: dict[str, Any] | None) -> str:
    if not meta:
        return ""
    items = [f"{k}" if v is True else f"{k}={v}" for k, v in meta.items() if v is not None and v != ""]
    return ("@" + ",".join(items)) if items else ""


def short_bot(game: dict[str, Any] | None) -> str:
    if not game:
        return "Seer"
    if isinstance(game.get("b"), str):
        return game["b"]
    bot = game.get("bot") or {}
    v = bot.get("name") or bot.get("version") or "Seer"
    return str(v).split(" (")[0].removeprefix("Neural ").strip()


class SimState:
    def __init__(self, n: int, blizz: list[int]):
        self.N = n
        self.o = [-2] * n  # -2 unpicked, -1 blizzard, 0 You, 1 Bot
        self.t = [0] * n
        for b in blizz:
            if 0 <= b < n:
                self.o[b] = -1
        self.cards = [0, 0]
        self.trade_idx = 0
        self.cap = [-1, -1]
        self.turn = 0
        self.cur = -1
        self.initialized = False

    def snapshot(self) -> dict[str, Any]:
        return {
            "turn": self.turn,
            "cur": self.cur,
            "o": list(self.o),
            "t": list(self.t),
            "cards": list(self.cards),
            "tv": trade_val(self.trade_idx),
            "cap": list(self.cap),
        }

    def encode_board(self) -> str:
        arr = [
            str(self.t[i] if self.o[i] == 0 else (-self.t[i] if self.o[i] == 1 else 0))
            for i in range(self.N)
        ]
        tok = f"B {','.join(arr)}|{self.cards[0]},{self.cards[1]},{trade_val(self.trade_idx)}"
        if self.cap[0] >= 0 or self.cap[1] >= 0:
            tok += f"|{self.cap[0]},{self.cap[1]}"
        return tok

    def matches_board(self, pb: dict[str, Any]) -> bool:
        if not self.initialized:
            return False
        seen = [False] * self.N
        for idx, tr in pb["you"]:
            if self.o[idx] != 0 or self.t[idx] != tr:
                return False
            seen[idx] = True
        for idx, tr in pb["seer"]:
            if self.o[idx] != 1 or self.t[idx] != tr:
                return False
            seen[idx] = True
        for i in range(self.N):
            if not seen[i] and self.o[i] in (0, 1):
                return False
        if pb["cards"] is not None and self.cards != pb["cards"]:
            return False
        if pb["tv"] is not None and trade_val(self.trade_idx) != pb["tv"]:
            return False
        if pb["cap"] is not None and self.cap != pb["cap"]:
            return False
        return True

    def apply_parsed_board(self, pb: dict[str, Any]) -> None:
        self.o = [-1] * self.N
        self.t = [0] * self.N
        for idx, tr in pb["you"]:
            self.o[idx] = 0
            self.t[idx] = tr
        for idx, tr in pb["seer"]:
            self.o[idx] = 1
            self.t[idx] = tr
        if pb["cards"] is not None:
            self.cards = list(pb["cards"])
        if pb["tv"] is not None:
            self.trade_idx = trade_idx_for(pb["tv"])
        if pb["cap"] is not None:
            self.cap = list(pb["cap"])
        self.initialized = True

    def apply_token(self, tok: str) -> None:
        body, _ = split_meta(tok)
        if not body or body[0] in ("!", "v", "W", "u"):
            return
        c = body[0]
        if c == "T":
            m = re.match(r"^T(\d+)\s+([01])$", body)
            if m:
                self.turn, self.cur = int(m.group(1)), int(m.group(2))
            return
        if c == "B":
            parts = body[2:].split("|")
            nums = [int(x) for x in parts[0].split(",")]
            for i in range(min(self.N, len(nums))):
                v = nums[i]
                if v > 0:
                    self.o[i], self.t[i] = 0, v
                elif v < 0:
                    self.o[i], self.t[i] = 1, -v
                else:
                    self.o[i], self.t[i] = -1, 0
            if len(parts) > 1 and parts[1]:
                c0, c1, tv = [int(x) for x in parts[1].split(",")]
                self.cards = [c0, c1]
                self.trade_idx = trade_idx_for(tv)
            if len(parts) > 2 and parts[2]:
                self.cap = [int(x) for x in parts[2].split(",")]
            self.initialized = True
            return

        if len(body) < 2 or body[1] not in ("0", "1"):
            return
        p = int(body[1])
        if c == "d":
            m = re.match(r"^d[01]\*?\s+(\d+)$", body)
            if m:
                idx = int(m.group(1))
                self.o[idx], self.t[idx], self.initialized = p, 1, True
        elif c == "p":
            for pair in body[3:].split(","):
                idx, n = (int(x) for x in pair.split(":"))
                if 0 <= idx < self.N:
                    if self.o[idx] < 0:
                        self.o[idx], self.t[idx] = p, 1
                    self.t[idx] += n
        elif c == "c":
            idx = int(body[3:])
            if 0 <= idx < self.N:
                self.cap[p] = idx
        elif c == "r":
            for pair in body[3:].split(","):
                idx, n = (int(x) for x in pair.split("+"))
                if 0 <= idx < self.N:
                    self.t[idx] += n
        elif c in ("A", "S"):
            m = re.match(r"^[AS][01]\s+(\d+)>(\d+)\s+(\d+)v(\d+)([=x])(\d+)$", body)
            if m:
                f, w, res, rem = int(m.group(1)), int(m.group(2)), m.group(5), int(m.group(6))
                self.t[f] = 1
                if res == "=":
                    self.o[w], self.t[w] = p, rem
                else:
                    self.t[w] = rem
        elif c == "O":
            m = re.match(r"^O[01]\s+(\d+)>(\d+)\s+(\d+)v(\d+)>(\d+)v(\d+)$", body)
            if m:
                f, w, a2, d2 = int(m.group(1)), int(m.group(2)), int(m.group(5)), int(m.group(6))
                if d2 == 0:
                    self.o[w], self.t[w], self.t[f] = p, a2, 1
                else:
                    self.t[f], self.t[w] = a2 + 1, d2
                return
            m = re.match(r"^O0\s+(\d+)\s+([0-9-]+)v([0-9-]+)\s+(\d+)v(\d+)(?:=(\d+))?$", body)
            if m:
                w, d2 = int(m.group(1)), int(m.group(5))
                if m.group(6) is not None:
                    self.o[w], self.t[w] = 0, int(m.group(6))
                else:
                    self.t[w] = d2
        elif c == "m":
            m = re.match(r"^m[01]\s+(\d+)>(\d+)\s+(\d+)(?:/\d+)?:(\d+)$", body)
            if m:
                f, w, moved, left = int(m.group(1)), int(m.group(2)), int(m.group(3)), int(m.group(4))
                self.t[w], self.t[f] = moved, left
        elif c == "f":
            m = re.match(r"^f[01]\s+(\d+)>(\d+)\s+(\d+)$", body)
            if m:
                f, w, n = int(m.group(1)), int(m.group(2)), int(m.group(3))
                self.t[f] -= n
                self.t[w] += n
        elif c == "k":
            rest = body[3:]
            self.cards[p] = int(rest) if rest.isdigit() else self.cards[p] + 1
        elif c == "x":
            rest = body[3:]
            if rest != "-":
                m = re.match(r"^(?:[ICAW]{3}|\?)\+(\d+)(?:\+(\d+))?$", rest)
                if m:
                    self.cards[p] = max(0, self.cards[p] - 3)
                    self.trade_idx += 1
                    if m.group(2) is not None:
                        sp = int(m.group(2))
                        if 0 <= sp < self.N:
                            self.t[sp] += 2


def parse_board_line(line: str, by_name: dict[str, int]) -> dict[str, Any] | None:
    s = line.strip()
    if not s.startswith("Board."):
        return None
    m = re.search(r"Board\.\s*You:\s*([^.]*)\.\s*Seer:\s*([^.]*)\.", s)
    if not m:
        return None

    def parse_side(text: str):
        out = []
        for item in text.split(","):
            t = item.strip()
            if not t:
                continue
            mt = re.match(r"^(.+?)\s+(\d+)$", t)
            if not mt or mt.group(1) not in by_name:
                return None
            out.append((by_name[mt.group(1)], int(mt.group(2))))
        return out

    you = parse_side(m.group(1))
    seer = parse_side(m.group(2))
    if you is None or seer is None:
        return None
    cards = None
    mc = re.search(r"Cards:\s*you\s+(\d+),\s*Seer\s+(\d+)\.", s)
    if mc:
        cards = [int(mc.group(1)), int(mc.group(2))]
    tv = None
    mtv = re.search(r"Next trade\s+(\d+)\.", s)
    if mtv:
        tv = int(mtv.group(1))
    cap = None
    mcp = re.search(r"Capitals:\s*you\s+([^,]+),\s*Seer\s+([^.]+)\.", s)
    if mcp:
        c0, c1 = by_name.get(mcp.group(1).strip()), by_name.get(mcp.group(2).strip())
        if c0 is not None and c1 is not None:
            cap = [c0, c1]
    return {"you": you, "seer": seer, "cards": cards, "tv": tv, "cap": cap}


def parse_terr_pairs(text: str, sep_and: bool, by_name: dict[str, int]) -> list[tuple[int, int]] | None:
    parts = re.split(r"\s+and\s+|,\s*" if sep_and else r",\s*", text)
    out = []
    for part in parts:
        m = re.match(r"^(\d+)\s+on\s+(.+)$", part.strip())
        if not m or m.group(2).strip() not in by_name:
            return None
        out.append((by_name[m.group(2).strip()], int(m.group(1))))
    return out if out else None


_BOT_VERB_START = re.compile(
    r"^(?:picks|deploys|attacks|slow-rolls|rolls once|fortifies|moves|makes|earns|trades|holds|placed|looked ahead|sees)\b"
)
_BOT_PREFIX_RE = re.compile(
    r"^(?:[A-Za-z][A-Za-z0-9._ -]{0,36}?)\s+((?:picks|deploys|attacks|slow-rolls|rolls once|fortifies|moves|makes|earns|trades|holds|placed|looked ahead|sees)\b.*)$"
)


def strip_bot_prefix(body: str, bot_name: str) -> str:
    if _BOT_VERB_START.match(body):
        return body
    m = _BOT_PREFIX_RE.match(body)
    if m:
        return m.group(1)
    if bot_name and body.startswith(bot_name + " "):
        return body[len(bot_name) + 1 :]
    return body


def encode(game: dict[str, Any], raw_log: str, names: list[str], eval_map: dict[int, float] | None = None) -> dict[str, Any]:
    by_name = {nm: i for i, nm in enumerate(names)}
    N = len(names)
    bot = short_bot(game)

    bz: list[int] = []
    if isinstance(game.get("blizzardTerritories"), list):
        bz = [by_name[n] for n in game["blizzardTerritories"] if n in by_name]
    elif isinstance(game.get("bz"), list):
        bz = list(game["bz"])

    TURN_KEYS = ("tr", "inc", "bon", "cb", "ev", "sec", "nc", "fin")

    def merge_turn_meta(ti: int, patch: dict[str, Any]) -> None:
        if ti < 0 or ti >= len(evs) or not evs[ti].startswith("T"):
            return
        tbody, tmeta = split_meta(evs[ti])
        combined = dict(tmeta or {})
        combined.update(patch)
        ordered: dict[str, Any] = {}
        for k in TURN_KEYS:
            if k in combined and combined[k] is not None and combined[k] != "":
                ordered[k] = combined[k]
        for k, v in combined.items():
            if k not in TURN_KEYS and v is not None and v != "":
                ordered[k] = v
        evs[ti] = f"{tbody}{fmt_meta(ordered)}"

    sim = SimState(N, bz)
    evs: list[str] = []
    last_turn_idx = -1

    for raw in str(raw_log or "").splitlines():
        s = raw.strip()
        if not s or s in ("Play Seer Bot battle log", "Risk AI Sandbox battle log"):
            continue
        if s.startswith("Each capital gives its holder "):
            continue

        m = re.match(r"^TURN\s+(\d+),\s*(.+?)(?:\s+\(([^)]+)\))?$", s)
        if m:
            tn = int(m.group(1))
            p = 0 if m.group(2).strip() == "YOU" else 1
            meta: dict[str, Any] = {}
            if eval_map and tn in eval_map:
                meta["ev"] = eval_map[tn]
            if m.group(3):
                for part in m.group(3).split(","):
                    pt = part.strip()
                    if (sm := re.match(r"^(\d+)s$", pt)):
                        meta["sec"] = sm.group(1)
                    elif pt == "no card":
                        meta["nc"] = "1"
            tok = f"T{tn} {p}{fmt_meta(meta or None)}"
            sim.apply_token(tok)
            last_turn_idx = len(evs)
            evs.append(tok)
            continue

        if s.startswith("Board."):
            pb = parse_board_line(s, by_name)
            if pb is not None:
                if not sim.matches_board(pb):
                    sim.apply_parsed_board(pb)
                    evs.append(sim.encode_board())
                continue

        if (m := re.match(r"^Troops:\s*you\s+(\d+),\s*.+?\s+(\d+)\s*·\s*Income:\s*you\s*\+(\d+)(?:\s*\(\+(\d+)\s+bon\))?,\s*.+?\s*\+(\d+)(?:\s*\(\+(\d+)\s+bon\))?(?:\s*·\s*Eval:\s*.+?\s+([0-9.]+)%\s*\(you\s+[0-9.]+%\))?(?:\s*·\s*No-card:\s*you\s+(\d+),\s*.+?\s+(\d+))?$", s)):
            if last_turn_idx >= 0:
                patch: dict[str, Any] = {"tr": f"{m.group(1)}/{m.group(2)}", "inc": f"{m.group(3)}/{m.group(5)}"}
                if m.group(4) is not None or m.group(6) is not None:
                    patch["bon"] = f"{m.group(4) or '0'}/{m.group(6) or '0'}"
                if m.group(7) is not None:
                    patch["ev"] = m.group(7)
                if m.group(8) is not None and m.group(9) is not None:
                    patch["cb"] = f"{m.group(8)}/{m.group(9)}"
                merge_turn_meta(last_turn_idx, patch)
                continue

        if re.match(r"^(?:You move|.+\s+moves)\s+first\.", s):
            if not bz and "Blizzards on " in s:
                bm = re.search(r"Blizzards on\s+(.+)\.$", s)
                if bm:
                    bns = [by_name[x.strip()] for x in re.split(r"\s+and\s+|,\s*", bm.group(1)) if x.strip() in by_name]
                    if bns:
                        bz = bns
                        for b in bz:
                            if b < N:
                                sim.o[b] = -1
            continue

        if s == "You win by holding both capitals.":
            evs.append("W0 caps"); continue
        if s == "You win.":
            evs.append("W0 elim"); continue
        if s == "You claim victory.":
            evs.append("W0 claimed"); continue
        if s == "You resign.":
            evs.append("W1 resigned"); continue
        if re.match(r"^.+\s+wins by holding both capitals\.$", s):
            evs.append("W1 caps"); continue
        if re.match(r"^.+\s+wins\.$", s):
            evs.append("W1 elim"); continue

        p, body = -1, s
        if s.startswith("You: "):
            p, body = 0, s[5:]
        elif s.startswith("Seer: "):
            p, body = 1, strip_bot_prefix(s[6:], bot)

        if p >= 0:
            conf_val = None
            if (cm := re.search(r"\s*\[conf\s+(\d+)%\]$", body)):
                conf_val = cm.group(1)
                body = body[: cm.start()]

            if p == 1 and last_turn_idx >= 0 and (m := re.match(r"^sees a 100%\s+(capital win|elimination|chance to win)\s+this turn and goes for it\.$", body)):
                fin_code = "cap" if m.group(1) == "capital win" else "elim" if m.group(1) == "elimination" else "1"
                merge_turn_meta(last_turn_idx, {"fin": fin_code})
                continue

            tok = None
            if (m := re.match(r"^(?:pick|picks)\s+(.+)\.$", body)) and m.group(1) in by_name:
                tok = f"d{p} {by_name[m.group(1)]}"
            elif (m := re.match(r"^are given\s+(.+)\.$", body)) and m.group(1) in by_name:
                tok = f"d{p}* {by_name[m.group(1)]}"
            elif (m := re.match(r"^(?:place|placed)\s+(.+)\.$", body)):
                pairs = parse_terr_pairs(m.group(1), True, by_name)
                if pairs:
                    tok = f"p{p} " + ",".join(f"{i}:{n}" for i, n in pairs)
            elif (m := re.match(r"^Your\s+(\d+)\s+unplaced troops go on\s+(.+)\.$", body)) and m.group(2) in by_name:
                tok = f"p{p} {by_name[m.group(2)]}:{m.group(1)}@to=1"
            elif (m := re.match(r"^(?:make|makes)\s+(.+?)\s+(?:your|its) capital\.$", body)) and m.group(1) in by_name:
                tok = f"c{p} {by_name[m.group(1)]}"
            elif (m := re.match(r"^(?:deploy|deploys)\s+(.+)\.$", body)):
                pairs = parse_terr_pairs(m.group(1), False, by_name)
                if pairs:
                    tok = f"r{p} " + ",".join(f"{i}+{n}" for i, n in pairs)
            elif (m := re.match(r"^Your\s+(\d+)\s+undeployed troops go on\s+(.+)\.$", body)) and m.group(2) in by_name:
                tok = f"r{p} {by_name[m.group(2)]}+{m.group(1)}@to=1"
            elif (m := re.match(r"^(?:attack|attacks)\s+(.+?)\s+from\s+(.+?),\s*(\d+)\s+against\s+(\d+)(?:\s*\[(\d+)%\])?:\s*(?:you take it|takes it)\s+with\s+(\d+)\s+left\.$", body)):
                w, f = by_name.get(m.group(1)), by_name.get(m.group(2))
                if w is not None and f is not None:
                    tok = f"A{p} {f}>{w} {m.group(3)}v{m.group(4)}={m.group(6)}" + (f"@p={m.group(5)}" if m.group(5) is not None else "")
            elif (m := re.match(r"^(?:attack|attacks)\s+(.+?)\s+from\s+(.+?),\s*(\d+)\s+against\s+(\d+)(?:\s*\[(\d+)%\])?:\s*(?:the attack fails|fails),\s*and\s+(.+?)\s+holds with\s+(\d+)\.$", body)):
                w, f = by_name.get(m.group(1)), by_name.get(m.group(2))
                if w is not None and f is not None:
                    tok = f"A{p} {f}>{w} {m.group(3)}v{m.group(4)}x{m.group(7)}" + (f"@p={m.group(5)}" if m.group(5) is not None else "")
            elif (m := re.match(r"^slow-rolls\s+(.+?)\s+from\s+(.+?),\s*(\d+)\s+against\s+(\d+)\s+\(true dice,\s*(\d+)%\s+against Blitz\s+(\d+)%(?:;\s*once it was\s+(\d+)\s+against\s+(\d+),[^)]+)?\):\s*(.+)\.$", body)):
                w, f = by_name.get(m.group(1)), by_name.get(m.group(2))
                if w is not None and f is not None:
                    smeta = {"tp": m.group(5), "bp": m.group(6)}
                    if m.group(7):
                        smeta["sw"] = f"{m.group(7)}v{m.group(8)}"
                    if (mw := re.match(r"^takes it with\s+(\d+)\s+left$", m.group(9))):
                        tok = f"S{p} {f}>{w} {m.group(3)}v{m.group(4)}={mw.group(1)}{fmt_meta(smeta)}"
                    elif (mf := re.match(r"^fails,\s*and\s+.+?\s+holds with\s+(\d+)$", m.group(9))):
                        tok = f"S{p} {f}>{w} {m.group(3)}v{m.group(4)}x{mf.group(1)}{fmt_meta(smeta)}"
            elif (m := re.match(r"^rolls once on\s+(.+?)\s+from\s+(.+?),\s*(\d+)\s+against\s+(\d+):\s*now\s+(\d+)\s+against\s+(\d+)\.$", body)):
                w, f = by_name.get(m.group(1)), by_name.get(m.group(2))
                if w is not None and f is not None:
                    tok = f"O{p} {f}>{w} {m.group(3)}v{m.group(4)}>{m.group(5)}v{m.group(6)}"
            elif (m := re.match(r"^roll\s+([0-9-]+)\s+against\s+([0-9-]+)\s+at\s+(.+?):\s*[^()]+,\s*and take it with\s+(\d+)\s+left\.$", body)):
                w = by_name.get(m.group(3))
                if w is not None:
                    tok = f"O0 {w} {m.group(1)}v{m.group(2)} {m.group(4)}v0={m.group(4)}"
            elif (m := re.match(r"^roll\s+([0-9-]+)\s+against\s+([0-9-]+)\s+at\s+(.+?):[^(]+\((\d+)\s+against\s+(\d+)\)\.$", body)):
                w = by_name.get(m.group(3))
                if w is not None:
                    tok = f"O0 {w} {m.group(1)}v{m.group(2)} {m.group(4)}v{m.group(5)}"
            elif (m := re.match(r"^move\s+(\d+)\s+of\s+(\d+)\s+into\s+(.+?),\s*leaving\s+(\d+)\s+on\s+(.+)\.$", body)):
                w, f = by_name.get(m.group(3)), by_name.get(m.group(5))
                if w is not None and f is not None:
                    tok = f"m{p} {f}>{w} {m.group(1)}/{m.group(2)}:{m.group(4)}"
            elif (m := re.match(r"^moves\s+(\d+)\s+into\s+(.+?),\s*leaving\s+(\d+)\s+on\s+(.+)\.$", body)):
                w, f = by_name.get(m.group(2)), by_name.get(m.group(4))
                if w is not None and f is not None:
                    tok = f"m{p} {f}>{w} {m.group(1)}:{m.group(3)}"
            elif (m := re.match(r"^(?:fortify|fortifies)\s+(\d+)\s+from\s+(.+?)\s+to\s+(.+?)(?:\s+\(eval\s+([0-9.]+)%\s*(?:→|->)\s*([0-9.]+)%\))?\.$", body)):
                f, w = by_name.get(m.group(2)), by_name.get(m.group(3))
                if f is not None and w is not None:
                    tok = f"f{p} {f}>{w} {m.group(1)}" + (f"@ev={m.group(4)}>{m.group(5)}" if m.group(4) is not None else "")
            elif body == "earn a card: Wild.":
                tok = "k0 W"
            elif (m := re.match(r"^earn a card:\s*(Infantry|Cavalry|Artillery),\s*(.+)\.$", body)) and m.group(2) in by_name:
                tok = f"k0 {SYM_TO_CODE[m.group(1)]}{by_name[m.group(2)]}"
            elif (m := re.match(r"^earns a card\.\s*It holds\s+(\d+)\.$", body)):
                tok = f"k1 {m.group(1)}"
            elif (m := re.match(r"^(?:trade|trades) in\s+([A-Za-z]+),\s*([A-Za-z]+),\s*([A-Za-z]+)\s+for\s+(\d+)\s+troops(?:,\s*with 2 more on\s+(.+))?\.$", body)):
                sc = "".join(SYM_TO_CODE.get(m.group(k), "?") for k in (1, 2, 3))
                sp = by_name.get(m.group(5)) if m.group(5) else None
                if not m.group(5) or sp is not None:
                    tok = f"x{p} {sc}+{m.group(4)}" + (f"+{sp}" if sp is not None else "")
            elif (m := re.match(r"^Your cards are traded in for\s+(\d+)\s+troops(?:,\s*with 2 more on\s+(.+))?\.$", body)):
                sp = by_name.get(m.group(2)) if m.group(2) else None
                if not m.group(2) or sp is not None:
                    tok = f"x0 ?+{m.group(1)}" + (f"+{sp}" if sp is not None else "") + "@to=1"
            elif body == "holds its cards instead of trading.":
                tok = "x1 -"
            elif (m := re.match(r"^undo your\s+(.+)\.$", body)):
                tok = f"u{p} {esc_text(m.group(1))}"

            if tok:
                if conf_val is not None:
                    tbody, tmeta = split_meta(tok)
                    m2 = dict(tmeta or {})
                    m2["conf"] = conf_val
                    tok = f"{tbody}{fmt_meta(m2)}"
                sim.apply_token(tok)
                evs.append(tok)
            else:
                evs.append(f"!{p} {esc_text(body)}")
            continue

        evs.append(f"!- {esc_text(s)}")

    rec: dict[str, Any] = {
        "v": VERSION,
        "id": game.get("id", ""),
        "ts": game.get("started", ""),
        "m": game.get("map", "sw"),
        "md": "caps" if game.get("mode") == "capitals" else "dom",
        "b": bot,
        "fm": 1 if game.get("firstMover") == "seer" else 0,
        "r": game.get("result", "na"),
        "tn": game.get("turns") or sim.turn or 0,
        "bz": bz,
    }
    ended_by = game.get("endedBy")
    if ended_by:
        rec["by"] = "elim" if ended_by == "elimination" else "caps" if ended_by == "capitals" else ended_by
    if game.get("updated") and rec["r"] == "na":
        rec["u"] = game["updated"]
    if sim.cap[0] >= 0 or sim.cap[1] >= 0:
        rec["cp"] = list(sim.cap)
    elif isinstance(game.get("capitals"), dict):
        c0 = by_name.get(game["capitals"].get("you", ""))
        c1 = by_name.get(game["capitals"].get("seer", ""))
        if c0 is not None and c1 is not None:
            rec["cp"] = [c0, c1]
    sc = game.get("score")
    if isinstance(sc, dict) and sc.get("you") and sc.get("seer"):
        rec["sc"] = [[sc["you"]["territories"], sc["you"]["troops"]], [sc["seer"]["territories"], sc["seer"]["troops"]]]
    st = game.get("settings")
    if isinstance(st, dict):
        opt = {}
        if st.get("selection") and st["selection"] != "draft":
            opt["sel"] = st["selection"]
        if st.get("timer") and st["timer"] != "off":
            opt["tm"] = st["timer"]
        if st.get("firstChoice") and st["firstChoice"] != "alt":
            opt["fc"] = st["firstChoice"]
        if opt:
            rec["opt"] = opt
    if game.get("flags"):
        rec["ext"] = {"flags": game["flags"]}
    rec["ev"] = ";".join(evs)
    return rec


def format_board(sim: SimState, names: list[str], is_caps: bool) -> str:
    def side(p: int) -> str:
        idx = [i for i in range(sim.N) if sim.o[i] == p]
        idx.sort(key=lambda i: (-sim.t[i], i))
        return ", ".join(f"{names[i] if i < len(names) else f'#{i}'} {sim.t[i]}" for i in idx)

    s = f"  Board. You: {side(0)}. Seer: {side(1)}. Cards: you {sim.cards[0]}, Seer {sim.cards[1]}. Next trade {trade_val(sim.trade_idx)}."
    if is_caps and sim.cap[0] >= 0 and sim.cap[1] >= 0:
        c0 = names[sim.cap[0]] if sim.cap[0] < len(names) else f"#{sim.cap[0]}"
        c1 = names[sim.cap[1]] if sim.cap[1] < len(names) else f"#{sim.cap[1]}"
        s += f" Capitals: you {c0}, Seer {c1}."
    return s


def decode(rec: dict[str, Any], names: list[str]) -> str:
    nm = lambda i: names[i] if 0 <= i < len(names) else f"#{i}"
    bot = rec.get("b", "Seer")
    is_caps = rec.get("md") == "caps"
    sim = SimState(len(names), rec.get("bz") or [])
    out = ["Risk AI Sandbox battle log"]

    first_line = "You move first." if rec.get("fm", 0) == 0 else f"{bot} moves first."
    if rec.get("bz"):
        first_line += " Blizzards on " + " and ".join(nm(i) for i in rec["bz"]) + "."
    out.append(first_line)

    bot_pre = "Seer: " if bot in ("Seer", "Seer Bot") else f"Seer: {bot} "

    def fmt_turn_stat(meta: dict[str, Any] | None) -> str | None:
        if not meta or not any(k in meta for k in ("tr", "inc", "ev", "cb")):
            return None
        parts = []
        if "tr" in meta:
            a, b = str(meta["tr"]).split("/")
            parts.append(f"Troops: you {a}, {bot} {b}")
        if "inc" in meta:
            a, b = str(meta["inc"]).split("/")
            ba, bb = str(meta["bon"]).split("/") if "bon" in meta else ("0", "0")
            a_bon = f" (+{ba} bon)" if int(ba) else ""
            b_bon = f" (+{bb} bon)" if int(bb) else ""
            parts.append(f"Income: you +{a}{a_bon}, {bot} +{b}{b_bon}")
        if "ev" in meta:
            ev = float(meta["ev"])
            y_ev = round(100.0 - ev, 1)
            y_s = f"{y_ev:g}" if y_ev == int(y_ev) else f"{y_ev:.1f}"
            parts.append(f"Eval: {bot} {meta['ev']}% (you {y_s}%)")
        if "cb" in meta:
            a, b = str(meta["cb"]).split("/")
            parts.append(f"No-card: you {a}, {bot} {b}")
        return " · ".join(parts)

    def fmt_turn_fin(meta: dict[str, Any] | None) -> str | None:
        if not meta or "fin" not in meta:
            return None
        f = meta["fin"]
        lbl = "capital win" if f == "cap" else "elimination" if f == "elim" else "chance to win"
        return f"{bot_pre}sees a 100% {lbl} this turn and goes for it."

    tokens = split_events(rec.get("ev", ""))
    pending_board = False
    pending_post: list[str] = []

    def flush_post() -> None:
        if pending_post:
            out.extend(pending_post)
            pending_post.clear()

    for ti, tok in enumerate(tokens):
        body, meta = split_meta(tok)
        if not body:
            continue
        c = body[0]
        if c == "T":
            flush_post()
            m = re.match(r"^T(\d+)\s+([01])$", body)
            if m:
                sim.apply_token(tok)
                tps = []
                if meta and "sec" in meta:
                    tps.append(f"{meta['sec']}s")
                if meta and meta.get("nc"):
                    tps.append("no card")
                tsuf = f" ({', '.join(tps)})" if tps else ""
                out.extend(["", f"TURN {m.group(1)}, {'YOU' if m.group(2) == '0' else bot.upper()}{tsuf}"])
                post = []
                stat_line = fmt_turn_stat(meta)
                if stat_line:
                    post.append(stat_line)
                fin_line = fmt_turn_fin(meta)
                if fin_line:
                    post.append(fin_line)
                if ti + 1 < len(tokens) and tokens[ti + 1].startswith("B"):
                    pending_board = True
                    pending_post = post
                else:
                    if sim.initialized:
                        out.append(format_board(sim, names, is_caps))
                    if post:
                        out.extend(post)
            continue
        if c == "B":
            sim.apply_token(tok)
            if pending_board or ti == len(tokens) - 1:
                out.append(format_board(sim, names, is_caps))
                flush_post()
                pending_board = False
            continue
        flush_post()
        pending_board = False

        if c == "!":
            who, txt = body[1], unesc_text(body[3:])
            out.append(f"You: {txt}" if who == "0" else f"Seer: {txt}" if who == "1" else txt)
            continue
        if c == "v":
            out.append(f"Eval: {body[2:]}%")
            continue
        if c == "W":
            m = re.match(r"^W([01])\s+(\S+)$", body)
            if m:
                p, how = int(m.group(1)), m.group(2)
                if how == "claimed":
                    out.append("You claim victory.")
                elif how == "resigned":
                    out.append("You resign.")
                else:
                    who = "You win" if p == 0 else f"{bot} wins"
                    out.append(who + (" by holding both capitals." if how == "caps" else "."))
            continue

        p = 0 if body[1] == "0" else 1
        pre = "You: " if p == 0 else bot_pre
        line = None

        if c == "d" and (m := re.match(r"^d[01](\*?)\s+(\d+)$", body)):
            idx = int(m.group(2))
            line = (f"You: are given {nm(idx)}." if m.group(1) else f"You: pick {nm(idx)}.") if p == 0 else f"{pre}picks {nm(idx)}."
        elif c == "p":
            pairs = [tuple(int(x) for x in pair.split(":")) for pair in body[3:].split(",")]
            if meta and meta.get("to"):
                line = f"You: Your {pairs[0][1]} unplaced troops go on {nm(pairs[0][0])}."
            else:
                sep = ", " if p == 0 else " and "
                line = ("You: place " if p == 0 else f"{pre}placed ") + sep.join(f"{n} on {nm(i)}" for i, n in pairs) + "."
        elif c == "c":
            idx = int(body[3:])
            line = f"You: make {nm(idx)} your capital." if p == 0 else f"{pre}makes {nm(idx)} its capital."
        elif c == "r":
            pairs = [tuple(int(x) for x in pair.split("+")) for pair in body[3:].split(",")]
            if meta and meta.get("to"):
                line = f"You: Your {pairs[0][1]} undeployed troops go on {nm(pairs[0][0])}."
            else:
                line = ("You: deploy " if p == 0 else f"{pre}deploys ") + ", ".join(f"{n} on {nm(i)}" for i, n in pairs) + "."
        elif c == "A" and (m := re.match(r"^A[01]\s+(\d+)>(\d+)\s+(\d+)v(\d+)([=x])(\d+)$", body)):
            f, w, a, d, won, rem = int(m.group(1)), int(m.group(2)), m.group(3), m.group(4), m.group(5) == "=", m.group(6)
            odds = f" [{meta['p']}%]" if (meta and "p" in meta) else ""
            if p == 0:
                line = f"You: attack {nm(w)} from {nm(f)}, {a} against {d}{odds}" + (f": you take it with {rem} left." if won else f": the attack fails, and {nm(w)} holds with {rem}.")
            else:
                line = f"{pre}attacks {nm(w)} from {nm(f)}, {a} against {d}{odds}" + (f": takes it with {rem} left." if won else f": fails, and {nm(w)} holds with {rem}.")
        elif c == "S" and (m := re.match(r"^S[01]\s+(\d+)>(\d+)\s+(\d+)v(\d+)([=x])(\d+)$", body)):
            f, w, a, d, won, rem = int(m.group(1)), int(m.group(2)), m.group(3), m.group(4), m.group(5) == "=", m.group(6)
            paren = ""
            if meta and "tp" in meta and "bp" in meta:
                paren = f" (true dice, {meta['tp']}% against Blitz {meta['bp']}%"
                if "sw" in meta:
                    sa, sd = meta["sw"].split("v")
                    paren += f"; once it was {sa} against {sd}, Blitz gave the better chance, so it blitzed the rest"
                paren += ")"
            line = f"{pre}slow-rolls {nm(w)} from {nm(f)}, {a} against {d}{paren}" + (f": takes it with {rem} left." if won else f": fails, and {nm(w)} holds with {rem}.")
        elif c == "O":
            if (m := re.match(r"^O[01]\s+(\d+)>(\d+)\s+(\d+)v(\d+)>(\d+)v(\d+)$", body)):
                line = f"{pre}rolls once on {nm(int(m.group(2)))} from {nm(int(m.group(1)))}, {m.group(3)} against {m.group(4)}: now {m.group(5)} against {m.group(6)}."
            elif (m := re.match(r"^O0\s+(\d+)\s+([0-9-]+)v([0-9-]+)\s+(\d+)v(\d+)(?:=(\d+))?$", body)):
                w = int(m.group(1))
                if m.group(6) is not None:
                    line = f"You: roll {m.group(2)} against {m.group(3)} at {nm(w)}, and take it with {m.group(6)} left."
                else:
                    line = f"You: roll {m.group(2)} against {m.group(3)} at {nm(w)} ({m.group(4)} against {m.group(5)})."
        elif c == "m":
            if (m := re.match(r"^m0\s+(\d+)>(\d+)\s+(\d+)/(\d+):(\d+)$", body)):
                line = f"You: move {m.group(3)} of {m.group(4)} into {nm(int(m.group(2)))}, leaving {m.group(5)} on {nm(int(m.group(1)))}."
            elif (m := re.match(r"^m[01]\s+(\d+)>(\d+)\s+(\d+):(\d+)$", body)):
                line = ("You: move " if p == 0 else f"{pre}moves ") + f"{m.group(3)} into {nm(int(m.group(2)))}, leaving {m.group(4)} on {nm(int(m.group(1)))}."
        elif c == "f" and (m := re.match(r"^f[01]\s+(\d+)>(\d+)\s+(\d+)$", body)):
            ev_note = ""
            if meta and "ev" in meta and ">" in str(meta["ev"]):
                ea, eb = str(meta["ev"]).split(">", 1)
                ev_note = f" (eval {ea}% → {eb}%)"
            line = ("You: fortify " if p == 0 else f"{pre}fortifies ") + f"{m.group(3)} from {nm(int(m.group(1)))} to {nm(int(m.group(2)))}{ev_note}."
        elif c == "k":
            rest = body[3:]
            if p == 1 and rest.isdigit():
                line = f"{pre}earns a card. It holds {rest}."
            elif rest == "W":
                line = "You: earn a card: Wild."
            elif re.match(r"^[ICA]\d+$", rest):
                line = f"You: earn a card: {CODE_TO_SYM[rest[0]]}, {nm(int(rest[1:]))}."
        elif c == "x":
            rest = body[3:]
            if rest == "-":
                line = f"{pre}holds its cards instead of trading."
            elif (m := re.match(r"^([ICAW]{3}|\?)\+(\d+)(?:\+(\d+))?$", rest)):
                sp = f", with 2 more on {nm(int(m.group(3)))}" if m.group(3) is not None else ""
                if m.group(1) == "?":
                    line = f"You: Your cards are traded in for {m.group(2)} troops{sp}."
                else:
                    syms = ", ".join(CODE_TO_SYM.get(ch, ch) for ch in m.group(1))
                    line = ("You: trade in " if p == 0 else f"{pre}trades in ") + f"{syms} for {m.group(2)} troops{sp}."
        elif c == "u":
            line = f"You: undo your {unesc_text(body[3:])}."

        sim.apply_token(tok)
        if line:
            if meta and "conf" in meta:
                line += f" [conf {meta['conf']}%]"
            out.append(line)

    flush_post()
    return "\n".join(out)


def replay(rec: dict[str, Any], names: list[str], turns_only: bool = True) -> list[dict[str, Any]]:
    sim = SimState(len(names), rec.get("bz") or [])
    tokens = split_events(rec.get("ev", ""))
    frames = []
    i = 0
    while i < len(tokens):
        tok = tokens[i]
        body, meta = split_meta(tok)
        sim.apply_token(tok)
        if turns_only:
            if body.startswith("T"):
                if i + 1 < len(tokens) and tokens[i + 1].startswith("B"):
                    i += 1
                    sim.apply_token(tokens[i])
                frames.append({"idx": i, "tok": tok, "meta": meta, **sim.snapshot()})
        else:
            frames.append({"idx": i, "tok": tok, "meta": meta, **sim.snapshot()})
        i += 1
    return frames


def file_header(extra: dict[str, Any] | None = None) -> dict[str, Any]:
    hdr = {
        "_rcl": VERSION,
        "exported": datetime.now(timezone.utc).isoformat().replace("+00:00", "Z"),
        "spec": "docs/RCL_KEY.md",
        "key": {
            "p": "0=You,1=Bot,-=Sys",
            "ev": "T=turn,B=boardSync(+You/-Bot/0Bliz|c0,c1,tv[|cp0,cp1]),d=draft,p=place,c=cap,r=deploy,A=blitz(=rem win/xrem fail),S=slowRoll,O=oneRoll,m=moveIn,f=fortify,k=card,x=trade(-=hold),u=undo,v=eval,W=win,!=note",
            "ext": "@k=v optional per-event metadata (T:@tr,@inc,@bon,@cb,@ev,@sec,@nc=1,@fin=cap|elim; A:@p=blitz%,@conf; f:@ev=pre>post,@conf; S:@tp,@bp,@sw)",
        },
    }
    if extra:
        hdr.update(extra)
    return hdr


def open_text(path: str, mode: str = "rt"):
    return gzip.open(path, mode, encoding="utf-8") if path.endswith(".gz") else open(path, mode, encoding="utf-8")


def load_rcl_file(path: str) -> tuple[dict[str, Any] | None, list[dict[str, Any]]]:
    hdr, games = None, []
    with open_text(path, "rt") as f:
        for ln in f:
            s = ln.strip()
            if not s:
                continue
            obj = json.loads(s)
            if "_rcl" in obj:
                hdr = obj
            elif "v" in obj:
                games.append(obj)
    return hdr, games


def save_rcl_file(path: str, records: list[dict[str, Any]], extra: dict[str, Any] | None = None) -> None:
    with open_text(path, "wt") as f:
        f.write(json.dumps(file_header(extra), separators=(",", ":")) + "\n")
        for r in records:
            f.write(json.dumps(r, separators=(",", ":")) + "\n")


def cmd_encode(args: argparse.Namespace) -> None:
    map_cache: dict[str, list[str]] = {}

    def names_for(mid: str) -> list[str]:
        if mid not in map_cache:
            map_cache[mid] = load_map_names(mid, args.maps_dir)
        return map_cache[mid]

    pairs: list[tuple[dict[str, Any], str]] = []
    if len(args.inputs) == 2:
        gdoc = json.load(open(args.inputs[0], encoding="utf-8"))
        ldoc = json.load(open(args.inputs[1], encoding="utf-8"))
        glist = list(gdoc.values()) if isinstance(gdoc, dict) else gdoc
        for g in glist:
            lv = ldoc.get(g["id"], {}) if isinstance(ldoc, dict) else {}
            pairs.append((g, lv.get("log", "") if isinstance(lv, dict) else str(lv)))
    elif len(args.inputs) == 1:
        doc = json.load(open(args.inputs[0], encoding="utf-8"))
        for g in doc.get("games", []):
            pairs.append((g, g.get("log", "")))
    else:
        raise SystemExit("encode expects either <seer-logs.json> or <games.json> <logs.json>")

    records = [encode(g, log_txt, names_for(g.get("map", "sw"))) for g, log_txt in pairs]
    records.sort(key=lambda r: r.get("ts", ""))
    used_maps = sorted({r["m"] for r in records if r.get("m") in map_cache})
    out = args.out
    if not args.plain and not out.endswith(".gz"):
        out += ".gz"
    save_rcl_file(out, records, extra={"maps": {m: map_cache[m] for m in used_maps}})
    raw_bytes = sum(os.path.getsize(p) for p in args.inputs)
    out_bytes = os.path.getsize(out)
    print(f"Encoded {len(records)} games: {raw_bytes:,} B -> {out_bytes:,} B ({raw_bytes / max(1, out_bytes):.2f}x smaller) -> {out}")


def _resolve_names(mid: str, hdr: dict[str, Any] | None, maps_dir: str) -> list[str]:
    if hdr and isinstance(hdr.get("maps"), dict) and mid in hdr["maps"]:
        return list(hdr["maps"][mid])
    return load_map_names(mid, maps_dir)


def cmd_search(args: argparse.Namespace) -> None:
    _, games = load_rcl_file(args.file)
    matched = []
    for g in games:
        if args.id and args.id not in g.get("id", ""):
            continue
        if args.map and g.get("m") != args.map:
            continue
        if args.mode and g.get("md") != args.mode:
            continue
        if args.bot and args.bot.lower() not in g.get("b", "").lower():
            continue
        if args.result and g.get("r") != args.result:
            continue
        if args.min_turns and g.get("tn", 0) < args.min_turns:
            continue
        matched.append(g)
    print(f"Matched {len(matched)} / {len(games)} games:")
    for g in matched[: args.limit]:
        ts = g.get("ts", "")[:16].replace("T", " ")
        print(f"  {g['id']:18s} {ts}  {g['m']:2s} {g['md']:4s}  {g['b']:14s}  {g['r']:4s} ({g.get('by','-'):8s})  {g.get('tn',0):3d}t  bz={g.get('bz',[])}")


def cmd_decode(args: argparse.Namespace) -> None:
    hdr, games = load_rcl_file(args.file)
    g = next((x for x in games if x.get("id") == args.id), None)
    if not g:
        raise SystemExit(f"Game ID not found: {args.id}")
    names = _resolve_names(g["m"], hdr, args.maps_dir)
    print(decode(g, names))


def cmd_replay(args: argparse.Namespace) -> None:
    hdr, games = load_rcl_file(args.file)
    g = next((x for x in games if x.get("id") == args.id), None)
    if not g:
        raise SystemExit(f"Game ID not found: {args.id}")
    names = _resolve_names(g["m"], hdr, args.maps_dir)
    frames = replay(g, names, turns_only=not args.all_steps)
    if args.turn is not None:
        frames = [fr for fr in frames if fr["turn"] == args.turn]
    for fr in frames:
        you_tr = sum(fr["t"][i] for i, o in enumerate(fr["o"]) if o == 0)
        bot_tr = sum(fr["t"][i] for i, o in enumerate(fr["o"]) if o == 1)
        you_n = sum(1 for o in fr["o"] if o == 0)
        bot_n = sum(1 for o in fr["o"] if o == 1)
        meta = fr.get("meta") or {}
        extra = ""
        if "inc" in meta:
            extra += f" inc={meta['inc']}"
        if "bon" in meta:
            extra += f" bon={meta['bon']}"
        if "ev" in meta:
            extra += f" ev={meta['ev']}%"
        if "cb" in meta:
            extra += f" cb={meta['cb']}"
        if "sec" in meta:
            extra += f" {meta['sec']}s"
        if meta.get("nc"):
            extra += " nc"
        if "fin" in meta:
            extra += f" fin={meta['fin']}"
        print(f"T{fr['turn']:2d} cur={fr['cur']} | You {you_n}t/{you_tr}tr vs Bot {bot_n}t/{bot_tr}tr{extra} | cards={fr['cards']} tv={fr['tv']} cap={fr['cap']} | {fr['tok']}")


def cmd_positions(args: argparse.Namespace) -> None:
    hdr, games = load_rcl_file(args.file)
    map_cache: dict[str, list[str]] = {}
    count = 0
    with open(args.out, "w", encoding="utf-8") as f:
        for g in games:
            if args.map and g.get("m") != args.map:
                continue
            if args.mode and g.get("md") != args.mode:
                continue
            mid = g["m"]
            if mid not in map_cache:
                map_cache[mid] = _resolve_names(mid, hdr, args.maps_dir)
            for fr in replay(g, map_cache[mid], turns_only=True):
                row = {
                    "g": g["id"],
                    "map": mid,
                    "mode": g["md"],
                    "turn": fr["turn"] - 1,  # 0-based turn index for selfplay.py --pos-file
                    "p": fr["cur"],
                    "first": g.get("fm", 0),
                    "o": fr["o"],
                    "t": fr["t"],
                    "cp": fr["cap"],
                    "cards": fr["cards"],
                    "tv": fr["tv"],
                }
                meta = fr.get("meta") or {}
                if "inc" in meta and "/" in str(meta["inc"]):
                    row["inc"] = [int(x) for x in str(meta["inc"]).split("/", 1)]
                if "bon" in meta and "/" in str(meta["bon"]):
                    row["bon"] = [int(x) for x in str(meta["bon"]).split("/", 1)]
                if "cb" in meta and "/" in str(meta["cb"]):
                    row["cb"] = [int(x) for x in str(meta["cb"]).split("/", 1)]
                if "ev" in meta:
                    row["ev"] = float(meta["ev"])
                if "sec" in meta:
                    row["sec"] = int(meta["sec"])
                if meta.get("nc"):
                    row["nc"] = True
                if "fin" in meta:
                    row["fin"] = meta["fin"]
                f.write(json.dumps(row, separators=(",", ":")) + "\n")
                count += 1
    print(f"Exported {count} turn-start positions -> {args.out}")


def cmd_stats(args: argparse.Namespace) -> None:
    _, games = load_rcl_file(args.file)
    size = os.path.getsize(args.file)
    maps = Counter(g.get("m") for g in games)
    modes = Counter(g.get("md") for g in games)
    res = Counter(g.get("r") for g in games)
    ev_counts = Counter()
    for g in games:
        for tok in split_events(g.get("ev", "")):
            ev_counts[tok[0]] += 1
    print(f"File: {args.file} ({size:,} B, {len(games)} games, {size / max(1, len(games)):.0f} B/game)")
    print(f"Maps: {dict(maps)} | Modes: {dict(modes)} | Results: {dict(res)}")
    print(f"Event tokens ({sum(ev_counts.values()):,} total): {dict(ev_counts.most_common())}")


def main() -> None:
    ap = argparse.ArgumentParser(description="Risk Compact Log (RCL v1) CLI")
    ap.add_argument("--maps-dir", default=MAPS_DIR, help="directory containing maps/<id>.json")
    sub = ap.add_subparsers(dest="cmd", required=True)

    p = sub.add_parser("encode", help="encode games/logs JSON into .rcl.jsonl.gz (or plain .rcl.jsonl with --plain)")
    p.add_argument("inputs", nargs="+")
    p.add_argument("-o", "--out", required=True)
    p.add_argument("--gz", action="store_true", help="gzip output (default)")
    p.add_argument("--plain", action="store_true", help="write uncompressed plain-text .rcl.jsonl")
    p.set_defaults(fn=cmd_encode)

    p = sub.add_parser("search", help="search games in an .rcl.jsonl archive")
    p.add_argument("file")
    p.add_argument("--id"); p.add_argument("--map"); p.add_argument("--mode")
    p.add_argument("--bot"); p.add_argument("--result"); p.add_argument("--min-turns", type=int)
    p.add_argument("--limit", type=int, default=30)
    p.set_defaults(fn=cmd_search)

    p = sub.add_parser("decode", help="decode one game to human-readable text")
    p.add_argument("file")
    p.add_argument("--id", required=True)
    p.set_defaults(fn=cmd_decode)

    p = sub.add_parser("replay", help="step through exact board states of one game")
    p.add_argument("file")
    p.add_argument("--id", required=True)
    p.add_argument("--turn", type=int)
    p.add_argument("--all-steps", action="store_true")
    p.set_defaults(fn=cmd_replay)

    p = sub.add_parser("positions", help="export turn-start positions for selfplay.py --pos-file")
    p.add_argument("file")
    p.add_argument("--map"); p.add_argument("--mode")
    p.add_argument("-o", "--out", required=True)
    p.set_defaults(fn=cmd_positions)

    p = sub.add_parser("stats", help="show archive statistics")
    p.add_argument("file")
    p.set_defaults(fn=cmd_stats)

    args = ap.parse_args()
    args.fn(args)


if __name__ == "__main__":
    main()
