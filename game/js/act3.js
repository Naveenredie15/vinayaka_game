"use strict";
/* ================================================================
   act3.js — "Laddu Auction + Celebration"
   Auction: tap BID to raise, STOP to hold. NPCs react and sometimes
   jump the price. Win the laddu, then pump the BAPPA ENERGY meter.
   Humour comes from the bidding/NPCs — never from Ganesha.
   ================================================================ */
const TIERS = [20000,30000,40000,50000,75000,100000,150000,200000,300000,500000];
const fmt = n => '₹'+n.toLocaleString('en-IN');
const REACT_EXCITED=[2,9], REACT_SHOCK=[3], REACT_CONF=[0,7], REACT_MAD=[6];

Scenes.act3 = (function(){
  const S = { phase:'intro', idx:0, last:'none', turn:'player', think:0,
              npc:0, react:0, msg:'', energy:0, moryaT:0 };

  S.enter = ()=>{ S.phase='intro'; S.idx=0; S.last='none'; S.turn='player';
    S.think=0; S.npc=0; S.react=0; S.msg='A giant festival laddu is up for auction!';
    S.energy=0; S.moryaT=0; RUN.ladduWon=false; };

  function playerBid(){
    if(S.phase!=='auction'||S.turn!=='player') return;
    if(S.idx<TIERS.length-1) S.idx++;
    S.last='player'; S.turn='npc'; S.think=0.9;
    S.msg='You bid '+fmt(TIERS[S.idx]); burst(VW*0.5,VH*0.5,'#ffd45e',10);
  }
  function playerStop(){
    if(S.phase!=='auction'||S.turn!=='player') return;
    if(S.last==='player') endAuction(true);
    else endAuction(false);
  }
  function endAuction(win){
    S.phase='result'; RUN.ladduWon=win;
    if(win){ RUN.score+=200; RUN.laddusWon++; localStorage.setItem('vr_laddus',RUN.laddusWon);
      confetti(VW/2,-10,40); S.react=pick(REACT_EXCITED); }
    else { S.react=pick(REACT_MAD); }
  }

  S.onTap = (x,y)=>{ if(S.phase==='intro'){ S.phase='auction'; S.msg='Your move: BID or STOP'; }
    else if(S.phase==='celebrate'){ S.energy=clamp(S.energy+7,0,100); burst(x,y,'#ffc43d',6); confetti(x,y,4); } };

  S.update = (dt)=>{
    if(S.phase==='auction' && S.turn==='npc'){
      S.think-=dt;
      if(S.think<=0){
        // chance an NPC outbids — drops as price climbs
        const prob = clamp(0.85 - S.idx*0.11, 0.08, 0.85);
        if(Math.random()<prob && S.idx<TIERS.length-1){
          S.idx++; S.last='npc'; S.turn='player'; S.npc=randi(0,4);
          S.react = Math.random()<0.3 ? pick(REACT_SHOCK) : pick(REACT_CONF);
          S.msg = ['A rival devotee bids '+fmt(TIERS[S.idx])+'!',
                   'Someone jumps in: '+fmt(TIERS[S.idx])+'!',
                   'Bidding war! '+fmt(TIERS[S.idx])][randi(0,2)];
        } else {
          // NPCs back off -> player (last bidder) wins
          endAuction(S.last==='player');
        }
      }
    }
    if(S.phase==='celebrate'){
      // energy always rises during the celebration (taps in onTap speed it up),
      // so it reliably reaches max and the level finishes
      S.energy=clamp(S.energy + 8*dt, 0, 100);
      if(S.energy>30 && Math.random()<S.energy/200) confetti(rand(0,VW),-10,3);
      if(S.energy>55) petals(0,0,1);
      if(S.energy>=100){ S.phase='morya'; S.moryaT=0; confetti(VW/2,-10,60); }
    }
    if(S.phase==='morya'){ S.moryaT+=dt; if(Math.random()<0.6)confetti(rand(0,VW),-10,5); }
  };

  S.render = ()=>{
    ctx.setTransform(dpr*scale,0,0,dpr*scale,0,0);
    const celebrating = S.phase==='celebrate'||S.phase==='morya';
    if(!drawCoverBG('bg3', celebrating?1:1, celebrating?1:0)){   // auction stage / dhol crowd
      drawSky('#3a2168','#c77a4a'); drawGround(0,'#4a2f4a');
    }
    if(celebrating){ renderCelebration(); } else { renderAuction(); }

    drawFX(); vignette();
  };

  function renderAuction(){
    // laddu stage is in the backdrop; add the auctioneer + bidders + counter on top
    regDraw('podium_auct', VW*0.16, CFG.groundY+10, {h:250});
    // NPC bidders row at right, active one bobbing
    for(let i=0;i<5;i++){ const active=(S.turn==='player'&&S.last==='npc'&&S.npc===i);
      regDraw('bidder'+i, VW*0.62+i*70, CFG.groundY+10 - (active?10:0), {h:150}); }
    // reaction pop
    if(S.last==='npc'||S.phase==='result') regDraw('react'+S.react, VW*0.80, VH*0.30, {h:120});

    // price counter
    ctx.save(); ctx.textAlign='center';
    ctx.fillStyle='rgba(20,12,44,.7)'; roundRect(VW/2-150,40,300,64,14); ctx.fill();
    ctx.fillStyle='#ffd45e'; ctx.font='800 40px "Trebuchet MS"';
    ctx.fillText(fmt(TIERS[S.idx]), VW/2, 84);
    ctx.fillStyle='#c8a4bd'; ctx.font='700 12px "Trebuchet MS"'; ctx.fillText('CURRENT BID', VW/2, 56);
    ctx.restore();

    if(S.phase==='intro'){ banner('Act 3 · Laddu Auction', VH*0.7); caption(S.msg,'Tap to start bidding'); return; }
    caption(S.msg, S.turn==='npc'?'Rivals are thinking…':'BID to raise · STOP to hold');

    if(S.phase==='auction' && S.turn==='player'){
      clearBtns();
      btn(VW/2-210,VH-96,190,64,'BID ▲', playerBid, {color:['#b6ff8a','#5fae3a']});
      btn(VW/2+20, VH-96,190,64,'STOP ✋', playerStop, {color:['#ff9a9a','#c23a3a'], text:'#fff'});
      drawBtns();
    } else if(S.phase==='result'){
      banner(RUN.ladduWon?'YOU WON THE LADDU!':'SOMEONE OUTBID YOU!', VH*0.66,
        RUN.ladduWon?fmt(TIERS[S.idx]):'Better luck next bid!');
      clearBtns();
      if(RUN.ladduWon) btn(VW/2-110,VH-88,220,60,'Celebrate! ▸',()=>{S.phase='celebrate';S.energy=0;clearBtns();});
      else { btn(VW/2-230,VH-88,210,60,'Try Again',()=>S.enter());
             btn(VW/2+20, VH-88,210,60,'Celebrate ▸',()=>{S.phase='celebrate';S.energy=0;clearBtns();},{color:['#ffd45e','#ff9a26']}); }
      drawBtns();
    }
  }

  function renderCelebration(){
    // speakers + flags + dhol + dancers scaling with energy
    regDraw('speaker', VW*0.10, CFG.groundY+8, {h:150});
    regDraw('gflag',   VW*0.90, CFG.groundY+8, {h:170});
    const dancers = 2 + Math.floor(S.energy/12);
    for(let i=0;i<dancers;i++){ const x=VW*0.22 + i*((VW*0.56)/Math.max(1,dancers-1));
      const bob=Math.sin(sceneT*10 + i)*(6+S.energy*0.08);
      regDraw('celeb3'+(i%8), x, CFG.groundY+8+bob, {h:130, flip:i%2===0}); }
    regDraw('dhol3', VW*0.5, CFG.groundY+8, {h:150});

    drawMeter(VW/2-160, 40, 320, 22, S.energy/100,
      S.energy>66?'#ff5ea0':(S.energy>33?'#ffc43d':'#7ac74f'), 'BAPPA ENERGY');

    if(S.phase==='celebrate'){
      banner('Celebrate!', VH*0.24);
      caption('TAP fast to raise the Bappa Energy!');
    } else { // morya
      const s=1+Math.sin(sceneT*8)*0.04;
      ctx.save(); ctx.translate(VW/2,VH*0.34); ctx.scale(s,s);
      banner('GANAPATI BAPPA MORYA!', 0); ctx.restore();
      clearBtns(); btn(VW/2-110,VH-88,220,60,'Continue ▸',()=>goScene('act4')); drawBtns();
    }
  }

  return S;
})();
