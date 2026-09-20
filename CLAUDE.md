# CLAUDE.md — Vinayaka Run

Guidance for Claude working in this repo. Read this first.

## What this is
**Vinayaka Run** — a simple, colourful **2D Ganesh-festival adventure** (web game).
It is a **4-Act narrative journey**, not an endless runner:

1. **Act 1 · Bring Bappa Home** — carry the Ganesha palanquin through festival streets
   to the mandapam. Dodge obstacles (lanes), **lower the palanquin** under low banners,
   pick the right route at forks. Collisions drain a **Bappa Balance** meter (wobble,
   NOT game over).
2. **Act 2 · Prepare the Mandapam** — quick tap-to-place decorating, then a short,
   peaceful **puja** cinematic. Ends: "Bappa has arrived. The celebration has begun."
3. **Act 3 · Laddu Auction + Celebration** — BID / STOP against funny NPC bidders, then
   pump a **Bappa Energy** meter to "GANAPATI BAPPA MORYA!"
4. **Act 4 · Visarjan** — a bigger procession (reuses Act 1) to the river, then a
   respectful immersion cinematic. Ends: "VISARJAN COMPLETE" + eco message. Then Play Again.

Design intent (owner):
- **Keep it simple**, understandable in seconds. One static server, no login, no backend.
- Gameplay inspiration from Subway Surfers / Temple Run — **never copy** their assets/branding.
- Devotees are joyful festival participants, **never enemies**. Ganesha & the festival stay
  respectful. Humour comes from the auction/NPCs, never from Ganesha. Visarjan is completion,
  not defeat.
- High score = **festival score** across acts, saved in `localStorage`.

## Stack (deliberately minimal)
- **Vanilla JavaScript + HTML5 `<canvas>` 2D.** No framework/bundler/build step.
- Frontend tooling = **npm** (`game/package.json`). Image tooling = **Poetry**
  (`building_images/pyproject.toml`, in-project `.venv`). Poetry is offline tooling, NOT a server.

## Repo layout — TWO top-level folders
```
game/              the playable 2D site (frontend) + node tooling — run npm here
building_images/   Python image tooling ONLY (its own Poetry env) — run poetry here
CLAUDE.md README.md
```

## Commands
Frontend — inside `game/`:
```bash
npm start        # the single static server → http://localhost:8080
npm run check    # headless run of ALL acts/scenes (catches JS errors)
```
Image tooling — inside `building_images/`:
```bash
poetry install
poetry run python build_atlas.py    # game/images/act_N.png -> transparent game/assets/atlas/actN.png
poetry run python slice_assets.py   # (legacy) slices the older two sheets; not used by the 4-act game
```
No browser/Godot here; validate with `npm run check` and `node --check game/js/*.js`.

## Architecture (frontend — scene-based, small files on purpose)
```
game/
  index.html          loads css + the JS files IN ORDER (classic scripts, shared globals)
  server.mjs          the ONE static server (zero deps)
  css/style.css       loading screen + toast (all in-game UI is canvas-drawn)
  js/config.js        canvas+DPR setup, VW/VH virtual res, CFG tunables, STATE (legacy) 
  js/utils.js         rand/clamp/aabb/roundRect/toast
  js/assets.js        ASSET_MANIFEST + loader; loads the 4 Act atlases (+ legacy sprites)
  js/atlas.js         REG[] named sub-rects inside the atlases + regDraw() + strip helper
  js/world.js         SCENE MANAGER (Scenes, goScene, CUR), RUN state, FX, canvas UI (btn/meter)
  js/art.js           shared drawing: sky/parallax, ground, water, PROCESSION, buttons, banners
  js/act1.js          Act 1 + makeProcession() runner (reused by Act 4)
  js/act2.js          Act 2 decorate + puja
  js/act3.js          Act 3 auction + celebration
  js/act4.js          Act 4 procession (via makeProcession) + Visarjan cinematic
  js/game.js          BOOT, main loop, input dispatch (key/tap/swipe/pointer), menu + help scenes
  assets/atlas/       act1..act4.png (transparent atlases — the art source of truth)
  tools/headless_check.mjs   stubs canvas/DOM, drives every act to catch runtime errors
building_images/
  build_atlas.py      white-bg -> transparent atlas (PIL floodfill from borders)
  images? (source)    NOTE: source sheets live in game/images/act_1..act_4.png
```

### Scene contract
`Scenes.<name> = { enter(opts?), update(dt), render(), onKey(code,down)?, onSwipe(dir)?,
onTap(x,y)?, onPointer(type,x,y)? }`. `goScene(name,opts)` switches. `game.js` routes input
to `CUR` and runs the loop; pointer taps first hit canvas buttons (`hitBtns`) then `onTap`.
Pointer coords are converted to logical units via `x/scale`.

## Art pipeline — the 4 Act sheets are the source of truth
- Source sheets: `game/images/act_1.png … act_4.png` (1536×1024, owner's own festival art:
  palanquin+Ganesha, devotees, mandapam, decorations, laddu/auction NPCs, ghat/water/boats).
- `build_atlas.py` converts each to a **transparent atlas** (`game/assets/atlas/actN.png`),
  flood-filling exterior white to alpha (keeps white kurtas inside outlines).
- `js/atlas.js` maps **named regions** to sub-rectangles; `regDraw(name,cx,cy,{h,flip,…})`
  draws them. **To re-frame a sprite, just edit its numbers in `REG` — no re-slicing.**
- If atlases are missing, code still runs but sprites won't show; procedural backgrounds remain.

## When editing
- After changing JS: `npm run check` must print `PASS`; `node --check` the file.
- Keep it **one server, no backend, no framework, no build step** (hard requirement).
- Keep devotees positive and Visarjan respectful. Auction humour only from NPCs.
- Ganesha is a deity (not a copyrighted character); use the owner's supplied art. Don't copy
  third-party game assets.
- Coordinates in `atlas.js` are best-effort; owner said minor imperfections are fine for now.

## Possible next steps
- Fine-tune atlas region rects; add pause; sound/music; Capacitor APK wrapper.
- Legacy endless-runner art (old ganesha frames, bg_far/bg_mid, slice_assets.py) is unused by
  the 4-act game but left in place; safe to remove later.
