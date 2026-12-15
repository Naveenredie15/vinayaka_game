# 🐘 Vinayaka Run — 3D & 2D Ganesh Festival Adventure

A simple, colourful **Ganesh-festival adventure** web game featuring both a high-energy **3D Tractor Runner** (Three.js) and a **4-Act 2D Narrative Journey** (HTML5 Canvas). 

Open the site and play — your best festival score is saved in your browser. No login, no backend — just **one static server**.

**▶️ Play now: [vinayaka-game-six.vercel.app](https://vinayaka-game-six.vercel.app)**

![Three.js](https://img.shields.io/badge/Three.js-000000?style=flat-square&logo=threedotjs&logoColor=white) ![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=flat-square&logo=javascript&logoColor=black) ![Blender](https://img.shields.io/badge/Blender-E87D0D?style=flat-square&logo=blender&logoColor=white) ![License: MIT](https://img.shields.io/badge/License-MIT-green?style=flat-square)

---

## 🎮 Modes

### 1. 🚜 3D Tractor Yatra (Active Mode)
An endless 3D third-person runner inspired by festival processions:
- **Vehicle**: A real 3D **tractor + trolley** carrying a Lord Ganesha idol on the bed.
- **Environment**: A festive **2-lane** avenue lined with **3D buildings** (shops, cinema, inn, houses), roadside **trees, ornate street lamps, and market stalls**, a paved sidewalk, and a bright **cloud sky**.
- **Gameplay**:
  - **2 Lanes**: Switch left/right to dodge **speed breakers** on the road.
  - **Collectibles**: Collect spinning **boondi laddus** for festival points.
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
- **Switch Lane (Left / Right)**: `←` / `→` or `A` / `D`
- **Speed Boost**: `Space` or `↑` / `W`
- **Audio Toggle**: Click 🔊 button (synthesized Web Audio, zero external sound files)
- **Mobile**: Touch screen buttons (`◀`, `🚀 BOOST`, `▶`) or swipe left/right

---

## 🛠️ Tech Stack

| Component | Choice |
|-----------|--------|
| **3D Rendering** | Three.js (WebGL, PBR materials, shadows, camera follow) |
| **2D Rendering** | HTML5 `<canvas>` 2D |
| **3D Modeling & Pipeline** | Downloaded CC GLB models + Blender 5.x headless Python (`build_all_street_blocks.py`, `process_idol.py`) |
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
│       ├── environment/               street_*.glb road blocks,
│       │   ├── buildings/             side buildings + market stalls (bld_*.glb)
│       │   └── trees/                 roadside trees (tree_*.glb)
│       ├── characters/                tractor_new.glb, ganesha.glb
│       └── images/                    facade_L/R textures, sky_clouds.png, HUD art
│
└── building_images/                   Asset prep pipeline (Python venv + Blender)
    ├── build_all_street_blocks.py     Builds 4 road blocks from processed facades
    ├── process_facades.py             Crop road / sky-fade / normal-map facades
    ├── chroma_key_sky.py              Green-screen sky → transparent cloud PNG
    └── process_idol.py                Strip the idol's stone base, reseat it
```

---

## 🙏 Credits

Third-party 3D models (CC-BY / CC0), used with thanks:
- **Roadside tree** — Quaternius (Poly Pizza)
- **Buildings** — Kay Lousberg, Poly by Google, Quaternius
- **Tractor + trailer** — Mehdi Shahsavan (Sketchfab)
- **Ganesha idol** — 3D Zephyr photoscan (Sketchfab)

---

## 🎨 Asset Pipeline

The 3D scene combines downloaded game-ready GLBs (buildings, trees, tractor, idol) with a few generators/processors:

```bash
# Rebuild the road blocks (road floor + set-back, hidden facade walls)
/Applications/Blender.app/Contents/MacOS/Blender --background --python building_images/build_all_street_blocks.py

# Pre-process the facade wall images (crop road, fade top to sky, normal maps)
building_images/.venv/bin/python building_images/process_facades.py

# Chroma-key the green-screen sky into a transparent cloud PNG
building_images/.venv/bin/python building_images/chroma_key_sky.py

# Strip the stone base off the Ganesha idol GLB
/Applications/Blender.app/Contents/MacOS/Blender --background --python building_images/process_idol.py
```
Downloaded models are decimated / texture-downscaled as needed to keep the web build light.

---

## 📄 License

Source code is released under the [MIT License](LICENSE). Third-party 3D models keep their original licenses (see Credits) and are **not** covered by MIT — check each author's terms before reusing them.

Contributions and ideas welcome — open an issue or PR. 🙏
