/* ============================================================
   WORLD — World state, collision, occupancy, world generation
   ============================================================ */

function rnd2(n){ return ((Math.sin(n*78.233)*43758.5453)%1+1)%1; }

var World = {
  grass:[], flower:[], soil:[], crop:[],
  occ:[], terrain:[], natBlock:[],
  scenery:[], sceneryMap:{},
  puddles:[],
  chest:null, mazeBounds:null, unlocked:{}, lockGates:[],
  init(){
    this.scenery=[]; this.sceneryMap={}; this.puddles=[]; this.chest=null; this.mazeBounds=null;
    this.lockGates=[]; this.unlocked={};   // default EVERY region is locked (load/newGame will override)
    for(let y=0;y<MAPH;y++){
      this.grass[y]=[]; this.flower[y]=[]; this.soil[y]=[]; this.crop[y]=[]; this.occ[y]=[];
      this.terrain[y]=[]; this.natBlock[y]=[];
      for(let x=0;x<MAPW;x++){
        const r=rnd2(x*7+y*13);
        this.grass[y][x]=r<0.30?0:r<0.52?1:r<0.68?2:r<0.80?3:r<0.91?4:5;
        this.flower[y][x]=(rnd2(x*31+y*17)<0.06)?(rnd2(x*5+y*3)*4|0):-1;
        this.soil[y][x]=0; this.crop[y][x]=null; this.occ[y][x]=-1;
        this.terrain[y][x]=0; this.natBlock[y][x]=false;
      }
    }
  },
  inBounds(x,y){ return x>=0&&y>=0&&x<MAPW&&y<MAPH; },
};

/* ============================================================
   LOCKED AREA (opens with Crystals) — covered by fog + blocked from entering until paid.
   Open 1 point → entire area clears fog + removes obstacle circle. (id must match World.unlocked)
   ============================================================ */
var LOCK_REGIONS = [
  // id        name                          price x0  y0  x1  y1  ring     gate (unlock tile OUTSIDE every rect, toward the central map)
  {id:'garden',  name:'Flower Maze Garden',   price:500, x0:28, y0:49, x1:65, y1:78, ring:'forest', gx:46, gy:48},
  {id:'ruins',   name:'Abandoned Houses',     price:350, x0:86, y0:82, x1:118,y1:93, ring:'forest', gx:85, gy:86},
  {id:'temple',  name:'Blue-Flame Stone Shrine', price:400, x0:100,y0:63, x1:120,y1:81, ring:'forest', gx:99, gy:74},
  {id:'camp',    name:'Campsite',             price:300, x0:77, y0:57, x1:89, y1:70, ring:'forest', gx:76, gy:63},
  {id:'bridge',  name:'Lake with the Bridge', price:100, x0:95, y0:39, x1:119,y1:53, ring:'forest', gx:94, gy:46},
  {id:'fishing', name:'Fishing Village',      price:500, x0:3,  y0:59, x1:27, y1:83, ring:'reef',   gx:15, gy:58},
];
function regionById(id){ for(var i=0;i<LOCK_REGIONS.length;i++) if(LOCK_REGIONS[i].id===id) return LOCK_REGIONS[i]; return null; }
function isRegionLocked(id){ return !(World.unlocked && World.unlocked[id]); }
// Is cell (tx,ty) locked (in an unopened area).
function isLockedTile(tx,ty){
  for(var i=0;i<LOCK_REGIONS.length;i++){
    var r=LOCK_REGIONS[i];
    if(isRegionLocked(r.id) && tx>=r.x0 && tx<=r.x1 && ty>=r.y0 && ty<=r.y1) return true;
  }
  return false;
}
// Browse the BORDER cells of an area (to place/remove obstacle rings)
function regionPerimeter(r, cb){
  for(var x=r.x0;x<=r.x1;x++){ cb(x,r.y0); cb(x,r.y1); }
  for(var y=r.y0+1;y<r.y1;y++){ cb(r.x0,y); cb(r.x1,y); }
}
// Delete scenery + natBlock + flower of a cell (can be used in addition to generateNature)
function clearWorldTile(tx,ty){
  if(!World.inBounds(tx,ty)) return;
  var k=World.sceneryMap[tx+','+ty];
  if(k){ delete World.sceneryMap[tx+','+ty];
    for(var i=World.scenery.length-1;i>=0;i--)
      if(World.scenery[i].tx===tx&&World.scenery[i].ty===ty) World.scenery.splice(i,1);
  }
  World.natBlock[ty][tx]=false; World.flower[ty][tx]=-1;
}
// Is the player standing close to any unlock point (Chebyshev ≤1)
function nearLockGate(){
  if(!World.lockGates) return null;
  var ptx=Player.tileX(), pty=Player.tileY();
  for(var i=0;i<World.lockGates.length;i++){ var g=World.lockGates[i];
    if(Math.abs(ptx-g.tx)<=1 && Math.abs(pty-g.ty)<=1) return g;
  }
  return null;
}
// Try unlocking an area: enough crystals → minus + dew + remove block; missing → newspaper
function tryUnlockRegion(id){
  var r=regionById(id); if(!r || !isRegionLocked(id)) return;
  var afford=(typeof FV==='undefined')||FV.canAfford(r.price);
  if(!afford){
    var have=(typeof Game!=='undefined'&&Game.crystals)?(Game.crystals|0):0;
    var need=Math.max(0, r.price-have);
    if(typeof Audio!=='undefined'&&Audio.err) Audio.err();
    if(typeof spawnFloaty==='function') spawnFloaty(Player.x, Player.y-26, 'Need '+need+' crystals ⏳ to unlock', PAL.WATER_DEEP);
    return;
  }
  if(typeof FV!=='undefined') FV.spend(r.price);
  World.unlocked[id]=true;
  // remove obstacle circle (KEEP the maze wall if the area border overlaps it)
  regionPerimeter(r, function(x,y){ if(World.sceneryMap[x+','+y]==='d_hedge') return; clearWorldTile(x,y); });
  clearWorldTile(r.gx, r.gy);                                  // Remove the unlock sign
  for(var i=World.lockGates.length-1;i>=0;i--) if(World.lockGates[i].id===id) World.lockGates.splice(i,1);
  if(typeof spawnFloaty==='function') spawnFloaty(Player.x, Player.y-30, '🔓 Unlocked '+r.name+'! (-'+r.price+'⏳)', PAL.WHEAT_GOLD);
  if(typeof spawnParticle==='function') spawnParticle(Player.x, Player.y-10, 'sparkle');
  if(typeof Minimap!=='undefined') Minimap.dirty=true;
}

/* ---- COLLISION ---- */
function tileBlocked(tx,ty){
  if(!World.inBounds(tx,ty)) return true;
  if(isLockedTile(tx,ty)) return true;   // Unlocked area = hard block
  var _tr=World.terrain[ty][tx]; if(_tr===1||_tr===4) return true;
  if(World.natBlock[ty][tx]){
    const kind=World.sceneryMap[tx+','+ty];
    if(!kind||!SCENERY_HIT[kind]) return true;
  }
  const oi=World.occ[ty][tx];
  if(oi<0) return false;
  const b=Game.buildings[oi];
  if(!b) return false;
  if(b.id==='gate') return !b.open;   // The gate is open → can go through
  if(!BUILDS[b.id].blocks) return false;
  const bottomRow=b.ty+b.fp[1]-1;
  return ty>=bottomRow;
}

// ---- HITBOX "OBJECT'S FOOT": [bw,bh] = width×height (px) of the impact block at the ORIGIN of the object,
//      code from CENTER-Bottom ALIGN cell (match sprite centered in render). Only block the root
//      trees/objects, can still walk "behind" high canopy → cozy game standard.
//      Construction with MULTIPLE CELLS (well/marketstall/tent/fountain/greenhouse/ruin) is NOT residential
//      here → the entire footprint is hard blocked (natBlock, see tileBlocked).
var SCENERY_HIT = {
  // tree — stem only
  tree:[12,9], pine:[12,9], fruit:[12,9], willow:[13,9], oak:[12,9], tspine:[10,9],
  d_deadtree:[12,9],
  // rocks, dust, roots
  bush:[16,9], rock:[16,11], stump:[15,8], pebble:[11,7],
  // Ancient stone stele & altar
  d_stele:[12,12], d_altar:[22,13],
  // ---- odd decor ----
  d_log:[18,7], d_barrel:[12,8], d_crate:[14,7], d_bench:[24,7],
  d_lantern:[8,8], d_signpost:[8,8], d_signboard:[18,7], d_mossrock:[18,8],
  d_stonefence:[22,9], d_brokenfence:[20,8], d_stonegate:[30,9],
  d_mooringpost:[8,8], d_campfire:[16,9], d_dock:[40,13],
  d_beehive:[16,10], d_scarecrow:[10,12], d_birdbath:[14,11], d_mailbox:[10,13],
  d_obelisk:[14,12], d_bluetorch:[8,10], d_brokenpillar:[16,11],
  // ---- fishing village (partially blocked; hut/lighthouse/fence/chest = completely blocked, NOT here) ----
  d_dryingrack:[22,8], d_fishbasket:[14,9],
};

function canWalk(px_,py_){
  const hw=Player.w/2;
  const pleft=px_-hw, pright=px_+hw, ptop=py_+2, pbot=py_+Player.h/2;
  const t=[[pleft,ptop],[pright,ptop],[pleft,pbot],[pright,pbot]];
  for(const [cx,cy] of t){
    const tx=Math.floor(cx/TS), ty=Math.floor(cy/TS);
    if(tileBlocked(tx,ty)) return false;
  }
  const ptx=Math.floor(px_/TS), pty=Math.floor(py_/TS);
  for(const s of World.scenery){
    if(Math.abs(s.tx-ptx)>2||Math.abs(s.ty-pty)>2) continue;
    const hit=SCENERY_HIT[s.kind]; if(!hit) continue;
    // base-box align MIDDLE-BOTTOM box (match sprite centered)
    const bw=hit[0], bh=hit[1];
    const bx=s.tx*TS+TS/2-bw/2, by2=(s.ty+1)*TS, by=by2-bh;
    if(pleft<bx+bw&&pright>bx&&ptop<by2&&pbot>by) return false;
  }
  return true;
}

/* ---- GATE: opens automatically when the player approaches, closes when away ---- */
function updateGates(dt){
  var px=Player.x, py=Player.y;
  var openDist=2.2*TS, closeDist=3.0*TS;   // there is hysteresis: opening closer, closing farther
  for(var i=0;i<Game.buildings.length;i++){
    var b=Game.buildings[i];
    if(b.id!=='gate') continue;
    var cx=b.tx*TS+TS/2, cy=b.ty*TS+TS/2;
    var d=Math.hypot(px-cx,py-cy);
    if(d<=openDist) b.open=true;
    else if(d>=closeDist) b.open=false;
    // open/closed anim (0=closed, 1=fully open)
    var target=b.open?1:0;
    b.gateAnim=(b.gateAnim===undefined)?target:b.gateAnim;
    var spd=dt*5;
    if(b.gateAnim<target) b.gateAnim=Math.min(target,b.gateAnim+spd);
    else if(b.gateAnim>target) b.gateAnim=Math.max(target,b.gateAnim-spd);
  }
}

/* ---- BUILDING OCCUPANCY ---- */
function markOccupancy(bIndex,set){
  const b=Game.buildings[bIndex]; if(!b) return;
  const [w,h]=b.fp;
  for(let yy=0;yy<h;yy++) for(let xx=0;xx<w;xx++){
    const tx=b.tx+xx, ty=b.ty+yy;
    if(World.inBounds(tx,ty)) World.occ[ty][tx]=set?bIndex:-1;
  }
}
function rebuildOccupancy(){
  for(let y=0;y<MAPH;y++) for(let x=0;x<MAPW;x++) World.occ[y][x]=-1;
  for(let i=0;i<Game.buildings.length;i++) markOccupancy(i,true);
}
function areaFree(tx,ty,w,h){
  for(let yy=0;yy<h;yy++) for(let xx=0;xx<w;xx++){
    const X=tx+xx, Y=ty+yy;
    if(!World.inBounds(X,Y)) return false;
    if(World.terrain[Y][X]!==0) return false;
    if(World.natBlock[Y][X]) return false;
    if(World.occ[Y][X]>=0) return false;
    if(World.soil[Y][X]!==0) return false;
    if(World.crop[Y][X]) return false;
  }
  return true;
}

/* ---- WORLD GEN ---- */
function placeBuilding(id,tx,ty,opts){
  const fp=BUILDS[id].fp.slice();
  const b={id,tx,ty,fp,anim:0,starter:!!(opts&&opts.starter)};
  Game.buildings.push(b);
  markOccupancy(Game.buildings.length-1,true);
  return b;
}

// Farm area (field) — avoid placing random plants here
var HOME_X1=19, HOME_Y1=1, HOME_X2=54, HOME_Y2=20;

function generateWorld(){
  World.init();
  Game.buildings=[];

  // ---- Fence surrounding 3 fields ----
  // Upper fence (y=2): 3 separate sections, ignoring path posts x=29,30 and x=40,41
  for(let x=19;x<=28;x++) placeBuilding('fence',x,2);   // area 1 left → partition 1
  for(let x=31;x<=39;x++) placeBuilding('fence',x,2);   // khu 2
  for(let x=42;x<=52;x++) placeBuilding('fence',x,2);   // khu 3
  // Lower fence (y=13): 3 separate sections, each area leaves 1 square in the middle for a GATE
  // Area 1: gate x=23 | Area 2: gate x=35 | Area 3: gate x=47
  for(let x=19;x<=28;x++){ if(x===23){ placeBuilding('gate',x,13); continue; } placeBuilding('fence',x,13); }
  for(let x=31;x<=39;x++){ if(x===35){ placeBuilding('gate',x,13); continue; } placeBuilding('fence',x,13); }
  for(let x=42;x<=52;x++){ if(x===47){ placeBuilding('gate',x,13); continue; } placeBuilding('fence',x,13); }
  // Left fence (x=19): y=3..12
  for(let y=3;y<=12;y++) placeBuilding('fence',19,y);
  // Right fence (x=52): y=3..12
  for(let y=3;y<=12;y++) placeBuilding('fence',52,y);
  // Partition of area 1-2 (x=28 right + x=31 left): y=3..12
  for(let y=3;y<=12;y++) placeBuilding('fence',28,y);
  for(let y=3;y<=12;y++) placeBuilding('fence',31,y);
  // Partition of area 2-3 (x=39 right + x=42 left): y=3..12
  for(let y=3;y<=12;y++) placeBuilding('fence',39,y);
  for(let y=3;y<=12;y++) placeBuilding('fence',42,y);

  // Vertical line separating the area: x=29.30 (zone 1↔2), x=40.41 (zone 2↔3), y=1..14
  for(var py=1;py<=14;py++){
    if(World.terrain[py][29]===0) World.terrain[py][29]=3;
    if(World.terrain[py][30]===0) World.terrain[py][30]=3;
    if(World.terrain[py][40]===0) World.terrain[py][40]=3;
    if(World.terrain[py][41]===0) World.terrain[py][41]=3;
  }

  rebuildOccupancy();
  generateNature();
}

function generateNature(){
  const occFree=(x,y)=>World.inBounds(x,y)&&World.occ[y][x]<0&&World.soil[y][x]===0&&!World.crop[y][x];
  const inFarm=(x,y)=>x>=HOME_X1&&x<=HOME_X2&&y>=HOME_Y1&&y<=HOME_Y2;
  // Empty land in the middle of the map (brown rectangle in sample image)
  const PLOT_X1=28, PLOT_Y1=21, PLOT_X2=46, PLOT_Y2=34;
  const inPlot=(x,y)=>x>=PLOT_X1&&x<=PLOT_X2&&y>=PLOT_Y1&&y<=PLOT_Y2;
  const inHouseArea=(x,y)=>inPlot(x,y);

  function setWater(x,y){
    if(!World.inBounds(x,y)) return;
    World.terrain[y][x]=1; World.natBlock[y][x]=false; World.flower[y][x]=-1;
  }
  function setLake(x,y){
    if(!World.inBounds(x,y)) return;
    World.terrain[y][x]=4; World.natBlock[y][x]=false; World.flower[y][x]=-1;
  }
  function setSand(x,y){
    if(!World.inBounds(x,y)) return;
    var t=World.terrain[y][x];
    if(t!==1&&t!==4){ World.terrain[y][x]=2; World.flower[y][x]=-1; }
  }
  function setPath(x,y){
    if(!World.inBounds(x,y)) return;
    if(World.terrain[y][x]===0) World.terrain[y][x]=3;
  }
  function addProp(kind,x,y,block){
    if(!occFree(x,y)) return;
    if(World.terrain[y][x]!==0) return;
    if(World.natBlock[y][x]) return;
    World.scenery.push({kind,tx:x,ty:y});
    World.sceneryMap[x+','+y]=kind;
    if(block) World.natBlock[y][x]=true;
    World.flower[y][x]=-1;
  }

  // ============================================================
  // RIVER left — according to TMX: x=0..13, full height except last 2 rows
  // The river is 8 tiles wide (x=0..7 water depth), sandy shore x=8..13
  // ============================================================
  // SEA on the left: x=0..7 continuous water at full height, sandy shore x=8..13
  // (NO more fords/bridges across the sea — clean sea, no land coming out)
  for(let y=0;y<MAPH-2;y++){
    for(let x=0;x<=7;x++) setWater(x,y);
    for(let x=8;x<=13;x++) setSand(x,y);
  }

  // Cattail reed along the riverbank
  for(let y=1;y<MAPH-3;y++){
    if(y>=31&&y<=37) continue;
    if(rnd2(y*13+7)<0.45) addProp('cattail',13,y,false);
    if(rnd2(y*19+3)<0.28) addProp('cattail',12,y,false);
  }

  // ============================================================
  // BIG LAKE northeast — according to TMX layer "lake": x=55..91, y=3..15
  // ============================================================
  const LAKE_X1=55, LAKE_X2=91, LAKE_Y1=3, LAKE_Y2=15;
  const LCX=(LAKE_X1+LAKE_X2)/2, LCY=(LAKE_Y1+LAKE_Y2)/2;
  const LRX=(LAKE_X2-LAKE_X1)/2, LRY=(LAKE_Y2-LAKE_Y1)/2;
  for(let y=LAKE_Y1-1;y<=LAKE_Y2+1;y++) for(let x=LAKE_X1-1;x<=LAKE_X2+1;x++){
    if(!World.inBounds(x,y)) continue;
    const d=Math.pow((x-LCX)/LRX,2)+Math.pow((y-LCY)/LRY,2);
    if(d<=1) setLake(x,y);
    else if(d<=1.25) setSand(x,y);
  }
  // Lily and cattail around the big lake
  for(let i=0;i<16;i++){
    const a=i/16*Math.PI*2;
    const cx=Math.round(LCX+Math.cos(a)*(LRX+2));
    const cy=Math.round(LCY+Math.sin(a)*(LRY+2));
    addProp('cattail',cx,cy,false);
  }
  // ============================================================
  // SMALL LAKE southeast
  // ============================================================
  const P2X=72, P2Y=50, P2RX=6, P2RY=4;
  for(let y=P2Y-P2RY-1;y<=P2Y+P2RY+1;y++) for(let x=P2X-P2RX-1;x<=P2X+P2RX+1;x++){
    if(!World.inBounds(x,y)) continue;
    const d=Math.pow((x-P2X)/P2RX,2)+Math.pow((y-P2Y)/P2RY,2);
    if(d<=1) setLake(x,y);
    else if(d<=1.4) setSand(x,y);
  }
  for(let i=0;i<12;i++){
    const a=i/12*Math.PI*2;
    addProp('cattail',Math.round(P2X+Math.cos(a)*(P2RX+1)),Math.round(P2Y+Math.sin(a)*(P2RY+2)),false);
  }

  // ============================================================
  // LAKE FOR THE BRIDGE — newly expanded eastern map (book early to get sandy shore)
  // ============================================================
  var BR_CX=107, BR_CY=46, BR_RX=9, BR_RY=5;
  for(let y=BR_CY-BR_RY-1;y<=BR_CY+BR_RY+1;y++) for(let x=BR_CX-BR_RX-1;x<=BR_CX+BR_RX+1;x++){
    if(!World.inBounds(x,y)) continue;
    const d=Math.pow((x-BR_CX)/BR_RX,2)+Math.pow((y-BR_CY)/BR_RY,2);
    if(d<=1) setLake(x,y);
    else if(d<=1.35) setSand(x,y);
  }
  for(let i=0;i<14;i++){
    const a=i/14*Math.PI*2;
    addProp('cattail',Math.round(BR_CX+Math.cos(a)*(BR_RX+1)),Math.round(BR_CY+Math.sin(a)*(BR_RY+1)),false);
  }

  // ============================================================
  // EMPTY LAND IN THE MIDDLE OF THE MAP — brown rectangle according to sample photo
  // x=28..46, y=21..34
  // ============================================================
  for(let y=PLOT_Y1;y<=PLOT_Y2;y++)
    for(let x=PLOT_X1;x<=PLOT_X2;x++) setPath(x,y);

  // ============================================================
  // PATH — according to TMX layer "Path"
  // Main horizontal line at y=20: x=14..95
  // ============================================================
  for(let x=14;x<MAPW;x++) setPath(x,20);

  // Vertical road into field 1 (x=29..30): y=3..19
  for(let y=3;y<=19;y++){ setPath(29,y); setPath(30,y); }
  // Vertical road into field 2 (x=40..41): y=3..19
  for(let y=3;y<=19;y++){ setPath(40,y); setPath(41,y); }
  // Vertical road into field 3 (x=51..52): y=3..19
  for(let y=3;y<=19;y++){ setPath(51,y); setPath(52,y); }

  // Main vertical line connecting horizontal line y=20 → port y=35 (x=28..30)
  for(let y=21;y<=35;y++){ setPath(28,y); setPath(29,y); setPath(30,y); }

  // Southern crossing at y=35: x=14..50 (port connection)
  for(let x=14;x<=50;x++) setPath(x,35);

  // Vertical line from y=20 to y=35 borders the large lake (x=52..68): around
  for(let y=21;y<=25;y++){ setPath(52,y); setPath(53,y); }
  // South lake loop: y=25..42, x=51..68
  for(let x=51;x<=68;x++) setPath(x,25);
  for(let y=26;y<=42;y++){ setPath(51,y); setPath(68,y); }
  for(let x=51;x<=68;x++) setPath(x,42);

  // Road from Ford to main road: x=14..27, y=34..35
  for(let x=14;x<=27;x++){ setPath(x,34); }

  // ============================================================
  // S1 — Shoreline autotile: all grass tiles touching the water (8 directions)
  // → into sand. Fill empty diagonal holes around the lake and sandy beach seamlessly.
  // Run AFTER setting the path (path terrain=3 is kept intact, not sanded).
  // ============================================================
  (function fillShorelines(){
    var add=[];
    for(var yy=0;yy<MAPH;yy++) for(var xx=0;xx<MAPW;xx++){
      if(World.terrain[yy][xx]!==0) continue;            // just grass
      var near=false;
      for(var oy=-1;oy<=1&&!near;oy++) for(var ox=-1;ox<=1;ox++){
        if(ox===0&&oy===0) continue;
        var nx=xx+ox, ny=yy+oy;
        if(!World.inBounds(nx,ny)) continue;
        var t=World.terrain[ny][nx];
        if(t===1||t===4){ near=true; break; }            // touch river/lake water
      }
      if(near) add.push(xx+','+yy);
    }
    for(var i=0;i<add.length;i++){
      var p=add[i].split(','), px2=+p[0], py2=+p[1];
      World.terrain[py2][px2]=2; World.flower[py2][px2]=-1; // sand
    }
  })();

  // ============================================================
  // FOREST TREES according to TMX layer "forest"
  // Thick forest east of the river (x=15..19), avoid farm and ford areas
  // ============================================================
  const riverTreeKinds=['tree','tree','willow','pine','willow'];
  for(let y=0;y<MAPH;y+=2){
    if(y>=31&&y<=38) continue; // ford blanks
    if(y>=18&&y<=22) continue; // main road space
    const x=15+(rnd2(y*3+1)*4|0);
    if(inFarm(x,y)||inHouseArea(x,y)) continue;
    addProp(riverTreeKinds[(rnd2(y*7+2)*riverTreeKinds.length)|0],x,y,true);
    if(rnd2(y*5+8)<0.55){
      const x2=16+(rnd2(y*4+3)*4|0);
      if(!inFarm(x2,y+1)&&!inHouseArea(x2,y+1))
        addProp(riverTreeKinds[(rnd2(y*9+4)*riverTreeKinds.length)|0],x2,y+1,true);
    }
  }

  // Northern forest (y=0..2) — strip of trees along the northern edge
  for(let i=0;i<50;i++){
    const x=14+(rnd2(i*2.3+11)*(MAPW-15))|0;
    const y=(rnd2(i*3.7+5)*3)|0;
    if(inFarm(x,y)) continue;
    addProp(['tree','pine','tree','fruit'][rnd2(i*5+2)*4|0],x,y,true);
  }

  // Southern forest (y=47..MAPH-1) — thickly covers the newly expanded southern area of the map
  for(let i=0;i<260;i++){
    const x=14+(rnd2(i*1.9+19)*(MAPW-15))|0;
    const y=47+(rnd2(i*2.7+13)*(MAPH-47))|0;
    if(y>=MAPH) continue;
    const d2x=(x-P2X)*(x-P2X)/P2RX/P2RX+(y-P2Y)*(y-P2Y)/P2RY/P2RY;
    if(d2x<2.5) continue; // Avoid small lakes
    addProp(['tree','tree','pine','fruit','willow','bush'][rnd2(i*4+7)*6|0],x,y,true);
  }

  // Forest around the big lake
  for(let i=0;i<60;i++){
    const a=i/60*Math.PI*2;
    const r=LRX+3+(rnd2(i*2.1+3)*5|0);
    const x=Math.round(LCX+Math.cos(a)*r);
    const y=Math.round(LCY+Math.sin(a)*r);
    if(!World.inBounds(x,y)) continue;
    if(World.terrain[y][x]!==0) continue;
    addProp(['tree','tree','willow','fruit','pine'][rnd2(i*3+5)*5|0],x,y,true);
  }

  // Eastern forest (x=70..95), avoid large and small lakes
  for(let i=0;i<120;i++){
    const x=70+(rnd2(i*3.1+9)*(MAPW-70))|0;
    const y=(rnd2(i*2.1+17)*MAPH)|0;
    if(x>=MAPW||y>=MAPH) continue;
    const dLk=Math.pow((x-LCX)/LRX,2)+Math.pow((y-LCY)/LRY,2);
    if(dLk<2) continue;
    const dSm=(x-P2X)*(x-P2X)/P2RX/P2RX+(y-P2Y)*(y-P2Y)/P2RY/P2RY;
    if(dSm<2) continue;
    addProp(['tree','tree','tree','pine','fruit','willow'][rnd2(i*6+3)*6|0],x,y,true);
  }

  // Sparse trees in the middle area (avoid farm areas, roads, lakes)
  for(let i=0;i<80;i++){
    const x=20+(rnd2(i*1.7+31)*(MAPW-35))|0;
    const y=22+(rnd2(i*2.3+41)*(MAPH-30))|0;
    if(inFarm(x,y)||inHouseArea(x,y)) continue;
    if(World.terrain[y][x]!==0) continue;
    if(rnd2(i*3+1)<0.55) continue; // dilute
    const dLk=Math.pow((x-LCX)/LRX,2)+Math.pow((y-LCY)/LRY,2);
    if(dLk<2) continue;
    addProp(['tree','pine','fruit','willow','bush'][rnd2(i*5+2)*5|0],x,y,true);
  }

  // ============================================================
  // ROCKS & BUSHES
  // ============================================================
  // Rocks along the riverbank (x=14)
  for(let i=0;i<18;i++){
    const y=(rnd2(i*4.1+3)*MAPH)|0;
    if(y>=31&&y<=37) continue;
    addProp('rock',14,y,true);
  }
  // Scattered stones
  for(let i=0;i<60;i++){
    const x=14+(rnd2(i*3.1+1)*(MAPW-15))|0;
    const y=(rnd2(i*5.7+2)*MAPH)|0;
    if(inFarm(x,y)||inHouseArea(x,y)) continue;
    if(World.terrain[y][x]!==0) continue;
    addProp(rnd2(i*2+1)<0.55?'rock':'pebble',x,y,rnd2(i*2+1)<0.55);
  }
  // Bushes in clusters
  for(let c=0;c<25;c++){
    const bx=14+(rnd2(c*9.3+5)*(MAPW-15))|0;
    const by=(rnd2(c*4.1+6)*MAPH)|0;
    if(inFarm(bx,by)||inHouseArea(bx,by)) continue;
    const n=2+(rnd2(c)*4|0);
    for(let k=0;k<n;k++){
      const bxk=bx+((rnd2(c*7+k)*4|0)-2);
      const byk=by+((rnd2(c*11+k)*4|0)-2);
      if(!inFarm(bxk,byk)&&!inHouseArea(bxk,byk)&&World.inBounds(bxk,byk)&&World.terrain[byk][bxk]===0)
        addProp('bush',bxk,byk,true);
    }
  }

  // Stump — a mark of a forest that has been cut down
  for(let i=0;i<16;i++){
    const x=14+(rnd2(i*13+71)*(MAPW-15))|0;
    const y=(rnd2(i*7+19)*MAPH)|0;
    if(inFarm(x,y)||inHouseArea(x,y)) continue;
    if(World.terrain[y][x]!==0) continue;
    addProp('stump',x,y,true);
  }

  // ============================================================
  // FOREST TREES BY TILESET — oak + tspine spread at the edge of the map
  // North edge (y=0..3), south edge (y=60..63), east edge (x=92..95)
  // Avoid left rivers (x<14), farm areas, and waterways
  // ============================================================

  // North edge: y=0..3, x=14..95
  for(var ri=0;ri<90;ri++){
    var rx2=(14+(rnd2(ri*3.3+101)*(MAPW-14)))|0;
    var ry2=(rnd2(ri*5.1+77)*4)|0;
    if(!World.inBounds(rx2,ry2)||World.terrain[ry2][rx2]!==0) continue;
    if(inFarm(rx2,ry2)) continue;
    addProp(rnd2(ri*7+11)<0.55?'oak':'tspine',rx2,ry2,true);
  }

  // Southern edge: y=MAPH-4..MAPH-1, x=14..MAPW-1
  for(var ri=0;ri<120;ri++){
    var rx2=(14+(rnd2(ri*2.7+203)*(MAPW-14)))|0;
    var ry2=((MAPH-4)+(rnd2(ri*4.3+57)*4))|0;
    if(!World.inBounds(rx2,ry2)||World.terrain[ry2][rx2]!==0) continue;
    addProp(rnd2(ri*9+31)<0.55?'oak':'tspine',rx2,ry2,true);
  }

  // Eastern edge: x=MAPW-4..MAPW-1, y=0..MAPH-1
  for(var ri=0;ri<90;ri++){
    var rx2=((MAPW-4)+(rnd2(ri*6.1+37)*4))|0;
    var ry2=(rnd2(ri*3.9+19)*MAPH)|0;
    if(!World.inBounds(rx2,ry2)||World.terrain[ry2][rx2]!==0) continue;
    addProp(rnd2(ri*5+17)<0.5?'oak':'tspine',rx2,ry2,true);
  }

  // Add more oak/tspine clusters along the edge near the river (x=14..16, avoid ford)
  for(var ri=0;ri<30;ri++){
    var ry2=(rnd2(ri*8.3+91)*MAPH)|0;
    if(ry2>=29&&ry2<=39) continue;
    if(!World.inBounds(14,ry2)||World.terrain[ry2][14]!==0) continue;
    addProp(rnd2(ri*4+61)<0.5?'oak':'tspine',14,ry2,true);
  }

  // ============================================================
  // DECOR & COMPOSITION WORKS
  // ============================================================
  // Set odd decor — allowed on roads (path terrain=3), not just grass
  function addDecor(kind,x,y,block,allowPath,overWater){
    if(!World.inBounds(x,y)) return false;
    if(World.sceneryMap[x+','+y]) return false;
    if(World.occ[y][x]>=0) return false;
    if(World.soil[y][x]!==0||World.crop[y][x]) return false;
    var t=World.terrain[y][x];
    if(!overWater){
      if(t===1||t===4) return false;          // Do not place on water
      if(t===3&&!allowPath) return false;      // Default out of the way
    }
    World.scenery.push({kind:kind,tx:x,ty:y});
    World.sceneryMap[x+','+y]=kind;
    if(block) World.natBlock[y][x]=true;
    World.flower[y][x]=-1;
    return true;
  }
  // Clear props in the footprint area so the building doesn't overlap
  function clearFootprint(x,y,w,h){
    for(var yy=y;yy<y+h;yy++) for(var xx=x;xx<x+w;xx++){
      if(!World.inBounds(xx,yy)) continue;
      var k=World.sceneryMap[xx+','+yy];
      if(k){
        delete World.sceneryMap[xx+','+yy];
        for(var si=World.scenery.length-1;si>=0;si--)
          if(World.scenery[si].tx===xx&&World.scenery[si].ty===yy) World.scenery.splice(si,1);
      }
      World.natBlock[yy][xx]=false;
    }
  }
  // Place fixed objects: clear tiles first then place (priority over scatter)
  function forceDecor(kind,x,y,block,allowPath,overWater){
    if(World.inBounds(x,y)){
      var k=World.sceneryMap[x+','+y];
      if(k){
        delete World.sceneryMap[x+','+y];
        for(var si=World.scenery.length-1;si>=0;si--)
          if(World.scenery[si].tx===x&&World.scenery[si].ty===y) World.scenery.splice(si,1);
      }
      World.natBlock[y][x]=false;
    }
    return addDecor(kind,x,y,block,allowPath,overWater);
  }
  // Place large structures: anchor at (x,y), block footprint w×h tile in bottom row
  function placeStruct(kind,x,y,fpw,fph){
    if(!World.inBounds(x,y)) return false;
    clearFootprint(x,y,fpw,fph);
    World.scenery.push({kind:kind,tx:x,ty:y});
    World.sceneryMap[x+','+y]=kind;
    for(var yy=y;yy<y+fph;yy++) for(var xx=x;xx<x+fpw;xx++){
      if(World.inBounds(xx,yy)){ World.natBlock[yy][xx]=true; World.flower[yy][xx]=-1; }
    }
    return true;
  }

  // ---- SMALL SQUARE (well + chair + lamp + board) next to the house ----
  // Safety grass strip: x=47..50 (between plot edge x=46 and lake loop x=51), y=21..28
  placeStruct('d_well',48,23,2,1);
  forceDecor('d_bench',47,26,true);
  forceDecor('d_lantern',47,22,true);
  forceDecor('d_lantern',50,24,true);
  forceDecor('d_signboard',49,27,true);
  forceDecor('d_flower_red',50,27,false);
  forceDecor('d_flower_yellow',50,22,false);
  forceDecor('d_flower_blue',47,28,false);

  // ---- MARKET COUNTER (3 tiles) south of the field, next to the road ----
  placeStruct('d_marketstall',33,38,3,1);
  forceDecor('d_barrel',32,39,true);
  forceDecor('d_crate',37,39,true);
  forceDecor('d_crate',37,37,true);
  forceDecor('d_signpost',31,40,true);
  forceDecor('d_flower_red',36,40,false);

  // ---- CAMPING AREA (tent + fire + sitting log) — MOVE to the southeast (avoid the 45×30 flower garden) ----
  placeStruct('d_tent',80,62,2,1);
  forceDecor('d_campfire',83,64,true);
  forceDecor('d_log',82,65,true);
  forceDecor('d_log',85,66,true);
  forceDecor('d_log',83,61,true);
  forceDecor('d_mossrock',86,63,true);

  // ---- BOAT Wharf (wooden floor + boat + poles) next to a small lake ----
  // small lake: P2X=72,P2Y=50,RX=6,RY=4 → south shore y≈55
  forceDecor('d_dock',69,55,true);
  forceDecor('d_mooringpost',66,55,true);
  forceDecor('d_mooringpost',72,55,true);
  forceDecor('d_boat',71,51,false,false,true);   // floating on the lake surface
  forceDecor('d_boat',74,49,false,false,true);

  // ---- STONE FENCE + GATE around the square ----
  for(var fi=44;fi<=53;fi++){ if(fi===48||fi===49) continue; forceDecor('d_stonefence',fi,29,true,true); }
  forceDecor('d_stonegate',48,29,true,true);

  // ---- STREET LIGHTS along main road y=20 ----
  for(var li=0;li<8;li++){
    var lx=22+li*9;
    forceDecor('d_lantern',lx,19,true);
  }

  // ---- NEW CONSTRUCTION ----
  // Fountain — courtyard in the middle of a large lake
  placeStruct('d_fountain',58,31,2,1);
  forceDecor('d_birdbath',62,33,true);
  forceDecor('d_flower_purple',57,34,false);
  forceDecor('d_flower_yellow',61,30,false);
  // Greenhouse — southwest of the field (~4 tiles large)
  placeStruct('d_greenhouse',20,24,4,1);
  // Scarecrow — among the fields
  forceDecor('d_scarecrow',24,7,true);
  forceDecor('d_scarecrow',46,7,true);
  // Beehive — near the flower field
  forceDecor('d_beehive',35,42,true);
  forceDecor('d_beehive',74,68,true);   // move out of the new flower garden area
  // Pergola — pass-through gate (not blocking) on the entrance to the yard
  forceDecor('d_trellis',54,26,false,true);
  forceDecor('d_trellis',47,31,false);
  // Mailbox — next to house & street
  forceDecor('d_mailbox',46,19,true);
  forceDecor('d_mailbox',31,33,true);

  // ============================================================
  // NEW TERRAIN — cobble(5), deck(6), mud(7), bridge(8)
  // ============================================================
  function setTer(x,y,v){ if(World.inBounds(x,y)){ World.terrain[y][x]=v; World.flower[y][x]=-1; } }
  // Cobblestone — square yard (around the well) + fountain yard
  for(var cy=22;cy<=28;cy++) for(var cx=47;cx<=50;cx++) if(World.terrain[cy][cx]===0) setTer(cx,cy,5);
  for(var cy=29;cy<=35;cy++) for(var cx=56;cx<=63;cx++) if(World.terrain[cy][cx]===0) setTer(cx,cy,5);
  // Wooden deck — around marina + campsite
  for(var cy=54;cy<=56;cy++) for(var cx=67;cx<=72;cx++) if(World.terrain[cy][cx]===0) setTer(cx,cy,6);
  for(var cy=52;cy<=56;cy++) for(var cx=58;cx<=63;cx++) if(World.terrain[cy][cx]===0) setTer(cx,cy,6);
  // Mud — small patches of sand/grass next to the water
  for(var mi=0;mi<44;mi++){
    var mx=14+(rnd2(mi*5.7+501)*(MAPW-15))|0, my=(rnd2(mi*3.1+233)*MAPH)|0;
    if(!World.inBounds(mx,my)) continue;
    var mt=World.terrain[my][mx]; if(mt!==2&&mt!==0) continue;
    var nearW=false;
    for(var oy=-1;oy<=1&&!nearW;oy++) for(var ox=-1;ox<=1;ox++){
      var nx=mx+ox, ny=my+oy;
      if(World.inBounds(nx,ny)&&(World.terrain[ny][nx]===1||World.terrain[ny][nx]===4)) nearW=true;
    }
    if(nearW&&rnd2(mi*2+7)<0.5) setTer(mx,my,7);
  }

  // ============================================================
  // THICK FLOWER CARP (meadow) + TALL GRASS (tallgrass) in clumps
  // ============================================================
  var meadowSpots=[[60,48],[36,50],[80,40],[24,52],[74,30]];
  for(var ms=0;ms<meadowSpots.length;ms++){
    var mcx=meadowSpots[ms][0], mcy=meadowSpots[ms][1];
    for(var mk=0;mk<16;mk++){
      var fx=mcx+((rnd2(ms*9+mk)*8)|0)-4, fy=mcy+((rnd2(ms*5+mk*3)*8)|0)-4;
      if(World.inBounds(fx,fy)&&World.terrain[fy][fx]===0&&!inFarm(fx,fy)&&!inHouseArea(fx,fy))
        addDecor(['d_flower_red','d_flower_blue','d_flower_yellow','d_flower_purple'][(rnd2(ms*7+mk*2)*4)|0],fx,fy,false);
    }
  }
  for(var tg=0;tg<9;tg++){
    var tcx=14+(rnd2(tg*13+71)*(MAPW-16))|0, tcy=(rnd2(tg*7+29)*MAPH)|0;
    for(var tk=0;tk<11;tk++){
      var gx=tcx+((rnd2(tg*4+tk)*6)|0)-3, gy=tcy+((rnd2(tg*6+tk*2)*6)|0)-3;
      if(World.inBounds(gx,gy)&&World.terrain[gy][gx]===0&&!inFarm(gx,gy)&&!inHouseArea(gx,gy))
        addDecor('tallgrass',gx,gy,false);
    }
  }

  // ---- Mossy Stones & Wood Logs spread across the forest ----
  for(var di=0;di<26;di++){
    var dx=14+(rnd2(di*5.3+211)*(MAPW-15))|0;
    var dy=(rnd2(di*7.7+97)*MAPH)|0;
    if(inFarm(dx,dy)||inHouseArea(dx,dy)) continue;
    if(World.terrain[dy][dx]!==0) continue;
    addDecor(rnd2(di*3+5)<0.5?'d_mossrock':'d_log',dx,dy,true);
  }

  // ---- Small Puddle of Water spread with soil ----
  for(var di=0;di<18;di++){
    var dx=14+(rnd2(di*4.1+303)*(MAPW-15))|0;
    var dy=(rnd2(di*6.3+131)*MAPH)|0;
    if(inFarm(dx,dy)||inHouseArea(dx,dy)) continue;
    if(World.terrain[dy][dx]!==0) continue;
    addDecor('d_puddle',dx,dy,false);
  }

  // ---- MULTI-COLOR FLOWERS scattered across the meadow ----
  var flowerKinds=['d_flower_red','d_flower_blue','d_flower_yellow','d_flower_purple'];
  for(var di=0;di<140;di++){
    var dx=14+(rnd2(di*2.9+401)*(MAPW-15))|0;
    var dy=(rnd2(di*3.3+167)*MAPH)|0;
    if(inFarm(dx,dy)||inHouseArea(dx,dy)) continue;
    if(World.terrain[dy][dx]!==0) continue;
    addDecor(flowerKinds[(rnd2(di*5+7)*4)|0],dx,dy,false);
  }

  // ============================================================
  // GROWING GRASS, MUSHROOM, DL NEAR THE HOUSE
  // ============================================================
  const groundKinds=['fern','mushroom','tallgrass','tallgrass','clover','tallgrass'];
  for(let i=0;i<220;i++){
    const x=14+(rnd2(i*2.13+8)*(MAPW-15))|0;
    const y=(rnd2(i*3.77+17)*MAPH)|0;
    if(inFarm(x,y)&&rnd2(i)<0.7) continue;
    if(inHouseArea(x,y)) continue;
    if(World.terrain[y][x]!==0) continue;
    addProp(groundKinds[(rnd2(i*9+4)*groundKinds.length)|0],x,y,false);
  }

  // Flowers on the ground
  for(let i=0;i<250;i++){
    const x=(rnd2(i*2.9+11)*MAPW)|0;
    const y=(rnd2(i*6.1+13)*MAPH)|0;
    if(!World.inBounds(x,y)) continue;
    if(World.terrain[y][x]!==0) continue;
    if(x<=13) continue;
    if(World.occ[y][x]>=0||World.natBlock[y][x]) continue;
    if(World.flower[y][x]>=0||World.soil[y][x]!==0) continue;
    World.flower[y][x]=(rnd2(i)*4|0);
  }

  // ============================================================
  // ★★★ NEW CONSTRUCTION (expanded east/south area of the map) ★★★
  // ============================================================
  // Clear 1 box (scenery + flower + natBlock) to place clean buildings
  function clearTile(tx,ty){
    if(!World.inBounds(tx,ty)) return;
    var k=World.sceneryMap[tx+','+ty];
    if(k){ delete World.sceneryMap[tx+','+ty];
      for(var si=World.scenery.length-1;si>=0;si--)
        if(World.scenery[si].tx===tx&&World.scenery[si].ty===ty) World.scenery.splice(si,1);
    }
    World.natBlock[ty][tx]=false; World.flower[ty][tx]=-1;
  }

  // ---- 1) WOODEN BRIDGE ACROSS THE LAKE (BR_CX,BR_CY) ----
  // 3-panel wide bridge deck across the lake (terrain 8 = walkable)
  for(var brx=BR_CX-BR_RX;brx<=BR_CX+BR_RX;brx++)
    for(var bry=BR_CY-1;bry<=BR_CY+1;bry++){ clearTile(brx,bry); setTer(brx,bry,8); }
  // The path connecting both ends of the bridge to the ground
  for(var apx=BR_CX-BR_RX-4;apx<BR_CX-BR_RX;apx++){ clearTile(apx,BR_CY); setPath(apx,BR_CY); setPath(apx,BR_CY+1); }
  for(var apx2=BR_CX+BR_RX+1;apx2<=BR_CX+BR_RX+4;apx2++){ clearTile(apx2,BR_CY); setPath(apx2,BR_CY); setPath(apx2,BR_CY+1); }
  // Railings on both edges of the bridge (full-tile piles connected, NOT blocking — walking on the floor)
  for(var bpx=BR_CX-BR_RX;bpx<=BR_CX+BR_RX;bpx++){
    forceDecor('d_bridgepost',bpx,BR_CY-1,false,true);
    forceDecor('d_bridgepost',bpx,BR_CY+1,false,true);
  }
  // metadata for parabolic rainbow effect (rendered using bridgeLift) — 12px top in the middle of the bridge
  Game.bridge={x0:BR_CX-BR_RX, x1:BR_CX+BR_RX, xc:BR_CX, half:BR_RX, y0:BR_CY-1, y1:BR_CY+1, peak:12};
  // DECORATE 2 BRIDGE HEADS: lanterns on stakes + flower pots + reed bushes
  forceDecor('d_lantern',BR_CX-BR_RX-1,BR_CY-1,true,true);
  forceDecor('d_lantern',BR_CX+BR_RX+1,BR_CY-1,true,true);
  forceDecor('d_lantern',BR_CX-BR_RX-1,BR_CY+1,true,true);
  forceDecor('d_lantern',BR_CX+BR_RX+1,BR_CY+1,true,true);
  forceDecor('d_flower_red',   BR_CX-BR_RX-2,BR_CY,  false,true);
  forceDecor('d_flower_yellow',BR_CX+BR_RX+2,BR_CY,  false,true);
  forceDecor('cattail',BR_CX-BR_RX-2,BR_CY-2,false,true);
  forceDecor('cattail',BR_CX+BR_RX+2,BR_CY+2,false,true);
  if(typeof Minimap!=='undefined') Minimap.dirty=true;

  // ---- 2) EXPANDED ANCIENT STONE TEMPLE AREA: BEER ROUND + GREEN FIRE ALTAR ----
  var SC_CX=110, SC_CY=74, SC_R=8;
  // LARGE round stone courtyard (cobble) in the middle
  for(var scy=SC_CY-SC_R-1;scy<=SC_CY+SC_R+1;scy++) for(var scx=SC_CX-SC_R-1;scx<=SC_CX+SC_R+1;scx++){
    if(!World.inBounds(scx,scy)) continue;
    var dC=(scx-SC_CX)*(scx-SC_CX)+(scy-SC_CY)*(scy-SC_CY);
    if(dC<=SC_R*SC_R){ clearTile(scx,scy); if(World.terrain[scy][scx]===0) setTer(scx,scy,5); }
  }
  // Stone path leading to the temple (from the west): x=98..101, y=74
  for(var pax=98;pax<=SC_CX-SC_R;pax++){ if(World.inBounds(pax,SC_CY)&&World.terrain[SC_CY][pax]===0) setTer(pax,SC_CY,5); }

  // CLEAR STONE BEER ROUND (8 beers, radius 4)
  for(var sti=0;sti<8;sti++){
    var saa=sti/8*Math.PI*2;
    forceDecor('d_stele',Math.round(SC_CX+Math.cos(saa)*4),Math.round(SC_CY+Math.sin(saa)*4),true,true);
  }
  // Stonehenge-style: alternating obelisk / broken column, radius 7
  var outer=['d_obelisk','d_brokenpillar','d_obelisk','d_brokenpillar','d_obelisk','d_brokenpillar','d_obelisk','d_brokenpillar','d_obelisk','d_brokenpillar','d_obelisk','d_brokenpillar'];
  for(var oi2=0;oi2<12;oi2++){
    var oaa=oi2/12*Math.PI*2;
    var oxx=Math.round(SC_CX+Math.cos(oaa)*7), oyy=Math.round(SC_CY+Math.sin(oaa)*7);
    forceDecor(outer[oi2],oxx,oyy,true,true);
  }
  // BLUE FLAMES along the entrance + 4 corners of the temple
  forceDecor('d_bluetorch',100,73,true,true); forceDecor('d_bluetorch',100,75,true,true);
  forceDecor('d_bluetorch',SC_CX-3,SC_CY-3,true,true); forceDecor('d_bluetorch',SC_CX+3,SC_CY-3,true,true);
  forceDecor('d_bluetorch',SC_CX-3,SC_CY+3,true,true); forceDecor('d_bluetorch',SC_CX+3,SC_CY+3,true,true);

  // Stone altar + blue fire in the MIDDLE
  forceDecor('d_altar',SC_CX,SC_CY,true,true);
  // Side altars on both sides
  forceDecor('d_altar',SC_CX-6,SC_CY,true,true);
  forceDecor('d_altar',SC_CX+6,SC_CY,true,true);

  // Surrounding moss, mushrooms, and ancient dead trees create a mysterious atmosphere
  forceDecor('d_mossrock',SC_CX-6,SC_CY+5,true,true); forceDecor('d_mossrock',SC_CX+6,SC_CY-5,true,true);
  forceDecor('d_mossrock',SC_CX+7,SC_CY+4,true,true);
  forceDecor('mushroom',SC_CX+5,SC_CY-6,false,true); forceDecor('mushroom',SC_CX-7,SC_CY-4,false,true);
  forceDecor('mushroom',SC_CX-5,SC_CY+7,false,true); forceDecor('mushroom',SC_CX+8,SC_CY+1,false,true);
  forceDecor('d_deadtree',SC_CX+9,SC_CY+6,true,true); forceDecor('d_deadtree',SC_CX-9,SC_CY-6,true,true);
  forceDecor('d_deadtree',SC_CX-9,SC_CY+7,true,true); forceDecor('d_deadtree',SC_CX+9,SC_CY-7,true,true);
  forceDecor('fern',SC_CX-8,SC_CY+2,false,true); forceDecor('fern',SC_CX+8,SC_CY-2,false,true);

  // ---- 3) Abandoned VILLAGE (southeast map) — cluster of many ruined and abandoned houses ----
  var RU_X=98, RU_Y=85;
  // Cracked dirt trail (mud=7) through the village + branches to each house
  for(var mvx=89;mvx<=116;mvx++){ if(World.inBounds(mvx,86)&&World.terrain[86][mvx]===0) setTer(mvx,86,7); }
  for(var mvy=82;mvy<=90;mvy++){ if(World.inBounds(102,mvy)&&World.terrain[mvy][102]===0) setTer(102,mvy,7); }
  for(var mvx2=91;mvx2<=96;mvx2++){ if(World.inBounds(mvx2,82)&&World.terrain[82][mvx2]===0) setTer(mvx2,82,7); }
  for(var mvx3=106;mvx3<=113;mvx3++){ if(World.inBounds(mvx3,89)&&World.terrain[89][mvx3]===0) setTer(mvx3,89,7); }

  // === 5 dilapidated houses arranged unevenly like a village ===
  placeStruct('d_ruin', 96, 85, 3, 1);    // Big central house
  placeStruct('d_ruin2',90, 82, 2, 1);    // Northwest small house
  placeStruct('d_ruin2',108,84, 2, 1);    // small crowded house
  placeStruct('d_ruin', 104,89, 3, 1);    // large male house (skewed)
  placeStruct('d_ruin3',92, 89, 2, 1);    // southwest ruins
  placeStruct('d_ruin3',112,88, 2, 1);    // south-east ruins

  // === Broken fences scattered around the village (sparse, not closed) ===
  var bf=[[88,84],[88,85],[89,87],[94,82],[100,82],[101,83],[107,82],[111,83],
          [113,86],[114,87],[90,90],[95,91],[99,91],[106,91],[110,90],[88,88]];
  for(var bi2=0;bi2<bf.length;bi2++) forceDecor('d_brokenfence',bf[bi2][0],bf[bi2][1],true,true);

  // === dead trees & rotten roots scattered everywhere (creating a feeling of death) ===
  var dts=[[89,81],[94,80],[101,80],[109,81],[115,84],[116,88],[91,92],[103,92],[112,91],[87,86]];
  for(var di=0;di<dts.length;di++) forceDecor('d_deadtree',dts[di][0],dts[di][1],true,true);
  forceDecor('stump',93,84,true,true); forceDecor('stump',106,86,true,true);
  forceDecor('stump',99,88,true,true); forceDecor('stump',110,85,true,true);

  // === rotten wood, mossy rocks, broken barrels/baskets, puddles, overgrown weeds ===
  var logs=[[90,86],[100,84],[107,87],[113,85],[95,88]];
  for(var li2=0;li2<logs.length;li2++) forceDecor('d_log',logs[li2][0],logs[li2][1],true,true);
  forceDecor('d_mossrock',94,87,true,true); forceDecor('d_mossrock',105,82,true,true);
  forceDecor('d_mossrock',111,90,true,true); forceDecor('d_mossrock',88,90,true,true);
  forceDecor('d_barrel',97,82,true,true); forceDecor('d_crate',108,82,true,true);
  forceDecor('d_crate',91,87,true,true);  forceDecor('d_barrel',114,89,true,true);
  forceDecor('d_puddle',99,86,false,true); forceDecor('d_puddle',104,87,false,true);
  forceDecor('d_puddle',110,87,false,true);
  // Weeds, ferns, and mushrooms grow everywhere
  var weeds=['tallgrass','tallgrass','fern','tallgrass','mushroom','fern','tallgrass','mushroom','fern','tallgrass'];
  var wpos=[[92,87],[98,83],[103,84],[109,88],[95,90],[107,90],[101,89],[113,87],[90,88],[105,85]];
  for(var wi2=0;wi2<wpos.length;wi2++) forceDecor(weeds[wi2],wpos[wi2][0],wpos[wi2][1],false,true);
  forceDecor('bush',96,82,true,true); forceDecor('bush',106,91,true,true); forceDecor('bush',115,86,true,true);
  // abandoned well + dilapidated sign at the village entrance
  placeStruct('d_well',114,82,2,1);
  forceDecor('d_signpost',89,86,true,true);

  // ============================================================
  // ★★★ COASTAL FISHING VILLAGE (southwest coast, bordering the sea) ★★★
  // ============================================================
  (function placeFishingVillage(){
    var VX1=8, VX2=25, VY1=60, VY2=82;
    // sandy beach + random tree removal in village area (water retention)
    for(var vy=VY1;vy<=VY2;vy++) for(var vx=VX1;vx<=VX2;vx++){
      if(!World.inBounds(vx,vy)) continue;
      var t=World.terrain[vy][vx];
      if(t===1||t===4) continue;
      clearTile(vx,vy);
      if(t===0) setSand(vx,vy);
    }
    // lighthouse — landmark north of the village
    placeStruct('d_lighthouse',10,62,2,1);
    // 5 fishing huts
    placeStruct('d_fishhut', 15,66,2,1);
    placeStruct('d_fishhut2',20,64,2,1);
    placeStruct('d_fishhut3',14,72,2,1);
    placeStruct('d_fishhut', 21,71,2,1);
    placeStruct('d_fishhut2',17,78,2,1);
    // dock + 2 boats (floating on the sea) + tie poles
    forceDecor('d_dock',11,74,true,true,true);
    forceDecor('d_boat',6,72,false,false,true);
    forceDecor('d_boat',5,77,false,false,true);
    forceDecor('d_mooringpost',9,73,true,true);
    forceDecor('d_mooringpost',9,76,true,true);
    // Fish drying racks, nets, baskets, barrels
    forceDecor('d_dryingrack',18,69,true);
    forceDecor('d_dryingrack',23,74,true);
    forceDecor('d_fishnet',17,75,false);
    forceDecor('d_fishnet',22,67,false);
    forceDecor('d_fishbasket',16,70,true);
    forceDecor('d_fishbasket',20,73,true);
    forceDecor('d_fishbasket',13,68,true);
    forceDecor('d_barrel',23,66,true);
    forceDecor('d_crate',13,76,true);
    forceDecor('d_crate',24,70,true);
    // campfire + sitting wood (village gathering place)
    forceDecor('d_campfire',19,75,true);
    forceDecor('d_log',18,76,true);
    forceDecor('d_log',20,76,true);
    // coastal highlight
    forceDecor('d_signpost',12,67,true);
    forceDecor('bush',24,78,true);
    forceDecor('d_flower_white',22,79,false);
    forceDecor('d_flower_blue',13,79,false);
    forceDecor('cattail',8,64,false,true,false);
    forceDecor('cattail',8,80,false,true,false);
  })();

  // ============================================================
  // ★★★ SUPER WIDE FLOWER GARDEN + LABYRINTH (tam-nam map) ★★★
  // 13×13 maze (≈12×12) verified BFS with maze-gen.js (reachable)
  // ============================================================
  (function placeFlowerMaze(){
    var MAZE=[
      [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],
      [1,0,1,0,0,0,0,0,0,0,0,0,0,0,0,0,1,0,0,0,1,0,0,0,0,0,0,0,1,0,1],
      [1,0,1,1,1,1,1,1,1,1,1,1,1,0,1,0,1,0,1,0,1,0,1,0,1,1,1,0,1,0,1],
      [1,0,0,0,0,0,0,0,1,0,0,0,0,0,1,0,1,0,1,0,0,0,1,0,1,0,1,0,1,0,1],
      [1,1,1,1,1,1,1,0,1,0,1,1,1,0,1,1,1,0,1,1,1,1,1,0,1,0,1,0,1,0,1],
      [1,0,0,0,0,0,1,0,1,0,1,0,0,0,1,0,0,0,1,0,0,0,1,0,1,0,0,0,0,0,1],
      [1,0,1,1,1,1,1,0,1,0,1,1,1,1,1,0,1,1,1,0,1,1,1,0,1,1,1,1,1,0,1],
      [1,0,0,0,0,0,0,0,1,0,0,0,0,0,0,0,1,0,0,0,1,0,0,0,1,0,0,0,1,0,1],
      [1,0,1,1,1,1,1,1,1,0,1,1,1,1,1,1,1,1,1,0,1,0,1,0,1,0,1,0,1,1,1],
      [1,0,1,0,0,0,0,0,1,0,0,0,0,0,0,0,0,0,1,0,1,0,1,0,1,0,1,0,0,0,1],
      [1,0,1,1,1,1,1,0,1,1,1,1,1,0,0,0,0,0,1,0,1,0,1,0,1,0,1,1,1,0,1],
      [1,0,1,0,0,0,1,0,1,0,0,0,0,0,0,0,0,0,0,0,1,0,1,0,1,0,1,0,0,0,1],
      [1,0,1,0,1,0,1,0,1,0,1,1,1,1,1,0,1,1,1,0,1,0,1,1,1,0,1,0,1,1,1],
      [1,0,0,0,1,0,1,0,0,0,1,0,0,0,0,0,1,0,0,0,1,0,1,0,0,0,1,0,0,0,1],
      [1,1,1,1,1,0,1,0,1,1,1,1,1,0,1,1,1,0,1,1,1,0,1,0,1,1,1,1,1,0,1],
      [1,0,1,0,0,0,1,0,0,0,0,0,1,0,1,0,0,0,0,0,1,0,0,0,1,0,0,0,0,0,1],
      [1,0,1,0,1,1,1,1,1,1,1,0,1,0,1,1,1,1,1,1,1,1,1,1,1,0,1,1,1,1,1],
      [1,0,1,0,0,0,0,0,0,0,1,0,0,0,1,0,0,0,1,0,0,0,0,0,1,0,0,0,0,0,1],
      [1,0,1,1,1,1,1,1,1,0,1,1,1,1,1,0,1,0,1,0,1,1,1,0,1,1,1,1,1,0,1],
      [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,0,0,0,1,0,0,0,0,0,0,0,0,0,1],
      [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,0,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1]
    ];
    var MH=MAZE.length, MW=MAZE[0].length;   // 21 × 31
    var MX0=28, MY0=54;                       // top-left corner (tile) → center (43,64)
    var CX=MX0+(MW>>1), CY=MY0+(MH>>1);       // center = (43,64) → chest
    var GX1=21, GX2=65, GY1=49, GY2=78;       // GARDEN FRAME 45×30
    World.mazeBounds={x0:MX0, y0:MY0, x1:MX0+MW-1, y1:MY0+MH-1};   // for fog + deceleration

    // 1) CLEAN the garden area (remove scattered plants/flowers) → clean flower fields
    for(var gy=GY1;gy<=GY2;gy++) for(var gx=GX1;gx<=GX2;gx++){
      if(!World.inBounds(gx,gy)) continue;
      if(World.terrain[gy][gx]!==0) continue;
      clearTile(gx,gy);
    }

    // 2) STRETCH FLOWERS OF 8 COLORS - thick close to the maze, gradually thinning out, undulating outer borders (organic)
    var COLORS=['red','orange','yellow','green','blue','purple','pink','white'];
    var DMAX=9, ROUT=21;                       // thick in the rim ~9 cells around the labyrinth
    // Chebyshev distance from cell to edge of the maze (≥1 when outside)
    function distToMaze(x,y){
      var dx=Math.max(MX0-x, 0, x-(MX0+MW-1));
      var dy=Math.max(MY0-y, 0, y-(MY0+MH-1));
      return Math.max(dx,dy);
    }
    for(var fy=GY1;fy<=GY2;fy++) for(var fx=GX1;fx<=GX2;fx++){
      if(!World.inBounds(fx,fy)) continue;
      if(fx>=MX0&&fx<MX0+MW&&fy>=MY0&&fy<MY0+MH) continue;     // Leave the maze block alone
      if(World.terrain[fy][fx]!==0) continue;
      if(World.natBlock[fy][fx]||World.occ[fy][fx]>=0) continue;
      var d=distToMaze(fx,fy); if(d<1||d>DMAX) continue;        // just in the rim around the maze
      var ddx=fx-CX, ddy=fy-CY, r=Math.sqrt(ddx*ddx+ddy*ddy), ang=Math.atan2(ddy,ddx);
      // Organic OUTER COMPOUND: cutting radius fluctuates according to the angle (undulating and retracting)
      var routEff=ROUT + 2.6*Math.sin(ang*6+1.3) + 1.8*Math.sin(ang*11+0.4);
      if(r>routEff) continue;
      var p=0.9*(1-(d-1)/DMAX)+0.08;                            // thick close to the fence, thin outside
      if(rnd2(fx*12.7+fy*4.3)>=p) continue;
      var sec=Math.floor(((ang+Math.PI)/(Math.PI*2))*8)%8;
      forceDecor('d_flower_'+COLORS[sec],fx,fy,false);
    }

    // 3) BUILDING A LABYRINTH: wall=fence (hard block), path=paved with light stone
    for(var ry=0;ry<MH;ry++) for(var rx=0;rx<MW;rx++){
      var tx=MX0+rx, ty=MY0+ry;
      if(!World.inBounds(tx,ty)) continue;
      clearTile(tx,ty);
      if(MAZE[ry][rx]===1){ setTer(tx,ty,0); forceDecor('d_hedge',tx,ty,true,true); }
      else setTer(tx,ty,5);
    }

    // 4) CHEST in the center + paved path leading to the gate (bottom, middle column = CX)
    forceDecor('d_chest',CX,CY,true,true);
    World.chest={tx:CX, ty:CY};
    for(var gly=MY0+MH; gly<=MY0+MH+2; gly++){
      if(World.inBounds(CX,gly)){ clearTile(CX,gly); setTer(CX,gly,5); }
    }
  })();

  // ============================================================
  // ★★★ LOCKED AREAS — obstacle circle + unlock sign (unlocked areas) ★★★
  // ============================================================
  (function placeLockRegions(){
    var forestK=['tree','pine','oak','bush','tree'];
    var reefK=['rock','d_mossrock','rock','cattail'];
    for(var i=0;i<LOCK_REGIONS.length;i++){
      var r=LOCK_REGIONS[i];
      if(World.unlocked[r.id]) continue;                 // opened → ignored
      var n={v:0};
      regionPerimeter(r, function(x,y){
        n.v++;
        if(!World.inBounds(x,y)) return;
        if(World.sceneryMap[x+','+y]==='d_hedge') return;   // Hold the maze wall (don't push it with a tree)
        var t=World.terrain[y][x];
        if(r.ring==='reef'){
          if(t===1||t===4){ forceDecor((n.v%2)?'cattail':'rock', x,y, (n.v%2)?false:true, true, true); }
          else forceDecor(reefK[n.v%reefK.length], x,y, true, true);
        } else {
          if(t===1||t===4) return;                       // Do not grow plants in water
          forceDecor(forestK[n.v%forestK.length], x,y, true, true);
        }
      });
      // Unlock sign at the gate (outside rect, central map direction)
      clearTile(r.gx, r.gy);
      forceDecor('d_signpost', r.gx, r.gy, true, true);
      World.lockGates.push({id:r.id, tx:r.gx, ty:r.gy});
    }
  })();
}
