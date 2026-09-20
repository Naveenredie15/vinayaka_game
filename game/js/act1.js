"use strict";
/* ================================================================
   act1.js — "Bring Bappa Home" + a reusable ProcessionRunner
   (Act 4 reuses makeProcession with a bigger crowd + river ending)

   Controls
     ↑ / swipe up      : move to FAR lane
     ↓ / swipe down    : move to NEAR lane
     hold SPACE / LOWER : crouch the palanquin under low banners
     ← → / tap L·R      : choose the route at a fork
   Collisions wobble the palanquin and drain BAPPA BALANCE — they
   do NOT end the run. Reach the destination to finish the Act.
   ================================================================ */

const PX = () => VW*0.30;                    // palanquin screen x
function laneY(l){ return CFG.groundY - (l===1 ? 66 : 0); }

function makeProcession(cfg){
  // cfg: {pal, bg:'street'|'river', big, targetDist, arriveScene, arriveOpts, title}
  const S = {
    scroll:0, dist:0, speed:0, lane:0, lowering:false, spaceHeld:false, holdBtn:false,
    obstacles:[], items:[], nextObs:0, nextItem:0,
    fork:null, forkCd:0, wobble:0, low0:0,
    intro:2.2, done:false, outro:0,
  };

  function reset(){
    S.scroll=0; S.dist=0; S.speed=cfg.big?300:260; S.lane=0; S.lowering=false;
    S.spaceHeld=false; S.holdBtn=false; S.obstacles.length=0; S.items.length=0;
    S.nextObs=1.4; S.nextItem=0.8; S.fork=null; S.forkCd=6; S.wobble=0;
    S.intro=2.2; S.done=false; S.outro=0;
  }

  function spawnObs(){
    const d = clamp(S.dist/cfg.targetDist,0,1);
    const high = Math.random() < 0.42;
    if(high){
      S.obstacles.push({kind:pick(['banner','toran']), x:VW+80, high:true,
        w:70+randi(0,40), passed:false});
    }else{
      S.obstacles.push({kind:pick(['cart','rock','pothole','barricade','pot']),
        x:VW+80, lane:randi(0,1), w:64+randi(0,26), passed:false});
    }
    S.nextObs = S.dist + rand(240-90*d, 360-120*d);
  }
  function spawnItem(){
    const lane=randi(0,1), kind=Math.random()<0.6?'modak':'flower';
    for(let i=0;i<randi(3,5);i++)
      S.items.push({x:VW+60+i*40, lane, kind, y: laneY(lane)-70, got:false});
    S.nextItem = S.dist + rand(160,280);
  }
  function startFork(){
    const correct = Math.random()<0.5 ? 'L':'R';
    S.fork = {correct, t:3.0, choatls: cfg.forkLabels||['Temple','Mandapam'], done:false};
  }

  S.enter = ()=>{ reset(); };

  S.onKey = (code,down)=>{
    if(S.intro>0 || S.done) return;
    if(code==='Space'){ S.spaceHeld=down; return; }
    if(!down) return;
    if(S.fork && !S.fork.done){
      if(code==='ArrowLeft') resolveFork('L');
      else if(code==='ArrowRight') resolveFork('R');
      return;
    }
    if(code==='ArrowUp'||code==='KeyW') S.lane=1;
    else if(code==='ArrowDown'||code==='KeyS') S.lane=0;
  };
  S.onSwipe = (dir)=>{
    if(S.intro>0 || S.done) return;
    if(S.fork && !S.fork.done){ if(dir==='left')resolveFork('L'); else if(dir==='right')resolveFork('R'); return; }
    if(dir==='up') S.lane=1; else if(dir==='down') S.lane=0;
  };
  S.onTap = (x,y)=>{
    if(S.fork && !S.fork.done){ resolveFork(x<VW/2?'L':'R'); }
  };
  S.onPointer = (type,x,y)=>{
    const inBtn = x>VW-150 && y>VH-150;   // LOWER button zone
    if(type==='down' && inBtn) S.holdBtn=true;
    if(type==='up') S.holdBtn=false;
  };

  function resolveFork(choice){
    if(!S.fork || S.fork.done) return;
    S.fork.done=true;
    if(choice===S.fork.correct){ RUN.score+=50; toast('Correct route!'); burst(PX(),laneY(S.lane)-120,'#7ac74f',10); }
    else { RUN.balance-=18; S.wobble=0.8; shake(0.6); toast('Wrong way — steady!'); }
    S.forkCd = rand(7,10);
    setTimeout(()=>{ S.fork=null; }, 500);
  }

  S.update = (dt)=>{
    if(S.intro>0){ S.intro-=dt; S.scroll+=60*dt; return; }
    if(S.done){ S.outro+=dt; S.scroll+=S.speed*0.4*dt; if(S.outro>1.0 && !S._left){ S._left=true; goScene(cfg.arriveScene, cfg.arriveOpts||{}); } return; }

    S.lowering = S.spaceHeld || S.holdBtn;
    S.speed = (cfg.big?300:260) + clamp(S.dist/cfg.targetDist,0,1)*140;
    S.dist += S.speed*dt; S.scroll += S.speed*dt;

    // balance recovers
    RUN.balance = clamp(RUN.balance + 5*dt, 0, 100);
    if(S.wobble>0) S.wobble-=dt;

    // forks
    if(!S.fork){ S.forkCd-=dt; if(S.forkCd<=0 && S.dist < cfg.targetDist-300) startFork(); }
    else if(!S.fork.done){ S.fork.t-=dt; if(S.fork.t<=0) resolveFork(S.fork.correct==='L'?'R':'L'); }

    // spawn (paused during a fork prompt)
    if(!S.fork){
      if(S.dist>=S.nextObs) spawnObs();
      if(S.dist>=S.nextItem) spawnItem();
    }

    const curH = S.lowering?80:132;
    const box = {x:PX()-46, y:laneY(S.lane)-curH, w:92, h:curH};

    // obstacles
    for(const o of S.obstacles){
      o.x -= S.speed*dt;
      if(o.passed) continue;
      let hit=false;
      if(o.high){
        const bottom = CFG.groundY-92;             // banner hangs to here
        const ob={x:o.x-o.w/2, y:0, w:o.w, h:bottom};
        if(!S.lowering && aabb(box,ob)) hit=true;
      }else{
        if(o.lane===S.lane){
          const oh=70; const ob={x:o.x-o.w/2, y:laneY(o.lane)-oh, w:o.w, h:oh};
          if(aabb(box,ob)) hit=true;
        }
      }
      if(hit){ o.passed=true; RUN.balance-=22; S.wobble=0.9; shake(0.9);
        burst(PX(),laneY(S.lane)-70,'#ff8a1e',12); toast('Careful with Bappa!'); }
    }
    S.obstacles = S.obstacles.filter(o=>o.x>-160);

    // items
    for(const it of S.items){
      it.x -= S.speed*dt; it.y = laneY(it.lane)-70;
      if(!it.got && it.lane===S.lane && Math.abs(it.x-PX())<48){
        it.got=true; if(it.kind==='modak'){RUN.modaks++; RUN.score+=10;} else {RUN.flowers++; RUN.score+=6;}
        burst(it.x,it.y,'#ffd45e',8);
      }
    }
    S.items = S.items.filter(it=>!it.got && it.x>-40);

    // balance empty -> big wobble, refill, no game over
    if(RUN.balance<=0){ RUN.balance=28; S.wobble=1.2; shake(1); toast('Whoa! Keep Bappa steady!'); }

    if(S.dist>=cfg.targetDist){ S.done=true; RUN.score+=100; }
  };

  S.render = ()=>{
    ctx.setTransform(dpr*scale,0,0,dpr*scale,0,0);
    applyShake();
    // 2D festival-street strip (tiles + scrolls) takes priority when present
    if(cfg.bgImage && drawScrollImage(cfg.bgImage, S.scroll*0.55)){
      groundShadow();
    // full-scene scrolling backdrop from the Act's background sheet
    } else if(cfg.bgKey && drawScrollBG(cfg.bgKey, cfg.bgP[0], cfg.bgP[1], S.scroll*0.55)){
      groundShadow();
    } else if(cfg.bg==='river'){
      drawSky(cfg.pal.top,cfg.pal.bot);
      tileLayer('skyline', S.scroll*0.25, CFG.groundY-200, 200);
      drawStringLights(S.scroll*0.5, CFG.groundY-170);
      drawGround(S.scroll, '#6b5238');
    }else{
      drawStreet(S.scroll, cfg.pal);
      drawGround(S.scroll, '#3a2a3f');
    }

    // items behind
    for(const it of S.items){
      const s = it.lane===1?0.85:1;
      ctx.font=`${Math.round(30*s)}px serif`; ctx.textAlign='center';
      ctx.fillText(it.kind==='modak'?'🍬':'🌼', it.x, it.y);
    }
    // ground obstacles (far lane first for depth)
    for(const o of S.obstacles.filter(o=>!o.high).sort((a,b)=>b.lane-a.lane))
      drawGroundObs(o);
    // procession
    const px=PX() + (S.wobble>0?Math.sin(sceneT*40)*4*S.wobble:0);
    const gy=laneY(S.lane) + (S.lane===1?-2:0);
    ctx.save(); if(S.lane===1){ /* far lane slightly smaller */ }
    drawProcessionScaled(px, gy, S.lowering, sceneT, S.lane===1?0.9:1, cfg.big);
    ctx.restore();
    // high obstacles in front (overhead)
    for(const o of S.obstacles.filter(o=>o.high)) drawHighObs(o);

    vignette();
    drawHud();
    if(S.fork && !S.fork.done) drawFork();
    if(S.intro>0) drawIntro();
    if(S.done) { ctx.save(); ctx.globalAlpha=clamp(S.outro,0,1);
      banner(cfg.arriveTitle||'Arrived!', VH*0.4); ctx.restore(); }
  };

  function drawGroundObs(o){
    const s=o.lane===1?0.85:1, y=laneY(o.lane);
    ctx.save(); ctx.translate(o.x,y); ctx.scale(s,s);
    const w=o.w, h=70;
    if(o.kind==='pothole'){ ctx.fillStyle='#1c1420'; ctx.beginPath(); ctx.ellipse(0,-6,w*0.6,12,0,0,7); ctx.fill(); }
    else if(o.kind==='rock'){ ctx.fillStyle='#7a7a86'; ctx.beginPath();
      ctx.moveTo(-w/2,0);ctx.lineTo(-w*0.3,-h);ctx.lineTo(w*0.2,-h);ctx.lineTo(w/2,0);ctx.closePath();ctx.fill(); }
    else if(o.kind==='cart'){ ctx.fillStyle='#8a5a2a'; roundRect(-w/2,-h,w,h*0.6,5);ctx.fill();
      ctx.fillStyle='#ff8a1e'; roundRect(-w/2,-h,w,10,4);ctx.fill();
      ctx.fillStyle='#3a2020'; ctx.beginPath();ctx.arc(-w*0.3,0,8,0,7);ctx.fill();ctx.beginPath();ctx.arc(w*0.3,0,8,0,7);ctx.fill(); }
    else if(o.kind==='barricade'){ ctx.fillStyle='#c2185b'; roundRect(-w/2,-h*0.5,w,h*0.4,4);ctx.fill();
      ctx.fillStyle='#fff3e0'; for(let i=-w/2;i<w/2;i+=14)ctx.fillRect(i,-h*0.5,7,h*0.4); }
    else { ctx.fillStyle='#b5651d'; ctx.beginPath();
      ctx.moveTo(-w/2,0);ctx.quadraticCurveTo(-w/2-6,-h*0.6,-w*0.25,-h);ctx.lineTo(w*0.25,-h);
      ctx.quadraticCurveTo(w/2+6,-h*0.6,w/2,0);ctx.closePath();ctx.fill();
      ctx.fillStyle='#7a3f12';ctx.fillRect(-w*0.3,-h,w*0.6,6); }
    ctx.restore();
  }
  function drawHighObs(o){
    ctx.save(); ctx.translate(o.x,0);
    const bottom=CFG.groundY-92;
    if(o.kind==='toran'){
      ctx.strokeStyle='#6b4a2a';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(-o.w/2,20);ctx.lineTo(o.w/2,20);ctx.stroke();
      ctx.fillStyle='#2e7d32';
      for(let x=-o.w/2;x<o.w/2;x+=16){ctx.beginPath();ctx.moveTo(x,22);ctx.lineTo(x+8,bottom);ctx.lineTo(x+16,22);ctx.closePath();ctx.fill();}
    }else{
      ctx.fillStyle='#c2185b';ctx.fillRect(-o.w/2,0,o.w,bottom-28);
      ctx.fillStyle='#ffc43d';ctx.font='bold 20px Trebuchet MS';ctx.textAlign='center';
      ctx.fillText('॥ शुभ ॥',0,bottom*0.5);
      ctx.fillStyle='#ffb347';
      for(let x=-o.w/2;x<o.w/2;x+=18){ctx.beginPath();ctx.moveTo(x,bottom-28);ctx.lineTo(x+9,bottom-10);ctx.lineTo(x+18,bottom-28);ctx.closePath();ctx.fill();}
    }
    ctx.restore();
  }
  function drawFork(){
    ctx.save(); ctx.fillStyle='rgba(10,6,26,.35)'; ctx.fillRect(0,0,VW,VH);
    banner('Which way to '+ (cfg.destName||'the Mandapam') +'?', VH*0.26);
    const L=S.fork.correct, labels=cfg.forkLabels||['Left Street','Right Street'];
    // show two arrows; correct one leads to destination but player must guess by signboard hint
    ctx.font='800 40px Trebuchet MS'; ctx.textAlign='center';
    ctx.fillStyle='#ffd45e'; ctx.fillText('◀  '+labels[0], VW*0.28, VH*0.5);
    ctx.fillText(labels[1]+'  ▶', VW*0.72, VH*0.5);
    ctx.fillStyle='#fff3e0'; ctx.font='600 16px Trebuchet MS';
    ctx.fillText('Follow the '+ (cfg.destName||'mandapam') +' signs · '+Math.ceil(S.fork.t)+'s', VW/2, VH*0.62);
    // hint arrow toward correct
    ctx.fillStyle='#7ac74f'; ctx.font='700 18px Trebuchet MS';
    ctx.fillText('→ this way to '+(cfg.destName||'Mandapam'), L==='L'?VW*0.28:VW*0.72, VH*0.56);
    ctx.restore();
  }
  function drawIntro(){
    ctx.save(); ctx.globalAlpha=clamp(S.intro/2.2,0,1)*0.5; ctx.fillStyle='#0b0720'; ctx.fillRect(0,0,VW,VH); ctx.restore();
    banner(cfg.title, VH*0.36, cfg.subtitle);
    caption('↑ ↓ change side   ·   hold SPACE / LOWER to duck   ·   ← → at forks');
  }
  function drawHud(){
    let x=14;
    x += pill(14, 14+safeTop(), '', Math.floor(RUN.dist||S.dist/10)+'m') + 8;
    pill(14, 54+safeTop(), 'MODAK', RUN.modaks, '#ffd45e');
    // balance meter top-right
    drawMeter(VW-244, 20+safeTop(), 230, 18, RUN.balance/100,
      RUN.balance>40?'#7ac74f':(RUN.balance>20?'#ffc43d':'#e8517a'), 'BAPPA BALANCE');
    // progress to destination
    drawMeter(VW-244, 60+safeTop(), 230, 12, clamp(S.dist/cfg.targetDist,0,1), '#ff8a1e', null);
    // LOWER button (touch)
    drawButton({x:VW-150,y:VH-96,w:132,h:64,label:'LOWER ▾',
      color:S.lowering?['#b6ff8a','#5fae3a']:['#5a3f86','#3a2560'], text:'#fff3e0'});
  }
  return S;
}
function safeTop(){ return 0; }

// draw procession with a depth scale.
// Prefers the two-frame photo sprite (running walk-cycle); falls back to procedural art.
function drawProcessionScaled(px, gy, low, t, s, big){
  if(drawProcessionSprite(px, gy, low, t, s)) return;
  ctx.save(); ctx.translate(px,gy); ctx.scale(s,s); ctx.translate(-px,-gy);
  drawProcession(px, gy, low, t, {big});
  ctx.restore();
}

// animate the palanquin procession from a 12-frame walk-cycle.
const PROC_FPS = 10, PROC_N = 8;                    // 8-frame walk cycle (~0.8s)
function drawProcessionSprite(px, gy, low, t, s){
  const idx = Math.floor(t*PROC_FPS) % PROC_N;
  const img = sprite('proc'+idx); if(!img) return false;
  const ratio = img.naturalWidth / img.naturalHeight;
  const baseH = VH*0.44;                            // palanquin+idol height
  const h = baseH*s, w = h*ratio;
  const bounce = Math.abs(Math.sin(t*PROC_FPS*0.5*Math.PI))*3; // small hop; legs carry the motion
  const sy = low ? 0.80 : 1;                        // crouch squash when lowering
  ctx.save();
  ctx.translate(px, gy - bounce*s);                // feet anchored at gy
  ctx.scale(1, sy);
  ctx.drawImage(img, -w*0.5, -h, w, h);            // anchor bottom-centre on the palanquin
  ctx.restore();
  return true;
}

/* ---------------- Act 1 registration ---------------- */
Scenes.act1 = makeProcession({
  pal: PAL.street, bg:'street', big:false, targetDist: 3600,
  bgImage:'street2d',                      // 2D festival-street side-scroller strip
  bgKey:'bg1', bgP:[1,0],                 // "main street route" panel (fallback)
  title:'Act 1 · Bring Bappa Home', subtitle:'Carry Ganesha safely to the mandapam',
  destName:'Mandapam', forkLabels:['Old Street','Main Road'],
  arriveScene:'act2', arriveTitle:'Reached the Mandapam!',
});
