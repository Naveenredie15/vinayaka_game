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
               'act1.js','act2.js','act3.js','act4.js','game.js'];
const hook = `\n;globalThis.__t={get CUR(){return CUR},get CURNAME(){return CURNAME},get RUN(){return RUN},
  goScene, get Scenes(){return Scenes}, get sceneT(){return sceneT}, set sceneT(v){sceneT=v},
  get uiButtons(){return uiButtons}, hitBtns};`;
const code = files.map(f=>fs.readFileSync('js/'+f,'utf8')).join('\n;\n') + hook;
vm.runInContext(code, sandbox, {filename:'bundle.js'});
const T = sandbox.__t;

let frames=0;
function step(dt=0.016){ if(T.CUR){ T.CUR.update&&T.CUR.update(dt); T.CUR.render&&T.CUR.render(); } frames++; }
function drive(){
  T.goScene('menu'); for(let i=0;i<30;i++) step();

  // Act 1 procession
  T.goScene('act1');
  for(let i=0;i<600;i++){
    if(i===40) T.CUR.onKey('ArrowUp',true);
    if(i===80) T.CUR.onKey('ArrowDown',true);
    if(i%50===0){ T.CUR.onKey('Space',true); } if(i%50===25){ T.CUR.onKey('Space',false); }
    if(i%70===0 && T.CUR.onSwipe) T.CUR.onSwipe(i%140===0?'up':'down');
    if(T.CUR.onPointer && i%90===0){ T.CUR.onPointer('down', 900, 400); T.CUR.onPointer('up',900,400); }
    if(T.CUR.onTap && i%110===0) T.CUR.onTap(200,240);
    step(0.03);
    if(T.CURNAME!=='act1') break;   // arrived -> act2
  }
  if(T.CURNAME!=='act2') T.goScene('act2');

  // Act 2 decorate + puja
  T.CUR.onTap(0,0);                          // intro -> decorate
  for(let k=0;k<14;k++){ T.CUR.onTap(400,300); step(); }  // place all
  // ready -> begin puja (first button)
  if(T.uiButtons && T.uiButtons.length) T.uiButtons[0].fn();
  for(let i=0;i<400;i++) step(0.03);         // puja timeline -> end
  if(T.uiButtons && T.uiButtons.length) T.uiButtons[0].fn(); // Continue -> act3

  if(T.CURNAME!=='act3') T.goScene('act3');
  // Act 3 auction: start, bid a few times, resolve, celebrate
  T.CUR.onTap(0,0);                          // intro -> auction
  for(let i=0;i<12;i++){ // bid/stop loop with npc thinking
    if(T.uiButtons.length) T.uiButtons[0].fn(); // BID
    for(let j=0;j<40;j++) step(0.03);        // let NPC respond
    if(T.CUR && T.CUR.phase==='result') break;
  }
  // reach result; click through to celebrate
  for(const b of (T.uiButtons||[])) { b.fn(); break; }
  for(let i=0;i<60;i++){ T.CUR.onTap(400,300); step(); } // pump energy -> morya
  for(let i=0;i<60;i++) step();
  if(T.uiButtons.length) T.uiButtons[T.uiButtons.length-1].fn(); // Continue -> act4

  if(T.CURNAME!=='act4') T.goScene('act4');
  for(let i=0;i<400;i++){ if(i%50===0)T.CUR.onKey('Space',true); step(0.05);
    if(T.CURNAME!=='act4') break; }
  if(T.CURNAME!=='visarjan') T.goScene('visarjan');
  for(let i=0;i<300;i++) step(0.05);         // full visarjan cinematic
  // play again button
  if(T.uiButtons.length) T.uiButtons[0].fn();
}
try{
  drive();
  console.log(`PASS — ${frames} frames, ended in scene=${T.CURNAME}, best=${T.RUN.best}, laddusWon=${T.RUN.laddusWon}`);
}catch(e){ console.error('RUNTIME ERROR:', e && e.stack || e); process.exit(1); }
