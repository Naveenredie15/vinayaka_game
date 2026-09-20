# CLAUDE.md — Vinayaka Game

Guidance for AI agents and developers working in this repo.

---

## What this is
**Vinayaka Run** — a colourful **Ganesh-festival game** featuring both:
1. **3D Tractor Yatra (Active Gameplay)**: An endless 3D third-person runner built with **Three.js**. The player steers Lord Ganesha's decorated tractor down a wide 17m festive avenue, dodging obstacles, collecting golden laddus, and using celebration boosts.
2. **4-Act 2D Narrative Journey**: A canvas-based cultural adventure (Bring Bappa Home, Mandapam Decoration, Laddu Auction, Visarjan).

### Core Design Principles:
- **Zero Heavy Backends**: Runs completely from a tiny static server (`game/server.mjs`) with no external database or login.
- **Offline Capable**: Three.js and GLTFLoader are vendored locally in `game/js/lib/` with local `.glb` models.
- **Respectful & Joyful**: Collisions cause a wobble / joy drain, never gruesome defeat. Devotees and celebrations remain vibrant and positive.
- **Score Persistence**: Best festival score is saved in browser `localStorage`.

---

## Tech Stack & Tooling

| Domain | Tooling |
|--------|---------|
| **Frontend 3D** | Three.js (WebGL, PBR materials, shadows, particle systems) |
| **Frontend 2D** | HTML5 `<canvas>` 2D context |
| **3D Asset Creation** | Blender 5.x headless Python (`/Applications/Blender.app/Contents/MacOS/Blender`) |
| **Image Processing** | Python (Poetry environment in `building_images/`) + Apple Vision ML |
| **Audio** | Pure procedural Web Audio API synthesis (`game/js/audio.js`) |
| **Server** | Zero-dependency Node static server (`game/server.mjs`) |

---

## Commands

### Running the Web Game
```bash
cd game
npm start        # Serves http://localhost:8080
```

### 3D Asset Pipeline (Blender CLI)
To regenerate or modify the 3D models:
```bash
# 1. Generate wide 3D street avenue (.glb + .blend)
/Applications/Blender.app/Contents/MacOS/Blender --background --python building_images/create_wide_street.py

# 2. Generate 3D Tractor + Ganesha vehicle (.glb + .blend)
/Applications/Blender.app/Contents/MacOS/Blender --background --python building_images/create_tractor_3d.py

# 3. Generate 3D Palanquin runner character (.glb + .blend)
/Applications/Blender.app/Contents/MacOS/Blender --background --python building_images/build_rear_ganesha_3d.py
```

### Image Tooling
```bash
cd building_images
poetry install
# Background removal & subject lifting
swift lift_subject.swift
```

---

## Repository Layout

```
game/
  index.html            Game entrypoint, 3D HUD, and overlays
  server.mjs            Static server supporting HTML, JS, GLB, PNG
  css/style.css         Modern glassmorphism HUD, overlays, and controls
  js/
    game3d.js           Three.js 3D Tractor Runner game engine
    audio.js            Web Audio SFX synthesizer (chimes, thud, dhol, morya)
    lib/                Vendored Three.js & GLTFLoader modules
    utils/              Three.js buffer geometry utilities
    [act1..4, art].js   2D narrative mode modules
  assets/
    environment/        street_wide.glb, street_corridor.glb, previews
    characters/         tractor_3d.glb, ganesha_palanquin_3d.glb
    atlas/              2D texture atlases
    images/             Source textures & cutouts

building_images/        3D Asset & Image Pipeline (Poetry)
  create_wide_street.py Generates wide 3D road corridor from road_block.png
  create_tractor_3d.py  Builds 3D tractor vehicle from multi-angle chroma art
  build_rear_ganesha_3d.py Builds 3D palanquin character
  lift_subject.swift    Apple Vision ML foreground isolation
  pyproject.toml        Python dependencies (Pillow, numpy)
```

---

## Guidelines for Code Changes
- Keep frontend modules clean, self-contained, and working with vanilla ESM (`import`/`export`).
- Ensure all static assets (especially `.glb`) load fast with proper MIME types.
- Always maintain touch/mobile support alongside desktop keyboard controls.
