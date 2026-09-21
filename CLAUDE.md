# CLAUDE.md — Vinayaka Game

Guidance for AI agents and developers working in this repo.

---

## What this is
**Vinayaka Run** — a colourful **Ganesh-festival game** featuring both:
1. **3D Tractor Yatra (Active Gameplay)**: An endless 3D third-person runner built with **Three.js**. The player steers Lord Ganesha's decorated tractor+trolley down a festive **2-lane** avenue, dodging **rubber speed breakers**, collecting **boondi laddus**, and using celebration boosts. The avenue is lined with **real 3D buildings** (downloaded GLB models), roadside **trees, ornate street lamps, and market stalls**, under a chroma-keyed **cloud sky**.
2. **4-Act 2D Narrative Journey**: A canvas-based cultural adventure (Bring Bappa Home, Mandapam Decoration, Laddu Auction, Visarjan).

### Core Design Principles:
- **Zero Heavy Backends**: Runs completely from a tiny static server (`game/server.mjs`) with no external database or login.
- **Offline Capable**: Three.js and GLTFLoader are vendored locally in `game/js/lib/` with local `.glb` models.
- **Web-light**: The 3D scene must load fast — prefer low-poly game-ready GLBs and small textures; decimate/downscale heavy downloads before use.
- **Respectful & Joyful**: Collisions cause a wobble / joy drain, never gruesome defeat.
- **Score Persistence**: Best festival score is saved in browser `localStorage`.

---

## Tech Stack & Tooling

| Domain | Tooling |
|--------|---------|
| **Frontend 3D** | Three.js (WebGL, PBR materials, shadows, particle systems) |
| **Frontend 2D** | HTML5 `<canvas>` 2D context |
| **3D Asset Prep** | Blender 5.x headless Python (`/Applications/Blender.app/Contents/MacOS/Blender`) |
| **Image Processing** | Python venv in `building_images/.venv` (Pillow, numpy) |
| **Audio** | Pure procedural Web Audio API synthesis (`game/js/audio.js`) |
| **Server** | Zero-dependency Node static server (`game/server.mjs`) |

Third-party 3D models are downloaded from Sketchfab / Poly Pizza (mostly **CC-BY** / CC0). See **Credits** below — attribution is required for CC-BY assets.

---

## Commands

### Running the Web Game
```bash
cd game
npm start        # Serves http://localhost:8080
```

### Environment / Asset Pipeline (Blender + Python)
The 3D scene is assembled from downloaded GLBs plus a few generators:
```bash
# Rebuild the 4 modular street blocks (road floor + set-back facade walls, from
# the processed facade_L/R images). Walls are HIDDEN in-game but still exported.
/Applications/Blender.app/Contents/MacOS/Blender --background --python building_images/build_all_street_blocks.py

# Pre-process facade wall images (crop road strip, fade top into sky, bake normal maps)
building_images/.venv/bin/python building_images/process_facades.py

# Chroma-key the green-screen sky image -> transparent game/images/sky_clouds.png
building_images/.venv/bin/python building_images/chroma_key_sky.py

# Remove the stone pedestal from the Ganesha idol GLB and reseat its base
/Applications/Blender.app/Contents/MacOS/Blender --background --python building_images/process_idol.py
```

---

## Repository Layout

```
game/
  index.html            Game entrypoint, 3D HUD, and overlays
  server.mjs            Static server supporting HTML, JS, GLB, PNG
  css/style.css         Glassmorphism HUD, overlays, and controls
  js/
    game3d.js           Three.js 3D Tractor Runner engine (see Key Systems below)
    audio.js            Web Audio SFX synthesizer
    lib/                Vendored Three.js & GLTFLoader modules
    [act1..4, art].js   2D narrative mode modules
  assets/
    environment/
      street_wide/_b/_curve_l/_curve_r.glb   Road blocks (road floor + hidden facade walls)
      buildings/        Side buildings + stalls (bld_house, bld_cinema, bld_inn,
                        bld_residential, bld_market, bld_stalls)
      trees/            Roadside trees (tree_a.glb, +tree_b/c if added)
    characters/         tractor_new.glb (tractor+trolley), ganesha.glb (idol)
    images/             facade_L/R_proc + _nrm, road pavers, sky_clouds.png, HUD art

building_images/        Asset prep pipeline (Python venv + Blender scripts)
  build_all_street_blocks.py  Builds the 4 road blocks from processed facades
  process_facades.py          Crop road / sky-fade / normal-map the facade images
  chroma_key_sky.py           Green-screen -> transparent cloud sky
  process_idol.py             Strip the idol's stone base, reseat at origin
  export_village_buildings.py Legacy: exports the (unused) CGTrader village houses
```

---

## Key Systems in `game3d.js`
- **Lanes**: `this.lanes` drives everything (currently 2 lanes `[-2.1, 2.1]`). Lane count, clamping, and spawning all derive from it — change the array to change lane count.
- **Road curvature — two mechanisms, don't mix them per object**:
  - `applyWorldCurve(material)` bends geometry in the **vertex shader** (object space). Correct for the road/walls and for props with **identity transform + scale 1** (e.g. the procedural lamp posts).
  - **JS curve** (`recycleProps` / `recycleBuildings`): for any GLB that is **scaled or rotated** (buildings, trees, stalls), do NOT use the shader — a group scale/rotation multiplies/flips the object-space offset and makes it drift onto the road. Instead mark `userData.jsCurve = true` + `userData.baseX`, and set `position.x = baseX + uCurveX * dist²` each frame.
- **Roadside props** (`initRoadsideProps`): lamps (procedural) / trees / stalls cycle down both sidewalks, recycled by z. `wrapCentered()` centres each GLB on its footprint (base at y=0) so placement/clearance is predictable.
- **Side buildings** (`loadBuildings`/`initBuildingRows`): 3D building GLBs scaled to target heights, set back behind the sidewalk, JS-curved.
- **Tractor**: outer group `this.tractor` gets the drive animation (steady vibration, gentle sway, boost pitch); an inner group holds the oriented+scaled model; the Ganesha idol is parented on the trolley. Note: this tractor model's wheels are merged into body meshes, so wheels do **not** spin.
- **Camera**: raised rear chase cam with speed/boost-reactive FOV, looking well ahead so the tall tractor+idol don't block the road.

---

## Guidelines for Code Changes
- Keep frontend modules clean, self-contained, vanilla ESM (`import`/`export`).
- Keep the 3D scene web-light: decimate high-poly downloads and downscale textures.
- When adding scaled/rotated GLB props, use the **JS curve** path, never `applyWorldCurve` (see above).
- Ensure all static assets (especially `.glb`) load with proper MIME types.
- Always maintain touch/mobile support alongside desktop keyboard controls.

---

## Credits (third-party CC-BY assets)
- Roadside tree — Quaternius (Poly Pizza)
- Buildings — Kay Lousberg, Poly by Google, Quaternius
- Tractor + trailer — Mehdi Shahsavan (Sketchfab, CC-BY)
- Ganesha idol — 3D Zephyr photoscan (Sketchfab)
