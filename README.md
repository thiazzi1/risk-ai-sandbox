# Risk AI Sandbox

A standalone browser Risk sandbox for playing and testing 1v1 Risk AI bots across World Domination and Capital Conquest—including neural networks (**Kappa**, **Alpha**, **Zero**) and search/heuristic bots (**Seer 6 Lite**, **Seer C1**).

**Play live:** https://thiazzi1.github.io/risk-ai-sandbox/

## Included Bots & Maps
- **Simple World (`sw`):** `Kappa SW11g` (Capital Conquest), `Alpha SW5` (World Domination), `Seer C1` (Capital Conquest), `Seer 6 Lite` (World Domination)
- **Brazil (`br`):** `Kappa B3` (Capital Conquest), `Seer C1` (Capital Conquest), `Seer 6 Lite` (World Domination)
- **Supermax Prison (`sm`):** `Alpha SM8` (World Domination), `Seer C1` (Capital Conquest), `Seer 6 Lite` (World Domination)
- **Mini-Risk (`mr`):** `Zero MR1` (World Domination)
- **Jules Verne (`mi`):** `Alpha JV2`, `Alpha JV1` (World Domination), `Seer C1` (Capital Conquest), `Seer 6 Lite` (World Domination)
- **Castle (`ca`):** `Kappa CA2` (Capital Conquest), `Seer C1` (Capital Conquest), `Seer 6 Lite` (World Domination)
- **France (`fr`):** `Kappa FR2` (Capital Conquest), `Seer C1` (Capital Conquest), `Seer 6 Lite` (World Domination)

All games against bots, replays, and move logs are stored locally in each player's browser (`IndexedDB` + `localStorage`) and can be exported via **Menu → Battle diary → Export logs**.

## Online 1v1
Hidden for now: set `SHOW_ONLINE` to `true` in `js/ui.js` to bring the button back.

**Online** on the first screen lists the games that are open now. Join one, or open your own (map, mode, first move, territory selection, blizzards, timer) and wait for somebody to join. It works like the online duels in Make No Treaty: the free public [PeerJS](https://peerjs.com) service introduces the two devices, which then talk to each other directly, so each can see the other's internet address. There is no server of our own.
- Everybody sees themselves as blue. The player to move plays on their own device; the other one sees each move as it is made. The opening placement is done by both at once and shown when both have confirmed.
- Undo reaches only what the other player hasn't seen yet. There is no pause.
- After a dropped connection or a reloaded page the game carries on by itself. If the page was closed, **Online** offers to rejoin (for three hours).
- Online games are not kept in the battle diary. The battle log and the replay work as usual.

The code is `js/online.js`, with a few hooks in `js/ui.js` marked by `online()`. `vendor/peerjs.min.js` (MIT licence) is only loaded when somebody taps Online. **After changing what the two devices send each other, raise `V` at the top of `js/online.js`:** old and new pages then keep separate lists, and an old page is told to reload. To test on one computer, run a [PeerServer](https://github.com/peers/peerjs-server) and set `window.NETOPT` (for example `{host:'127.0.0.1',port:9000,path:'/'}`) before tapping Online.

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
