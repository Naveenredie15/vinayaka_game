"use strict";
/* ================================================================
   assets.js — sprite loading layer
   ----------------------------------------------------------------
   The game runs on built-in PROCEDURAL art (js/art.js) so it is
   playable with zero image files. The four transparent Act atlases
   (built by building_images/build_atlas.py) supply the painted
   sprites the runner uses: the palanquin (paln_walk / paln_low /
   paln_front) and festival devotees (celeb4*). See js/atlas.js.
   Every asset is optional — a missing atlas just falls back to code art.
   ================================================================ */

// name -> file path. art.js / atlas.js look these up by name.
const ASSET_MANIFEST = {
  act1: 'assets/atlas/act1.png',   // palanquin procession sprites
  act2: 'assets/atlas/act2.png',   // decorations (mandapam) — kept for future
  act3: 'assets/atlas/act3.png',   // auction/celebration — kept for future
  act4: 'assets/atlas/act4.png',   // devotees (celeb4*) + river scene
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
