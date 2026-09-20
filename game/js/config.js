"use strict";
/* ================================================================
   config.js — canvas setup, PORTRAIT virtual resolution, tunables
   Loaded FIRST. Only declares globals; no game logic runs here.

   The game is a mobile-first PORTRAIT runner. We render to a fixed
   540x960 design stage and letterbox it into the window: everything
   in the game thinks in 540x960 units; `scale`/`ox`/`oy` map those
   to device pixels (see beginFrame() + toLogical() in game.js).
   ================================================================ */

// --- canvas + DPR-aware letterboxed scaling ---
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const VW = 540;          // logical ("design") width  — portrait
const VH = 960;          // logical ("design") height — portrait
let   scale = 1, dpr = 1, ox = 0, oy = 0;   // letterbox transform

function resize(){
  const w = window.innerWidth, h = window.innerHeight;
  dpr   = Math.min(window.devicePixelRatio || 1, 2);   // cap DPR for perf
  scale = Math.min(w / VW, h / VH);                     // fit the whole stage
  ox    = (w - VW * scale) / 2;                         // centered gutters
  oy    = (h - VH * scale) / 2;
  canvas.width  = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  canvas.style.width  = w + 'px';
  canvas.style.height = h + 'px';
}

// --- tunables: tweak the whole game from here ---
const CFG = {
  // road / lanes (3 vertical lane-columns)
  lanes: 3,
  roadTopW: 0.34,           // road width at the horizon, fraction of VW
  roadBotW: 0.94,           // road width at the player, fraction of VW
  horizonY: 0.30,           // horizon line, fraction of VH
  playerY:  0.80,           // palanquin feet line, fraction of VH

  // pace
  startSpeed: 360,          // world units/sec at the start
  maxSpeed:   900,          // cap
  speedRamp:  9,            // extra units/sec added per second played
  metersPer:  10,           // world units per "meter" of score

  // stakes
  balanceMax: 100,
  hitDrain:   38,           // balance lost per collision (~3 hits ends a run)
  recover:    4,            // balance/sec regained while running clean

  // scoring
  modakScore: 12,           // points per modak (before combo multiplier)
  comboStep:  0.5,          // multiplier gained per modak in a streak
  comboMax:   8,

  // spawn cadence (world units of distance between spawns; shrinks with speed)
  obsGap:  [420, 240],      // [easy, hard]
  itemGap: [300, 200],

  // moves
  hopTime:  0.62,           // seconds a hop lasts (clears ground obstacles)
  duckTime: 0.55,           // seconds a duck lasts if tapped (else hold)
  laneSlide: 0.10,          // seconds to slide between lanes

  milestone: 500,           // meters between festival "Bappa Morya" moments
};

resize();
window.addEventListener('resize', resize);
