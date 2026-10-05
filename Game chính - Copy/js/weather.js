/* ============================================================
   WEATHER — Rain system: drizzle → heavy rain → clearing
   Stages: idle → darkening → raining (intensity builds) →
           clearing (intensity fades) → idle
   ============================================================ */

var Weather = {
  // phase: 'idle' | 'darkening' | 'raining' | 'clearing'
  phase: 'idle',
  // time left in the current phase (seconds)
  phaseTimer: 0,
  // rain intensity 0..1 (rises while raining, falls while clearing)
  intensity: 0,
  // extra darkening overlay (0..1) from rain clouds
  cloudDark: 0,
  // wait time before the next rain (real seconds)
  idleTimer: 0,
  // drops falling: [{x,y,vy,alpha}]
  drops: [],
  // max drops by intensity
  MAX_DROPS: 180,

  // called when a new rain cycle starts
  startRain(){
    this.phase = 'darkening';
    this.phaseTimer = 8 + rnd()*6;   // 8–14 seconds of darkening
    this.intensity = 0;
    this.cloudDark = 0;
  },

  update(dt){
    switch(this.phase){
      case 'idle':
        this.idleTimer -= dt;
        if(this.idleTimer <= 0){
          // chance of rain each idle interval
          if(rnd() < 0.35) this.startRain();
          else this.idleTimer = 60 + rnd()*120; // retry in 1–3 minutes
        }
        break;

      case 'darkening':
        // sky gradually darkens, no rain yet
        this.phaseTimer -= dt;
        this.cloudDark = Math.min(0.35, this.cloudDark + dt*0.04);
        if(this.phaseTimer <= 0){
          this.phase = 'raining';
          this.phaseTimer = 40 + rnd()*80; // 40–120 seconds of rain
        }
        break;

      case 'raining':
        this.phaseTimer -= dt;
        // intensity ramps up to 1.0 over the first ~20 seconds
        this.intensity = Math.min(1.0, this.intensity + dt*0.05);
        this.cloudDark = Math.min(0.50, this.cloudDark + dt*0.01);
        // spawn raindrops
        this._spawnDrops(dt);
        // puddles
        this._growPuddles(dt);
        if(this.phaseTimer <= 0){
          this.phase = 'clearing';
          this.phaseTimer = 10 + rnd()*8;
        }
        break;

      case 'clearing':
        this.phaseTimer -= dt;
        // rain fades out
        this.intensity = Math.max(0, this.intensity - dt*0.08);
        this.cloudDark = Math.max(0, this.cloudDark - dt*0.025);
        this._spawnDrops(dt);
        if(this.phaseTimer <= 0 && this.intensity <= 0){
          this.phase = 'idle';
          this.idleTimer = 90 + rnd()*180; // 1.5–4.5 minutes before next rain
          this.cloudDark = 0;
          this.drops = [];
        }
        break;
    }

    // update falling drops
    this._updateDrops(dt);
    // gradually dry puddles when it is not raining
    if(this.phase === 'idle' || this.phase === 'darkening'){
      this._evaporatePuddles(dt);
    }
  },

  _spawnDrops(dt){
    if(this.intensity <= 0) return;
    const target = Math.floor(this.intensity * this.MAX_DROPS);
    const toAdd = Math.max(0, target - this.drops.length);
    const perSec = toAdd * 3; // spawn rate
    const n = Math.floor(perSec * dt);
    for(let i=0;i<n;i++){
      this.drops.push({
        x: Cam.x + rnd()*VW,
        y: Cam.y + rnd()*VH,
        vy: 80 + rnd()*60,
        vx: -8 + rnd()*4,   // slight lean to the left
        len: 3 + rnd()*4,
        alpha: 0.3 + rnd()*0.4
      });
    }
  },

  _updateDrops(dt){
    for(let i=this.drops.length-1;i>=0;i--){
      const d=this.drops[i];
      d.x += d.vx*dt;
      d.y += d.vy*dt;
      // cull when off-screen
      if(d.y > Cam.y+VH+10 || d.x < Cam.x-20 || d.x > Cam.x+VW+20){
        if(this.intensity > 0 && this.drops.length < this.MAX_DROPS){
          // respawn at the top of the screen
          d.x = Cam.x + rnd()*VW;
          d.y = Cam.y - 5;
        } else {
          this.drops.splice(i,1);
        }
      }
    }
  },

  _growPuddles(dt){
    if(rnd() < dt * this.intensity * 0.4){
      // add or grow a puddle on a random grass tile near the camera
      const tx = Math.floor((Cam.x + rnd()*VW)/TS);
      const ty = Math.floor((Cam.y + rnd()*VH)/TS);
      if(!World.inBounds(tx,ty)) return;
      if(World.terrain[ty][tx]!==0) return;
      if(World.natBlock[ty][tx]) return;
      if(World.occ[ty][tx]>=0) return;
      // find an existing puddle
      const ex = World.puddles.find(p=>p.tx===tx&&p.ty===ty);
      if(ex){ ex.depth = Math.min(1, ex.depth + 0.05); }
      else if(World.puddles.length < 60){ World.puddles.push({tx,ty,depth:0.1}); }
    }
  },

  _evaporatePuddles(dt){
    for(let i=World.puddles.length-1;i>=0;i--){
      World.puddles[i].depth -= dt * 0.015;
      if(World.puddles[i].depth <= 0) World.puddles.splice(i,1);
    }
  },

  // extra tint overlay added in render (on top of dayTint)
  // returns {color, alpha} or null
  tint(){
    if(this.cloudDark <= 0) return null;
    return {color:'#3a4a5a', alpha: this.cloudDark};
  },

  // sky-darkness ratio to lerp with dayTint (0..1)
  darkFactor(){ return this.cloudDark / 0.50; }
};

// Initialize the starting idle timer
Weather.idleTimer = 30 + rnd()*90;
