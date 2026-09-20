"use strict";
/* ================================================================
   config.js — canvas setup, virtual resolution, tunables, state ids
   Loaded FIRST. Only declares globals; no game logic runs here.
   ================================================================ */

// --- canvas + DPR-aware scaling ---
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const VH = 540;          // logical ("design") height in game units
let   VW = 960;          // logical width (recomputed to match device)
let   scale = 1, dpr = 1;

function resize(){
  const w = window.innerWidth, h = window.innerHeight;
  dpr   = Math.min(window.devicePixelRatio || 1, 2);  // cap DPR for perf
  scale = h / VH;
  VW    = Math.round(w / scale);
  canvas.width  = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  canvas.style.width  = w + 'px';
  canvas.style.height = h + 'px';
}

// --- tunables: tweak the whole game from here ---
const CFG = {
  gravity: 2600,
  jumpV: -1080,
  slideTime: 0.62,
  startSpeed: 380,
  maxSpeed: 900,
  speedRamp: 5.5,              // extra speed per second played
  groundY: VH - 96,           // feet line (top of the road)
  playerX: 0.26,              // player position, % from left
  coinValue: 1,
  magnetRange: 190,
  powerDur: {shield: 7, magnet: 8, speed: 6},
  devoteeGap: {safe: 300, hitLoss: 70, recover: 22}, // procession pressure model
};

// --- state machine ids ---
const STATE = {MENU:'menu', PLAY:'play', PAUSE:'pause', VISARJAN:'visarjan', OVER:'over'};

resize();
window.addEventListener('resize', resize);
