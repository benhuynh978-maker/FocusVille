/* ============================================================
   MAIN — Input, resize, touch controls, game loop, boot
   ============================================================ */

var Input = {
  keys:{}, mouseX:0, mouseY:0, mouseTile:{x:0,y:0}, clicked:false, mouseDown:false,
  joy:{active:false,dx:0,dy:0}, touchAct:false
};

/* Get a "logical key id" from the PHYSICAL KEY CODE (e.code) instead of e.key.
   Reason: a Vietnamese IME (Unikey/Telex) rewrites e.key of the W key into a
   Vietnamese vowel, A may change too… which breaks WASD controls. e.code (KeyW, Digit1, ArrowUp)
   is NOT affected by IME or keyboard layout → rock-solid stable.
   Falls back to e.key for unusual keys. */
function keyId(e){
  var c=e.code;
  if(c){
    if(c.indexOf('Key')===0)    return c.slice(3).toLowerCase();   // KeyW → 'w'
    if(c.indexOf('Digit')===0)  return c.slice(5);                 // Digit1 → '1'
    if(c.indexOf('Numpad')===0 && c.length===7) return c.slice(6); // Numpad1 → '1'
    switch(c){
      case 'ArrowUp':return 'arrowup'; case 'ArrowDown':return 'arrowdown';
      case 'ArrowLeft':return 'arrowleft'; case 'ArrowRight':return 'arrowright';
      case 'Space':return ' '; case 'Escape':return 'escape';
    }
  }
  return (e.key||'').toLowerCase();   // fallback
}

window.addEventListener('keydown',e=>{
  var k=keyId(e);
  if(k==='arrowup'||k==='arrowdown'||k==='arrowleft'||k==='arrowright'||k===' ') e.preventDefault();
  Input.keys[k]=true;
  handleKeyDown(e);
});
window.addEventListener('keyup',e=>{
  var k=keyId(e);
  Input.keys[k]=false;
  if((k==='e'||k===' ')&&Player.chopping){
    Player.chopping=false; Game.chopTarget=null;
  }
});

function clearMovement(){
  Input.keys={};
  Input.joy.active=false; Input.joy.dx=0; Input.joy.dy=0;
  const nub=document.getElementById('joyNub'); if(nub){ nub.style.left='31px'; nub.style.top='31px'; }
}
window.addEventListener('blur',clearMovement);

/* ---- resize / scaling ---- */
function resize(){
  const ww=window.innerWidth, wh=window.innerHeight;
  let s=Math.min(ww/VW,wh/VH);
  if(s>=2) s=Math.floor(s);
  s=Math.max(s,Math.min(ww/VW,wh/VH));
  canvas.width=VW; canvas.height=VH;
  canvas.style.width=(VW*s)+'px';
  canvas.style.height=(VH*s)+'px';
  ctx.imageSmoothingEnabled=false;
}
window.addEventListener('resize',resize);

/* ---- touch controls ---- */
function setupTouch(){
  const touchUI=document.getElementById('touchUI');
  const joy=document.getElementById('joy'), nub=document.getElementById('joyNub');
  const actBtn=document.getElementById('actBtn');
  let joyId=null, cx0=0, cy0=0;
  function resetJoy(){ joyId=null; Input.joy.active=false; Input.joy.dx=0; Input.joy.dy=0; nub.style.left='31px'; nub.style.top='31px'; }
  window.addEventListener('touchstart',()=>{ touchUI.style.display='block'; },{passive:true,once:true});
  joy.addEventListener('touchstart',e=>{ e.preventDefault(); const t=e.changedTouches[0]; joyId=t.identifier; const r=joy.getBoundingClientRect(); cx0=r.left+r.width/2; cy0=r.top+r.height/2; Input.joy.active=true; },{passive:false});
  window.addEventListener('touchmove',e=>{
    if(joyId===null) return;
    for(const t of e.changedTouches){ if(t.identifier===joyId){
      let dx=t.clientX-cx0, dy=t.clientY-cy0; const d=Math.hypot(dx,dy)||1; const md=40;
      const cl=Math.min(d,md); dx=dx/d*cl; dy=dy/d*cl;
      nub.style.left=(31+dx)+'px'; nub.style.top=(31+dy)+'px';
      Input.joy.dx=dx/md; Input.joy.dy=dy/md;
    }}
  },{passive:false});
  function endTouch(e){
    if(joyId===null) return;
    let ended=false;
    for(const t of e.changedTouches){ if(t.identifier===joyId) ended=true; }
    if(ended||(e.touches&&e.touches.length===0)) resetJoy();
  }
  window.addEventListener('touchend',endTouch);
  window.addEventListener('touchcancel',endTouch);
  actBtn.addEventListener('touchstart',e=>{ e.preventDefault(); if(!UI.paused&&!UI.modalOpen&&!(typeof isObserve==='function'&&isObserve())) doAction(); },{passive:false});
}

/* ---- game loop ---- */
var lastT=performance.now();
function loop(now){
  let dt=(now-lastT)/1000; lastT=now;
  if(dt>0.05) dt=0.05;
  update(dt);
  render();
  requestAnimationFrame(loop);
}

/* ---- boot ---- */
function boot(){
  bakeAll();
  Audio.init();
  resize();
  Player.init();
  Bag.init();
  Chest.init();
  const loaded=loadGame();
  if(!loaded){
    generateWorld();
    // Starter bag: tools only. Everything else (seeds, wood, crops, pet food)
    // must be earned or bought through the real economy.
    Bag.add('tool','hoe',1,'Hoe','ic_hoe');
    Bag.add('tool','can',1,'Watering Can','ic_can');
    Bag.add('tool','axe',1,'Axe','ic_axe');
  }
  if(typeof seedChestReward==='function') seedChestReward();   // place the x2 reward in the chest if not yet claimed
  Cam.x=Math.max(0,Math.min(WORLD_W-VW,Player.x-VW/2));
  Cam.y=Math.max(0,Math.min(WORLD_H-VH,Player.y-VH/2));
  UI.init();
  setupTouch();
  UI.advanceTutorial();
  const resume=()=>{ if(Audio.ctx&&Audio.ctx.state==='suspended') Audio.ctx.resume(); Audio.startAmbient(); Audio.startBgMusic(); window.removeEventListener('pointerdown',resume); window.removeEventListener('keydown',resume); };
  window.addEventListener('pointerdown',resume); window.addEventListener('keydown',resume);
  if(typeof FV!=='undefined' && FV.afterBoot) FV.afterBoot();   // dashboard integration
  requestAnimationFrame(loop);
}
window.addEventListener('load',boot);
