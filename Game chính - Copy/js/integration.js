/* ============================================================
   INTEGRATION — Bridge to the FocusVille dashboard
   - Time Crystals ⏳ (earned from Pomodoro, spent to chop/build)
   - play / observe mode (watch the character work on its own)
   - Autopilot while observing
   - postMessage bridge between game (iframe) ↔ dashboard (parent)
   ============================================================ */

var FV = {
  embedded: (function(){ try{ return window.self!==window.top; }catch(e){ return true; } })(),
  initialMode: (new URLSearchParams(location.search).get('mode')==='observe') ? 'observe' : 'play',
  els:{},

  /* ---- send a message to the dashboard ---- */
  post(msg){
    if(!this.embedded) return;
    try{ window.parent.postMessage(Object.assign({source:'fv-game'}, msg), '*'); }catch(e){}
  },

  /* ---- crystal bank (mirror of the dashboard) ---- */
  persistLocal(){ try{ localStorage.setItem(CRYSTAL_KEY, String(Game.crystals|0)); }catch(e){} },
  readLocal(){ try{ var v=parseInt(localStorage.getItem(CRYSTAL_KEY),10); return isNaN(v)?0:v; }catch(e){ return 0; } },

  /* ---- "x2 Crystal" BUFF (maze reward) ----
     Source of truth = localStorage 'fv_x2_expire' (expiry timestamp in ms), SHARED with the dashboard.
     The dashboard reads this key itself to double crystals → it works even with INFINITE_CRYSTALS off,
     with no code changes needed. */
  X2_KEY:'fv_x2_expire',
  X2_DURATION: 7*24*3600*1000,                  // 7 days
  x2Expire(){ try{ var v=parseInt(localStorage.getItem(this.X2_KEY),10); return isNaN(v)?0:v; }catch(e){ return 0; } },
  x2Active(){ return Date.now() < this.x2Expire(); },
  x2Remaining(){ return Math.max(0, this.x2Expire()-Date.now()); },
  startX2(){ try{ localStorage.setItem(this.X2_KEY, String(Date.now()+this.X2_DURATION)); }catch(e){} },
  clearX2(){ try{ localStorage.removeItem(this.X2_KEY); }catch(e){} },

  canAfford(n){
    if(typeof INFINITE_CRYSTALS!=='undefined' && INFINITE_CRYSTALS) return true;  // [TEMP] infinite
    if(!this.embedded) return true;       // opening the game directly = free mode
    return (Game.crystals|0) >= n;
  },
  // spend crystals (optimistic): deduct locally + tell the dashboard to reconcile
  spend(n){
    if(typeof INFINITE_CRYSTALS!=='undefined' && INFINITE_CRYSTALS) return;        // [TEMP] no deduction
    if(!this.embedded || n<=0) return;
    Game.crystals = Math.max(0, (Game.crystals|0) - n);
    this.persistLocal();
    this.post({type:'fv-crystal-spend', amount:n});
    this.refreshHUD();
  },
  // the dashboard pushes down a new balance
  syncCrystals(v){
    Game.crystals = Math.max(0, v|0);
    this.persistLocal();
    this.refreshHUD();
  },

  /* ---- play / observe mode ----
     [GP-1] The "turn" mechanic is GONE. The only gate is the crystal bank.
       - focus  → observe (watch + earn crystals)
       - break  → free play (spend the saved bank)
       - idle   → free play
     'turns' is kept in the signature for old-message compatibility but is NO LONGER used. */
  applyMode(mode, turns, phase, note){
    if(phase!==undefined) Game.phase = phase;
    if(mode==='observe'){
      Game.playMode='observe';
      Autopilot.reset();
      Autopilot.ensureAxe();
      // [BUG-2] remember the mute state BEFORE muting for observe → restore it correctly when playing again
      if(typeof Audio!=='undefined'){
        if(this._muteBefore===undefined) this._muteBefore = Audio.muted;
        if(!Audio.muted) Audio.setMuted(true);
      }
      clearMovement();
    } else {
      Game.playMode='play';
      // [BUG-2] restore the mute state from before observe (don't wrongly force mute)
      if(typeof Audio!=='undefined' && this._muteBefore!==undefined){
        Audio.setMuted(this._muteBefore); this._muteBefore=undefined;
      }
      Autopilot.reset();
    }
    // [GP-4] leaving a break → reset chopping momentum
    if(Game.phase!=='break') Game.breakStreak=0;
    this.refreshHUD();
  },

  /* ---- [GP-3] Achievement track by total focus minutes ---- */
  setFocusTotal(v){
    Game.focusTotal = Math.max(Game.focusTotal|0, v|0);   // monotonically increasing only
    this.checkMilestones();
    this.refreshHUD();
  },
  checkMilestones(){
    if(typeof MILESTONES==='undefined') return;
    var total = Game.focusTotal|0;
    // FIRST sync after boot: a returning player may already have many focus minutes →
    // silently "catch up" old milestones (no celebration) to avoid a burst of toasts.
    var silent = !Game._msInit;
    for(var i=0;i<MILESTONES.length;i++){
      var ms=MILESTONES[i];
      if(total < ms.min) continue;
      if(Game.milestonesHit.indexOf(ms.min) >= 0) continue;   // already granted
      Game.milestonesHit.push(ms.min);
      if(!silent) this.grantMilestone(ms);                    // only celebrate a NEWLY reached milestone while playing
    }
    Game._msInit = true;
    if(typeof UI!=='undefined' && UI.renderBuild && Game.buildMode) UI.renderBuild(); // refresh lock states
  },
  grantMilestone(ms){
    // Focus dividend: wood reward (game adds it) + crystals (granted by the dashboard to keep it authentic)
    if(ms.wood){ Bag.add('wood','wood',ms.wood,'Wood','ic_wood'); if(typeof UI!=='undefined'&&UI.refreshWood) UI.refreshWood(); }
    if(ms.crystals) this.post({type:'fv-crystal-grant', amount:ms.crystals});
    // Celebrate in-game + tell the dashboard to show a toast
    spawnFloaty(Player.x, Player.y-30, '🏆 '+ms.label, PAL.WHEAT_GOLD);
    if(typeof spawnParticle==='function') spawnParticle(Player.x, Player.y-10, 'sparkle');
    this.post({type:'fv-milestone', label:ms.label, min:ms.min});
  },

  /* ---- HUD ---- */
  refreshHUD(){
    var amt=document.getElementById('crystalAmt');
    if(amt) amt.textContent = (typeof INFINITE_CRYSTALS!=='undefined' && INFINITE_CRYSTALS) ? '∞' : (Game.crystals|0);
    var box=document.getElementById('crystalBox');
    if(box) box.style.display = this.embedded ? 'flex' : 'none';

    var banner=document.getElementById('fvBanner');
    if(banner){
      var txt='', show=false;
      if(Game.playMode==='observe'){
        show=true;
        txt = (Game.phase==='focus') ? '📚 Studying — your character works on its own (enjoy the village!)'
                                      : '👀 Observe mode';
      } else if(Game.phase==='break'){
        // [GP-1] break = free play, gated by crystals (no more turn counting)
        show=true; txt='🌿 Break time — free play, each action spends saved ⏳';
      }
      banner.textContent=txt;
      banner.style.display = show ? 'block' : 'none';
    }

    // "Study & Watch" button: only shown while playing and embedded
    var sb=document.getElementById('fvStudyBtn');
    if(sb) sb.style.display = (this.embedded && Game.playMode==='play') ? 'block' : 'none';
  },

  flashStudyBtn(){
    var sb=document.getElementById('fvStudyBtn');
    if(!sb) return;
    sb.classList.add('fv-flash');
    setTimeout(function(){ sb.classList.remove('fv-flash'); }, 1600);
  },

  /* ---- initialize after the game finishes booting ---- */
  afterBoot(){
    var self=this;
    // initial balance
    Game.crystals = this.readLocal();

    // draw the ⏳ icon into the HUD
    var ic=document.getElementById('crystalIcon');
    if(ic && typeof SPR!=='undefined' && SPR['ic_crystal']){
      var cx=ic.getContext('2d'); cx.imageSmoothingEnabled=false;
      cx.drawImage(SPR['ic_crystal'],0,0,SPR['ic_crystal'].width,SPR['ic_crystal'].height,0,0,ic.width,ic.height);
    }

    // "Study & Watch" button → tell the dashboard to go back Home to study
    var sb=document.getElementById('fvStudyBtn');
    if(sb) sb.onclick=function(){ self.post({type:'fv-go-study'}); spawnFloaty(Player.x,Player.y-24,"Let's go study! 📚",PAL.WATER_DEEP); };

    // apply the URL initial mode before the dashboard replies
    this.applyMode(this.initialMode, this.initialMode==='observe'?0:null, 'idle');

    // tell the dashboard we are ready, request a sync
    this.post({type:'fv-ready', mode:this.initialMode});
    this.refreshHUD();

    // receive messages from the dashboard
    window.addEventListener('message', function(e){
      var d=e.data; if(!d||d.source!=='fv-dashboard') return;
      if(d.type==='fv-crystal-sync') self.syncCrystals(d.value);
      else if(d.type==='fv-mode') self.applyMode(d.mode, d.turns, d.phase, d.note);
      else if(d.type==='fv-focus-total') self.setFocusTotal(d.value);   // [GP-3] total focus minutes
    });
  }
};

/* global helpers used in actions.js / update.js */
function isObserve(){ return Game.playMode==='observe'; }

/* ============================================================
   MAZE REWARD — the "x2 Crystal" item
   ============================================================ */
var X2_ITEM = {type:'reward', id:'x2crystal', count:1, name:'x2 Crystal', icon:'ic_x2crystal'};

// Place the reward in the chest if it was never claimed (prevents re-claiming)
function seedChestReward(){
  if(typeof Chest==='undefined') return;
  if(Chest.rewardClaimed) return;
  if(Chest.has('x2crystal')) return;
  Chest.add({type:X2_ITEM.type, id:X2_ITEM.id, count:1, name:X2_ITEM.name, icon:X2_ITEM.icon});
}

// When TAKING the x2 crystal from the chest into the bag → mark it claimed + start the 7-day countdown
function onChestTake(s){
  if(!s || s.id!=='x2crystal') return;
  Chest.rewardClaimed = true;
  if(!FV.x2Active()) FV.startX2();                 // start the 1-week duration from when it enters the bag
  spawnFloaty(Player.x, Player.y-30, '✨ x2 Crystal — double crystals for 7 days!', PAL.WATER_HI);
  if(typeof spawnParticle==='function') spawnParticle(Player.x, Player.y-12, 'sparkle');
}

// Each frame: on expiry → auto-remove the item from the bag + clean up the key
function updateX2Buff(dt){
  if(typeof Bag==='undefined') return;
  var idx=-1;
  for(var i=0;i<Bag.slots.length;i++){ if(Bag.slots[i]&&Bag.slots[i].id==='x2crystal'){ idx=i; break; } }
  if(idx<0) return;
  if(!FV.x2Active()){
    Bag.slots[idx]=null; FV.clearX2();
    spawnFloaty(Player.x, Player.y-26, '⌛ x2 Crystal expired', PAL.ROOF_RED);
    if(typeof UI!=='undefined' && Bag.open) UI.renderBag();
  }
}

// "N days / N hours left" string shown on the bag slot
function x2RemainingLabel(){
  var ms=FV.x2Remaining(); if(ms<=0) return '';
  var d=Math.floor(ms/86400000), h=Math.floor((ms%86400000)/3600000);
  if(d>0) return d+'d'+(h>0?h+'h':'');
  var m=Math.floor((ms%3600000)/60000);
  return h>0 ? h+'h'+(m>0?m+'m':'') : (m+'m');
}

/* ============================================================
   AUTOPILOT — the character walks itself to chop trees / finish builds.
   Drives the character by setting Input.joy → reuses updatePlayer().
   ============================================================ */
var Autopilot = {
  target:null, repathT:0, stuckT:0, _lx:0, _ly:0, wanderT:0,

  reset(){
    this.target=null; this.repathT=0; this.stuckT=0; this.wanderT=0;
    Input.joy.active=false; Input.joy.dx=0; Input.joy.dy=0;
  },

  ensureAxe(){
    var idx=-1;
    for(var i=0;i<Player.hotbar.length;i++){ var s=Player.hotbar[i]; if(s&&s.id==='axe'){ idx=i; break; } }
    if(idx<0){
      for(var j=0;j<Player.hotbar.length;j++){ var h=Player.hotbar[j]; if(!h||h.type==='empty'){ idx=j; break; } }
      if(idx<0) idx=3;
      Player.hotbar[idx]={type:'tool',id:'axe',tool:'axe',icon:'ic_axe',name:STRINGS.axe};
    }
    Player.sel=idx;
    if(typeof UI!=='undefined' && UI.refreshHotbar) UI.refreshHotbar();
  },

  _walkable(tx,ty){
    if(!World.inBounds(tx,ty)) return false;
    return !tileBlocked(tx,ty);
  },

  // a standable tile next to a tree (4 sides)
  _standTileFor(tx,ty){
    var ptx=Player.tileX(), pty=Player.tileY();
    var cand=[{x:tx,y:ty-1},{x:tx,y:ty+1},{x:tx-1,y:ty},{x:tx+1,y:ty}];
    var best=null, bd=1e9;
    for(var i=0;i<cand.length;i++){ var c=cand[i];
      if(!this._walkable(c.x,c.y)) continue;
      var d=Math.hypot(c.x-ptx,c.y-pty);
      if(d<bd){ bd=d; best=c; }
    }
    return best;
  },

  // a standable tile within a building's construction area
  _standTileForBuild(b){
    var ptx=Player.tileX(), pty=Player.tileY();
    var best=null, bd=1e9;
    for(var y=b.ty-1; y<=b.ty+b.fp[1]; y++) for(var x=b.tx-1; x<=b.tx+b.fp[0]; x++){
      // border only, so it does not get stuck inside the footprint
      var inside=(x>=b.tx&&x<b.tx+b.fp[0]&&y>=b.ty&&y<b.ty+b.fp[1]);
      if(inside) continue;
      if(!this._walkable(x,y)) continue;
      var d=Math.hypot(x-ptx,y-pty);
      if(d<bd){ bd=d; best={x:x,y:y}; }
    }
    return best;
  },

  _nearestBuild(){
    var best=null, bd=1e9, ptx=Player.tileX(), pty=Player.tileY();
    for(var i=0;i<Game.buildings.length;i++){
      var b=Game.buildings[i], def=BUILDS[b.id]; if(!def) continue;
      if((b.buildStage||0) >= (def.stages||1)) continue;   // already done
      var cx=b.tx+b.fp[0]/2, cy=b.ty+b.fp[1]/2;
      var d=Math.hypot(cx-ptx,cy-pty);
      if(d<bd){ bd=d; best=b; }
    }
    return best;
  },

  _nearestTree(){
    var best=null, bd=1e9, ptx=Player.tileX(), pty=Player.tileY();
    for(var i=0;i<World.scenery.length;i++){
      var s=World.scenery[i]; if(!CHOPPABLE.has(s.kind)) continue;
      var d=Math.hypot(s.tx-ptx,s.ty-pty);
      if(d<bd){ bd=d; best=s; }
    }
    return best;
  },

  pickTarget(){
    // priority 1: a building under construction → go stand by it to advance it
    var b=this._nearestBuild();
    if(b){
      var st=this._standTileForBuild(b);
      if(st){ this.target={kind:'build', b:b, sx:st.x, sy:st.y}; return; }
    }
    // priority 2: chop trees — [GP-2] gated by "focus work" (fed by study time),
    // does NOT spend the player's crystal bank.
    if((Game.focusWork||0) >= 1){
      var t=this._nearestTree();
      if(t){
        var s2=this._standTileFor(t.tx,t.ty);
        if(s2){ this.target={kind:'tree', tx:t.tx, ty:t.ty, sx:s2.x, sy:s2.y}; return; }
      }
    }
    this.target=null;   // no work → idle (wander)
  },

  _steerTo(gx,gy){
    var ddx=gx-Player.x, ddy=gy-Player.y, dist=Math.hypot(ddx,ddy);
    if(dist<5){ Input.joy.active=false; Input.joy.dx=0; Input.joy.dy=0; return true; }
    Input.joy.active=true; Input.joy.dx=ddx/dist; Input.joy.dy=ddy/dist;
    return false;
  },

  _wander(dt){
    this.wanderT-=dt;
    if(this.wanderT<=0 || !this._wgx){
      this.wanderT=2+rnd()*2.5;
      var ptx=Player.tileX(), pty=Player.tileY();
      for(var k=0;k<10;k++){
        var wx=ptx+((rnd()*7)|0)-3, wy=pty+((rnd()*7)|0)-3;
        if(this._walkable(wx,wy)){ this._wgx=wx*TS+TS/2; this._wgy=wy*TS+TS/2; break; }
      }
    }
    if(this._wgx) this._steerTo(this._wgx,this._wgy);
  },

  update(dt){
    if(UI.paused||UI.modalOpen){ Input.joy.active=false; return; }

    // chopping → stand still and wait for it to finish
    if(Player.chopping){ Input.joy.active=false; Input.joy.dx=0; Input.joy.dy=0; this.stuckT=0; return; }

    this.repathT-=dt;
    if(!this.target || this.repathT<=0){ this.pickTarget(); this.repathT=2.5; }

    if(!this.target){ this._wander(dt); return; }
    this._wgx=null;  // cancel wander when there is work

    var arrived=this._steerTo(this.target.sx*TS+TS/2, this.target.sy*TS+TS/2);

    // stuck detection
    if(Input.joy.active){
      var moved=Math.hypot(Player.x-this._lx, Player.y-this._ly);
      this.stuckT = (moved<1) ? this.stuckT+dt : 0;
      if(this.stuckT>1.3){ this.stuckT=0; this.target=null; this.repathT=0; }
    }
    this._lx=Player.x; this._ly=Player.y;

    if(!arrived) return;

    if(this.target.kind==='tree'){
      // only chop if the tree still exists & there is enough focus work
      var still=World.scenery.some(s=>s.tx===this.target.tx&&s.ty===this.target.ty&&CHOPPABLE.has(s.kind));
      if(!still){ this.target=null; this.repathT=0; return; }
      if((Game.focusWork||0) < 1){ this.target=null; this.repathT=0; return; }  // [GP-2] out of work → wait for more study
      tryStartChop(this.target.tx, this.target.ty);  // updateChop will finish it + spend "focus work"
    } else if(this.target.kind==='build'){
      // standing in the area → updateBuildingConstruction advances the stage on its own (free)
      var def=BUILDS[this.target.b.id];
      if(!def || (this.target.b.buildStage||0) >= (def.stages||1)){ this.target=null; this.repathT=0; }
      Input.joy.active=false; Input.joy.dx=0; Input.joy.dy=0;
    }
  }
};
