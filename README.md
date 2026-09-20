# 🐘 Vinayaka Run

A simple, colourful **2D Ganesh-festival adventure** web game. Open the site and play — your best festival score is saved in your browser. No login, no backend — just **one static server**.

A **4-Act journey** through Ganesh Utsav (art comes from the four Act sheets in `game/images/`):

1. **Bring Bappa Home** — carry the palanquin to the mandapam: change lanes to dodge obstacles, **hold LOWER** to duck under low banners, pick the right route at forks. Collisions wobble Bappa and drain the **Balance** meter (not game over).
2. **Prepare the Mandapam** — tap to place garlands, torans, diyas, rangoli… then a short peaceful **puja**.
3. **Laddu Auction + Celebration** — **BID / STOP** against funny NPC bidders, win the giant laddu, then pump the **Bappa Energy** meter to *Ganapati Bappa Morya!*
4. **Visarjan** — a bigger procession to the river, then a respectful immersion cinematic.

---

## Play it

```bash
cd game
npm start
```
Then open **http://localhost:8080**.

**Act 1 & 4 (procession):** `↑`/`↓` or swipe = change side · hold `Space` / **LOWER** = duck under banners · `←`/`→` or tap left/right = choose route at forks.
**Act 2:** tap to place decorations. **Act 3:** tap **BID** / **STOP**, then tap fast to raise energy.

> You can also just double-click `index.html`, but running the server is recommended so images load reliably.

---

## Tech stack (kept deliberately simple)

| Part | Choice |
|------|--------|
| Rendering | HTML5 `<canvas>` 2D |
| Language | Vanilla JavaScript (no framework, no build step) |
| Server | one tiny static file server (`server.mjs`) |
| High score | `localStorage` |
| Frontend tooling | **npm** (`package.json`) |
| Asset (image) tooling | **Poetry** (`pyproject.toml`) |

---

## Project layout — two clear folders

```
game/                    the playable 2D site (frontend). Run npm here.
  index.html             entry point (loads css + js in order)
  server.mjs             the single static server
  package.json           npm scripts: start / check / slice
  css/style.css          menus / HUD / game-over styling
  js/
    config.js            canvas setup + tunables (speed, gravity, …)
    utils.js             small helpers
    assets.js            sprite loader (uses PNGs if present, else code art)
    world.js             state, player, spawners, particles
    art.js               ALL drawing (sprite → procedural fallback)
    game.js              input, update, render, Visarjan, main loop
  assets/
    sheets/              the two source art sheets you provided
    characters/          sliced Ganesha frames (run/jump/slide/…)
    environment/         sliced background panels
    devotees/ obstacles/ collectibles/   (empty — see "Art" below)
  tools/headless_check.mjs   runs the game headlessly to catch errors

building_images/         Python image tooling only (its own Poetry env). Run poetry here.
  slice_assets.py        cuts the sheets → ../game/assets/*/*.png
  pyproject.toml         Poetry deps (Pillow, numpy)
```

---

## Art

The game runs on **built-in procedural (code-drawn) art**, so it looks complete even with zero image files. When matching PNGs exist under `assets/`, they're used automatically instead.

Currently sliced from your sheets and **used in-game**:
- **Ganesha** — 8 animation frames (run ×3, jump, slide, collect, hit, idle) → the player.
- **Backgrounds** — distant river/ghat panorama + street backdrop → parallax layers.

Kept as **procedural art for now** (they overlap on the sheet and don't slice cleanly): devotees, obstacles, coins/power-ups. They're fully themed and animated, and easy to swap later.

### Re-slice / add your own art

```bash
cd building_images
poetry install                        # one-time (Pillow, numpy → building_images/.venv)
poetry run python slice_assets.py     # reads ../game/assets/sheets → writes ../game/assets/*
# or, from game/:  npm run slice
```
To use your own individual art instead, just drop PNGs into the `game/assets/` sub-folders using the filenames listed in `game/js/assets.js` (`ASSET_MANIFEST`). Any missing file falls back to code art — nothing breaks.

---

## Develop

```bash
cd game && npm run check     # headless run of the whole game loop — catches JS errors
```

---

## Ship to Android later (optional, no code changes)

1. **Easiest:** host the folder anywhere static (GitHub Pages, Netlify) and open on the phone → "Add to Home Screen".
2. **Real APK:** wrap with [Capacitor](https://capacitorjs.com/) — same files become a native app.

---

## Tuning

Everything gameplay-related lives in `js/config.js` (`CFG`): run speed, jump height,
gravity, difficulty ramp, power-up durations, procession pressure. Change a number, refresh.
