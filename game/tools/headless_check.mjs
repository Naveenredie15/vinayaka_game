// Headless runtime check: stub canvas/DOM, load the game scripts the way
// the browser does, then drive every Act/scene to surface runtime errors.
import fs from 'node:fs';
import vm from 'node:vm';

const gradStub = { addColorStop(){} };
const ctx = new Proxy({}, {
  get: (_,p) => {
    if (p === 'canvas') return { width:0, height:0 };
    return (...a) => (String(p).startsWith('create') ? gradStub : (p==='measureText'?{width:40}:undefined));
  },
  set: () => true,
});
function elem(){
  return { classList:{add(){},remove(){},toggle(){}}, style:{}, _t:null,
    set textContent(v){}, set innerHTML(v){}, appendChild(){}, addEventListener(){},
    getContext(){return ctx;}, getBoundingClientRect(){return {left:0,top:0,width:800,height:450};},
    width:0, height:0 };
}
const shared = elem();
const store = {};
const sandbox = {
  document:{ getElementById(){return shared;}, createElement(){return elem();}, addEventListener(){}, hidden:false },
  window:{ addEventListener(){}, innerWidth:800, innerHeight:450, devicePixelRatio:2, requestAnimationFrame(){} },
  navigator:{ userAgent:'node' }, performance:{ now:()=>Date.now() },
  requestAnimationFrame(){}, addEventListener(){},
  localStorage:{ getItem:k=>k in store?store[k]:null, setItem:(k,v)=>store[k]=String(v) },
  Image: class { constructor(){ this.naturalWidth=1024; this.naturalHeight=1024; this.complete=true;
    Object.defineProperty(this,'src',{set(v){ if(this.onload) this.onload(); }}); } },
  Math, Date, JSON, console, parseInt, parseFloat, isNaN,
  setTimeout:(fn)=>{ if(typeof fn==='function') fn(); return 0; }, clearTimeout:()=>{},
};
sandbox.globalThis = sandbox;
vm.createContext(sandbox);

const files = ['config.js','utils.js','assets.js','atlas.js','world.js','art.js',
               'audio.js','run.js','gameover.js','game.js'];
const hook = `\n;globalThis.__t={get CUR(){return CUR},get CURNAME(){return CURNAME},get RUN(){return RUN},
  goScene, get Scenes(){return Scenes}, get sceneT(){return sceneT}, set sceneT(v){sceneT=v},
  get uiButtons(){return uiButtons}, hitBtns};`;
const code = files.map(f=>fs.readFileSync('js/'+f,'utf8')).join('\n;\n') + hook;
vm.runInContext(code, sandbox, {filename:'bundle.js'});
const T = sandbox.__t;

let frames=0;
function step(dt=0.016){ if(T.CUR){ T.CUR.update&&T.CUR.update(dt); T.CUR.render&&T.CUR.render(); } frames++; }
function drive(){
  // menu (+ mute toggle + help round-trip)
  T.goScene('menu'); for(let i=0;i<20;i++) step();
  T.goScene('help');  for(let i=0;i<5;i++) step();
  T.goScene('menu');  for(let i=0;i<5;i++) step();
  if(T.uiButtons.length) T.uiButtons[0].fn();   // PLAY -> run

  if(T.CURNAME!=='run') T.goScene('run');
  T.CUR.onTap(270, 480);                        // dismiss intro
  // drive the runner: swipe lanes, hop, duck, hold LOWER, tap moves
  for(let i=0;i<500;i++){
    if(i%17===0 && T.CUR.onSwipe) T.CUR.onSwipe(['left','right','up','down'][i%4]);
    if(i%23===0){ T.CUR.onKey('ArrowLeft',true); T.CUR.onKey('ArrowLeft',false); }
    if(i%29===0){ T.CUR.onKey('ArrowDown',true); }  if(i%29===12){ T.CUR.onKey('ArrowDown',false); }
    if(i%13===0 && T.CUR.onTap) T.CUR.onTap(270, 400);
    if(T.CUR.onPointer && i%40===0){ T.CUR.onPointer('down', 480, 900); T.CUR.onPointer('up',480,900); }
    step(0.03);
    if(T.CURNAME!=='run') break;                // wobbled out -> gameover
  }

  // force a death path if we survived, to exercise die() -> gameover
  if(T.CURNAME==='run'){ T.RUN.balance = 4;
    for(let i=0;i<400 && T.CURNAME==='run'; i++) step(0.03); }
  if(T.CURNAME!=='gameover') T.goScene('gameover');

  // score card: render, then Play Again -> run, then Home -> menu
  for(let i=0;i<10;i++) step();
  const playAgain = (T.uiButtons||[])[1];
  if(playAgain) playAgain.fn();
  if(T.CURNAME==='run'){ for(let i=0;i<10;i++) step(); }
  T.goScene('gameover'); for(let i=0;i<5;i++) step();
  const home = (T.uiButtons||[])[2];
  if(home) home.fn();
}
try{
  drive();
  console.log(`PASS — ${frames} frames, ended in scene=${T.CURNAME}, best=${T.RUN.best}, laddusWon=${T.RUN.laddusWon}`);
}catch(e){ console.error('RUNTIME ERROR:', e && e.stack || e); process.exit(1); }
