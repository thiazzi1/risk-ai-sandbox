// Risk Compact Log (RCL v1) — compact, AI-friendly, forward-compatible battle log codec & replay engine.
// Works in both browser (window.RCL) and Node.js (module.exports).
// Spec & AI key: docs/RCL_KEY.md
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.RCL = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const VERSION = 1;
  const SYM_TO_CODE = { Infantry: 'I', Cavalry: 'C', Artillery: 'A', Wild: 'W' };
  const CODE_TO_SYM = { I: 'Infantry', C: 'Cavalry', A: 'Artillery', W: 'Wild' };
  const TRADE_SEQ = [4, 6, 8, 10, 12, 15];
  function tradeVal(k) { return k < TRADE_SEQ.length ? TRADE_SEQ[k] : 15 + (k - 5) * 5; }
  function tradeIdxFor(tv) {
    const i = TRADE_SEQ.indexOf(tv);
    if (i >= 0) return i;
    return tv >= 20 && (tv - 15) % 5 === 0 ? 5 + (tv - 15) / 5 : 0;
  }

  // Extract ordered territory names [name_0, ..., name_{N-1}] from any map JSON (sw or big map).
  function mapNames(mapData) {
    if (!mapData) return [];
    if (Array.isArray(mapData)) return mapData.slice();
    if (mapData.keys && mapData.name) return mapData.keys.map(k => mapData.name[k]);
    if (mapData.nodes) return Object.keys(mapData.nodes).map(k => (mapData.nodes[k][2] || [k]).join(' '));
    if (mapData.names) return mapData.names.slice();
    return [];
  }

  function nameIndex(names) {
    const byName = new Map();
    for (let i = 0; i < names.length; i++) byName.set(names[i], i);
    return byName;
  }

  function escText(s) { return String(s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/\n/g, '\\n'); }
  function unescText(s) {
    let out = '';
    for (let i = 0; i < s.length; i++) {
      if (s[i] === '\\' && i + 1 < s.length) {
        const n = s[++i];
        out += n === 'n' ? '\n' : n;
      } else out += s[i];
    }
    return out;
  }

  function splitEvents(evStr) {
    if (!evStr) return [];
    const out = [];
    let cur = '', esc = false;
    for (let i = 0; i < evStr.length; i++) {
      const ch = evStr[i];
      if (esc) { cur += '\\' + ch; esc = false; continue; }
      if (ch === '\\') { esc = true; continue; }
      if (ch === ';') { if (cur) out.push(cur); cur = ''; continue; }
      cur += ch;
    }
    if (esc) cur += '\\';
    if (cur) out.push(cur);
    return out;
  }

  function splitMeta(tok) {
    // Only split @meta on non-verbatim tokens (verbatim tokens start with '!')
    if (tok[0] === '!') return { body: tok, meta: null };
    const at = tok.indexOf('@');
    if (at < 0) return { body: tok, meta: null };
    const body = tok.slice(0, at);
    const meta = {};
    for (const part of tok.slice(at + 1).split(',')) {
      if (!part) continue;
      const eq = part.indexOf('=');
      if (eq < 0) meta[part] = true;
      else meta[part.slice(0, eq)] = part.slice(eq + 1);
    }
    return { body, meta };
  }

  function fmtMeta(meta) {
    if (!meta) return '';
    const ks = Object.keys(meta).filter(k => meta[k] !== undefined && meta[k] !== null && meta[k] !== '');
    if (!ks.length) return '';
    return '@' + ks.map(k => meta[k] === true ? k : k + '=' + meta[k]).join(',');
  }

  function isRcl(x) {
    return !!(x && typeof x === 'object' && x.v === VERSION && typeof x.ev === 'string');
  }

  function isRclString(s) {
    return typeof s === 'string' && s.startsWith('{"v":1,') && s.includes('"ev":');
  }

  function shortBot(game) {
    if (!game) return 'Seer';
    if (typeof game.b === 'string') return game.b;
    const v = (game.bot && (game.bot.name || game.bot.version)) || 'Seer';
    return String(v).split(' (')[0].replace(/^Neural /, '').trim();
  }

  // Deterministic board state tracker used by both encode (to elide redundant Board. lines) and replay/decode.
  function makeSim(N, blizz) {
    const o = new Int8Array(N).fill(-2); // -2 unpicked, -1 blizzard, 0 You, 1 Bot
    const t = new Int16Array(N);
    for (const b of (blizz || [])) if (b >= 0 && b < N) o[b] = -1;
    return { N, o, t, cards: [0, 0], tradeIdx: 0, cap: [-1, -1], turn: 0, cur: -1, initialized: false };
  }

  function cloneState(sim) {
    return {
      turn: sim.turn, cur: sim.cur,
      o: Array.from(sim.o), t: Array.from(sim.t),
      cards: sim.cards.slice(), tv: tradeVal(sim.tradeIdx),
      cap: sim.cap.slice()
    };
  }

  function applyParsedBoard(sim, parsed) {
    sim.o.fill(-1); sim.t.fill(0);
    for (const [idx, tr] of parsed.you) { sim.o[idx] = 0; sim.t[idx] = tr; }
    for (const [idx, tr] of parsed.seer) { sim.o[idx] = 1; sim.t[idx] = tr; }
    if (parsed.cards) sim.cards = parsed.cards.slice();
    if (parsed.tv !== null) sim.tradeIdx = tradeIdxFor(parsed.tv);
    if (parsed.cap) sim.cap = parsed.cap.slice();
    sim.initialized = true;
  }

  function boardMatches(sim, parsed) {
    if (!sim.initialized) return false;
    const seen = new Uint8Array(sim.N);
    for (const [idx, tr] of parsed.you) {
      if (sim.o[idx] !== 0 || sim.t[idx] !== tr) return false;
      seen[idx] = 1;
    }
    for (const [idx, tr] of parsed.seer) {
      if (sim.o[idx] !== 1 || sim.t[idx] !== tr) return false;
      seen[idx] = 1;
    }
    for (let i = 0; i < sim.N; i++) {
      if (!seen[i] && (sim.o[i] === 0 || sim.o[i] === 1)) return false;
    }
    if (parsed.cards && (sim.cards[0] !== parsed.cards[0] || sim.cards[1] !== parsed.cards[1])) return false;
    if (parsed.tv !== null && tradeVal(sim.tradeIdx) !== parsed.tv) return false;
    if (parsed.cap && (sim.cap[0] !== parsed.cap[0] || sim.cap[1] !== parsed.cap[1])) return false;
    return true;
  }

  function encodeBoardToken(sim) {
    const arr = [];
    for (let i = 0; i < sim.N; i++) {
      if (sim.o[i] === 0) arr.push(sim.t[i]);
      else if (sim.o[i] === 1) arr.push(-sim.t[i]);
      else arr.push(0);
    }
    let tok = 'B ' + arr.join(',') + '|' + sim.cards[0] + ',' + sim.cards[1] + ',' + tradeVal(sim.tradeIdx);
    if (sim.cap[0] >= 0 || sim.cap[1] >= 0) tok += '|' + sim.cap[0] + ',' + sim.cap[1];
    return tok;
  }

  function applyTokenToSim(sim, tok) {
    const { body } = splitMeta(tok);
    if (!body || body[0] === '!' || body[0] === 'v' || body[0] === 'W' || body[0] === 'u') return;
    const c = body[0];
    if (c === 'T') {
      const m = /^T(\d+)\s+([01])$/.exec(body);
      if (m) { sim.turn = +m[1]; sim.cur = +m[2]; }
      return;
    }
    if (c === 'B') {
      const parts = body.slice(2).split('|');
      const nums = parts[0].split(',').map(Number);
      for (let i = 0; i < sim.N && i < nums.length; i++) {
        const v = nums[i];
        if (v > 0) { sim.o[i] = 0; sim.t[i] = v; }
        else if (v < 0) { sim.o[i] = 1; sim.t[i] = -v; }
        else { sim.o[i] = -1; sim.t[i] = 0; }
      }
      if (parts[1]) {
        const [c0, c1, tv] = parts[1].split(',').map(Number);
        sim.cards = [c0, c1];
        sim.tradeIdx = tradeIdxFor(tv);
      }
      if (parts[2]) {
        const [cp0, cp1] = parts[2].split(',').map(Number);
        sim.cap = [cp0, cp1];
      }
      sim.initialized = true;
      return;
    }
    const p = body[1] === '0' ? 0 : body[1] === '1' ? 1 : -1;
    if (p < 0) return;
    if (c === 'd') {
      const m = /^d[01]\*?\s+(\d+)$/.exec(body);
      if (m) { const idx = +m[1]; sim.o[idx] = p; sim.t[idx] = 1; sim.initialized = true; }
    } else if (c === 'p') {
      const rest = body.slice(3);
      for (const pair of rest.split(',')) {
        const [idx, n] = pair.split(':').map(Number);
        if (idx >= 0 && idx < sim.N) {
          if (sim.o[idx] < 0) { sim.o[idx] = p; sim.t[idx] = 1; }
          sim.t[idx] += n;
        }
      }
    } else if (c === 'c') {
      const idx = +body.slice(3);
      if (idx >= 0 && idx < sim.N) sim.cap[p] = idx;
    } else if (c === 'r') {
      const rest = body.slice(3);
      for (const pair of rest.split(',')) {
        const [idx, n] = pair.split('+').map(Number);
        if (idx >= 0 && idx < sim.N) sim.t[idx] += n;
      }
    } else if (c === 'A' || c === 'S') {
      const m = /^[AS][01]\s+(\d+)>(\d+)\s+(\d+)v(\d+)([=x])(\d+)$/.exec(body);
      if (m) {
        const f = +m[1], w = +m[2], res = m[5], rem = +m[6];
        sim.t[f] = 1;
        if (res === '=') { sim.o[w] = p; sim.t[w] = rem; }
        else { sim.t[w] = rem; }
      }
    } else if (c === 'O') {
      // Bot one-roll: O1 f>w avd>a2vd2   or Human roll: O0 w diceAvdiceD a2vd2[=rem]
      let m = /^O[01]\s+(\d+)>(\d+)\s+(\d+)v(\d+)>(\d+)v(\d+)$/.exec(body);
      if (m) {
        const f = +m[1], w = +m[2], a2 = +m[5], d2 = +m[6];
        if (d2 === 0) { sim.o[w] = p; sim.t[w] = a2; sim.t[f] = 1; }
        else { sim.t[f] = a2 + 1; sim.t[w] = d2; }
        return;
      }
      m = /^O0\s+(\d+)\s+([0-9-]+)v([0-9-]+)\s+(\d+)v(\d+)(?:=(\d+))?$/.exec(body);
      if (m) {
        const w = +m[1], d2 = +m[5], capRem = m[6] !== undefined ? +m[6] : -1;
        if (capRem >= 0) { sim.o[w] = 0; sim.t[w] = capRem; }
        else { sim.t[w] = d2; }
      }
    } else if (c === 'm') {
      // m0 f>w moved/total:left  or m1 f>w moved:left
      let m = /^m[01]\s+(\d+)>(\d+)\s+(\d+)(?:\/\d+)?:(\d+)$/.exec(body);
      if (m) {
        const f = +m[1], w = +m[2], moved = +m[3], left = +m[4];
        sim.t[w] = moved; sim.t[f] = left;
      }
    } else if (c === 'f') {
      const m = /^f[01]\s+(\d+)>(\d+)\s+(\d+)$/.exec(body);
      if (m) { const f = +m[1], w = +m[2], n = +m[3]; sim.t[f] -= n; sim.t[w] += n; }
    } else if (c === 'k') {
      const rest = body.slice(3);
      if (/^\d+$/.test(rest)) sim.cards[p] = +rest;
      else sim.cards[p] += 1;
    } else if (c === 'x') {
      const rest = body.slice(3);
      if (rest !== '-') {
        const m = /^(?:[ICAW]{3}|\?)\+(\d+)(?:\+(\d+))?$/.exec(rest);
        if (m) {
          sim.cards[p] = Math.max(0, sim.cards[p] - 3);
          sim.tradeIdx += 1;
          if (m[2] !== undefined) { const sp = +m[2]; if (sp >= 0 && sp < sim.N) sim.t[sp] += 2; }
        }
      }
    }
  }

  // Parse a "  Board. You: ... Seer: ... Cards: ... Next trade ... [Capitals: ...]" line.
  function parseBoardLine(line, byName) {
    const s = line.trim();
    if (!s.startsWith('Board.')) return null;
    const mYou = /Board\.\s*You:\s*([^.]*)\.\s*Seer:\s*([^.]*)\./.exec(s);
    if (!mYou) return null;
    const parseSide = str => {
      const out = [];
      for (const item of str.split(',')) {
        const t = item.trim();
        if (!t) continue;
        const m = /^(.+?)\s+(\d+)$/.exec(t);
        if (!m) return null;
        const idx = byName.get(m[1]);
        if (idx === undefined) return null;
        out.push([idx, +m[2]]);
      }
      return out;
    };
    const you = parseSide(mYou[1]);
    const seer = parseSide(mYou[2]);
    if (!you || !seer) return null;
    let cards = null, tv = null, cap = null;
    const mc = /Cards:\s*you\s+(\d+),\s*Seer\s+(\d+)\./.exec(s);
    if (mc) cards = [+mc[1], +mc[2]];
    const mt = /Next trade\s+(\d+)\./.exec(s);
    if (mt) tv = +mt[1];
    const mcp = /Capitals:\s*you\s+([^,]+),\s*Seer\s+([^.]+)\./.exec(s);
    if (mcp) {
      const c0 = byName.get(mcp[1].trim()), c1 = byName.get(mcp[2].trim());
      if (c0 !== undefined && c1 !== undefined) cap = [c0, c1];
    }
    return { you, seer, cards, tv, cap };
  }

  function parseTerrPairs(str, sepWord, byName) {
    // Parses "6 on Eastern Australia, 2 on China" or "32 on X and 4 on Y"
    const parts = str.split(sepWord === 'and' ? /\s+and\s+|,\s*/ : /,\s*/);
    const out = [];
    for (const part of parts) {
      const m = /^(\d+)\s+on\s+(.+)$/.exec(part.trim());
      if (!m) return null;
      const idx = byName.get(m[2].trim());
      if (idx === undefined) return null;
      out.push([idx, +m[1]]);
    }
    return out.length ? out : null;
  }

  // Strip bot actor name prefix after "Seer: " so every bot version maps to canonical verb phrases.
  const BOT_VERB_START = /^(?:picks|deploys|attacks|slow-rolls|rolls once|fortifies|moves|makes|earns|trades|holds|placed|looked ahead|sees)\b/;
  const BOT_PREFIX_RE = /^(?:[A-Za-z][A-Za-z0-9._ -]{0,36}?)\s+((?:picks|deploys|attacks|slow-rolls|rolls once|fortifies|moves|makes|earns|trades|holds|placed|looked ahead|sees)\b.*)$/;
  function stripBotPrefix(body, botName) {
    if (BOT_VERB_START.test(body)) return body;
    const m = BOT_PREFIX_RE.exec(body);
    if (m) return m[1];
    if (botName && body.startsWith(botName + ' ')) return body.slice(botName.length + 1);
    return body;
  }

  // Encode a game metadata object + human-readable battle log text into an RCL v1 record.
  // Optional `evalMap`: Map or Object mapping turnNumber -> numeric win% for @ev= annotations.
  function encode(game, rawLog, mapData, evalMap) {
    const names = mapNames(mapData);
    const byName = nameIndex(names);
    const N = names.length;
    const bot = shortBot(game);

    // Resolve blizzards to indices
    let bz = [];
    if (game && Array.isArray(game.blizzardTerritories)) {
      bz = game.blizzardTerritories.map(n => byName.has(n) ? byName.get(n) : -1).filter(i => i >= 0);
    } else if (game && Array.isArray(game.bz)) {
      bz = game.bz.slice();
    }

    const TURN_KEYS = ['tr', 'inc', 'bon', 'cb', 'ev', 'sec', 'nc', 'fin'];
    const mergeTurnMeta = (ti, patch) => {
      if (ti < 0 || !evs[ti] || evs[ti][0] !== 'T') return;
      const parsed = splitMeta(evs[ti]);
      const combined = Object.assign({}, parsed.meta || {}, patch);
      const ordered = {};
      for (const k of TURN_KEYS) if (combined[k] !== undefined && combined[k] !== null && combined[k] !== '') ordered[k] = combined[k];
      for (const k of Object.keys(combined)) if (!TURN_KEYS.includes(k) && combined[k] !== undefined && combined[k] !== null && combined[k] !== '') ordered[k] = combined[k];
      evs[ti] = parsed.body + fmtMeta(ordered);
    };

    const sim = makeSim(N, bz);
    const evs = [];
    let lastTurnIdx = -1;
    const lines = String(rawLog || '').split(/\r?\n/);

    for (let li = 0; li < lines.length; li++) {
      const raw = lines[li];
      const s = raw.trim();
      if (!s) continue;
      if (s === 'Play Seer Bot battle log' || s === 'Risk AI Sandbox battle log') continue;
      if (s.startsWith('Each capital gives its holder ')) continue;

      // Turn header: TURN 1, YOU [(14s, no card)] / TURN 2, KAPPA SW11G [(no card)]
      let m = /^TURN\s+(\d+),\s*(.+?)(?:\s+\(([^)]+)\))?$/.exec(s);
      if (m) {
        const tn = +m[1];
        const p = m[2].trim() === 'YOU' ? 0 : 1;
        const meta = {};
        if (evalMap && evalMap[tn] !== undefined) meta.ev = evalMap[tn];
        if (m[3]) {
          for (const part of m[3].split(',')) {
            const pt = part.trim();
            const sm = /^(\d+)s$/.exec(pt);
            if (sm) meta.sec = sm[1];
            else if (pt === 'no card') meta.nc = '1';
          }
        }
        const tok = 'T' + tn + ' ' + p + fmtMeta(meta);
        applyTokenToSim(sim, tok);
        lastTurnIdx = evs.length;
        evs.push(tok);
        continue;
      }

      // Board snapshot: elide if simulated state already matches!
      if (s.startsWith('Board.')) {
        const pb = parseBoardLine(s, byName);
        if (pb) {
          if (!boardMatches(sim, pb)) {
            applyParsedBoard(sim, pb);
            evs.push(encodeBoardToken(sim));
          }
          continue;
        }
      }

      // Turn summary line ("Troops: you 42, Bot 38 · Income: you +7 (+3 bon), Bot +6 [· Eval: Bot 57.3% (you 42.7%)] [· No-card: you 2, Bot 0]")
      if ((m = /^Troops:\s*you\s+(\d+),\s*.+?\s+(\d+)\s*·\s*Income:\s*you\s*\+(\d+)(?:\s*\(\+(\d+)\s+bon\))?,\s*.+?\s*\+(\d+)(?:\s*\(\+(\d+)\s+bon\))?(?:\s*·\s*Eval:\s*.+?\s+([0-9.]+)%\s*\(you\s+[0-9.]+%\))?(?:\s*·\s*No-card:\s*you\s+(\d+),\s*.+?\s+(\d+))?$/.exec(s))) {
        if (lastTurnIdx >= 0) {
          const patch = { tr: m[1] + '/' + m[2], inc: m[3] + '/' + m[5] };
          if (m[4] !== undefined || m[6] !== undefined) patch.bon = (m[4] || '0') + '/' + (m[6] || '0');
          if (m[7] !== undefined) patch.ev = m[7];
          if (m[8] !== undefined && m[9] !== undefined) patch.cb = m[8] + '/' + m[9];
          mergeTurnMeta(lastTurnIdx, patch);
          continue;
        }
      }

      // Opening line ("You move first. Blizzards on ...") — already stored in header (fm, bz); skip if redundant
      if (/^(?:You move|.+\s+moves)\s+first\./.test(s)) {
        if (!bz.length && s.includes('Blizzards on ')) {
          const bm = /Blizzards on\s+(.+)\.$/.exec(s);
          if (bm) {
            const bns = bm[1].split(/\s+and\s+|,\s*/).map(x => byName.get(x.trim())).filter(i => i !== undefined);
            if (bns.length) { bz = bns; for (const b of bz) if (b < N) sim.o[b] = -1; }
          }
        }
        continue;
      }

      // Outcome system lines
      if (/^You win by holding both capitals\.$/.test(s)) { evs.push('W0 caps'); continue; }
      if (/^You win\.$/.test(s)) { evs.push('W0 elim'); continue; }
      if (/^You claim victory\.$/.test(s)) { evs.push('W0 claimed'); continue; }
      if (/^You resign\.$/.test(s)) { evs.push('W1 resigned'); continue; }
      if (/^.+\s+wins by holding both capitals\.$/.test(s)) { evs.push('W1 caps'); continue; }
      if (/^.+\s+wins\.$/.test(s)) { evs.push('W1 elim'); continue; }

      // Actor-prefixed lines ("You: ..." or "Seer: ...")
      let p = -1, body = s;
      if (s.startsWith('You: ')) { p = 0; body = s.slice(5); }
      else if (s.startsWith('Seer: ')) { p = 1; body = stripBotPrefix(s.slice(6), bot); }

      if (p >= 0) {
        let confVal = null;
        const cm = /\s*\[conf\s+(\d+)%\]$/.exec(body);
        if (cm) { confVal = cm[1]; body = body.slice(0, cm.index); }

        // 100% finisher note: absorb onto current turn's T token as @fin=cap|elim|1
        if (p === 1 && lastTurnIdx >= 0 && (m = /^sees a 100%\s+(capital win|elimination|chance to win)\s+this turn and goes for it\.$/.exec(body))) {
          mergeTurnMeta(lastTurnIdx, { fin: m[1] === 'capital win' ? 'cap' : m[1] === 'elimination' ? 'elim' : '1' });
          continue;
        }

        let tok = null;

        // Draft pick
        if ((m = /^(?:pick|picks)\s+(.+)\.$/.exec(body)) && byName.has(m[1])) {
          tok = 'd' + p + ' ' + byName.get(m[1]);
        } else if ((m = /^are given\s+(.+)\.$/.exec(body)) && byName.has(m[1])) {
          tok = 'd' + p + '* ' + byName.get(m[1]);
        }
        // Placement (opening)
        else if ((m = /^(?:place|placed)\s+(.+)\.$/.exec(body))) {
          const pairs = parseTerrPairs(m[1], 'and', byName);
          if (pairs) tok = 'p' + p + ' ' + pairs.map(([i, n]) => i + ':' + n).join(',');
        } else if ((m = /^Your\s+(\d+)\s+unplaced troops go on\s+(.+)\.$/.exec(body)) && byName.has(m[2])) {
          tok = 'p' + p + ' ' + byName.get(m[2]) + ':' + m[1] + '@to=1';
        }
        // Capital pick
        else if ((m = /^(?:make|makes)\s+(.+?)\s+(?:your|its) capital\.$/.exec(body)) && byName.has(m[1])) {
          tok = 'c' + p + ' ' + byName.get(m[1]);
        }
        // Deploy
        else if ((m = /^(?:deploy|deploys)\s+(.+)\.$/.exec(body))) {
          const pairs = parseTerrPairs(m[1], ',', byName);
          if (pairs) tok = 'r' + p + ' ' + pairs.map(([i, n]) => i + '+' + n).join(',');
        } else if ((m = /^Your\s+(\d+)\s+undeployed troops go on\s+(.+)\.$/.exec(body)) && byName.has(m[2])) {
          tok = 'r' + p + ' ' + byName.get(m[2]) + '+' + m[1] + '@to=1';
        }
        // Blitz attack (with optional [89%] Balanced Blitz odds)
        else if ((m = /^(?:attack|attacks)\s+(.+?)\s+from\s+(.+?),\s*(\d+)\s+against\s+(\d+)(?:\s*\[(\d+)%\])?:\s*(?:you take it|takes it)\s+with\s+(\d+)\s+left\.$/.exec(body))) {
          const w = byName.get(m[1]), f = byName.get(m[2]);
          if (w !== undefined && f !== undefined) tok = 'A' + p + ' ' + f + '>' + w + ' ' + m[3] + 'v' + m[4] + '=' + m[6] + (m[5] !== undefined ? '@p=' + m[5] : '');
        } else if ((m = /^(?:attack|attacks)\s+(.+?)\s+from\s+(.+?),\s*(\d+)\s+against\s+(\d+)(?:\s*\[(\d+)%\])?:\s*(?:the attack fails|fails),\s*and\s+(.+?)\s+holds with\s+(\d+)\.$/.exec(body))) {
          const w = byName.get(m[1]), f = byName.get(m[2]);
          if (w !== undefined && f !== undefined) tok = 'A' + p + ' ' + f + '>' + w + ' ' + m[3] + 'v' + m[4] + 'x' + m[7] + (m[5] !== undefined ? '@p=' + m[5] : '');
        }
        // Slow-roll attack (with optional true/blitz % and switch point)
        else if ((m = /^slow-rolls\s+(.+?)\s+from\s+(.+?),\s*(\d+)\s+against\s+(\d+)\s+\(true dice,\s*(\d+)%\s+against Blitz\s+(\d+)%(?:;\s*once it was\s+(\d+)\s+against\s+(\d+),[^)]+)?\):\s*(.+)\.$/.exec(body))) {
          const w = byName.get(m[1]), f = byName.get(m[2]);
          if (w !== undefined && f !== undefined) {
            const meta = { tp: m[5], bp: m[6] };
            if (m[7]) meta.sw = m[7] + 'v' + m[8];
            const mw = /^takes it with\s+(\d+)\s+left$/.exec(m[9]);
            const mf = /^fails,\s*and\s+.+?\s+holds with\s+(\d+)$/.exec(m[9]);
            if (mw) tok = 'S' + p + ' ' + f + '>' + w + ' ' + m[3] + 'v' + m[4] + '=' + mw[1] + fmtMeta(meta);
            else if (mf) tok = 'S' + p + ' ' + f + '>' + w + ' ' + m[3] + 'v' + m[4] + 'x' + mf[1] + fmtMeta(meta);
          }
        }
        // Bot single stop-part-way roll
        else if ((m = /^rolls once on\s+(.+?)\s+from\s+(.+?),\s*(\d+)\s+against\s+(\d+):\s*now\s+(\d+)\s+against\s+(\d+)\.$/.exec(body))) {
          const w = byName.get(m[1]), f = byName.get(m[2]);
          if (w !== undefined && f !== undefined) tok = 'O' + p + ' ' + f + '>' + w + ' ' + m[3] + 'v' + m[4] + '>' + m[5] + 'v' + m[6];
        }
        // Human single dice roll
        else if ((m = /^roll\s+([0-9-]+)\s+against\s+([0-9-]+)\s+at\s+(.+?):\s*[^()]+,\s*and take it with\s+(\d+)\s+left\.$/.exec(body))) {
          const w = byName.get(m[3]);
          if (w !== undefined) tok = 'O0 ' + w + ' ' + m[1] + 'v' + m[2] + ' ' + m[4] + 'v0=' + m[4];
        } else if ((m = /^roll\s+([0-9-]+)\s+against\s+([0-9-]+)\s+at\s+(.+?):[^(]+\((\d+)\s+against\s+(\d+)\)\.$/.exec(body))) {
          const w = byName.get(m[3]);
          if (w !== undefined) tok = 'O0 ' + w + ' ' + m[1] + 'v' + m[2] + ' ' + m[4] + 'v' + m[5];
        }
        // Move-in after capture
        else if ((m = /^move\s+(\d+)\s+of\s+(\d+)\s+into\s+(.+?),\s*leaving\s+(\d+)\s+on\s+(.+)\.$/.exec(body))) {
          const w = byName.get(m[3]), f = byName.get(m[5]);
          if (w !== undefined && f !== undefined) tok = 'm' + p + ' ' + f + '>' + w + ' ' + m[1] + '/' + m[2] + ':' + m[4];
        } else if ((m = /^moves\s+(\d+)\s+into\s+(.+?),\s*leaving\s+(\d+)\s+on\s+(.+)\.$/.exec(body))) {
          const w = byName.get(m[2]), f = byName.get(m[4]);
          if (w !== undefined && f !== undefined) tok = 'm' + p + ' ' + f + '>' + w + ' ' + m[1] + ':' + m[3];
        }
        // Fortify (with optional pre/post bot eval delta)
        else if ((m = /^(?:fortify|fortifies)\s+(\d+)\s+from\s+(.+?)\s+to\s+(.+?)(?:\s+\(eval\s+([0-9.]+)%\s*(?:→|->)\s*([0-9.]+)%\))?\.$/.exec(body))) {
          const f = byName.get(m[2]), w = byName.get(m[3]);
          if (f !== undefined && w !== undefined) tok = 'f' + p + ' ' + f + '>' + w + ' ' + m[1] + (m[4] !== undefined ? '@ev=' + m[4] + '>' + m[5] : '');
        }
        // Cards earned
        else if ((m = /^earn a card:\s*Wild\.$/.exec(body))) {
          tok = 'k0 W';
        } else if ((m = /^earn a card:\s*(Infantry|Cavalry|Artillery),\s*(.+)\.$/.exec(body)) && byName.has(m[2])) {
          tok = 'k0 ' + SYM_TO_CODE[m[1]] + byName.get(m[2]);
        } else if ((m = /^earns a card\.\s*It holds\s+(\d+)\.$/.exec(body))) {
          tok = 'k1 ' + m[1];
        }
        // Card trade / hold
        else if ((m = /^(?:trade|trades) in\s+([A-Za-z]+),\s*([A-Za-z]+),\s*([A-Za-z]+)\s+for\s+(\d+)\s+troops(?:,\s*with 2 more on\s+(.+))?\.$/.exec(body))) {
          const sc = (SYM_TO_CODE[m[1]] || '?') + (SYM_TO_CODE[m[2]] || '?') + (SYM_TO_CODE[m[3]] || '?');
          const sp = m[5] ? byName.get(m[5]) : undefined;
          if (!m[5] || sp !== undefined) tok = 'x' + p + ' ' + sc + '+' + m[4] + (sp !== undefined ? '+' + sp : '');
        } else if ((m = /^Your cards are traded in for\s+(\d+)\s+troops(?:,\s*with 2 more on\s+(.+))?\.$/.exec(body))) {
          const sp = m[2] ? byName.get(m[2]) : undefined;
          if (!m[2] || sp !== undefined) tok = 'x0 ?+' + m[1] + (sp !== undefined ? '+' + sp : '') + '@to=1';
        } else if (body === 'holds its cards instead of trading.') {
          tok = 'x1 -';
        }
        // Undo
        else if ((m = /^undo your\s+(.+)\.$/.exec(body))) {
          tok = 'u' + p + ' ' + escText(m[1]);
        }

        if (tok) {
          if (confVal !== null) {
            const parsed = splitMeta(tok);
            tok = parsed.body + fmtMeta(Object.assign({}, parsed.meta || {}, { conf: confVal }));
          }
          applyTokenToSim(sim, tok);
          evs.push(tok);
          continue;
        }
        evs.push('!' + p + ' ' + escText(body));
        continue;
      }

      // System verbatim fallback (e.g., "Time is up.", "Territories picked for both players...")
      evs.push('!- ' + escText(s));
    }

    // Build compact header record
    const rec = {
      v: VERSION,
      id: (game && game.id) || '',
      ts: (game && game.started) || '',
      m: (game && game.map) || 'sw',
      md: (game && game.mode === 'capitals') ? 'caps' : 'dom',
      b: bot,
      fm: (game && game.firstMover === 'seer') ? 1 : 0,
      r: (game && game.result) || 'na',
      tn: (game && game.turns) || sim.turn || 0,
      bz: bz
    };
    if (game && game.endedBy) rec.by = game.endedBy === 'elimination' ? 'elim' : game.endedBy === 'capitals' ? 'caps' : game.endedBy;
    if (game && game.updated && rec.r === 'na') rec.u = game.updated;
    if (sim.cap[0] >= 0 || sim.cap[1] >= 0) rec.cp = sim.cap.slice();
    else if (game && game.capitals) {
      const c0 = byName.get(game.capitals.you), c1 = byName.get(game.capitals.seer);
      if (c0 !== undefined && c1 !== undefined) rec.cp = [c0, c1];
    }
    if (game && game.score && game.score.you && game.score.seer) {
      rec.sc = [[game.score.you.territories, game.score.you.troops], [game.score.seer.territories, game.score.seer.troops]];
    }
    if (game && game.settings) {
      const opt = {};
      if (game.settings.selection && game.settings.selection !== 'draft') opt.sel = game.settings.selection;
      if (game.settings.timer && game.settings.timer !== 'off') opt.tm = game.settings.timer;
      if (game.settings.firstChoice && game.settings.firstChoice !== 'alt') opt.fc = game.settings.firstChoice;
      if (Object.keys(opt).length) rec.opt = opt;
    }
    if (game && game.flags && game.flags.length) rec.ext = { flags: game.flags };
    rec.ev = evs.join(';');
    return rec;
  }

  function formatBoard(sim, names, isCaps) {
    const side = p => {
      const idx = [];
      for (let i = 0; i < sim.N; i++) if (sim.o[i] === p) idx.push(i);
      idx.sort((a, b) => sim.t[b] - sim.t[a] || a - b);
      return idx.map(i => (names[i] || '#' + i) + ' ' + sim.t[i]).join(', ');
    };
    let s = '  Board. You: ' + side(0) + '. Seer: ' + side(1) + '. Cards: you ' + sim.cards[0] + ', Seer ' + sim.cards[1] + '. Next trade ' + tradeVal(sim.tradeIdx) + '.';
    if (isCaps && sim.cap[0] >= 0 && sim.cap[1] >= 0) {
      s += ' Capitals: you ' + (names[sim.cap[0]] || '#' + sim.cap[0]) + ', Seer ' + (names[sim.cap[1]] || '#' + sim.cap[1]) + '.';
    }
    return s;
  }

  // Decode an RCL v1 record back into a full human-readable battle log (including reconstructed Board. lines).
  function decode(rec, mapData) {
    const names = mapNames(mapData);
    const nm = i => names[i] !== undefined ? names[i] : '#' + i;
    const bot = rec.b || 'Seer';
    const isCaps = rec.md === 'caps';
    const sim = makeSim(names.length, rec.bz || []);
    const out = ['Risk AI Sandbox battle log'];

    // Opening summary line
    let firstLine = rec.fm === 0 ? 'You move first.' : bot + ' moves first.';
    if (rec.bz && rec.bz.length) firstLine += ' Blizzards on ' + rec.bz.map(nm).join(' and ') + '.';
    out.push(firstLine);

    const botPre = 'Seer: ' + (bot === 'Seer' || bot === 'Seer Bot' ? '' : bot + ' ');
    const fmtTurnStat = meta => {
      if (!meta || (meta.tr === undefined && meta.inc === undefined && meta.ev === undefined && meta.cb === undefined)) return null;
      const parts = [];
      if (meta.tr !== undefined) { const [a, b] = String(meta.tr).split('/'); parts.push('Troops: you ' + a + ', ' + bot + ' ' + b); }
      if (meta.inc !== undefined) {
        const [a, b] = String(meta.inc).split('/');
        const [ba, bb] = meta.bon !== undefined ? String(meta.bon).split('/') : ['0', '0'];
        parts.push('Income: you +' + a + (+ba ? ' (+' + ba + ' bon)' : '') + ', ' + bot + ' +' + b + (+bb ? ' (+' + bb + ' bon)' : ''));
      }
      if (meta.ev !== undefined) { const ev = +meta.ev, yEv = +(100 - ev).toFixed(1); parts.push('Eval: ' + bot + ' ' + meta.ev + '% (you ' + yEv + '%)'); }
      if (meta.cb !== undefined) { const [a, b] = String(meta.cb).split('/'); parts.push('No-card: you ' + a + ', ' + bot + ' ' + b); }
      return parts.join(' · ');
    };
    const fmtTurnFin = meta => {
      if (!meta || meta.fin === undefined) return null;
      const lbl = meta.fin === 'cap' ? 'capital win' : meta.fin === 'elim' ? 'elimination' : 'chance to win';
      return botPre + 'sees a 100% ' + lbl + ' this turn and goes for it.';
    };

    const tokens = splitEvents(rec.ev);
    let pendingBoardAfterTurn = false, pendingPostTurn = [];
    const flushPostTurn = () => { if (pendingPostTurn.length) { out.push(...pendingPostTurn); pendingPostTurn = []; } };

    for (let ti = 0; ti < tokens.length; ti++) {
      const tok = tokens[ti];
      const { body, meta } = splitMeta(tok);
      const c = body[0];

      if (c === 'T') {
        flushPostTurn();
        const m = /^T(\d+)\s+([01])$/.exec(body);
        if (m) {
          applyTokenToSim(sim, tok);
          const tps = [];
          if (meta && meta.sec !== undefined) tps.push(meta.sec + 's');
          if (meta && meta.nc) tps.push('no card');
          out.push('', 'TURN ' + m[1] + ', ' + (m[2] === '0' ? 'YOU' : bot.toUpperCase()) + (tps.length ? ' (' + tps.join(', ') + ')' : ''));
          const post = [];
          const statLine = fmtTurnStat(meta);
          if (statLine) post.push(statLine);
          const finLine = fmtTurnFin(meta);
          if (finLine) post.push(finLine);
          // If the very next token is a B sync, let B emit the board line first, then post-turn lines!
          const nextTok = tokens[ti + 1];
          if (nextTok && nextTok[0] === 'B') { pendingBoardAfterTurn = true; pendingPostTurn = post; }
          else {
            if (sim.initialized) out.push(formatBoard(sim, names, isCaps));
            if (post.length) out.push(...post);
          }
        }
        continue;
      }
      if (c === 'B') {
        applyTokenToSim(sim, tok);
        if (pendingBoardAfterTurn || ti === tokens.length - 1) {
          out.push(formatBoard(sim, names, isCaps));
          flushPostTurn();
          pendingBoardAfterTurn = false;
        }
        continue;
      }
      flushPostTurn();
      pendingBoardAfterTurn = false;

      if (c === '!') {
        const who = body[1], txt = unescText(body.slice(3));
        out.push(who === '0' ? 'You: ' + txt : who === '1' ? 'Seer: ' + txt : txt);
        continue;
      }
      if (c === 'v') {
        out.push('Eval: ' + body.slice(2) + '%');
        continue;
      }
      if (c === 'W') {
        const m = /^W([01])\s+(\S+)$/.exec(body);
        if (m) {
          const p = +m[1], how = m[2];
          if (how === 'claimed') out.push('You claim victory.');
          else if (how === 'resigned') out.push('You resign.');
          else out.push((p === 0 ? 'You win' : bot + ' wins') + (how === 'caps' ? ' by holding both capitals.' : '.'));
        }
        continue;
      }

      const p = body[1] === '0' ? 0 : 1;
      const pre = p === 0 ? 'You: ' : botPre;
      let line = null, m;

      if (c === 'd') {
        m = /^d[01](\*?)\s+(\d+)$/.exec(body);
        if (m) line = p === 0 ? (m[1] ? 'You: are given ' + nm(+m[2]) + '.' : 'You: pick ' + nm(+m[2]) + '.') : pre + 'picks ' + nm(+m[2]) + '.';
      } else if (c === 'p') {
        const pairs = body.slice(3).split(',').map(x => x.split(':').map(Number));
        if (meta && meta.to) line = 'You: Your ' + pairs[0][1] + ' unplaced troops go on ' + nm(pairs[0][0]) + '.';
        else line = (p === 0 ? 'You: place ' : pre + 'placed ') + pairs.map(([i, n]) => n + ' on ' + nm(i)).join(p === 0 ? ', ' : ' and ') + '.';
      } else if (c === 'c') {
        const idx = +body.slice(3);
        line = p === 0 ? 'You: make ' + nm(idx) + ' your capital.' : pre + 'makes ' + nm(idx) + ' its capital.';
      } else if (c === 'r') {
        const pairs = body.slice(3).split(',').map(x => x.split('+').map(Number));
        if (meta && meta.to) line = 'You: Your ' + pairs[0][1] + ' undeployed troops go on ' + nm(pairs[0][0]) + '.';
        else line = (p === 0 ? 'You: deploy ' : pre + 'deploys ') + pairs.map(([i, n]) => n + ' on ' + nm(i)).join(', ') + '.';
      } else if (c === 'A') {
        m = /^A[01]\s+(\d+)>(\d+)\s+(\d+)v(\d+)([=x])(\d+)$/.exec(body);
        if (m) {
          const f = +m[1], w = +m[2], a = m[3], d = m[4], won = m[5] === '=', rem = m[6];
          const oddsNote = meta && meta.p !== undefined ? ' [' + meta.p + '%]' : '';
          if (p === 0) line = 'You: attack ' + nm(w) + ' from ' + nm(f) + ', ' + a + ' against ' + d + oddsNote + (won ? ': you take it with ' + rem + ' left.' : ': the attack fails, and ' + nm(w) + ' holds with ' + rem + '.');
          else line = pre + 'attacks ' + nm(w) + ' from ' + nm(f) + ', ' + a + ' against ' + d + oddsNote + (won ? ': takes it with ' + rem + ' left.' : ': fails, and ' + nm(w) + ' holds with ' + rem + '.');
        }
      } else if (c === 'S') {
        m = /^S[01]\s+(\d+)>(\d+)\s+(\d+)v(\d+)([=x])(\d+)$/.exec(body);
        if (m) {
          const f = +m[1], w = +m[2], a = m[3], d = m[4], won = m[5] === '=', rem = m[6];
          let paren = '';
          if (meta && meta.tp !== undefined && meta.bp !== undefined) {
            paren = ' (true dice, ' + meta.tp + '% against Blitz ' + meta.bp + '%';
            if (meta.sw) { const [sa, sd] = meta.sw.split('v'); paren += '; once it was ' + sa + ' against ' + sd + ', Blitz gave the better chance, so it blitzed the rest'; }
            paren += ')';
          }
          line = pre + 'slow-rolls ' + nm(w) + ' from ' + nm(f) + ', ' + a + ' against ' + d + paren + (won ? ': takes it with ' + rem + ' left.' : ': fails, and ' + nm(w) + ' holds with ' + rem + '.');
        }
      } else if (c === 'O') {
        if ((m = /^O[01]\s+(\d+)>(\d+)\s+(\d+)v(\d+)>(\d+)v(\d+)$/.exec(body))) {
          line = pre + 'rolls once on ' + nm(+m[2]) + ' from ' + nm(+m[1]) + ', ' + m[3] + ' against ' + m[4] + ': now ' + m[5] + ' against ' + m[6] + '.';
        } else if ((m = /^O0\s+(\d+)\s+([0-9-]+)v([0-9-]+)\s+(\d+)v(\d+)(?:=(\d+))?$/.exec(body))) {
          line = m[6] !== undefined
            ? 'You: roll ' + m[2] + ' against ' + m[3] + ' at ' + nm(+m[1]) + ', and take it with ' + m[6] + ' left.'
            : 'You: roll ' + m[2] + ' against ' + m[3] + ' at ' + nm(+m[1]) + ' (' + m[4] + ' against ' + m[5] + ').';
        }
      } else if (c === 'm') {
        if ((m = /^m0\s+(\d+)>(\d+)\s+(\d+)\/(\d+):(\d+)$/.exec(body))) {
          line = 'You: move ' + m[3] + ' of ' + m[4] + ' into ' + nm(+m[2]) + ', leaving ' + m[5] + ' on ' + nm(+m[1]) + '.';
        } else if ((m = /^m[01]\s+(\d+)>(\d+)\s+(\d+):(\d+)$/.exec(body))) {
          line = (p === 0 ? 'You: move ' : pre + 'moves ') + m[3] + ' into ' + nm(+m[2]) + ', leaving ' + m[4] + ' on ' + nm(+m[1]) + '.';
        }
      } else if (c === 'f') {
        m = /^f[01]\s+(\d+)>(\d+)\s+(\d+)$/.exec(body);
        if (m) {
          let evNote = '';
          if (meta && meta.ev !== undefined && String(meta.ev).includes('>')) {
            const [ea, eb] = String(meta.ev).split('>');
            evNote = ' (eval ' + ea + '% → ' + eb + '%)';
          }
          line = (p === 0 ? 'You: fortify ' : pre + 'fortifies ') + m[3] + ' from ' + nm(+m[1]) + ' to ' + nm(+m[2]) + evNote + '.';
        }
      } else if (c === 'k') {
        const rest = body.slice(3);
        if (p === 1 && /^\d+$/.test(rest)) line = pre + 'earns a card. It holds ' + rest + '.';
        else if (rest === 'W') line = 'You: earn a card: Wild.';
        else if (/^[ICA]\d+$/.test(rest)) line = 'You: earn a card: ' + CODE_TO_SYM[rest[0]] + ', ' + nm(+rest.slice(1)) + '.';
      } else if (c === 'x') {
        const rest = body.slice(3);
        if (rest === '-') line = pre + 'holds its cards instead of trading.';
        else if ((m = /^([ICAW]{3}|\?)\+(\d+)(?:\+(\d+))?$/.exec(rest))) {
          const sp = m[3] !== undefined ? ', with 2 more on ' + nm(+m[3]) : '';
          if (m[1] === '?') line = 'You: Your cards are traded in for ' + m[2] + ' troops' + sp + '.';
          else {
            const syms = m[1].split('').map(ch => CODE_TO_SYM[ch] || ch).join(', ');
            line = (p === 0 ? 'You: trade in ' : pre + 'trades in ') + syms + ' for ' + m[2] + ' troops' + sp + '.';
          }
        }
      } else if (c === 'u') {
        line = 'You: undo your ' + unescText(body.slice(3)) + '.';
      }

      applyTokenToSim(sim, tok);
      if (line) {
        if (meta && meta.conf !== undefined) line += ' [conf ' + meta.conf + '%]';
        out.push(line);
      }
    }
    flushPostTurn();
    return out.join('\n');
  }

  // Step through every event in an RCL record and return exact board states for visual replay or off-screen simulation.
  // Returns array of { idx, tok, meta, turn, cur, o, t, cards, tv, cap } (at turn starts if turnsOnly=true, or every step).
  function replay(rec, mapData, turnsOnly) {
    const names = mapNames(mapData);
    const sim = makeSim(names.length, rec.bz || []);
    const tokens = splitEvents(rec.ev);
    const frames = [];
    for (let i = 0; i < tokens.length; i++) {
      const tok = tokens[i];
      const { body, meta } = splitMeta(tok);
      applyTokenToSim(sim, tok);
      if (turnsOnly) {
        if (body[0] === 'T') {
          // If the next token is a B sync, apply it before snapshotting the turn start
          if (i + 1 < tokens.length && tokens[i + 1][0] === 'B') {
            i++;
            applyTokenToSim(sim, tokens[i]);
          }
          frames.push(Object.assign({ idx: i, tok, meta }, cloneState(sim)));
        }
      } else {
        frames.push(Object.assign({ idx: i, tok, meta }, cloneState(sim)));
      }
    }
    return frames;
  }

  // File-level NDJSON (.rcl.jsonl) pack/parse with a self-describing Line-1 AI key header.
  function fileHeader(extra) {
    return Object.assign({
      _rcl: VERSION,
      exported: new Date().toISOString(),
      spec: 'docs/RCL_KEY.md',
      key: {
        p: '0=You,1=Bot,-=Sys',
        ev: 'T=turn,B=boardSync(+You/-Bot/0Bliz|c0,c1,tv[|cp0,cp1]),d=draft,p=place,c=cap,r=deploy,A=blitz(=rem win/xrem fail),S=slowRoll,O=oneRoll,m=moveIn,f=fortify,k=card,x=trade(-=hold),u=undo,v=eval,W=win,!=note',
        ext: '@k=v optional per-event metadata (T:@tr,@inc,@bon,@cb,@ev,@sec,@nc=1,@fin=cap|elim; A:@p=blitz%,@conf; f:@ev=pre>post,@conf; S:@tp,@bp,@sw)'
      }
    }, extra || {});
  }

  function packFile(records, headerExtra) {
    const lines = [JSON.stringify(fileHeader(headerExtra))];
    for (const r of records) lines.push(JSON.stringify(r));
    return lines.join('\n') + '\n';
  }

  function parseFile(text) {
    let header = null;
    const games = [];
    for (const ln of String(text || '').split(/\r?\n/)) {
      const s = ln.trim();
      if (!s) continue;
      const obj = JSON.parse(s);
      if (obj._rcl !== undefined) header = obj;
      else if (obj.v !== undefined) games.push(obj);
    }
    return { header, games };
  }

  return {
    VERSION, mapNames, isRcl, isRclString,
    encode, decode, replay,
    fileHeader, packFile, parseFile,
    splitEvents, splitMeta, tradeVal
  };
});
