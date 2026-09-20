"use strict";
/* ================================================================
   act4.js — "Visarjan": a bigger procession to the river, then a
   peaceful immersion cinematic. Visarjan is the festival's natural
   completion — never death, defeat, or a failure game-over.
   ================================================================ */

// bigger procession, river backdrop, ends at the ghat -> visarjan cinematic
Scenes.act4 = makeProcession({
  pal: PAL.river, bg:'river', big:true, targetDist: 5200,
  bgKey:'bg4', bgP:[1,0],                 // "procession street" panel
  title:'Act 4 · Visarjan Procession', subtitle:'Carry Bappa to the river for immersion',
  destName:'the Ghat', forkLabels:['River Road','Ghat Path'],
  arriveScene:'visarjan', arriveTitle:'Reached the Ghat',
});

/* ---------------- Visarjan cinematic ---------------- */
Scenes.visarjan = (function(){
  const S = { t:0, saved:false };
  S.enter = ()=>{ S.t=0; S.saved=false; };

  S.onTap = ()=>{};

  S.update = (dt)=>{
    S.t+=dt;
    petals(0,0,1);
    if(S.t>2 && Math.random()<0.5) petals(rand(VW*0.4,VW),CFG.groundY+20,1);
    if(S.t>=7.5 && !S.saved){ S.saved=true; saveBest(); }
  };

  S.render = ()=>{
    ctx.setTransform(dpr*scale,0,0,dpr*scale,0,0);
    const waterTop = CFG.groundY+10;
    // backdrop by phase: ghat steps -> immersion water -> calm night water
    const panel = S.t<5 ? [2,1] : (S.t<7.3 ? [1,2] : [2,2]);
    if(!drawCoverBG('bg4', panel[0], panel[1])){
      drawSky(PAL.river.top, PAL.river.bot);
      tileLayer('skyline', 0, CFG.groundY-210, 200);
      drawWater(S.t*40, waterTop);
      regDraw('ghat', VW*0.14, CFG.groundY+70, {h:200});
    }

    // gathered devotees on the near bank (only while on the ghat)
    if(S.t<5.2) for(let i=0;i<8;i++){ const x=VW*0.16 + i*46; const bob=Math.sin(S.t*4+i)*3;
      regDraw('celeb4'+(i%12), x, CFG.groundY+40+bob, {h:96}); }

    // Bappa: carried to the ghat, then the backdrop shows the immersion
    const phase = S.t;
    if(phase < 3.5){
      regDraw('paln_walk', VW*0.52, CFG.groundY+40+Math.sin(S.t*3)*2, {h:240, flip:true});
    } else if(phase < 5){
      regDraw('carry3', VW*0.60, CFG.groundY+50, {h:230, flip:true});
    } else if(phase < 7.3){
      // immersion is in the backdrop panel; add gentle water sparkle + petals
      if(Math.random()<0.5) burst(VW*0.5+rand(-120,120), VH*0.7, '#bfe6ff', 5, 90);
    }

    drawFX(); vignette();

    // captions timeline
    const caps=[
      [0.0,'Devotees gather at the ghat','Aarti begins by the water'],
      [2.0,'Flowers and diyas are offered','A grateful farewell'],
      [3.5,'Bappa is carried gently to the water',''],
      [5.0,'Visarjan — Ganesha returns to the water',''],
    ];
    if(S.t<7.3){ let c=caps[0]; for(const x of caps) if(S.t>=x[0]) c=x; caption(c[1],c[2]); }
    else {
      ctx.save(); ctx.fillStyle='rgba(10,6,26,.5)'; ctx.fillRect(0,0,VW,VH); ctx.restore();
      banner('VISARJAN COMPLETE', VH*0.30, 'Ganpati Bappa Morya, Pudhchya Varshi Lavkar Ya!');
      ctx.save(); ctx.textAlign='center'; ctx.fillStyle='#fff3e0'; ctx.font='600 18px "Trebuchet MS"';
      ctx.fillText('Ganesha returns home. Until next year…', VW/2, VH*0.46);
      ctx.fillStyle='#9fe6c0'; ctx.font='600 14px "Trebuchet MS"';
      ctx.fillText('🌱 Choose eco-friendly clay Ganesha idols · keep our rivers clean', VW/2, VH*0.53);
      // festival score
      ctx.fillStyle='#ffd45e'; ctx.font='800 22px "Trebuchet MS"';
      ctx.fillText('Festival Score  '+RUN.score+'    ·    Best  '+RUN.best, VW/2, VH*0.60);
      ctx.restore();
      clearBtns();
      btn(VW/2-230, VH*0.72, 210, 60, '↻ Play Again', ()=>{ resetRun(); goScene('act1'); });
      btn(VW/2+20,  VH*0.72, 210, 60, 'Home', ()=>goScene('menu'), {color:['#5a3f86','#3a2560'], text:'#fff3e0'});
      drawBtns();
      if(Math.random()<0.25) confetti(rand(0,VW),-10,4);
    }
  };
  return S;
})();
