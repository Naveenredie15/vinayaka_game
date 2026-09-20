"use strict";
/* ================================================================
   audio.js — tiny Web Audio SFX, zero asset files.
   Synthesizes festival-flavoured one-shots (collect ting, hit thud,
   milestone "morya" chime). Muted state persists in localStorage.
   Safe under headless: if there is no AudioContext, every call no-ops.
   Call SFX.resume() from the first user gesture to satisfy autoplay.
   ================================================================ */
const SFX = (function(){
  const AC = (typeof AudioContext!=='undefined') ? AudioContext
           : (typeof webkitAudioContext!=='undefined') ? webkitAudioContext : null;
  let ac = null;
  let muted = (typeof localStorage!=='undefined' && localStorage.getItem('vr_mute')==='1');

  function ensure(){ if(!AC) return null; if(!ac) ac = new AC(); return ac; }
  function resume(){ const c=ensure(); if(c && c.state==='suspended') c.resume(); }

  // one oscillator blip with an exponential volume decay
  function tone(freq, dur, type='sine', gain=0.2, slideTo=null){
    if(muted) return; const c=ensure(); if(!c) return;
    const t=c.currentTime;
    const o=c.createOscillator(), g=c.createGain();
    o.type=type; o.frequency.setValueAtTime(freq,t);
    if(slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t+dur);
    g.gain.setValueAtTime(gain,t);
    g.gain.exponentialRampToValueAtTime(0.0001, t+dur);
    o.connect(g); g.connect(c.destination);
    o.start(t); o.stop(t+dur+0.02);
  }
  // short filtered-noise "thud" for a dhol-like drum hit
  function thud(){
    if(muted) return; const c=ensure(); if(!c) return;
    const t=c.currentTime, n=0.18, buf=c.createBuffer(1, c.sampleRate*n, c.sampleRate);
    const d=buf.getChannelData(0);
    for(let i=0;i<d.length;i++) d[i]=(Math.random()*2-1)*Math.pow(1-i/d.length,2);
    const src=c.createBufferSource(); src.buffer=buf;
    const g=c.createGain(); g.gain.setValueAtTime(0.5,t); g.gain.exponentialRampToValueAtTime(0.001,t+n);
    const f=c.createBiquadFilter(); f.type='lowpass'; f.frequency.value=320;
    src.connect(f); f.connect(g); g.connect(c.destination); src.start(t);
    tone(90, 0.16, 'sine', 0.3, 60);
  }

  return {
    get muted(){ return muted; },
    toggleMute(){ muted=!muted;
      if(typeof localStorage!=='undefined') localStorage.setItem('vr_mute', muted?'1':'0');
      return muted; },
    resume,
    collect(combo=1){ const base=880 + Math.min(6,combo)*70; tone(base,0.12,'triangle',0.18,base*1.5); },
    hit(){ tone(200,0.18,'sawtooth',0.22,90); },
    thud,
    morya(){ [523,659,784,1047].forEach((f,i)=> setTimeout(()=>tone(f,0.3,'triangle',0.16), i*90)); },
  };
})();
