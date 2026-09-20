"use strict";
/* ================================================================
   world.js — shared runtime for all Acts
   - scene manager (Scenes registry, goScene)
   - RUN: cross-act festival progress + saved best
   - FX: particles / confetti / screen shake
   - canvas UI helpers (buttons, meters, banners, cinematic captions)
   ================================================================ */

/* ---------------- scene manager ---------------- */
const Scenes = {};                 // name -> { enter, update(dt), render, onTap, onSwipe, onKey }
let CUR = null;                    // current scene object
let CURNAME = 'boot';
let sceneT = 0;                    // seconds since scene entered
let PAUSED = false;               // gameplay pause (see game.js pause overlay)
function goScene(name, opts){
  clearBtns(); PAUSED = false;
  CUR = Scenes[name]; CURNAME = name; sceneT = 0;
  if(CUR && CUR.enter) CUR.enter(opts || {});
}

/* ---------------- festival run state ---------------- */
const RUN = {
  score: 0, modaks: 0, flowers: 0,
  balance: 100,                    // Bappa balance (Act1/Act4)
  ladduWon: false,
  best: +(localStorage.getItem('vr_best') || 0),
  laddusWon: +(localStorage.getItem('vr_laddus') || 0),
};
function resetRun(){ RUN.score=0; RUN.modaks=0; RUN.flowers=0; RUN.balance=100; RUN.ladduWon=false; }
function saveBest(){
  if(RUN.score > RUN.best){ RUN.best = RUN.score; localStorage.setItem('vr_best', RUN.best); }
}

/* ---------------- FX ---------------- */
const FX = { parts: [], shake: 0 };
function burst(x,y,color,n=12,spd=220){
  for(let i=0;i<n;i++) FX.parts.push({x,y,
    vx:rand(-spd,spd), vy:rand(-spd,40), life:rand(.4,.8), r:rand(2,5), c:color, g:600});
}
function confetti(x,y,n=6){
  const cols=['#ff8a1e','#ffc43d','#c2185b','#4dc7b0','#5aa9e6','#7ac74f'];
  for(let i=0;i<n;i++) FX.parts.push({x,y:y||-10,
    vx:rand(-60,60), vy:rand(40,160), life:rand(1.4,2.4), r:rand(3,6), c:pick(cols), g:120, spin:true});
}
function petals(x,y,n=4){
  const cols=['#ff6f91','#ffb347','#ff8a1e','#fff3e0'];
  for(let i=0;i<n;i++) FX.parts.push({x:x||rand(0,VW),y:y||-10,
    vx:rand(-30,30), vy:rand(30,90), life:rand(2,3.5), r:rand(3,6), c:pick(cols), g:40, spin:true});
}
function updateFX(dt){
  for(const p of FX.parts){ p.x+=p.vx*dt; p.y+=p.vy*dt; p.vy+=(p.g||500)*dt; p.life-=dt; }
  FX.parts = FX.parts.filter(p=>p.life>0);
  if(FX.shake>0) FX.shake=Math.max(0,FX.shake-dt*4);
}
function drawFX(){
  for(const p of FX.parts){
    ctx.globalAlpha=clamp(p.life,0,1);
    ctx.fillStyle=p.c;
    if(p.spin){ ctx.fillRect(p.x-p.r,p.y-p.r,p.r*2,p.r*1.2); }
    else { ctx.beginPath(); ctx.arc(p.x,p.y,p.r,0,7); ctx.fill(); }
  }
  ctx.globalAlpha=1;
}
function shake(v){ FX.shake=Math.max(FX.shake,v); }
function applyShake(){ if(FX.shake>0){ const s=FX.shake*7; ctx.translate(rand(-s,s),rand(-s,s)); } }

/* ---------------- canvas UI ---------------- */
let uiButtons = [];
function clearBtns(){ uiButtons = []; }
function btn(x,y,w,h,label,fn,opts={}){ uiButtons.push({x,y,w,h,label,fn,...opts}); }
function drawBtns(){ for(const b of uiButtons) drawButton(b); }
function hitBtns(px,py){
  for(let i=uiButtons.length-1;i>=0;i--){ const b=uiButtons[i];
    if(px>=b.x&&px<=b.x+b.w&&py>=b.y&&py<=b.y+b.h){ if(b.fn) b.fn(); return true; } }
  return false;
}
