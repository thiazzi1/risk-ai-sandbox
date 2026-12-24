# Risk AI Sandbox

A standalone browser Risk sandbox for playing and testing 1v1 Risk AI bots across World Domination and Capital Conquest—including neural networks (**World Dom** and **Caps** bots, named after the mode and map they play) and two untrained rule-and-search bots (**World Dom Untrained**, **Caps Untrained**).

**Play live:** https://thiazzi1.github.io/risk-ai-sandbox/

## Included Bots & Maps
- **Simple World (`sw`):** `Caps Simple World 11g`, `World Dom Simple World 5`, `Caps Untrained`, `World Dom Untrained`
- **Brazil (`br`):** `Caps Brazil 3`, `Caps Untrained`, `World Dom Untrained`
- **Supermax Prison (`sm`):** `World Dom Supermax 8`, `Caps Untrained`, `World Dom Untrained`
- **Mini-Risk (`mr`):** `World Dom Mini-Risk 1`
- **Jules Verne (`mi`):** `World Dom Jules Verne 2`, `World Dom Jules Verne 1`, `Caps Untrained`, `World Dom Untrained`
- **Castle (`ca`):** `Caps Castle 2`, `Caps Untrained`, `World Dom Untrained`
- **France (`fr`):** `Caps France 2`, `Caps Untrained`, `World Dom Untrained`

Names changed on 24 Dec 2026: `Alpha` became `World Dom`, `Kappa` became `Caps`, `Seer 6 Lite` became `World Dom Untrained` and `Seer C1` became `Caps Untrained`. Logs exported before that use the old names; the battle diary lists old games under the new ones.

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
- **Adding a bot:** give it a short plain `desc` in `bots.json`; it is shown under the bot's name in the setup. `noEval: true` hides the on-screen evaluation for it.
- **Adding a new trained neural network:** Convert a checkpoint JSON to Float16 weights and register it in `bots.json` in one command:
  ```bash
  python3 tools/to_browser.py <checkpoint.json> <key> "<Display Name>" <map> [--c1] [--fp32] --add
  ```
- **Adding a new map:** Add `maps/<id>.json` (following `maps/br.json`) and register it in `maps.json`.
