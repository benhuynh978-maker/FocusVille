/* ============================================================
   UPDATE — Main game loop update, player movement, bugs,
             ambient audio, building animations
   ============================================================ */

// Wave cycle constants — accessible from render.js
var WAVE_CYCLE=6.0;    // seconds per cycle (wash in → hold → recede → dry)
var WAVE_REACH=11*TS;  // waves only reach x=10 → leave 3 dry-sand blocks (x=11,12,13)

function update(dt){
  if(UI.paused||UI.modalOpen){
    updateBuildingAnims(dt);
    return;
  }
  updateWind(dt);
  updateWave(dt);
  updateDisturb(dt);
  updateFocusWork(dt);   // [GP-2] feed "focus work" to the autopilot while studying
  if(typeof isObserve==='function' && isObserve() && typeof Autopilot!=='undefined') Autopilot.update(dt);
  updatePlayer(dt);
  updateGates(dt);
  Cam.update(dt);
  updateCrops(dt);
  updatePets(dt);
  updateChop(dt);
  updateDeadStumps(dt);
  updateGrowingTrees(dt);
  updateBuildingConstruction(dt);
  updateParticles(dt);
  updateFloaties(dt);
  if(typeof updateX2Buff==='function') updateX2Buff(dt);   // x2 Crystal buff: auto-removes on expiry
  updateBugs(dt);
  updateFrogs(dt);
  updateCritters(dt);
  updateFish(dt);
  updateFishing(dt);
  updateBuildingAnims(dt);
  updateAmbientAudio(dt);
  Weather.update(dt);

  Game.smokeTimer=(Game.smokeTimer||0)+dt;
  if(Game.smokeTimer>0.9){ Game.smokeTimer=0; emitChimneySmoke(); }

  Game.dayTimer+=dt;
  if(Game.dayTimer>=DAY_LEN){ Game.dayTimer=0; Game.day++; UI.refreshDay(); }

  if(Game.buildings.some(b=>b.id==='windmill'&&(b.buildStage||0)>=(BUILDS['windmill'].stages||1))){
    Game.windmillTimer+=dt;
    if(Game.windmillTimer>=60){ Game.windmillTimer=0; Bag.add('wood','wood',1,'Wood','ic_wood'); UI.refreshWood(); const wm=Game.buildings.find(b=>b.id==='windmill'); spawnFloaty(wm.tx*TS+wm.fp[0]*TS/2,wm.ty*TS,'+1 Wood',PAL.WOOD_DARK); }
  }

  Game.bugTimer=(Game.bugTimer||0)+dt;
  if(Game.bugTimer>2.5){
    Game.bugTimer=0;
    var night=isNight();
    var cap=night?9:11;
    if(bugs.length<cap){
      if(night){
        var rn=rnd();
        if(rn<0.60) spawnBug('firefly');
        else if(rn<0.85) spawnBug('moth');
        else spawnBug('beetle');
      } else {
        var r=rnd();
        if(r<0.20) spawnBug('butterfly');
        else if(r<0.36) spawnBug('bee');
        else if(r<0.46&&playerNearWater(6)) spawnBug('dragonfly');
        else if(r<0.54) spawnBug('ladybug');
        else if(r<0.62) spawnBug('ant');
        else if(r<0.69) spawnBug('beetle');
        else if(r<0.74) spawnBug('snail');
        else if(r<0.83) spawnBug('bird1');
        else if(r<0.91) spawnBug('bird2');
        else spawnBug('bird3');
      }
    }
  }

  // Spawn a frog every 5s if near water/lake, up to 5 at a time
  Game.frogTimer=(Game.frogTimer||0)+dt;
  if(Game.frogTimer>5){
    Game.frogTimer=0;
    if(frogs.length<5&&playerNearWater(12)&&rnd()<0.55){
      spawnFrog();
    }
  }

  // Spawn wild animals every ~6s, up to 4 at a time
  Game.critterTimer=(Game.critterTimer||0)+dt;
  if(Game.critterTimer>6){
    Game.critterTimer=0;
    if(critters.length<4){
      if(isNight()){ if(rnd()<0.6) spawnCritter(rnd()<0.6?'owl':'mouse'); }
      else {
        var rc=rnd();
        if(rc<0.22) spawnCritter('squirrel');
        else if(rc<0.40) spawnCritter('crow');
        else if(rc<0.55) spawnCritter('fox');
        else if(rc<0.68) spawnCritter('hedgehog');
        else if(rc<0.80) spawnCritter('mouse');
        else spawnCritter('deer');
      }
    }
  }

  // Spawn fish when the player is near water, up to 7 at a time
  Game.fishTimer=(Game.fishTimer||0)+dt;
  if(Game.fishTimer>2.5){
    Game.fishTimer=0;
    if(fishes.length<7&&playerNearWater(14)&&rnd()<0.6) spawnFish();
  }
}

/* [GP-2] "Focus work" feeds the autopilot while STUDYING (observe + phase 'focus').
   Adds 1 credit every FOCUS_WORK_SEC seconds of study → the character works CONTINUOUSLY through
   the study session instead of draining the bank and standing still. Low cap so it cannot stockpile. */
var FOCUS_WORK_SEC = 45;     // seconds of study per auto-chop (slow, cozy)
var FOCUS_WORK_CAP = 3;      // "focus work" stockpile cap
function updateFocusWork(dt){
  if(typeof isObserve!=='function' || !isObserve() || Game.phase!=='focus') return;
  Game.focusWork = Math.min(FOCUS_WORK_CAP, (Game.focusWork||0) + dt/FOCUS_WORK_SEC);
}

function updateBuildingAnims(dt){
  Game.windAngle=(Game.windAngle||0)+dt*0.7;
  for(const b of Game.buildings){ if(b.anim>0) b.anim=Math.max(0,b.anim-dt*3); }
}

/* ---- Wave system ---- */
// Game.waveX: pixel position of the wave crest from x=0, or -999 when inactive
// Game.waveWet: true for 1.8s after the wave recedes (wet sand)
function updateWave(dt){
  Game.waveClock=(Game.waveClock||0)+dt;
  if(Game.waveClock>=WAVE_CYCLE) Game.waveClock-=WAVE_CYCLE;
  var t=Game.waveClock;
  // 4 phases: wash in (ease-out) → hold crest → recede slowly (ease-in) → dry
  var T_IN=1.5, T_HOLD=2.0, T_OUT=3.8, wx, covering=false;
  if(t<T_IN){ var u=t/T_IN; u=1-(1-u)*(1-u); wx=u*WAVE_REACH; covering=true; }
  else if(t<T_HOLD){ wx=WAVE_REACH; covering=true; }
  else if(t<T_OUT){ var u2=(t-T_HOLD)/(T_OUT-T_HOLD); wx=(1-u2*u2)*WAVE_REACH; } // water recedes gradually
  else { wx=-999; }
  Game.waveX=wx;
  // beach wetness PER TILE (x=8,9,10): a tile only gets wet AFTER the wave edge passes over it,
  // then dries down as the wave recedes. No longer wets the whole beach at once before the wave arrives.
  if(!Game.shoreWetCol) Game.shoreWetCol={};
  for(var bx=8;bx<=10;bx++){
    var reached=(wx>=0)&&(wx>=bx*TS+TS*0.5);   // has the wave edge covered the middle of tile bx yet
    if(reached) Game.shoreWetCol[bx]=1;
    else Game.shoreWetCol[bx]=Math.max(0,(Game.shoreWetCol[bx]||0)-dt*0.30);
  }
}

/* ---- Wind & vegetation disturbance ---- */
function updateWind(dt){
  // windPhase rises slowly, occasionally a stronger gust
  Game.windPhase=(Game.windPhase||0)+dt*0.55;
  // gust cycle: a strong gust about every 6-12s
  Game.gustTimer=(Game.gustTimer||0)+dt;
  if(!Game.gustActive&&Game.gustTimer>6+Math.sin(Game.windPhase*0.3)*3){
    Game.gustTimer=0; Game.gustActive=true; Game.gustLife=0;
  }
  if(Game.gustActive){
    Game.gustLife=(Game.gustLife||0)+dt;
    if(Game.gustLife>2.2) Game.gustActive=false;
  }
}

// Disturbed tiles: map from "tx,ty" -> { power: 0..1, dx: -1|1 }
// Added by updatePlayer when the player walks through grass/flowers/flora
if(!Game.disturbMap) Game.disturbMap={};

function updateDisturb(dt){
  for(const k in Game.disturbMap){
    const d=Game.disturbMap[k];
    d.power-=dt*2.2; // fades in ~0.45s
    if(d.power<=0) delete Game.disturbMap[k];
  }
}

function disturbAt(tx,ty,dx){
  var k=tx+','+ty;
  Game.disturbMap[k]={ power:1, dx:dx||1 };
  // spread to the 2 neighboring tiles, weaker
  Game.disturbMap[(tx-1)+','+ty]={ power:0.5, dx:dx||1 };
  Game.disturbMap[(tx+1)+','+ty]={ power:0.5, dx:dx||-1 };
}

function emitChimneySmoke(){
  for(const b of Game.buildings){
    if(b.id==='cottageRed'){
      const sx=(b.tx*TS)+(b.fp[0]*TS)-16, sy=b.ty*TS+2;
      spawnParticle(sx,sy,'smoke');
    }
  }
}

function onScreen(wx,wy){ return wx>=Cam.x-8&&wx<=Cam.x+VW+8&&wy>=Cam.y-8&&wy<=Cam.y+VH+8; }

function playerNearWater(r){
  const ptx=Player.tileX(), pty=Player.tileY();
  for(let y=pty-r;y<=pty+r;y++) for(let x=ptx-r;x<=ptx+r;x++){
    if(World.inBounds(x,y)){ var t=World.terrain[y][x]; if(t===1||t===4) return true; }
  }
  return false;
}

function waterProximity(){
  const r=8, ptx=Player.tileX(), pty=Player.tileY(); let best=1e9;
  for(let y=pty-r;y<=pty+r;y++) for(let x=ptx-r;x<=ptx+r;x++){
    if(World.inBounds(x,y)){ var t=World.terrain[y][x]; if(t===1||t===4){ const d=Math.hypot(x-ptx,y-pty); if(d<best) best=d; } }
  }
  if(best>r) return 0;
  return 1-best/r;
}

// shortest angle difference (-PI..PI)
function angDiff(target,cur){
  var d=target-cur;
  while(d>Math.PI) d-=Math.PI*2;
  while(d<-Math.PI) d+=Math.PI*2;
  return d;
}
// list of light sources (lanterns + campfires) — cached, rebuilt when scenery changes
function bugLights(){
  if(Game.lights&&Game._lightsN===World.scenery.length) return Game.lights;
  var L=[];
  for(var i=0;i<World.scenery.length;i++){ var s=World.scenery[i];
    if(s.kind==='d_lantern'||s.kind==='d_campfire') L.push({x:s.tx*TS+TS/2,y:s.ty*TS+TS/2});
  }
  Game.lights=L; Game._lightsN=World.scenery.length; return L;
}

/* ===== [Smooth despawn] When 'life' runs out → the creature does NOT vanish mid-screen.
   Instead it sets _leaving, turns toward the nearest edge, and only despawns once outside
   (with a time-based safety to avoid getting stuck). Shared by bug/bird/critter/fish/frog. ===== */
function offScreen(x,y,m){ m=(m===undefined)?40:m; return x<Cam.x-m||x>Cam.x+VW+m||y<Cam.y-m||y>Cam.y+VH+m; }
function exitAngle(x,y){
  var L=x-Cam.x, R=(Cam.x+VW)-x, T=y-Cam.y, B=(Cam.y+VH)-y;   // distance to the 4 viewport edges
  var mn=Math.min(L,R,T,B);
  if(mn===T) return -Math.PI/2;   // top edge nearest → go up
  if(mn===B) return  Math.PI/2;   // down
  if(mn===L) return  Math.PI;     // left
  return 0;                       // right
}
function steerExit(ent,dt,rate){ ent.a += angDiff(exitAngle(ent.x,ent.y), ent.a) * Math.min(1, dt*(rate||3.5)); }

function updateBugs(dt){
  var night=isNight();
  var pxc=Player.x, pyc=Player.y;
  for(var i=bugs.length-1;i>=0;i--){
    var b=bugs[i]; b.t+=dt; b.life-=dt; b.glow+=dt*3;
    if(b.life<=0) b._leaving=true;   // aged out → switch to "leaving" (no longer perches)
    var ground=(b.kind==='ant'||b.kind==='beetle'||b.kind==='snail');
    var isBird=(b.kind==='bird1'||b.kind==='bird2'||b.kind==='bird3');

    // --- BEHAVIOR: perch on flowers (butterfly/bee) — does NOT perch while leaving ---
    if((b.kind==='butterfly'||b.kind==='bee')&&!b._leaving){
      if(b._rest>0){
        b._rest-=dt; b.wing+=dt*3;
        continue; // perching — nearly still
      }
      b._restCd=(b._restCd==null?2+rnd()*2:b._restCd)-dt;
      if(b._restCd<=0){
        var rtx=Math.floor(b.x/TS), rty=Math.floor(b.y/TS);
        var onFlower=World.inBounds(rtx,rty)&&World.terrain[rty][rtx]===0&&
                     (World.flower[rty][rtx]>=0||World.sceneryMap[rtx+','+rty]&&World.sceneryMap[rtx+','+rty].indexOf('d_flower')===0);
        if(onFlower){ b._rest=1.0+rnd()*1.6; b._restCd=3+rnd()*3; b.wing+=dt*3; continue; }
        b._restCd=1+rnd()*2;
      }
    }

    // --- LEAVING: steer straight for the nearest edge (birds set _aTgt so retargeting doesn't pull them back) ---
    if(b._leaving){ steerExit(b,dt,4.5); if(isBird) b._aTgt=b.a; }

    // --- BEHAVIOR: avoid the player ---
    var ddx=b.x-pxc, ddy=b.y-pyc, dist=Math.hypot(ddx,ddy);
    var fleeR=ground?20:32, fleeing=false;
    if(dist<fleeR&&dist>0.1&&!isBird){
      b.a+=angDiff(Math.atan2(ddy,ddx),b.a)*Math.min(1,dt*7); fleeing=true;
    }

    // --- BEHAVIOR: fireflies/moths gather around lights (at night) ---
    if(!fleeing&&(b.kind==='firefly'||b.kind==='moth')&&night){
      var L=bugLights(), bestd=1e9,bx=0,by=0;
      for(var li=0;li<L.length;li++){ var dd=Math.hypot(L[li].x-b.x,L[li].y-b.y); if(dd<bestd){bestd=dd;bx=L[li].x;by=L[li].y;} }
      if(bestd<150&&bestd>12) b.a+=angDiff(Math.atan2(by-b.y,bx-b.x),b.a)*Math.min(1,dt*1.6);
    }

    // --- MOVEMENT by species ---
    if(ground){
      b.a+=(rnd()-0.5)*dt*(b.kind==='snail'?1.5:3);
      var spdg=b.speed*(fleeing?2.2:1);
      b.x+=Math.cos(b.a)*spdg*dt; b.y+=Math.sin(b.a)*spdg*dt; b.wing+=dt*7;
    } else if(b.kind==='ladybug'){
      b.a+=(rnd()-0.5)*dt*4;
      b.x+=Math.cos(b.a)*b.speed*(fleeing?2:1)*dt; b.y+=Math.sin(b.a)*b.speed*(fleeing?2:1)*dt;
    } else if(b.kind==='dragonfly'){
      if(!fleeing) b.a+=Math.sin(b.t*3)*dt*4;
      var dart=(Math.sin(b.t*1.3)>0.3)?1.6:0.3, spd=b.speed*(fleeing?1.8:1);
      b.x+=Math.cos(b.a)*spd*dart*dt; b.y+=Math.sin(b.a)*spd*dart*dt;
    } else if(isBird){
      b.a+=(b._aTgt-b.a)*dt*1.2;
      b._aTmr=(b._aTmr||0)+dt;
      if(!b._leaving && b._aTmr>1.2+rnd()*1.5){ b._aTmr=0; b._aTgt=rnd()*Math.PI*2; }
      b.x+=Math.cos(b.a)*b.speed*dt;
      b.y+=Math.sin(b.a)*b.speed*dt+Math.sin(b.t*4)*0.6;
      b.wing+=dt*18;
    } else {
      // butterfly, bee, firefly, moth
      if(!fleeing) b.a+=Math.sin(b.t*2)*dt*1.6;
      var sp2=b.speed*(fleeing?2:1);
      b.x+=Math.cos(b.a)*sp2*dt; b.y+=Math.sin(b.a)*sp2*dt+Math.sin(b.t*6)*0.4;
    }
    b.wing+=dt*(b.kind==='dragonfly'?26:b.kind==='bee'?20:isBird?0:b.kind==='moth'?14:ground?0:12);
    var off=offScreen(b.x,b.y,60);
    // only vanish once OUTSIDE the viewport (while leaving) or when drifting far naturally; safety against getting stuck
    if(b._leaving){ if(off||b.life<-12) bugs.splice(i,1); }
    else if(off&&rnd()<dt*2) bugs.splice(i,1);
  }
}

/* ====================================================
   FROG SYSTEM
   frogs[] — a separate frog array
   Each frog: { x,y,dir,jumping,jumpTimer,jumpVY,t,life }
   - Spawns near lakes/water, within an 8-tile radius
   - Hops onto lily pads if present
   - Random "croak" sound
   ==================================================== */
var frogs=[];

function spawnFrog(){
  // Find a tile near water/shore to spawn on
  var ptx=Player.tileX(), pty=Player.tileY();
  var attempts=0;
  while(attempts<20){
    attempts++;
    var tx=(ptx-8+rnd()*16)|0;
    var ty=(pty-8+rnd()*16)|0;
    if(!World.inBounds(tx,ty)) continue;
    var tr=World.terrain[ty][tx];
    // spawn on grass/sand next to water, or on a lily pad
    var nearWater=false;
    for(var dy2=-2;dy2<=2&&!nearWater;dy2++){
      for(var dx2=-2;dx2<=2&&!nearWater;dx2++){
        if(World.inBounds(tx+dx2,ty+dy2)&&(World.terrain[ty+dy2][tx+dx2]===1||World.terrain[ty+dy2][tx+dx2]===4)) nearWater=true;
      }
    }
    if(!nearWater) continue;
    if(tr!==0&&tr!==2&&tr!==4) continue;
    if(World.natBlock[ty][tx]) continue;
    var ox=World.occ[ty][tx]; if(ox>=0) continue;
    frogs.push({
      x: tx*TS+TS/2, y: ty*TS+TS-2,
      dir: rnd()<0.5?1:-1,
      jumping: false,
      jumpTimer: 1+rnd()*2,  // seconds until the next jump
      jumpVY: 0, jumpVX: 0,
      onLily: tr===4,
      t: 0,
      life: 18+rnd()*12      // leaves on its own after ~18-30s
    });
    return;
  }
}

function updateFrogs(dt){
  for(var i=frogs.length-1;i>=0;i--){
    var f=frogs[i];
    f.t+=dt; f.life-=dt;
    if(f.life<=0) f._leaving=true;
    // only vanish once OUTSIDE the viewport (or safety against getting stuck while leaving)
    if(!onScreen(f.x,f.y)||(f._leaving&&f.life<-8)){ frogs.splice(i,1); continue; }

    if(f.jumping){
      // jumping — apply physics
      f.x+=f.jumpVX*dt;
      f.y+=f.jumpVY*dt;
      f.jumpVY+=280*dt; // gravity
      if(f.jumpVY>0&&f.y>=f._groundY){
        f.y=f._groundY;
        f.jumping=false;
        f.jumpVY=0;
        f.jumpTimer=0.8+rnd()*2.5;
        // croak on landing
        if(rnd()<0.4) Audio.frog();
      }
    } else {
      f.jumpTimer-=dt;
      if(f.jumpTimer<=0){
        // start a jump — pick a direction
        var jDist=16+rnd()*24; // pixels
        // leaving → jump toward the nearest horizontal edge to exit the screen
        f.dir = f._leaving ? ((f.x < Cam.x+VW/2) ? -1 : 1) : (rnd()<0.5?1:-1);
        var jAngle=(rnd()-0.5)*0.8; // slight angle offset
        f.jumpVX=Math.cos(jAngle)*jDist*f.dir*2.5;
        f.jumpVY=-90-rnd()*40; // launch up
        f._groundY=f.y;
        f.jumping=true;
        // croak on jump
        if(rnd()<0.3) Audio.frog();
      }
    }
  }
}

/* ====================================================
   CRITTER SYSTEM — land wildlife
   critters[] — { kind,x,y,a,dir,state,frame,life,... }
   AI: wander / flee (avoid the player) / graze|perch (stand still)
   ==================================================== */
var critters=[];
var CRITTER_DEF={
  squirrel:{spd:44,flee:54,day:true },
  fox:     {spd:36,flee:84,day:true },
  deer:    {spd:48,flee:92,day:true, graze:true},
  hedgehog:{spd:15,flee:30,day:true, graze:true},
  owl:     {spd:40,flee:64,day:false,perch:true},
  crow:    {spd:32,flee:74,day:true, graze:true},
  mouse:   {spd:58,flee:26,day:'both'}
};

// land animals cannot go onto water (terrain 1/4)
function critterCanBe(x,y){
  var tx=Math.floor(x/TS), ty=Math.floor(y/TS);
  if(!World.inBounds(tx,ty)) return false;
  var t=World.terrain[ty][tx];
  return t!==1&&t!==4;
}
function spawnCritter(kind){
  if(!CRITTER_DEF[kind]) return;
  var def=CRITTER_DEF[kind], x,y;
  for(var tryN=0;tryN<5;tryN++){
    var side=Math.floor(rnd()*4);
    if(side===0){ x=Cam.x-16; y=Cam.y+rnd()*VH; }
    else if(side===1){ x=Cam.x+VW+16; y=Cam.y+rnd()*VH; }
    else if(side===2){ x=Cam.x+rnd()*VW; y=Cam.y-16; }
    else { x=Cam.x+rnd()*VW; y=Cam.y+VH+16; }
    if(critterCanBe(x,y)) break;       // do not spawn on water
    if(tryN===4) return;
  }
  var a=rnd()*Math.PI*2;
  critters.push({kind:kind,x:x,y:y,a:a,dir:Math.cos(a)<0?-1:1,spd:def.spd,
    state:'wander',stT:0.6+rnd()*1.2,frame:0,animT:0,pauseT:0,life:16+rnd()*14,t:rnd()*99,_safeT:0});
}

function updateCritters(dt){
  var pxc=Player.x, pyc=Player.y;
  for(var i=critters.length-1;i>=0;i--){
    var c=critters[i], def=CRITTER_DEF[c.kind]||{};
    c.t+=dt; c.life-=dt;
    if(c.life<=0) c._leaving=true;

    // --- LEAVING: go straight to the nearest edge (avoid water), only despawn once outside ---
    if(c._leaving){
      steerExit(c,dt,3.2);
      var ls=def.spd*1.1;
      var lnx=c.x+Math.cos(c.a)*ls*dt, lny=c.y+Math.sin(c.a)*ls*dt;
      if(critterCanBe(lnx,lny)){ c.x=lnx; c.y=lny; } else { c.a+=Math.PI*0.6+rnd()*0.5; }
      c.animT+=dt*1.8; if(c.animT>1){ c.animT=0; c.frame=1-c.frame; }
      if(Math.abs(Math.cos(c.a))>0.05) c.dir=Math.cos(c.a)<0?-1:1;
      if(c.x<8)c.x=8; if(c.x>WORLD_W-8)c.x=WORLD_W-8; if(c.y<8)c.y=8; if(c.y>WORLD_H-8)c.y=WORLD_H-8;
      if(offScreen(c.x,c.y,80)||c.life<-12) critters.splice(i,1);
      continue;
    }

    var dx=c.x-pxc, dy=c.y-pyc, dist=Math.hypot(dx,dy);

    if(dist<def.flee&&c.state!=='flee'){ c.state='flee'; c._safeT=0; c.a=Math.atan2(dy,dx)+(rnd()-0.5)*0.4; }

    if(c.state==='flee'){
      var fs=def.spd*1.9;
      var fnx=c.x+Math.cos(c.a)*fs*dt, fny=c.y+Math.sin(c.a)*fs*dt;
      if(critterCanBe(fnx,fny)){ c.x=fnx; c.y=fny; } else { c.a+=Math.PI*0.6+rnd()*0.6; } // hit water → turn
      c._safeT+=dt; c.animT+=dt*2.4;
      if(dist>def.flee*1.4&&c._safeT>0.8){ c.state='wander'; c.stT=0.5+rnd()*1.2; }
    } else if(c.state==='graze'||c.state==='perch'){
      c.pauseT-=dt; c.animT+=dt*0.5;
      if(c.pauseT<=0){ c.state='wander'; c.stT=0.6+rnd()*1.2; }
    } else {
      c.stT-=dt;
      if(c.stT<=0){
        c.stT=0.6+rnd()*1.4;
        if((def.graze||def.perch)&&rnd()<0.5){ c.state=def.perch?'perch':'graze'; c.pauseT=1.5+rnd()*2.5; }
        else c.a=rnd()*Math.PI*2;
      }
      var ws=def.spd*0.5;
      var wnx=c.x+Math.cos(c.a)*ws*dt, wny=c.y+Math.sin(c.a)*ws*dt;
      if(critterCanBe(wnx,wny)){ c.x=wnx; c.y=wny; } else { c.a+=Math.PI*0.7+rnd()*0.5; } // avoid water
      c.animT+=dt*1.4;
    }
    if(c.animT>1){ c.animT=0; c.frame=1-c.frame; }
    if(Math.abs(Math.cos(c.a))>0.05) c.dir=Math.cos(c.a)<0?-1:1;

    if(c.x<8){ c.x=8; c.a=Math.PI-c.a; } if(c.x>WORLD_W-8){ c.x=WORLD_W-8; c.a=Math.PI-c.a; }
    if(c.y<8){ c.y=8; c.a=-c.a; } if(c.y>WORLD_H-8){ c.y=WORLD_H-8; c.a=-c.a; }

    var off=offScreen(c.x,c.y,80);
    if(off&&rnd()<dt*1.5) critters.splice(i,1);   // drifted far naturally (life<=0 is handled in the _leaving branch)
  }
}

/* ====================================================
   FISH SYSTEM — fish swimming in rivers/lakes (scenery + fishing target)
   ==================================================== */
var fishes=[];
function isWaterTileXY(wx,wy){ return World.inBounds(wx,wy)&&(World.terrain[wy][wx]===1||World.terrain[wy][wx]===4); }
function spawnFish(){
  for(var tries=0;tries<14;tries++){
    var tx=Math.floor((Cam.x+rnd()*VW)/TS), ty=Math.floor((Cam.y+rnd()*VH)/TS);
    if(isWaterTileXY(tx,ty)){
      var keys=['minnow','carp','perch','catfish','goldfish'];
      var kind=keys[(rnd()*keys.length)|0];
      fishes.push({x:tx*TS+TS/2,y:ty*TS+TS/2,a:rnd()*Math.PI*2,speed:8+rnd()*10,kind:kind,life:10+rnd()*12,wig:rnd()*99,dir:1});
      return;
    }
  }
}
function updateFish(dt){
  for(var i=fishes.length-1;i>=0;i--){
    var f=fishes[i]; f.life-=dt; f.wig+=dt*6;
    if(f.life<=0) f._leaving=true;
    // aged out → swim gradually to the nearest edge (still in water); normal → weave with the current
    if(f._leaving) f.a += angDiff(exitAngle(f.x,f.y), f.a)*Math.min(1,dt*1.5);
    else f.a+=Math.sin(f.wig*0.5)*dt*0.8;
    var nx=f.x+Math.cos(f.a)*f.speed*dt, ny=f.y+Math.sin(f.a)*f.speed*dt;
    if(isWaterTileXY(Math.floor(nx/TS),Math.floor(ny/TS))){ f.x=nx; f.y=ny; }
    else { f.a+=Math.PI*0.7+rnd()*0.6; }
    if(Math.abs(Math.cos(f.a))>0.05) f.dir=Math.cos(f.a)<0?-1:1;
    var off=offScreen(f.x,f.y,40);
    if(f._leaving){ if(off||f.life<-10) fishes.splice(i,1); }   // only vanish once outside
    else if(off&&rnd()<dt) fishes.splice(i,1);
  }
}

function updateAmbientAudio(dt){
  Audio.updateWater(waterProximity());
  const night=isNight();
  const tday=Game.dayTimer/DAY_LEN;
  Game._cricketT=(Game._cricketT||0)+dt;
  const cricketGap=night?1.1:3.5;
  if(Game._cricketT>cricketGap){ Game._cricketT=0; if(rnd()<(night?0.9:0.25)) Audio.cricket(); }
  Game._birdT=(Game._birdT||0)+dt;
  if(Game._birdT>5){ Game._birdT=0; if(!night&&rnd()<0.4) Audio.bird(); }
  // night owl
  Game._owlT=(Game._owlT||0)+dt;
  if(Game._owlT>7){ Game._owlT=0; if(night&&rnd()<0.5) Audio.owl(); }
  // rooster at dawn (once per day)
  if(tday<0.06&&Game._roosterDay!==Game.day){ Game._roosterDay=Game.day; Audio.rooster(); }
  // cicadas at midday
  Game._cicadaT=(Game._cicadaT||0)+dt;
  if(Game._cicadaT>6){ Game._cicadaT=0; if(!night&&tday>0.18&&tday<0.42&&rnd()<0.4) Audio.cicada(); }
  // bee buzz when a bee is on screen
  Game._buzzT=(Game._buzzT||0)+dt;
  if(Game._buzzT>2.5){ Game._buzzT=0;
    if(rnd()<0.4){ for(var bi=0;bi<bugs.length;bi++){ var bb=bugs[bi];
      if(bb.kind==='bee'&&bb.x>Cam.x&&bb.x<Cam.x+VW&&bb.y>Cam.y&&bb.y<Cam.y+VH){ Audio.buzz(); break; } } }
  }
  // wind rustling leaves (stronger during a gust)
  Game._rustleT=(Game._rustleT||0)+dt;
  if(Game._rustleT>(Game.gustActive?2.2:5)){ Game._rustleT=0; if(rnd()<(Game.gustActive?0.7:0.3)) Audio.rustle(); }
  // rain sound
  if(Weather.phase==='raining'||Weather.phase==='clearing'){
    Game._rainSndT=(Game._rainSndT||0)+dt;
    if(Game._rainSndT>0.15){ Game._rainSndT=0; Audio.rain(Weather.intensity); }
  }
}

function updatePlayer(dt){
  if(UI.paused||UI.modalOpen) return;
  let dx=0, dy=0;
  const observe=(typeof isObserve==='function' && isObserve());
  if(!observe){   // observe mode: ignore the keyboard, only the Autopilot drives via Input.joy
    if(Input.keys['w']||Input.keys['arrowup']) dy-=1;
    if(Input.keys['s']||Input.keys['arrowdown']) dy+=1;
    if(Input.keys['a']||Input.keys['arrowleft']) dx-=1;
    if(Input.keys['d']||Input.keys['arrowright']) dx+=1;
  }
  if(Input.joy.active&&(Math.abs(Input.joy.dx)>0.05||Math.abs(Input.joy.dy)>0.05)){
    dx+=Input.joy.dx; dy+=Input.joy.dy;
  }
  const len=Math.hypot(dx,dy);
  Player.moving=len>0.1;
  if(Player.moving){
    dx/=len; dy/=len;
    if(Math.abs(dx)>Math.abs(dy)) Player.dir=dx<0?'left':'right';
    else Player.dir=dy<0?'up':'down';
    // SLOW DOWN ~35% inside the maze core (harder to navigate)
    var spdMul=1;
    if(World.mazeBounds){
      var mb=World.mazeBounds, ptx0=Player.tileX(), pty0=Player.tileY();
      if(ptx0>=mb.x0&&ptx0<=mb.x1&&pty0>=mb.y0&&pty0<=mb.y1) spdMul=0.65;
    }
    const nx=Player.x+dx*PLAYER_SPEED*spdMul*dt;
    const ny=Player.y+dy*PLAYER_SPEED*spdMul*dt;
    if(canWalk(nx,Player.y)) Player.x=Math.max(Player.w/2,Math.min(WORLD_W-Player.w/2,nx));
    if(canWalk(Player.x,ny)) Player.y=Math.max(Player.h/2,Math.min(WORLD_H-Player.h/2,ny));
    Player.animTimer+=dt;
    if(Player.animTimer>0.13){
      Player.animTimer=0; Player.frame=(Player.frame+1)%4;   // 4-frame walk cycle (Minecraft swing)
      // footstep by terrain + disturb (rustle) grass/flowers/bushes underfoot
      var ptx=Player.tileX(), pty=Player.tileY();
      var tr=World.inBounds(ptx,pty)?World.terrain[pty][ptx]:0;
      Audio.stepOn(tr);
      // rustle when walking through tall flower clumps/bushes/grass (even on paved garden paths)
      var _k=World.sceneryMap?World.sceneryMap[ptx+','+pty]:null;
      var _flora=(_k&&(_k.indexOf('d_flower_')===0||_k==='bush'||_k==='tallgrass'||_k==='fern'||_k==='clover'||_k==='cattail'));
      if(tr===0||_flora){ disturbAt(ptx,pty,dx<0?-1:1); }
    }
  } else { Player.frame=0; }
  // celebrate after finishing a build: count down; cancel immediately if the player moves
  if(Player.celebrateT>0){ Player.celebrateT = Player.moving ? 0 : (Player.celebrateT-dt); }
  // auto-close the chest when walking away from it
  if(typeof Chest!=='undefined' && Chest.open && World.chest){
    var _cdx=Player.tileX()-World.chest.tx, _cdy=Player.tileY()-World.chest.ty;
    if(_cdx*_cdx+_cdy*_cdy>6) UI.closeChest();   // > ~2.4 tiles
  }
}
