"use strict";
/* ================================================================
   game.js — boot, main loop, input dispatch, menu. Loaded LAST.
   Each Act is a scene registered in Scenes (see act*.js). This file
   only routes input to the current scene and runs the loop.
   ================================================================ */

/* ---------------- menu scene ---------------- */
Scenes.menu = (function(){
  const S = { scroll:0 };
  S.enter = ()=>{
    clearBtns();
    btn(VW/2-110, VH*0.60, 220, 64, '▶  PLAY', ()=>{ resetRun(); goScene('act1'); });
    btn(VW/2-110, VH*0.60+80, 220, 52, 'How to Play', ()=>goScene('help'),
        {color:['#5a3f86','#3a2560'], text:'#fff3e0'});
  };
  S.update = (dt)=>{ S.scroll += 40*dt; };
  S.render = ()=>{
    ctx.setTransform(dpr*scale,0,0,dpr*scale,0,0);
    drawStreet(S.scroll, PAL.street);
    drawGround(S.scroll, '#3a2a3f');
    regDraw('paln_front', VW*0.5, CFG.groundY+18, {h:VH*0.5});
    petals(0,0,1); drawFX(); vignette();
    ctx.save(); ctx.textAlign='center';
    ctx.fillStyle='#e8c9b0'; ctx.font='700 16px "Trebuchet MS"';
    ctx.fillText('GANESH  FESTIVAL  ADVENTURE', VW/2, VH*0.16);
    banner('Vinayaka Run', VH*0.28, 'Bring Bappa Home · Decorate · Auction · Visarjan');
    if(RUN.best>0){ ctx.fillStyle='#ffd45e'; ctx.font='700 16px "Trebuchet MS"';
      ctx.fillText('Best Festival Score  '+RUN.best+'   ·   Laddus won  '+RUN.laddusWon, VW/2, VH*0.52); }
    ctx.restore();
    drawBtns();
  };
  return S;
})();

Scenes.help = (function(){
  const S={};
  S.enter=()=>{ clearBtns(); btn(VW/2-90, VH*0.82, 180, 54, 'Back', ()=>goScene('menu')); };
  S.render=()=>{
    ctx.setTransform(dpr*scale,0,0,dpr*scale,0,0);
    drawSky(PAL.dusk.top,PAL.dusk.bot); drawGround(0,'#3a2a3f');
    banner('How to Play', VH*0.16);
    ctx.save(); ctx.textAlign='left'; ctx.fillStyle='#fff3e0'; ctx.font='600 18px "Trebuchet MS"';
    const lines=[
      'Act 1 · Bring Bappa Home — carry the palanquin to the mandapam',
      '   ↑ ↓ / swipe : change side of the street to dodge obstacles',
      '   hold SPACE / LOWER : duck under low banners & torans',
      '   ← → / tap L·R : pick the correct route at a fork',
      '   collisions wobble Bappa & drain BALANCE (not game over)',
      'Act 2 · Prepare the Mandapam — tap to place decorations, then puja',
      'Act 3 · Laddu Auction — BID / STOP vs rivals, then pump BAPPA ENERGY',
      'Act 4 · Visarjan — a bigger procession, then a peaceful immersion',
    ];
    let y=VH*0.30; for(const l of lines){ ctx.fillText(l, VW*0.12, y); y+=30; }
    ctx.restore(); drawBtns();
  };
  return S;
})();

/* ---------------- input dispatch ---------------- */
addEventListener('keydown', e=>{
  if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code)) e.preventDefault();
  if(e.repeat && e.code!=='Space') return;
  if(CUR && CUR.onKey) CUR.onKey(e.code, true);
  // let Enter/Space also trigger the primary button on menu-like scenes
  if((e.code==='Enter') && uiButtons.length){ uiButtons[0].fn && uiButtons[0].fn(); }
});
addEventListener('keyup', e=>{ if(CUR && CUR.onKey) CUR.onKey(e.code, false); });

function toLogical(cx,cy){ return [cx/scale, cy/scale]; }
let ptr=null;
function pdown(cx,cy){ const [x,y]=toLogical(cx,cy); ptr={x,y,x0:x,y0:y,t:performance.now()};
  if(CUR && CUR.onPointer) CUR.onPointer('down',x,y); }
function pup(cx,cy){
  const [x,y]=toLogical(cx,cy);
  if(CUR && CUR.onPointer) CUR.onPointer('up',x,y);
  if(!ptr) return;
  const dx=x-ptr.x0, dy=y-ptr.y0, adx=Math.abs(dx), ady=Math.abs(dy);
  if(Math.max(adx,ady) > 40){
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
  sceneT += dt;
  if(CUR){ if(CUR.update) CUR.update(dt); updateFX(dt); if(CUR.render) CUR.render(); }
  requestAnimationFrame(frame);
}

/* ---------------- boot ---------------- */
loadAssets(()=>{
  document.getElementById('loading').classList.add('hide');
  goScene('menu');
  requestAnimationFrame(frame);
});
