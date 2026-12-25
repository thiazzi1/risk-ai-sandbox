# Risk AI Sandbox

A standalone browser Risk sandbox for playing and testing 1v1 Risk AI bots across World Domination and Capital Conquest—including neural networks (**Kappa**, **Alpha**, **Zero**) and search/heuristic bots (**Seer 6 Lite**, **Seer C1**).

**Play live:** https://thiazzi1.github.io/risk-ai-sandbox/

## Included Bots & Maps
- **Simple World (`sw`):** `Kappa SW11g` (Capital Conquest), `Alpha SW5` (World Domination), `Seer C1`, `Seer 6 Lite`
- **Brazil (`br`):** `Kappa B3` (Capital Conquest), `Seer C1`, `Seer 6 Lite`
- **Supermax Prison (`sm`):** `Alpha SM8` (World Domination), `Seer C1`, `Seer 6 Lite`
- **Mini-Risk (`mr`):** `Zero MR1` (World Domination)
- **Jules Verne (`mi`):** `Alpha JV2`, `Alpha JV1` (World Domination), `Seer C1`, `Seer 6 Lite`
- **Castle (`ca`):** `Kappa CA2` (Capital Conquest), `Seer C1`, `Seer 6 Lite`
- **France (`fr`):** `Kappa FR2` (Capital Conquest), `Seer C1`, `Seer 6 Lite`

All games, replays, and move logs are stored locally in each player's browser (`IndexedDB` + `localStorage`) and can be exported via **Menu → Battle diary → Export logs**.

## Running Locally
No build step or external dependencies required:

```bash
python3 server.py 8000
# Open http://localhost:8000/index.html
```

## Extending the Sandbox
- **UI tweaks:** Edit `index.html`, `styles.css`, or `js/ui.js` and refresh.
- **After changing any CSS or JS file:** change the `?v=` number on every link in `index.html` (all the same). GitHub Pages lets browsers keep files for 10 minutes, and without a new number a phone can end up with the new page and the old script, or the reverse.
- **Adding a bot:** `noEval: true` in `bots.json` hides the on-screen evaluation for it.
- **Adding a new trained neural network:** Convert a checkpoint JSON to Float16 weights and register it in `bots.json` in one command:
  ```bash
  python3 tools/to_browser.py <checkpoint.json> <key> "<Display Name>" <map> [--c1] [--fp32] --add
  ```
- **Adding a new map:** Add `maps/<id>.json` (following `maps/br.json`) and register it in `maps.json`.
