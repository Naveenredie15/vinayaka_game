# 🐘 Vinayaka Run — 3D & 2D Ganesh Festival Adventure

A simple, colourful **Ganesh-festival adventure** web game featuring both a high-energy **3D Tractor Runner** (Three.js) and a **4-Act 2D Narrative Journey** (HTML5 Canvas). 

Open the site and play — your best festival score is saved in your browser. No login, no backend — just **one static server**.

---

## 🎮 Modes

### 1. 🚜 3D Tractor Yatra (Active Mode)
An endless 3D third-person runner inspired by festival processions:
- **Vehicle**: 3D Tractor carrying Lord Ganesha, decorated with yellow-orange marigold garlands and saffron Om flags.
- **Environment**: A wide 17-meter festive avenue (`street_wide.glb`) with stone pavers, streetlamps, flower crates, and traditional facades.
- **Gameplay**:
  - **3 Lanes**: Dodge roadblocks and flower crates across the wide street.
  - **Collectibles**: Collect spinning golden laddus/modaks for festival points.
  - **Bappa Joy Meter**: Collisions wobble the tractor and drain joy; laddus restore joy.
  - **Boost**: Hit `Space` or `W` for a celebration speed burst.

### 2. 🛕 4-Act Narrative Journey (2D Story Mode)
A 4-Act story through Ganesh Utsav:
1. **Bring Bappa Home** — carry the palanquin to the mandapam: change lanes to dodge obstacles, **hold LOWER** to duck under low banners, pick the right route at forks.
2. **Prepare the Mandapam** — tap to place garlands, torans, diyas, rangoli… then a short peaceful **puja**.
3. **Laddu Auction + Celebration** — **BID / STOP** against funny NPC bidders, win the giant laddu, then pump the **Bappa Energy** meter to *Ganapati Bappa Morya!*
4. **Visarjan** — a bigger procession to the river, then a respectful immersion cinematic.

---

## 🚀 How to Play

```bash
cd game
npm start
```
Then open **http://localhost:8080**.

### Controls:
- **Steer Left / Right**: `←` / `→` or `A` / `D`
- **Speed Boost**: `Space` or `↑` / `W`
- **Audio Toggle**: Click 🔊 button (synthesized Web Audio, zero external sound files)
- **Mobile**: Touch screen buttons (`◀`, `🚀 BOOST`, `▶`) or swipe left/right

---

## 🛠️ Tech Stack

| Component | Choice |
|-----------|--------|
| **3D Rendering** | Three.js (WebGL, PBR materials, shadows, camera follow) |
| **2D Rendering** | HTML5 `<canvas>` 2D |
| **3D Modeling & Pipeline** | Blender 5.x headless Python CLI (`create_wide_street.py`, `create_tractor_3d.py`) |
| **3D Formats** | glTF 2.0 binary (`.glb`) + Blender source (`.blend`) |
| **Image Tooling** | Python (Poetry, Pillow, NumPy) + Apple Vision ML (`lift_subject.swift`) |
| **Audio** | Procedural Web Audio API synthesizer (`audio.js`) |
| **Server** | Tiny zero-dependency Node static server (`server.mjs`) |

---

## 📁 Project Structure

```
vinayaka_game/
├── game/                              Playable frontend web game
│   ├── index.html                     Game entry point & 3D HUD
│   ├── server.mjs                     Static server (.html, .js, .glb, .png)
│   ├── package.json                   npm tooling
│   ├── css/style.css                  Modern glassmorphism HUD & menus
│   ├── js/
│   │   ├── game3d.js                  Three.js 3D Tractor Runner engine
│   │   ├── audio.js                   Zero-latency Web Audio SFX
│   │   ├── lib/                       Three.js modules & GLTFLoader
│   │   ├── utils/                     Three.js buffer geometry utilities
│   │   └── [act1-4, art, world].js    2D narrative game modules
│   └── assets/
│       ├── environment/               street_wide.glb, street_corridor.glb
│       └── characters/                tractor_3d.glb, ganesha_palanquin_3d.glb
│
└── building_images/                   3D & 2D Asset Generation Pipeline (Poetry)
    ├── pyproject.toml                 Python dependencies (Pillow, numpy)
    ├── create_wide_street.py          Generates wide 3D street corridor from 2D art
    ├── create_tractor_3d.py           Generates 3D tractor + Ganesha from chroma art
    ├── build_rear_ganesha_3d.py       Generates 3D palanquin rear runner model
    └── lift_subject.swift             Apple Vision neural foreground extractor
```

---

## 🎨 Asset Pipeline (2D to 3D)

To regenerate or adjust 3D models using Blender:

```bash
# Generate the wide 3D street corridor
/Applications/Blender.app/Contents/MacOS/Blender --background --python building_images/create_wide_street.py

# Generate the 3D tractor vehicle model
/Applications/Blender.app/Contents/MacOS/Blender --background --python building_images/create_tractor_3d.py
```
Models are automatically exported to `game/assets/` as optimized `.glb` files ready for the web.
