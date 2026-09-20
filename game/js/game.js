"use strict";
/* ================================================================
   game.js — boot, main loop, input dispatch, menu. Loaded LAST.
   The game is a single endless runner (Scenes.run); this file wires
   the portrait menu/help, routes input, and runs the loop.
   ================================================================ */

/* ---------------- menu scene ---------------- */
Scenes.menu = (function(){
  const S = { scroll:0 };
  S.enter = ()=>{
    clearBtns();
    btn(VW/2-130, VH*0.62, 260, 70, '▶  PLAY', ()=>{ resetRun(); goScene('run'); });
    btn(VW/2-130, VH*0.62+84, 260, 54, 'How to Play', ()=>goScene('help'),
        {color:['#5a3f86','#3a2560'], text:'#fff3e0'});
  };
  S.update = (dt)=>{ S.scroll += 120*dt; };
  S.render = ()=>{
    beginFrame();
    drawRoad(S.scroll, PAL.dusk);
    // Ganesha palanquin hero
    if(!regDraw('paln_front', VW*0.5, VH*0.50, {h:VH*0.30}))
      drawModak(VW*0.5, VH*0.42, 60, true);
    vignette();

    ctx.save(); ctx.textAlign='center';
    ctx.fillStyle='#e8c9b0'; ctx.font='700 15px "Trebuchet MS"';
    ctx.fillText('GANESH  FESTIVAL  RUNNER', VW/2, VH*0.12);
    banner('Vinayaka Run', VH*0.20, 'Bring Bappa home — how far can you go?');
    if(RUN.best>0){
      const txt='Best  '+RUN.best.toLocaleString('en-IN')+' m';
      ctx.font='800 18px "Trebuchet MS"';
      const w=ctx.measureText(txt).width+40, h=34, cy=VH*0.565;
      ctx.fillStyle='rgba(24,12,36,0.62)'; roundRect(VW/2-w/2, cy-h/2, w, h, 17); ctx.fill();
      ctx.textBaseline='middle'; ctx.fillStyle='#ffe08a';
      ctx.fillText(txt, VW/2, cy+1); ctx.textBaseline='alphabetic';
    }
    ctx.restore();
    drawBtns();
    drawMuteBtn();
  };
  return S;
})();

Scenes.help = (function(){
  const S={};
  S.enter=()=>{ clearBtns(); btn(VW/2-100, VH*0.84, 200, 56, 'Back', ()=>goScene('menu')); };
  S.render=()=>{
    beginFrame();
    drawSky(PAL.dusk.top,PAL.dusk.bot); drawGround(0,'#3a2a3f');
    banner('How to Play', VH*0.12);
    ctx.save(); ctx.textAlign='left'; ctx.fillStyle='#fff3e0'; ctx.font='600 17px "Trebuchet MS"';
    const lines=[
      'Carry the palanquin down the festival street',
      'and bring Bappa home — for as long as you can.',
      '',
      '↔  swipe / tap L·R  — change lane',
      '↑  swipe up / tap centre — hop over carts & rocks',
      '↓  swipe down / hold LOWER — duck under low banners',
      '',
      '🍬  grab modaks to build a COMBO multiplier',
      '⚖  hitting things drains BAPPA BALANCE & resets combo',
      '   at zero the devotees set Bappa down to rest',
      '',
      'The longer you run, the faster it gets. Beat your best!',
    ];
    let y=VH*0.22; for(const l of lines){ ctx.fillText(l, VW*0.10, y); y+=30; }
    ctx.restore(); drawBtns();
  };
  return S;
})();

/* ---------------- mute toggle (shared canvas button) ---------------- */
function muteBtnRect(){ return { x: VW-56, y: 14, w: 44, h: 40 }; }
function drawMuteBtn(){
  const r=muteBtnRect(), on=(typeof SFX!=='undefined') && !SFX.muted;
  drawButton({...r, label: on?'🔊':'🔇', color:['#5a3f86','#3a2560'], text:'#fff3e0'});
}
function hitMuteBtn(x,y){
  const r=muteBtnRect();
  if(x>=r.x&&x<=r.x+r.w&&y>=r.y&&y<=r.y+r.h){ if(typeof SFX!=='undefined') SFX.toggleMute(); return true; }
  return false;
}

/* ---------------- pause ---------------- */
const PAUSABLE = new Set(['run']);
function canPause(){ return PAUSABLE.has(CURNAME); }
let pauseBtns = [];
function pauseBtnRect(){ return { x: 12, y: 12, w: 44, h: 40 }; }   // small ❚❚ top-left during play
function openPause(){
  if(!canPause() || PAUSED) return;
  PAUSED = true;
  const w=260, x=VW/2-w/2, y0=VH*0.40, gap=70;
  pauseBtns = [
    {x,y:y0,     w,h:58,label:'▶  Resume',    fn:closePause},
    {x,y:y0+gap, w,h:58,label:'↻  Restart',   fn:()=>{ closePause(); resetRun(); goScene('run'); },
      color:['#5a3f86','#3a2560'], text:'#fff3e0'},
    {x,y:y0+gap*2,w,h:58,label:'⌂  Main Menu', fn:()=>{ closePause(); goScene('menu'); },
      color:['#5a3f86','#3a2560'], text:'#fff3e0'},
  ];
}
function closePause(){ PAUSED = false; pauseBtns = []; }
function togglePause(){ PAUSED ? closePause() : openPause(); }
function hitPauseUI(x,y){
  if(PAUSED){
    for(const b of pauseBtns) if(x>=b.x&&x<=b.x+b.w&&y>=b.y&&y<=b.y+b.h){ b.fn(); return true; }
    return true;   // swallow all taps while paused
  }
  if(canPause()){ const r=pauseBtnRect();
    if(x>=r.x&&x<=r.x+r.w&&y>=r.y&&y<=r.y+r.h){ openPause(); return true; } }
  return false;
}
function drawPauseLayer(){
  if(!canPause()) return;
  stageTransform();
  if(!PAUSED){                                   // small pause button top-left
    drawButton({...pauseBtnRect(), label:'❚❚', color:['#ffd45e','#ff9a26'], text:'#3a1600'});
    return;
  }
  ctx.save();
  ctx.fillStyle='rgba(10,6,26,0.72)'; ctx.fillRect(0,0,VW,VH);
  banner('Paused', VH*0.26);
  ctx.restore();
  for(const b of pauseBtns) drawButton(b);
}

/* ---------------- input dispatch ---------------- */
addEventListener('keydown', e=>{
  if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code)) e.preventDefault();
  if(e.code==='Escape' || e.code==='KeyP'){ if(canPause()){ e.preventDefault(); togglePause(); } return; }
  if(e.code==='KeyM'){ if(typeof SFX!=='undefined') SFX.toggleMute(); return; }
  if(PAUSED) return;
  if(e.repeat && e.code!=='Space') return;
  if(CUR && CUR.onKey) CUR.onKey(e.code, true);
  if((e.code==='Enter') && uiButtons.length){ uiButtons[0].fn && uiButtons[0].fn(); }
});
addEventListener('keyup', e=>{ if(CUR && CUR.onKey) CUR.onKey(e.code, false); });

function toLogical(cx,cy){ return [(cx-ox)/scale, (cy-oy)/scale]; }
let ptr=null;
function pdown(cx,cy){ const [x,y]=toLogical(cx,cy);
  if(typeof SFX!=='undefined') SFX.resume();
  if(PAUSED) return;
  const pr=pauseBtnRect();
  if(canPause() && x>=pr.x && x<=pr.x+pr.w && y>=pr.y && y<=pr.y+pr.h) return;
  ptr={x,y,x0:x,y0:y,t:performance.now()};
  if(CUR && CUR.onPointer) CUR.onPointer('down',x,y); }
function pup(cx,cy){
  const [x,y]=toLogical(cx,cy);
  if(hitMuteBtn(x,y)){ ptr=null; return; }
  if(hitPauseUI(x,y)){ ptr=null; return; }
  if(CUR && CUR.onPointer) CUR.onPointer('up',x,y);
  if(!ptr) return;
  const dx=x-ptr.x0, dy=y-ptr.y0, adx=Math.abs(dx), ady=Math.abs(dy);
  if(Math.max(adx,ady) > 36){
    const dir = adx>ady ? (dx<0?'left':'right') : (dy<0?'up':'down');
    if(CUR && CUR.onSwipe) CUR.onSwipe(dir);
  } else {
    if(!hitBtns(x,y) && CUR && CUR.onTap) CUR.onTap(x,y);
  }
  ptr=null;
}
canvas.addEventListener('mousedown', e=>pdown(e.clientX,e.clientY));
addEventListener('mouseup',   e=>pup(e.clientX,e.clientY));
canvas.addEventListener('touchstart', e=>{ const t=e.changedTouches[0]; pdown(t.clientX,t.clientY); }, {passive:true});
addEventListener('touchend',  e=>{ const t=e.changedTouches[0]; pup(t.clientX,t.clientY); }, {passive:true});

/* ---------------- main loop ---------------- */
let last=performance.now();
function frame(now){
  let dt=(now-last)/1000; last=now; dt=Math.min(dt,0.05);
  if(!PAUSED){ sceneT += dt; if(CUR){ if(CUR.update) CUR.update(dt); updateFX(dt); } }
  if(CUR && CUR.render) CUR.render();
  drawPauseLayer();
  requestAnimationFrame(frame);
}

/* ---------------- boot ---------------- */
loadAssets(()=>{
  document.getElementById('loading').classList.add('hide');
  goScene('menu');
  requestAnimationFrame(frame);
});
