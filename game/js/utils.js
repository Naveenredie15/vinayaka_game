"use strict";
/* ================================================================
   utils.js — tiny helpers shared across the project
   ================================================================ */
const rand  = (a,b)=> a + Math.random()*(b-a);
const randi = (a,b)=> Math.floor(rand(a,b+1));
const clamp = (v,a,b)=> v<a?a:v>b?b:v;
const pick  = arr => arr[Math.floor(Math.random()*arr.length)];

// axis-aligned bounding-box overlap
function aabb(a,b){
  return a.x < b.x+b.w && a.x+a.w > b.x && a.y < b.y+b.h && a.y+a.h > b.y;
}

// rounded-rect path on the shared ctx
function roundRect(x,y,w,h,r){
  r = Math.min(r, w/2, h/2);
  ctx.beginPath();
  ctx.moveTo(x+r,y);
  ctx.arcTo(x+w,y,x+w,y+h,r);
  ctx.arcTo(x+w,y+h,x,y+h,r);
  ctx.arcTo(x,y+h,x,y,r);
  ctx.arcTo(x,y,x+w,y,r);
  ctx.closePath();
}

// small color lerp helpers for the sky gradient transitions
function hexToRgb(h){return [parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)];}
function lerpPal(a,b,t){
  t = clamp(t,0,1);
  const mix=(x,y)=>{const A=hexToRgb(x),B=hexToRgb(y);
    return `rgb(${A.map((v,i)=>Math.round(v+(B[i]-v)*t)).join(',')})`;};
  return {top:mix(a.top,b.top), bot:mix(a.bot,b.bot)};
}

// transient on-screen message
function toast(msg){
  const el = document.getElementById('toast');
  el.textContent = msg; el.classList.add('show');
  clearTimeout(el._t); el._t = setTimeout(()=>el.classList.remove('show'), 1400);
}
