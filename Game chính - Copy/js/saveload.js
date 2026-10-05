/* ============================================================
   SAVE / LOAD — localStorage persistence
   ============================================================ */

function saveGame(){
  try{
    const data={
      day:Game.day, dayTimer:Game.dayTimer,
      px:Player.x, py:Player.y, dir:Player.dir,
      hotbar:Player.hotbar, sel:Player.sel,
      bagSlots:Bag.slots,
      chestSlots:Chest.slots, chestReward:Chest.rewardClaimed,
      unlocked:World.unlocked,   // regions unlocked with crystals
      buildings:Game.buildings.map(b=>({id:b.id,tx:b.tx,ty:b.ty,starter:b.starter,buildStage:b.buildStage,buildTimer:b.buildTimer})),
      pets:Game.pets.map(p=>({species:p.species,name:p.name,x:p.x,y:p.y,hunger:p.hunger,happy:p.happy})),
      deadStumps:Game.deadStumps,
      growingTrees:Game.growingTrees,
      soil:World.soil, crop:World.crop,
      tutDone:Game.tutDone, muted:Audio.muted,
      windmillTimer:Game.windmillTimer,
      milestonesHit:Game.milestonesHit,   // [GP-3] achievement milestones already rewarded
      ver:SAVE_VER
    };
    localStorage.setItem(SAVE_KEY,JSON.stringify(data));
  }catch(e){}
}

function loadGame(){
  let raw=null;
  try{ raw=localStorage.getItem(SAVE_KEY); }catch(e){ raw=null; }
  if(!raw) return false;
  try{
    const d=JSON.parse(raw);
    if((d.ver||0)<SAVE_VER){ try{ localStorage.removeItem(SAVE_KEY); }catch(e){} return false; }
    Game.day=d.day||1; Game.dayTimer=d.dayTimer||0;
    Player.x=d.px||16*TS; Player.y=d.py||34*TS; Player.dir=d.dir||'down';
    Player.hotbar=d.hotbar||[]; Player.sel=d.sel||0;
    Game.tutDone=d.tutDone||[];
    Audio.setMuted(!!d.muted);
    Game.windmillTimer=d.windmillTimer||0;
    Game.deadStumps=d.deadStumps||[];
    Game.growingTrees=d.growingTrees||[];
    Game.chopTarget=null; Player.chopping=false;
    // [GP-2/3/4] restore focus-integration state; _msInit=false to silently "catch up" old milestones on sync
    Game.milestonesHit=d.milestonesHit||[]; Game._msInit=false;
    Game.focusWork=0; Game.breakStreak=0;
    Bag.init();
    if(d.bagSlots){ for(let i=0;i<Math.min(BAG_SIZE,d.bagSlots.length);i++) Bag.slots[i]=d.bagSlots[i]; }
    else { Bag.add('tool','hoe',1,'Hoe','ic_hoe'); Bag.add('tool','can',1,'Watering Can','ic_can'); }
    // restore chest + reward-claimed flag (seedChestReward at boot will place the reward if not yet claimed)
    if(typeof Chest!=='undefined'){
      Chest.init();
      if(d.chestSlots){ for(let i=0;i<Math.min(CHEST_SIZE,d.chestSlots.length);i++) Chest.slots[i]=d.chestSlots[i]; }
      Chest.rewardClaimed=!!d.chestReward;
    }
    World.init();
    World.unlocked = d.unlocked || {};   // restore BEFORE generateNature (placeLockRegions reads this flag)
    if(d.soil) for(let y=0;y<Math.min(MAPH,d.soil.length);y++){ if(!d.soil[y]) continue; for(let x=0;x<Math.min(MAPW,d.soil[y].length);x++){ World.soil[y][x]=d.soil[y][x]; if(d.crop&&d.crop[y]) World.crop[y][x]=d.crop[y][x]||null; } }
    Game.buildings=[];
    for(const b of (d.buildings||[])){
      if(!BUILDS[b.id]) continue;
      const nb={id:b.id,tx:b.tx,ty:b.ty,fp:BUILDS[b.id].fp.slice(),anim:0,starter:b.starter,
                buildStage:b.buildStage!==undefined?b.buildStage:(BUILDS[b.id].stages||1),
                buildTimer:b.buildTimer||0};
      Game.buildings.push(nb);
    }
    rebuildOccupancy(); generateNature();
    for(const g of Game.growingTrees) if(World.inBounds(g.tx,g.ty)) World.natBlock[g.ty][g.tx]=true;
    Player.x=Math.max(Player.w/2,Math.min(WORLD_W-Player.w/2,Player.x));
    Player.y=Math.max(Player.h/2,Math.min(WORLD_H-Player.h/2,Player.y));
    Game.pets=[];
    for(const p of (d.pets||[])){ const np=new Pet(p.species,p.name,0,0); np.x=p.x; np.y=p.y; np.hunger=p.hunger; np.happy=p.happy; Game.pets.push(np); }
    return true;
  }catch(e){ console.warn('load failed',e); return false; }
}

function newGame(){
  try{ localStorage.removeItem(SAVE_KEY); }catch(e){}
  Game.day=1; Game.dayTimer=0; Game.inventory={}; Game.pets=[];
  Game.tutDone=[]; Game.windmillTimer=0; Game.buildMode=false; Game.buildSel=null; Game.demolishMode=false;
  Game.chopTarget=null; Game.deadStumps=[]; Game.growingTrees=[];
  // [GP-2/3/4] reset focus-integration state for a new game
  Game.milestonesHit=[]; Game._msInit=false; Game.focusWork=0; Game.breakStreak=0;
  Player.x=16*TS; Player.y=34*TS; Player.dir='down'; Player.chopping=false;
  Player.init();
  Bag.init();
  // Starter bag: tools only. Everything else must be earned or bought.
  Bag.add('tool','hoe',1,'Hoe','ic_hoe');
  Bag.add('tool','can',1,'Watering Can','ic_can');
  Bag.add('tool','axe',1,'Axe','ic_axe');
  // reset chest + x2 buff for a new game
  if(typeof Chest!=='undefined'){ Chest.init(); Chest.rewardClaimed=false; }
  if(typeof FV!=='undefined' && FV.clearX2) FV.clearX2();
  generateWorld();
  if(typeof seedChestReward==='function') seedChestReward();
  Cam.x=Player.x-VW/2; Cam.y=Player.y-VH/2;
  UI.refreshHotbar(); UI.refreshDay(); UI.refreshWood();
  UI.hideTut(); Game.tutShown=-1; UI.tutShown=-1;
  UI.advanceTutorial();
}

/* autosave */
setInterval(()=>{ if(!UI.modalOpen) saveGame(); },20000);
document.addEventListener('visibilitychange',()=>{ if(document.hidden){ saveGame(); clearMovement(); } });
window.addEventListener('beforeunload',saveGame);
