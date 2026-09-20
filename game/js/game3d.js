/**
 * game3d.js — Vinayaka 3D Tractor Run
 * Built with Three.js.
 * Endless 3D runner driving Lord Ganesha's tractor down the festive street corridor.
 */

import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/GLTFLoader.js';

class Game3D {
  constructor() {
    this.container = document.getElementById('game3d-container');
    this.canvas = document.getElementById('game3d-canvas');
    this.loader = new GLTFLoader();

    // Scene & Renderer
    this.scene = new THREE.Scene();
    const skyColor = new THREE.Color(0x7fc2eb);
    this.scene.background = skyColor;
    this.scene.fog = new THREE.Fog(skyColor, 180, 320);

    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      powerPreference: 'high-performance'
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    // Camera
    this.camera = new THREE.PerspectiveCamera(52, window.innerWidth / window.innerHeight, 0.2, 350);
    this.camTargetPos = new THREE.Vector3(0, 3.4, 6.2);
    this.camera.position.copy(this.camTargetPos);

    // Gameplay Lanes (Left, Center, Right)
    this.lanes = [-3.4, 0.0, 3.4];
    this.currentLane = 1; // 0=Left, 1=Center, 2=Right
    this.tractorTargetX = 0;
    this.tractorX = 0;
    this.tractorY = 0;
    this.tractorTilt = 0;
    this.tractorPitch = 0;

    // Game State
    this.state = 'TITLE'; // 'TITLE', 'PLAYING', 'WOBBLE', 'GAMEOVER'
    this.score = 0;
    this.distance = 0;
    this.laddus = 0;
    this.bappaJoy = 100; // 0 - 100
    this.speed = 22.0; // Units per second
    this.baseSpeed = 22.0;
    this.maxSpeed = 38.0;
    this.isBoosting = false;
    this.wobbleTimer = 0;

    // Road segments & modular variations
    this.roadSegments = [];
    this.roadSegmentLength = 40.0;
    this.blockTemplates = [];
    this.nextBlockIdx = 0;

    // Dynamic Road Curvature (Left -> Straight -> Right -> Straight alternating flow)
    this.curveState = 'STRAIGHT'; // 'STRAIGHT', 'LEFT', 'RIGHT'
    this.lastTurn = 'RIGHT'; // ensures first upcoming turn is LEFT
    this.curveX = 0.0;
    this.targetCurveX = 0.0;
    this.curveTimer = 2.0;
    this.uCurveX = { value: 0.0 };
    this.uCamZ = { value: 0.0 };

    // Collectibles & Obstacles
    this.collectibles = [];
    this.obstacles = [];
    this.spawnZ = -40;
    this.minSpawnInterval = 14;

    // Wheels references for spinning
    this.wheels = [];

    // Particle Systems
    this.particles = null;

    // Clock
    this.clock = new THREE.Clock();

    this.initLights();
    this.initParticles();
    this.initUI();
    this.setupEvents();
    this.loadAssets();

    this.animate = this.animate.bind(this);
    requestAnimationFrame(this.animate);
  }

  initLights() {
    // Warm festive sun light
    const ambientLight = new THREE.AmbientLight(0xffeedd, 1.2);
    this.scene.add(ambientLight);

    const hemisphereLight = new THREE.HemisphereLight(0xffeedd, 0x885533, 0.8);
    this.scene.add(hemisphereLight);

    this.sunLight = new THREE.DirectionalLight(0xfffaed, 2.5);
    this.sunLight.position.set(20, 40, 25);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.width = 1024;
    this.sunLight.shadow.mapSize.height = 1024;
    this.sunLight.shadow.camera.near = 10;
    this.sunLight.shadow.camera.far = 120;
    this.sunLight.shadow.camera.left = -15;
    this.sunLight.shadow.camera.right = 15;
    this.sunLight.shadow.camera.top = 15;
    this.sunLight.shadow.camera.bottom = -15;
    this.scene.add(this.sunLight);
  }

  initParticles() {
    // Marigold Petals floating in the air
    const count = 300;
    const geometry = new THREE.BufferGeometry();
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const scales = new Float32Array(count);

    const palette = [
      new THREE.Color(0xffaa00), // Marigold orange
      new THREE.Color(0xffd700), // Yellow
      new THREE.Color(0xee3322), // Vermillion red
      new THREE.Color(0xff7722), // Tangerine
    ];

    for (let i = 0; i < count; i++) {
      positions[i * 3 + 0] = (Math.random() - 0.5) * 24;
      positions[i * 3 + 1] = Math.random() * 8 + 0.5;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 120;

      const col = palette[Math.floor(Math.random() * palette.length)];
      colors[i * 3 + 0] = col.r;
      colors[i * 3 + 1] = col.g;
      colors[i * 3 + 2] = col.b;

      scales[i] = Math.random() * 0.25 + 0.15;
    }

    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    // Circle petal canvas texture
    const canvas = document.createElement('canvas');
    canvas.width = 32; canvas.height = 32;
    const ctx = canvas.getContext('2d');
    const rad = ctx.createRadialGradient(16, 16, 0, 16, 16, 16);
    rad.addColorStop(0, 'rgba(255,255,255,1)');
    rad.addColorStop(0.7, 'rgba(255,255,255,0.8)');
    rad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = rad;
    ctx.beginPath();
    ctx.arc(16, 16, 15, 0, Math.PI * 2);
    ctx.fill();

    const texture = new THREE.CanvasTexture(canvas);
    const material = new THREE.PointsMaterial({
      size: 0.35,
      map: texture,
      vertexColors: true,
      transparent: true,
      opacity: 0.85,
      depthWrite: false
    });

    this.petals = new THREE.Points(geometry, material);
    this.scene.add(this.petals);
  }

  applyWorldCurve(material) {
    if (!material) return;
    if (Array.isArray(material)) {
      material.forEach(m => this.applyWorldCurve(m));
      return;
    }
    if (material.userData && material.userData.hasCurveShader) return;
    material.userData = material.userData || {};
    material.userData.hasCurveShader = true;

    material.side = THREE.DoubleSide;

    const uCurveX = this.uCurveX;
    const uCamZ = this.uCamZ;

    const originalCompile = material.onBeforeCompile;
    material.onBeforeCompile = function (shader, renderer) {
      if (originalCompile) originalCompile(shader, renderer);
      shader.uniforms.uCurveX = uCurveX;
      shader.uniforms.uCamZ = uCamZ;

      shader.vertexShader = `
        uniform float uCurveX;
        uniform float uCamZ;
      ` + shader.vertexShader;

      shader.vertexShader = shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
        #include <begin_vertex>
        vec4 tempWorldPos = modelMatrix * vec4(transformed, 1.0);
        float curveDist = max(0.0, -(tempWorldPos.z - uCamZ));
        transformed.x += uCurveX * curveDist * curveDist;
        `
      );
    };
    material.needsUpdate = true;
  }

  async loadAssets() {
    const loadingEl = document.getElementById('loading');
    if (loadingEl) loadingEl.textContent = 'Loading 3D Festival Avenue…';

    try {
      // 1. Load All 4 Modular Street Blocks (Straight A, Curve L Vista, Straight B, Curve R Vista)
      const blockFiles = [
        'assets/environment/street_wide.glb',
        'assets/environment/street_curve_l.glb',
        'assets/environment/street_block_b.glb',
        'assets/environment/street_curve_r.glb'
      ];

      for (let idx = 0; idx < blockFiles.length; idx++) {
        const gltf = await this.loader.loadAsync(blockFiles[idx]);
        const blockScene = gltf.scene;
        blockScene.traverse((child) => {
          if (child.isMesh) {
            child.receiveShadow = true;
            if (child.material) {
              child.material.roughness = 0.85;
              child.material.side = THREE.DoubleSide;
              this.applyWorldCurve(child.material);
            }
          }
        });
        this.blockTemplates.push(blockScene);
      }

      // Create 8 connected road segments (320m continuous road ahead)
      // Cycling: [Block A, Left Curve, Block B, Right Curve, Block A, Left Curve, Block B, Right Curve]
      const blockSeq = [0, 1, 2, 3, 0, 1, 2, 3];
      for (let i = 0; i < blockSeq.length; i++) {
        const templateIdx = blockSeq[i];
        const seg = this.blockTemplates[templateIdx].clone();
        seg.position.set(0, 0, -i * this.roadSegmentLength);
        this.scene.add(seg);
        this.roadSegments.push(seg);
      }

      // 2. Load 3D Tractor Vehicle
      if (loadingEl) loadingEl.textContent = 'Loading Lord Ganesha’s Tractor…';
      const tractorGltf = await this.loader.loadAsync('assets/characters/tractor_3d.glb');
      this.tractor = tractorGltf.scene;

      const texLoader = new THREE.TextureLoader();
      this.tractorTexStraight = texLoader.load('images/tractor_straight.png');
      this.tractorTexStraight.colorSpace = THREE.SRGBColorSpace;
      this.tractorTexStraight.flipY = false;

      this.wheels = [];
      this.tractor.traverse((child) => {
        if (child.isMesh) {
          child.castShadow = true;
          child.receiveShadow = true;
          if (child.material && (child.name.includes('TractorRear') || child.name.includes('Plate') || child.material.name.includes('Rear'))) {
            child.material.transparent = true;
            child.material.alphaTest = 0.5;
            child.material.map = this.tractorTexStraight;
            child.material.needsUpdate = true;
          }
        }
      });

      this.tractor.position.set(0, 0, 0);
      this.scene.add(this.tractor);

      if (loadingEl) loadingEl.style.display = 'none';
      this.updateHUD();
      this.showTitleScreen();

    } catch (err) {
      console.error('Failed to load 3D assets:', err);
      if (loadingEl) loadingEl.textContent = '3D Load Error. Retrying…';
    }
  }

  // -------------------------------------------------------------
  // Collectibles & Obstacles Spawner
  // -------------------------------------------------------------
  createModakMesh() {
    // 3D Boondi Laddu — round, grainy orange ball with nut bits
    const group = new THREE.Group();
    const cy = 0.45;      // centre height
    const R = 0.42;       // laddu radius

    // Core ball
    const coreMat = new THREE.MeshStandardMaterial({
      color: 0xf0891a, roughness: 0.75, metalness: 0.05,
      emissive: 0x7a3600, emissiveIntensity: 0.25
    });
    this.applyWorldCurve(coreMat);
    const core = new THREE.Mesh(new THREE.SphereGeometry(R, 20, 16), coreMat);
    core.position.y = cy;
    core.castShadow = true;
    group.add(core);

    // Boondi granules — small bumps covering the surface (two orange tones)
    const boondiMats = [
      new THREE.MeshStandardMaterial({ color: 0xf6a02a, roughness: 0.8, emissive: 0x5c2900, emissiveIntensity: 0.2 }),
      new THREE.MeshStandardMaterial({ color: 0xe07414, roughness: 0.85, emissive: 0x4a2000, emissiveIntensity: 0.2 })
    ];
    boondiMats.forEach(m => this.applyWorldCurve(m));
    const grainGeom = new THREE.SphereGeometry(0.06, 6, 6);
    const GRAINS = 70;
    for (let i = 0; i < GRAINS; i++) {
      // even-ish distribution over the sphere (golden-angle spiral)
      const t = (i + 0.5) / GRAINS;
      const phi = Math.acos(1 - 2 * t);
      const theta = i * 2.399963; // golden angle
      const nx = Math.sin(phi) * Math.cos(theta);
      const ny = Math.cos(phi);
      const nz = Math.sin(phi) * Math.sin(theta);
      const g = new THREE.Mesh(grainGeom, boondiMats[i % 2]);
      g.position.set(nx * R, cy + ny * R, nz * R);
      group.add(g);
    }

    // Nut bits — pistachio (green), almond sliver (cream), raisin (brown)
    const nutSpecs = [
      { color: 0x8fae3c, count: 4, s: [0.09, 0.05, 0.06] }, // pistachio
      { color: 0xe8d9a8, count: 3, s: [0.12, 0.04, 0.05] }, // almond sliver
      { color: 0x7a3d1f, count: 2, s: [0.07, 0.07, 0.07] }  // raisin
    ];
    let seed = 1;
    const rnd = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
    nutSpecs.forEach(spec => {
      const nutMat = new THREE.MeshStandardMaterial({ color: spec.color, roughness: 0.6 });
      this.applyWorldCurve(nutMat);
      for (let n = 0; n < spec.count; n++) {
        const phi = Math.acos(1 - 2 * rnd());
        const theta = rnd() * Math.PI * 2;
        const nx = Math.sin(phi) * Math.cos(theta);
        const ny = Math.cos(phi);
        const nz = Math.sin(phi) * Math.sin(theta);
        const nut = new THREE.Mesh(new THREE.BoxGeometry(spec.s[0], spec.s[1], spec.s[2]), nutMat);
        nut.position.set(nx * (R + 0.02), cy + ny * (R + 0.02), nz * (R + 0.02));
        nut.lookAt(0, cy, 0);
        group.add(nut);
      }
    });

    // Sparkle halo ring
    const ringMat = new THREE.MeshBasicMaterial({ color: 0xffe680, transparent: true, opacity: 0.6 });
    this.applyWorldCurve(ringMat);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.6, 0.04, 8, 24), ringMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = cy;
    group.add(ring);

    return group;
  }

  createObstacleMesh(type = 'crate') {
    const group = new THREE.Group();

    if (type === 'crate') {
      // Festive wooden flower crate
      const geom = new THREE.BoxGeometry(1.4, 0.8, 0.9);
      const mat = new THREE.MeshStandardMaterial({
        color: 0x8b5a2b,
        roughness: 0.8,
        metalness: 0.1
      });
      this.applyWorldCurve(mat);
      const box = new THREE.Mesh(geom, mat);
      box.position.y = 0.4;
      box.castShadow = true;
      box.receiveShadow = true;
      group.add(box);

      // Flowers on top
      const fGeom = new THREE.SphereGeometry(0.35, 8, 8);
      const fMat = new THREE.MeshStandardMaterial({ color: 0xff4422, roughness: 0.6 });
      this.applyWorldCurve(fMat);
      const flowers = new THREE.Mesh(fGeom, fMat);
      flowers.position.set(0, 0.85, 0);
      group.add(flowers);

    } else {
      // Rubber speed breaker — low rounded ridge, alternating yellow/black
      const r = 0.34;              // bump height / radius
      const totalLen = 3.4;        // spans a lane across X
      const segCount = 7;          // alternating colour segments
      const segLen = totalLen / segCount;

      const yellowMat = new THREE.MeshStandardMaterial({
        color: 0xf4c20d, roughness: 0.55, metalness: 0.15,
        emissive: 0x3a2a00, emissiveIntensity: 0.25
      });
      const blackMat = new THREE.MeshStandardMaterial({
        color: 0x181818, roughness: 0.85, metalness: 0.1
      });
      const boltMat = new THREE.MeshStandardMaterial({
        color: 0x555555, roughness: 0.35, metalness: 0.9
      });
      this.applyWorldCurve(yellowMat);
      this.applyWorldCurve(blackMat);
      this.applyWorldCurve(boltMat);

      // Half-buried cylinder segments (bottom half hidden under road) = rounded ridge
      for (let s = 0; s < segCount; s++) {
        const geom = new THREE.CylinderGeometry(r, r, segLen * 0.98, 20);
        geom.rotateZ(Math.PI / 2); // lay axis along X
        const seg = new THREE.Mesh(geom, s % 2 === 0 ? yellowMat : blackMat);
        seg.position.set(-totalLen / 2 + segLen * (s + 0.5), 0.02, 0);
        seg.castShadow = true;
        seg.receiveShadow = true;
        group.add(seg);
      }

      // Rounded black end ramps
      [-1, 1].forEach(dir => {
        const capGeom = new THREE.SphereGeometry(r, 16, 12);
        const cap = new THREE.Mesh(capGeom, blackMat);
        cap.scale.set(1.1, 1, 1);
        cap.position.set(dir * (totalLen / 2 - 0.02), 0.02, 0);
        cap.castShadow = true;
        group.add(cap);
      });

      // Reflective bolt caps along the crest at segment seams
      for (let b = 0; b <= segCount; b++) {
        const boltGeom = new THREE.CylinderGeometry(0.06, 0.06, 0.06, 10);
        const bolt = new THREE.Mesh(boltGeom, boltMat);
        bolt.position.set(-totalLen / 2 + segLen * b, r - 0.02, 0.06);
        group.add(bolt);
      }
    }

    return group;
  }

  spawnEntities(playerZ) {
    // Keep spawning items ahead of the player
    while (this.spawnZ > playerZ - 140) {
      this.spawnZ -= (this.minSpawnInterval + Math.random() * 8);

      const laneIdx = Math.floor(Math.random() * 3);
      const laneX = this.lanes[laneIdx];
      const isObstacle = Math.random() < 0.42;

      if (isObstacle) {
        // Spawn Roadblock / Flower Crate
        const obs = this.createObstacleMesh('speedbreaker');
        obs.position.set(laneX, 0, this.spawnZ);
        obs.userData = { lane: laneIdx, radius: 0.9, hit: false };
        this.scene.add(obs);
        this.obstacles.push(obs);
      } else {
        // Spawn 1 to 3 Modaks in a lane or row
        const count = Math.random() > 0.6 ? 3 : 1;
        for (let k = 0; k < count; k++) {
          const modak = this.createModakMesh();
          const zPos = this.spawnZ - k * 3.5;
          modak.position.set(laneX, 0.95, zPos);
          modak.userData = { lane: laneIdx, radius: 0.8, collected: false };
          this.scene.add(modak);
          this.collectibles.push(modak);
        }
      }
    }
  }

  // -------------------------------------------------------------
  // Controls & Inputs
  // -------------------------------------------------------------
  setupEvents() {
    window.addEventListener('resize', () => this.onResize());

    // Keyboard
    window.addEventListener('keydown', (e) => {
      if (typeof SFX !== 'undefined') SFX.resume();

      if (this.state === 'TITLE' || this.state === 'GAMEOVER') {
        if (e.code === 'Space' || e.code === 'Enter') {
          this.startGame();
          return;
        }
      }

      if (e.code === 'KeyP' || e.key === 'p' || e.key === 'P' || e.key === 'Escape') {
        this.togglePause();
        return;
      }

      if (this.state !== 'PLAYING' && this.state !== 'WOBBLE') return;

      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        this.moveLane(-1);
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        this.moveLane(1);
      } else if (e.code === 'Space' || e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        this.boost();
      }
    });

    // Touch / Swipe
    let touchStartX = 0;
    let touchStartY = 0;
    this.canvas.addEventListener('touchstart', (e) => {
      if (typeof SFX !== 'undefined') SFX.resume();
      if (this.state === 'TITLE' || this.state === 'GAMEOVER') {
        this.startGame();
        return;
      }
      touchStartX = e.touches[0].clientX;
      touchStartY = e.touches[0].clientY;
    }, { passive: true });

    this.canvas.addEventListener('touchend', (e) => {
      if (this.state !== 'PLAYING' && this.state !== 'WOBBLE') return;
      const dx = e.changedTouches[0].clientX - touchStartX;
      const dy = e.changedTouches[0].clientY - touchStartY;
      if (Math.abs(dx) > 30) {
        if (dx > 0) this.moveLane(1);
        else this.moveLane(-1);
      } else if (dy < -30) {
        this.boost();
      }
    }, { passive: true });

    // UI Buttons
    document.getElementById('btn-left')?.addEventListener('click', () => this.moveLane(-1));
    document.getElementById('btn-right')?.addEventListener('click', () => this.moveLane(1));
    document.getElementById('btn-boost')?.addEventListener('click', () => this.boost());
    document.getElementById('btn-start-3d')?.addEventListener('click', () => this.startGame());
     document.getElementById('btn-restart-3d')?.addEventListener('click', () => this.startGame());
    document.getElementById('btn-pause-toggle')?.addEventListener('click', () => this.togglePause());
    document.getElementById('btn-resume-3d')?.addEventListener('click', () => this.resumeGame());
    document.getElementById('btn-pause-restart-3d')?.addEventListener('click', () => this.startGame());
    document.getElementById('btn-pause-home-3d')?.addEventListener('click', () => this.showTitleScreen());
    document.getElementById('btn-audio-toggle')?.addEventListener('click', () => {
      if (typeof SFX !== 'undefined') {
        const muted = SFX.toggleMute();
        document.getElementById('btn-audio-toggle').textContent = muted ? '🔇' : '🔊';
      }
    });
  }

  togglePause() {
    if (this.state === 'PLAYING' || this.state === 'WOBBLE') {
      this.pauseGame();
    } else if (this.state === 'PAUSED') {
      this.resumeGame();
    }
  }

  pauseGame() {
    this.previousState = this.state;
    this.state = 'PAUSED';
    const pauseModal = document.getElementById('modal-pause-3d');
    if (pauseModal) pauseModal.style.display = 'flex';
    const pauseBtn = document.getElementById('btn-pause-toggle');
    if (pauseBtn) pauseBtn.textContent = '▶️';
  }

  resumeGame() {
    this.state = this.previousState || 'PLAYING';
    const pauseModal = document.getElementById('modal-pause-3d');
    if (pauseModal) pauseModal.style.display = 'none';
    const pauseBtn = document.getElementById('btn-pause-toggle');
    if (pauseBtn) pauseBtn.textContent = '⏸️';
    this.clock.getDelta(); // flush frame time so tractor does not teleport
  }

  moveLane(dir) {
    const nextLane = this.currentLane + dir;
    if (nextLane >= 0 && nextLane <= 2) {
      this.currentLane = nextLane;
      this.tractorTargetX = this.lanes[this.currentLane];
      this.tractorTilt = -dir * 0.16; // Lean into turn
      if (typeof SFX !== 'undefined') SFX.resume();
    }
  }

  boost() {
    if (this.isBoosting) return;
    this.isBoosting = true;
    this.speed = this.maxSpeed;
    if (typeof SFX !== 'undefined') SFX.collect(5);
    setTimeout(() => {
      this.isBoosting = false;
      this.speed = this.baseSpeed;
    }, 1800);
  }

  startGame() {
    this.state = 'PLAYING';
    this.score = 0;
    this.distance = 0;
    this.laddus = 0;
    this.bappaJoy = 100;
    this.speed = this.baseSpeed;
    this.currentLane = 1;
    this.tractorTargetX = 0;
    this.tractorX = 0;
    this.tractorTilt = 0;

    // Clear old entities
    this.collectibles.forEach(c => this.scene.remove(c));
    this.obstacles.forEach(o => this.scene.remove(o));
    this.collectibles = [];
    this.obstacles = [];

    // Reset tractor position
    if (this.tractor) {
      this.tractor.position.set(0, 0, 0);
    }
    this.spawnZ = -30;

    // Reset Road Segments
    for (let i = 0; i < this.roadSegments.length; i++) {
      this.roadSegments[i].position.set(0, 0, -i * this.roadSegmentLength);
    }

    // Hide modals
    document.getElementById('modal-title-3d').style.display = 'none';
    document.getElementById('modal-pause-3d').style.display = 'none';
    document.getElementById('modal-gameover-3d').style.display = 'none';
    const pauseBtn = document.getElementById('btn-pause-toggle');
    if (pauseBtn) pauseBtn.textContent = '⏸️';
    document.getElementById('hud-3d').style.display = 'flex';
    document.getElementById('mobile-controls-3d').style.display = 'flex';

    if (typeof SFX !== 'undefined') {
      SFX.resume();
      SFX.morya();
    }
    this.updateHUD();
  }

  showTitleScreen() {
    this.state = 'TITLE';
    // Clear old entities
    this.collectibles.forEach(c => this.scene.remove(c));
    this.obstacles.forEach(o => this.scene.remove(o));
    this.collectibles = [];
    this.obstacles = [];

    // Reset tractor & road
    if (this.tractor) {
      this.tractor.position.set(0, 0, 0);
      this.tractor.rotation.set(0, 0, 0);
    }
    for (let i = 0; i < this.roadSegments.length; i++) {
      this.roadSegments[i].position.set(0, 0, -i * this.roadSegmentLength);
    }
    this.camera.position.set(0, 3.4, 6.2);
    this.camera.rotation.set(0, 0, 0);

    document.getElementById('modal-title-3d').style.display = 'flex';
    document.getElementById('modal-pause-3d').style.display = 'none';
    document.getElementById('hud-3d').style.display = 'none';
    document.getElementById('modal-gameover-3d').style.display = 'none';
    document.getElementById('mobile-controls-3d').style.display = 'none';
  }

  gameOver() {
    this.state = 'GAMEOVER';
    document.getElementById('modal-pause-3d').style.display = 'none';
    if (typeof SFX !== 'undefined') SFX.hit();

    const high = parseInt(localStorage.getItem('vr_high_score') || '0', 10);
    if (this.score > high) {
      localStorage.setItem('vr_high_score', this.score.toString());
    }

    document.getElementById('go-final-score').textContent = this.score.toLocaleString();
    document.getElementById('go-final-laddus').textContent = this.laddus.toString();
    document.getElementById('go-high-score').textContent = Math.max(high, this.score).toLocaleString();
    document.getElementById('modal-gameover-3d').style.display = 'flex';
    document.getElementById('mobile-controls-3d').style.display = 'none';
  }

  wobbleHit() {
    this.state = 'WOBBLE';
    this.wobbleTimer = 0.55;
    this.bappaJoy = Math.max(0, this.bappaJoy - 25);
    this.speed = Math.max(12, this.speed * 0.65);

    if (typeof SFX !== 'undefined') SFX.thud();

    // Screen wobble effect
    this.canvas.classList.add('wobble');
    setTimeout(() => this.canvas.classList.remove('wobble'), 500);

    this.updateHUD();

    if (this.bappaJoy <= 0) {
      setTimeout(() => this.gameOver(), 400);
    }
  }

  updateHUD() {
    document.getElementById('val-score').textContent = Math.floor(this.score).toLocaleString();
    document.getElementById('val-laddus').textContent = this.laddus.toString();
    
    // Joy Meter Bar
    const joyBar = document.getElementById('val-joy-bar');
    if (joyBar) {
      joyBar.style.width = `${this.bappaJoy}%`;
      if (this.bappaJoy > 50) {
        joyBar.style.backgroundColor = '#10b981';
      } else if (this.bappaJoy > 25) {
        joyBar.style.backgroundColor = '#f59e0b';
      } else {
        joyBar.style.backgroundColor = '#ef4444';
      }
    }
  }

  initUI() {
    this.onResize();
  }

  onResize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  }

  // -------------------------------------------------------------
  // Main Animation / Game Loop
  // -------------------------------------------------------------
  animate() {
    requestAnimationFrame(this.animate);

    const dt = Math.min(this.clock.getDelta(), 0.1);
    const time = this.clock.getElapsedTime();

    if (this.state === 'PLAYING' || this.state === 'WOBBLE') {
      // 1. Move Tractor Forward along -Z
      const forwardDist = this.speed * dt;
      this.tractor.position.z -= forwardDist;
      this.distance += forwardDist;
      this.score += forwardDist * 1.5;

      // Base speed increases gently over time
      this.baseSpeed = Math.min(this.maxSpeed - 5, 22.0 + this.distance * 0.008);
      if (!this.isBoosting) this.speed = this.baseSpeed;

      // Wobble timer recovery
      if (this.state === 'WOBBLE') {
        this.wobbleTimer -= dt;
        if (this.wobbleTimer <= 0) {
          this.state = 'PLAYING';
        }
      }

      // 2. Smooth Lane Transition & 3D Curve Physics
      this.tractorX += (this.tractorTargetX - this.tractorX) * 12.0 * dt;
      this.tractorTilt += (0.0 - this.tractorTilt) * 8.0 * dt;

      // Engine suspension rumble
      const engineBob = Math.sin(time * 26) * 0.025;
      const engineRoll = Math.sin(time * 18) * 0.015;

      this.tractor.position.x = this.tractorX;
      this.tractor.position.y = engineBob;
      this.tractor.rotation.z = this.tractorTilt + engineRoll;
      this.tractor.rotation.y = -this.tractorTilt * 0.35;

      // Spin Wheels
      const wheelAngularSpeed = this.speed * 2.8;
      this.wheels.forEach(w => {
        w.rotation.x -= wheelAngularSpeed * dt;
      });

      // 3. Steady Rear Chase Camera
      const targetCamZ = this.tractor.position.z + 7.0;
      const targetCamX = this.tractor.position.x * 0.7;
      const targetCamY = 3.2 + (this.isBoosting ? -0.2 : 0);

      this.camera.position.z += (targetCamZ - this.camera.position.z) * 8.0 * dt;
      this.camera.position.x += (targetCamX - this.camera.position.x) * 6.0 * dt;
      this.camera.position.y += (targetCamY - this.camera.position.y) * 6.0 * dt;

      // Look straight ahead down the avenue
      const lookTargetX = this.tractor.position.x * 0.5 + this.curveX * 1800.0;
      this.camera.lookAt(lookTargetX, 1.6, this.tractor.position.z - 11.0);
      this.camera.rotation.z = -this.curveX * 20.0;

      // Move SunLight with player
      this.sunLight.position.z = this.tractor.position.z + 25;
      this.sunLight.target.position.z = this.tractor.position.z;
      this.sunLight.target.updateMatrixWorld();

      // 4. Dynamic Road Curvature & Seamless Segment Recycling
      this.curveTimer -= dt;
      if (this.curveTimer <= 0) {
        if (this.curveState === 'LEFT' || this.curveState === 'RIGHT') {
          // After ANY curve, MUST return to STRAIGHT first!
          this.curveState = 'STRAIGHT';
          this.targetCurveX = 0.0;
          this.curveTimer = 3.0 + Math.random() * 2.5; // Straight for 3 to 5.5s
        } else {
          // From STRAIGHT, transition to the next curve (alternating Left / Right)
          if (this.lastTurn === 'LEFT') {
            this.curveState = 'RIGHT';
            this.lastTurn = 'RIGHT';
            this.targetCurveX = +(0.00075 + Math.random() * 0.00030); // Right curve
          } else {
            this.curveState = 'LEFT';
            this.lastTurn = 'LEFT';
            this.targetCurveX = -(0.00075 + Math.random() * 0.00030); // Left curve
          }
          this.curveTimer = 3.5 + Math.random() * 2.5; // Curve for 3.5 to 6s
        }
      }

      // Smoothly lerp towards target curve
      this.curveX += (this.targetCurveX - this.curveX) * 1.5 * dt;
      this.uCurveX.value = this.curveX;
      this.uCamZ.value = this.camera.position.z;

      const playerZ = this.tractor.position.z;
      this.roadSegments.forEach(seg => {
        // Only wrap segment when its entire 40m body is completely behind the camera (playerZ + 50m)
        if (seg.position.z > playerZ + 50.0) {
          let minZ = Infinity;
          this.roadSegments.forEach(s => { if (s.position.z < minZ) minZ = s.position.z; });
          seg.position.z = minZ - this.roadSegmentLength;
        }
      });

      // 5. Spawning & Collision Detection
      this.spawnEntities(playerZ);

      // Check Collectibles (Laddus)
      for (let i = this.collectibles.length - 1; i >= 0; i--) {
        const item = this.collectibles[i];
        item.rotation.y += 3.0 * dt;

        // Collision with tractor
        const dz = item.position.z - this.tractor.position.z;
        const dx = item.position.x - this.tractor.position.x;
        if (Math.abs(dz) < 1.6 && Math.abs(dx) < 1.2 && !item.userData.collected) {
          item.userData.collected = true;
          this.laddus += 1;
          this.score += 50;
          this.bappaJoy = Math.min(100, this.bappaJoy + 4);
          if (typeof SFX !== 'undefined') SFX.collect(Math.min(6, this.laddus % 6 + 1));
          this.scene.remove(item);
          this.collectibles.splice(i, 1);
          this.updateHUD();
          continue;
        }

        // Remove if far behind
        if (item.position.z > playerZ + 15) {
          this.scene.remove(item);
          this.collectibles.splice(i, 1);
        }
      }

      // Check Obstacles
      for (let i = this.obstacles.length - 1; i >= 0; i--) {
        const obs = this.obstacles[i];
        const dz = obs.position.z - this.tractor.position.z;
        const dx = obs.position.x - this.tractor.position.x;

        if (Math.abs(dz) < 1.6 && Math.abs(dx) < 1.3 && !obs.userData.hit) {
          obs.userData.hit = true;
          this.wobbleHit();
        }

        // Remove if far behind
        if (obs.position.z > playerZ + 15) {
          this.scene.remove(obs);
          this.obstacles.splice(i, 1);
        }
      }

      // 6. Animate Floating Petals
      if (this.petals) {
        const pos = this.petals.geometry.attributes.position.array;
        for (let i = 0; i < pos.length; i += 3) {
          pos[i + 1] -= dt * 1.5; // fall gently
          pos[i + 0] += Math.sin(time + i) * 0.02; // drift
          // Recycle petal relative to tractor
          if (pos[i + 1] < 0.2 || pos[i + 2] > playerZ + 10) {
            pos[i + 1] = 6.0 + Math.random() * 4.0;
            pos[i + 2] = playerZ - Math.random() * 80.0;
          }
        }
        this.petals.geometry.attributes.position.needsUpdate = true;
      }

      this.updateHUD();
    } else if (this.state === 'TITLE') {
      // Idle gentle bob on title screen
      if (this.tractor) {
        this.tractor.position.y = Math.sin(time * 3) * 0.04;
      }
    }

    this.renderer.render(this.scene, this.camera);
  }
}

// Bootstrap once DOM is ready
window.addEventListener('DOMContentLoaded', () => {
  window.Game3DInstance = new Game3D();
});
