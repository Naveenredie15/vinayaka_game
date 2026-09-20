"use strict";
/* ================================================================
   gameover.js — respectful "rest" screen + shareable score card.
   Bappa is safe; the palanquin was simply set down to rest.
   The card is the viral hook: SHARE opens the native share sheet
   with a generated PNG (mobile), else downloads / copies the score.
   ================================================================ */
Scenes.gameover = (function(){
  const S = {};
  const cardX=()=>VW*0.5-190, cardY=()=>VH*0.20, cardW=()=>380, cardH=()=>440;

  S.enter = ()=>{
    S.t=0; S.shared=false;
    clearBtns();
    btn(VW/2-160, VH*0.74, 320, 62, '📸  Share my score', shareScore,
        {color:['#ffd45e','#ff9a26']});
    btn(VW/2-160, VH*0.74+72, 152, 56, '↻ Play Again',
        ()=>{ resetRun(); goScene('run'); });
    btn(VW/2+8,   VH*0.74+72, 152, 56, '⌂ Home',
        ()=>goScene('menu'), {color:['#5a3f86','#3a2560'], text:'#fff3e0'});
    if(Math.random()<1) confetti(VW/2,-10, RUN.newBest?60:24);
  };

  S.update = (dt)=>{ S.t+=dt; if(RUN.newBest && Math.random()<0.3) confetti(rand(0,VW),-10,3); };

  S.render = ()=>{
    beginFrame();
    drawRoad(S.t*40, PAL.dusk);
    ctx.save(); ctx.fillStyle='rgba(8,5,20,.55)'; ctx.fillRect(0,0,VW,VH); ctx.restore();

    // headline
    banner(RUN.newBest?'NEW BEST!':'Bappa rests…', VH*0.13,
      RUN.newBest?'Your best procession yet 🐘':'The devotees set Bappa down gently');

    // the score card (mirrors the shared image)
    drawCard(cardX(), cardY(), cardW(), cardH());

    drawFX(); drawBtns();

    if(S.shared){ ctx.save(); ctx.textAlign='center'; ctx.fillStyle='#9fe6c0';
      ctx.font='700 15px "Trebuchet MS"'; ctx.fillText('Shared! Ganpati Bappa Morya 🎉', VW/2, VH*0.72-10);
      ctx.restore(); }
  };

  // on-canvas card, drawn with shared helpers
  function drawCard(x,y,w,h){
    drawCardFrame(x,y,w,h);
    ctx.save(); ctx.textAlign='center';
    ctx.fillStyle='#e8c9b0'; ctx.font='700 15px "Trebuchet MS"';
    ctx.fillText('VINAYAKA RUN', x+w/2, y+34);

    // palanquin portrait
    if(!regDraw('paln_front', x+w/2, y+186, {h:150})) drawModak(x+w/2, y+140, 40, true);

    ctx.fillStyle='#fff3e0'; ctx.font='600 16px "Trebuchet MS"';
    ctx.fillText('I brought Bappa home', x+w/2, y+232);
    ctx.fillStyle='#ffd45e'; ctx.font='800 60px "Trebuchet MS"';
    ctx.fillText(RUN.distM.toLocaleString('en-IN')+' m', x+w/2, y+292);

    ctx.fillStyle='#fff3e0'; ctx.font='700 18px "Trebuchet MS"';
    ctx.fillText('Score '+RUN.score.toLocaleString('en-IN')+'   ·   🍬 '+RUN.modaks,
      x+w/2, y+330);
    ctx.fillStyle='#c8a4bd'; ctx.font='600 14px "Trebuchet MS"';
    ctx.fillText('Best '+RUN.best.toLocaleString('en-IN'), x+w/2, y+356);

    ctx.fillStyle='#9fe6c0'; ctx.font='700 15px "Trebuchet MS"';
    ctx.fillText('Can you carry Bappa further?', x+w/2, y+h-46);
    ctx.fillStyle='#e8c9b0'; ctx.font='600 12px "Trebuchet MS"';
    ctx.fillText('🌱 play at your festival · eco-friendly Ganesha', x+w/2, y+h-24);
    ctx.restore();
  }

  /* ---------- share the score ---------- */
  const shareText = ()=>`I brought Bappa home ${RUN.distM.toLocaleString('en-IN')} m in Vinayaka Run! `+
    `Score ${RUN.score.toLocaleString('en-IN')} 🐘🍬 Ganpati Bappa Morya! Beat me →`;

  function shareScore(){
    if(typeof SFX!=='undefined') SFX.resume();
    let cv=null; try{ cv=buildShareImage(); }catch(e){ cv=null; }
    const txt=shareText(), url=(typeof location!=='undefined'?location.href:'');

    // 1) native share with the image (mobile)
    if(cv && cv.toBlob && typeof navigator!=='undefined' && navigator.canShare){
      cv.toBlob(blob=>{
        try{
          const file=new File([blob],'vinayaka-run.png',{type:'image/png'});
          if(navigator.canShare({files:[file]})){
            navigator.share({files:[file], text:txt, url}).then(()=>{S.shared=true;}).catch(()=>{});
            return;
          }
        }catch(e){}
        fallbackShare(cv,txt,url);
      }, 'image/png');
      return;
    }
    // 2) text-only native share
    if(typeof navigator!=='undefined' && navigator.share){
      navigator.share({text:txt, url}).then(()=>{S.shared=true;}).catch(()=>{});
      return;
    }
    fallbackShare(cv,txt,url);
  }

  function fallbackShare(cv,txt,url){
    // download the image if we have one
    try{
      if(cv && cv.toDataURL && typeof document!=='undefined'){
        const a=document.createElement('a');
        a.href=cv.toDataURL('image/png'); a.download='vinayaka-run.png';
        a.click(); S.shared=true;
      }
    }catch(e){}
    // and copy the brag text
    try{ if(typeof navigator!=='undefined' && navigator.clipboard)
      navigator.clipboard.writeText(txt+' '+url); }catch(e){}
    if(typeof toast==='function') toast('Score image saved · text copied');
  }

  // self-contained card renderer (its own canvas + ctx, independent of the stage)
  function buildShareImage(){
    if(typeof document==='undefined') return null;
    const cv=document.createElement('canvas'); cv.width=720; cv.height=1280;
    const g=cv.getContext('2d'); if(!g) return null;
    const W=cv.width, H=cv.height;
    // festive backdrop
    const bg=g.createLinearGradient(0,0,0,H);
    bg.addColorStop(0,'#3a2168'); bg.addColorStop(1,'#7a2f52');
    g.fillStyle=bg; g.fillRect(0,0,W,H);
    // panel
    const px=70,py=180,pw=W-140,ph=H-360;
    g.fillStyle='#2a1550'; rr(g,px,py,pw,ph,28); g.fill();
    g.lineWidth=6; g.strokeStyle='#ffd45e'; rr(g,px+4,py+4,pw-8,ph-8,24); g.stroke();
    g.textAlign='center';
    g.fillStyle='#e8c9b0'; g.font='700 30px "Trebuchet MS",sans-serif';
    g.fillText('VINAYAKA RUN', W/2, py+70);
    g.fillStyle='#ffd45e'; g.font='800 40px "Trebuchet MS",sans-serif';
    g.fillText('॥ Ganpati Bappa Morya ॥', W/2, py+130);
    g.fillStyle='#fff3e0'; g.font='600 30px "Trebuchet MS",sans-serif';
    g.fillText('I brought Bappa home', W/2, py+300);
    g.fillStyle='#ffd45e'; g.font='800 130px "Trebuchet MS",sans-serif';
    g.fillText(RUN.distM.toLocaleString('en-IN')+' m', W/2, py+430);
    g.fillStyle='#fff3e0'; g.font='700 34px "Trebuchet MS",sans-serif';
    g.fillText('Score '+RUN.score.toLocaleString('en-IN')+'   ·   modaks '+RUN.modaks, W/2, py+510);
    g.fillStyle='#c8a4bd'; g.font='600 26px "Trebuchet MS",sans-serif';
    g.fillText('Best '+RUN.best.toLocaleString('en-IN'), W/2, py+560);
    g.fillStyle='#9fe6c0'; g.font='700 30px "Trebuchet MS",sans-serif';
    g.fillText('Can you carry Bappa further?', W/2, py+ph-70);
    g.fillStyle='#e8c9b0'; g.font='600 22px "Trebuchet MS",sans-serif';
    g.fillText('🌱 eco-friendly Ganesha · keep our rivers clean', W/2, py+ph-30);
    return cv;
  }
  // local rounded-rect (independent of the stage ctx)
  function rr(g,x,y,w,h,r){ r=Math.min(r,w/2,h/2); g.beginPath(); g.moveTo(x+r,y);
    g.arcTo(x+w,y,x+w,y+h,r); g.arcTo(x+w,y+h,x,y+h,r);
    g.arcTo(x,y+h,x,y,r); g.arcTo(x,y,x+w,y,r); g.closePath(); }

  return S;
})();
