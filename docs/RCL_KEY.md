# Risk Compact Log (`RCL v1`) — AI & Developer Key

**Risk Compact Log (RCL v1)** is the compact storage and export format used by **Risk AI Sandbox** (`js/rcl.js` and `tools/rcl.py`).

- **Live UI:** stays 100% human-readable while playing.
- **Storage & exports:** stored in the browser as compact RCL v1 (`~6.2×` smaller, ~`1.5 KB/game`) and exported by default as gzipped **`.rcl.jsonl.gz`** (`~28×` smaller, ~`336 B/game`; falls back to plain `.rcl.jsonl` if clipboard-copied). Every `tools/rcl.py` command reads both `.rcl.jsonl.gz` and plain `.rcl.jsonl` automatically.

---

## 1. File Format (`.rcl.jsonl`)

Line-delimited JSON (**1 line per game**):
- **Line 1 (self-describing header):** `{"_rcl":1,"exported":"...","spec":"docs/RCL_KEY.md","key":{...},"maps":{"sw":["Canada",...],...}}` — includes the full event key **and** the ordered territory name list for every map in the file, so any export is 100% standalone even without the repo.
- **Lines 2..N (one game per line):** compact JSON object with scannable metadata + `;`-delimited event stream `ev`.

### Game Record Fields
| Key | Type | Meaning |
|---|---|---|
| `v` | `1` | RCL format version |
| `id` | string | Unique game ID |
| `ts` | ISO string | Start timestamp (`u` optional updated timestamp when `r == "na"`) |
| `m` | string | Map ID (`sw`, `br`, `ca`, `fr`, `sm`, `mi`, `mr`, or any future `maps/<id>.json`) |
| `md` | `"caps"` \| `"dom"` | Game mode (Capital Conquest or World Domination) |
| `b` | string | Short opponent bot name (e.g. `"Caps Castle 2"`, `"Caps Untrained"`; before 24 Dec 2026 `"Kappa CA2"`, `"Seer C1"`) |
| `fm` | `0` \| `1` | First mover (`0` = You/Blue, `1` = Bot/Red) |
| `r` | `"win"` \| `"loss"` \| `"na"` | Result from human's POV |
| `by` | string | Optional ending reason: `"elim"`, `"caps"`, `"claimed"`, `"resigned"` |
| `tn` | int | Turns played |
| `bz` | `int[]` | Blizzard territory indices (`0..N-1` from `maps/<m>.json`) |
| `cp` | `[int, int]` | Optional capitals `[youCapIdx, botCapIdx]` |
| `sc` | `[[t0,tr0],[t1,tr1]]` | Optional final score `[[youTerrs, youTroops], [botTerrs, botTroops]]` |
| `opt` | object | Optional non-default settings (`sel`, `tm`, `fc`) |
| `ext` | object | Optional forward-compatible game metadata (flags, switches, notes, etc.) |
| `ev` | string | `;`-delimited compact event stream (see Section 2) |

### Territory Indices (Map-Agnostic)
Every territory is referenced by its **0-based integer index** matching `maps/<m>.json` (and Grok's `map_<m>.json`):
- For standard big maps (`br`, `ca`, `fr`, `sm`, `mi`, `mr`, and any future map): index `i` is `map.keys[i]`, display name is `map.name[map.keys[i]]`.
- For Simple World (`sw`): index `i` is the `i`-th entry of `map.nodes` (`Object.keys(map.nodes)[i]`), matching `TERR` / `KEYS` in `js/engine.js`.
- **Adding a new map requires zero changes to RCL.**

---

## 2. Event Stream Key (`ev`)

Events are separated by `;`. Inside verbatim `!` text, `;` is escaped as `\;`, `\` as `\\`, newline as `\n`.

**Actor codes (`<p>`):** `0` = You (Blue), `1` = Bot (Red), `-` = System.

| Code | Meaning | Syntax | Example | State Transition |
|---|---|---|---|---|
| `T` | Turn header | `T<turn> <p>` | `T1 0` | `turn = <turn>; cur = <p>` (1-based turn display) |
| `B` | Board sync *(emitted only when state differs from deterministic replay, e.g. dealt starts or legacy partial logs)* | `B <s0>,...,<sN-1>\|<c0>,<c1>,<tv>[\|<cp0>,<cp1>]` | `B 32,1,-1,0,...\|0,0,4\|6,17` | Signed troops per territory (`+n`=You, `-n`=Bot, `0`=Bliz/empty); card counts; next trade value; optional capitals |
| `d` | Draft pick | `d<p> <t>` (`d<p>* <t>` if timeout) | `d1 4` | `o[t] = p; t[t] = 1` |
| `p` | Opening placement | `p<p> <t>:<n>,...` | `p1 17:32` | `t[t] += n` (for each pair) |
| `c` | Capital pick | `c<p> <t>` | `c0 6` | `cap[p] = t` |
| `r` | Deploy / reinforce | `r<p> <t>+<n>,...` | `r0 6+5,2+2` | `t[t] += n` (for each pair) |
| `A` | Blitz attack | `A<p> <f>><w> <a>v<d>=<rem>` *(win)* or `...x<rem>` *(fail)* | `A0 1>0 3v1=3` / `A1 4>5 8v5x3` | `t[f] = 1`; if `=`: `o[w] = p; t[w] = rem`, else `t[w] = rem` |
| `S` | Slow-roll attack | `S<p> <f>><w> <a>v<d>=<rem>` or `x<rem>` | `S1 4>5 6v4x2@tp=72,bp=68` | Same as `A`; `@tp`/`@bp`/`@sw` carry true/blitz % and blitz-switch point |
| `O` | Single dice roll | Bot: `O<p> <f>><w> <a>v<d>><a2>v<d2>`<br>Human: `O0 <w> <dA>v<dD> <a2>v<d2>[=<rem>]` | `O1 4>5 9v5>8v4` | Updates `t[f], t[w]` (and `o[w] = p` on capture) |
| `m` | Move-in split after capture | `m0 <f>><w> <mv>/<tot>:<left>` or `m1 <f>><w> <mv>:<left>` | `m0 1>0 2/3:2` | `t[w] = mv; t[f] = left` |
| `f` | Fortify | `f<p> <f>><w> <n>` | `f1 2>17 6` | `t[f] -= n; t[w] += n` |
| `k` | Card earned | `k0 <I\|C\|A><t>` \| `k0 W` \| `k1 <handSize>` | `k0 A1` / `k1 3` | `cards[0] += 1` or `cards[1] = handSize` |
| `x` | Card trade / hold | `x<p> <s1><s2><s3>+<v>[+<spot>]` \| `x1 -` *(hold)* | `x0 ICA+4+1` | `cards[p] -= 3; tradeIdx += 1`; if `spot`: `t[spot] += 2` |
| `u` | Undo | `u<p> <desc>` | `u0 pick 4` | Informational (board syncs if state changed) |
| `v` | Standalone eval | `v <winPct>` | `v 62.4` | Bot perceived win probability % |
| `W` | Game outcome | `W<p> <elim\|caps\|claimed\|resigned>` | `W0 caps` | Winner `<p>` and ending type |
| `!` | Verbatim fallback | `!<p> <escaped text>` | `!- Time is up.` | Lossless preservation of rare/future prose |

---

## 3. Forward-Compatible Extensions (`@k=v`)

**Any non-`!` event token can append `@key=val,key2=val2`** to attach optional telemetry without changing the base schema (multi-value fields use `/` or `>` so `,` stays the key separator):
- **Turn header (`T`):** `T5 0@tr=42/38,inc=8/6,bon=3/0,cb=0/2,ev=61.4,sec=14,nc=1,fin=cap`
  - `tr=you/bot`: total troops at turn start.
  - `inc=you/bot`: per-turn incomes at turn start.
  - `bon=you/bot`: continent bonus income portion (omitted when `0/0`).
  - `cb=you/bot`: consecutive turns without earning a card (card-block drought, omitted when `0/0`).
  - `ev=<pct>`: bot's perceived win probability % (`0..100`, from its value head).
  - `sec=<N>`: human turn duration in seconds (pause-adjusted).
  - `nc=1`: turn completed without earning a card.
  - `fin=cap|elim|1`: 100% deterministic finisher triggered (`cap` = capital capture, `elim` = full elimination, `1` = generic 100% note).
- **Blitz attack (`A`):** `A0 1>0 5v3=4@p=84` / `A1 4>5 8v4=5@p=89,conf=91` — `@p=` Balanced Blitz win probability (%), `@conf=` bot policy top-move probability (%).
- **Bot fortify (`f`):** `f1 4>7 12@ev=58.2>44.1,conf=63` — `@ev=before>after` bot's own next-turn win % before vs after the fortify (catches self-sabotaging fortifies), `@conf=` bot policy probability (%).
- **Bot deploy / roll (`r`, `S`, `O`):** `@conf=<pct>` bot policy top-move probability (%).
- **Slow-roll attack (`S`):** `S1 4>5 6v4=3@tp=78,bp=72,sw=4v2,conf=88` — true-dice %, Blitz %, switch point, and policy confidence.
- **Timeout (`p`, `r`, `x`):** `@to=1` — auto-placed/traded due to turn timer expiring.
- **Future keys:** unknown `@k=v` keys are preserved in `meta` and safely ignored by older decoders.

---

## 4. Quick Usage for Claude, Grok, and Gemini

### CLI (`tools/rcl.py` — zero external dependencies)
```bash
# 1. Encode raw logs (either games.json + logs.json, or a seer-logs-*.json export)
python3 tools/rcl.py encode games.json logs.json -o archive.rcl.jsonl --gz

# 2. Find specific games in milliseconds
python3 tools/rcl.py search archive.rcl.jsonl --map ca --mode caps --result loss --min-turns 6

# 3. Convert any game back to human-readable text (with reconstructed Board. snapshots)
python3 tools/rcl.py decode archive.rcl.jsonl --id <game_id>

# 4. Step through exact (o, t, cap, cards, tv) board states for simulation or analysis
python3 tools/rcl.py replay archive.rcl.jsonl --id <game_id> --turn 5

# 5. Export turn-start positions directly for Grok selfplay.py --pos-file
python3 tools/rcl.py positions archive.rcl.jsonl --map br --mode caps -o pos_br.jsonl

# 6. Archive statistics
python3 tools/rcl.py stats archive.rcl.jsonl
```

### Python (5 lines to load & simulate from any turn)
```python
import sys; sys.path.insert(0, "tools"); import rcl

_, games = rcl.load_rcl_file("archive.rcl.jsonl")
g = next(x for x in games if x["m"] == "ca" and x["r"] == "loss")
names = rcl.load_map_names(g["m"])
turns = rcl.replay(g, names, turns_only=True)  # list of {turn, cur, o, t, cap, cards, tv}
print(rcl.decode(g, names))                    # full human-readable log
```

### JavaScript / Browser (`js/rcl.js`)
```js
const rec = RCL.encode(gameMeta, rawLogText, mapData, evalByTurn); // compact storage object
const prose = RCL.decode(rec, mapData);                            // human-readable battle log
const states = RCL.replay(rec, mapData, /*turnsOnly=*/true);       // exact board snapshots
const fileTxt = RCL.packFile(records);                             // .rcl.jsonl export string
const { header, games } = RCL.parseFile(fileTxt);                  // parse .rcl.jsonl import
```
