"use strict";
/* ================================================================
   act2.js — "Prepare the Mandapam" + short puja cinematic
   Tap to place each decoration quickly; when the mandapam is full
   it lights up and a brief, peaceful puja plays. Not a sim.
   ================================================================ */

// decoration slots on the mandapam (fractions of VW/VH), placed in order
const DECOS = [
  {region:'toran',   xf:0.50, yf:0.24, h:70,  ay:0.5},
  {region:'garland1',xf:0.36, yf:0.30, h:64,  ay:0.5},
  {region:'garland2',xf:0.64, yf:0.30, h:64,  ay:0.5},
  {region:'lights',  xf:0.50, yf:0.35, h:52,  ay:0.5},
  {region:'plant',   xf:0.20, yf:0.74, h:150, ay:1},
  {region:'plant',   xf:0.80, yf:0.74, h:150, ay:1, flip:true},
  {region:'diya',    xf:0.40, yf:0.72, h:64,  ay:1},
  {region:'diya',    xf:0.60, yf:0.72, h:64,  ay:1},
  {region:'flag2',   xf:0.28, yf:0.34, h:96,  ay:1},
  {region:'rangoli', xf:0.50, yf:0.90, h:70,  ay:0.5},
];

Scenes.act2 = (function(){
  const S = { phase:'intro', placed:0, poseT:0, pujaStep:0, pujaT:0 };

  S.enter = ()=>{ S.phase='intro'; S.placed=0; S.poseT=0; S.pujaStep=0; S.pujaT=0; };

  S.onTap = (x,y)=>{
    if(S.phase==='intro'){ S.phase='decorate'; return; }
    if(S.phase==='decorate'){
      if(S.placed < DECOS.length){
        const d=DECOS[S.placed];
        burst(d.xf*VW, d.yf*VH, '#ffd45e', 10); confetti(d.xf*VW, d.yf*VH-40, 8);
        S.placed++; S.poseT=0; RUN.score+=8;
        if(S.placed>=DECOS.length){ S.phase='ready'; RUN.score+=60; }
      }
    }
  };

  S.update = (dt)=>{
    S.poseT+=dt;
    if(S.phase==='decorate') petals(rand(VW*0.2,VW*0.8), -10, Math.random()<0.3?1:0);
    if(S.phase==='puja'){
      S.pujaT+=dt; petals(0,0,1);
      const steps=['The pujari arrives…','Devotees gather','Flowers are offered',
                   'The diyas are lit','Aarti begins — Om Gan Ganapataye Namah'];
      S.pujaStep=Math.min(steps.length-1, Math.floor(S.pujaT/1.4));
      if(S.pujaT> steps.length*1.4){ S.phase='end'; }
    }
  };

  S.render = ()=>{
    ctx.setTransform(dpr*scale,0,0,dpr*scale,0,0);
    const decorated = S.phase!=='decorate' && S.phase!=='intro';
    // full-scene mandapam backdrop: bare while decorating, decorated after
    if(!(decorated ? drawCoverBG('bg2',3,1) : drawCoverBG('bg2',0,0))){
      drawSky(PAL.morning.top, PAL.morning.bot); drawGround(0,'#6b5238');
      regDraw(decorated?'mandapam_full':'mandapam_empty', VW*0.5, CFG.groundY+20, {h:VH*0.66});
    }

    // placed decorations
    for(let i=0;i<S.placed;i++){ const d=DECOS[i];
      regDraw(d.region, d.xf*VW, d.yf*VH, {h:d.h, ay:d.ay, flip:d.flip}); }

    // decorator devotee beside the mandapam, cycling poses while working
    if(S.phase==='decorate'||S.phase==='intro'){
      const pose = 'dec'+(Math.floor(S.poseT*3)%6);
      regDraw(pose, VW*0.14, CFG.groundY+6, {h:150});
      // pulsing hint on the next slot
      if(S.placed<DECOS.length){
        const d=DECOS[S.placed]; const a=0.4+Math.sin(sceneT*6)*0.3;
        ctx.save(); ctx.globalAlpha=a; ctx.strokeStyle='#ffd45e'; ctx.lineWidth=3;
        ctx.beginPath(); ctx.arc(d.xf*VW, d.yf*VH-d.h*0.3, 34,0,7); ctx.stroke(); ctx.restore();
      }
    }

    if(decorated){ // gathered devotees + pujari for ready/puja/end
      regDraw('dec3', VW*0.30, CFG.groundY+8, {h:130});
      regDraw('celeb30', VW*0.68, CFG.groundY+8, {h:130, flip:true});
      if(S.phase!=='ready'){ regDraw('celeb31', VW*0.40, CFG.groundY+10, {h:120});
        regDraw('celeb32', VW*0.60, CFG.groundY+10, {h:120, flip:true}); }
    }

    drawFX(); vignette();

    // HUD / captions
    if(S.phase==='intro'){ banner('Act 2 · Prepare the Mandapam', VH*0.34,'Tap to place each decoration');
      caption('Tap anywhere to place garlands, torans, diyas, rangoli…'); }
    else if(S.phase==='decorate'){
      drawMeter(VW/2-120, 24, 240, 16, S.placed/DECOS.length, '#ff8a1e', 'DECORATIONS');
      caption('Tap to place the next decoration'); }
    else if(S.phase==='ready'){
      banner('Mandapam Ready!', VH*0.22);
      clearBtns(); btn(VW/2-110, VH*0.7, 220, 60, 'Begin Puja ▸', ()=>{ S.phase='puja'; S.pujaT=0; clearBtns(); }); drawBtns(); }
    else if(S.phase==='puja'){
      const steps=['The pujari arrives…','Devotees gather','Flowers are offered',
                   'The diyas are lit','Aarti begins — Om Gan Ganapataye Namah'];
      // warm glow
      ctx.save(); ctx.globalAlpha=0.15+0.1*Math.sin(sceneT*4); ctx.fillStyle='#ffb84d';
      ctx.beginPath(); ctx.arc(VW*0.5, VH*0.5, 220,0,7); ctx.fill(); ctx.restore();
      caption(steps[S.pujaStep], 'A peaceful moment of worship'); }
    else if(S.phase==='end'){
      banner('Bappa has arrived.', VH*0.24, 'The celebration has begun.');
      clearBtns(); btn(VW/2-110, VH*0.7, 220, 60, 'Continue ▸', ()=>goScene('act3')); drawBtns(); }
  };

  return S;
})();
