/* ============================================================
   ACTIONS — doAction, chopping (4 sides), crops, pets,
             build mode, useItemOnTile, harvestAt
   ============================================================ */

/* ---- KEY HANDLING ---- */
function handleKeyDown(e){
  // use the physical key code (e.code) so a Vietnamese IME cannot break it — see keyId() in main.js
  const k=(typeof keyId==='function')?keyId(e):e.key.toLowerCase();
  // Observe mode: no character control (view only)
  if(typeof isObserve==='function' && isObserve()){
    if(k==='m'){ if(typeof Minimap!=='undefined') Minimap.toggle(); }
    return;
  }
  if(UI.modalOpen){ if(k==='escape') UI.closeModal(); return; }
  if(typeof Chest!=='undefined' && Chest.open){
    if(k==='escape'||k==='i'){ UI.closeChest(); return; }   // Esc/I closes the chest
  }
  if(k==='escape'){ if(Game.buildMode) toggleBuildMode(); else UI.togglePause(); return; }
  if(k==='m'){ if(typeof Minimap!=='undefined') Minimap.toggle(); return; }
  if(UI.paused) return;
  if(k>='1'&&k<='9'){ Player.sel=parseInt(k)-1; UI.refreshHotbar(); markTutorialFromSelection(); return; }
  if(k==='q'){ toggleBuildMode(); return; }
  if(k==='i'){ UI.toggleBag(); return; }
  if(k==='b'){ UI.openShop(); return; }
  if(k==='p'){ UI.openPetMenu(); return; }
  if(k==='e'||k===' '){ doAction(); return; }
}

/* ---- CHEST: check whether the player is in interaction range (the 8 surrounding tiles + the tile itself) ---- */
function nearChest(){
  if(typeof Chest==='undefined' || !World.chest) return false;
  var dx=Math.abs(Player.tileX()-World.chest.tx), dy=Math.abs(Player.tileY()-World.chest.ty);
  return dx<=1 && dy<=1;   // Chebyshev ≤ 1 → standing on any adjacent side (diagonals included)
}

/* ---- MAIN ACTION ---- */
function doAction(){
  if(typeof isObserve==='function' && isObserve()) return;   // observe mode: no interaction
  if(Game.buildMode){ tryPlaceAtGhost(); return; }
  const ft=Player.facedTile();
  // ---- CHEST: standing next to it (any side) → open/close the UI, no need to face it exactly ----
  if(nearChest()){ UI.toggleChest(); return; }
  // ---- REGION UNLOCK POINT: standing next to the unlock sign → pay crystals to unlock ----
  if(typeof nearLockGate==='function'){ var _lg=nearLockGate(); if(_lg){ tryUnlockRegion(_lg.id); return; } }
  const pet=petAtTile(ft.x,ft.y)||nearestPetTo(ft.x,ft.y,1);
  const slot=Player.hotbar[Player.sel];
  if(pet){
    if(slot&&slot.type==='petfood'&&slot.count>0){ feedPet(pet); return; }
    if(!slot||slot.type==='empty'){ strokePet(pet); return; }
  }
  if(slot&&slot.id==='rod'){ handleFishing(); return; }
  if(tryStartChop(ft.x,ft.y)) return;
  useItemOnTile(ft.x,ft.y);
}

/* ---- FISHING ---- */
function _isWater(tx,ty){ return World.inBounds(tx,ty)&&(World.terrain[ty][tx]===1||World.terrain[ty][tx]===4); }
function handleFishing(){
  var fz=Game.fishing||(Game.fishing={state:'idle'});
  if(fz.state==='bite'){ catchFish(); return; }                 // reel in right when the fish bites
  if(fz.state==='waiting'||fz.state==='cast'){ Game.fishing={state:'idle'}; return; } // reel in early → cancel
  // idle → find a water tile ahead (1..3 tiles in the facing direction)
  var dv={up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]}[Player.dir]||[0,1];
  var tx=Player.tileX(), ty=Player.tileY();
  for(var d=1;d<=3;d++){
    var wx=tx+dv[0]*d, wy=ty+dv[1]*d;
    if(_isWater(wx,wy)){
      Game.fishing={state:'waiting', bx:wx*TS+TS/2, by:wy*TS+TS/2, timer:1.8+rnd()*3.2, biteT:0, rip:0};
      Audio.cast();
      return;
    }
  }
  spawnFloaty(Player.x,Player.y-22,'Face the water! 🎣',PAL.WATER_DEEP);
}
function catchFish(){
  var r=rnd(), acc=0, pick='minnow';
  for(var k in FISH){ acc+=FISH[k].rarity; if(r<=acc){ pick=k; break; } }
  var leftover=Bag.add('fish',pick,1,FISH[pick].name,'ic_fish');
  if(leftover>0) spawnFloaty(Player.x,Player.y-22,'Bag full!',PAL.ROOF_RED);
  else { Audio.reelCatch(); spawnFloaty(Player.x,Player.y-24,'+1 '+FISH[pick].name+' 🐟',PAL.WATER_HI); spawnParticle(Game.fishing.bx,Game.fishing.by,'water'); }
  if(Bag.open) UI.renderBag();
  Game.fishing={state:'idle'};
}
function updateFishing(dt){
  var fz=Game.fishing; if(!fz||fz.state==='idle') return;
  var slot=Player.hotbar[Player.sel];
  if(Player.moving||!slot||slot.id!=='rod'){ Game.fishing={state:'idle'}; return; }
  fz.rip=(fz.rip||0)+dt;
  if(fz.state==='waiting'){
    fz.timer-=dt;
    if(fz.timer<=0){ fz.state='bite'; fz.biteT=1.3; Audio.splash(); }
  } else if(fz.state==='bite'){
    fz.biteT-=dt;
    if(fz.biteT<=0){ Game.fishing={state:'idle'}; spawnFloaty(Player.x,Player.y-20,'The fish got away...',PAL.ROCK_DK); }
  }
}

/* ---- CHOPPING (4 SIDES) ---- */
var CHOPPABLE=new Set(['tree','pine','fruit','willow','bush','oak','tspine']);

function chopTime(kind){
  if(kind==='bush') return 1.5;
  if(kind==='pine'||kind==='fruit'||kind==='tspine') return 3.5;
  return 4.5; // tree, willow, oak
}
function chopWood(kind){
  if(kind==='bush') return 1;
  if(kind==='pine'||kind==='tspine') return 2;
  return 3; // tree, willow, fruit, oak
}

// Get all choppable tiles in the 4 directions + the faced tile
function _chopCandidates(){
  const tx=Player.tileX(), ty=Player.tileY();
  const dir=Player.dir;
  // the tile opposite the facing direction
  let fx=tx, fy=ty;
  if(dir==='up') fy--;
  else if(dir==='down') fy++;
  else if(dir==='left') fx--;
  else if(dir==='right') fx++;
  // check that tile first; if no tree there, try the 4 around the player
  const candidates=[{x:fx,y:fy}];
  // also add the 4 surrounding tiles so the player need not face exactly the right way
  candidates.push({x:tx,y:ty-1},{x:tx,y:ty+1},{x:tx-1,y:ty},{x:tx+1,y:ty});
  return candidates;
}

function tryStartChop(tx,ty){
  // Find a tree at the faced tile
  const idx=World.scenery.findIndex(s=>s.tx===tx&&s.ty===ty&&CHOPPABLE.has(s.kind));
  if(idx<0){
    // No tree at the faced tile → try the 4 tiles around the player
    const ptx=Player.tileX(), pty=Player.tileY();
    const around=[{x:ptx,y:pty-1},{x:ptx,y:pty+1},{x:ptx-1,y:pty},{x:ptx+1,y:pty}];
    for(const c of around){
      if(c.x===tx&&c.y===ty) continue; // already checked
      const i2=World.scenery.findIndex(s=>s.tx===c.x&&s.ty===c.y&&CHOPPABLE.has(s.kind));
      if(i2>=0) return _beginChop(i2,c.x,c.y);
    }
    return false;
  }
  return _beginChop(idx,tx,ty);
}

function _beginChop(idx,tx,ty){
  const slot=Player.hotbar[Player.sel];
  const hasAxe=slot&&slot.id==='axe';
  if(!hasAxe){
    spawnFloaty(tx*TS+8,ty*TS,'Need an axe! 🪓',PAL.ROOF_RED);
    return true;
  }
  const sc=World.scenery[idx];
  const observe=(typeof isObserve==='function' && isObserve());
  if(observe){
    // [GP-2] Autopilot while studying: gated by "focus work", does NOT touch the crystal bank.
    if((Game.focusWork||0) < 1) return false;   // not enough work → let the character wait/wander
  } else {
    // [GP-1] Player: the ONLY gate is the crystal bank (earned by studying).
    const cost=chopCrystalCost(sc.kind);
    if(typeof FV!=='undefined' && !FV.canAfford(cost)){
      spawnFloaty(tx*TS+8,ty*TS,'Need '+cost+' ⏳ — study more!',PAL.WATER_DEEP);
      FV.flashStudyBtn();
      return true;
    }
  }
  if(Game.chopTarget&&Game.chopTarget.scIdx===idx) return true;
  // store 'observe' in the target so updateChop knows which resource to spend on completion
  Game.chopTarget={scIdx:idx,timer:0,maxTime:chopTime(sc.kind),tx,ty,observe};
  Player.chopping=true;
  return true;
}

function updateChop(dt){
  if(!Game.chopTarget) return;
  const ct=Game.chopTarget;
  if(Player.moving){ Player.chopping=false; Game.chopTarget=null; return; }
  // allow chopping even when the player is not facing the right way (4 sides)
  // it just needs the tile to still exist in the scenery
  if(ct.scIdx>=World.scenery.length||!CHOPPABLE.has(World.scenery[ct.scIdx]?.kind)){
    Player.chopping=false; Game.chopTarget=null; return;
  }
  ct.timer+=dt;
  ct._chopSndT=(ct._chopSndT||0)+dt;
  if(ct._chopSndT>0.55){ ct._chopSndT=0; Audio.chop(); }
  // REAL wood chips: emitted exactly when the axe blade HITS the trunk (collision frame #4 = index 3).
  // The frame formula must MATCH render (ct.timer/0.13 % 6) so the particles sync with the visuals.
  var _cf=Math.floor(ct.timer/0.13)%6;
  if(_cf===3 && ct._af!==3){
    var _sc=World.scenery[ct.scIdx];
    if(_sc) spawnParticle(_sc.tx*TS+8, _sc.ty*TS+6, 'woodchip');
  }
  ct._af=_cf;
  if(ct.timer>=ct.maxTime){
    const sc=World.scenery[ct.scIdx];
    if(sc){
      const cost=chopCrystalCost(sc.kind);
      if(ct.observe){
        // [GP-2] Autopilot: spend "focus work" (does not touch the player's crystal bank)
        Game.focusWork=Math.max(0,(Game.focusWork||0)-1);
      } else if(typeof FV!=='undefined'){
        // [GP-1] Player: deduct from the crystal bank — no more "turn counting"
        FV.spend(cost);
      }
      let wood=chopWood(sc.kind);
      // [GP-4] Break momentum: chopping consecutively during a break → every 3 trees grants +2 wood
      let bonusStr='';
      if(!ct.observe && Game.phase==='break'){
        Game.breakStreak=(Game.breakStreak||0)+1;
        if(Game.breakStreak%3===0){ wood+=2; bonusStr=' · 🔥 Streak x'+Game.breakStreak+' +2'; }
      }
      const leftover=Bag.add('wood','wood',wood,'Wood','ic_wood');
      if(leftover>0) spawnFloaty(sc.tx*TS+8,sc.ty*TS,'Bag full!',PAL.ROOF_RED);
      else {
        const costStr=ct.observe?'':(' · -'+cost+'⏳');
        spawnFloaty(sc.tx*TS+8,sc.ty*TS,'+'+wood+' Wood'+costStr+bonusStr,PAL.WOOD_DARK);
      }
      UI.refreshWood();
      if(Bag.open) UI.renderBag();
      spawnParticle(sc.tx*TS+8,sc.ty*TS+4,'pop');
      if(sc.kind!=='bush') Audio.treefall(); else Audio.chop();
      World.scenery.splice(ct.scIdx,1);
      World.natBlock[sc.ty][sc.tx]=false;
      delete World.sceneryMap[sc.tx+','+sc.ty];
      Game.deadStumps.push({tx:sc.tx,ty:sc.ty,timer:30});
    }
    Player.chopping=false; Game.chopTarget=null;
  }
}

function updateDeadStumps(dt){
  for(let i=Game.deadStumps.length-1;i>=0;i--){
    Game.deadStumps[i].timer-=dt;
    if(Game.deadStumps[i].timer<=0) Game.deadStumps.splice(i,1);
  }
}

function updateGrowingTrees(dt){
  for(let i=Game.growingTrees.length-1;i>=0;i--){
    const g=Game.growingTrees[i];
    g.timer+=dt;
    if(g.timer>=g.maxTime){
      if(World.inBounds(g.tx,g.ty)){
        World.scenery.push({kind:g.kind,tx:g.tx,ty:g.ty});
        World.sceneryMap[g.tx+','+g.ty]=g.kind;
        World.natBlock[g.ty][g.tx]=true;
        World.flower[g.ty][g.tx]=-1;
      }
      Game.growingTrees.splice(i,1);
      spawnFloaty(g.tx*TS+8,g.ty*TS,'Tree grown! 🌱',PAL.TREE);
    }
  }
}

/* ---- BUILDING ---- */
function updateBuildingConstruction(dt){
  const ptx=Player.tileX(), pty=Player.tileY();
  Player.buildAnim=null;     // reset each frame; set again if building
  for(const b of Game.buildings){
    const bd=BUILDS[b.id]; if(!bd) continue;
    const totalStages=bd.stages||1;
    if(b.buildStage>=totalStages) continue;
    const inRange=(ptx>=b.tx-1&&ptx<=b.tx+b.fp[0]&&pty>=b.ty-1&&pty<=b.ty+b.fp[1]);
    if(!inRange){ b._buildActive=false; continue; }
    b._buildActive=true;
    // ---- build animation: player turns toward the building + picks an animation by stage ----
    if(!Player.moving){
      var bcx=b.tx+b.fp[0]/2, bcy=b.ty+b.fp[1]/2;
      var ddx=bcx-(ptx+0.5), ddy=bcy-(pty+0.5);
      Player.dir=(Math.abs(ddx)>=Math.abs(ddy))?(ddx>=0?'right':'left'):(ddy>=0?'down':'up');
      Player.buildAnim={stage:(b.buildStage||0), timer:(b.buildTimer||0)};
    }
    b.buildTimer=(b.buildTimer||0)+dt;
    b._buildSndT=(b._buildSndT||0)+dt;
    if(b._buildSndT>0.7){ b._buildSndT=0; Audio.place(); }
    const timeNeeded=bd.timePerStage||8;
    if(b.buildTimer>=timeNeeded){
      b.buildTimer=0;
      b.buildStage=(b.buildStage||0)+1;
      b.anim=1;
      const stageName=BUILD_STAGES[Math.min(b.buildStage-1,BUILD_STAGES.length-1)];
      spawnFloaty(b.tx*TS+b.fp[0]*TS/2,b.ty*TS,stageName+'!',PAL.WOOD_DARK);
      spawnParticle(b.tx*TS+b.fp[0]*TS/2,b.ty*TS+b.fp[1]*TS/2,'sparkle');
      if(b.buildStage>=totalStages){
        spawnParticle(b.tx*TS+b.fp[0]*TS/2,b.ty*TS+b.fp[1]*TS/2,'pop');
        spawnFloaty(b.tx*TS+b.fp[0]*TS/2,b.ty*TS-8,'Complete!',PAL.TREE_DARK);
        // CELEBRATE: the character waves to show off the house ~3s (facing the building), cancels on movement
        var _bcx=b.tx+b.fp[0]/2;
        Player.celebrateDir=((_bcx-(ptx+0.5))>=0)?'right':'left';
        Player.celebrateT=3.0;
      }
    }
  }
}
function buildProgress(b){
  const bd=BUILDS[b.id]; if(!bd) return 1;
  const total=bd.stages||1;
  if(b.buildStage>=total) return 1;
  const stageProgress=(b.buildTimer||0)/(bd.timePerStage||8);
  return ((b.buildStage||0)+stageProgress)/total;
}

/* ---- USE ITEM ON TILE ---- */
function useItemOnTile(tx,ty){
  if(!World.inBounds(tx,ty)) return;
  const slot=Player.hotbar[Player.sel];
  if(!slot||slot.type==='empty'){ harvestAt(tx,ty); return; }
  if(slot.type==='tool'&&slot.tool==='hoe'){
    if(World.occ[ty][tx]<0&&World.terrain[ty][tx]===0&&!World.natBlock[ty][tx]&&World.soil[ty][tx]===0&&!World.crop[ty][tx]){
      World.soil[ty][tx]=1; World.flower[ty][tx]=-1;
      Audio.water(); spawnParticle(tx*TS+8,ty*TS+8,'pop'); markTutorial(0);
    }
    return;
  }
  if(slot.type==='tool'&&slot.tool==='can'){
    if(World.soil[ty][tx]>=1){
      World.soil[ty][tx]=2;
      const cr=World.crop[ty][tx]; if(cr) cr.wateredThisStage=true;
      Audio.water(); spawnParticle(tx*TS+8,ty*TS+8,'water'); markTutorial(2);
    }
    return;
  }
  if(slot.type==='seed'){
    if(World.soil[ty][tx]>=1&&!World.crop[ty][tx]&&slot.count>0){
      if(!farmTaxOK(tx,ty)) return;   // FARMING TAX: needs 2 crystals, blocked if short
      World.crop[ty][tx]={id:slot.crop,stage:0,timer:0,wateredThisStage:(World.soil[ty][tx]===2),bob:rnd()*Math.PI*2};
      if(!INFINITE_ITEMS){ slot.count--; if(slot.count<=0) Player.hotbar[Player.sel]={type:'empty'}; }
      farmTaxPay(tx,ty);              // deduct 2 crystals (once at planting)
      Audio.plant(); markTutorial(1); UI.refreshHotbar();
    }
    return;
  }
  if(slot.type==='treeseed'){
    const canPlant=World.terrain[ty][tx]===0&&World.occ[ty][tx]<0
      &&!World.natBlock[ty][tx]&&World.soil[ty][tx]===0&&!World.crop[ty][tx]
      &&!Game.growingTrees.find(g=>g.tx===tx&&g.ty===ty);
    if(canPlant&&slot.count>0){
      if(!farmTaxOK(tx,ty)) return;   // FARMING TAX
      const growTime=(slot.id==='bush')?60:(slot.id==='pine'||slot.id==='willow')?120:90;
      Game.growingTrees.push({tx,ty,kind:slot.id,timer:0,maxTime:growTime});
      World.natBlock[ty][tx]=true;
      if(!INFINITE_ITEMS){ slot.count--; if(slot.count<=0) Player.hotbar[Player.sel]={type:'empty'}; }
      farmTaxPay(tx,ty);
      Audio.plant(); spawnFloaty(tx*TS+8,ty*TS,'Planting tree...',PAL.TREE); UI.refreshHotbar();
    }
    return;
  }
}

/* ---- FARMING TAX: each planting costs 2 time crystals ---- */
var FARM_TAX=2;
function farmTaxOK(tx,ty){
  if(typeof FV==='undefined') return true;
  if(FV.canAfford(FARM_TAX)) return true;
  Audio.err();
  spawnFloaty(tx*TS+8, ty*TS-4, 'Need '+FARM_TAX+' crystals ⏳', PAL.WATER_DEEP);
  return false;   // BLOCK planting
}
function farmTaxPay(tx,ty){
  if(typeof FV==='undefined') return;
  FV.spend(FARM_TAX);
  spawnFloaty(tx*TS+8, ty*TS, '-'+FARM_TAX+'⏳', PAL.WATER_DEEP);
}

function harvestAt(tx,ty){
  const cr=World.crop[ty][tx];
  if(cr&&cr.stage>=3){
    Bag.add('crop',cr.id,1,CROPS[cr.id].name,'ic_crop_'+cr.id);
    World.crop[ty][tx]=null; World.soil[ty][tx]=1;
    Audio.harvest();
    spawnParticle(tx*TS+8,ty*TS+6,'sparkle');
    spawnFloaty(tx*TS+8,ty*TS,'+1 '+CROPS[cr.id].name,PAL.LEAF_DK);
    if(Bag.open) UI.renderBag();
    markTutorial(3);
  }
}

/* ---- TUTORIAL ---- */
function markTutorial(i){
  if(Game.tutDone[i]) return;
  Game.tutDone[i]=true; UI.advanceTutorial();
}
function markTutorialFromSelection(){
  const slot=Player.hotbar[Player.sel];
  if(slot&&slot.type==='seed') { /* hint satisfied when planted */ }
}

/* ---- BUILD MODE ---- */
function toggleBuildMode(){
  Game.buildMode=!Game.buildMode;
  if(Game.buildMode) UI.openBuildPanel();
  else { UI.closeBuildPanel(); Game.buildSel=null; Game.demolishMode=false; }
  markTutorial(5);
}
function tryPlaceAtGhost(){
  if(Game.demolishMode){ tryDemolishAtGhost(); return; }
  if(!Game.buildSel) return;
  const g=ghostTile(); const id=Game.buildSel; const [w,h]=BUILDS[id].fp;
  const woodNeeded=BUILDS[id].wood||0;
  const crystalNeeded=(typeof buildCrystalCost==='function')?buildCrystalCost(id):0;
  const hasWood=woodNeeded===0||Bag.count('wood','wood')>=woodNeeded;
  const hasCrystal=(typeof FV==='undefined')||FV.canAfford(crystalNeeded);
  // [GP-3] lock advanced buildings until the focus-minute milestone is reached
  const lockMin=(typeof buildLockedMin==='function')?buildLockedMin(id):0;
  if(lockMin>0){
    Audio.err();
    spawnFloaty(g.x*TS+w*TS/2,g.y*TS,'🔒 Need '+lockMin+'′ focus to unlock',PAL.WATER_DEEP);
    if(typeof FV!=='undefined') FV.flashStudyBtn();
    return;
  }
  if(areaFree(g.x,g.y,w,h)&&hasWood&&hasCrystal){
    if(woodNeeded>0) Bag.spend('wood','wood',woodNeeded);
    if(typeof FV!=='undefined'){ FV.spend(crystalNeeded); }   // [GP-1] no more countTurn
    const b=placeBuilding(id,g.x,g.y);
    b.buildStage=0; b.buildTimer=0;
    if((BUILDS[id].stages||1)===1){ b.buildStage=1; b.anim=1; }
    Audio.place();
    var costStr=[]; if(woodNeeded>0) costStr.push('-'+woodNeeded+'🪵'); if(crystalNeeded>0) costStr.push('-'+crystalNeeded+'⏳');
    if(costStr.length) spawnFloaty(g.x*TS+w*TS/2,g.y*TS,costStr.join(' '),PAL.WOOD_DARK);
    spawnParticle(g.x*TS+w*TS/2,g.y*TS+h*TS/2,'pop');
    UI.refreshWood(); if(Bag.open) UI.renderBag(); UI.renderBuild();
  } else {
    Audio.err();
    if(!hasWood) spawnFloaty(g.x*TS+w*TS/2,g.y*TS,'Need '+woodNeeded+' Wood!',PAL.ROOF_RED);
    else if(!hasCrystal){ spawnFloaty(g.x*TS+w*TS/2,g.y*TS,'Need '+crystalNeeded+' ⏳ — study more!',PAL.WATER_DEEP); if(typeof FV!=='undefined') FV.flashStudyBtn(); }
  }
}
function tryDemolishAtGhost(){
  const g=ghostTile();
  const oi=World.inBounds(g.x,g.y)?World.occ[g.y][g.x]:-1;
  if(oi<0) return;
  const b=Game.buildings[oi];
  if(b.starter){ Audio.err(); return; }
  const woodBack=Math.floor((BUILDS[b.id].wood||0)*0.5);
  markOccupancy(oi,false); Game.buildings.splice(oi,1); rebuildOccupancy();
  if(woodBack>0){
    Bag.add('wood','wood',woodBack,'Wood','ic_wood');
    spawnFloaty(b.tx*TS+b.fp[0]*TS/2,b.ty*TS,'+'+woodBack+' Wood',PAL.WOOD_DARK);
    UI.refreshWood();
  }
  Audio.place(); spawnParticle(b.tx*TS+b.fp[0]*TS/2,b.ty*TS+b.fp[1]*TS/2,'smoke');
  UI.renderBuild();
}
function ghostTile(){
  if(Input.usingMouse){
    const [w,h]=Game.buildSel?BUILDS[Game.buildSel].fp:[1,1];
    return {x:Math.floor(Input.mouseTile.x-(w-1)/2),y:Math.floor(Input.mouseTile.y-(h-1)/2)};
  } else {
    const ft=Player.facedTile(); return {x:ft.x,y:ft.y};
  }
}
function hasBarn(){ return Game.buildings.some(b=>b.id==='barn'&&(b.buildStage||0)>=(BUILDS['barn'].stages||1)); }

/* ---- PETS LOGIC ---- */
function adoptPet(species){
  const barn=Game.buildings.find(b=>b.id==='barn'&&(b.buildStage||0)>=(BUILDS['barn'].stages||1));
  if(!barn){ Audio.err(); return false; }
  let sx=barn.tx-1, sy=barn.ty+barn.fp[1];
  if(sx<1) sx=barn.tx+barn.fp[0];
  const name=PET_NAMES[(Math.random()*PET_NAMES.length)|0];
  const p=new Pet(species,name,sx,Math.min(sy,MAPH-2));
  Game.pets.push(p); Audio.heart(); spawnParticle(p.x,p.y,'heart');
  spawnFloaty(sx*TS,sy*TS,STRINGS.adopted+'!',PAL.HEART_PINK); markTutorial(6);
  return true;
}
function petAtTile(tx,ty){
  for(const p of Game.pets){ if(Math.floor(p.x/TS)===tx&&Math.floor(p.y/TS)===ty) return p; }
  return null;
}
function nearestPetTo(tx,ty,maxDistTiles){
  let best=null, bd=1e9;
  for(const p of Game.pets){
    const d=Math.hypot(p.x/TS-(tx+0.5),p.y/TS-(ty+0.5));
    if(d<bd){ bd=d; best=p; }
  }
  return (best&&bd<=maxDistTiles+0.5)?best:null;
}
function feedPet(p){
  const slot=Player.hotbar[Player.sel];
  let fed=false;
  if(INFINITE_ITEMS){
    fed=true;   // infinite: feeding costs no food
  } else if(slot&&slot.type==='petfood'&&slot.count>0){
    slot.count--; if(slot.count<=0) Player.hotbar[Player.sel]={type:'empty'};
    UI.refreshHotbar(); fed=true;
  } else if(Bag.count('petfood','petfood')>0){
    Bag.spend('petfood','petfood',1); fed=true; if(Bag.open) UI.renderBag();
  }
  if(!fed) return;
  p.hunger=100; p.happy=Math.min(100,p.happy+10);
  Audio.heart(); Audio.pet(p.species); spawnParticle(p.x,p.y-6,'heart');
}
function strokePet(p){
  if(p.petCd>0) return;
  p.happy=Math.min(100,p.happy+8); p.petCd=20;
  Audio.heart(); Audio.pet(p.species); spawnParticle(p.x,p.y-6,'heart');
}

function updatePets(dt){
  for(const p of Game.pets){
    p.hunger=Math.max(0,p.hunger-dt*0.2);
    if(p.petCd>0) p.petCd-=dt;
    if(p.bubbleTimer>0) p.bubbleTimer-=dt;
    if(p.hunger<30){ p.happy=Math.max(0,p.happy-dt*0.8); p.bubbleTimer=1; }
    else { p.happy=Math.max(0,p.happy-dt*0.05); }
    if(p.species==='chicken'){
      if(p.happy>=60){ p.eggTimer+=dt; if(p.eggTimer>=45){ p.eggTimer=0; Bag.add('egg','egg',1,STRINGS.egg,'ic_egg'); spawnFloaty(p.x,p.y-8,'+1 '+STRINGS.egg,PAL.WHEAT_GOLD); spawnParticle(p.x,p.y,'sparkle'); if(onScreen(p.x,p.y)) Audio.pet('chicken'); if(Bag.open) UI.renderBag(); } }
    } else if(p.species==='bunny'){
      p.findTimer+=dt; if(p.findTimer>=40+rnd()*20){ p.findTimer=0; Bag.add('flower','foundflower',1,STRINGS.foundFlower,'ic_foundflower'); spawnFloaty(p.x,p.y-8,'+1 '+STRINGS.foundFlower,PAL.HEART_PINK); spawnParticle(p.x,p.y,'sparkle'); if(Bag.open) UI.renderBag(); }
    }
    p.stateTimer-=dt; p.animTimer+=dt;
    if(p.species==='dog'&&p.happy>=80){
      const dx=Player.x-p.x, dy=Player.y-p.y, d=Math.hypot(dx,dy);
      if(d>6*TS) p.state='follow';
      else if(p.state==='follow'&&d<2.5*TS){ p.state='idle'; p.stateTimer=1+rnd(); }
    }
    if(p.state==='follow'){
      const dx=Player.x-p.x, dy=Player.y-p.y, d=Math.hypot(dx,dy)||1;
      moveePet(p,(dx/d)*50*dt,(dy/d)*50*dt); p.dir=dx<0?2:1;
      if(d<3*TS){ p.state='idle'; p.stateTimer=1+rnd(); }
    } else if(p.state==='wander'){
      const dx=p.tx-p.x, dy=p.ty-p.y, d=Math.hypot(dx,dy);
      if(d<2){ p.state='idle'; p.stateTimer=1.5+rnd()*2.5; }
      else { const sp=(p.species==='cat'?22:30); moveePet(p,(dx/d)*sp*dt,(dy/d)*sp*dt); p.dir=dx<0?2:1; }
    } else if(p.state==='sleep'){
      if(p.stateTimer<=0){ p.state='idle'; p.stateTimer=2+rnd()*2; p.idleTime=0; }
      if(rnd()<dt*0.6) particles.push({x:p.x+4,y:p.y-8,vx:6,vy:-10,life:1.2,max:1.2,color:PAL.GLASS,size:2,kind:'zzz'});
    } else {
      p.idleTime+=dt;
      const napChance=p.species==='cat'?6:14;
      if(p.stateTimer<=0){
        if(p.idleTime>napChance&&rnd()<0.5){ p.state='sleep'; p.stateTimer=3+rnd()*4; }
        else {
          for(let tries=0;tries<8;tries++){
            const wx=Math.floor(p.x/TS)+((rnd()*6)|0)-3;
            const wy=Math.floor(p.y/TS)+((rnd()*6)|0)-3;
            if(World.inBounds(wx,wy)&&!tileBlocked(wx,wy)){ p.tx=wx*TS+8; p.ty=wy*TS+8; p.state='wander'; p.stateTimer=4; break; }
          }
          if(p.state!=='wander') p.stateTimer=1+rnd();
        }
      }
    }
    if(p.animTimer>0.25){ p.animTimer=0; p.frame=1-p.frame; }
  }
}
function moveePet(p,dx,dy){
  const nx=p.x+dx, ny=p.y+dy;
  const tx=Math.floor(nx/TS), ty=Math.floor(p.y/TS);
  if(World.inBounds(tx,ty)&&!tileBlocked(tx,ty)) p.x=Math.max(4,Math.min(WORLD_W-4,nx));
  const tx2=Math.floor(p.x/TS), ty2=Math.floor(ny/TS);
  if(World.inBounds(tx2,ty2)&&!tileBlocked(tx2,ty2)) p.y=Math.max(4,Math.min(WORLD_H-4,ny));
}

/* ---- CROP GROWTH ---- */
function updateCrops(dt){
  for(let y=0;y<MAPH;y++) for(let x=0;x<MAPW;x++){
    const cr=World.crop[y][x]; if(!cr) continue;
    if(cr.stage>=3){ cr.bob+=dt*3; if(rnd()<dt*0.4) spawnParticle(x*TS+8,y*TS+4,'sparkle'); continue; }
    if(cr.wateredThisStage){
      cr.timer+=dt;
      const need=CROPS[cr.id].stageTime;
      if(cr.timer>=need){
        cr.timer=0; cr.stage++;
        cr.wateredThisStage=false;
        if(World.soil[y][x]===2) World.soil[y][x]=1;
        if(cr.stage>=3) spawnParticle(x*TS+8,y*TS+4,'sparkle');
      }
    }
  }
}

/* ---- DAY/NIGHT ---- */
function dayTint(){
  const t=Game.dayTimer/DAY_LEN;
  if(t<0.10){ const k=1-(t/0.10); return {color:'#e8c9a8',alpha:0.20*k}; }
  if(t<0.40) return {color:'#000',alpha:0};
  if(t<0.52){ const k=(t-0.40)/0.12; return {color:'#d4936a',alpha:0.22*k}; }
  if(t<0.62){
    const k=(t-0.52)/0.10;
    if(k<0.5) return {color:'#c97060',alpha:0.22+0.10*k};
    return {color:'#4a3a6a',alpha:0.27+0.20*(k-0.5)};
  }
  if(t<0.72){ const k=(t-0.62)/0.10; return {color:'#1a2a4a',alpha:0.37+0.25*k}; }
  if(t<0.88) return {color:'#1a2a4a',alpha:0.62};
  const k=1-(t-0.88)/0.12; return {color:'#1a2a4a',alpha:0.62*k};
}
function isNight(){ const t=Game.dayTimer/DAY_LEN; return t>=0.50&&t<0.92; }
