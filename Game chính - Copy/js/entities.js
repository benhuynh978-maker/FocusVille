/* ============================================================
   ENTITIES — Game state, Bag, Player, Pet, particles,
               floaties, bugs, Camera
   ============================================================ */

/* ---- Game State ---- */
var Game = {
  day:1, dayTimer:0,
  buildings:[],
  pets:[],
  inventory:{},
  windmillTimer:0,
  buildMode:false, buildSel:null, demolishMode:false,
  tutIndex:0, tutDone:[],
  butterflyTimer:0,
  chopTarget:null,
  deadStumps:[],
  growingTrees:[],
  fishing:{state:'idle'},
  // ---- Dashboard integration (defaults set here; FV/integration.js drives them) ----
  crystals:0,           // [GP-1] time crystals = THE ONLY GATE (mirror of the dashboard bank)
  playMode:'play',      // 'play' | 'observe'
  phase:'idle',         // 'idle' | 'focus' | 'break' (pomodoro state from the dashboard)
  // [GP-2] "focus work": a separate pool that feeds autopilot while observing — does NOT touch the crystal bank.
  //   Fills gradually with study time (see updateFocusWork), spent when the character auto-chops.
  focusWork:0,
  // [GP-3] lifetime accumulated focus minutes (pushed down by the dashboard) + milestones already celebrated.
  focusTotal:0,
  milestonesHit:[],     // array of milestones (minutes) already rewarded — avoid celebrating again
  _msInit:false,        // whether old milestones were "caught up" at boot (avoid spamming returning players)
  // [GP-4] chopping momentum within one break session (a chain of consecutive actions) → momentum reward.
  breakStreak:0
};

/* ---- Bag ---- */
var BAG_SIZE = 30;
var Bag = {
  slots:[],
  open:false,
  init(){ this.slots=new Array(BAG_SIZE).fill(null); },
  add(type,id,count=1,name='',icon=''){
    for(const s of this.slots){
      if(s&&s.type===type&&s.id===id){ s.count+=count; return 0; }
    }
    for(let i=0;i<this.slots.length;i++){
      if(!this.slots[i]){ this.slots[i]={type,id,count,name,icon}; return 0; }
    }
    return count;
  },
  remove(idx,n=1){
    const s=this.slots[idx]; if(!s) return;
    s.count-=n;
    if(s.count<=0) this.slots[idx]=null;
  },
  count(type,id){
    let total=0;
    for(const s of this.slots){ if(s&&s.type===type&&s.id===id) total+=s.count; }
    return total;
  },
  spend(type,id,n){
    let need=n;
    for(let i=0;i<this.slots.length&&need>0;i++){
      const s=this.slots[i]; if(!s||s.type!==type||s.id!==id) continue;
      const take=Math.min(s.count,need); s.count-=take; need-=take;
      if(s.count<=0) this.slots[i]=null;
    }
    return need===0;
  },
  // INFINITE MODE: set every item to INFINITE_COUNT (100) — EXCEPT wood (a real resource)
  fillInfinite(){
    if(typeof INFINITE_ITEMS==='undefined'||!INFINITE_ITEMS) return;
    for(const s of this.slots){ if(s&&s.type!=='wood'&&s.count<INFINITE_COUNT) s.count=INFINITE_COUNT; }
    for(const s of Player.hotbar){ if(s&&s.type!=='wood'&&s.count!==undefined&&s.count<INFINITE_COUNT) s.count=INFINITE_COUNT; }
  }
};

/* ---- Chest — a separate storage at the maze center, opened with E when standing next to it ---- */
var CHEST_SIZE = 12;
var Chest = {
  slots:[],
  open:false,
  rewardClaimed:false,                 // whether the x2 reward was taken (prevents re-claiming)
  init(){ this.slots=new Array(CHEST_SIZE).fill(null); this.open=false; },
  // add one item (a full slot object) — stack if matching, return true if stored
  add(item){
    for(const s of this.slots){ if(s&&s.type===item.type&&s.id===item.id){ s.count+=(item.count||1); return true; } }
    for(let i=0;i<this.slots.length;i++){
      if(!this.slots[i]){ this.slots[i]={type:item.type,id:item.id,count:item.count||1,name:item.name,icon:item.icon}; return true; }
    }
    return false;                      // full
  },
  has(id){ return this.slots.some(s=>s&&s.id===id); }
};

/* ---- Player ---- */
var Player = {
  x:30*TS, y:24*TS, w:14, h:16,
  dir:'down', frame:0, animTimer:0, moving:false, chopping:false,
  buildAnim:null,
  celebrateT:0, celebrateDir:'right',   // celebrate after finishing a build (counts down seconds, cancels on movement)
  hotbar:[], sel:0,
  init(){
    this.hotbar=[
      {type:'tool',id:'hoe',tool:'hoe',icon:'ic_hoe',name:STRINGS.hoe},
      {type:'tool',id:'can',tool:'can',icon:'ic_can',name:STRINGS.can},
      {type:'tool',id:'rod',tool:'rod',icon:'ic_rod',name:STRINGS.rod},
      {type:'empty'},{type:'empty'},
      {type:'empty'},{type:'empty'},{type:'empty'},{type:'empty'}
    ];
    this.sel=0; this.chopping=false;
  },
  tileX(){ return Math.floor(this.x/TS); },
  tileY(){ return Math.floor(this.y/TS); },
  facedTile(){
    let tx=this.tileX(), ty=this.tileY();
    if(this.dir==='up') ty-=1;
    else if(this.dir==='down') ty+=1;
    else if(this.dir==='left') tx-=1;
    else if(this.dir==='right') tx+=1;
    return {x:tx,y:ty};
  }
};

/* ---- Pet class ---- */
class Pet {
  constructor(species,name,tx,ty){
    this.species=species; this.name=name;
    this.x=tx*TS+TS/2; this.y=ty*TS+TS/2;
    this.hunger=100; this.happy=80;
    this.state='idle'; this.stateTimer=rnd()*2;
    this.frame=0; this.animTimer=0;
    this.tx=this.x; this.ty=this.y;
    this.eggTimer=0; this.findTimer=0; this.petCd=0; this.idleTime=0;
    this.dir=1; this.bubbleTimer=0;
  }
}

function rnd(){ return Math.random(); }

function addInv(key,n=1){ Bag.add('misc',key,n,key,'ic_coin'); }

/* ---- Particles & Floaties ---- */
var particles=[];
function spawnParticle(x,y,kind){
  if(kind==='water'){ for(let i=0;i<5;i++) particles.push({x,y,vx:(rnd()-0.5)*30,vy:-rnd()*30-10,life:0.5,max:0.5,color:PAL.WATER_PALE,size:1.5,kind:'drop'}); }
  else if(kind==='sparkle'){ for(let i=0;i<7;i++) particles.push({x,y,vx:(rnd()-0.5)*40,vy:-rnd()*40-10,life:0.7,max:0.7,color:rnd()<0.5?PAL.CLOUD_HI:PAL.WHEAT_GOLD,size:1.5,kind:'star'}); }
  else if(kind==='heart'){ for(let i=0;i<5;i++) particles.push({x,y,vx:(rnd()-0.5)*20,vy:-rnd()*30-15,life:0.9,max:0.9,color:PAL.HEART_PINK,size:2,kind:'heart'}); }
  else if(kind==='smoke'){ particles.push({x,y,vx:(rnd()-0.5)*6,vy:-12,life:2.2,max:2.2,color:PAL.CLOUD_SHDW,size:2,kind:'smoke'}); }
  else if(kind==='pop'){ for(let i=0;i<8;i++){ const a=i/8*Math.PI*2; particles.push({x,y,vx:Math.cos(a)*30,vy:Math.sin(a)*30,life:0.4,max:0.4,color:PAL.CLOUD_HI,size:1.5,kind:'star'}); } }
  else if(kind==='raindrop'){ particles.push({x,y,vx:(rnd()-0.5)*4,vy:rnd()*60+40,life:0.5,max:0.5,color:'rgba(168,203,199,0.7)',size:1,kind:'rain'}); }
  else if(kind==='woodchip'){ for(let i=0;i<6;i++) particles.push({x,y,vx:(rnd()-0.35)*50,vy:-rnd()*40-14,life:0.55,max:0.55,color:rnd()<0.5?PAL.WOOD:PAL.WOOD_DARK,size:rnd()<0.5?2:1.5,kind:'chip'}); }
}
function updateParticles(dt){
  for(let i=particles.length-1;i>=0;i--){
    const p=particles[i]; p.life-=dt;
    p.x+=p.vx*dt; p.y+=p.vy*dt;
    if(p.kind!=='smoke'&&p.kind!=='rain') p.vy+=60*dt;
    else if(p.kind==='smoke') p.vy-=4*dt;
    if(p.life<=0) particles.splice(i,1);
  }
}

var floaties=[];
function spawnFloaty(wx,wy,text,color){ floaties.push({x:wx,y:wy,text,life:1.1,max:1.1,color:color||PAL.COIN_GOLD}); }
function updateFloaties(dt){ for(let i=floaties.length-1;i>=0;i--){ const f=floaties[i]; f.life-=dt; f.y-=18*dt; if(f.life<=0) floaties.splice(i,1); } }

/* ---- Bugs ---- */
var bugs=[];
function spawnBug(kind){
  var isBird=(kind==='bird1'||kind==='bird2'||kind==='bird3');
  // birds spawn off-screen and fly at mid height
  var x,y;
  if(isBird){
    var side=Math.floor(rnd()*4);
    if(side===0){ x=Cam.x-20; y=Cam.y+rnd()*VH*0.6+20; }
    else if(side===1){ x=Cam.x+VW+20; y=Cam.y+rnd()*VH*0.6+20; }
    else if(side===2){ x=Cam.x+rnd()*VW; y=Cam.y-20; }
    else { x=Cam.x+rnd()*VW; y=Cam.y+VH+20; }
  } else {
    x=Cam.x+rnd()*VW; y=Cam.y+rnd()*VH;
  }
  var speed=kind==='dragonfly'?52:kind==='bee'?30:kind==='firefly'?14:kind==='ladybug'?8:
            kind==='ant'?11:kind==='beetle'?13:kind==='snail'?3.5:kind==='moth'?20:
            isBird?36:22;
  var life=isBird?12+rnd()*8:
           kind==='snail'?22+rnd()*16:(kind==='ant'||kind==='beetle')?15+rnd()*10:8+rnd()*10;
  var a=rnd()*Math.PI*2;
  var bug={kind:kind,x:x,y:y,a:a,t:rnd()*9999,speed:speed,wing:0,life:life,glow:rnd()*Math.PI*2};
  if(isBird){ bug._aTgt=a; bug._aTmr=0; }
  bugs.push(bug);
}
function spawnButterfly(){ spawnBug('butterfly'); }

/* ---- Camera ---- */
var Cam = { x:0, y:0,
  update(dt){
    const tx=Player.x-VW/2, ty=Player.y-VH/2;
    this.x+=(tx-this.x)*Math.min(1,dt*6);
    this.y+=(ty-this.y)*Math.min(1,dt*6);
    this.x=Math.max(0,Math.min(WORLD_W-VW,this.x));
    this.y=Math.max(0,Math.min(WORLD_H-VH,this.y));
  }
};
