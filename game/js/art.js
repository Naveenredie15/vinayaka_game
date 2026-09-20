"use strict";
/* ================================================================
   art.js — shared drawing helpers used by every Act.
   Backgrounds, the palanquin procession, canvas UI and cinematics.
   All Act-specific art lives in the act*.js files.
   ================================================================ */

/* ---------- backgrounds ---------- */
function drawSky(top, bot, sun=true){
  const g = ctx.createLinearGradient(0,0,0,VH);
  g.addColorStop(0,top); g.addColorStop(1,bot);
  ctx.fillStyle=g; ctx.fillRect(0,0,VW,VH);
  if(sun){
    const gx=VW*0.74, gy=VH*0.28, r=130;
    const rg=ctx.createRadialGradient(gx,gy,10,gx,gy,r);
    rg.addColorStop(0,'rgba(255,226,150,.9)'); rg.addColorStop(1,'rgba(255,226,150,0)');
    ctx.fillStyle=rg; ctx.beginPath(); ctx.arc(gx,gy,r,0,7); ctx.fill();
    ctx.fillStyle='rgba(255,240,200,.95)'; ctx.beginPath(); ctx.arc(gx,gy,36,0,7); ctx.fill();
  }
}
// tiled sprite layer at a horizon band
function tileLayer(name, scroll, yTop, h){
  const img = sprite(name); if(!img) return false;
  const w = h * img.naturalWidth/img.naturalHeight;
  let x = -((scroll % w) + w) % w;
  for(; x < VW; x += w) ctx.drawImage(img, x, yTop, w, h);
  return true;
}
function drawStringLights(scroll, y){
  const off=-(scroll%160);
  ctx.strokeStyle='rgba(255,220,150,.4)'; ctx.lineWidth=2; ctx.beginPath();
  for(let x=off;x<VW+40;x+=40){ const yy=y+Math.sin((x+scroll)*0.03)*8;
    x===off?ctx.moveTo(x,yy):ctx.lineTo(x,yy); } ctx.stroke();
  for(let x=off;x<VW+40;x+=40){ const yy=y+Math.sin((x+scroll)*0.03)*8+6;
    ctx.fillStyle=(Math.floor(x/40)%2)?'#ffc43d':'#ff8a1e';
    ctx.beginPath();ctx.arc(x,yy,3,0,7);ctx.fill(); }
}
// festival street: sky + building backdrop + string lights
function drawStreet(scroll, pal){
  drawSky(pal.top, pal.bot);
  const gy = CFG.groundY;
  if(!tileLayer('bg_mid', scroll*0.4, gy-190, 200)){
    ctx.fillStyle='rgba(52,34,86,.6)';
    const off=-(scroll*0.4%160);
    for(let x=off;x<VW+160;x+=160){ const h=70+((Math.sin(x*0.7)+1)*22); ctx.fillRect(x,gy-h,80,h); }
  }
  drawStringLights(scroll*0.5, gy-160);
}
function drawGround(scroll, top='#3a2a3f'){
  const y=CFG.groundY;
  ctx.fillStyle=top; ctx.fillRect(0,y,VW,VH-y);
  ctx.fillStyle='rgba(0,0,0,.18)'; ctx.fillRect(0,y,VW,8);
  ctx.fillStyle='rgba(255,196,61,.5)';
  const off=-(scroll%120);
  for(let x=off;x<VW+120;x+=120) ctx.fillRect(x, y+(VH-y)*0.55, 60, 5);
  // marigold garland kerb
  const off2=-(scroll%26);
  for(let x=off2;x<VW+26;x+=26){ ctx.fillStyle=(Math.floor(x/26)%2)?'#ff8a1e':'#ffb347';
    ctx.beginPath();ctx.arc(x,y+4,6,0,7);ctx.fill(); }
}
function drawWater(scroll, yTop){
  if(!tileLayer('water4', scroll, yTop, VH-yTop)){
    const g=ctx.createLinearGradient(0,yTop,0,VH); g.addColorStop(0,'#2e8f9f'); g.addColorStop(1,'#12556a');
    ctx.fillStyle=g; ctx.fillRect(0,yTop,VW,VH-yTop);
  }
  ctx.fillStyle='rgba(255,255,255,.10)';
  const off=-(scroll%90);
  for(let x=off;x<VW;x+=90) ctx.fillRect(x, yTop+18+Math.sin((x+scroll)*0.05)*4, 46, 3);
}

/* ---------- full-scene backdrops (panelled background sheets) ---------- */
// panel grid per background sheet (cols, rows)
const BG_GRID = { bg1:[4,2], bg2:[4,2], bg3:[3,3], bg4:[3,3] };
// fraction of each panel's bottom to crop (bg1/bg2 sheets have caption labels there)
const BG_CROP = { bg1:0.11, bg2:0.11, bg3:0, bg4:0 };
function bgPanel(key, col, row){
  const img = sprite(key); if(!img) return null;
  const [C,R] = BG_GRID[key] || [1,1];
  const pw = img.naturalWidth/C, ph = img.naturalHeight/R;
  const mx = pw*0.012, my = ph*0.02, cb = BG_CROP[key]||0;
  return { img, sx:col*pw+mx, sy:row*ph+my, sw:pw-2*mx, sh:ph*(1-cb)-my };
}
// scroll a backdrop panel across the screen at full height (procession acts)
function drawScrollBG(key, col, row, scroll){
  const p = bgPanel(key,col,row); if(!p) return false;
  const dh = VH, dw = p.sw*(VH/p.sh);
  let x = -(((scroll % dw)+dw) % dw);
  for(; x < VW; x += dw) ctx.drawImage(p.img, p.sx,p.sy,p.sw,p.sh, x,0, dw,dh);
  return true;
}
// draw a single panel scaled to COVER the screen (static scenes/cinematics)
function drawCoverBG(key, col, row){
  const p = bgPanel(key,col,row); if(!p) return false;
  const s = Math.max(VW/p.sw, VH/p.sh), dw=p.sw*s, dh=p.sh*s;
  ctx.drawImage(p.img, p.sx,p.sy,p.sw,p.sh, (VW-dw)/2,(VH-dh)/2, dw,dh);
  return true;
}
// draw a whole single-frame image scaled to COVER the screen (static backdrops)
function drawCoverImage(name){
  const img = sprite(name); if(!img) return false;
  const iw = img.naturalWidth, ih = img.naturalHeight;
  const s = Math.max(VW/iw, VH/ih), dw = iw*s, dh = ih*s;
  ctx.drawImage(img, 0,0,iw,ih, (VW-dw)/2,(VH-dh)/2, dw,dh);
  return true;
}
// tile a full-height 2D strip horizontally and scroll it (side-scroller backdrops).
// Mirror-tiles (flips every other copy) so edges always meet seamlessly, even
// when the source image's left/right ends don't line up.
function drawScrollImage(name, scroll){
  const img = sprite(name); if(!img) return false;
  const iw = img.naturalWidth, ih = img.naturalHeight;
  const dh = VH, dw = iw*(VH/ih);
  const k0 = Math.floor(scroll/dw);           // leftmost tile covering the screen
  for(let k=k0; ; k++){
    const x = k*dw - scroll;
    if(x >= VW) break;
    const flip = (((k%2)+2)%2) === 1;         // absolute parity → stable across frames
    ctx.save();
    if(flip){ ctx.translate(x+dw, 0); ctx.scale(-1,1); ctx.drawImage(img, 0,0,iw,ih, 0,0, dw,dh); }
    else    { ctx.drawImage(img, 0,0,iw,ih, x,0, dw,dh); }
    ctx.restore();
  }
  return true;
}
function groundShadow(){
  ctx.save(); ctx.globalAlpha=0.18; ctx.fillStyle='#000';
  ctx.fillRect(0, CFG.groundY+18, VW, VH-CFG.groundY-18); ctx.restore();
}

/* ---------- palanquin procession (Act 1 & 4) ---------- */
// leadX = palanquin x; lowered = crouch pose; big = bigger procession (Act4)
function drawProcession(leadX, groundY, lowered, t, {big=false, onRaft=false}={}){
  // trailing dancers/dhol behind (to the left)
  const n = big ? 7 : 3;
  for(let i=0;i<n;i++){
    const x = leadX - 150 - i*54 - (i%2)*10;
    if(x < -70) continue;
    const bob = Math.sin(t*8 + i)*4;
    regDraw('celeb4'+(i%12), x, groundY+bob+4, {h:96, flip:true});
  }
  // dust
  ctx.save(); ctx.globalAlpha=0.14; ctx.fillStyle='#d8b48a';
  ctx.beginPath(); ctx.ellipse(leadX-90, groundY-6, 110, 24, 0,0,7); ctx.fill(); ctx.restore();
  // the palanquin unit (art faces left -> flip to face right)
  const bob = lowered?0:Math.sin(t*9)*3;
  const h = big?260:240;
  if(onRaft){
    regDraw('carry3', leadX, groundY+18, {h:h*0.95, flip:true});
  }else{
    regDraw(lowered?'paln_low':'paln_walk', leadX, groundY+bob+8, {h, flip:true});
  }
}

/* ---------- canvas UI ---------- */
function drawButton(b){
  const r=14;
  ctx.save();
  const grad=ctx.createLinearGradient(0,b.y,0,b.y+b.h);
  const c = b.color || ['#ffd45e','#ff9a26'];
  grad.addColorStop(0,c[0]); grad.addColorStop(1,c[1]);
  ctx.fillStyle=grad;
  roundRect(b.x,b.y,b.w,b.h,r); ctx.fill();
  ctx.fillStyle='rgba(0,0,0,.25)'; roundRect(b.x,b.y+b.h-4,b.w,4,r); ctx.fill();
  ctx.fillStyle=b.text||'#3a1600';
  ctx.font=`800 ${Math.round(b.h*0.4)}px "Trebuchet MS",sans-serif`;
  ctx.textAlign='center'; ctx.textBaseline='middle';
  ctx.fillText(b.label, b.x+b.w/2, b.y+b.h/2+1);
  ctx.restore();
}
function drawMeter(x,y,w,h,frac,col,label){
  ctx.save();
  ctx.fillStyle='rgba(20,12,44,.6)'; roundRect(x,y,w,h,h/2); ctx.fill();
  frac=clamp(frac,0,1);
  if(frac>0){ ctx.fillStyle=col; roundRect(x+3,y+3,(w-6)*frac,h-6,(h-6)/2); ctx.fill(); }
  if(label){ ctx.fillStyle='#fff3e0'; ctx.font=`700 ${Math.round(h*0.62)}px "Trebuchet MS"`;
    ctx.textAlign='left'; ctx.textBaseline='middle'; ctx.fillText(label, x, y-8); }
  ctx.restore();
}
function pill(x,y,label,val,valcol='#fff'){
  ctx.save();
  ctx.font='800 20px "Trebuchet MS"'; ctx.textBaseline='middle';
  const txt=(label?label+' ':'')+val; const w=ctx.measureText(txt).width+26;
  ctx.fillStyle='rgba(20,12,44,.55)'; roundRect(x,y,w,34,12); ctx.fill();
  ctx.textAlign='left';
  if(label){ ctx.fillStyle='#c8a4bd'; ctx.font='700 12px "Trebuchet MS"'; ctx.fillText(label, x+12, y+17);
    const lw=ctx.measureText(label+' ').width; ctx.fillStyle=valcol; ctx.font='800 20px "Trebuchet MS"';
    ctx.fillText(val, x+12+lw, y+17); }
  else { ctx.fillStyle=valcol; ctx.font='800 20px "Trebuchet MS"'; ctx.fillText(val, x+13, y+17); }
  ctx.restore(); return w;
}
function banner(text, y, sub){
  ctx.save(); ctx.textAlign='center';
  ctx.fillStyle='#3a1030'; ctx.font='800 clamp(28px,6vw,54px) "Trebuchet MS"';
  const fs=Math.min(54, VW*0.06); ctx.font=`800 ${fs}px "Trebuchet MS"`;
  ctx.fillText(text, VW/2+2, y+3);
  ctx.fillStyle='#ffd45e'; ctx.fillText(text, VW/2, y);
  if(sub){ ctx.fillStyle='#fff3e0'; ctx.font=`600 ${Math.round(fs*0.42)}px "Trebuchet MS"`;
    ctx.fillText(sub, VW/2, y+fs*0.7); }
  ctx.restore();
}
function caption(text, sub){
  ctx.save(); ctx.textAlign='center';
  ctx.fillStyle='rgba(10,6,26,.55)'; ctx.fillRect(0,VH-92,VW,92);
  ctx.fillStyle='#fff3e0'; ctx.font='700 26px "Trebuchet MS"'; ctx.fillText(text, VW/2, VH-54);
  if(sub){ ctx.fillStyle='#e0b8d0'; ctx.font='500 16px "Trebuchet MS"'; ctx.fillText(sub, VW/2, VH-26); }
  ctx.restore();
}
function fadeOverlay(alpha, color='#0b0720'){
  if(alpha<=0) return; ctx.save(); ctx.globalAlpha=clamp(alpha,0,1);
  ctx.fillStyle=color; ctx.fillRect(0,0,VW,VH); ctx.restore();
}
function vignette(){
  ctx.save();
  const vg=ctx.createRadialGradient(VW/2,VH/2,VH*0.32,VW/2,VH/2,VH*0.85);
  vg.addColorStop(0,'rgba(0,0,0,0)'); vg.addColorStop(1,'rgba(0,0,0,.26)');
  ctx.fillStyle=vg; ctx.fillRect(0,0,VW,VH); ctx.restore();
}

// festive palettes per act phase
const PAL = {
  street:{top:'#3a2168', bot:'#c77a4a'},
  morning:{top:'#4a6bb0', bot:'#ffd39b'},
  dusk:{top:'#3a2168', bot:'#a24d7a'},
  river:{top:'#123a5c', bot:'#e0975a'},
};

/* ================================================================
   PORTRAIT stage helpers (added for the endless festival runner)
   ================================================================ */

// map the 540x960 design stage into the (letterboxed) device canvas
function stageTransform(){ ctx.setTransform(dpr*scale, 0, 0, dpr*scale, dpr*ox, dpr*oy); }

// Start a frame: clear the whole device canvas (dark gutters) then set
// the letterboxed design transform so everything draws in VW x VH units.
function beginFrame(){
  ctx.setTransform(dpr,0,0,dpr,0,0);
  ctx.fillStyle = '#0a0616';
  ctx.fillRect(0, 0, canvas.width/dpr, canvas.height/dpr);
  stageTransform();
}

/* ---------- perspective lane geometry (3-lane road) ----------
   depth d: 0 = far horizon, 1 = player line. */
function depthY(d){ return VH*CFG.horizonY + (VH*CFG.playerY - VH*CFG.horizonY)*d; }
function roadHalfPx(d){ return (VW*CFG.roadTopW + (VW*CFG.roadBotW - VW*CFG.roadTopW)*d)/2; }
function laneFrac(i){ return (2*(i+0.5)/CFG.lanes) - 1; }         // -0.66, 0, +0.66
function laneX(i,d){ return VW/2 + laneFrac(i)*roadHalfPx(d); }
function depthScale(d){ return 0.42 + 0.78*d; }                   // far small → near big

// festive portrait street: sky, side buildings, a scrolling perspective
// road with lane stripes + marigold kerbs, and overhead string lights.
function drawRoad(scroll, pal){
  drawSky(pal.top, pal.bot);
  const hy = depthY(0), py = depthY(1);

  // distant skyline band on the horizon
  ctx.save();
  ctx.fillStyle = 'rgba(40,26,72,.55)';
  const so = -((scroll*0.15) % 80);
  for(let x=so; x<VW+80; x+=80){ const h=26+((Math.sin(x*0.6)+1)*16);
    ctx.fillRect(x, hy-h, 46, h); }
  ctx.restore();

  // the road trapezoid
  const tl=laneX(0,0)-6, tr=laneX(CFG.lanes-1,0)+6;
  const bl=VW/2-roadHalfPx(1),  br=VW/2+roadHalfPx(1);
  ctx.fillStyle = '#2b2033';
  ctx.beginPath(); ctx.moveTo(VW/2-roadHalfPx(0),hy); ctx.lineTo(VW/2+roadHalfPx(0),hy);
  ctx.lineTo(br,py); ctx.lineTo(bl,py); ctx.closePath(); ctx.fill();

  // lane divider stripes (scrolling toward the player)
  ctx.strokeStyle='rgba(255,196,61,.35)'; ctx.lineWidth=2;
  for(let li=1; li<CFG.lanes; li++){
    ctx.beginPath();
    const fx = (laneFrac(li-1)+laneFrac(li))/2;
    ctx.moveTo(VW/2+fx*roadHalfPx(0), hy);
    ctx.lineTo(VW/2+fx*roadHalfPx(1), py);
    ctx.stroke();
  }
  // dashed centre-of-lane rungs give a sense of speed
  ctx.fillStyle='rgba(255,226,150,.5)';
  for(let k=0;k<14;k++){
    let d = ((k/14) + ((scroll*0.0016)%(1/14)));
    d = d - Math.floor(d);
    const y=depthY(d), hw=roadHalfPx(d), th=Math.max(2,10*d);
    ctx.fillRect(VW/2-hw*0.06, y, hw*0.12, th);
  }
  // marigold kerbs down both edges
  for(let k=0;k<18;k++){
    let d = ((k/18) + ((scroll*0.0016)%(1/18))); d -= Math.floor(d);
    const y=depthY(d), hw=roadHalfPx(d), r=Math.max(1.5,5*d);
    ctx.fillStyle=(k%2)?'#ff8a1e':'#ffb347';
    ctx.beginPath(); ctx.arc(VW/2-hw,y,r,0,7); ctx.fill();
    ctx.beginPath(); ctx.arc(VW/2+hw,y,r,0,7); ctx.fill();
  }
  // overhead festival string lights across the top
  drawStringLights(scroll*0.4, VH*CFG.horizonY - 26);
}

/* ---------- procedural modak (sweet dumpling collectible) ---------- */
function drawModak(x,y,r,glow){
  ctx.save(); ctx.translate(x,y);
  if(glow){ const g=ctx.createRadialGradient(0,0,1,0,0,r*2.2);
    g.addColorStop(0,'rgba(255,214,90,.5)'); g.addColorStop(1,'rgba(255,214,90,0)');
    ctx.fillStyle=g; ctx.beginPath(); ctx.arc(0,0,r*2.2,0,7); ctx.fill(); }
  // body
  ctx.fillStyle='#ffd77a'; ctx.beginPath();
  ctx.moveTo(0,-r*1.15);
  ctx.quadraticCurveTo(r*1.05,-r*0.1, r*0.8,r*0.75);
  ctx.quadraticCurveTo(0,r*1.05, -r*0.8,r*0.75);
  ctx.quadraticCurveTo(-r*1.05,-r*0.1, 0,-r*1.15);
  ctx.closePath(); ctx.fill();
  // pleats
  ctx.strokeStyle='rgba(180,120,20,.5)'; ctx.lineWidth=Math.max(1,r*0.09);
  for(let a=-2;a<=2;a++){ ctx.beginPath(); ctx.moveTo(0,-r*0.2);
    ctx.lineTo(a*r*0.34, r*0.8); ctx.stroke(); }
  // tip
  ctx.fillStyle='#ffb347'; ctx.beginPath(); ctx.arc(0,-r*1.15,r*0.22,0,7); ctx.fill();
  ctx.restore();
}

/* ---------- decorative card frame (game-over share card) ---------- */
function drawCardFrame(x,y,w,h){
  ctx.save();
  // panel
  const g=ctx.createLinearGradient(0,y,0,y+h);
  g.addColorStop(0,'#2a1550'); g.addColorStop(1,'#3a1030');
  ctx.fillStyle=g; roundRect(x,y,w,h,22); ctx.fill();
  // gold border
  ctx.lineWidth=4; ctx.strokeStyle='#ffd45e'; roundRect(x+3,y+3,w-6,h-6,20); ctx.stroke();
  // marigold dots along the top edge
  for(let i=0;i<=Math.floor(w/22);i++){ ctx.fillStyle=(i%2)?'#ff8a1e':'#ffb347';
    ctx.beginPath(); ctx.arc(x+11+i*22, y, 5,0,7); ctx.fill(); }
  ctx.restore();
}
