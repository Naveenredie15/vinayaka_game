"use strict";
/* ================================================================
   atlas.js — named sub-rectangles inside the 4 transparent Act
   atlases (built by building_images/build_atlas.py).
   Coordinates are in each sheet's native 1536x1024 space.
   REG[name] = [atlasKey, x, y, w, h]
   Draw with regDraw(name, cx, cy, {h|w, ax, ay, flip, alpha}).
   Tweak a number here to re-frame a sprite — no re-slicing needed.
   ================================================================ */
const REG = {
  // ---------- ACT 1 : palanquin procession (clean 4x3 grid) ----------
  paln_walk:  ['act1',   6,  10, 372, 320],   // carriers walking (profile)
  paln_low:   ['act1',   6, 690, 372, 325],   // carriers crouched -> lowered
  paln_front: ['act1', 396,   8, 356, 318],   // front view (menu hero)

  // ---------- ACT 2 : mandapam + decorations ----------
  mandapam_empty: ['act2',  20,   8, 500, 392],
  mandapam_full:  ['act2', 540,   8, 512, 392],
  garland1: ['act2', 1070,  20, 250, 110],
  garland2: ['act2', 1330,  20, 200, 110],
  toran:    ['act2', 1040, 150, 300,  90],
  lights:   ['act2', 1040, 235, 300,  80],
  drape:    ['act2', 1150, 320, 380,  90],
  diya:     ['act2', 1085, 460,  95, 130],
  lamp:     ['act2', 1010, 452,  70, 155],
  modakplate:['act2',1180, 478, 150,  95],
  rangoli:  ['act2', 1000, 645, 195, 180],
  ladder:   ['act2', 1210, 645, 145, 185],
  plant:    ['act2', 1375, 452, 155, 255],
  pillar:   ['act2',  895, 410,  95, 305],
  flower_m: ['act2',   40, 730, 115,  95],
  flower_w: ['act2',  150, 742,  95,  85],
  leaf:     ['act2',  300, 742,  85,  85],
  diya2:    ['act2',  398, 735,  95, 100],
  lantern:  ['act2',  540, 715,  75, 125],
  flag2:    ['act2',  688, 725,  62, 115],
  bunting:  ['act2',  778, 728, 205,  92],
  carpet:   ['act2',   40, 858, 225, 112],
  steps:    ['act2',  288, 848, 225, 122],
  railing1: ['act2',  540, 848, 225, 122],
  crate:    ['act2', 1040, 848, 125, 122],

  // ---------- ACT 3 : auction + celebration ----------
  laddu:      ['act3',  20,  10, 310, 350],
  podium_auct:['act3', 350,  10, 275, 350],
  dhol3:      ['act3', 600,  60, 170, 300],
  gflag:      ['act3',1250, 600, 120, 220],
  speaker:    ['act3',1380, 600, 150, 210],
  money:      ['act3', 600, 815, 120,  90],
  coinbag:    ['act3', 600, 905, 165,  85],
  stage3:     ['act3', 940, 805, 195, 190],
  counter:    ['act3',1180, 822, 275, 122],
  confetti3:  ['act3',1460, 815,  76, 115],

  // ---------- ACT 4 : visarjan ----------
  immerse1: ['act4',1000,  40, 180, 200],
  immerse2: ['act4',1180,  60, 150, 180],
  immerse3: ['act4',1330, 120, 150, 120],
  ghat:     ['act4',  10, 510, 380, 190],
  skyline:  ['act4', 400, 510, 470, 190],
  boat0:    ['act4',   0, 710, 232, 130],
  boat1:    ['act4', 232, 710, 232, 130],
  boat2:    ['act4', 470, 715, 210, 125],
  flag4:    ['act4',  10, 860, 170, 130],
  barricade:['act4', 220, 865, 200, 125],
  djtruck:  ['act4', 550, 850, 230, 140],
  floatdiya:['act4',1120, 760, 400,  80],
  fireworks:['act4',1120, 860, 416, 140],
  water4:   ['act4', 890, 510, 150,  95],
};

// expand evenly-spaced strips into REG entries: name0..name(n-1)
function addStrip(prefix, atlas, x0, y0, cellW, h, n, gap=0){
  for(let i=0;i<n;i++) REG[prefix+i] = [atlas, Math.round(x0+i*(cellW+gap)), y0, cellW, h];
}
addStrip('dec',    'act2',  10, 420, 148, 295, 6);   // decorator poses
addStrip('bidder', 'act3', 740,  20, 150, 340, 5);   // paddle bidders
addStrip('react',  'act3',   0, 400, 139, 185,11);   // reaction faces
addStrip('celeb3', 'act3',   0, 600, 155, 190, 8);   // celebration devotees
addStrip('pad',    'act3',   0, 815,  96,  95, 6);   // paddle icons 10k..1L
addStrip('carry',  'act4',   0,  10, 250, 240, 4);   // carry-to-water poses
addStrip('celeb4', 'act4',   0, 300, 128, 180,12);   // procession dancers

// draw a named region; cx,cy is the anchor point (default bottom-centre)
function regDraw(name, cx, cy, o={}){
  const r = REG[name]; if(!r) return false;
  const img = sprite(r[0]); if(!img) return false;
  const rw=r[3], rh=r[4];
  let dw, dh;
  if(o.h){ dh=o.h; dw=rw/rh*o.h; }
  else if(o.w){ dw=o.w; dh=rh/rw*o.w; }
  else { dw=rw; dh=rh; }
  const ax = o.ax!=null?o.ax:0.5, ay = o.ay!=null?o.ay:1;
  ctx.save();
  if(o.alpha!=null) ctx.globalAlpha=o.alpha;
  ctx.translate(cx, cy);
  if(o.flip) ctx.scale(-1,1);
  if(o.rot) ctx.rotate(o.rot);
  ctx.drawImage(img, r[1],r[2],rw,rh, -dw*ax, -dh*ay, dw, dh);
  ctx.restore();
  return true;
}
