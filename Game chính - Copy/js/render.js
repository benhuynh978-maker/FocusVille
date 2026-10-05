/* ============================================================
   RENDER — Canvas render: ground, buildings, player, scenery,
             puddles, rain, weather effects, UI overlays
   ============================================================ */

var canvas=document.getElementById('game');
var ctx=canvas.getContext('2d');
ctx.imageSmoothingEnabled=false;

/* ---- Vegetation sway helpers ---- */
// Returns the shaking angle (radians) for a tile/scenery at (tx,ty) at time now
// seed causes each tree to shake out of phase
function windSway(tx, ty, now, amplitude){
  var seed=(tx*7+ty*13)&0xff;
  var phase=seed*0.0245; // 0..2π each tile is different
  // Basic turbulence: slow + small sine
  var base=Math.sin(now*0.9+phase)*0.55+Math.sin(now*1.7+phase*1.3)*0.25;
  // gust multiplies amplitude when there is strong wind
  var gust=0;
  if(Game.gustActive){
    var gp=Math.min(1,Game.gustLife/0.4); // fade in 0.4s
    var gf=Game.gustLife>1.4?Math.max(0,(2.2-Game.gustLife)/0.8):1; // fade out at the end
    gust=gp*gf*Math.sin(now*3+phase)*0.7;
  }
  return (base+gust)*amplitude;
}

// Draw a sprite with sway around the origin (pivotX, pivotY calculated from the top-left corner of the sprite)
function drawSway(spr, sx, sy, pivotX, pivotY, angle){
  if(Math.abs(angle)<0.002){ ctx.drawImage(spr,sx,sy); return; }
  ctx.save();
  ctx.translate(sx+pivotX, sy+pivotY);
  ctx.rotate(angle);
  ctx.drawImage(spr,-pivotX,-pivotY);
  ctx.restore();
}

// Choose tile variations according to position (deterministic) → avoid identical repetitions
function tileVar(x,y,n){
  var h=((Math.sin(x*12.9898+y*78.233)*43758.5453)%1+1)%1;
  return (h*n)|0;
}

// Draw 1 sprite TS×TS rotating around the center of the tile (rot: 0/PI/2/PI/3PI/2)
function drawRot(spr,sx,sy,rot){
  if(!spr) return;
  if(rot===0){ ctx.drawImage(spr,sx,sy); return; }
  ctx.save(); ctx.translate(sx+TS/2,sy+TS/2); ctx.rotate(rot); ctx.drawImage(spr,-TS/2,-TS/2); ctx.restore();
}

// S3 — grass + foam transition border around road(3)/sand(2), rounded corners
var HALFPI=Math.PI/2, PI=Math.PI, PI15=Math.PI*1.5;
function ntAt(nx,ny){ return World.inBounds(nx,ny)?World.terrain[ny][nx]:-1; }
function drawTerrainEdges(x,y,sx,sy,tt){
  var N=ntAt(x,y-1),S=ntAt(x,y+1),E=ntAt(x+1,y),W=ntAt(x-1,y);
  var eg=SPR['edgeGrass'], cg=SPR['cornerGrass'], ew=SPR['edgeWater'];
  // grass border (neighbor is grass=0)
  if(N===0) drawRot(eg,sx,sy,0);
  if(E===0) drawRot(eg,sx,sy,HALFPI);
  if(S===0) drawRot(eg,sx,sy,PI);
  if(W===0) drawRot(eg,sx,sy,PI15);
  // convex grass corner (2 adjacent sides are grass)
  if(W===0&&N===0) drawRot(cg,sx,sy,0);
  if(N===0&&E===0) drawRot(cg,sx,sy,HALFPI);
  if(E===0&&S===0) drawRot(cg,sx,sy,PI);
  if(S===0&&W===0) drawRot(cg,sx,sy,PI15);
  // foam: only sand touching water (1|4)
  if(tt===2){
    if(N===1||N===4) drawRot(ew,sx,sy,0);
    if(E===1||E===4) drawRot(ew,sx,sy,HALFPI);
    if(S===1||S===4) drawRot(ew,sx,sy,PI);
    if(W===1||W===4) drawRot(ew,sx,sy,PI15);
  }
}

// Get the disturbance offset x (pixels) for 1 tile
function disturbOff(tx, ty){
  if(!Game.disturbMap) return 0;
  var d=Game.disturbMap[tx+','+ty];
  if(!d) return 0;
  return d.dx * d.power * 2.5;
}

// PARABOL RAINBOW: lift (px) at world-x=wx, row ty. 2 ends=0, MIDDLE highest.
// Used on bridge decks, railings, and all entities (player/pet/critter) while on the bridge.
function bridgeLift(wx, ty){
  var b=Game.bridge; if(!b) return 0;
  if(ty<b.y0||ty>b.y1) return 0;
  var t=(wx-(b.xc+0.5)*TS)/((b.half+0.5)*TS);
  if(t<-1||t>1) return 0;
  return b.peak*(1-t*t);
}
// Does column x have bridge piers? Each 3 cells has a pair of piers, including both ends of the bridge
function isBridgePost(x){
  var b=Game.bridge; if(!b) return false;
  return ((x-b.x0)%3===0)||(x===b.x1);
}
// Draw a vertical wooden pillar (light left, dark right) height h px at (px, topY)
function drawBridgePillar(px, topY, h){
  var OL=PAL.OUTLINE, WD=PAL.WOOD, HI=PAL.WOOD_HI, MID=PAL.WOOD_MID, DK=PAL.WOOD_DARK;
  ctx.fillStyle=OL;  ctx.fillRect(px-1,topY,6,h);
  ctx.fillStyle=WD;  ctx.fillRect(px,topY,4,h);
  ctx.fillStyle=HI;  ctx.fillRect(px,topY,1,h);
  ctx.fillStyle=MID; ctx.fillRect(px+1,topY,1,h);
  ctx.fillStyle=DK;  ctx.fillRect(px+3,topY,1,h);
}

function render(){
  ctx.imageSmoothingEnabled=false;
  ctx.fillStyle=PAL.SKY_DEEP; ctx.fillRect(0,0,VW,VH);

  const camX=Math.round(Cam.x), camY=Math.round(Cam.y);
  const t0x=Math.floor(camX/TS), t0y=Math.floor(camY/TS);
  const t1x=Math.min(MAPW-1,t0x+Math.ceil(VW/TS)+1);
  const t1y=Math.min(MAPH-1,t0y+Math.ceil(VH/TS)+1);

  // LAYER 1: ground
  const now=performance.now();
  const lakeFrame=Math.floor(now/600)%4;
  // wvX: world coords pixel position, -999 = inactive
  var wvX=Game.waveX||-999; // note: waveX=0 is rare, using ||-999 is acceptable
  if(typeof Game.waveX==='undefined') wvX=-999;
  else if(Game.waveX>=0) wvX=Game.waveX;

  for(let y=Math.max(0,t0y);y<=t1y;y++){
    for(let x=Math.max(0,t0x);x<=t1x;x++){
      const sx=x*TS-camX, sy=y*TS-camY;
      const tr=World.terrain[y][x];
      if(tr===1){
        // River water — 1 static tile, separate waves drawn below
        ctx.drawImage(SPR['waterBase'],sx,sy);
      }
      else if(tr===4) ctx.drawImage(SPR['lake'+lakeFrame],sx,sy);
      else if(tr===2){
        // uniform sand background
        var sv=SPR['sand_v'];
        ctx.drawImage(sv?sv[tileVar(x,y,sv.length)]:SPR['sand'],sx,sy);
        // beach (left bank): only x=8,9,10 wet/wave — leave x=11,12,13 always dry
        var isBeach=World.inBounds(0,y)&&World.terrain[y][0]===1&&x>=8&&x<=10;
        if(isBeach){
          // humidity by EACH Cell (wet after the wave passes) + fades away from the water's edge
          var colWet=(Game.shoreWetCol&&Game.shoreWetCol[x])||0;
          var wet=colWet*Math.max(0,1-(x-8)/2);
          if(wet>0.03){ ctx.globalAlpha=Math.min(0.8,wet); ctx.drawImage(SPR['wetSand'],sx,sy); ctx.globalAlpha=1; }
          // The water waves overflow (according to waveX — overflow and then BACK gradually)
          if(wvX>=0){
            var cover=wvX-x*TS;
            if(cover>0){
              var fw=Math.max(0,Math.min(TS,Math.round(cover)));
              ctx.save(); ctx.beginPath(); ctx.rect(sx,sy,fw,TS); ctx.clip();
              ctx.drawImage(SPR['waterBase'],sx,sy); ctx.restore();
            }
          }
        }
        drawTerrainEdges(x,y,sx,sy,2);
      }
      else if(tr===3){
        var pv=SPR['path_v'];
        ctx.drawImage(pv?pv[tileVar(x,y,pv.length)]:SPR['path'],sx,sy);
        drawTerrainEdges(x,y,sx,sy,3);
      }
      else if(tr===5){ ctx.drawImage(SPR['cobble'],sx,sy); drawTerrainEdges(x,y,sx,sy,5); }
      else if(tr===6){ ctx.drawImage(SPR['deck'],sx,sy); }
      else if(tr===7){ ctx.drawImage(SPR['mud'],sx,sy); drawTerrainEdges(x,y,sx,sy,7); }
      else if(tr===8){
        // RAINBOW: exposed water underneath + supporting pillars + parabolic raised floor
        ctx.drawImage(SPR['lake'+lakeFrame],sx,sy);
        var blift=bridgeLift(x*TS+TS/2,y);
        var bgB=Game.bridge;
        if(bgB&&y===bgB.y1&&blift>0){
          // ---- SOUTH ROW (visible side): exposed bridge under water + pillars + beams ----
          // 1) spherical shadow falling into the water (blurred, creating depth) — NOT covered
          ctx.fillStyle='rgba(30,40,55,0.22)';
          ctx.fillRect(sx,sy+TS-blift+3,TS,Math.max(0,blift-3));
          // 2) Thin HORIZONTAL BEAM just below the edge of the floor (belly board) — only ~4px, water still visible below
          ctx.fillStyle=PAL.WOOD_DARK; ctx.fillRect(sx,sy+TS-blift,TS,4);
          ctx.fillStyle=PAL.WOOD;      ctx.fillRect(sx,sy+TS-blift+1,TS,1);
          ctx.fillStyle='rgba(40,28,18,0.30)'; ctx.fillRect(sx,sy+TS-blift+4,TS,1);
          // 3) SUPPORTING PILLARS: a pair of pillars in every 3 cells (including 2 bridge ends) — high = blift there
          if(isBridgePost(x)){
            // left pillar + right pillar in the box, standing from the water surface to the bottom of the beam
            var postTop=sy+TS-blift+4, postBot=sy+TS, postH=postBot-postTop;
            if(postH>2){
              drawBridgePillar(sx+2, postTop, postH);
              drawBridgePillar(sx+TS-6, postTop, postH);
              // Cross brace between 2 pillars (X-brace) for stability
              ctx.strokeStyle='rgba(70,50,32,0.55)'; ctx.lineWidth=1;
              ctx.beginPath();
              ctx.moveTo(sx+4,postTop+2); ctx.lineTo(sx+TS-4,postBot-1);
              ctx.moveTo(sx+TS-4,postTop+2); ctx.lineTo(sx+4,postBot-1);
              ctx.stroke();
              // Water ripples around the base of the pillar
              ctx.fillStyle='rgba(220,240,236,0.40)';
              ctx.fillRect(sx+1,postBot-2,7,1); ctx.fillRect(sx+TS-7,postBot-2,7,1);
            }
          }
        }
        ctx.drawImage(SPR['bridge'],sx,sy-blift);
      }
      else {
        var gv=World.grass[y][x];
        ctx.drawImage(SPR['grass'+gv],sx,sy);
        // overlay blade with wind sway — pivot at the bottom of the tile
        var gAngle=windSway(x,y,now/1000,0.045);
        var gDist=disturbOff(x,y);
        var gTotal=gAngle+gDist*0.03;
        if(Math.abs(gTotal)>0.003){
          ctx.save();
          ctx.translate(sx+8,sy+TS);
          ctx.rotate(gTotal);
          ctx.drawImage(SPR['grassOv'+gv],-8,-TS);
          ctx.restore();
        } else {
          ctx.drawImage(SPR['grassOv'+gv],sx,sy);
        }
        if(World.flower[y][x]>=0&&World.soil[y][x]===0&&World.occ[y][x]<0){
          // flower: choose frame according to wind + disturbance
          // windSway returns -amp..+amp, map to frame 0-3
          var fVal=windSway(x,y,now/1000,1.0); // -1..+1
          var fDist=disturbOff(x,y);           // -2.5..+2.5 px
          var fCombined=fVal+fDist*0.5;
          // frame: 1=left, 0/2=straight, 3=right
          var fFr;
          if(fCombined<-0.35) fFr=1;
          else if(fCombined>0.35) fFr=3;
          else fFr= (Math.floor(now/600)%2)===0 ? 0 : 2;
          var fSprs=SPR['flower'+World.flower[y][x]];
          ctx.drawImage(fSprs[fFr],sx,sy);
        }
      }
    }
  }

  // Wave stripe: a world-space wave strip running across the entire river + shore
  // All Y rows are in sync — not out of phase
  if(wvX>=0&&wvX<WAVE_REACH+4){
    var wvTX=Math.floor(wvX/TS);
    var wvSX=Math.round(wvX-camX);
    for(var wy=Math.max(0,t0y);wy<=t1y;wy++){
      // Only draw in rows with real rivers (x=0 is water terrain=1)
      if(!World.inBounds(0,wy)||World.terrain[wy][0]!==1) continue;
      var wvSY=wy*TS-camY;
      // slight ripple with Y + time → wave line is not completely straight
      var wob=Math.round(Math.sin(wy*0.85+(Game.waveClock||0)*3.0)*1.5);
      if(!World.inBounds(wvTX,wy)) continue;
      var wvTr=World.terrain[wy][wvTX];
      if(wvTr===1){
        ctx.drawImage(SPR['riverWave'],wvSX-3+wob,wvSY);
      } else if(wvTr===2&&wvTX>=8&&wvTX<=10){
        ctx.drawImage(SPR['shoreWave'],wvSX-3+wob,wvSY);
      }
    }
  }

  // puddles (stagnant water after rain)
  drawPuddles(camX,camY,t0x,t0y,t1x,t1y);
  // fish swimming underwater
  drawFishes(camX,camY);

  // LAYER 2: tilled soil & crops
  for(let y=Math.max(0,t0y);y<=t1y;y++){
    for(let x=Math.max(0,t0x);x<=t1x;x++){
      const sx=x*TS-camX, sy=y*TS-camY;
      const s=World.soil[y][x];
      if(s===1) ctx.drawImage(SPR['soil'],sx,sy);
      else if(s===2) ctx.drawImage(SPR['soilwet'],sx,sy);
      const cr=World.crop[y][x];
      if(cr){
        let oy=0;
        if(cr.stage>=3) oy=Math.round(Math.sin(cr.bob)*1);
        // Crops in stages 2-3 shake gently with the wind
        if(cr.stage>=2){
          var cAngle=windSway(x,y,now/1000,0.05)+disturbOff(x,y)*0.035;
          if(Math.abs(cAngle)>0.001){
            ctx.save();
            ctx.translate(sx+8, sy+TS-2);
            ctx.rotate(cAngle);
            ctx.drawImage(SPR['crop_'+cr.id][cr.stage],-8,-(TS-2)+oy);
            ctx.restore();
          } else {
            ctx.drawImage(SPR['crop_'+cr.id][cr.stage],sx,sy+oy-2);
          }
        } else {
          ctx.drawImage(SPR['crop_'+cr.id][cr.stage],sx,sy+oy-2);
        }
      }
    }
  }

  // paths
  for(const b of Game.buildings){
    if(b.id==='path'){ const sx=b.tx*TS-camX, sy=b.ty*TS-camY; ctx.drawImage(SPR['path'],sx,sy); }
  }

  // y-sorted drawables
  const drawables=[];
  for(let i=0;i<Game.buildings.length;i++){
    const b=Game.buildings[i];
    if(b.id==='path') continue;
    if(b.id==='fence') continue;
    if(b.id==='gate') continue;
    drawables.push({type:'building',b,y:(b.ty+b.fp[1])*TS-5});
  }
  for(const b of Game.buildings){
    if(b.id==='fence') drawables.push({type:'fence',b,y:(b.ty+1)*TS-8});
    else if(b.id==='gate') drawables.push({type:'gate',b,y:(b.ty+1)*TS-8});
  }
  for(const s of World.scenery){
    if(s.kind==='lily') continue;
    if(s.tx<t0x-2||s.tx>t1x+2||s.ty<t0y-2||s.ty>t1y+2) continue;
    drawables.push({type:'scenery',s,y:(s.ty+1)*TS-2});
  }
  for(const s of Game.deadStumps){
    if(s.tx<t0x-1||s.tx>t1x+1||s.ty<t0y-1||s.ty>t1y+1) continue;
    drawables.push({type:'stump',s,y:(s.ty+1)*TS});
  }
  for(const g of Game.growingTrees){
    if(g.tx<t0x-1||g.tx>t1x+1||g.ty<t0y-1||g.ty>t1y+1) continue;
    drawables.push({type:'sapling',g,y:(g.ty+1)*TS-4});
  }
  drawables.push({type:'player',y:Player.y+4});
  for(const p of Game.pets) drawables.push({type:'pet',p,y:p.y+4});
  if(typeof critters!=='undefined') for(const c of critters){
    if(c.x<Cam.x-60||c.x>Cam.x+VW+60||c.y<Cam.y-60||c.y>Cam.y+VH+60) continue;
    drawables.push({type:'critter',c,y:c.y});
  }
  drawables.sort((a,b)=>a.y-b.y);

  // Directional shadows (under things, on the ground)
  drawCastShadows(camX,camY,t0x,t0y,t1x,t1y);

  for(const d of drawables){
    if(d.type==='building') drawBuilding(d.b,camX,camY);
    else if(d.type==='fence') drawFence(d.b,camX,camY);
    else if(d.type==='gate') drawGate(d.b,camX,camY);
    else if(d.type==='scenery') drawScenery(d.s,camX,camY);
    else if(d.type==='stump') drawDeadStump(d.s,camX,camY);
    else if(d.type==='sapling') drawSapling(d.g,camX,camY);
    else if(d.type==='player') drawPlayer(camX,camY);
    else if(d.type==='pet') drawPet(d.p,camX,camY);
    else if(d.type==='critter') drawCritter(d.c,camX,camY);
  }

  // fishing buoy + line + bite indicator (top world layer)
  drawFishing(camX,camY);

  // faced tile highlight
  if(!Game.buildMode){
    const ft=Player.facedTile();
    if(World.inBounds(ft.x,ft.y)){
      const sx=ft.x*TS-camX, sy=ft.y*TS-camY;
      ctx.fillStyle='rgba(247,243,230,0.18)'; ctx.fillRect(sx,sy,TS,TS);
      ctx.strokeStyle='rgba(155,130,104,0.5)'; ctx.lineWidth=1;
      ctx.strokeRect(sx+0.5,sy+0.5,TS-1,TS-1);
    }
  }

  if(Game.buildMode&&(Game.buildSel||Game.demolishMode)) drawGhost(camX,camY);

  drawParticles(camX,camY);
  drawCloudShadows(camX,camY);
  drawRain(camX,camY);
  drawFloaties(camX,camY);
  drawFrogs(camX,camY);
  drawBugs(camX,camY);

  // Scene lighting: day-time color + night light + depth vignette
  applySceneLighting(dayTint());

  // The weather overlay is darker due to clouds and rain
  const wtint=Weather.tint();
  if(wtint){ ctx.globalAlpha=wtint.alpha; ctx.fillStyle=wtint.color; ctx.fillRect(0,0,VW,VH); ctx.globalAlpha=1; }

  // WHITE FOG covers areas that are NOT unlocked
  drawLockedFog(camX,camY);
  // LABYRINTH FOG: limits visibility when the character is in the core of the maze
  drawMazeFog(camX,camY);

  drawPetBubbles(camX,camY);

  // minimap (separate HTML canvas, not tinted)
  if(typeof Minimap!=='undefined') Minimap.draw();
}

/* ---- WHITE FOG covers UNLOCKED areas (with name + price) ---- */
function drawLockedFog(camX,camY){
  if(typeof LOCK_REGIONS==='undefined') return;
  var now=performance.now()/1000;
  for(var i=0;i<LOCK_REGIONS.length;i++){
    var r=LOCK_REGIONS[i];
    if(!isRegionLocked(r.id)) continue;
    var sx=r.x0*TS-camX, sy=r.y0*TS-camY;
    var w=(r.x1-r.x0+1)*TS, h=(r.y1-r.y0+1)*TS;
    if(sx>VW||sy>VH||sx+w<0||sy+h<0) continue;             // off screen
    // white mist (slight ripples over time)
    var a=0.80+0.05*Math.sin(now*1.3+i);
    ctx.fillStyle='rgba(244,248,250,'+a+')'; ctx.fillRect(sx,sy,w,h);
    ctx.fillStyle='rgba(214,226,232,0.5)'; ctx.fillRect(sx,sy,w,3); ctx.fillRect(sx,sy+h-3,w,3);
    ctx.fillRect(sx,sy,3,h); ctx.fillRect(sx+w-3,sy,3,h);
    // label 🔒 name — price (in the center of the area, or clipped in the screen)
    var lx=Math.max(60,Math.min(VW-60, sx+w/2));
    var ly=Math.max(20,Math.min(VH-20, sy+h/2));
    ctx.fillStyle='#5f5346'; ctx.font='bold 11px sans-serif'; ctx.textAlign='center';
    ctx.fillText('🔒 '+r.name, lx, ly-6);
    ctx.fillStyle='#3a7e58'; ctx.fillText(r.price+' ⏳  (tới biển + E để mở)', lx, ly+9);
    ctx.textAlign='left';
  }
}

/* ---- FOGS OF THE LABYRINTH (fog of war): dark vignette around the character, only in the core of the maze ---- */
function drawMazeFog(camX,camY){
  if(!World.mazeBounds) return;
  var mb=World.mazeBounds, ptx=Player.tileX(), pty=Player.tileY();
  if(ptx<mb.x0-1||ptx>mb.x1+1||pty<mb.y0-1||pty>mb.y1+1) return;   // only when in/near the maze
  var px=Player.x-camX, py=Player.y-camY-8;
  var inner=46, outer=152;
  var g=ctx.createRadialGradient(px,py,inner,px,py,outer);
  g.addColorStop(0,   'rgba(18,26,28,0)');
  g.addColorStop(0.55,'rgba(18,26,28,0.55)');
  g.addColorStop(1,   'rgba(12,18,20,0.92)');
  ctx.fillStyle=g; ctx.fillRect(0,0,VW,VH);
}

/* ---- puddles ---- */
function drawPuddles(camX,camY,t0x,t0y,t1x,t1y){
  for(const p of World.puddles){
    if(p.tx<t0x||p.tx>t1x||p.ty<t0y||p.ty>t1y) continue;
    const sx=p.tx*TS-camX, sy=p.ty*TS-camY;
    ctx.globalAlpha=p.depth*0.6;
    ctx.fillStyle=PAL.WATER_PALE;
    ctx.beginPath();
    ctx.ellipse(sx+TS/2,sy+TS*0.7,TS*0.45*p.depth+2,TS*0.2*p.depth+1,0,0,Math.PI*2);
    ctx.fill();
    ctx.globalAlpha=p.depth*0.3;
    ctx.fillStyle=PAL.WATER_HI;
    ctx.beginPath();
    ctx.ellipse(sx+TS/2-2,sy+TS*0.65,3,1.5,0,0,Math.PI*2);
    ctx.fill();
    ctx.globalAlpha=1;
  }
}

/* ---- rain drops ---- */
function drawRain(camX,camY){
  if(Weather.drops.length===0) return;
  ctx.save();
  for(const d of Weather.drops){
    const sx=d.x-camX, sy=d.y-camY;
    ctx.globalAlpha=d.alpha*(Weather.intensity);
    ctx.strokeStyle='rgba(168,203,199,0.8)';
    ctx.lineWidth=1;
    ctx.beginPath();
    ctx.moveTo(sx,sy);
    ctx.lineTo(sx+d.vx*0.03,sy+d.len);
    ctx.stroke();
  }
  ctx.globalAlpha=1;
  ctx.restore();
}

/* ---- buildings ---- */
function drawBuilding(b,camX,camY){
  const id=b.id;
  let spr=SPR['b_'+id];
  let sx=b.tx*TS-camX, sy=b.ty*TS-camY;
  if(id==='treeb') sy=(b.ty+1)*TS-camY-SPR['b_treeb'].height;
  const totalStages=BUILDS[id]?(BUILDS[id].stages||1):1;
  const isBuilding=(b.buildStage!==undefined)&&(b.buildStage<totalStages);
  const prog=buildProgress(b);
  if(BUILDS[id].fp[0]>=2){
    ctx.fillStyle=PAL.SHADOW;
    ctx.beginPath();
    ctx.ellipse(b.tx*TS+(b.fp[0]*TS)/2-camX,(b.ty+b.fp[1])*TS-camY-1,b.fp[0]*TS*0.4,5,0,0,Math.PI*2);
    ctx.fill();
  }
  let scale=1;
  if(b.anim>0) scale=1+Math.sin(b.anim*Math.PI)*0.12;
  const w=spr.width, h=spr.height;
  if(isBuilding&&prog<1){
    const clipH=Math.ceil(h*prog), clipY=h-clipH;
    ctx.globalAlpha=0.55+0.45*prog;
    ctx.drawImage(spr,0,clipY,w,clipH,sx,sy+clipY,w,clipH);
    ctx.globalAlpha=1;
    ctx.strokeStyle=PAL.WOOD; ctx.lineWidth=1; ctx.setLineDash([3,2]);
    ctx.strokeRect(sx,sy,b.fp[0]*TS,b.fp[1]*TS); ctx.setLineDash([]);
    if(b._buildActive){
      const bw=b.fp[0]*TS-4, bh=4;
      const bx=sx+2, by=sy+b.fp[1]*TS-8;
      ctx.fillStyle='rgba(107,93,82,0.4)'; ctx.fillRect(bx,by,bw,bh);
      ctx.fillStyle=PAL.WHEAT_GOLD;
      ctx.fillRect(bx,by,Math.round(bw*Math.min(1,(b.buildTimer||0)/(BUILDS[id].timePerStage||8))),bh);
    }
    const stageName=BUILD_STAGES[Math.min((b.buildStage||0),BUILD_STAGES.length-1)];
    ctx.fillStyle=PAL.UI_TEXT; ctx.font='bold 7px monospace'; ctx.textAlign='center';
    ctx.fillText(stageName,sx+b.fp[0]*TS/2,sy+b.fp[1]*TS+8); ctx.textAlign='left';
    return;
  }
  ctx.globalAlpha=1;
  if(scale!==1){
    const cx=sx+w/2, cy=sy+h;
    ctx.save(); ctx.translate(cx,cy); ctx.scale(scale,scale); ctx.translate(-cx,-cy);
    ctx.drawImage(spr,sx,sy); ctx.restore();
  } else {
    ctx.drawImage(spr,sx,sy);
  }
  if(id==='windmill'){
    const bcx=sx+spr.width/2, bcy=sy+14;
    ctx.save(); ctx.translate(bcx,bcy); ctx.rotate(Game.windAngle||0);
    ctx.drawImage(SPR['windmill_blade'],-20,-20); ctx.restore();
  }
}

function drawFence(b,camX,camY){
  var sx=b.tx*TS-camX, sy=b.ty*TS-camY;
  var L=fenceAt(b.tx-1,b.ty), R=fenceAt(b.tx+1,b.ty);
  var U=fenceAt(b.tx,b.ty-1), D=fenceAt(b.tx,b.ty+1);
  var WOOD=PAL.WOOD,HI=PAL.WOOD_HI,MID=PAL.WOOD_MID,DK=PAL.WOOD_DARK,OL=PAL.OUTLINE;
  // thin shadow under the fence
  ctx.fillStyle='rgba(50,38,25,0.16)'; ctx.fillRect(sx+3,sy+18,15,2);
  // HORIZONTAL bar connects full-tile to next cell (closed circuit)
  if(L||R){
    var x0=L?sx-1:sx+7, x1=R?sx+TS+1:sx+14, w=x1-x0;
    ctx.fillStyle=OL;  ctx.fillRect(x0,sy+5,w,4);
    ctx.fillStyle=WOOD;ctx.fillRect(x0,sy+6,w,2);
    ctx.fillStyle=HI;  ctx.fillRect(x0,sy+6,w,1);
    ctx.fillStyle=DK;  ctx.fillRect(x0,sy+8,w,1);
    ctx.fillStyle=OL;  ctx.fillRect(x0,sy+11,w,4);
    ctx.fillStyle=WOOD;ctx.fillRect(x0,sy+12,w,2);
    ctx.fillStyle=HI;  ctx.fillRect(x0,sy+12,w,1);
    ctx.fillStyle=DK;  ctx.fillRect(x0,sy+14,w,1);
  }
  // VERTICAL bar connecting full-tile (vertical fence)
  if(U||D){
    var y0=U?sy-1:sy+7, y1=D?sy+TS+1:sy+14, h=y1-y0;
    ctx.fillStyle=OL;  ctx.fillRect(sx+6,y0,4,h);
    ctx.fillStyle=WOOD;ctx.fillRect(sx+7,y0,2,h);
    ctx.fillStyle=HI;  ctx.fillRect(sx+7,y0,1,h);
    ctx.fillStyle=DK;  ctx.fillRect(sx+9,y0,1,h);
    ctx.fillStyle=OL;  ctx.fillRect(sx+12,y0,4,h);
    ctx.fillStyle=WOOD;ctx.fillRect(sx+13,y0,2,h);
    ctx.fillStyle=HI;  ctx.fillRect(sx+13,y0,1,h);
    ctx.fillStyle=DK;  ctx.fillRect(sx+15,y0,1,h);
  }
  // 3D PILOT in the middle (top) — bright left side, dark right side, with tip
  var px0=sx+7;
  ctx.fillStyle=OL;  ctx.fillRect(px0-1,sy+1,7,19);
  ctx.fillStyle=WOOD;ctx.fillRect(px0,sy+2,5,17);
  ctx.fillStyle=HI;  ctx.fillRect(px0,sy+2,2,17);
  ctx.fillStyle=MID; ctx.fillRect(px0+2,sy+2,2,17);
  ctx.fillStyle=DK;  ctx.fillRect(px0+4,sy+2,1,17);
  ctx.fillStyle=OL;  ctx.fillRect(px0-1,sy,7,2);
  ctx.fillStyle=HI;  ctx.fillRect(px0,sy+1,5,1);
}
function fenceAt(tx,ty){
  if(!World.inBounds(tx,ty)) return false;
  const oi=World.occ[ty][tx]; if(oi<0) return false;
  var bb=Game.buildings[oi];
  return bb&&(bb.id==='fence'||bb.id==='gate');
}

// Horizontal FENCE GATE: 2 pillars on both sides + 2 wooden doors slightly open according to gateAnim (0=closed, 1=open)
function drawGate(b,camX,camY){
  var sx=b.tx*TS-camX, sy=b.ty*TS-camY;
  var WOOD=PAL.WOOD,HI=PAL.WOOD_HI,MID=PAL.WOOD_MID,DK=PAL.WOOD_DARK,OL=PAL.OUTLINE;
  var t=(b.gateAnim===undefined)?(b.open?1:0):b.gateAnim;  // 0..1 degree opening
  // thin shadow under the gate
  ctx.fillStyle='rgba(50,38,25,0.16)'; ctx.fillRect(sx+2,sy+18,18,2);

  // ---- 2 PILLARS on both sides (fixed) ----
  function post(px){
    ctx.fillStyle=OL;  ctx.fillRect(px-1,sy+1,7,19);
    ctx.fillStyle=WOOD;ctx.fillRect(px,sy+2,5,17);
    ctx.fillStyle=HI;  ctx.fillRect(px,sy+2,2,17);
    ctx.fillStyle=MID; ctx.fillRect(px+2,sy+2,2,17);
    ctx.fillStyle=DK;  ctx.fillRect(px+4,sy+2,1,17);
    ctx.fillStyle=OL;  ctx.fillRect(px-1,sy,7,2);
    ctx.fillStyle=HI;  ctx.fillRect(px,sy+1,5,1);
  }
  post(sx-2);          // left pillar
  post(sx+TS-4);       // right pillar

  // ---- 2 DOORS: hinged at 2 posts, free ends meet in the middle when closed ----
  var hingeL=sx+3, hingeR=sx+TS-3, mid=sx+TS/2;
  var leafLen=(mid-hingeL);          // Wing length when closed
  var openShift=t*(leafLen-1);       // The wings retract towards the cylinder when opened
  function leaf(hinge,dir){           // dir=+1 left wing (opens to the left), -1 right wing
    var tip=hinge+dir*(leafLen-openShift);
    var x0=Math.min(hinge,tip), x1=Math.max(hinge,tip), w=x1-x0;
    if(w<1) return;
    // 2 thanh ngang
    ctx.fillStyle=OL;  ctx.fillRect(x0,sy+6,w,3);
    ctx.fillStyle=WOOD;ctx.fillRect(x0,sy+7,w,1);
    ctx.fillStyle=HI;  ctx.fillRect(x0,sy+7,w,1);
    ctx.fillStyle=OL;  ctx.fillRect(x0,sy+12,w,3);
    ctx.fillStyle=WOOD;ctx.fillRect(x0,sy+13,w,1);
    ctx.fillStyle=DK;  ctx.fillRect(x0,sy+14,w,1);
    // vertical bar at free end (wing edge)
    var ex=(dir>0)?x1-2:x0;
    ctx.fillStyle=OL;  ctx.fillRect(ex,sy+4,3,13);
    ctx.fillStyle=WOOD;ctx.fillRect(ex,sy+5,2,11);
    ctx.fillStyle=HI;  ctx.fillRect(ex,sy+5,1,11);
  }
  leaf(hingeL,+1);
  leaf(hingeR,-1);
}

var TALL_SCENERY={tree:'n_tree',pine:'n_pine',fruit:'n_fruit',willow:'n_willow',oak:'n_oak',tspine:'n_tspine',
                    d_lantern:'d_lantern',d_signpost:'d_signpost',d_stonegate:'d_stonegate',
                    d_well:'d_well',d_marketstall:'d_marketstall',d_tent:'d_tent',
                    d_beehive:'d_beehive',d_scarecrow:'d_scarecrow',d_fountain:'d_fountain',
                    d_trellis:'d_trellis',d_birdbath:'d_birdbath',d_mailbox:'d_mailbox',d_greenhouse:'d_greenhouse',
                    d_deadtree:'d_deadtree',d_stele:'d_stele',d_altar:'d_altar',d_ruin:'d_ruin',
                    d_ruin2:'d_ruin2',d_ruin3:'d_ruin3',d_obelisk:'d_obelisk',d_bluetorch:'d_bluetorch',d_brokenpillar:'d_brokenpillar',
                    d_fishhut:'d_fishhut',d_fishhut2:'d_fishhut2',d_fishhut3:'d_fishhut3',d_lighthouse:'d_lighthouse',
                    d_dryingrack:'d_dryingrack',d_hedge:'d_hedge',d_chest:'d_chest',d_chest_open:'d_chest_open'};
var FLAT_SCENERY={rock:'n_rock',pebble:'n_pebble',bush:'n_bush',cattail:'n_cattail',
                    stump:'n_stump',fern:'n_fern',mushroom:'n_mushroom',tallgrass:'n_tallgrass',clover:'n_clover',
                    d_log:'d_log',d_barrel:'d_barrel',d_crate:'d_crate',d_bench:'d_bench',d_signboard:'d_signboard',
                    d_flower_red:'d_flower_red',d_flower_blue:'d_flower_blue',d_flower_yellow:'d_flower_yellow',d_flower_purple:'d_flower_purple',
                    d_flower_orange:'d_flower_orange',d_flower_pink:'d_flower_pink',d_flower_white:'d_flower_white',d_flower_green:'d_flower_green',
                    d_mossrock:'d_mossrock',d_puddle:'d_puddle',d_stonefence:'d_stonefence',d_mooringpost:'d_mooringpost',
                    d_boat:'d_boat',d_campfire:'d_campfire',d_dock:'d_dock',d_brokenfence:'d_brokenfence',d_bridgepost:'d_bridgepost',
                    d_fishnet:'d_fishnet',d_fishbasket:'d_fishbasket'};
// MULTI-CELL buildings: keep the LEFT anchor (sprite spreads to the right to match the footprint), DO NOT center
var STRUCT_KINDS={d_well:1,d_marketstall:1,d_tent:1,d_fountain:1,d_greenhouse:1,d_ruin:1,d_ruin2:1,d_ruin3:1,
                    d_fishhut:1,d_fishhut2:1,d_fishhut3:1,d_lighthouse:1};

// Which type sways with the wind (and maximum angular amplitude)
var SWAY_FLAT  ={bush:0.055, cattail:0.10, fern:0.07, tallgrass:0.12, clover:0.06,
                  d_flower_red:0.10, d_flower_blue:0.10, d_flower_yellow:0.10, d_flower_purple:0.10,
                  d_flower_orange:0.10, d_flower_pink:0.10, d_flower_white:0.10, d_flower_green:0.10};
var SWAY_TALL  ={tree:0.04,  pine:0.03,    fruit:0.05, willow:0.06, oak:0.035, tspine:0.025, d_deadtree:0.03};

function drawScenery(s,camX,camY){
  const sx=s.tx*TS-camX, sy=s.ty*TS-camY;
  const nowS=performance.now()/1000;
  var distX=disturbOff(s.tx,s.ty);
  var slift=bridgeLift(s.tx*TS+TS/2,s.ty);   // Raise the railing/object on the rainbow

  if(TALL_SCENERY[s.kind]){
    var _skey=TALL_SCENERY[s.kind];
    if(s.kind==='d_chest' && typeof Chest!=='undefined' && Chest.open) _skey='d_chest_open';  // open chest
    const spr=SPR[_skey];
    // MID-Bottom square for odd objects; multi-panel structure holding LEFT anchors (spreading to the right)
    var ax=STRUCT_KINDS[s.kind]?sx:(sx+TS/2-spr.width/2);
    const tsy=(s.ty+1)*TS-camY-spr.height-slift;
    var amp=SWAY_TALL[s.kind]||0;
    var angle=windSway(s.tx,s.ty,nowS,amp);
    // only soft objects (included in SWAY_TALL) receive disturbances; rigid object at rest
    var dd=(SWAY_TALL[s.kind]!==undefined)?distX:0;
    // pivot moves body base (middle of sprite bottom)
    var pivX=spr.width/2, pivY=spr.height;
    if(Math.abs(angle)>0.001||Math.abs(dd)>0.01){
      ctx.save();
      ctx.translate(ax+pivX+dd*0.3, tsy+pivY);
      ctx.rotate(angle+dd*0.025);
      ctx.drawImage(spr,-pivX,-pivY);
      ctx.restore();
    } else {
      ctx.drawImage(spr,ax,tsy);
    }

  } else if(FLAT_SCENERY[s.kind]){
    var spr2=SPR[FLAT_SCENERY[s.kind]];
    // Align the horizontal center + bottom sprite to the bottom of the tile
    var fsx2=sx+TS/2-spr2.width/2;
    var fsy2=(s.ty+1)*TS-camY-spr2.height-slift;
    var amp2=SWAY_FLAT[s.kind]||0;
    // only soft grass (included in SWAY_FLAT) will shake; rocks/pebbles/barrels/chests... stand still
    var dd2=(SWAY_FLAT[s.kind]!==undefined)?distX:0;
    if(amp2>0||Math.abs(dd2)>0.01){
      var angle2=windSway(s.tx,s.ty,nowS,amp2);
      var pivX2=spr2.width/2, pivY2=spr2.height;
      var totalAngle=angle2+dd2*0.04;
      var totalDX=dd2*0.35;
      if(Math.abs(totalAngle)>0.001||Math.abs(totalDX)>0.01){
        ctx.save();
        ctx.translate(fsx2+pivX2+totalDX, fsy2+pivY2);
        ctx.rotate(totalAngle);
        ctx.drawImage(spr2,-pivX2,-pivY2);
        ctx.restore();
      } else {
        ctx.drawImage(spr2,fsx2,fsy2);
      }
    } else {
      ctx.drawImage(spr2,fsx2,fsy2);
    }
  }
}

function drawPlayer(camX,camY){
  // Player sprite: 20×38px, shoe row 33-36, shadow row 37 → offset y=36
  var liftP=bridgeLift(Player.x,Player.tileY());
  var sx=Math.round(Player.x-12-camX), sy=Math.round(Player.y-36-camY-liftP);   // PW=24 → half-wide anchor 12
  // ---- ANIMATION CONSTRUCTION WORKS ----
  if(Player.buildAnim){
    if(drawBuildAnim(camX,camY,liftP)) return;
  }
  // ---- CELEBRATE after construction is completed (wave to show off the house ~3 seconds, cancel when moving) ----
  if(Player.celebrateT>0 && !Player.moving && !Player.chopping){
    var cfd=(Player.celebrateDir==='left')?'left':'right';
    var cfr=SPR['player_finish_'+cfd];
    if(cfr){ _drawBuildSprite(cfr[Math.floor(performance.now()/120)%6],cfd,camX,camY,liftP); return; }
  }
  if(Player.chopping&&Game.chopTarget){
    var ct=Game.chopTarget;
    // TREE CUTTING ANIMATION — 6 frames procedural (like digging the ground), left/right tilt angle.
    // Sprite draws GRID 2× (96×92) → scaled to DW×DH (48×46) to match character size, bottom anchor.
    var faceDir=(Player.dir==='left')?'left':'right';   // up/down to the right (horizontal view)
    var frames=SPR['player_chop_'+faceDir];
    if(frames){
      var fIdx=Math.floor(ct.timer/0.13)%6;             // ~7.7 fps, cycle ~0.78s (not fast/slow)
      var cspr=frames[fIdx];
      var DW=48, DH=46;
      var hipX=(faceDir==='left')?(DW-11):11;           // hip x=22(2×)/2=11; flip left = DW-11
      var dsx=Math.round(Player.x-hipX-camX);
      var dsy=Math.round(Player.y-38-camY-liftP);
      ctx.imageSmoothingEnabled=false;
      ctx.drawImage(cspr,0,0,96,92,dsx,dsy,DW,DH);
    } else {
      var spr0=(SPR['player_'+Player.dir]||[])[0];      // fallback if baking has not been completed
      if(spr0) ctx.drawImage(spr0,sx,sy);
    }
    // tight progress bar (remains the same)
    var bw=24,bh=4;
    var bx=Math.round(Player.x-camX-bw/2), by=sy-6;
    ctx.fillStyle='rgba(107,93,82,0.5)'; ctx.fillRect(bx,by,bw,bh);
    ctx.fillStyle=PAL.WHEAT_GOLD; ctx.fillRect(bx,by,Math.round(bw*(ct.timer/ct.maxTime)),bh);
    ctx.strokeStyle=PAL.OUTLINE; ctx.lineWidth=1; ctx.strokeRect(bx,by,bw,bh);
  } else {
    var spr=SPR['player_'+Player.dir][Player.moving?Player.frame:0];
    ctx.drawImage(spr,sx,sy);
  }
}

// Draw an animation frame built on a standard pivot (STOP using it for all stages to keep the pivot/size consistent).
// Sprite GRID 2× (96×92) → scaled to DW×DH (48×46) to match character size; hip x=11, shoe bottom row 38.
function _drawBuildSprite(spr,faceDir,camX,camY,liftP){
  var DW=48, DH=46;
  var hipX=(faceDir==='left')?(DW-11):11;     // side grid 2× x22 → /2=11 (right); flip left = DW-11
  var dsx=Math.round(Player.x-hipX-camX);
  var dsy=Math.round(Player.y-38-camY-liftP);
  ctx.imageSmoothingEnabled=false;
  ctx.drawImage(spr,0,0,96,92,dsx,dsy,DW,DH);
}

// Draw animations based on the current stage. Returns true if drawn (stage has animation).
function drawBuildAnim(camX,camY,liftP){
  var ba=Player.buildAnim;
  var stage=ba.stage;
  // digging direction using left/right; up/down is converted to right for naturalness (horizontal view)
  var faceDir=(Player.dir==='left')?'left':'right';
  if(stage===0){
    // FOUNDATION PILLING — FOUNDATION EXCAVATION: 8 frames rotating over time.
    var frames=SPR['player_dig_'+faceDir];
    if(!frames) return false;
    var fIdx=Math.floor((performance.now()/110))%8;   // ~9 fps, 8 frame
    _drawBuildSprite(frames[fIdx],faceDir,camX,camY,liftP);
    _drawBuildBar(camX,camY,liftP);
    return true;
  }
  if(stage===1){
    // CARRYING MATERIALS — STAND holding a bundle of wood, legs still (2 frames slightly bouncing, NO steps).
    var frames=SPR['player_carryhold_'+faceDir];
    if(!frames) return false;
    var fIdx=Math.floor(performance.now()/500)%2;     // ~2 fps, slight bounce
    _drawBuildSprite(frames[fIdx],faceDir,camX,camY,liftP);
    _drawBuildBar(camX,camY,liftP);
    return true;
  }
  if(stage===2){
    // BUILDING THE FRAME — PUTTING THE HAMMER: 1 SWITCH then REST (repeat single-swing).
    var frames=SPR['player_raise_'+faceDir];
    if(!frames) return false;
    var t=performance.now()%1200;                     // 1.2s cycle: 0.6s swing + 0.6s rest
    var fIdx=(t<600)?Math.floor(t/100):5;             // 6 frames ~0.6s → keep frame standing (rest)
    _drawBuildSprite(frames[fIdx],faceDir,camX,camY,liftP);
    _drawBuildBar(camX,camY,liftP);
    return true;
  }
  if(stage===3){
    // BUILDING WALLS — PLACING BRICKS: 6 continuous frame loops.
    var frames=SPR['player_build_'+faceDir];
    if(!frames) return false;
    var fIdx=Math.floor(performance.now()/160)%6;     // ~6.25 fps, 6 frame loop
    _drawBuildSprite(frames[fIdx],faceDir,camX,camY,liftP);
    _drawBuildBar(camX,camY,liftP);
    return true;
  }
  if(stage===4){
    // ROOFING — TILEING: 6 continuous frame loops.
    var frames=SPR['player_roof_'+faceDir];
    if(!frames) return false;
    var fIdx=Math.floor(performance.now()/110)%6;     // ~9 fps, cycle ~0.66s (roofer rhythm)
    _drawBuildSprite(frames[fIdx],faceDir,camX,camY,liftP);
    _drawBuildBar(camX,camY,liftP);
    return true;
  }
  if(stage===5){
    // FINISHING — HOUSE PAINTING (roller): 6 continuous frame loops.
    var frames=SPR['player_paint_'+faceDir];
    if(!frames) return false;
    var fIdx=Math.floor(performance.now()/133)%6;     // ~7.5 fps, cycle ~0.8s (painter's rhythm)
    _drawBuildSprite(frames[fIdx],faceDir,camX,camY,liftP);
    _drawBuildBar(camX,camY,liftP);
    return true;
  }
  return false;   // all stages 0–5 already have animation; This branch is just a safe fallback
}
function _drawBuildBar(camX,camY,liftP){
  // Find the nearest construction project to get progress
  var ptx=Player.tileX(), pty=Player.tileY(), best=null;
  for(var i=0;i<Game.buildings.length;i++){ var b=Game.buildings[i];
    if(!b._buildActive) continue; best=b; break;
  }
  if(!best) return;
  var bd=BUILDS[best.id]; if(!bd) return;
  var prog=(best.buildTimer||0)/(bd.timePerStage||8);
  var bw=22,bh=3;
  var bx=Math.round(Player.x-camX-bw/2), by=Math.round(Player.y-44-camY-liftP);
  ctx.fillStyle='rgba(107,93,82,0.5)'; ctx.fillRect(bx,by,bw,bh);
  ctx.fillStyle=PAL.WHEAT_GOLD; ctx.fillRect(bx,by,Math.round(bw*Math.min(1,prog)),bh);
  ctx.strokeStyle=PAL.OUTLINE; ctx.lineWidth=1; ctx.strokeRect(bx+0.5,by+0.5,bw,bh);
}

function drawDeadStump(s,camX,camY){
  const sx=s.tx*TS-camX, sy=s.ty*TS-camY;
  const alpha=Math.min(1,s.timer/5);
  ctx.globalAlpha=alpha; ctx.drawImage(SPR['n_stump'],sx,sy); ctx.globalAlpha=1;
}

function drawSapling(g,camX,camY){
  const sx=g.tx*TS-camX, sy=g.ty*TS-camY;
  const progress=g.timer/g.maxTime;
  const scale=0.3+0.7*progress;
  const TREE_COLORS={tree:PAL.TREE,pine:PAL.PINE,fruit:PAL.BLOSSOM,willow:PAL.FERN,bush:PAL.BUSH};
  const TREE_DK={tree:PAL.TREE_DARK,pine:PAL.PINE_DK,fruit:PAL.FLOWER_PINK,willow:PAL.FERN_DK,bush:PAL.BUSH_DK};
  const col=TREE_COLORS[g.kind]||PAL.TREE, dk=TREE_DK[g.kind]||PAL.TREE_DARK;
  ctx.save();
  ctx.translate(sx+TS/2,sy+TS); ctx.scale(scale,scale); ctx.translate(-TS/2,-TS);
  ctx.fillStyle=PAL.STUMP; ctx.fillRect(6,10,4,6);
  ctx.fillStyle=col; ctx.fillRect(3,4,10,8);
  ctx.fillStyle=dk; ctx.fillRect(5,5,6,5);
  ctx.fillStyle=PAL.CLOUD_HI; ctx.fillRect(6,5,2,2);
  ctx.restore();
  const bw=10,bh=2;
  ctx.fillStyle='rgba(107,93,82,0.4)'; ctx.fillRect(sx+3,sy+TS-1,bw,bh);
  ctx.fillStyle=PAL.TREE; ctx.fillRect(sx+3,sy+TS-1,Math.round(bw*progress),bh);
}

function drawPet(p,camX,camY){
  let spr=p.state==='sleep'?SPR['pet_'+p.species+'_sleep']:SPR['pet_'+p.species][p.frame];
  const lf=bridgeLift(p.x,Math.floor(p.y/TS));
  const sx=Math.round(p.x-8-camX), sy=Math.round(p.y-10-camY-lf);
  ctx.fillStyle=PAL.SHADOW;
  ctx.beginPath(); ctx.ellipse(p.x-camX,p.y+3-camY,5,2,0,0,Math.PI*2); ctx.fill();
  if(p.dir===2){ ctx.save(); ctx.translate(sx+TS,sy); ctx.scale(-1,1); ctx.drawImage(spr,0,0); ctx.restore(); }
  else ctx.drawImage(spr,sx,sy);
}

function drawPetBubbles(camX,camY){
  for(const p of Game.pets){
    if(p.hunger<30){
      const sx=p.x-camX, sy=p.y-16-camY;
      ctx.fillStyle=PAL.UI_PANEL; ctx.strokeStyle=PAL.UI_BORDER; ctx.lineWidth=1;
      ctx.beginPath(); ctx.arc(sx,sy,5,0,Math.PI*2); ctx.fill(); ctx.stroke();
      ctx.fillStyle=PAL.ROOF_RED; ctx.font='bold 7px monospace'; ctx.textAlign='center'; ctx.textBaseline='middle';
      ctx.fillText('!',sx,sy);
    }
  }
  ctx.textAlign='left'; ctx.textBaseline='alphabetic';
}

function drawParticles(camX,camY){
  for(const p of particles){
    const sx=p.x-camX, sy=p.y-camY;
    const a=Math.max(0,p.life/p.max);
    ctx.globalAlpha=a;
    if(p.kind==='heart'){
      ctx.fillStyle=p.color;
      ctx.fillRect(sx-2,sy-1,2,2); ctx.fillRect(sx,sy-1,2,2); ctx.fillRect(sx-1,sy+1,2,2);
    } else if(p.kind==='zzz'){
      ctx.fillStyle=p.color; ctx.font='bold 7px monospace'; ctx.fillText('z',sx,sy);
    } else if(p.kind==='smoke'){
      ctx.fillStyle=p.color; ctx.globalAlpha=a*0.5;
      ctx.beginPath(); ctx.arc(sx,sy,p.size+1,0,Math.PI*2); ctx.fill();
    } else if(p.kind==='rain'){
      ctx.fillStyle=p.color; ctx.fillRect(sx-0.5,sy,1,p.size+2);
    } else {
      ctx.fillStyle=p.color; ctx.fillRect(sx-p.size/2,sy-p.size/2,p.size,p.size);
    }
  }
  ctx.globalAlpha=1;
}

function drawFloaties(camX,camY){
  ctx.font='bold 9px monospace'; ctx.textAlign='center';
  for(const f of floaties){
    const a=Math.max(0,f.life/f.max);
    const sx=f.x-camX, sy=f.y-camY;
    ctx.globalAlpha=a;
    ctx.fillStyle=PAL.OUTLINE; ctx.fillText(f.text,sx+1,sy+1);
    ctx.fillStyle=f.color; ctx.fillText(f.text,sx,sy);
  }
  ctx.globalAlpha=1; ctx.textAlign='left';
}

var cloudOff=0;
// Clouds anchored according to WORLD COordinates: only wind (cloudOff) pushes clouds slowly,
// When the player leaves, the cloud shadow stands still on the map.
function drawCloudShadows(camX,camY){
  cloudOff+=0.12;  // wind pushing clouds (world px/frame)
  var spanX=VW+260, spanY=VH+220;
  function wrap(v,s){ return ((v%s)+s)%s; }
  ctx.fillStyle='rgba(120,140,130,0.06)';
  for(let i=0;i<4;i++){
    // cloud position in world = base + wind; refer to the screen by subtracting the camera
    var wx=i*230+cloudOff, wy=i*150+30;
    var cx=wrap(wx-camX, spanX)-80;
    var cy=wrap(wy-camY, spanY)-60;
    ctx.beginPath(); ctx.ellipse(cx,cy,60,26,0,0,Math.PI*2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(cx+30,cy+8,40,18,0,0,Math.PI*2); ctx.fill();
  }
  if(Weather.cloudDark>0){
    ctx.fillStyle=`rgba(60,70,80,${Weather.cloudDark*0.5})`;
    for(let i=0;i<3;i++){
      var wx2=i*300+cloudOff*0.6, wy2=i*180+20;
      var cx=wrap(wx2-camX, spanX)-100;
      var cy=wrap(wy2-camY, spanY)-60;
      ctx.beginPath(); ctx.ellipse(cx,cy,90,35,0,0,Math.PI*2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(cx+50,cy+12,60,25,0,0,Math.PI*2); ctx.fill();
    }
  }
}

function drawBugs(camX,camY){
  for(const b of bugs){
    const sx=Math.round(b.x-camX), sy=Math.round(b.y-camY);
    const flap=Math.sin(b.wing)>0;
    if(b.kind==='butterfly'){
      ctx.fillStyle=PAL.HEART_PINK; ctx.fillRect(sx-2,sy-1,2,2); ctx.fillRect(sx,sy-1,2,2);
      ctx.fillStyle=PAL.FLOWER_WHT; ctx.fillRect(sx+(flap?-1:0),sy-1,1,1);
      ctx.fillStyle=PAL.OUTLINE; ctx.fillRect(sx,sy-1,1,2);
    } else if(b.kind==='bee'){
      ctx.fillStyle=PAL.BEE_YEL; ctx.fillRect(sx-1,sy-1,3,2);
      ctx.fillStyle=PAL.BEE_DK; ctx.fillRect(sx,sy-1,1,2);
      ctx.fillStyle=PAL.GLASS; ctx.globalAlpha=0.6; ctx.fillRect(sx-2,sy-2,1,1); ctx.fillRect(sx+2,sy-2,1,1); ctx.globalAlpha=1;
    } else if(b.kind==='dragonfly'){
      ctx.fillStyle=PAL.DRAGON; ctx.fillRect(sx,sy-1,1,4);
      ctx.globalAlpha=0.7; ctx.fillStyle=PAL.GLASS;
      ctx.fillRect(sx-3,sy-1,3,1); ctx.fillRect(sx+1,sy-1,3,1); ctx.globalAlpha=1;
      ctx.fillStyle=PAL.ROOF_TEALDK; ctx.fillRect(sx,sy-2,1,1);
    } else if(b.kind==='ladybug'){
      ctx.fillStyle=PAL.LADYBUG; ctx.fillRect(sx-1,sy-1,3,3);
      ctx.fillStyle=PAL.OUTLINE; ctx.fillRect(sx,sy-1,1,3); ctx.fillRect(sx-1,sy,1,1); ctx.fillRect(sx+1,sy,1,1);
    } else if(b.kind==='firefly'){
      const tw=0.4+0.6*Math.max(0,Math.sin(b.glow));
      ctx.globalAlpha=tw*0.5; ctx.fillStyle=PAL.FIREFLY; ctx.fillRect(sx-1,sy-1,3,3);
      ctx.globalAlpha=tw; ctx.fillRect(sx,sy,1,1); ctx.globalAlpha=1;
    } else if(b.kind==='moth'){
      // moth — pale gray wings flutter
      var mf=Math.sin(b.wing)>0;
      ctx.fillStyle='#c8c0b0'; ctx.fillRect(sx-2,sy-1,2,2); ctx.fillRect(sx+1,sy-1,2,2);
      ctx.fillStyle='#e8e0d0'; ctx.fillRect(sx+(mf?-2:1),sy-1,1,1);
      ctx.fillStyle='#6a6058'; ctx.fillRect(sx-1,sy-1,1,2);
      ctx.fillStyle='#3a342e'; ctx.fillRect(sx-1,sy-2,1,1); // head
    } else if(b.kind==='ant'){
      // Ant — 3 black segments + legs
      ctx.fillStyle='#2e2018';
      ctx.fillRect(sx-2,sy,1,1); ctx.fillRect(sx,sy,1,1); ctx.fillRect(sx+2,sy,1,1);
      ctx.fillStyle='#1a120c'; ctx.fillRect(sx+2,sy-1,1,1); // head
      ctx.fillStyle='#3a2a1c'; ctx.fillRect(sx-1,sy+1,1,1); ctx.fillRect(sx+1,sy+1,1,1); // feet
    } else if(b.kind==='beetle'){
      // beetle — round black body with a greenish sheen
      ctx.fillStyle='#26342a'; ctx.fillRect(sx-2,sy-1,5,3);
      ctx.fillStyle='#16201a'; ctx.fillRect(sx,sy-1,1,3); // wing slit
      ctx.fillStyle='#5a7a4a'; ctx.fillRect(sx-2,sy-1,2,1); // metallic luster
      ctx.fillStyle='#1a120c'; ctx.fillRect(sx-3,sy-1,1,2); // head
    } else if(b.kind==='snail'){
      // snail — twisted shell + body
      ctx.fillStyle='#b0a090'; ctx.fillRect(sx-4,sy+1,5,1); // body
      ctx.fillStyle='#9a8a7a'; ctx.fillRect(sx-5,sy,1,1); // head
      ctx.fillStyle='#7a6a5a'; ctx.fillRect(sx-5,sy-1,1,1); ctx.fillRect(sx-6,sy-1,1,1); // beard
      ctx.fillStyle='#caa86a'; ctx.fillRect(sx-1,sy-2,4,3); // shell
      ctx.fillStyle='#9a7a4a'; ctx.fillRect(sx,sy-1,2,1); // twisted
      ctx.fillStyle='#e8d0a0'; ctx.fillRect(sx,sy-2,1,1); // bright shell
    } else if(b.kind==='bird1'||b.kind==='bird2'||b.kind==='bird3'){
      // bird — use baked sprite, flip if flying to the left
      var bfr=Math.floor(b.wing/1.4)%3;
      var bspr=SPR[b.kind];
      if(!bspr) continue;
      // Drawing sprite turns to LEFT by default → flips when flying to RIGHT (cos>0)
      var bflip=Math.cos(b.a)>0;
      if(bflip){
        ctx.save(); ctx.translate(sx-7,sy-5); ctx.scale(-1,1);
        ctx.drawImage(bspr[bfr],-14,0); ctx.restore();
      } else {
        ctx.drawImage(bspr[bfr],sx-7,sy-5);
      }
    }
  }
}

function drawFrogs(camX,camY){
  if(!frogs||frogs.length===0) return;
  for(var i=0;i<frogs.length;i++){
    var f=frogs[i];
    var sx=Math.round(f.x-camX-9), sy=Math.round(f.y-camY-7);
    var fspr=SPR['n_frog'];
    if(!fspr) continue;
    var ffr=f.jumping?1:0;
    // Flip the sprite in direction
    if(f.dir<0){
      ctx.save(); ctx.translate(sx+18,sy); ctx.scale(-1,1);
      ctx.drawImage(fspr[ffr],-18,0); ctx.restore();
    } else {
      ctx.drawImage(fspr[ffr],sx,sy);
    }
  }
}

function drawFishes(camX,camY){
  if(typeof fishes==='undefined') return;
  for(var i=0;i<fishes.length;i++){
    var f=fishes[i];
    var sx=Math.round(f.x-camX), sy=Math.round(f.y-camY);
    var fd=FISH[f.kind]||{col:'#88a0b0',col2:'#c0d8e0'};
    var dir=f.dir<0?-1:1;
    ctx.globalAlpha=0.55; ctx.fillStyle=fd.col;
    ctx.fillRect(sx-3,sy-1,6,2); ctx.fillRect(sx-2,sy-2,3,1);
    ctx.fillRect(sx+(dir>0?3:-4),sy-1,1,2);                 // tail
    ctx.globalAlpha=0.85; ctx.fillStyle=fd.col2; ctx.fillRect(sx-2,sy-1,2,1);
    ctx.globalAlpha=1;
    if(Math.sin(f.wig)>0.7){ ctx.globalAlpha=0.4; ctx.fillStyle=PAL.WATER_HI; ctx.fillRect(sx-1,sy-3,3,1); ctx.globalAlpha=1; }
  }
}

function drawFishing(camX,camY){
  var fz=Game.fishing; if(!fz||fz.state==='idle') return;
  var bx=Math.round(fz.bx-camX), by=Math.round(fz.by-camY);
  // ripples around the buoy
  ctx.globalAlpha=0.5; ctx.strokeStyle=PAL.WATER_HI; ctx.lineWidth=1;
  var rr=2+(Math.sin((fz.rip||0)*4)*0.5+0.5)*3;
  ctx.beginPath(); ctx.ellipse(bx,by+1,rr,rr*0.5,0,0,Math.PI*2); ctx.stroke();
  ctx.globalAlpha=1;
  // fishing line from player to float
  var pxs=Math.round(Player.x-camX), pys=Math.round(Player.y-camY-26);
  ctx.strokeStyle='rgba(220,225,220,0.7)'; ctx.lineWidth=1;
  ctx.beginPath(); ctx.moveTo(pxs,pys); ctx.lineTo(bx,by-1); ctx.stroke();
  // red/white floater (shrugs when biting)
  var dip=(fz.state==='bite')?Math.round(Math.sin((fz.rip||0)*18)*1.5):0;
  ctx.fillStyle=PAL.ROOF_RED; ctx.fillRect(bx-1,by-2+dip,3,3);
  ctx.fillStyle=PAL.FLOWER_WHT; ctx.fillRect(bx-1,by-2+dip,3,1);
  // "!" when the fish bites
  if(fz.state==='bite'){ ctx.fillStyle=PAL.ROOF_RED; ctx.fillRect(bx,by-13,2,5); ctx.fillRect(bx,by-7,2,2); }
}

/* ============================================================
   2.5D LIGHTING — directional shadows, night point-light, vignette
   ============================================================ */
// hourly solar parameters: sk=horizontal tilt, len=length, str=weight
function sunInfo(){
  var t=Game.dayTimer/DAY_LEN;
  if(t<0.48){                       // daytime
    var u=Math.max(0,Math.min(1,(t-0.04)/0.44)); // 0 early morning → 1 afternoon
    return { sk:(0.5-u)*1.7, len:0.85+Math.abs(0.5-u)*1.6, str:0.30 };
  }
  if(t<0.6) return { sk:-0.9, len:1.9, str:0.22 };  // sunset: long shadows
  return { sk:0.15, len:0.7, str:0.10 };            // night: short shadow (moonlight)
}
// black silhouette (keeps alpha shape) — cached on the source canvas itself
function silhouetteOf(src){
  if(src._sil) return src._sil;
  var c=mkCanvas(src.width,src.height), x=ctxOf(c);
  x.drawImage(src,0,0);
  x.globalCompositeOperation='source-atop';
  x.fillStyle='#1a1410'; x.fillRect(0,0,src.width,src.height);
  src._sil=c; return c;
}
// Draw a shadow: the origin lands (gx,gy world), the sprite height h rises
function castShadow(src,gx,gy,camX,camY,info){
  if(!src) return;
  var sx=gx-camX, sy=gy-camY;
  if(sx<-120||sx>VW+120||sy<-120||sy>VH+120) return;
  var sil=silhouetteOf(src), w=src.width, h=src.height;
  ctx.save();
  ctx.globalAlpha=info.str;
  ctx.translate(sx,sy);
  ctx.transform(1,0, info.sk, info.len*0.5, 0,0); // Horizontal shear + flattening, lifting back
  ctx.drawImage(sil,-w/2,-h);
  ctx.restore();
}
function drawCastShadows(camX,camY,t0x,t0y,t1x,t1y){
  var info=sunInfo();
  if(info.str<=0.02) return;
  // buildings (except fence/path)
  for(var i=0;i<Game.buildings.length;i++){ var b=Game.buildings[i];
    if(b.id==='path'||b.id==='fence'||b.id==='gate') continue;
    var src=SPR['b_'+b.id]; if(!src) continue;
    castShadow(src,(b.tx+b.fp[0]/2)*TS,(b.ty+b.fp[1])*TS,camX,camY,info);
  }
  // trees + tall buildings (TALL scenery)
  for(var i=0;i<World.scenery.length;i++){ var s=World.scenery[i];
    var key=TALL_SCENERY[s.kind]; if(!key) continue;
    if(s.tx<t0x-3||s.tx>t1x+3||s.ty<t0y-3||s.ty>t1y+3) continue;
    var spr=SPR[key]; if(!spr) continue;
    // anchor the ball according to the drawing method: struct anchors left (center of sprite), odd object aligns to center of cell
    var shx=STRUCT_KINDS[s.kind]?(s.tx*TS+spr.width/2):(s.tx*TS+TS/2);
    castShadow(spr,shx,(s.ty+1)*TS,camX,camY,info);
  }
  // player
  var pspr=(SPR['player_'+Player.dir]||[])[0];
  if(pspr) castShadow(pspr,Player.x,Player.y+2,camX,camY,info);
  // pets
  for(var i=0;i<Game.pets.length;i++){ var p=Game.pets[i];
    var ps=petShadowSpr(p); if(ps) castShadow(ps,p.x,p.y+2,camX,camY,info);
  }
  // critters
  if(typeof critters!=='undefined') for(var i=0;i<critters.length;i++){ var c=critters[i];
    var arr=SPR['cr_'+c.kind]; if(!arr) continue;
    castShadow(arr[c.frame]||arr[0],c.x,c.y,camX,camY,info);
  }
}
function petShadowSpr(p){
  var a=SPR['pet_'+p.species]; if(!a) return null;
  return Array.isArray(a)?a[0]:a;
}

// ---- night point-light + vignette ----
var _vigC=null, _lightL=null, _lightN=-1;
function nightLightList(){
  if(_lightL&&_lightN===World.scenery.length) return _lightL;
  var L=[];
  for(var i=0;i<World.scenery.length;i++){ var s=World.scenery[i];
    if(s.kind==='d_lantern')      L.push({x:s.tx*TS+TS/2, y:s.ty*TS-28, r:48, c:'252,214,128'});
    else if(s.kind==='d_campfire')L.push({x:s.tx*TS+TS/2, y:s.ty*TS+8,  r:64, c:'252,150,72', fire:true});
    else if(s.kind==='d_well')    L.push({x:s.tx*TS+TS,   y:s.ty*TS-8,  r:40, c:'250,220,150'});
    else if(s.kind==='d_altar')   L.push({x:s.tx*TS+TS/2, y:s.ty*TS-2,  r:62, c:'120,250,170', fire:true}); // mysterious blue fire
  }
  for(var bi=0;bi<Game.buildings.length;bi++){ var b=Game.buildings[bi];
    if(b.id==='cottageRed'||b.id==='cottageTeal')
      L.push({x:(b.tx+b.fp[0]/2)*TS, y:(b.ty+1)*TS, r:54, c:'250,222,146', win:true});
  }
  _lightL=L; _lightN=World.scenery.length; return L;
}
function drawNightLights(darkA){
  if(darkA<0.20) return;
  var k=Math.min(1,(darkA-0.20)/0.40);
  var L=nightLightList(), now=performance.now()/1000;
  ctx.save(); ctx.globalCompositeOperation='lighter';
  for(var i=0;i<L.length;i++){ var lt=L[i];
    var sx=lt.x-Cam.x, sy=lt.y-Cam.y;
    if(sx<-90||sx>VW+90||sy<-90||sy>VH+90) continue;
    var r=lt.r*(lt.fire?(0.88+Math.sin(now*9+lt.x)*0.14):1);
    var a=(lt.fire?0.55:0.42)*k;
    var g=ctx.createRadialGradient(sx,sy,2,sx,sy,r);
    g.addColorStop(0,'rgba('+lt.c+','+a+')');
    g.addColorStop(0.45,'rgba('+lt.c+','+(a*0.4)+')');
    g.addColorStop(1,'rgba('+lt.c+',0)');
    ctx.fillStyle=g; ctx.beginPath(); ctx.arc(sx,sy,r,0,Math.PI*2); ctx.fill();
  }
  ctx.restore();
}
function makeVignette(){
  var c=mkCanvas(VW,VH), x=ctxOf(c);
  var g=x.createRadialGradient(VW/2,VH*0.46,VH*0.34, VW/2,VH*0.5,VH*0.82);
  g.addColorStop(0,'rgba(18,14,26,0)');
  g.addColorStop(1,'rgba(18,14,26,0.5)');
  x.fillStyle=g; x.fillRect(0,0,VW,VH);
  return c;
}
function applySceneLighting(tint){
  // hour-of-day color layer
  if(tint.alpha>0){ ctx.globalAlpha=tint.alpha; ctx.fillStyle=tint.color; ctx.fillRect(0,0,VW,VH); ctx.globalAlpha=1; }
  // The night light shines warmly
  drawNightLights(tint.alpha);
  // Vignette creates depth (always on, light)
  if(!_vigC) _vigC=makeVignette();
  ctx.drawImage(_vigC,0,0);
}

function drawCritter(c,camX,camY){
  var arr=SPR['cr_'+c.kind]; if(!arr) return;
  var spr=arr[c.frame]||arr[0];
  var w=spr.width, h=spr.height;
  var clf=bridgeLift(c.x,Math.floor(c.y/TS));
  var sx=Math.round(c.x-camX-w/2), sy=Math.round(c.y-camY-h+2-clf);
  if(c.dir>0){ // go right → flip (default sprite turns left)
    ctx.save(); ctx.translate(sx+w,sy); ctx.scale(-1,1); ctx.drawImage(spr,0,0); ctx.restore();
  } else {
    ctx.drawImage(spr,sx,sy);
  }
}

function drawGhost(camX,camY){
  if(Game.demolishMode){
    const g=ghostTile();
    const oi=World.inBounds(g.x,g.y)?World.occ[g.y][g.x]:-1;
    if(oi>=0){
      const b=Game.buildings[oi];
      const sx=b.tx*TS-camX, sy=b.ty*TS-camY;
      ctx.fillStyle=b.starter?'rgba(201,127,112,0.35)':'rgba(217,184,106,0.35)';
      ctx.fillRect(sx,sy,b.fp[0]*TS,b.fp[1]*TS);
      ctx.strokeStyle=b.starter?PAL.ROOF_RED:PAL.COIN_GOLD; ctx.lineWidth=1;
      ctx.strokeRect(sx+0.5,sy+0.5,b.fp[0]*TS-1,b.fp[1]*TS-1);
    }
    return;
  }
  if(!Game.buildSel) return;
  const id=Game.buildSel; const [w,h]=BUILDS[id].fp;
  const g=ghostTile();
  const woodNeeded2=BUILDS[id].wood||0;
  const valid=areaFree(g.x,g.y,w,h)&&(woodNeeded2===0||Bag.count('wood','wood')>=woodNeeded2);
  const sx=g.x*TS-camX, sy=g.y*TS-camY;
  ctx.globalAlpha=0.6;
  let spr=SPR['b_'+id]||SPR['path'];
  let dy=sy;
  if(id==='treeb') dy=(g.y+1)*TS-camY-SPR['b_treeb'].height;
  ctx.drawImage(spr,sx,dy); ctx.globalAlpha=1;
  ctx.fillStyle=valid?'rgba(141,180,131,0.45)':'rgba(201,127,112,0.45)';
  ctx.fillRect(sx,sy,w*TS,h*TS);
  ctx.strokeStyle=valid?PAL.TREE_DARK:PAL.ROOF_RED_DK; ctx.lineWidth=1;
  ctx.strokeRect(sx+0.5,sy+0.5,w*TS-1,h*TS-1);
}
