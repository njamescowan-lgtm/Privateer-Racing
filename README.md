# Privateer Racing

An installable phone app for downhill mountain bike racers. It includes an 18-week off-season strength program with guided timers, a training log, race weekends, a riding crew (coach, trainer, line scout, mechanic, nutritionist and sports psych), and mind and vision training.

Open the GitHub Pages link in Chrome on Android and tap **Install app**. Your log stays on your phone. To keep a copy, open **Settings › Backup**. Personal details such as your races, goals and local routes live only in your own data, never in this code.

## Code

- `index.html` is the app shell. Styles live in `css/app.css`.
- `js/*.js` are plain scripts loaded in order (no build step). They share one global scope, so a later file can use anything an earlier file defines.
- When you change the app, bump `VERSION` in `sw.js`. If you add a file, add it to the list in `sw.js` too.
- Before shipping, run `node tests/smoke.js` and `node tests/offline.js`. They need Playwright with Chromium.
- Data that should arrive with a release goes in `data/updates.json` as `[{"id": "...", "data": {<backup-shaped data>}}]`. Each id is merged once on the first launch after a safety copy. The repo is public, so keep personal data out of it.
