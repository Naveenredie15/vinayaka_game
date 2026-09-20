"use strict";
/* ================================================================
   assets.js — sprite loading layer
   ----------------------------------------------------------------
   The game runs on built-in PROCEDURAL art (js/art.js) so it is
   playable with zero image files. When matching PNGs exist under
   assets/, they are loaded and used automatically instead.

   To use your own art:
     1. Put the two source sheets in assets/sheets/
     2. Run:  python3 tools/slice_assets.py
        (it fills the folders below with individual PNGs)
   ...or just drop individual PNGs with these names yourself.
   Every asset is optional — missing ones fall back to code art.
   ================================================================ */

// name -> file path. Add/rename freely; art.js looks these up by name.
const ASSET_MANIFEST = {
  // transparent Act atlases (source of truth for the art) — see js/atlas.js
  act1: 'assets/atlas/act1.png',
  act2: 'assets/atlas/act2.png',
  act3: 'assets/atlas/act3.png',
  act4: 'assets/atlas/act4.png',
  // full-scene background sheets (panels) — see BG_GRID / drawScrollBG in art.js
  bg1: 'images/act_1_background.png',
  bg2: 'images/act_2_background.png',
  bg3: 'images/act_3_background.png',
  bg4: 'images/act_4_background.png',

  // player animation frames
  ganesha_run1:  'assets/characters/ganesha_run1.png',
  ganesha_run2:  'assets/characters/ganesha_run2.png',
  ganesha_run3:  'assets/characters/ganesha_run3.png',
  ganesha_jump:  'assets/characters/ganesha_jump.png',
  ganesha_slide: 'assets/characters/ganesha_slide.png',
  ganesha_hit:   'assets/characters/ganesha_hit.png',
  ganesha_idle:  'assets/characters/ganesha_idle.png',
  ganesha_collect:'assets/characters/ganesha_collect.png',

  // devotees (procession) — as many as the slicer finds
  devotee1:'assets/devotees/devotee1.png', devotee2:'assets/devotees/devotee2.png',
  devotee3:'assets/devotees/devotee3.png', devotee4:'assets/devotees/devotee4.png',
  devotee5:'assets/devotees/devotee5.png', devotee6:'assets/devotees/devotee6.png',
  devotee7:'assets/devotees/devotee7.png', devotee8:'assets/devotees/devotee8.png',
  devotee9:'assets/devotees/devotee9.png',

  // obstacles
  obs_crate:  'assets/obstacles/crate.png',
  obs_barrier:'assets/obstacles/barrier.png',
  obs_pot:    'assets/obstacles/pot.png',
  obs_barrel: 'assets/obstacles/barrel.png',
  obs_rock:   'assets/obstacles/rock.png',
  obs_cart:   'assets/obstacles/cart.png',
  obs_drum:   'assets/obstacles/drum.png',
  obs_banner: 'assets/obstacles/banner.png',

  // collectibles / power-ups
  coin:   'assets/collectibles/coin.png',
  shield: 'assets/collectibles/shield.png',
  magnet: 'assets/collectibles/magnet.png',
  speed:  'assets/collectibles/lotus.png',   // lotus = speed boost

  // environment / parallax
  bg_far:   'assets/environment/bg_far.png',
  bg_mid:   'assets/environment/bg_mid.png',
  bg_near:  'assets/environment/bg_near.png',
  ground:   'assets/environment/ground.png',
  railing:  'assets/environment/railing.png',
};

const _imgs = {};        // name -> HTMLImageElement
let assetsPending = 0;

function loadAssets(onDone){
  const names = Object.keys(ASSET_MANIFEST);
  assetsPending = names.length;
  if(assetsPending === 0){ onDone(); return; }
  let settled = 0;
  const step = ()=>{ if(++settled >= names.length) onDone(); };
  for(const name of names){
    const img = new Image();
    img.onload  = ()=>{ _imgs[name] = img; step(); };
    img.onerror = ()=>{ step(); };   // missing file → stay on procedural art
    img.src = ASSET_MANIFEST[name];
  }
}

// returns a usable Image or null
function sprite(name){
  const img = _imgs[name];
  return (img && img.complete && img.naturalWidth > 0) ? img : null;
}
function hasSprite(name){ return sprite(name) != null; }

// draw a sprite anchored by feet-center (ax=0.5, ay=1) by default,
// scaled to a target height, preserving aspect ratio.
function drawSpriteH(name, cx, feetY, targetH, ax=0.5, ay=1, flip=false){
  const img = sprite(name); if(!img) return false;
  const ratio = img.naturalWidth / img.naturalHeight;
  const h = targetH, w = h * ratio;
  ctx.save();
  ctx.translate(cx, feetY);
  if(flip) ctx.scale(-1,1);
  ctx.drawImage(img, -w*ax, -h*ay, w, h);
  ctx.restore();
  return true;
}
