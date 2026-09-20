"use strict";
/* ================================================================
   run.js — "Bring Bappa Home" ENDLESS FESTIVAL RUNNER (core game)
   Portrait, 3 lane-columns. The palanquin runs toward the mandapam
   forever; speed ramps, you WILL eventually wobble too much.

   Controls (mobile-first, one thumb)
     swipe / tap L·R    : change lane
     swipe up / tap mid : hop over a ground obstacle
     swipe down / hold LOWER : duck under a low banner or toran
   Collisions drain BAPPA BALANCE and reset your modak combo.
   Balance hits zero → the devotees set Bappa down to rest (run ends).
   Bappa is always safe — this is a rest, never a defeat.
   ================================================================ */

const DEPTHWORLD = 1300;      // world units to travel horizon → player
const PLANE = 0.92;           // depth at which an object meets the palanquin

Scenes.run = (function(){
  const S = {};

  S.enter = ()=>{
    resetRun();
    RUN.combo = 1; RUN.distM = 0; RUN.modakPoints = 0;
    S.dist=0; S.speed=CFG.startSpeed; S.t=0;
    S.lane=1; S.laneAt=1; S.hopT=0; S.keyDuck=false; S.duckT=0;
    S.wobble=0; S.obstacles=[]; S.items=[];
    S.nextObs=260; S.nextItem=180;
    S.milestoneNext=CFG.milestone; S.flash=0; S.flashMsg='';
    S.intro=1.6; S.dead=false; S.holdLower=false;
  };

  /* ---------- input ---------- */
  function lowering(){ return S.keyDuck || S.holdLower || S.duckT>0; }
  function moveLane(dir){ S.lane = clamp(S.lane + dir, 0, CFG.lanes-1); }
  function hop(){ if(S.hopT<=0 && !lowering()) S.hopT = CFG.hopTime; }
  function duckPulse(){ if(S.hopT<=0) S.duckT = CFG.duckTime; }

  S.onKey = (code,down)=>{
    if(S.intro>0 || S.dead) return;
    if(code==='ArrowDown'||code==='KeyS'){ S.keyDuck=down; return; }
    if(!down) return;
    if(code==='ArrowLeft'||code==='KeyA') moveLane(-1);
    else if(code==='ArrowRight'||code==='KeyD') moveLane(1);
    else if(code==='ArrowUp'||code==='KeyW'||code==='Space') hop();
  };
  S.onSwipe = (dir)=>{
    if(S.intro>0 || S.dead) return;
    if(dir==='left') moveLane(-1);
    else if(dir==='right') moveLane(1);
    else if(dir==='up') hop();
    else if(dir==='down') duckPulse();
  };
  function inLowerBtn(x,y){ return x>VW-138 && y>VH-120; }
  S.onTap = (x,y)=>{
    if(S.intro>0){ S.intro=0; return; }
    if(S.dead || inLowerBtn(x,y)) return;
    if(x < VW*0.33) moveLane(-1);
    else if(x > VW*0.66) moveLane(1);
    else hop();
  };
  S.onPointer = (type,x,y)=>{
    if(typeof SFX!=='undefined') SFX.resume();     // unlock audio on first touch
    if(type==='down' && inLowerBtn(x,y)) S.holdLower=true;
    if(type==='up') S.holdLower=false;
  };

  /* ---------- spawning ---------- */
  function diff(){ return clamp(S.t/70, 0, 1); }    // 0 → 1 over ~70s
  function spawnObs(){
    const d = diff();
    if(Math.random() < 0.36){                       // overhead banner/toran (duck)
      S.obstacles.push({kind:pick(['banner','toran']), high:true, lanes:[0,1,2], d:0});
    }else{
      const base = randi(0, CFG.lanes-1);
      const lanes=[base];
      if(d>0.4 && Math.random()<0.35){              // block a 2nd lane, leave one open
        const other = base===0?1 : base===CFG.lanes-1? CFG.lanes-2 : (Math.random()<0.5?base-1:base+1);
        if(!lanes.includes(other)) lanes.push(other);
      }
      S.obstacles.push({kind:pick(['cart','rock','pot','barricade','pothole']),
        high:false, lanes, d:0});
    }
    const g = CFG.obsGap[0] + (CFG.obsGap[1]-CFG.obsGap[0])*d;
    S.nextObs = S.dist + g*rand(0.85,1.2);
  }
  function spawnItemLine(){
    const lane=randi(0,CFG.lanes-1), n=randi(3,5);
    for(let i=0;i<n;i++) S.items.push({lane, d:-i*0.10, got:false});
    const g = CFG.itemGap[0] + (CFG.itemGap[1]-CFG.itemGap[0])*diff();
    S.nextItem = S.dist + g*rand(0.9,1.3);
  }
  function modakShower(){                            // festival milestone reward
    for(let i=0;i<8;i++) S.items.push({lane:randi(0,CFG.lanes-1), d:-i*0.07, got:false});
  }

  /* ---------- collision / collection at the player plane ---------- */
  function resolve(o){
    const lane = Math.round(S.laneAt);
    if(o.high){
      if(!lowering()) hit();
    }else if(o.lanes.includes(lane)){
      if(S.hopT<=0) hit();
    }
  }
  function collect(it){
    it.got=true; RUN.modaks++;
    RUN.combo = Math.min(CFG.comboMax, RUN.combo + CFG.comboStep);
    RUN.modakPoints += Math.round(CFG.modakScore*RUN.combo);
    const x=laneX(it.lane,PLANE), y=depthY(PLANE);
    burst(x,y-30,'#ffd45e',8); confetti(x,y-30,2);
    if(typeof SFX!=='undefined') SFX.collect(RUN.combo);
  }
  function hit(){
    RUN.balance -= CFG.hitDrain; RUN.combo = 1; S.wobble = 0.9; shake(0.9);
    burst(laneX(Math.round(S.laneAt),PLANE), depthY(PLANE)-40, '#ff8a1e', 12);
    if(typeof SFX!=='undefined') SFX.hit();
    if(RUN.balance<=0){ RUN.balance=0; die(); }
  }
  function die(){
    if(S.dead) return; S.dead=true;
    RUN.score = RUN.distM + RUN.modakPoints;
    RUN.newBest = RUN.score > RUN.best;
    saveBest();
    if(typeof SFX!=='undefined') SFX.thud();
    setTimeout(()=>goScene('gameover'), 700);
  }

  /* ---------- update ---------- */
  S.update = (dt)=>{
    if(S.intro>0){ S.intro-=dt; S.dist+=120*dt; return; }
    if(S.dead){ S.wobble=Math.max(0,S.wobble-dt); return; }

    S.t += dt;
    S.speed = Math.min(CFG.maxSpeed, CFG.startSpeed + S.t*CFG.speedRamp);
    S.dist += S.speed*dt;

    // ease lane, tick moves
    S.laneAt += (S.lane - S.laneAt) * Math.min(1, dt/CFG.laneSlide);
    if(S.hopT>0) S.hopT-=dt;
    if(S.duckT>0) S.duckT-=dt;
    if(S.wobble>0) S.wobble-=dt;

    // clean-running trickle recovery
    RUN.balance = clamp(RUN.balance + CFG.recover*dt, 0, CFG.balanceMax);

    // score
    RUN.distM = Math.floor(S.dist/CFG.metersPer);
    RUN.score = RUN.distM + RUN.modakPoints;

    // milestone
    if(RUN.distM >= S.milestoneNext){
      S.milestoneNext += CFG.milestone;
      S.flash=1.5; S.flashMsg='GANPATI BAPPA MORYA!';
      confetti(VW/2,-10,40); modakShower();
      if(typeof SFX!=='undefined') SFX.morya();
    }
    if(S.flash>0) S.flash-=dt;

    // spawns
    if(S.dist>=S.nextObs) spawnObs();
    if(S.dist>=S.nextItem) spawnItemLine();

    // advance + resolve obstacles
    const dd = S.speed*dt/DEPTHWORLD;
    for(const o of S.obstacles){
      const prev=o.d; o.d+=dd;
      if(prev<PLANE && o.d>=PLANE) resolve(o);
    }
    S.obstacles = S.obstacles.filter(o=>o.d<1.15);

    for(const it of S.items){
      const prev=it.d; it.d+=dd;
      if(!it.got && prev<PLANE && it.d>=PLANE && Math.round(S.laneAt)===it.lane) collect(it);
    }
    S.items = S.items.filter(it=>!it.got && it.d<1.15);
  };

  /* ---------- render ---------- */
  S.render = ()=>{
    beginFrame();
    applyShake();
    drawRoad(S.dist, PAL.street);

    // draw far → near so nearer things overlap
    const draws = [];
    for(const o of S.obstacles) if(o.d>0) draws.push({d:o.d, obj:o, kind:'obs'});
    for(const it of S.items)    if(it.d>0 && !it.got) draws.push({d:it.d, obj:it, kind:'item'});
    draws.sort((a,b)=>a.d-b.d);

    let playerDrawn=false;
    for(const e of draws){
      if(!playerDrawn && e.d>=PLANE){ drawPlayer(); playerDrawn=true; }
      if(e.kind==='obs') drawObs(e.obj); else drawItem(e.obj);
    }
    if(!playerDrawn) drawPlayer();

    drawFX(); vignette();
    drawHud();
    if(S.flash>0) drawFlash();
    if(S.intro>0) drawIntro();
    if(S.dead){ ctx.save(); ctx.globalAlpha=0.35; ctx.fillStyle='#0a0616';
      ctx.fillRect(0,0,VW,VH); ctx.restore(); }
  };

  function drawPlayer(){
    const d=PLANE, y=depthY(d);
    const px = laneX(S.laneAt, d) + (S.wobble>0?Math.sin(sceneT*40)*5*S.wobble:0);
    const low = lowering();
    const hop = S.hopT>0 ? Math.sin((1-S.hopT/CFG.hopTime)*Math.PI)*46 : 0;
    const s = depthScale(d) * 0.72;
    ctx.save(); ctx.translate(px, y - hop);
    ctx.scale(s,s);
    // shadow
    ctx.save(); ctx.globalAlpha=0.22*(1-hop/60); ctx.fillStyle='#000';
    ctx.beginPath(); ctx.ellipse(0, 6, 120, 22, 0,0,7); ctx.fill(); ctx.restore();
    const region = low ? 'paln_low' : 'paln_walk';
    if(!regDraw(region, 0, 0, {h:300, flip:true})){
      // procedural fallback palanquin
      ctx.fillStyle='#8a5a2a'; roundRect(-70,-150,140,120,10); ctx.fill();
      ctx.fillStyle='#ffd45e'; roundRect(-80,-160,160,16,6); ctx.fill();
    }
    ctx.restore();
  }

  function drawItem(it){
    const x=laneX(it.lane,it.d), y=depthY(it.d), s=depthScale(it.d);
    drawModak(x, y-40*s, 16*s, it.d>0.5);
  }

  function drawObs(o){
    const s=depthScale(o.d);
    if(o.high){                                   // banner/toran across the road
      const y=depthY(o.d), hw=roadHalfPx(o.d);
      ctx.save();
      if(o.kind==='toran'){
        ctx.strokeStyle='#6b4a2a'; ctx.lineWidth=3*s;
        ctx.beginPath(); ctx.moveTo(VW/2-hw,y-70*s); ctx.lineTo(VW/2+hw,y-70*s); ctx.stroke();
        ctx.fillStyle='#2e7d32';
        for(let x=-hw;x<hw;x+=18*s){ ctx.beginPath();
          ctx.moveTo(VW/2+x,y-70*s); ctx.lineTo(VW/2+x+9*s,y-30*s);
          ctx.lineTo(VW/2+x+18*s,y-70*s); ctx.closePath(); ctx.fill(); }
      }else{
        ctx.fillStyle='#c2185b'; ctx.fillRect(VW/2-hw, y-92*s, hw*2, 44*s);
        ctx.fillStyle='#ffc43d'; ctx.font=`bold ${Math.round(22*s)}px "Trebuchet MS"`;
        ctx.textAlign='center'; ctx.textBaseline='middle';
        ctx.fillText('॥ शुभ ॥', VW/2, y-70*s);
      }
      ctx.restore();
      return;
    }
    // ground obstacle in each blocked lane
    for(const lane of o.lanes){
      const x=laneX(lane,o.d), y=depthY(o.d), w=64*s, h=70*s;
      ctx.save(); ctx.translate(x,y);
      // shadow
      ctx.globalAlpha=0.2; ctx.fillStyle='#000';
      ctx.beginPath(); ctx.ellipse(0,2,w*0.6,10*s,0,0,7); ctx.fill(); ctx.globalAlpha=1;
      if(o.kind==='pothole'){ ctx.fillStyle='#140f1c';
        ctx.beginPath(); ctx.ellipse(0,-4,w*0.6,12*s,0,0,7); ctx.fill(); }
      else if(o.kind==='rock'){ ctx.fillStyle='#7a7a86'; ctx.beginPath();
        ctx.moveTo(-w/2,0);ctx.lineTo(-w*0.3,-h);ctx.lineTo(w*0.2,-h);ctx.lineTo(w/2,0);ctx.closePath();ctx.fill(); }
      else if(o.kind==='cart'){ ctx.fillStyle='#8a5a2a'; roundRect(-w/2,-h,w,h*0.6,5);ctx.fill();
        ctx.fillStyle='#ff8a1e'; roundRect(-w/2,-h,w,10*s,4);ctx.fill();
        ctx.fillStyle='#3a2020'; ctx.beginPath();ctx.arc(-w*0.3,0,8*s,0,7);ctx.fill();
        ctx.beginPath();ctx.arc(w*0.3,0,8*s,0,7);ctx.fill(); }
      else if(o.kind==='barricade'){ ctx.fillStyle='#c2185b'; roundRect(-w/2,-h*0.5,w,h*0.4,4);ctx.fill();
        ctx.fillStyle='#fff3e0'; for(let i=-w/2;i<w/2;i+=14*s)ctx.fillRect(i,-h*0.5,7*s,h*0.4); }
      else { ctx.fillStyle='#b5651d'; ctx.beginPath();
        ctx.moveTo(-w/2,0);ctx.quadraticCurveTo(-w/2-6,-h*0.6,-w*0.25,-h);ctx.lineTo(w*0.25,-h);
        ctx.quadraticCurveTo(w/2+6,-h*0.6,w/2,0);ctx.closePath();ctx.fill();
        ctx.fillStyle='#7a3f12';ctx.fillRect(-w*0.3,-h,w*0.6,6*s); }
      ctx.restore();
    }
  }

  /* ---------- HUD / overlays ---------- */
  function drawHud(){
    // balance (health) meter — top, clear of the pause button on the left
    drawMeter(66, 20, VW-86, 14, RUN.balance/CFG.balanceMax,
      RUN.balance>40?'#7ac74f':(RUN.balance>20?'#ffc43d':'#e8517a'), null);

    // big live score, top-centre
    ctx.save(); ctx.textAlign='center';
    ctx.fillStyle='#3a1030'; ctx.font='800 42px "Trebuchet MS"';
    ctx.fillText(RUN.score, VW/2+2, 66+2);
    ctx.fillStyle='#ffd45e'; ctx.fillText(RUN.score, VW/2, 66);
    ctx.fillStyle='#e8c9b0'; ctx.font='700 13px "Trebuchet MS"';
    ctx.fillText(RUN.distM+' m  ·  best '+RUN.best, VW/2, 86);
    ctx.restore();

    // combo pill
    if(RUN.combo>1){
      ctx.save(); ctx.textAlign='center';
      const txt='COMBO  x'+RUN.combo.toFixed(1);
      ctx.font='800 16px "Trebuchet MS"';
      const w=ctx.measureText(txt).width+26;
      ctx.fillStyle='rgba(255,94,160,.85)'; roundRect(VW/2-w/2, 100, w, 26, 13); ctx.fill();
      ctx.fillStyle='#fff'; ctx.textBaseline='middle';
      ctx.fillText(txt, VW/2, 114); ctx.restore();
    }

    // modak count
    pill(20, VH-56, '', '🍬 '+RUN.modaks, '#ffd45e');

    // LOWER (duck) button
    drawButton({x:VW-134, y:VH-108, w:118, h:60, label:'LOWER ▾',
      color:lowering()?['#b6ff8a','#5fae3a']:['#5a3f86','#3a2560'], text:'#fff3e0'});
  }
  function drawFlash(){
    ctx.save(); ctx.globalAlpha=clamp(S.flash/1.5,0,1);
    banner(S.flashMsg, VH*0.42); ctx.restore();
  }
  function drawIntro(){
    ctx.save(); ctx.globalAlpha=clamp(S.intro/1.6,0,1)*0.55;
    ctx.fillStyle='#0b0720'; ctx.fillRect(0,0,VW,VH); ctx.restore();
    banner('Bring Bappa Home', VH*0.40, 'How far can you carry Ganesha?');
    caption('swipe L·R to change lane · up to hop · hold LOWER to duck');
  }

  return S;
})();
