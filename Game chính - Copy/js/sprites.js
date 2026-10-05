/* ============================================================
   SPRITES — Sprite baking: tiles, crops, player, buildings,
              pets, nature props, icons
   ============================================================ */

function mkCanvas(w,h){ const c=document.createElement('canvas'); c.width=w; c.height=h; return c; }
function ctxOf(c){ const x=c.getContext('2d'); x.imageSmoothingEnabled=false; return x; }

function bakeGrid(grid, map, scale=1){
  const h=grid.length, w=grid[0].length;
  const c=mkCanvas(w*scale,h*scale); const x=ctxOf(c);
  for(let yy=0;yy<h;yy++){
    const row=grid[yy];
    for(let xx=0;xx<w;xx++){
      const ch=row[xx];
      if(ch===' '||ch==='.'||ch===undefined) continue;
      const col=map[ch]; if(!col) continue;
      x.fillStyle=col; x.fillRect(xx*scale,yy*scale,scale,scale);
    }
  }
  return c;
}

function px(x,col,X,Y,W,H){ x.fillStyle=col; x.fillRect(X,Y,W,H); }

var SPR = {};

/* ====== GROUND / TILE SPRITES ====== */
function bakeTiles(){
  // --- Grass helpers ---

  // Vertical blade — basic model (for v=0,1,2)
  function bladeUpright(x, bx, by, rndFn){
    px(x, PAL.GRASS_DEEP,  bx,   by+2, 1, 1); // dark roots
    px(x, PAL.GRASS_DARK,  bx,   by,   1, 3); // body
    px(x, PAL.GRASS_LIGHT, bx,   by-1, 1, 2); // bright side
    if(rndFn(bx*7+by)<0.45) px(x, PAL.GRASS_HI, bx, by-2, 1, 1); // tops
  }

  // Open V-shaped blade — 2 radiating branches (style v=3)
  function bladeV(x, bx, by){
    px(x, PAL.GRASS_DEEP,  bx,   by+1, 1, 1);
    px(x, PAL.GRASS_DARK,  bx-1, by-1, 1, 3); // left branch
    px(x, PAL.GRASS_LIGHT, bx-1, by-2, 1, 1);
    px(x, PAL.GRASS_DARK,  bx+1, by-1, 1, 3); // right branch
    px(x, PAL.GRASS_LIGHT, bx+1, by-2, 1, 1);
    px(x, PAL.GRASS_BASE,  bx,   by,   1, 2); // body giữa
  }

  // Blade curved to the left — tip bent to the left (style v=4)
  function bladeCurveL(x, bx, by){
    px(x, PAL.GRASS_DEEP,  bx,   by+2, 1, 1);
    px(x, PAL.GRASS_DARK,  bx,   by,   1, 3);
    px(x, PAL.GRASS_DARK,  bx-1, by-2, 1, 2);
    px(x, PAL.GRASS_LIGHT, bx-1, by-3, 1, 1);
    px(x, PAL.GRASS_HI,    bx-2, by-3, 1, 1);
  }

  // Blade curves right — tip bends to the right (style v=5)
  function bladeCurveR(x, bx, by){
    px(x, PAL.GRASS_DEEP,  bx,   by+2, 1, 1);
    px(x, PAL.GRASS_DARK,  bx,   by,   1, 3);
    px(x, PAL.GRASS_DARK,  bx+1, by-2, 1, 2);
    px(x, PAL.GRASS_LIGHT, bx+1, by-3, 1, 1);
    px(x, PAL.GRASS_HI,    bx+2, by-3, 1, 1);
  }

  // General grass background: fill base + speckled texture
  function grassBase(x, seed){
    var rndG=function(n){ return ((Math.sin(seed*12.9898+n*78.233)*43758.5453)%1+1)%1; };
    px(x, PAL.GRASS_BASE, 0, 0, TS, TS);
    var gtones=[PAL.GRASS_HI,PAL.GRASS_LIGHT,PAL.GRASS_BASE,PAL.GRASS_DARK,PAL.GRASS_DEEP];
    for(var i=0;i<24;i++){
      var gx=(rndG(i*2)*TS)|0, gy=(rndG(i*2+1)*TS)|0;
      x.fillStyle=gtones[(rndG(i*3+7)*5)|0];
      x.fillRect(gx,gy,rndG(i+40)<0.3?2:1,1);
    }
    return rndG;
  }

  // v=0 — thin, straight blade, 6 blades
  { const c=mkCanvas(TS,TS), x=ctxOf(c);
    var rG0=grassBase(x,17);
    var bl0=[[2,12],[5,11],[8,12],[11,10],[14,12],[3,9]];
    for(var i=0;i<bl0.length;i++) bladeUpright(x,bl0[i][0],bl0[i][1],rG0);
    SPR['grass0']=c; }

  // v=1 — medium, thicker straight blade, 9 blades
  { const c=mkCanvas(TS,TS), x=ctxOf(c);
    var rG1=grassBase(x,53);
    var bl1=[[1,11],[3,10],[5,12],[7,10],[9,11],[11,9],[13,11],[2,8],[12,8]];
    for(var i=0;i<bl1.length;i++) bladeUpright(x,bl1[i][0],bl1[i][1],rG1);
    SPR['grass1']=c; }

  // v=2 — thick, straight blade, 13 blades spread evenly
  { const c=mkCanvas(TS,TS), x=ctxOf(c);
    var rG2=grassBase(x,89);
    var bl2=[[0,11],[2,10],[4,12],[6,10],[8,11],[10,10],[12,12],[14,11],
             [1,8],[5,7],[9,8],[13,9],[7,6]];
    for(var i=0;i<bl2.length;i++) bladeUpright(x,bl2[i][0],bl2[i][1],rG2);
    SPR['grass2']=c; }

  // v=3 — V-shaped blade, looks like a cluster of grass
  { const c=mkCanvas(TS,TS), x=ctxOf(c);
    grassBase(x,131);
    var bl3=[[3,12],[8,11],[13,12],[1,9],[11,9],[6,8]];
    for(var i=0;i<bl3.length;i++) bladeV(x,bl3[i][0],bl3[i][1]);
    SPR['grass3']=c; }

  // v=4 — left curved blade, plus straight blade
  { const c=mkCanvas(TS,TS), x=ctxOf(c);
    var rG4=grassBase(x,167);
    var curL=[[2,12],[7,11],[12,12],[4,9],[10,9]];
    var strt=[[5,12],[9,10],[14,11],[1,8]];
    for(var i=0;i<curL.length;i++) bladeCurveL(x,curL[i][0],curL[i][1]);
    for(var i=0;i<strt.length;i++) bladeUpright(x,strt[i][0],strt[i][1],rG4);
    SPR['grass4']=c; }

  // v=5 — right curved blade, plus straight blade — thickest
  { const c=mkCanvas(TS,TS), x=ctxOf(c);
    var rG5=grassBase(x,211);
    var curR=[[3,12],[8,12],[13,11],[5,9],[11,9]];
    var strt5=[[1,11],[6,11],[10,10],[14,12],[4,7],[9,8]];
    for(var i=0;i<curR.length;i++) bladeCurveR(x,curR[i][0],curR[i][1]);
    for(var i=0;i<strt5.length;i++) bladeUpright(x,strt5[i][0],strt5[i][1],rG5);
    SPR['grass5']=c; }

  // Grass overlay — blade-only (transparent background) for each style
  // Used to draw over tiles with sway transform → wind animation
  // Each overlay only includes the raised blade part (y < 10), without drawing the background
  var _overlayDefs=[
    // v0: 6 straight blades
    {blades:[[2,11],[5,11],[8,12],[11,10],[14,12],[3,9]], type:'up'},
    // v1: 9 straight blades
    {blades:[[1,11],[3,10],[5,12],[7,10],[9,11],[11,9],[13,11],[2,8],[12,8]], type:'up'},
    // v2: 13 straight blades
    {blades:[[0,11],[2,10],[4,12],[6,10],[8,11],[10,10],[12,12],[14,11],
             [1,8],[5,7],[9,8],[13,9],[7,6]], type:'up'},
    // v3: letter V
    {blades:[[3,12],[8,11],[13,12],[1,9],[11,9],[6,8]], type:'V'},
    // v4: curveL + upright
    {blades:[[2,12],[7,11],[12,12],[4,9],[10,9]], type:'L',
     extra:[[5,12],[9,10],[14,11],[1,8]]},
    // v5: curveR + upright
    {blades:[[3,12],[8,12],[13,11],[5,9],[11,9]], type:'R',
     extra:[[1,11],[6,11],[10,10],[14,12],[4,7],[9,8]]},
  ];
  var _dummyRnd=function(){ return 0.5; };
  for(var ov=0;ov<6;ov++){
    const c=mkCanvas(TS,TS), x=ctxOf(c);
    var def=_overlayDefs[ov];
    for(var i=0;i<def.blades.length;i++){
      var bb=def.blades[i];
      if(def.type==='up') bladeUpright(x,bb[0],bb[1],_dummyRnd);
      else if(def.type==='V') bladeV(x,bb[0],bb[1]);
      else if(def.type==='L') bladeCurveL(x,bb[0],bb[1]);
      else if(def.type==='R') bladeCurveR(x,bb[0],bb[1]);
    }
    if(def.extra){
      for(var i=0;i<def.extra.length;i++)
        bladeUpright(x,def.extra[i][0],def.extra[i][1],_dummyRnd);
    }
    SPR['grassOv'+ov]=c;
  }

  // Flowers — 4 types × 4 swaying frames
  // frame 0=straight, 1=tilt left 1px, 2=straight, 3=tilt right 1px
  // Each petal is drawn separately with clear HI/DK → 3D volume
  //
  // sw = sway offset (-1, 0, +1): flower tip moves horizontally, base fixed
  function drawFlower3D(x, fx, fy, col, hi, dk, ctr, sw){
    // --- stem (fixed base, deviated tip sw) ---
    // original segment (bottom 2 pixels) — no offset
    px(x, PAL.LEAF_DK,  fx+1, fy+7, 1, 2);
    px(x, PAL.LEAF_MID, fx+2, fy+7, 1, 2);
    // middle section — slight deviation sw/2
    var mx2= sw<0 ? fx : fx+1;
    px(x, PAL.LEAF_DK,  mx2,   fy+5, 1, 2);
    px(x, PAL.LEAF_MID, mx2+1, fy+5, 1, 2);
    // upper segment — deviated full sw
    var tx2=fx+1+sw;
    px(x, PAL.LEAF_DK,  tx2,   fy+3, 1, 2);
    px(x, PAL.LEAF_MID, tx2+1, fy+3, 1, 2);
    px(x, PAL.LEAF,     tx2+1, fy+3, 1, 1); // highlight head and body

    // --- left leaf (fixed base) ---
    px(x, PAL.LEAF_DK,  fx-1, fy+7, 4, 1);  // underside
    px(x, PAL.LEAF,     fx-1, fy+6, 3, 1);  // surface
    px(x, PAL.LEAF_HI,  fx,   fy+6, 1, 1);  // tip highlight
    // --- right leaf ---
    px(x, PAL.LEAF_DK,  fx+3, fy+7, 4, 1);
    px(x, PAL.LEAF,     fx+4, fy+6, 3, 1);
    px(x, PAL.LEAF_HI,  fx+4, fy+6, 1, 1);

    // --- petals (all translated in sw at stem tip) ---
    var hx=fx+sw; // flower center X after sway

    // lower wings — covered, darkest
    px(x, dk,  hx,     fy+3, 4, 2);
    px(x, col, hx+1,   fy+2, 2, 2);

    // left wing — bright left surface
    px(x, col, hx-2,   fy+1, 3, 3);
    px(x, hi,  hx-2,   fy+1, 1, 2); // highlight left side-top
    px(x, dk,  hx-1,   fy+3, 2, 1); // wing bottom shadow

    // right wing — shadow on the right
    px(x, col, hx+3,   fy+1, 3, 3);
    px(x, dk,  hx+5,   fy+1, 1, 3); // far edge shadow

    // upper wing — brightest (exposed to direct sunlight)
    px(x, col, hx,     fy-1, 4, 3);
    px(x, hi,  hx+1,   fy-1, 2, 2); // peak highlight
    px(x, hi,  hx,     fy,   1, 1); // specular angle

    // flower center — 2×2, contrasting color + specular
    px(x, ctr, hx+1,   fy+1, 2, 2);
    px(x, hi,  hx+1,   fy+1, 1, 1);
  }

  // Small buds — also has lighter sw (sw/2)
  function drawBud3D(x, fx, fy, col, hi, dk, sw){
    var bsw=(sw>0?1:sw<0?-1:0); // Buds deviate less
    px(x, PAL.LEAF_DK,  fx+1, fy+4, 1, 3);
    px(x, PAL.LEAF_MID, fx+2, fy+4, 1, 3);
    px(x, PAL.LEAF,     fx,   fy+5, 3, 1);
    // bud wings (3 small wings, bsw translation)
    var bx2=fx+bsw;
    px(x, col, bx2,   fy+2, 3, 2);
    px(x, col, bx2+1, fy+1, 1, 3);
    px(x, hi,  bx2+1, fy+1, 1, 1);
    px(x, dk,  bx2,   fy+3, 1, 1); px(x, dk, bx2+2, fy+3, 1, 1);
  }

  var _fl=[
    [PAL.FLOWER_PINK, PAL.CLOUD_HI,   PAL.BLOSSOM_DK, PAL.WHEAT_GOLD],
    [PAL.FLOWER_WHT,  PAL.CLOUD_HI,   PAL.CREAM_MID,  PAL.WHEAT_GOLD],
    [PAL.HEART_PINK,  PAL.FLOWER_PINK, PAL.BLOSSOM_DK, PAL.CLOUD_HI ],
    [PAL.WHEAT_GOLD,  PAL.CLOUD_HI,   PAL.SAND_DK,    PAL.CARROT_ORG],
  ];
  var _fpos=[
    {mx:3,my:6, bx:10,by:9},
    {mx:9,my:5, bx:2, by:9},
    {mx:4,my:7, bx:11,by:6},
    {mx:7,my:6, bx:2, by:10},
  ];
  // sw sequence per frame: 0=straight, 1=left, 2=straight, 3=right
  var _swSeq=[0,-1,0,1];
  for(var f=0;f<4;f++){
    var fl=_fl[f], fp=_fpos[f];
    // bake 4 frame animation
    SPR['flower'+f]=[];
    for(var fr=0;fr<4;fr++){
      const c=mkCanvas(TS,TS), xc=ctxOf(c);
      var sw=_swSeq[fr];
      drawFlower3D(xc, fp.mx, fp.my, fl[0], fl[1], fl[2], fl[3], sw);
      drawBud3D(xc,    fp.bx, fp.by, fl[0], fl[1], fl[2], sw);
      SPR['flower'+f].push(c);
    }
  }

  // Plowed land — 3D groove with highlights above, shadows below
  { const c=mkCanvas(TS,TS), x=ctxOf(c);
    px(x,PAL.SOIL_TILLED,0,0,TS,TS);
    for(let r=0;r<TS;r+=4){
      px(x,PAL.SOIL_HI,0,r,TS,1);         // Bright ridge top
      px(x,PAL.SOIL_TILLED,0,r+1,TS,1);   // ridge face
      px(x,PAL.SOIL_WET,0,r+2,TS,1);      // ball down
      px(x,PAL.WOOD_MID,0,r+3,TS,1);      // deep groove
    }
    SPR['soil']=c; }
  { const c=mkCanvas(TS,TS), x=ctxOf(c);
    px(x,PAL.SOIL_WET,0,0,TS,TS);
    for(let r=0;r<TS;r+=4){
      px(x,PAL.SOIL_TILLED,0,r,TS,1);
      px(x,PAL.SOIL_WET,0,r+1,TS,1);
      px(x,PAL.WOOD_MID,0,r+2,TS,1);
      px(x,PAL.WOOD_DARK,0,r+3,TS,1);
    }
    SPR['soilwet']=c; }

  // Gravel road — Minecraft style: uniform yellow base + evenly spread gravel
  { var pathc=mkCanvas(TS,TS), pathx=ctxOf(pathc);
    // Uniform base — 1 dominant color covered
    pathx.fillStyle=PAL.PATH; pathx.fillRect(0,0,TS,TS);
    // Even texture: small 1px dot spread on 4px grid, not random
    // fixed pattern — 4×4 grid, 1 dot per cell at fixed position
    var pathDots=[
      {x:1, y:1, c:PAL.PATH_DK},  {x:5, y:1, c:PAL.SAND_HI}, {x:9, y:1, c:PAL.PATH_DK}, {x:13,y:1, c:PAL.SAND_HI},
      {x:3, y:4, c:PAL.SAND_HI},  {x:7, y:4, c:PAL.PATH_DK}, {x:11,y:4, c:PAL.SAND_HI}, {x:15,y:4, c:PAL.PATH_DK},
      {x:1, y:7, c:PAL.PATH_DK},  {x:5, y:7, c:PAL.SAND_HI}, {x:9, y:7, c:PAL.PATH_DK}, {x:13,y:7, c:PAL.SAND_HI},
      {x:3, y:10,c:PAL.SAND_HI},  {x:7, y:10,c:PAL.PATH_DK}, {x:11,y:10,c:PAL.SAND_HI}, {x:15,y:10,c:PAL.PATH_DK},
      {x:1, y:13,c:PAL.PATH_DK},  {x:5, y:13,c:PAL.SAND_HI}, {x:9, y:13,c:PAL.PATH_DK}, {x:13,y:13,c:PAL.SAND_HI},
    ];
    for(var pi=0;pi<pathDots.length;pi++){
      pathx.fillStyle=pathDots[pi].c; pathx.fillRect(pathDots[pi].x,pathDots[pi].y,1,1);
    }
    // Small pebbles 2×2 — 3 fixed pebbles, with highlight+shadow
    px(pathx,PAL.ROCK,    3, 5, 2,2); px(pathx,PAL.ROCK_HI, 3,5,1,1); px(pathx,PAL.ROCK_DK,4,6,1,1);
    px(pathx,PAL.ROCK,   11, 3, 2,2); px(pathx,PAL.ROCK_HI,11,3,1,1); px(pathx,PAL.ROCK_DK,12,4,1,1);
    px(pathx,PAL.ROCK,    7,11, 2,2); px(pathx,PAL.ROCK_HI, 7,11,1,1);px(pathx,PAL.ROCK_DK,8,12,1,1);
    SPR['path']=pathc; }

  // ============================================================
  // RIVER WATER — 1 static tile + 2 wave stripes (world-space overlay)
  // Waves are drawn according to Game.waveX position, not using separate frames
  // ============================================================
  function wRnd(a,b){ return ((Math.sin(a*127.1+b*311.7)*43758.5453)%1+1)%1; }

  // waterBase: still water background, left(deep)→right(shallow/bright towards shore) gradient
  { var wbc=mkCanvas(TS,TS), xbc=ctxOf(wbc);
    for(var col=0;col<TS;col++){
      var ct=col/TS;
      if(ct<0.2)      xbc.fillStyle=PAL.WATER_MID;
      else if(ct<0.5) xbc.fillStyle=PAL.WATER_PALE;
      else if(ct<0.8) xbc.fillStyle=PAL.WATER_SURF;
      else            xbc.fillStyle=PAL.WATER_HI;
      xbc.fillRect(col,0,1,TS);
    }
    // static rippled texture spots
    for(var gi=0;gi<7;gi++){
      xbc.fillStyle=gi%2===0?PAL.WATER_HI:PAL.WATER_SURF;
      xbc.fillRect((wRnd(gi,3)*TS)|0,(wRnd(gi,4)*TS)|0,1,1);
    }
    SPR['waterBase']=wbc; }

  // riverWave: 7×TS stripe, col 3 = wave peak (WAVE_CURL)
  // Draw at (waveX−3, tileY) so that the peak of the wave matches waveX
  // Each row is slightly offset to create a natural texture
  { var rwc=mkCanvas(7,TS), rxc=ctxOf(rwc);
    var rwPal=[PAL.WAVE_SH,PAL.WATER_DEEP,PAL.WAVE_FACE,PAL.WAVE_CURL,PAL.WATER_FOAM,PAL.WATER_GLINT,PAL.WATER_HI];
    for(var row=0;row<TS;row++){
      var sh=(row%4===2)?1:0; // Each 4 rows are offset by 1px to create a ripple texture
      for(var col=0;col<7;col++){
        rxc.fillStyle=rwPal[Math.min(6,col+sh)];
        rxc.fillRect(col,row,1,1);
      }
    }
    SPR['riverWave']=rwc; }

  // shoreWave: 7×TS stripe, waves breaking into sand
  // left=bright water, col 3=broken top, right=wet sand
  { var swc=mkCanvas(7,TS), sxc=ctxOf(swc);
    var swPal=[PAL.WATER_SURF,PAL.WATER_HI,PAL.WATER_FOAM,PAL.WAVE_CURL,PAL.WATER_FOAM,PAL.SAND_SOAK,PAL.SAND_WET];
    for(var row=0;row<TS;row++){
      for(var col=0;col<7;col++){
        sxc.fillStyle=swPal[col];
        sxc.fillRect(col,row,1,1);
      }
      // random foam speckle at col 4
      if(row%3===1){ sxc.fillStyle=PAL.WATER_GLINT; sxc.fillRect(4,row,1,1); }
    }
    SPR['shoreWave']=swc; }

  // ============================================================
  // LAKE — 4 frames, slight circular ripples
  // ============================================================
  for(var w=0;w<4;w++){
    const c=mkCanvas(TS,TS), xc=ctxOf(c);
    // Slight depth background
    for(var r=0;r<TS;r++){
      var t=r/TS;
      xc.fillStyle=t<0.4?PAL.LAKE_DEEP:t<0.75?PAL.LAKE_BASE:PAL.LAKE_HI;
      xc.fillRect(0,r,TS,1);
    }
    // frame offset ellipse ripple — 3 ripples
    var gRipples=[
      [{x:4,y:5,rx:4,ry:2},{x:11,y:10,rx:3,ry:1},{x:7,y:13,rx:2,ry:1}],
      [{x:5,y:6,rx:4,ry:2},{x:10,y:9, rx:3,ry:1},{x:6,y:12,rx:2,ry:1}],
      [{x:6,y:7,rx:3,ry:1},{x:11,y:11,rx:4,ry:2},{x:8,y:13,rx:2,ry:1}],
      [{x:5,y:6,rx:3,ry:1},{x:10,y:10,rx:4,ry:2},{x:7,y:12,rx:2,ry:1}],
    ];
    for(const rp of gRipples[w]){
      // draw pixel ellipse by scanning
      for(var rr=-rp.ry;rr<=rp.ry;rr++){
        var frac=1-(rr*rr)/(rp.ry*rp.ry+0.01);
        var hw2=Math.round(rp.rx*Math.sqrt(Math.max(0,frac)));
        if(hw2<1) continue;
        var yy2=rp.y+rr; if(yy2<0||yy2>=TS) continue;
        // draw border only (2 pixels left and right)
        for(var edge=0;edge<2;edge++){
          var xx2=rp.x+(edge?hw2:-hw2); if(xx2<0||xx2>=TS) continue;
          xc.fillStyle=Math.abs(rr)===rp.ry?PAL.LAKE_DEEP:PAL.LAKE_HI;
          xc.fillRect(xx2,yy2,1,1);
        }
      }
    }
    // glint
    xc.fillStyle=PAL.LAKE_GLINT;
    xc.fillRect((3+w*3)%TS,(2+w*2)%TS,1,1);
    xc.fillRect((10+w*2)%TS,(8+w*3)%TS,1,1);
    SPR['lake'+w]=c;
  }

  // ============================================================
  // DRY SAND — static, detailed sand grain texture
  // ============================================================
  function rndS(n){ return ((Math.sin(n*45.7)*23187.31)%1+1)%1; }
  { const c=mkCanvas(TS,TS), xc=ctxOf(c);
    // EVEN COLOR SAND: 1-tone flat background, only a few very light grains (low contrast)
    xc.fillStyle=PAL.SAND; xc.fillRect(0,0,TS,TS);
    for(var i=0;i<5;i++){
      var sx2=(rndS(i*3.1)*TS)|0, sy2=(rndS(i*5.7+2)*TS)|0;
      xc.fillStyle=(i%2===0)?PAL.SAND_DRY:PAL.SAND_DK;  // light/dark very close to SAND
      xc.fillRect(sx2,sy2,1,1);
    }
    SPR['sand']=c; }

  // ============================================================
  // WET SAND — tile displayed after waves recede
  // ============================================================
  { var wtc=mkCanvas(TS,TS), wtx=ctxOf(wtc);
    wtx.fillStyle=PAL.SAND_WET; wtx.fillRect(0,0,TS,TS);
    for(var i=0;i<20;i++){
      wtx.fillStyle=[PAL.SAND_SOAK,PAL.SAND,PAL.SAND_WET][i%3];
      wtx.fillRect((rndS(i+50)*TS)|0,(rndS(i+55)*TS)|0,1,1);
    }
    // Small puddles accumulate
    wtx.fillStyle=PAL.WATER_SURF;
    wtx.fillRect(2,5,4,1); wtx.fillRect(3,4,2,1); wtx.fillRect(3,6,2,1);
    wtx.fillStyle=PAL.WATER_GLINT; wtx.fillRect(3,5,1,1);
    wtx.fillStyle=PAL.WATER_SURF;
    wtx.fillRect(10,11,4,1); wtx.fillRect(11,10,2,1); wtx.fillRect(11,12,2,1);
    wtx.fillStyle=PAL.WATER_GLINT; wtx.fillRect(11,11,1,1);
    SPR['wetSand']=wtc; }

  // ============================================================
  // NEW TERRAIN — cobble(5), deck(6), mud(7), bridge(8)
  // ============================================================
  function tRnd(n){ return ((Math.sin(n*91.7)*43758.5453)%1+1)%1; }
  // CObblestone
  { var c=mkCanvas(TS,TS), x=ctxOf(c);
    px(x,PAL.ROCK_SH,0,0,TS,TS); // background mortar
    var cob=[[1,1,9,6],[11,1,9,5],[1,8,6,5],[8,8,6,6],[15,7,5,7],[1,14,8,6],[10,15,10,5],[15,1,5,5]];
    for(var i=0;i<cob.length;i++){ var s=cob[i];
      px(x,PAL.ROCK,s[0],s[1],s[2],s[3]);
      px(x,PAL.ROCK_LT,s[0],s[1],s[2]-1,Math.max(1,s[3]-2));
      px(x,PAL.ROCK_HI,s[0],s[1],Math.max(1,(s[2]/2)|0),1);
      px(x,PAL.ROCK_DK,s[0]+s[2]-1,s[1]+1,1,s[3]-1);
    }
    SPR['cobble']=c; }
  // WOODEN FLOOR (wood deck)
  { var c=mkCanvas(TS,TS), x=ctxOf(c);
    px(x,PAL.WOOD,0,0,TS,TS);
    for(var py=0;py<TS;py+=5){ px(x,PAL.WOOD_DARK,0,py,TS,1); px(x,PAL.WOOD_HI,0,py+1,TS,1); px(x,PAL.WOOD_MID,0,py+3,TS,1); }
    px(x,PAL.STUMP_DK,4,0,1,TS); px(x,PAL.STUMP_DK,14,0,1,TS); // vertical circuit
    for(var py=2;py<TS;py+=5){ px(x,PAL.WOOD_DARK,5,py,1,1); px(x,PAL.WOOD_DARK,15,py,1,1); } // nail
    SPR['deck']=c; }
  // MUD (mud)
  { var c=mkCanvas(TS,TS), x=ctxOf(c);
    px(x,PAL.SOIL_WET,0,0,TS,TS);
    for(var i=0;i<10;i++){ var mx=(tRnd(i+1)*TS)|0,my=(tRnd(i+9)*TS)|0;
      px(x,[PAL.SOIL_TILLED,PAL.SAND_DARK,PAL.SAND_SOAK][i%3],mx,my,2,1); }
    px(x,PAL.WATER_MID,6,9,5,3); px(x,PAL.WATER_SURF,7,9,3,1); px(x,PAL.WATER_HI,8,9,1,1); // puddle
    px(x,PAL.SAND_DARK,2,15,6,2); px(x,PAL.SAND_DARK,13,4,5,2);
    SPR['mud']=c; }
  // WOODEN BRIDGE (bridge over water) — horizontal plank floor, raised edge
  { var c=mkCanvas(TS,TS), x=ctxOf(c);
    // plank background
    px(x,PAL.WOOD,0,0,TS,TS);
    // Horizontal planks: one bar every 4px, dark separation + highlight above
    for(var py=0;py<TS;py+=4){
      px(x,PAL.WOOD_DARK,0,py,TS,1);    // gap between bars
      px(x,PAL.WOOD_HI,  0,py+1,TS,1);  // Bright edge at the top of the bar
      px(x,PAL.WOOD_MID, 0,py+3,TS,1);  // light shadow of the bar legs
    }
    // The wood grain is speckled to make it less flat
    px(x,PAL.WOOD_DARK,5,2,1,1); px(x,PAL.WOOD_DARK,12,6,1,1);
    px(x,PAL.WOOD_DARK,3,10,1,1); px(x,PAL.WOOD_DARK,14,13,1,1);
    px(x,PAL.WOOD_HI,9,3,1,1); px(x,PAL.WOOD_HI,7,11,1,1);
    // The edges of the boards on both sides (the edge of the foot rail) are bold
    px(x,PAL.WOOD_DARK,0,0,1,TS); px(x,PAL.WOOD_DARK,TS-1,0,1,TS);
    px(x,PAL.OUTLINE,0,0,1,TS); px(x,PAL.OUTLINE,TS-1,0,1,TS);
    SPR['bridge']=c; }
}

/* ====== CROP SPRITES (4 stages each) ====== */
function bakeCrops(){
  for(const id in CROPS){
    const cr=CROPS[id]; SPR['crop_'+id]=[];
    for(let st=0;st<4;st++){
      const c=mkCanvas(TS,TS), x=ctxOf(c);
      if(st===0){
        px(x,PAL.LEAF_DK,7,11,2,3); px(x,PAL.LEAF,6,10,2,2); px(x,PAL.LEAF,9,10,2,2);
      } else if(st===1){
        px(x,PAL.LEAF_DK,7,8,2,6); px(x,PAL.LEAF,5,8,2,3); px(x,PAL.LEAF,10,8,2,3); px(x,PAL.LEAF,6,6,4,2);
      } else if(st===2){
        px(x,PAL.LEAF_DK,6,6,5,8); px(x,PAL.LEAF,5,5,7,4); px(x,cr.color,7,9,3,3);
        px(x,cr.accent,8,10,2,2); px(x,PAL.LEAF_DK,5,8,2,3); px(x,PAL.LEAF_DK,10,8,2,3);
      } else {
        px(x,PAL.LEAF_DK,5,4,7,10); px(x,PAL.LEAF,4,5,9,5);
        px(x,cr.color,6,3,5,5); px(x,cr.accent,7,4,3,3);
        px(x,PAL.CLOUD_HI,8,4,1,1);
      }
      SPR['crop_'+id].push(c);
    }
  }
}

/* ====== PLAYER SPRITES (4 dir x 2 frame) ======
   Canvas: 20×38px
   Layout:
     row 0- 3 : hair (baked last, overlaid)
     row 1-11: round head 10×10
     row 11-13 : neck
     row 12-24 : body/hoodie (12px high)
     row 24-33 : pants/legs (9px)
     row 33-37 : shoes (4px)
     row 37 : shadow
*/
function bakePlayer(){
  var PW=24, PH=38;   // width 24 (margin 2 on each side for arm/leg span when walking); art drawn in 2..21
  var HAIR   ='#1a2038';
  var HAIR_MID='#252d4a';
  var HAIR_HI ='#303860';
  var SKIN    =PAL.PLAYER_SKIN;
  var SKIN_SH ='#d4b89a';
  var SKIN_HI ='#fdf0e0';
  var EYE     ='#5a8080';
  var EYE_PU  ='#2d4a4a';   // dark pupils
  var EYE_HI  ='#cfeae8';   // bright dots
  var EYE_WH  ='#f4f9f7';   // whites of eyes
  var HOOD    ='#2a3560';
  var HOOD_LT ='#3a4878';
  var HOOD_SH ='#1a2240';
  var HOOD_MID='#222d50';
  var HOOD_ACC='#1e2848';
  var PANTS   ='#c8a87a';
  var PANTS_SH='#a88860';
  var PANTS_HI='#dcc090';
  var PANTS_MID='#b89870';
  var SHOE    ='#3a3028';
  var SHOE_HI ='#504540';
  var SHOE_MID='#443830';
  var SHDW    ='rgba(50,35,20,0.22)';
  var NECK    ='#e8d0b8';

  // ---- layout area ----
  var HEAD_Y=1;   // top of head (under hair)
  var HEAD_H=10;  // head height → round head 10×10
  var NECK_Y=HEAD_Y+HEAD_H-1; // =10
  var BODY_Y=NECK_Y+2;        // =12
  var BODY_H=12;               // body hoodie
  var LEG_Y=BODY_Y+BODY_H;    // =24
  var LEG_H=9;                 // pants
  var SHOE_Y=LEG_Y+LEG_H;     // =33
  var SHOE_H=4;

  // Minecraft-style WALK: 4 frames/direction. reverse phase stride (arms ↔ legs) + undulating body.
  //  frame 0 = standing still (idle uses frame 0), 1 = right stride, 2 = standing, 3 = left stride
  var WF=4;
  var SWING=[0, 1, 0, -1];   // stride (−1..1): legs/arms swing opposite each other
  var BOB  =[0, 1, 0,  1];   // body nhấp lên (px) ở 2 nhịp giữa sải
  var dirs=['down','up','left','right'];
  for(var di=0;di<dirs.length;di++){
    var dir=dirs[di];
    SPR['player_'+dir]=[];
    for(var fr=0;fr<WF;fr++){
      var c=mkCanvas(PW,PH), x=ctxOf(c);
      var sw=SWING[fr], bob=BOB[fr];
      var fwd=(dir==='right')?1:(dir==='left')?-1:0;   // "front" direction for horizontal viewing angle
      var stride=Math.round(sw*2);                      // translate feet/arms in stride (px, fit frame)
      var fSh = fwd*stride;                             // FRONT leg/arm offset (proximal)
      var bSh = -fwd*stride;                            // REAR leg offset (distal) — reverse
      var backLift = (sw!==0 && fwd!==0)?1:0;           // lift the back heel at both extremes of the stride (horizontal angle)
      var frontStep = (sw>0)?1:0, backStep=(sw<0)?1:0;  // Footsteps for front/rear view

      // shadow under feet (FIXED — does not move with the body); center = PW/2 = 12
      x.fillStyle=SHDW;
      x.beginPath(); x.ellipse(12,PH-1,7,2,0,0,Math.PI*2); x.fill();

      // translate art +2 (align to center of frame 24) + undulating 'bob' (remove shadow)
      x.save(); x.translate(2,-bob);

      // ============================================================
      // SHOES — 4px high, flat sole
      // ============================================================
      if(dir==='left'){
        var bY=SHOE_Y-backLift;                          // The back shoe lifts the heel when striding
        // front shoe (near) — translated in strides fSh
        px(x,SHOE,    4+fSh,SHOE_Y,  7,SHOE_H);
        px(x,SHOE_HI, 4+fSh,SHOE_Y,  4,1);
        px(x,SHOE_MID,4+fSh,SHOE_Y+1,3,2);
        px(x,SHOE,    3+fSh,SHOE_Y+1,2,SHOE_H-1); // The tip of the shoe sticks out to the left
        // back shoe (far, darker) — reverse translation bSh
        px(x,SHOE_MID,10+bSh,bY, 6,SHOE_H);
        px(x,SHOE,    10+bSh,bY+1,3,2);
      } else if(dir==='right'){
        var bY=SHOE_Y-backLift;
        // front shoe (near)
        px(x,SHOE,    9+fSh,SHOE_Y,  7,SHOE_H);
        px(x,SHOE_HI, 9+fSh,SHOE_Y,  4,1);
        px(x,SHOE_MID,9+fSh,SHOE_Y+1,3,2);
        px(x,SHOE,   15+fSh,SHOE_Y+1,2,SHOE_H-1); // The toe of the shoe protrudes to the right
        // rear shoe (far)
        px(x,SHOE_MID,4+bSh,bY,  6,SHOE_H);
        px(x,SHOE,    4+bSh,bY+1,3,2);
      } else {
        // front/rear view: 2 legs step alternately (legs step = lower 1px)
        var lyL=SHOE_Y+frontStep, lyR=SHOE_Y+backStep;
        // left shoe
        px(x,SHOE,    2,lyL,  6,SHOE_H);
        px(x,SHOE_HI, 2,lyL,  3,1);
        px(x,SHOE_MID,2,lyL+1,2,2);
        px(x,SHOE,    1,lyL+1,2,SHOE_H-1);
        // right shoe
        px(x,SHOE,   12,lyR,  6,SHOE_H);
        px(x,SHOE_HI,12,lyR,  3,1);
        px(x,SHOE_MID,12,lyR+1,2,2);
        px(x,SHOE,   16,lyR+1,2,SHOE_H-1);
      }

      // ============================================================
      // PANTS/LEGS — 9px high
      // ============================================================
      if(dir==='left'){
        var bH=LEG_H-backLift;                            // The back leg flexes when the heel is lifted
        // forelimb (proximal) — translates fSh
        px(x,PANTS,    5+fSh,LEG_Y,  4,LEG_H);
        px(x,PANTS_HI, 5+fSh,LEG_Y,  1,LEG_H);
        px(x,PANTS_MID,6+fSh,LEG_Y+1,2,LEG_H-1);
        px(x,PANTS_SH, 8+fSh,LEG_Y,  1,LEG_H);
        // hind leg (distal, dark) — translates bSh, contracts bH
        px(x,PANTS_SH,11+bSh,LEG_Y,  4,bH);
        px(x,PANTS_MID,12+bSh,LEG_Y+1,2,bH-1);
      } else if(dir==='right'){
        var bH=LEG_H-backLift;
        // front legs (near)
        px(x,PANTS,   11+fSh,LEG_Y,  4,LEG_H);
        px(x,PANTS_HI,11+fSh,LEG_Y,  1,LEG_H);
        px(x,PANTS_MID,12+fSh,LEG_Y+1,2,LEG_H-1);
        px(x,PANTS_SH,14+fSh,LEG_Y,  1,LEG_H);
        // hind leg (distal)
        px(x,PANTS_SH, 5+bSh,LEG_Y,  4,bH);
        px(x,PANTS_MID, 6+bSh,LEG_Y+1,2,bH-1);
      } else {
        // front/back view: stepping leg extended by 1px (lower shoe contact)
        var hL=LEG_H+frontStep, hR=LEG_H+backStep;
        // left foot
        px(x,PANTS,    2,LEG_Y,  4,hL);
        px(x,PANTS_HI, 2,LEG_Y,  1,hL);
        px(x,PANTS_MID,3,LEG_Y+1,2,hL-1);
        px(x,PANTS_SH, 5,LEG_Y+1,1,hL-1);
        // right foot
        px(x,PANTS,    12,LEG_Y,  4,hR);
        px(x,PANTS_HI, 12,LEG_Y,  1,hR);
        px(x,PANTS_MID,13,LEG_Y+1,2,hR-1);
        px(x,PANTS_SH, 15,LEG_Y+1,1,hR-1);
      }

      // ============================================================
      // BODY/HOODIE — 12px high
      // ============================================================
      px(x,HOOD,    2,BODY_Y,  16,BODY_H);
      // highlight left
      px(x,HOOD_LT, 2,BODY_Y,   3,BODY_H);
      px(x,HOOD_LT, 3,BODY_Y,   2,BODY_H);
      // shadow right
      px(x,HOOD_SH,15,BODY_Y,   3,BODY_H);
      px(x,HOOD_SH,14,BODY_Y+1, 1,BODY_H-1);
      // central mid
      px(x,HOOD_MID,5,BODY_Y+1,9,BODY_H-1);
      // middle pull line
      px(x,HOOD_ACC,9,BODY_Y,   2,BODY_H);
      // neckline
      px(x,HOOD_SH, 7,BODY_Y,   6,2);
      // bag
      if(dir==='down'||dir==='up'){
        px(x,HOOD_SH,4,BODY_Y+7, 4,4);  px(x,HOOD_MID,5,BODY_Y+8, 2,3);
        px(x,HOOD_SH,12,BODY_Y+7,4,4);  px(x,HOOD_MID,13,BODY_Y+8,2,3);
      }

      // ============================================================
      // HANDS — along the body, arms down past the waist
      // ============================================================
      // swing the arm REVERSE with the leg on the same side (Minecraft characteristic)
      var aF=bSh, aB=fSh;                 // front arms opposite front legs; The back hand is opposite the back leg
      if(dir==='left'){
        // front hand (left, highlight) — translate aF
        px(x,HOOD_LT, 0+aF,BODY_Y,   3,BODY_H-1);
        px(x,HOOD_MID,1+aF,BODY_Y+1, 2,BODY_H-2);
        px(x,SKIN,    0+aF,BODY_Y+BODY_H-2,3,3);
        px(x,SKIN_HI, 0+aF,BODY_Y+BODY_H-2,2,1);
        px(x,SKIN_SH, 2+aF,BODY_Y+BODY_H-1,1,2);
        // back hand (right, shadow) — translate aB
        px(x,HOOD_SH,17+aB,BODY_Y+1,2,BODY_H-2);
        px(x,SKIN_SH,17+aB,BODY_Y+BODY_H-2,2,3);
      } else if(dir==='right'){
        // front hand (right) — translates aF
        px(x,HOOD_SH,17+aF,BODY_Y,   3,BODY_H-1);
        px(x,HOOD_MID,17+aF,BODY_Y+1,2,BODY_H-2);
        px(x,SKIN,   17+aF,BODY_Y+BODY_H-2,3,3);
        px(x,SKIN_HI,17+aF,BODY_Y+BODY_H-2,2,1);
        px(x,SKIN_SH,19+aF,BODY_Y+BODY_H-1,1,2);
        // back hand (left) — translate aB
        px(x,HOOD_LT, 0+aB,BODY_Y+1, 2,BODY_H-2);
        px(x,SKIN_SH, 0+aB,BODY_Y+BODY_H-2,2,3);
      } else {
        // front/rear view: 2 arms swing gently in and out against the legs (1px)
        var aL=-frontStep, aR=backStep;   // left hand back when left foot steps; right hand backwards
        px(x,HOOD_LT, 0+aL,BODY_Y+1, 2,BODY_H-2);
        px(x,SKIN,    0+aL,BODY_Y+BODY_H-2,2,3);
        px(x,SKIN_HI, 0+aL,BODY_Y+BODY_H-2,1,1);
        px(x,HOOD_SH,18+aR,BODY_Y+1, 2,BODY_H-2);
        px(x,SKIN,   18+aR,BODY_Y+BODY_H-2,2,3);
        px(x,SKIN_SH,19+aR,BODY_Y+BODY_H-1,1,2);
      }

      // ============================================================
      // STOCK
      // ============================================================
      px(x,NECK,    7,NECK_Y,6,3);
      px(x,SKIN_SH, 8,NECK_Y+1,4,2);

      // ============================================================
      // HEAD — round 10×10 (use nearly full px + cut corners)
      // ============================================================
      // Round base layer — smoother curved top (less flat)
      //  row HEAD_Y+0 : col 6..13 (8px) ← narrow curved tip
      //  row HEAD_Y+1 : col 4..15 (12px)
      //  row HEAD_Y+2 : col 3..16 (14px)
      //  row HEAD_Y+3..7 : col 2..17 (16px)
      //  row HEAD_Y+8 : col 3..16 (14px)
      //  row HEAD_Y+9 : col 4..15 (12px) ← tapered chin
      px(x,SKIN,6, HEAD_Y,   8,1);
      px(x,SKIN,4, HEAD_Y+1,12,1);
      px(x,SKIN,3, HEAD_Y+2,14,1);
      px(x,SKIN,2, HEAD_Y+3,16,5);
      px(x,SKIN,3, HEAD_Y+8,14,1);
      px(x,SKIN,4, HEAD_Y+9,12,1);
      // highlight left (ánh sáng từ trái) — ôm theo chỏm cong mới
      px(x,SKIN_HI,3, HEAD_Y+3,4,5);
      px(x,SKIN_HI,4, HEAD_Y+2,3,2);
      px(x,SKIN_HI,5, HEAD_Y+1,3,1);
      px(x,SKIN_HI,6, HEAD_Y,  2,1);
      // shadow right — bo theo viền phải
      px(x,SKIN_SH,14,HEAD_Y+2,3,7);
      px(x,SKIN_SH,13,HEAD_Y+8,3,1);
      px(x,SKIN_SH,12,HEAD_Y+9,3,1);
      // chin
      px(x,SKIN_SH,5,HEAD_Y+9,10,1);
      // tai
      if(dir==='down'||dir==='up'){
        px(x,SKIN,  1,HEAD_Y+3,2,5); px(x,SKIN_SH,1,HEAD_Y+7,1,1); // left ear
        px(x,SKIN, 17,HEAD_Y+3,2,5); px(x,SKIN_SH,18,HEAD_Y+7,1,1); // right ear
      } else if(dir==='left'){
        px(x,SKIN, 17,HEAD_Y+3,2,5); px(x,SKIN_SH,18,HEAD_Y+7,1,1);
      } else {
        px(x,SKIN,  1,HEAD_Y+3,2,5); px(x,SKIN_SH,1,HEAD_Y+7,1,1);
      }

      // ============================================================
      // EYES
      // ============================================================
      // Look at row HEAD_Y+4..6
      // 2×2 small eyes: white + 1px pupil + light dot → natural, NOT protruding like a fly
      if(dir==='down'){
        // LEFT eye (col 6..7)
        px(x,EYE_WH,6,HEAD_Y+4,2,2);          // albumen
        px(x,EYE_PU,6,HEAD_Y+5,2,1);          // pupil (bottom)
        px(x,EYE_PU,7,HEAD_Y+4,1,1);          // pupil rim
        px(x,EYE_HI,6,HEAD_Y+4,1,1);          // bright dots góc trên-trái
        // RIGHT eye (col 11..12)
        px(x,EYE_WH,11,HEAD_Y+4,2,2);
        px(x,EYE_PU,11,HEAD_Y+5,2,1);
        px(x,EYE_PU,12,HEAD_Y+4,1,1);
        px(x,EYE_HI,11,HEAD_Y+4,1,1);
        // thin eyebrows
        px(x,HAIR,6,HEAD_Y+3,2,1); px(x,HAIR,11,HEAD_Y+3,2,1);
        // small nose
        px(x,SKIN_SH,9,HEAD_Y+6,1,1);
        // mouth smiled slightly
        px(x,SKIN_SH,8,HEAD_Y+8,4,1);
        px(x,SKIN_HI,9,HEAD_Y+7,2,1);
      } else if(dir==='up'){
        // looked up — couldn't see his face
      } else if(dir==='left'){
        px(x,EYE_WH,6,HEAD_Y+4,2,2);
        px(x,EYE_PU,6,HEAD_Y+5,2,1); px(x,EYE_PU,6,HEAD_Y+4,1,1);
        px(x,EYE_HI,7,HEAD_Y+4,1,1);
        px(x,HAIR,6,HEAD_Y+3,2,1);
        px(x,SKIN_SH,5,HEAD_Y+6,1,1); // nose
        px(x,SKIN_SH,6,HEAD_Y+8,3,1); // mouth
      } else {
        px(x,EYE_WH,12,HEAD_Y+4,2,2);
        px(x,EYE_PU,12,HEAD_Y+5,2,1); px(x,EYE_PU,13,HEAD_Y+4,1,1);
        px(x,EYE_HI,12,HEAD_Y+4,1,1);
        px(x,HAIR,12,HEAD_Y+3,2,1);
        px(x,SKIN_SH,13,HEAD_Y+6,1,1);
        px(x,SKIN_SH,11,HEAD_Y+8,3,1);
      }

      // ============================================================
      // HAIR — drawn last, over the head
      // ============================================================
      // Government block 4 rows on top
      px(x,HAIR,    3,0,14,4);
      px(x,HAIR_MID,4,1,12,3);
      px(x,HAIR_HI, 5,1, 8,2);
      // ruffled left
      px(x,HAIR,    2,0, 4,2); px(x,HAIR,1,1,2,3);
      px(x,HAIR_MID,3,0, 3,2); px(x,HAIR_MID,2,2,2,2);
      // ruffled right
      px(x,HAIR,   14,0, 4,2); px(x,HAIR,17,1,2,3);
      px(x,HAIR_MID,13,0,3,2); px(x,HAIR_MID,15,2,2,2);
      // ruffled middle peak
      px(x,HAIR_MID,8,0,4,1); px(x,HAIR_HI,9,0,2,1);
      // sideburns (flowing along the face)
      px(x,HAIR,    3,2,1,6);
      px(x,HAIR,   16,2,1,6);
      px(x,HAIR_MID,2,3,2,4);
      px(x,HAIR_MID,16,3,2,4);

      if(dir==='up'){
        // look up - see the nape of the neck, covered with hair
        px(x,HAIR,    3,HEAD_Y,14,HEAD_H);
        px(x,HAIR_MID,4,HEAD_Y+1,12,HEAD_H-2);
        px(x,HAIR_HI, 5,HEAD_Y+2,8,HEAD_H-4);
        px(x,HAIR,    4,HEAD_Y+HEAD_H-2,2,4);
        px(x,HAIR,   14,HEAD_Y+HEAD_H-2,2,4);
        px(x,HAIR_MID,6,HEAD_Y+HEAD_H-1,2,3);
        px(x,HAIR_MID,12,HEAD_Y+HEAD_H-1,2,3);
      }

      x.restore();   // undulating 'bob' finish
      SPR['player_'+dir].push(c);
    }
  }
  bakeDig();        // background digging animation (8 frames, left/right direction)
  bakeChop();       // Tree cutting animation (6 frames, left/right direction)
  bakeBuild();      // Wall building animation (6 frames, left/right direction)
  bakeCarry();      // animation carrying a wooden bundle and walking (6 frames, left/right direction)
  bakeCarryHold();  // standing position holding a bundle of wood (2 frame shrugs, stage 'Carrying materials')
  bakeRaise();      // framing animation — hammering (6 frames 1 blow, left/right direction)
  bakeRoof();       // roofing animation — tiling (6 frame loop, left/right direction)
  bakeFinish();     // celebration animation — waving to show off the house (6 frame loop; runs after construction is completed)
  bakePaint();      // house painting animation — roller (6 frame loop, left/right direction; 'Finishing' stage)
}

/* ====== DIG ANIMATION (digging the foundation — "Foundation pouring" phase) ======
   8 frames: inserting shovel → shoveling → lifting → lifting → lowering. Refer to 8 sample photos.
   Canvas 44×42: person anchored to the LEFT (column 3..18), shovel reaching to the RIGHT (to x≈42)
   so that the handle + blade + ground will NOT be cut at the edge.
   IMPORTANT: FIXED STANDING legs (bottom row ~38); only BODY+HEAD folded along 'bend'.
   SPR['player_dig_right'] / SPR['player_dig_left'] = array of 8 canvases.
*/
function bakeDig(){
  // GRID 2× high resolution (96×92) → render scaled to normal character size.
  var CW=96, CH=92;
  var HAIR='#1a2038', HAIR_MID='#252d4a', HAIR_HI='#303860';
  var SKIN=PAL.PLAYER_SKIN, SKIN_SH='#d4b89a', SKIN_HI='#fdf0e0';
  var EYE_WH='#f4f9f7', EYE_PU='#2d4a4a';
  var HOOD='#2a3560', HOOD_LT='#3a4878', HOOD_SH='#1a2240', HOOD_MID='#222d50', HOOD_ACC='#1e2848';
  var PANTS='#c8a87a', PANTS_SH='#a88860', PANTS_HI='#dcc090', PANTS_MID='#b89870';
  var SHOE='#2a3550', SHOE_HI='#3a4870', SHOE_MID='#222c44';   // dark blue shoes (according to photo)
  var SHAFT='#6e4226', SHAFT_HI='#8a5a36', SHAFT_DK='#4a2c16';   // Dark brown wooden shovel handle
  var BLADE='#b0b6be', BLADE_HI='#dde0e6', BLADE_DK='#5c626a';   // metal shovel blade
  var DIRT='#6e4a2c', DIRT_HI='#946a3e', DIRT_DK='#3e2a0e';      // land

  // FOLLOW 8 SAMPLE PHOTOS. Parameters per frame:
  //  bodyAng = body angle relative to vertical (rad). 0=straight, large=front-right bend.
  //  ang = angle of shovel handle relative to horizontal. >0 bow down (plug/scoop); <0 raised.
  //  reach = push the handle away from the shoulder along the handle (unit 2×).
  //  knee = Knee BEND (px 2×): ​​high when pinning/tapping, 0 when standing and throwing.
  //  load = 0..2 land on blade; splash = 0..2 splash soil.
  //  Trajectory: 1 kneeling deeply (+45°) → 4 full ground → 5 standing up high (−45°) → 8 kneeling back.
  var F=[
    {bodyAng:0.88, ang: 0.54, reach: 2, knee:7, load:0, splash:0},  // 1 kneels deeply and puts the shovel down
    {bodyAng:0.76, ang: 0.42, reach: 2, knee:6, load:1, splash:1},  // 2 presses, dirt sticks to tongue
    {bodyAng:0.56, ang: 0.22, reach: 3, knee:4, load:2, splash:1},  // 3 scooped up, lots of soil
    {bodyAng:0.40, ang:-0.04, reach: 4, knee:3, load:2, splash:0},  // 4 horizontal lift, FULL land
    {bodyAng:0.04, ang:-0.62, reach: 4, knee:0, load:2, splash:0},  // 5 stand straight, raise the highest
    {bodyAng:0.18, ang:-0.34, reach: 3, knee:1, load:0, splash:2},  // 6 kicked up the ground, the tongue was empty
    {bodyAng:0.54, ang: 0.18, reach: 3, knee:4, load:0, splash:1},  // 7 kneels down and lowers the shovel
    {bodyAng:0.76, ang: 0.46, reach: 2, knee:6, load:0, splash:0},  // 8 kneels down, about to plug
  ];

  var C={HAIR:HAIR,HAIR_MID:HAIR_MID,HAIR_HI:HAIR_HI,SKIN:SKIN,SKIN_SH:SKIN_SH,SKIN_HI:SKIN_HI,
    EYE_WH:EYE_WH,EYE_PU:EYE_PU,HOOD:HOOD,HOOD_LT:HOOD_LT,HOOD_SH:HOOD_SH,HOOD_MID:HOOD_MID,HOOD_ACC:HOOD_ACC,
    PANTS:PANTS,PANTS_SH:PANTS_SH,PANTS_HI:PANTS_HI,PANTS_MID:PANTS_MID,SHOE:SHOE,SHOE_HI:SHOE_HI,SHOE_MID:SHOE_MID,
    SHAFT:SHAFT,SHAFT_HI:SHAFT_HI,SHAFT_DK:SHAFT_DK,BLADE:BLADE,BLADE_HI:BLADE_HI,BLADE_DK:BLADE_DK,
    DIRT:DIRT,DIRT_HI:DIRT_HI,DIRT_DK:DIRT_DK};

  var arrR=[], arrL=[];
  for(var fi=0; fi<8; fi++){
    var c=mkCanvas(CW,CH), x=ctxOf(c);
    drawDigFrame(x, F[fi], C, CW, CH);
    arrR.push(c);
    var cl=mkCanvas(CW,CH), xl=ctxOf(cl);
    xl.translate(CW,0); xl.scale(-1,1); xl.drawImage(c,0,0);
    arrL.push(cl);
  }
  SPR['player_dig_right']=arrR;
  SPR['player_dig_left']=arrL;
}

// Draw a mining frame at GRID 2× (all sizes ×2). Anchor left, lands row 76, shovel reaches right.
// Drawing order: legs → body → head → handle + shovel blade → SOIL (put last to always see clearly).
function drawDigFrame(x, p, C, CW, CH){
  var px=function(col,X,Y,W,H){ x.fillStyle=col; x.fillRect(X,Y,W,H); };
  var GROUND=76;           // ground row (bottom of shoe) — 2×
  var HIPX=22;             // hip center (x) — 2×
  var ba=p.bodyAng;
  var sinB=Math.sin(ba), cosB=Math.cos(ba);
  var knee=p.knee;         // lordosis (hip drop)

  // ===== ball under feet (flares out when kneeling) =====
  x.fillStyle='rgba(50,35,20,0.22)';
  x.beginPath(); x.ellipse(HIPX+4,GROUND+2,20+knee,4,0,0,Math.PI*2); x.fill();

  // ===== TAN TAN'S LEGS have MOTIONS: kneeling → low & wide knees; standing → stretching =====
  // The hips drop down with the knees. Thigh connects hip→knee, leg connects knee→foot (foot FIXED in GROUND).
  var hipY=GROUND-24+knee;          // Waist: bends a lot → lower hipY
  // ---- REAR leg (left): straighten back ----
  var bkFootX=HIPX-15;              // hind feet fixed
  var bkKneeX=HIPX-9, bkKneeY=hipY+10-Math.round(knee*0.4);
  drawLimb(px, C.PANTS, C.PANTS_HI, C.PANTS_SH, HIPX-6,hipY+2, bkKneeX,bkKneeY, bkFootX,GROUND-4, 6, true);
  px(C.SHOE,    bkFootX-3, GROUND-5, 11, 5);   // rear shoes
  px(C.SHOE_MID,bkFootX-3, GROUND-1, 10, 1);
  px(C.SHOE_HI, bkFootX-3, GROUND-5, 5, 1);
  // ----FRONT leg (right): bend your knees forward-right ----
  var ftFootX=HIPX+12;
  var ftKneeX=HIPX+10+Math.round(knee*0.5), ftKneeY=hipY+8-Math.round(knee*0.2);
  drawLimb(px, C.PANTS, C.PANTS_HI, C.PANTS_SH, HIPX+5,hipY+2, ftKneeX,ftKneeY, ftFootX,GROUND-4, 7, false);
  px(C.SHOE,    ftFootX-2, GROUND-5, 13, 5);   // front shoes
  px(C.SHOE_HI, ftFootX-2, GROUND-5, 7, 1);
  px(C.SHOE_MID,ftFootX-2, GROUND-1, 11, 1);

  // ===== BODY inclined to bodyAng around hips (grid 2×) =====
  var TORSO=18;
  var shoulderX=Math.round(HIPX + sinB*TORSO);
  var shoulderY=Math.round(hipY  - cosB*TORSO);
  var steps=Math.max(TORSO, Math.round(Math.hypot(shoulderX-HIPX, hipY-shoulderY)));
  for(var t=0;t<=steps;t++){
    var f=t/steps;
    var cx=Math.round(HIPX + (shoulderX-HIPX)*f);
    var cy=Math.round(hipY  + (shoulderY-hipY)*f);
    px(C.HOOD,    cx-8, cy, 18, 2);
    px(C.HOOD_LT, cx-8, cy, 4, 2);
    px(C.HOOD_SH, cx+6, cy, 4, 2);
  }
  // middle zip line + middle silhouette
  px(C.HOOD_ACC, Math.round((HIPX+shoulderX)/2)-1, Math.round((hipY+shoulderY)/2)-3, 3, 7);
  px(C.HOOD_MID, shoulderX-4, shoulderY+3, 8, 6);

  // ===== BIG CHIBI HEAD (~26×24) tilted along the body =====
  var HW=26, HH=24;
  var hcx=Math.round(shoulderX + sinB*12);
  var hcy=Math.round(shoulderY - cosB*12);
  var hx=hcx-HW/2, hy=hcy-HH/2;
  // face — rounded block
  px(C.SKIN, hx+2, hy+4, HW-4, HH-6);
  px(C.SKIN, hx+4, hy+2, HW-8, 2);
  px(C.SKIN, hx+4, hy+HH-4, HW-8, 2);
  px(C.SKIN_SH, hx+HW-8, hy+6, 6, HH-10);   // shadow right
  px(C.SKIN_HI, hx+2, hy+6, 4, HH-12);      // highlight left
  // eyes looking toward the shovel
  var eyeDown=(ba>0.4)?2:0;
  px(C.EYE_WH, hx+16, hy+10+eyeDown, 4, 4);
  px(C.EYE_PU, hx+18, hy+12+eyeDown, 2, 2);
  px(C.HAIR,   hx+16, hy+8+eyeDown, 5, 2);    // eyebrows
  // curly hair
  px(C.HAIR,    hx+0,  hy-2, HW, 10);
  px(C.HAIR_MID,hx+2,  hy,   HW-4, 6);
  px(C.HAIR_HI, hx+6,  hy,   10, 2);
  px(C.HAIR,    hx-2,  hy+2, 4, 8);           // apricot fruit
  px(C.HAIR,    hx+HW-2, hy+2, 4, 6);         // tomorrow right
  px(C.HAIR_MID,hx+4,  hy-4, HW-10, 4);       // ruffled top

  // ===== SHOWEL + 2 HANDS (hand held near shoulder) =====
  var gx=shoulderX+4+p.reach, gy=shoulderY+8;
  px(C.HOOD_LT, shoulderX+2, shoulderY+4, 6, 8);   // sleeve connecting shoulder→sleeve
  drawShovel(px, C, gx, gy, p);
}

// Draw a limb (thigh+shin) along 2 segments hip→knee→foot, thick w, with highlight/shadow. back=true → dark tone.
function drawLimb(px, base, hi, sh, hipX,hipY, kneeX,kneeY, footX,footY, w, back){
  function seg(x0,y0,x1,y1){
    var n=Math.max(Math.abs(x1-x0),Math.abs(y1-y0),1);
    for(var i=0;i<=n;i++){
      var ix=Math.round(x0+(x1-x0)*i/n), iy=Math.round(y0+(y1-y0)*i/n);
      px(back?sh:base, ix-Math.floor(w/2), iy, w, 2);
      if(!back) px(hi, ix-Math.floor(w/2), iy, 1, 2);
      px(sh, ix+Math.ceil(w/2)-1, iy, 1, 2);
    }
  }
  seg(hipX,hipY, kneeX,kneeY);     // thighs
  seg(kneeX,kneeY, footX,footY);   // shank
}

// handle + SHOCK BLADE (flat rectangular version) + SOIL (last pressed) + 2 hands. Grid 2×.
function drawShovel(px, C, gx, gy, p){
  var ang=p.ang;
  var len=30;                          // handle length (2×)
  var dx=Math.cos(ang), dy=Math.sin(ang);
  var bx=gx+dx*len, by=gy+dy*len;      // blade-handle junction
  // Rolling longitudinal (u) and perpendicular (n) vectors
  var ux=dx, uy=dy, nx=-dy, ny=dx;

  // ----- 4px thick wooden handle -----
  for(var s=0;s<=len;s++){
    var ix=Math.round(gx+ux*s), iy=Math.round(gy+uy*s);
    px(C.SHAFT_DK, ix-2, iy-2, 5, 5);
    px(C.SHAFT,    ix-1, iy-1, 3, 3);
    if(s%6===0) px(C.SHAFT_HI, ix-1, iy-1, 1, 1);
  }
  // bulging handle at the handle (tip of handle close to body)
  px(C.SHAFT_DK, Math.round(gx-ux*2)-2, Math.round(gy-uy*2)-2, 5,5);

  // ----- SHOOT BLADE: FLAT RECTANGULAR (not spread out like a ladle) -----
  // Long blade BL along handle, wide BW horizontal. Use the (u,n) axis system to place pixels.
  var BL=16, BW=12;
  function blade(uOff,nOff,w,h,col){
    // Draw the box (w×h) at position vertical=uOff, horizontal=nOff compared to the junction bx,by
    var cxp=bx+ux*uOff+nx*nOff, cyp=by+uy*uOff+ny*nOff;
    px(col, Math.round(cxp), Math.round(cyp), w, h);
  }
  // neck (socket) shank→tongue
  blade(-2,-2,4,4,C.SHAFT_DK);
  // body lưỡi — quét dọc BL, mỗi lát ngang rộng BW (bản phẳng, mép thẳng)
  for(var u=0; u<=BL; u++){
    var taper=(u>BL-3)?(BL-u):3;     // only slightly tapers 2px at the NOSE (still square, not round)
    var halfW=Math.min(BW/2, BW/2 - (3-Math.min(3,taper)));
    var lx=bx+ux*u - nx*halfW, ly=by+uy*u - ny*halfW;
    px(C.BLADE, Math.round(lx), Math.round(ly), Math.round(halfW*2), 2);
  }
  // tongue border: light upper edge, lower edge + dark tip (axially)
  var topX=bx-nx*(BW/2), topY=by-ny*(BW/2);
  var botX=bx+nx*(BW/2), botY=by+ny*(BW/2);
  px(C.BLADE_HI, Math.round(topX), Math.round(topY), 2, BL);            // light veins along the top edge
  px(C.BLADE_DK, Math.round(botX)-1, Math.round(botY), 2, BL);          // Dark lower edge
  var tipX=bx+ux*BL, tipY=by+uy*BL;
  px(C.BLADE_DK, Math.round(tipX)-1, Math.round(tipY)-Math.round(BW/2)+1, 3, BW-2);  // edge of the nose
  // tongue midrib (metal detail)
  px(C.BLADE_HI, Math.round(bx+ux*4), Math.round(by+uy*4), 2, BL-6);

  // ----- 2 HANDS holding the handle (drawing in front of the ground) -----
  px(C.SKIN,    Math.round(gx)-2, Math.round(gy)-2, 5, 5);      // upper hand
  px(C.SKIN_HI, Math.round(gx)-2, Math.round(gy)-2, 3, 2);
  var lx2=Math.round(gx+ux*11), ly2=Math.round(gy+uy*11);
  px(C.SKIN,    lx2-2, ly2-2, 5, 5);                            // lower hand
  px(C.SKIN_SH, lx2,   ly2+1, 3, 2);

  // ===== SOIL — LAST DRAWING (press on tongue to ALWAYS VISIBLE) =====
  // center of the pile of dirt = middle of the tongue, protruding towards the "heart" of the tongue (negative n side = top)
  if(p.load){
    var mx=bx+ux*(BL*0.5), my=by+uy*(BL*0.5);
    var up=p.load>1?10:6;                      // High pile according to load
    var ox=-nx, oy=-ny;                        // point "up" away from the tongue
    var ex=mx+ox*up, ey=my+oy*up;
    // Dome-shaped mound
    px(C.DIRT,    Math.round(ex)-7, Math.round(ey)-2, 16, up+4);
    px(C.DIRT,    Math.round(ex)-9, Math.round(ey)+2, 20, up);
    px(C.DIRT_HI, Math.round(ex)-6, Math.round(ey)-2, 7, 3);    // bright peak
    px(C.DIRT_HI, Math.round(ex)-2, Math.round(ey)-3, 4, 2);
    px(C.DIRT_DK, Math.round(ex)+3, Math.round(ey)+1, 5, up);   // right ball
    // a few lumpy lumps
    px(C.DIRT_DK, Math.round(ex)-8, Math.round(ey)+up, 3, 2);
    px(C.DIRT,    Math.round(ex)+6, Math.round(ey)-1, 3, 3);
  }
  // ----- SPLIT SOIL (pile of seeds fly up-right when tossed) -----
  if(p.splash){
    var sxc=bx+ux*BL, syc=by+uy*BL;
    px(C.DIRT,    Math.round(sxc)+6,  Math.round(syc)-8,  4, 4);
    px(C.DIRT_HI, Math.round(sxc)+7,  Math.round(syc)-8,  2, 2);
    px(C.DIRT_DK, Math.round(sxc)+12, Math.round(syc)-2,  3, 3);
    px(C.DIRT,    Math.round(sxc)+10, Math.round(syc)+4,  3, 2);
    if(p.splash>1){
      px(C.DIRT,    Math.round(sxc)+14, Math.round(syc)-12, 3, 3);
      px(C.DIRT_HI, Math.round(sxc)+17, Math.round(syc)-6,  2, 2);
      px(C.DIRT_DK, Math.round(sxc)+9,  Math.round(syc)-16, 2, 2);
      px(C.DIRT,    Math.round(sxc)+4,  Math.round(syc)-18, 3, 2);
    }
  }
}

/* ====== CHOP ANIMATION (chop down a tree — swing the ax down) ======
   6 frame: gain momentum → raise over shoulder → strike down → COLLIDE → follow momentum → pull out ax.
   Same technique as bakeDig: GRID 2× (96×92) → render scaled to 48×46.
   The person is anchored to the LEFT (hip x=22 at 2×), the ax swings high and then swings RIGHT into the tree trunk.
   IMPORTANT: feet are FIXED at GROUND=76 (not penetrating the ground); only the body+arms+knees move.
   SPR['player_chop_right'] / SPR['player_chop_left'] = array of 6 canvases.

   Parameters per frame:
     bodyAng = body angle relative to vertical (rad). <0 lean back to gain momentum, >0 bend forward to gain momentum.
     axeAng = ax handle angle relative to the horizontal. loud sound = raised high-back; positive = down-right.
     reach = push the handle forward with the swing (px 2×).
     knee = anterior knee bend (hip drops); highest in the impact frame to get the force.
     twist = slight rotation (px): the feet/knees rotate slightly in a tonic rhythm → naturally like a human.
     chips = 0..2 wood dust intensity (only in impact frame + momentum).
*/
function bakeChop(){
  var CW=96, CH=92;
  var HAIR='#1a2038', HAIR_MID='#252d4a', HAIR_HI='#303860';
  var SKIN=PAL.PLAYER_SKIN, SKIN_SH='#d4b89a', SKIN_HI='#fdf0e0';
  var EYE_WH='#f4f9f7', EYE_PU='#2d4a4a';
  var HOOD='#2a3560', HOOD_LT='#3a4878', HOOD_SH='#1a2240', HOOD_MID='#222d50', HOOD_ACC='#1e2848';
  var PANTS='#c8a87a', PANTS_SH='#a88860', PANTS_HI='#dcc090', PANTS_MID='#b89870';
  var SHOE='#2a3550', SHOE_HI='#3a4870', SHOE_MID='#222c44';
  var HANDLE='#6e4226', HANDLE_HI='#8a5a36', HANDLE_DK='#4a2c16';      // wooden ax handle
  var METAL='#b0b6be', METAL_HI='#dde0e6', METAL_DK='#5c626a';        // steel ax blade
  var CHIP=PAL.WOOD, CHIP_HI=PAL.WOOD_HI, CHIP_DK=PAL.WOOD_DARK;       // broken pieces of wood

  // Swing trajectory: 1 gaining momentum → 2 raising it high above the shoulder → 3 swinging down → 4 CLICKING (deep kneeling) → 5 following the momentum → 6 pulling the ax up.
  var F=[
    {bodyAng:-0.10, axeAng:-1.30, reach:1, knee:1, twist:-2, chips:0}, // 1 Prepare, recline slightly
    {bodyAng:-0.20, axeAng:-1.45, reach:0, knee:0, twist:-3, chips:0}, // 2 raised the ax high over his shoulder
    {bodyAng: 0.30, axeAng:-0.40, reach:3, knee:2, twist: 2, chips:0}, // 3 dive down, accelerate
    {bodyAng: 0.62, axeAng: 0.34, reach:4, knee:5, twist: 5, chips:2}, // 4 COLLISION, kneeling with force
    {bodyAng: 0.54, axeAng: 0.20, reach:4, knee:4, twist: 4, chips:1}, // 5 follows the momentum, the ax sticks
    {bodyAng: 0.22, axeAng:-0.55, reach:2, knee:2, twist: 1, chips:0}, // 6 pulled out his ax and stood up
  ];

  var C={HAIR:HAIR,HAIR_MID:HAIR_MID,HAIR_HI:HAIR_HI,SKIN:SKIN,SKIN_SH:SKIN_SH,SKIN_HI:SKIN_HI,
    EYE_WH:EYE_WH,EYE_PU:EYE_PU,HOOD:HOOD,HOOD_LT:HOOD_LT,HOOD_SH:HOOD_SH,HOOD_MID:HOOD_MID,HOOD_ACC:HOOD_ACC,
    PANTS:PANTS,PANTS_SH:PANTS_SH,PANTS_HI:PANTS_HI,PANTS_MID:PANTS_MID,SHOE:SHOE,SHOE_HI:SHOE_HI,SHOE_MID:SHOE_MID,
    HANDLE:HANDLE,HANDLE_HI:HANDLE_HI,HANDLE_DK:HANDLE_DK,METAL:METAL,METAL_HI:METAL_HI,METAL_DK:METAL_DK,
    CHIP:CHIP,CHIP_HI:CHIP_HI,CHIP_DK:CHIP_DK};

  var arrR=[], arrL=[];
  for(var fi=0; fi<F.length; fi++){
    var c=mkCanvas(CW,CH), x=ctxOf(c);
    drawChopFrame(x, F[fi], C, CW, CH);
    arrR.push(c);
    var cl=mkCanvas(CW,CH), xl=ctxOf(cl);
    xl.translate(CW,0); xl.scale(-1,1); xl.drawImage(c,0,0);
    arrL.push(cl);
  }
  SPR['player_chop_right']=arrR;
  SPR['player_chop_left']=arrL;
}

// Draw a tree cutting frame at GRID 2×. Order: legs → body → head → ax + 2 arms → WOOD DUST (last).
function drawChopFrame(x, p, C, CW, CH){
  var px=function(col,X,Y,W,H){ x.fillStyle=col; x.fillRect(X,Y,W,H); };
  var GROUND=76;           // ground row (bottom of shoe) — 2×
  var HIPX=22;             // hip center (x) — 2×
  var ba=p.bodyAng, tw=p.twist||0;
  var sinB=Math.sin(ba), cosB=Math.cos(ba);
  var knee=p.knee;

  // ===== ball under feet (flares out when kneeling) =====
  x.fillStyle='rgba(50,35,20,0.22)';
  x.beginPath(); x.ellipse(HIPX+4,GROUND+2,20+knee,4,0,0,Math.PI*2); x.fill();

  // ===== FIXED FEET: FIXED feet in GROUND, hips follow the knees, rotate slightly in a twist =====
  var hipY=GROUND-24+knee;
  // REAR leg (left) — supported, extended back; Rotate slightly in the opposite direction of the swing
  var bkFootX=HIPX-15+Math.round(tw*0.3);
  var bkKneeX=HIPX-9, bkKneeY=hipY+10-Math.round(knee*0.4);
  drawLimb(px, C.PANTS, C.PANTS_HI, C.PANTS_SH, HIPX-6,hipY+2, bkKneeX,bkKneeY, bkFootX,GROUND-4, 6, true);
  px(C.SHOE,    bkFootX-3, GROUND-5, 11, 5);
  px(C.SHOE_MID,bkFootX-3, GROUND-1, 10, 1);
  px(C.SHOE_HI, bkFootX-3, GROUND-5, 5, 1);
  // FRONT leg (right) — bend for force, toes rotate in a twist
  var ftFootX=HIPX+12+tw;
  var ftKneeX=HIPX+10+Math.round(knee*0.5)+Math.round(tw*0.4), ftKneeY=hipY+8-Math.round(knee*0.2);
  drawLimb(px, C.PANTS, C.PANTS_HI, C.PANTS_SH, HIPX+5,hipY+2, ftKneeX,ftKneeY, ftFootX,GROUND-4, 7, false);
  px(C.SHOE,    ftFootX-2, GROUND-5, 13, 5);
  px(C.SHOE_HI, ftFootX-2, GROUND-5, 7, 1);
  px(C.SHOE_MID,ftFootX-2, GROUND-1, 11, 1);

  // ===== BODY inclined to bodyAng around hips =====
  var TORSO=18;
  var shoulderX=Math.round(HIPX + sinB*TORSO);
  var shoulderY=Math.round(hipY  - cosB*TORSO);
  var steps=Math.max(TORSO, Math.round(Math.hypot(shoulderX-HIPX, hipY-shoulderY)));
  for(var t=0;t<=steps;t++){
    var f=t/steps;
    var cx=Math.round(HIPX + (shoulderX-HIPX)*f);
    var cy=Math.round(hipY  + (shoulderY-hipY)*f);
    px(C.HOOD,    cx-8, cy, 18, 2);
    px(C.HOOD_LT, cx-8, cy, 4, 2);
    px(C.HOOD_SH, cx+6, cy, 4, 2);
  }
  px(C.HOOD_ACC, Math.round((HIPX+shoulderX)/2)-1, Math.round((hipY+shoulderY)/2)-3, 3, 7);
  px(C.HOOD_MID, shoulderX-4, shoulderY+3, 8, 6);

  // ===== CHIBI'S HEAD tilts along with its body =====
  var HW=26, HH=24;
  var hcx=Math.round(shoulderX + sinB*12);
  var hcy=Math.round(shoulderY - cosB*12);
  var hx=hcx-HW/2, hy=hcy-HH/2;
  px(C.SKIN, hx+2, hy+4, HW-4, HH-6);
  px(C.SKIN, hx+4, hy+2, HW-8, 2);
  px(C.SKIN, hx+4, hy+HH-4, HW-8, 2);
  px(C.SKIN_SH, hx+HW-8, hy+6, 6, HH-10);
  px(C.SKIN_HI, hx+2, hy+6, 4, HH-12);
  // eyes looking toward the tree (right); Look down at the tonic point when bending
  var eyeDown=(ba>0.4)?2:0;
  px(C.EYE_WH, hx+16, hy+10+eyeDown, 4, 4);
  px(C.EYE_PU, hx+18, hy+12+eyeDown, 2, 2);
  px(C.HAIR,   hx+16, hy+8+eyeDown, 5, 2);
  // curly hair
  px(C.HAIR,    hx+0,  hy-2, HW, 10);
  px(C.HAIR_MID,hx+2,  hy,   HW-4, 6);
  px(C.HAIR_HI, hx+6,  hy,   10, 2);
  px(C.HAIR,    hx-2,  hy+2, 4, 8);
  px(C.HAIR,    hx+HW-2, hy+2, 4, 6);
  px(C.HAIR_MID,hx+4,  hy-4, HW-10, 4);

  // ===== REAR HAND (supports the ax handle, near the shoulder) — drawn in front of the ax =====
  px(C.HOOD_LT, shoulderX+1, shoulderY+4, 6, 8);

  // ===== AX + 2 HANDS + WOOD DUST =====
  var gx=shoulderX+2+p.reach, gy=shoulderY+6;
  drawAxe(px, C, gx, gy, p);
}

// wooden ax handle + LƯỠI RÌU thép (đầu lưỡi loe) + 2 bàn tay nắm cán + BỤI GỖ. Grid 2×.
function drawAxe(px, C, gx, gy, p){
  var ang=p.axeAng;
  var HL=24;                                  // handle length (2×)
  var ux=Math.cos(ang), uy=Math.sin(ang);     // along the handle (toward the blade)
  var nx=-uy, ny=ux;                           // perpendicular to the handle
  var bx=gx+ux*HL, by=gy+uy*HL;               // handle tip (where the blade attaches)

  // ----- 3px thick wooden handle -----
  for(var s=0;s<=HL;s++){
    var ix=Math.round(gx+ux*s), iy=Math.round(gy+uy*s);
    px(C.HANDLE_DK, ix-2, iy-2, 4, 4);
    px(C.HANDLE,    ix-1, iy-1, 2, 2);
    if(s%6===0) px(C.HANDLE_HI, ix-1, iy-1, 1, 1);
  }
  // bulge at the tip of the handle near the body
  px(C.HANDLE_DK, Math.round(gx-ux*2)-2, Math.round(gy-uy*2)-2, 4, 4);

  // ----- AX BLADE: placed according to the axis system (u,n) at the tip of the handle bx,by -----
  function head(uOff,nOff,w,h,col){
    var cxp=bx+ux*uOff+nx*nOff, cyp=by+uy*uOff+ny*nOff;
    px(col, Math.round(cxp), Math.round(cyp), w, h);
  }
  // The neck of the ax (poll) is behind the handle
  head(-6,-3, 5,6, C.METAL_DK);
  head(-5,-3, 5,6, C.METAL);
  // body lưỡi
  head(-1,-4, 8,9, C.METAL);
  head(-1,-4, 8,2, C.METAL_HI);          // Bright veins on top edge
  head(-1, 4, 9,1, C.METAL_DK);          // Dark lower edge
  // tongue cheek flared towards the tip (cutting tongue)
  head(5,-5, 4,11, C.METAL);
  head(7,-5, 3,11, C.METAL);
  head(8,-4, 2,9,  C.METAL_HI);          // shiny cut edges
  head(6,-5, 2,2,  C.METAL_HI);
  head(6, 4, 3,2,  C.METAL_DK);

  // ----- 2 HANDS holding the handle -----
  px(C.SKIN,    Math.round(gx)-2, Math.round(gy)-2, 5, 5);                 // lower hand (gần người)
  px(C.SKIN_HI, Math.round(gx)-2, Math.round(gy)-2, 3, 2);
  var ux2=Math.round(gx+ux*9), uy2=Math.round(gy+uy*9);
  px(C.SKIN,    ux2-2, uy2-2, 5, 5);                                       // upper hand (về phía lưỡi)
  px(C.SKIN_SH, ux2,   uy2+1, 3, 2);

  // ===== WOOD DUST — drawn last, ejected from point of impact (tip of blade) =====
  if(p.chips){
    var ex=bx+ux*8, ey=by+uy*8;            // point of contact with the trunk ~ tip of the tongue
    // bright collision rays
    px(C.CHIP_HI, Math.round(ex)-1, Math.round(ey)-1, 3, 3);
    // The piece of wood shot out right-up and then fell
    px(C.CHIP,    Math.round(ex)+5,  Math.round(ey)-6,  3, 3);
    px(C.CHIP_HI, Math.round(ex)+6,  Math.round(ey)-6,  2, 1);
    px(C.CHIP_DK, Math.round(ex)+10, Math.round(ey)-1,  2, 2);
    px(C.CHIP,    Math.round(ex)+8,  Math.round(ey)+4,  3, 2);
    if(p.chips>1){
      px(C.CHIP,    Math.round(ex)+13, Math.round(ey)-9, 3, 3);
      px(C.CHIP_HI, Math.round(ex)+16, Math.round(ey)-4, 2, 2);
      px(C.CHIP_DK, Math.round(ex)+11, Math.round(ey)-13,2, 2);
      px(C.CHIP,    Math.round(ex)+6,  Math.round(ey)-15,3, 2);
      px(C.CHIP_DK, Math.round(ex)+18, Math.round(ey)+2, 2, 2);
    }
  }
}

/* ====== BUILD ANIMATION (build wall — lay bricks) ======
   6 frame: bend down to pick up bricks → lift them up to wall level → place bricks → level them → spread mortar → return to position.
   Same bakeDig/bakeChop technique: GRID 2× (96×92) → render scaled to 48×46.
   THE ANCHOR ON THE LEFT (hip x=22), STACK OF BRICKS on the foreground, WALL built on the RIGHT.
   IMPORTANT: feet are FIXED at GROUND=76 (not penetrating the ground); only the body+arms+knees move.
   SPR['player_build_right'] / SPR['player_build_left'] = array of 6 canvases.

   Parameters per frame:
     ba = body tilt angle (rad). big = bow deeply (pick up bricks); small = straightened.
     kn = degree of knee bend (hip drop) to maintain balance when bending.
     tw = shift the center of gravity/rotate the position slightly according to the bending–standing rhythm (px).
     bh = [x,y] position HAND HOLDING BRICK (canvas 2×); brick=1 → has bricks in hand.
     th = [x,y] FLYING HAND position; trowel=1 → flight current, tAng = flight blade angle (knock/spread).
     placed = the brick is already on top of the wall (illustration of "one more brick" in the frame).
     dust = 0..2 mortar/cement dust thrown when tapped.
*/
function bakeBuild(){
  var CW=96, CH=92;
  var HAIR='#1a2038', HAIR_MID='#252d4a', HAIR_HI='#303860';
  var SKIN=PAL.PLAYER_SKIN, SKIN_SH='#d4b89a', SKIN_HI='#fdf0e0';
  var EYE_WH='#f4f9f7', EYE_PU='#2d4a4a';
  var HOOD='#2a3560', HOOD_LT='#3a4878', HOOD_SH='#1a2240', HOOD_MID='#222d50', HOOD_ACC='#1e2848';
  var PANTS='#c8a87a', PANTS_SH='#a88860', PANTS_HI='#dcc090', PANTS_MID='#b89870';
  var SHOE='#2a3550', SHOE_HI='#3a4870', SHOE_MID='#222c44';
  var BRICK='#b5654a', BRICK_HI='#cc7d5e', BRICK_DK='#8a4734', MORTAR='#dcccab';   // red brick + mortar
  var METAL='#b0b6be', METAL_HI='#dde0e6', METAL_DK='#5c626a', HANDLE='#6e4226';   // flying blade + handle
  var DUST='#cfc8ba', DUST_DK='#aa9f8c';                                            // cement dust

  // Trajectory: 1 bending to pick up bricks → 2 lifting across the wall → 3 placing bricks (with trowel) → 4 KNOCKING (dust flying)
  //          → 5 spread the mortar + straighten → 6 return to the prepared position (loop to 1).
  var F=[
    {ba:0.70,kn:6,tw:-3, bh:[50,60], th:[30,52], brick:1, trowel:0, tAng:0,    placed:0, dust:0}, // 1 bow to pick up
    {ba:0.32,kn:3,tw: 2, bh:[55,46], th:[33,46], brick:1, trowel:0, tAng:0,    placed:0, dust:0}, // 2 raised
    {ba:0.46,kn:4,tw: 3, bh:[66,48], th:[60,40], brick:1, trowel:1, tAng:-0.6, placed:1, dust:0}, // 3 places + hold trowel
    {ba:0.40,kn:4,tw: 3, bh:[64,50], th:[70,44], brick:0, trowel:1, tAng:0.35, placed:1, dust:2}, // 4 KNOCK adjustment
    {ba:0.14,kn:1,tw: 1, bh:[50,52], th:[76,50], brick:0, trowel:1, tAng:0.10, placed:1, dust:1}, // 5 spread mortar and stretch
    {ba:0.30,kn:3,tw: 0, bh:[46,58], th:[34,52], brick:0, trowel:0, tAng:0,    placed:1, dust:0}, // 6 about posture
  ];

  var C={HAIR:HAIR,HAIR_MID:HAIR_MID,HAIR_HI:HAIR_HI,SKIN:SKIN,SKIN_SH:SKIN_SH,SKIN_HI:SKIN_HI,
    EYE_WH:EYE_WH,EYE_PU:EYE_PU,HOOD:HOOD,HOOD_LT:HOOD_LT,HOOD_SH:HOOD_SH,HOOD_MID:HOOD_MID,HOOD_ACC:HOOD_ACC,
    PANTS:PANTS,PANTS_SH:PANTS_SH,PANTS_HI:PANTS_HI,PANTS_MID:PANTS_MID,SHOE:SHOE,SHOE_HI:SHOE_HI,SHOE_MID:SHOE_MID,
    BRICK:BRICK,BRICK_HI:BRICK_HI,BRICK_DK:BRICK_DK,MORTAR:MORTAR,
    METAL:METAL,METAL_HI:METAL_HI,METAL_DK:METAL_DK,HANDLE:HANDLE,DUST:DUST,DUST_DK:DUST_DK};

  var arrR=[], arrL=[];
  for(var fi=0; fi<F.length; fi++){
    var c=mkCanvas(CW,CH), x=ctxOf(c);
    drawBuildFrame(x, F[fi], C, CW, CH);
    arrR.push(c);
    var cl=mkCanvas(CW,CH), xl=ctxOf(cl);
    xl.translate(CW,0); xl.scale(-1,1); xl.drawImage(c,0,0);
    arrL.push(cl);
  }
  SPR['player_build_right']=arrR;
  SPR['player_build_left']=arrL;
}

// Draw a frame built in GRID 2×. Order: wall(background) → legs → pile of bricks → body → head → hand-fly → brick-wall → hand-brick → dust.
function drawBuildFrame(x, p, C, CW, CH){
  var px=function(col,X,Y,W,H){ x.fillStyle=col; x.fillRect(X,Y,W,H); };
  var GROUND=76, HIPX=22;
  var ba=p.ba, tw=p.tw||0, knee=p.kn;
  var sinB=Math.sin(ba), cosB=Math.cos(ba);

  // ===== ball under feet (flares out when kneeling) =====
  x.fillStyle='rgba(50,35,20,0.22)';
  x.beginPath(); x.ellipse(HIPX+4,GROUND+2,20+knee,4,0,0,Math.PI*2); x.fill();

  // ===== BRICK WALL (right) — background drawing =====
  drawWallStub(px, C);

  // ===== FOOT THAN: FIXED feet in GROUND, hips follow the knees =====
  var hipY=GROUND-24+knee;
  var bkFootX=HIPX-15+Math.round(tw*0.3);
  var bkKneeX=HIPX-9, bkKneeY=hipY+10-Math.round(knee*0.4);
  drawLimb(px, C.PANTS, C.PANTS_HI, C.PANTS_SH, HIPX-6,hipY+2, bkKneeX,bkKneeY, bkFootX,GROUND-4, 6, true);
  px(C.SHOE,    bkFootX-3, GROUND-5, 11, 5);
  px(C.SHOE_MID,bkFootX-3, GROUND-1, 10, 1);
  px(C.SHOE_HI, bkFootX-3, GROUND-5, 5, 1);
  var ftFootX=HIPX+12+tw;
  var ftKneeX=HIPX+10+Math.round(knee*0.5)+Math.round(tw*0.4), ftKneeY=hipY+8-Math.round(knee*0.2);
  drawLimb(px, C.PANTS, C.PANTS_HI, C.PANTS_SH, HIPX+5,hipY+2, ftKneeX,ftKneeY, ftFootX,GROUND-4, 7, false);
  px(C.SHOE,    ftFootX-2, GROUND-5, 13, 5);
  px(C.SHOE_HI, ftFootX-2, GROUND-5, 7, 1);
  px(C.SHOE_MID,ftFootX-2, GROUND-1, 11, 1);

  // ===== STACK OF TILES on the floor (in front of the feet) =====
  drawBrickStack(px, C);

  // ===== BODY inclined to bodyAng around hips =====
  var TORSO=18;
  var shoulderX=Math.round(HIPX + sinB*TORSO);
  var shoulderY=Math.round(hipY  - cosB*TORSO);
  var steps=Math.max(TORSO, Math.round(Math.hypot(shoulderX-HIPX, hipY-shoulderY)));
  for(var t=0;t<=steps;t++){
    var f=t/steps;
    var cx=Math.round(HIPX + (shoulderX-HIPX)*f);
    var cy=Math.round(hipY  + (shoulderY-hipY)*f);
    px(C.HOOD,    cx-8, cy, 18, 2);
    px(C.HOOD_LT, cx-8, cy, 4, 2);
    px(C.HOOD_SH, cx+6, cy, 4, 2);
  }
  px(C.HOOD_ACC, Math.round((HIPX+shoulderX)/2)-1, Math.round((hipY+shoulderY)/2)-3, 3, 7);
  px(C.HOOD_MID, shoulderX-4, shoulderY+3, 8, 6);

  // ===== CHIBI'S HEAD tilts along with its body =====
  var HW=26, HH=24;
  var hcx=Math.round(shoulderX + sinB*12);
  var hcy=Math.round(shoulderY - cosB*12);
  var hx=hcx-HW/2, hy=hcy-HH/2;
  px(C.SKIN, hx+2, hy+4, HW-4, HH-6);
  px(C.SKIN, hx+4, hy+2, HW-8, 2);
  px(C.SKIN, hx+4, hy+HH-4, HW-8, 2);
  px(C.SKIN_SH, hx+HW-8, hy+6, 6, HH-10);
  px(C.SKIN_HI, hx+2, hy+6, 4, HH-12);
  var eyeDown=(ba>0.4)?2:0;   // Look down at the brick placement point
  px(C.EYE_WH, hx+16, hy+10+eyeDown, 4, 4);
  px(C.EYE_PU, hx+18, hy+12+eyeDown, 2, 2);
  px(C.HAIR,   hx+16, hy+8+eyeDown, 5, 2);
  px(C.HAIR,    hx+0,  hy-2, HW, 10);
  px(C.HAIR_MID,hx+2,  hy,   HW-4, 6);
  px(C.HAIR_HI, hx+6,  hy,   10, 2);
  px(C.HAIR,    hx-2,  hy+2, 4, 8);
  px(C.HAIR,    hx+HW-2, hy+2, 4, 6);
  px(C.HAIR_MID,hx+4,  hy-4, HW-10, 4);

  // ===== REAR HANDS (holding the FLY) — draw in front (behind the back) =====
  var shX=shoulderX, shY=shoulderY+4;
  drawArm(px, C.HOOD_SH, shX-2, shY, p.th[0], p.th[1]);
  if(p.trowel) drawTrowel(px, C, p.th[0], p.th[1], p.tAng);
  px(C.SKIN, Math.round(p.th[0])-1, Math.round(p.th[1])-1, 3, 3);   // back hand

  // ===== BRICKS PLACED on top of wall (illustration "one more brick") =====
  if(p.placed) drawWallBrick(px, C);

  // ===== FRONT HANDS (holding the BRICK) — drawn last (in front of the body) =====
  drawArm(px, C.HOOD_LT, shX+2, shY, p.bh[0], p.bh[1]);
  if(p.brick) drawBrick(px, C, p.bh[0], p.bh[1]);
  px(C.SKIN,    Math.round(p.bh[0])-1, Math.round(p.bh[1])-1, 3, 3);   // front hand
  px(C.SKIN_HI, Math.round(p.bh[0])-1, Math.round(p.bh[1])-1, 2, 1);

  // ===== MORTAR DUST — drawn last (typed/spread frame) =====
  if(p.dust) drawMortarDust(px, C, p);
}

// sleeve connecting shoulder→hand (3px thick line according to sleeve color)
function drawArm(px, col, sx, sy, hx, hy){
  var n=Math.max(Math.abs(hx-sx), Math.abs(hy-sy), 1);
  for(var i=0;i<=n;i++){
    var ix=Math.round(sx+(hx-sx)*i/n), iy=Math.round(sy+(hy-sy)*i/n);
    px(col, ix-1, iy-1, 3, 3);
  }
}

// stack of bricks on the floor (in front of the feet), x44..57, 3 staggered bricks
function drawBrickStack(px, C){
  var X=44, base=74;
  for(var r=0;r<3;r++){
    var y=base-r*5, off=(r%2)?2:0, w=13-off;
    px(C.BRICK,    X+off, y-5, w, 4);
    px(C.BRICK_HI, X+off, y-5, w, 1);
    px(C.BRICK_DK, X+off, y-2, w, 1);
    px(C.MORTAR,   X+off, y-1, w, 1);
  }
}

// red brick wall on the right (5 staggered rows), top ~y49
function drawWallStub(px, C){
  var X0=63, W=23, BH=5, base=74;
  for(var r=0;r<5;r++){
    var y=base-r*BH, off=(r%2)?4:0;
    for(var bx=X0-off; bx<X0+W; bx+=8){
      var w=Math.min(7, X0+W-bx); if(w<=0) continue;
      px(C.BRICK,    bx, y, w, BH-1);
      px(C.BRICK_HI, bx, y, w, 1);
      px(C.BRICK_DK, bx, y+BH-2, w, 1);
    }
    px(C.MORTAR, X0-4, y+BH-1, W+4, 1);   // horizontal mortar joints
  }
}

// new bricks are on top of the wall (6th row is forming)
function drawWallBrick(px, C){
  var bx=63, by=44, w=11, h=5;
  px(C.MORTAR,   bx-1, by+h, w+2, 1);
  px(C.BRICK,    bx, by, w, h);
  px(C.BRICK_HI, bx, by, w, 1);
  px(C.BRICK_DK, bx, by+h-1, w, 1);
}

// brick is held in hand (center at hx,hy)
function drawBrick(px, C, hx, hy){
  var bx=Math.round(hx)-5, by=Math.round(hy)-3, w=10, h=5;
  px(C.BRICK,    bx, by, w, h);
  px(C.BRICK_HI, bx, by, w, 1);
  px(C.BRICK_DK, bx, by+h-1, w, 1);
  px(C.BRICK_DK, bx+w-1, by, 1, h);
}

// construction trowel: short wooden handle + triangular steel blade, reaching at an angle
function drawTrowel(px, C, hx, hy, ang){
  var ux=Math.cos(ang), uy=Math.sin(ang);
  var gx=Math.round(hx), gy=Math.round(hy);
  px(C.HANDLE, gx-1, gy-1, 3, 3);                 // rolling
  var bx=Math.round(gx+ux*6), by=Math.round(gy+uy*6);
  px(C.METAL,    bx-3, by-2, 7, 5);               // flying tongue
  px(C.METAL_HI, bx-3, by-2, 7, 1);
  px(C.METAL_DK, bx-3, by+2, 7, 1);
  px(C.METAL,    bx+4, by-1, 3, 3);               // nose bay nhọn
}

// mortar/cement dust splashed around the tapping point (near the trowel arm)
function drawMortarDust(px, C, p){
  var ex=Math.round(p.th[0]), ey=Math.round(p.th[1]);
  px(C.DUST,    ex+3,  ey-4, 2, 2);
  px(C.DUST_DK, ex+6,  ey-1, 2, 2);
  px(C.DUST,    ex+4,  ey+3, 2, 2);
  if(p.dust>1){
    px(C.DUST,    ex+8,  ey-6, 2, 2);
    px(C.DUST_DK, ex+10, ey-2, 1, 1);
    px(C.DUST,    ex+7,  ey+5, 2, 1);
    px(C.DUST_DK, ex-2,  ey-5, 1, 1);
    px(C.DUST,    ex+1,  ey-7, 2, 1);
  }
}

/* ====== CARRY ANIMATION (carrying a bundle of wood — walking) ======
   6 frame: walking cycle (2 steps) when the character CARRYS A BUNDLE OF WOOD in front of his chest.
   Same bakeDig/bakeChop/bakeBuild technique: GRID 2× (96×92) → scaled render 48×46.
   The person is anchored on the LEFT (hip x=22), the wooden bundle is held in front of the chest slightly tilted forward (right).
   IMPORTANT: GROUND=76 (foot surface) FIXED in every frame → Player.y joint, DOES NOT penetrate the ground.
     The body SHOWS up and down by raising/lowering the HIPS relative to the GROUND (not moving the entire sprite) → invariant pivot.
   SPR['player_carry_right'] / SPR['player_carry_left'] = array of 6 canvases.

   Parameters per frame:
     A=[off,lift] NEAR foot (light), B=[off,lift] FAR foot (dark) — 1/2 cycle out of phase.
       off = offset x from hip (px 2×); lift = lift the foot off the ground (swing leg).
     bob = hip drop (px): highest in the "leg recovery" phase → feeling of heaviness.
     bbob = bundle of wood bouncing vertically (negative = bouncing), OUT OF PHASE with bob → has inertia/weight.
*/
function bakeCarry(){
  var CW=96, CH=92;
  var HAIR='#1a2038', HAIR_MID='#252d4a', HAIR_HI='#303860';
  var SKIN=PAL.PLAYER_SKIN, SKIN_SH='#d4b89a', SKIN_HI='#fdf0e0';
  var EYE_WH='#f4f9f7', EYE_PU='#2d4a4a';
  var HOOD='#2a3560', HOOD_LT='#3a4878', HOOD_SH='#1a2240', HOOD_MID='#222d50', HOOD_ACC='#1e2848';
  var PANTS='#c8a87a', PANTS_SH='#a88860', PANTS_HI='#dcc090', PANTS_MID='#b89870';
  var SHOE='#2a3550', SHOE_HI='#3a4870', SHOE_MID='#222c44';
  var WOOD=PAL.WOOD, WOOD_HI=PAL.WOOD_HI, WOOD_MID=PAL.WOOD_MID, WOOD_DK=PAL.WOOD_DARK, ROPE='#6e5a44';

  // Step cycle (right direction). A=right foot (near), B=left foot (far) is out of phase by 3 frames.
  //  1 left foot steps up · 2 left feet touch the ground (bouncing wood) · 3 leg bounces, lowest lunge
  //  4 right feet step up · 5 right feet touch the ground (bouncing wood) · 6 leg returns, lowest bounce → loop
  var F=[
    {A:[-3,0], B:[ 5,2], bob:3, bbob: 0},  // 1
    {A:[-6,3], B:[ 7,0], bob:2, bbob:-3},  // 2 (B=left foot touches the ground, wood bounces)
    {A:[ 1,5], B:[ 2,0], bob:5, bbob:-1},  // 3 (shrug down lowest)
    {A:[ 5,2], B:[-3,0], bob:3, bbob: 0},  // 4
    {A:[ 7,0], B:[-6,3], bob:2, bbob:-3},  // 5 (A=right foot touches the ground, wood bounces slightly)
    {A:[ 2,0], B:[ 1,5], bob:5, bbob:-1},  // 6 (shrug down) → loop back to 1
  ];

  var C={HAIR:HAIR,HAIR_MID:HAIR_MID,HAIR_HI:HAIR_HI,SKIN:SKIN,SKIN_SH:SKIN_SH,SKIN_HI:SKIN_HI,
    EYE_WH:EYE_WH,EYE_PU:EYE_PU,HOOD:HOOD,HOOD_LT:HOOD_LT,HOOD_SH:HOOD_SH,HOOD_MID:HOOD_MID,HOOD_ACC:HOOD_ACC,
    PANTS:PANTS,PANTS_SH:PANTS_SH,PANTS_HI:PANTS_HI,PANTS_MID:PANTS_MID,SHOE:SHOE,SHOE_HI:SHOE_HI,SHOE_MID:SHOE_MID,
    WOOD:WOOD,WOOD_HI:WOOD_HI,WOOD_MID:WOOD_MID,WOOD_DK:WOOD_DK,ROPE:ROPE};

  var arrR=[], arrL=[];
  for(var fi=0; fi<F.length; fi++){
    var c=mkCanvas(CW,CH), x=ctxOf(c);
    drawCarryFrame(x, F[fi], C, CW, CH);
    arrR.push(c);
    var cl=mkCanvas(CW,CH), xl=ctxOf(cl);
    xl.translate(CW,0); xl.scale(-1,1); xl.drawImage(c,0,0);
    arrL.push(cl);
  }
  SPR['player_carry_right']=arrR;
  SPR['player_carry_left']=arrL;
}

/* ====== CARRY-HOLD (STANDING holding a bundle of wood — stage 'Carrying materials') ======
   Stage 1 runs when the character STANDS STANDING next to a structure → DOES NOT step (avoid "stamping in place").
   Reuse drawCarryFrame but with 2 FLAT legs (lift 0), only hip swing + slightly bouncing wooden bundle.
   2 frames swing alternately → feeling of standing and breathing/gathering the center of gravity. SPR['player_carryhold_*']. */
function bakeCarryHold(){
  var CW=96, CH=92;
  var HAIR='#1a2038', HAIR_MID='#252d4a', HAIR_HI='#303860';
  var SKIN=PAL.PLAYER_SKIN, SKIN_SH='#d4b89a', SKIN_HI='#fdf0e0';
  var EYE_WH='#f4f9f7', EYE_PU='#2d4a4a';
  var HOOD='#2a3560', HOOD_LT='#3a4878', HOOD_SH='#1a2240', HOOD_MID='#222d50', HOOD_ACC='#1e2848';
  var PANTS='#c8a87a', PANTS_SH='#a88860', PANTS_HI='#dcc090', PANTS_MID='#b89870';
  var SHOE='#2a3550', SHOE_HI='#3a4870', SHOE_MID='#222c44';
  var WOOD=PAL.WOOD, WOOD_HI=PAL.WOOD_HI, WOOD_MID=PAL.WOOD_MID, WOOD_DK=PAL.WOOD_DARK, ROPE='#6e5a44';
  var F=[
    {A:[-1,0], B:[1,0], bob:2, bbob:-1},   // slightly protruding
    {A:[-1,0], B:[1,0], bob:4, bbob: 1},   // Slightly sinking (center of gravity)
  ];
  var C={HAIR:HAIR,HAIR_MID:HAIR_MID,HAIR_HI:HAIR_HI,SKIN:SKIN,SKIN_SH:SKIN_SH,SKIN_HI:SKIN_HI,
    EYE_WH:EYE_WH,EYE_PU:EYE_PU,HOOD:HOOD,HOOD_LT:HOOD_LT,HOOD_SH:HOOD_SH,HOOD_MID:HOOD_MID,HOOD_ACC:HOOD_ACC,
    PANTS:PANTS,PANTS_SH:PANTS_SH,PANTS_HI:PANTS_HI,PANTS_MID:PANTS_MID,SHOE:SHOE,SHOE_HI:SHOE_HI,SHOE_MID:SHOE_MID,
    WOOD:WOOD,WOOD_HI:WOOD_HI,WOOD_MID:WOOD_MID,WOOD_DK:WOOD_DK,ROPE:ROPE};
  var arrR=[], arrL=[];
  for(var fi=0; fi<F.length; fi++){
    var c=mkCanvas(CW,CH), x=ctxOf(c);
    drawCarryFrame(x, F[fi], C, CW, CH);
    arrR.push(c);
    var cl=mkCanvas(CW,CH), xl=ctxOf(cl);
    xl.translate(CW,0); xl.scale(-1,1); xl.drawImage(c,0,0);
    arrL.push(cl);
  }
  SPR['player_carryhold_right']=arrR;
  SPR['player_carryhold_left']=arrL;
}

// 1 leg step: hip→knee→foot (foot at GROUND-4-lift); back=true → dark tone (far foot).
function carryLeg(px, C, HIPX, hipY, GROUND, hipDx, footOff, lift, w, back){
  var hx=HIPX+hipDx, hy=hipY+2;
  var footX=HIPX+footOff, footY=GROUND-4-lift;
  // KNEES ARE ON the hip→leg line at ~55% (thighs longer than legs = natural) + slightly protruding 1px.
  // The old method calculates the deviation from the x-hips, so when the hips pull back and the legs are far away, the legs fall forward → bend sharply.
  // Stick to a straight line ⇒ the knee does not deviate more than 1px from its natural position; stride & feet STAY THE SAME.
  var t=0.55, bow=1;
  var kneeX=Math.round(hx+(footX-hx)*t)+bow;
  var kneeY=Math.round(hy+(footY-hy)*t);
  drawLimb(px, C.PANTS, C.PANTS_HI, C.PANTS_SH, hx,hy, kneeX,kneeY, footX,footY, w, back);
  px(back?C.SHOE_MID:C.SHOE, footX-3, footY-1, 11, 5);
  if(!back) px(C.SHOE_HI, footX-3, footY-1, 5, 1);
  px(C.SHOE_MID, footX-3, footY+3, 10, 1);
}

// Draw a frame carrying wood at GRID 2×. Order: ball → far leg → near leg → trunk → head → back arm → WOODEN BUNDLE → front arm.
function drawCarryFrame(x, p, C, CW, CH){
  var px=function(col,X,Y,W,H){ x.fillStyle=col; x.fillRect(X,Y,W,H); };
  var GROUND=76, HIPX=22;
  var bob=p.bob||0, bbob=p.bbob||0;
  var ba=0.15;                          // Slightly inclined due to heavy load (fixed)
  var sinB=Math.sin(ba), cosB=Math.cos(ba);
  var hipY=GROUND-26+bob;               // hips fall in rhythm (feet still touching GROUND)

  // ===== ball under feet (fixed, not moving with body) =====
  x.fillStyle='rgba(50,35,20,0.22)';
  x.beginPath(); x.ellipse(HIPX+2,GROUND+2,18,4,0,0,Math.PI*2); x.fill();

  // ===== 2 FEET step (foot anchors GROUND; swing leg lifts with lift) =====
  // SIDE-VIEW: 2 legs hinge from the hip near GENERAL (offset 2px to create depth). Draw the foot FAR first
  // (dark, 5px narrow, hip x=HIPX-1) then NEAR leg over (light, 7px wide, hip x=HIPX+1)
  // → In the frame, the legs are together, the near leg COVERS the far leg, following horizontal logic.
  carryLeg(px, C, HIPX, hipY, GROUND, -1, p.B[0], p.B[1], 5, true);   // far leg (dark, backward)
  carryLeg(px, C, HIPX, hipY, GROUND,  1, p.A[0], p.A[1], 7, false);  // near leg (light, covering far leg)

  // ===== BODY tilts slightly + SURGERIES along the hips =====
  var TORSO=18;
  var shoulderX=Math.round(HIPX + sinB*TORSO);
  var shoulderY=Math.round(hipY  - cosB*TORSO);
  var steps=Math.max(TORSO, Math.round(Math.hypot(shoulderX-HIPX, hipY-shoulderY)));
  for(var t=0;t<=steps;t++){
    var f=t/steps;
    var cx=Math.round(HIPX + (shoulderX-HIPX)*f);
    var cy=Math.round(hipY  + (shoulderY-hipY)*f);
    px(C.HOOD,    cx-8, cy, 18, 2);
    px(C.HOOD_LT, cx-8, cy, 4, 2);
    px(C.HOOD_SH, cx+6, cy, 4, 2);
  }
  px(C.HOOD_ACC, Math.round((HIPX+shoulderX)/2)-1, Math.round((hipY+shoulderY)/2)-3, 3, 7);
  px(C.HOOD_MID, shoulderX-4, shoulderY+3, 8, 6);

  // ===== CHIBI'S HEAD (shrugs along with the body) =====
  var HW=26, HH=24;
  var hcx=Math.round(shoulderX + sinB*12);
  var hcy=Math.round(shoulderY - cosB*12);
  var hx=hcx-HW/2, hy=hcy-HH/2;
  px(C.SKIN, hx+2, hy+4, HW-4, HH-6);
  px(C.SKIN, hx+4, hy+2, HW-8, 2);
  px(C.SKIN, hx+4, hy+HH-4, HW-8, 2);
  px(C.SKIN_SH, hx+HW-8, hy+6, 6, HH-10);
  px(C.SKIN_HI, hx+2, hy+6, 4, HH-12);
  px(C.EYE_WH, hx+16, hy+10, 4, 4);
  px(C.EYE_PU, hx+18, hy+12, 2, 2);
  px(C.HAIR,   hx+16, hy+8, 5, 2);
  px(C.HAIR,    hx+0,  hy-2, HW, 10);
  px(C.HAIR_MID,hx+2,  hy,   HW-4, 6);
  px(C.HAIR_HI, hx+6,  hy,   10, 2);
  px(C.HAIR,    hx-2,  hy+2, 4, 8);
  px(C.HAIR,    hx+HW-2, hy+2, 4, 6);
  px(C.HAIR_MID,hx+4,  hy-4, HW-10, 4);

  // ===== WOODEN BUNDLE held in front of chest + 2 hands (bouncing lightly with bbob, out of phase) =====
  var bx=shoulderX+9, by=shoulderY+10+bbob;
  drawArm(px, C.HOOD_SH, shoulderX+1, shoulderY+5, bx-4, by+1);   // back arm (behind the wooden bundle)
  px(C.SKIN, bx-6, by+0, 3, 3);
  drawWoodBundle(px, C, bx, by);
  drawArm(px, C.HOOD_LT, shoulderX+3, shoulderY+7, bx-3, by+5);   // front arm (in front of wooden bundle)
  px(C.SKIN,    bx-5, by+4, 3, 3);
  px(C.SKIN_HI, bx-5, by+4, 2, 1);
}

// wooden bundle: several horizontal pieces of wood overlapping + wood grain ends (right) + tie wire
function drawWoodBundle(px, C, cx, cy){
  cx=Math.round(cx); cy=Math.round(cy);
  var logs=[[-1,-4],[1,0],[-2,4]];
  for(var i=0;i<logs.length;i++){
    var lx=cx+logs[i][0], ly=cy+logs[i][1], L=18, H=5;
    px(C.WOOD_DK, lx-9, ly-1, L, H);
    px(C.WOOD,    lx-9, ly-1, L, H-2);
    px(C.WOOD_HI, lx-9, ly-1, L, 1);
    px(C.WOOD_MID,lx+8, ly-2, 4, H+2);    // top of the log (grain, direction of the viewer)
    px(C.WOOD_HI, lx+9, ly-1, 2, 2);
  }
  px(C.ROPE, cx-2, cy-6, 3, 16);           // vertical lanyard
}

/* ====== RAISE-FRAME ANIMATION (raise the frame — hammer) ======
   6 frames, CLOSE 1 TIME then return to standing position (single-swing, no continuous loop).
   Standing character (left anchor, hip x=22), swings the Sledgehammer in an arc from behind-over the head
   Slice down the top of the CROSSBAR connecting the 2 wooden columns (frames) on the right side → "lock" the connection.
   Same bakeChop technique: GRID 2× (96×92) → render scaled to 48×46. Foot position = stance
   bakeChop (verified NOT to penetrate the ground): feet are FIXED at GROUND=76, only the hips follow the knees.
   DRAWING IN FRAME effects (no particle effects): hammer marks, wood chips/dust, dents on beams.
   SPR['player_raise_right'] / SPR['player_raise_left'] = array of 6 canvases.

   Parameters per frame:
     ba = body tilt angle (rad). yin = leaning back to gain momentum; yang = fold until complete.
     ham = hammer handle angle (rad). loud sound = raised above head; ~0 = cut horizontally to the top of the beam.
     reach = push the hammer handle away from the shoulder (px).
     knee = degree of knee bend (hip drop) — greatest at impact frame to accumulate force.
     twist = shifting the center of gravity/attack position according to the swing rhythm (px).
     trail = 0..2 hammer SWAVE TRAI intensity (swing phase only).
     chips = 0..2 intensity of SPLASHED WOOD/DUST (collision phase + momentum only).
     mark = 1 → shows a dark DIP on the beam (after impact).
*/
function bakeRaise(){
  var CW=96, CH=92;
  var HAIR='#1a2038', HAIR_MID='#252d4a', HAIR_HI='#303860';
  var SKIN=PAL.PLAYER_SKIN, SKIN_SH='#d4b89a', SKIN_HI='#fdf0e0';
  var EYE_WH='#f4f9f7', EYE_PU='#2d4a4a';
  var HOOD='#2a3560', HOOD_LT='#3a4878', HOOD_SH='#1a2240', HOOD_MID='#222d50', HOOD_ACC='#1e2848';
  var PANTS='#c8a87a', PANTS_SH='#a88860', PANTS_HI='#dcc090', PANTS_MID='#b89870';
  var SHOE='#2a3550', SHOE_HI='#3a4870', SHOE_MID='#222c44';
  var HANDLE='#6e4226', HANDLE_HI='#8a5a36', HANDLE_DK='#4a2c16';      // rolling búa gỗ
  var METAL='#9aa0a8', METAL_HI='#cfd4da', METAL_DK='#50555c';         // Heavy steel hammer head
  var POST='#9a6b3e', POST_HI='#b8854f', POST_DK='#6e4a28';            // wooden frame columns/beams
  var CHIP=PAL.WOOD, CHIP_HI=PAL.WOOD_HI, CHIP_DK=PAL.WOOD_DARK;        // broken pieces of wood
  var DUST='#cfc8ba', DUST_DK='#aa9f8c';                                // wood dust

  // Trajectory of 1 blow: 1 gain momentum (low back hammer) → 2 raise the peak over the head → 3 strike down → 4 CONTACT (deep kneel)
  //               → 5 pulls the hammer back (dust clears) → 6 recovers, stands (hammer falls in front of the body).
  var F=[
    {ba:-0.06, ham:-1.15, reach:1, knee:1, twist:-2, trail:0, chips:0, mark:0}, // 1 gain momentum
    {ba:-0.24, ham:-1.70, reach:-1,knee:0, twist:-3, trail:1, chips:0, mark:0}, // 2 reach the top (raise it high)
    {ba: 0.34, ham:-0.50, reach:3, knee:2, twist: 2, trail:2, chips:0, mark:0}, // 3 swipe down (clear swipe)
    {ba: 0.60, ham: 0.10, reach:4, knee:5, twist: 5, trail:0, chips:2, mark:1}, // 4 COLLISION (closing the beam top)
    {ba: 0.42, ham:-0.28, reach:3, knee:3, twist: 3, trail:0, chips:1, mark:1}, // 5 pulled the hammer back, calming the force
    {ba: 0.10, ham:-0.80, reach:2, knee:1, twist: 0, trail:0, chips:0, mark:0}, // 6 recovery → stand
  ];

  var C={HAIR:HAIR,HAIR_MID:HAIR_MID,HAIR_HI:HAIR_HI,SKIN:SKIN,SKIN_SH:SKIN_SH,SKIN_HI:SKIN_HI,
    EYE_WH:EYE_WH,EYE_PU:EYE_PU,HOOD:HOOD,HOOD_LT:HOOD_LT,HOOD_SH:HOOD_SH,HOOD_MID:HOOD_MID,HOOD_ACC:HOOD_ACC,
    PANTS:PANTS,PANTS_SH:PANTS_SH,PANTS_HI:PANTS_HI,PANTS_MID:PANTS_MID,SHOE:SHOE,SHOE_HI:SHOE_HI,SHOE_MID:SHOE_MID,
    HANDLE:HANDLE,HANDLE_HI:HANDLE_HI,HANDLE_DK:HANDLE_DK,METAL:METAL,METAL_HI:METAL_HI,METAL_DK:METAL_DK,
    POST:POST,POST_HI:POST_HI,POST_DK:POST_DK,CHIP:CHIP,CHIP_HI:CHIP_HI,CHIP_DK:CHIP_DK,DUST:DUST,DUST_DK:DUST_DK};

  var arrR=[], arrL=[];
  for(var fi=0; fi<F.length; fi++){
    var c=mkCanvas(CW,CH), x=ctxOf(c);
    drawRaiseFrame(x, F[fi], C, CW, CH);
    arrR.push(c);
    var cl=mkCanvas(CW,CH), xl=ctxOf(cl);
    xl.translate(CW,0); xl.scale(-1,1); xl.drawImage(c,0,0);
    arrL.push(cl);
  }
  SPR['player_raise_right']=arrR;
  SPR['player_raise_left']=arrL;
}

// Draw a frame and build it at GRID 2×. Order: shadow → frame(background) → indentation → foot → body → head
//   → supporting hand → swipe → HAMMER + 2 hands → piece of wood/dust (last pressure).
function drawRaiseFrame(x, p, C, CW, CH){
  var px=function(col,X,Y,W,H){ x.fillStyle=col; x.fillRect(X,Y,W,H); };
  var GROUND=76, HIPX=22;
  var ba=p.ba, tw=p.twist||0, knee=p.knee;
  var sinB=Math.sin(ba), cosB=Math.cos(ba);

  // ===== ball under feet (flares out when kneeling) =====
  x.fillStyle='rgba(50,35,20,0.22)';
  x.beginPath(); x.ellipse(HIPX+4,GROUND+2,20+knee,4,0,0,Math.PI*2); x.fill();

  // ===== WOODEN FRAME (2 columns + cross beam) — draw the background =====
  drawFramePosts(px, C);
  // dent in beam at closing point (appears after impact)
  if(p.mark) drawDent(px, C);

  // ===== FIXED FEET: FIXED feet in GROUND, hips follow the knees (like bakeChop) =====
  var hipY=GROUND-24+knee;
  var bkFootX=HIPX-15+Math.round(tw*0.3);
  var bkKneeX=HIPX-9, bkKneeY=hipY+10-Math.round(knee*0.4);
  drawLimb(px, C.PANTS, C.PANTS_HI, C.PANTS_SH, HIPX-6,hipY+2, bkKneeX,bkKneeY, bkFootX,GROUND-4, 6, true);
  px(C.SHOE,    bkFootX-3, GROUND-5, 11, 5);
  px(C.SHOE_MID,bkFootX-3, GROUND-1, 10, 1);
  px(C.SHOE_HI, bkFootX-3, GROUND-5, 5, 1);
  var ftFootX=HIPX+12+tw;
  var ftKneeX=HIPX+10+Math.round(knee*0.5)+Math.round(tw*0.4), ftKneeY=hipY+8-Math.round(knee*0.2);
  drawLimb(px, C.PANTS, C.PANTS_HI, C.PANTS_SH, HIPX+5,hipY+2, ftKneeX,ftKneeY, ftFootX,GROUND-4, 7, false);
  px(C.SHOE,    ftFootX-2, GROUND-5, 13, 5);
  px(C.SHOE_HI, ftFootX-2, GROUND-5, 7, 1);
  px(C.SHOE_MID,ftFootX-2, GROUND-1, 11, 1);

  // ===== BODY inclined to bodyAng around hips =====
  var TORSO=18;
  var shoulderX=Math.round(HIPX + sinB*TORSO);
  var shoulderY=Math.round(hipY  - cosB*TORSO);
  var steps=Math.max(TORSO, Math.round(Math.hypot(shoulderX-HIPX, hipY-shoulderY)));
  for(var t=0;t<=steps;t++){
    var f=t/steps;
    var cx=Math.round(HIPX + (shoulderX-HIPX)*f);
    var cy=Math.round(hipY  + (shoulderY-hipY)*f);
    px(C.HOOD,    cx-8, cy, 18, 2);
    px(C.HOOD_LT, cx-8, cy, 4, 2);
    px(C.HOOD_SH, cx+6, cy, 4, 2);
  }
  px(C.HOOD_ACC, Math.round((HIPX+shoulderX)/2)-1, Math.round((hipY+shoulderY)/2)-3, 3, 7);
  px(C.HOOD_MID, shoulderX-4, shoulderY+3, 8, 6);

  // ===== CHIBI'S HEAD tilts along with its body =====
  var HW=26, HH=24;
  var hcx=Math.round(shoulderX + sinB*12);
  var hcy=Math.round(shoulderY - cosB*12);
  var hx=hcx-HW/2, hy=hcy-HH/2;
  px(C.SKIN, hx+2, hy+4, HW-4, HH-6);
  px(C.SKIN, hx+4, hy+2, HW-8, 2);
  px(C.SKIN, hx+4, hy+HH-4, HW-8, 2);
  px(C.SKIN_SH, hx+HW-8, hy+6, 6, HH-10);
  px(C.SKIN_HI, hx+2, hy+6, 4, HH-12);
  var eyeDown=(ba>0.4)?2:0;   // Look down at the closing point when bending
  px(C.EYE_WH, hx+16, hy+10+eyeDown, 4, 4);
  px(C.EYE_PU, hx+18, hy+12+eyeDown, 2, 2);
  px(C.HAIR,   hx+16, hy+8+eyeDown, 5, 2);
  px(C.HAIR,    hx+0,  hy-2, HW, 10);
  px(C.HAIR_MID,hx+2,  hy,   HW-4, 6);
  px(C.HAIR_HI, hx+6,  hy,   10, 2);
  px(C.HAIR,    hx-2,  hy+2, 4, 8);
  px(C.HAIR,    hx+HW-2, hy+2, 4, 6);
  px(C.HAIR_MID,hx+4,  hy-4, HW-10, 4);

  // ===== REAR HAND (supports the handle of the hammer, near the shoulder) — drawn in front of the hammer =====
  px(C.HOOD_LT, shoulderX+1, shoulderY+4, 6, 8);

  // ===== Hammer STRAW (behind the hammer, in front of the body) =====
  if(p.trail) drawSwingTrail(x, shoulderX+2, shoulderY+6, p.ham, p.trail);

  // ===== HAMMER + 2 HANDS =====
  var gx=shoulderX+2+p.reach, gy=shoulderY+6;
  drawHammer(px, C, gx, gy, p);

  // ===== PIECE OF WOOD/DUST — drawn last, thrown from point on beam =====
  if(p.chips) drawSplinter(px, C, p.chips);
}

// Sledgehammer: wooden handle + steel hammer head (heavy rectangular block) + 2 hands holding the handle. Grid 2×.
function drawHammer(px, C, gx, gy, p){
  var ang=p.ham;
  var HL=22;                                  // handle length (2×)
  var ux=Math.cos(ang), uy=Math.sin(ang);     // along the handle (towards the hammer head)
  var nx=-uy, ny=ux;                           // perpendicular to the handle
  var bx=gx+ux*HL, by=gy+uy*HL;               // shank head (where the hammer head attaches)

  // ----- 3px thick wooden handle -----
  for(var s=0;s<=HL;s++){
    var ix=Math.round(gx+ux*s), iy=Math.round(gy+uy*s);
    px(C.HANDLE_DK, ix-2, iy-2, 4, 4);
    px(C.HANDLE,    ix-1, iy-1, 2, 2);
    if(s%5===0) px(C.HANDLE_HI, ix-1, iy-1, 1, 1);
  }
  px(C.HANDLE_DK, Math.round(gx-ux*2)-2, Math.round(gy-uy*2)-2, 4, 4);   // The hilt bulges close to the body

  // ----- HAMMER HEAD: placed according to the axis system (u,n) at the handle bx,by -----
  function head(uOff,nOff,w,h,col){
    var cxp=bx+ux*uOff+nx*nOff, cyp=by+uy*uOff+ny*nOff;
    px(col, Math.round(cxp), Math.round(cyp), w, h);
  }
  head(-5,-6, 13,12, C.METAL_DK);     // Dark border of hammerhead block
  head(-4,-5, 12,10, C.METAL);        // body đầu búa
  head(-4,-5, 12,3,  C.METAL_HI);     // top light edge
  head(-4, 3, 12,2,  C.METAL_DK);     // bottom ball
  head(6,-5, 3,10,  C.METAL_HI);      // closed face (shiny)
  head(-5,-4, 2,8,  C.METAL_DK);      // hammerhead rear
  head(-1,-6, 3,12, C.HANDLE_DK);     // Wooden wedge holds the hammer head

  // ----- 2 HANDS holding the handle -----
  px(C.SKIN,    Math.round(gx)-2, Math.round(gy)-2, 5, 5);                 // lower hand (gần người)
  px(C.SKIN_HI, Math.round(gx)-2, Math.round(gy)-2, 3, 2);
  var ux2=Math.round(gx+ux*8), uy2=Math.round(gy+uy*8);
  px(C.SKIN,    ux2-2, uy2-2, 5, 5);                                       // upper hand (về phía đầu búa)
  px(C.SKIN_SH, ux2,   uy2+1, 3, 2);
}

// WOODEN FRAME: 2 vertical columns + cross beam connecting the top (the joint is being bolted). On the right, behind the character.
function drawFramePosts(px, C){
  var base=74, top=48;
  function post(X){
    px(C.POST_DK, X-1, top, 8, base-top);
    px(C.POST,    X,   top, 6, base-top);
    px(C.POST_HI, X,   top, 2, base-top);          // left edge light edge
    for(var g=top+4; g<base; g+=7){ px(C.POST_DK, X, g, 6, 1); }   // horizontal wood grain
  }
  post(62); post(80);
  // The crossbar rests on top of two columns
  px(C.POST_DK, 58, 44, 32, 7);
  px(C.POST,    58, 45, 32, 5);
  px(C.POST_HI, 58, 45, 32, 1);
  px(C.POST_DK, 58, 49, 32, 1);
  px(C.POST_DK, 65, 47, 1, 2); px(C.POST_DK, 83, 47, 1, 2);        // wooden dowel joint
}

// dark indentation on the beam at the point of closure (top of the proximal column) — appears only after impact
function drawDent(px, C){
  px(C.POST_DK, 62, 44, 7, 3);
  px(C.POST_DK, 64, 45, 3, 4);
}

// Hammer STRAW: white-blue blurred arc hugging the swing trajectory (drawn in arc, fading with intensity)
function drawSwingTrail(x, cx, cy, ham, intensity){
  var R=26;
  x.save();
  x.strokeStyle='rgba(216,232,255,'+(0.10*intensity).toFixed(3)+')';
  x.lineWidth=4;
  x.beginPath(); x.arc(cx, cy, R, ham-1.3, ham, false); x.stroke();
  x.strokeStyle='rgba(244,250,255,'+(0.13*intensity).toFixed(3)+')';
  x.lineWidth=2;
  x.beginPath(); x.arc(cx, cy, R-3, ham-1.0, ham, false); x.stroke();
  x.restore();
}

// PIECE OF WOOD + DUST thrown from the point on the beam (fixed ~x64,y46 so it can still be seen when the hammer is pulled up)
function drawSplinter(px, C, n){
  var ex=64, ey=46;
  px(C.CHIP_HI, ex-1, ey-1, 3, 3);                  // bright collision rays
  px(C.CHIP,    ex+4, ey-6, 3, 3);
  px(C.CHIP_HI, ex+5, ey-6, 2, 1);
  px(C.CHIP_DK, ex+8, ey-1, 2, 2);
  px(C.CHIP,    ex-4, ey-7, 3, 2);
  px(C.DUST,    ex+1, ey+3, 2, 2);
  if(n>1){
    px(C.CHIP,    ex+10, ey-9,  3, 3);
    px(C.CHIP_HI, ex+12, ey-5,  2, 2);
    px(C.CHIP_DK, ex-6,  ey-11, 2, 2);
    px(C.CHIP,    ex+2,  ey-13, 3, 2);
    px(C.DUST,    ex+7,  ey-12, 2, 1);
    px(C.DUST_DK, ex-8,  ey-3,  2, 1);
  }
}

/* ====== ROOF ANIMATION (roofing — tiling) ======
   6 frame: standing on a low CHAIR, front hand holding attic tile, back hand holding nail hammer.
   Smooth loop (place tile → align → raise hammer → close → tap lightly → lower hand). Sloped roof top-RIGHT.
   GRID 2× (96×92) → render 48×46. Pivot: CHAIR BASE touches the ground row 76 = Player.y (like all build animations);
   feet STAND ON THE CHAIR (row 72) FIXED in every frame → do not lift/sink. Drawing effect in frame.
   SPR['player_roof_right'] / SPR['player_roof_left'].

   Parameters per frame:
     ba = angle of body inclination toward roof (rad).
     hg=[x,y] = hand holding HAMMER (base of handle).  hh=[x,y] = hammer HEAD (closing point).
     tl=[x,y] = the hand holding the TILE and holding it against the roof.
     chips = 0..2 impact rays + chips/dust (closed frame + momentum).
*/
function bakeRoof(){
  var CW=96, CH=92;
  var HAIR='#1a2038', HAIR_MID='#252d4a', HAIR_HI='#303860';
  var SKIN=PAL.PLAYER_SKIN, SKIN_SH='#d4b89a', SKIN_HI='#fdf0e0';
  var EYE_WH='#f4f9f7', EYE_PU='#2d4a4a';
  var HOOD='#2a3560', HOOD_LT='#3a4878', HOOD_SH='#1a2240', HOOD_MID='#222d50', HOOD_ACC='#1e2848';
  var PANTS='#c8a87a', PANTS_SH='#a88860', PANTS_HI='#dcc090', PANTS_MID='#b89870';
  var SHOE='#2a3550', SHOE_HI='#3a4870', SHOE_MID='#222c44';
  var STOOL='#9a6b3e', STOOL_HI='#b8854f', STOOL_DK='#6e4a28';                 // wooden chair
  var TILE='#c25a3c', TILE_HI='#dd7a52', TILE_DK='#8f3f28', TILE_DK2='#6e2f1e';// red tile
  var ROOFW_DK='#5a4630';                                                       // roof baseboard
  var HANDLE='#6e4226', HANDLE_DK='#4a2c16';                                    // rolling búa
  var METAL='#9aa0a8', METAL_HI='#cfd4da', METAL_DK='#50555c';                  // steel hammer head
  var SPARK='#ffe8b0', CHIP=PAL.WOOD, CHIP_DK=PAL.WOOD_DARK, DUST='#cfc8ba';    // rays + chips + dust

  // 1 put the attic tile · 2 align the joint · 3 raise the hammer high · 4 CLOSE (bump) · 5 tap lightly · 6 lower the hand (loop)
  var F=[
    {ba:0.22, hg:[33,38], hh:[41,42], tl:[45,32], chips:0},
    {ba:0.26, hg:[33,37], hh:[41,41], tl:[44,31], chips:0},
    {ba:0.30, hg:[34,28], hh:[45,15], tl:[44,31], chips:0},
    {ba:0.34, hg:[36,31], hh:[47,27], tl:[44,31], chips:2},
    {ba:0.27, hg:[35,30], hh:[46,23], tl:[44,31], chips:1},
    {ba:0.20, hg:[33,38], hh:[41,42], tl:[43,33], chips:0},
  ];

  var C={HAIR:HAIR,HAIR_MID:HAIR_MID,HAIR_HI:HAIR_HI,SKIN:SKIN,SKIN_SH:SKIN_SH,SKIN_HI:SKIN_HI,
    EYE_WH:EYE_WH,EYE_PU:EYE_PU,HOOD:HOOD,HOOD_LT:HOOD_LT,HOOD_SH:HOOD_SH,HOOD_MID:HOOD_MID,HOOD_ACC:HOOD_ACC,
    PANTS:PANTS,PANTS_SH:PANTS_SH,PANTS_HI:PANTS_HI,PANTS_MID:PANTS_MID,SHOE:SHOE,SHOE_HI:SHOE_HI,SHOE_MID:SHOE_MID,
    STOOL:STOOL,STOOL_HI:STOOL_HI,STOOL_DK:STOOL_DK,TILE:TILE,TILE_HI:TILE_HI,TILE_DK:TILE_DK,TILE_DK2:TILE_DK2,
    ROOFW_DK:ROOFW_DK,HANDLE:HANDLE,HANDLE_DK:HANDLE_DK,METAL:METAL,METAL_HI:METAL_HI,METAL_DK:METAL_DK,
    SPARK:SPARK,CHIP:CHIP,CHIP_DK:CHIP_DK,DUST:DUST};

  var arrR=[], arrL=[];
  for(var fi=0; fi<F.length; fi++){
    var c=mkCanvas(CW,CH), x=ctxOf(c);
    drawRoofFrame(x, F[fi], C, CW, CH);
    arrR.push(c);
    var cl=mkCanvas(CW,CH), xl=ctxOf(cl);
    xl.translate(CW,0); xl.scale(-1,1); xl.drawImage(c,0,0);
    arrL.push(cl);
  }
  SPR['player_roof_right']=arrR;
  SPR['player_roof_left']=arrL;
}

// Draw a roofing frame. Order: shadow → roof + tile (background) → chair → 2 legs → body → head
//   → hand + hammer → tile + clamp → beam/dust (last).
function drawRoofFrame(x, p, C, CW, CH){
  var px=function(col,X,Y,W,H){ x.fillStyle=col; x.fillRect(X,Y,W,H); };
  var STOOLTOP=72, HIPX=22;
  var FOOTY=STOOLTOP-4;                 // foot point (like chop: GROUND-4)
  var ba=p.ba;
  var sinB=Math.sin(ba), cosB=Math.cos(ba);
  var hipY=STOOLTOP-24;

  // ===== ball under the chair (fixed) =====
  x.fillStyle='rgba(50,35,20,0.22)';
  x.beginPath(); x.ellipse(HIPX+2,78,18,4,0,0,Math.PI*2); x.fill();

  // ===== ROOF + TILE (background) =====
  drawRoofTiles(px, C);

  // ===== CHAIR (under the feet) =====
  drawStool(px, C, STOOLTOP);

  // ===== 2 FEET standing on chair (feet FIXED on chair surface, DO NOT lift) =====
  roofLeg(px, C, HIPX-5,hipY+2, HIPX-6,FOOTY, 6, true,  STOOLTOP);   // hind legs (dark)
  roofLeg(px, C, HIPX+5,hipY+2, HIPX+6,FOOTY, 7, false, STOOLTOP);   // front legs (light)

  // ===== BODY leaning towards roof =====
  var TORSO=18;
  var shoulderX=Math.round(HIPX + sinB*TORSO);
  var shoulderY=Math.round(hipY  - cosB*TORSO);
  var steps=Math.max(TORSO, Math.round(Math.hypot(shoulderX-HIPX, hipY-shoulderY)));
  for(var t=0;t<=steps;t++){
    var f=t/steps;
    var cx=Math.round(HIPX + (shoulderX-HIPX)*f);
    var cy=Math.round(hipY  + (shoulderY-hipY)*f);
    px(C.HOOD,    cx-8, cy, 18, 2);
    px(C.HOOD_LT, cx-8, cy, 4, 2);
    px(C.HOOD_SH, cx+6, cy, 4, 2);
  }
  px(C.HOOD_ACC, Math.round((HIPX+shoulderX)/2)-1, Math.round((hipY+shoulderY)/2)-3, 3, 7);
  px(C.HOOD_MID, shoulderX-4, shoulderY+3, 8, 6);

  // ===== CHIBI HEAD (looking towards the roof) =====
  var HW=26, HH=24;
  var hcx=Math.round(shoulderX + sinB*12);
  var hcy=Math.round(shoulderY - cosB*12);
  var hx=hcx-HW/2, hy=hcy-HH/2;
  px(C.SKIN, hx+2, hy+4, HW-4, HH-6);
  px(C.SKIN, hx+4, hy+2, HW-8, 2);
  px(C.SKIN, hx+4, hy+HH-4, HW-8, 2);
  px(C.SKIN_SH, hx+HW-8, hy+6, 6, HH-10);
  px(C.SKIN_HI, hx+2, hy+6, 4, HH-12);
  px(C.EYE_WH, hx+16, hy+10, 4, 4);
  px(C.EYE_PU, hx+18, hy+12, 2, 2);
  px(C.HAIR,   hx+16, hy+8, 5, 2);
  px(C.HAIR,    hx+0,  hy-2, HW, 10);
  px(C.HAIR_MID,hx+2,  hy,   HW-4, 6);
  px(C.HAIR_HI, hx+6,  hy,   10, 2);
  px(C.HAIR,    hx-2,  hy+2, 4, 8);
  px(C.HAIR,    hx+HW-2, hy+2, 4, 6);
  px(C.HAIR_MID,hx+4,  hy-4, HW-10, 4);

  // ===== BACK HAND holding HAMMER (reaching the roof) =====
  drawArm(px, C.HOOD_SH, shoulderX-1, shoulderY+4, p.hg[0], p.hg[1]);
  drawNailHammer(px, C, p.hg[0],p.hg[1], p.hh[0],p.hh[1]);
  px(C.SKIN, Math.round(p.hg[0])-1, Math.round(p.hg[1])-1, 3, 3);    // hand holding hammer

  // ===== TILE being placed + FRONT HAND holding the tile (draw later) =====
  drawRoofTile(px, C, p.tl[0], p.tl[1]);
  drawArm(px, C.HOOD_LT, shoulderX+2, shoulderY+5, p.tl[0]-2, p.tl[1]+1);
  px(C.SKIN,    Math.round(p.tl[0])-3, Math.round(p.tl[1]), 3, 3);   // hand holding tile
  px(C.SKIN_HI, Math.round(p.tl[0])-3, Math.round(p.tl[1]), 2, 1);

  // ===== IMPACT + SMASH/DUST (last impact) =====
  if(p.chips) drawRoofSpark(px, C, p.hh[0], p.hh[1]+2, p.chips);
}

// Low wooden CHAIR: solid block from the chair surface (top) to the ground (row76); Bright seat surface + 2-step fake slot.
function drawStool(px, C, top){
  var base=76, X0=10, X1=34;
  px(C.STOOL_DK, X0-1, top, X1-X0+2, base-top+1);   // chair block border
  px(C.STOOL,    X0,   top, X1-X0,   base-top);
  px(C.STOOL_HI, X0,   top, X1-X0,   1);            // chair surface (standing place)
  px(C.STOOL_DK, X0,   top+2, X1-X0, 1);            // compartment slot
}

// 1 leg standing on chair: hip→knee→foot (road pillow + bow1); feet at FOOTY, shoe soles at STOOLTOP.
function roofLeg(px, C, hipX,hipY, footX,footY, w, back, STOOLTOP){
  var t=0.55, bow=1;
  var kneeX=Math.round(hipX+(footX-hipX)*t)+bow;
  var kneeY=Math.round(hipY+(footY-hipY)*t);
  drawLimb(px, C.PANTS, C.PANTS_HI, C.PANTS_SH, hipX,hipY, kneeX,kneeY, footX,footY, w, back);
  px(back?C.SHOE_MID:C.SHOE, footX-3, STOOLTOP-5, 11, 5);
  if(!back) px(C.SHOE_HI, footX-3, STOOLTOP-5, 5, 1);
  px(C.SHOE_MID, footX-3, STOOLTOP-1, 10, 1);
}

// SLOPED ROOF up-right: base board + 2 staggered rows of tiles + NEW tile (bright) at the working edge.
function drawRoofTiles(px, C){
  var N=11;
  for(var i=0;i<N;i++){ var bx=38+i*5, by=40-Math.round(i*2.3); px(C.ROOFW_DK, bx, by, 7, 9); }   // baseboard
  for(var i=0;i<N;i++){ var bx=38+i*5, by=37-Math.round(i*2.3); px(C.TILE_DK2, bx, by, 7, 5); }    // bottom row (roofed, dark)
  for(var i=1;i<N;i++){ var bx=38+i*5, by=33-Math.round(i*2.3);                                    // top row (roofed)
    px(C.TILE_DK, bx, by, 6, 5); px(C.TILE, bx, by, 6, 4); px(C.TILE_HI, bx, by, 6, 1);
  }
  px(C.TILE_DK, 40, 29, 8, 6);   // NEW TILE is roofing (light) at the edge near the character
  px(C.TILE,    41, 30, 7, 4);
  px(C.TILE_HI, 41, 30, 7, 1);
}

// tile held in hand and pressed against the roof (center at x,y)
function drawRoofTile(px, C, x, y){
  x=Math.round(x); y=Math.round(y);
  px(C.TILE_DK, x-5, y-2, 10, 5);
  px(C.TILE,    x-5, y-2, 10, 4);
  px(C.TILE_HI, x-5, y-2, 10, 1);
}

// nail hammer: thin handle from hand (gx,gy) to hammer head (hx,hy) + horizontal steel hammer head.
function drawNailHammer(px, C, gx, gy, hx, hy){
  var n=Math.max(Math.abs(hx-gx),Math.abs(hy-gy),1);
  for(var i=0;i<=n;i++){
    var ix=Math.round(gx+(hx-gx)*i/n), iy=Math.round(gy+(hy-gy)*i/n);
    px(C.HANDLE_DK, ix-1, iy-1, 3, 3);
    px(C.HANDLE,    ix-1, iy-1, 2, 2);
  }
  px(C.METAL_DK, Math.round(hx)-4, Math.round(hy)-3, 8, 6);   // hammer head
  px(C.METAL,    Math.round(hx)-3, Math.round(hy)-2, 7, 4);
  px(C.METAL_HI, Math.round(hx)-3, Math.round(hy)-2, 7, 1);
  px(C.METAL_DK, Math.round(hx)-3, Math.round(hy)+1, 7, 1);
  px(C.METAL_HI, Math.round(hx)+3, Math.round(hy)-3, 2, 6);   // bright face
}

// Impact ray + wood chips + dust splash at closing point (x,y)
function drawRoofSpark(px, C, x, y, n){
  x=Math.round(x); y=Math.round(y);
  px(C.SPARK,  x-1, y-1, 3, 3);
  px(C.CHIP,   x+3, y-4, 2, 2);
  px(C.DUST,   x-4, y-3, 2, 2);
  px(C.CHIP,   x+5, y+1, 2, 2);
  if(n>1){
    px(C.CHIP,    x+7, y-6, 2, 2);
    px(C.DUST,    x-6, y-6, 2, 1);
    px(C.SPARK,   x+2, y-7, 1, 1);
    px(C.CHIP_DK, x+9, y-2, 2, 2);
  }
}

/* ====== FINISH ANIMATION (complete — waving to show off the house) ======
   6 frame idle light celebration, LOOP: stand straight, one hand waving high, the other hand on the hip,
   body bounces, head tilts to the rhythm of waving, sparkle ✦ flashes around the head/side of the house.
   GRID 2× (96×92) → render 48×46. Pivot: 2 feet FIXED at GROUND=76 (= Player.y); only
   hips/body/head/arms swing → NO sinking/transcending. Sparkle draws LAST (separate layer), does not touch hitbox.
   SPR['player_finish_right'] / SPR['player_finish_left'].

   Parameters per frame:
     bob = vertical hip bounce (yin = bounce). Legs still anchor GROUND.
     ba = tilt the body (light sound = puff out the chest, proud).
     aang = angle ARM waving (rad, negative = raised); FIXED arm length → no stretch.
     hand = tilt the waving hand (-1 left / +1 right / 0).
     htilt = head tilt (px, in the rhythm of waving).
     spark = 0..2 sparkle intensity (brightest frame 2-3, dim 5-6).
*/
function bakeFinish(){
  var CW=96, CH=92;
  var HAIR='#1a2038', HAIR_MID='#252d4a', HAIR_HI='#303860';
  var SKIN=PAL.PLAYER_SKIN, SKIN_SH='#d4b89a', SKIN_HI='#fdf0e0';
  var EYE_WH='#f4f9f7', EYE_PU='#2d4a4a';
  var HOOD='#2a3560', HOOD_LT='#3a4878', HOOD_SH='#1a2240', HOOD_MID='#222d50', HOOD_ACC='#1e2848';
  var PANTS='#c8a87a', PANTS_SH='#a88860', PANTS_HI='#dcc090', PANTS_MID='#b89870';
  var SHOE='#2a3550', SHOE_HI='#3a4870', SHOE_MID='#222c44';
  var SPK='#ffe9a8', SPK_HI='#fffdf0';                        // yellow/white sparkle

  var F=[
    {bob: 0, ba: 0.00, aang:-0.55, hand:0,  htilt:0,  spark:0}, // 1 prepare, arms at shoulder level
    {bob:-2, ba:-0.04, aang:-1.35, hand:0,  htilt:0,  spark:2}, // 2 held high, sparkle the brightest
    {bob:-2, ba:-0.08, aang:-1.48, hand:-1, htilt:-2, spark:2}, // 3 waved left, head tilted left
    {bob:-1, ba:-0.06, aang:-1.22, hand: 1, htilt: 2, spark:1}, // 4 waved right, head tilted right
    {bob:-2, ba:-0.08, aang:-1.40, hand:0,  htilt:0,  spark:1}, // 5 hold the peak, bounce slightly
    {bob: 0, ba: 0.00, aang:-0.80, hand:0,  htilt:0,  spark:0}, // 6 returns (loop returns 1)
  ];

  var C={HAIR:HAIR,HAIR_MID:HAIR_MID,HAIR_HI:HAIR_HI,SKIN:SKIN,SKIN_SH:SKIN_SH,SKIN_HI:SKIN_HI,
    EYE_WH:EYE_WH,EYE_PU:EYE_PU,HOOD:HOOD,HOOD_LT:HOOD_LT,HOOD_SH:HOOD_SH,HOOD_MID:HOOD_MID,HOOD_ACC:HOOD_ACC,
    PANTS:PANTS,PANTS_SH:PANTS_SH,PANTS_HI:PANTS_HI,PANTS_MID:PANTS_MID,SHOE:SHOE,SHOE_HI:SHOE_HI,SHOE_MID:SHOE_MID,
    SPK:SPK,SPK_HI:SPK_HI};

  var arrR=[], arrL=[];
  for(var fi=0; fi<F.length; fi++){
    var c=mkCanvas(CW,CH), x=ctxOf(c);
    drawFinishFrame(x, F[fi], C, CW, CH);
    arrR.push(c);
    var cl=mkCanvas(CW,CH), xl=ctxOf(cl);
    xl.translate(CW,0); xl.scale(-1,1); xl.drawImage(c,0,0);
    arrL.push(cl);
  }
  SPR['player_finish_right']=arrR;
  SPR['player_finish_left']=arrL;
}

// Draw a celebration frame. Order: shadow → 2 legs → body → head → hands on hips → waving hands → sparkle.
function drawFinishFrame(x, p, C, CW, CH){
  var px=function(col,X,Y,W,H){ x.fillStyle=col; x.fillRect(X,Y,W,H); };
  var GROUND=76, HIPX=22;
  var bob=p.bob||0, ba=p.ba||0, ht=p.htilt||0;
  var sinB=Math.sin(ba), cosB=Math.cos(ba);
  var hipY=GROUND-26+bob;                 // hips swing (legs still anchored GROUND)

  // ===== ball under foot (fixed, not bouncy) =====
  x.fillStyle='rgba(50,35,20,0.22)';
  x.beginPath(); x.ellipse(HIPX+2,GROUND+2,17,4,0,0,Math.PI*2); x.fill();

  // ===== 2 LEGS standing straight (feet anchored GROUND, DO NOT lift) =====
  carryLeg(px, C, HIPX, hipY, GROUND, -1, -4, 0, 5, true);   // far foot
  carryLeg(px, C, HIPX, hipY, GROUND,  1,  4, 0, 7, false);  // feet close

  // ===== BODY (slightly arch in threes, sway in hips) =====
  var TORSO=18;
  var shoulderX=Math.round(HIPX + sinB*TORSO);
  var shoulderY=Math.round(hipY  - cosB*TORSO);
  var steps=Math.max(TORSO, Math.round(Math.hypot(shoulderX-HIPX, hipY-shoulderY)));
  for(var t=0;t<=steps;t++){
    var f=t/steps;
    var cx=Math.round(HIPX + (shoulderX-HIPX)*f);
    var cy=Math.round(hipY  + (shoulderY-hipY)*f);
    px(C.HOOD,    cx-8, cy, 18, 2);
    px(C.HOOD_LT, cx-8, cy, 4, 2);
    px(C.HOOD_SH, cx+6, cy, 4, 2);
  }
  px(C.HOOD_ACC, Math.round((HIPX+shoulderX)/2)-1, Math.round((hipY+shoulderY)/2)-3, 3, 7);
  px(C.HOOD_MID, shoulderX-4, shoulderY+3, 8, 6);

  // ===== CHIBI'S HEAD (tilts according to the waving rhythm = translates x according to htilt) =====
  var HW=26, HH=24;
  var hcx=Math.round(shoulderX + sinB*12) + ht;
  var hcy=Math.round(shoulderY - cosB*12);
  var hx=hcx-HW/2, hy=hcy-HH/2;
  px(C.SKIN, hx+2, hy+4, HW-4, HH-6);
  px(C.SKIN, hx+4, hy+2, HW-8, 2);
  px(C.SKIN, hx+4, hy+HH-4, HW-8, 2);
  px(C.SKIN_SH, hx+HW-8, hy+6, 6, HH-10);
  px(C.SKIN_HI, hx+2, hy+6, 4, HH-12);
  px(C.EYE_WH, hx+15+ht, hy+10, 4, 4);
  px(C.EYE_PU, hx+17+ht, hy+12, 2, 2);
  px(C.HAIR,   hx+15+ht, hy+8, 5, 2);
  px(C.HAIR,    hx+0,  hy-2, HW, 10);
  px(C.HAIR_MID,hx+2,  hy,   HW-4, 6);
  px(C.HAIR_HI, hx+6,  hy,   10, 2);
  px(C.HAIR,    hx-2,  hy+2, 4, 8);
  px(C.HAIR,    hx+HW-2, hy+2, 4, 6);
  px(C.HAIR_MID,hx+4,  hy-4, HW-10, 4);

  // ===== KIA'S HAND on hip (drawing in front of waving hand) =====
  drawArm(px, C.HOOD_SH, shoulderX-2, shoulderY+5, HIPX+5, hipY-2);
  px(C.SKIN, HIPX+4, hipY-3, 3, 3);                          // hands on hips

  // ===== WAVE HAND (FIXED length, only rotates aang → does not stretch) =====
  var L=18, ax=shoulderX+2, ay=shoulderY+4;
  var hxp=ax+Math.cos(p.aang)*L, hyp=ay+Math.sin(p.aang)*L;
  drawArm(px, C.HOOD_LT, ax, ay, hxp, hyp);
  drawWaveHand(px, C, hxp, hyp, p.hand||0);

  // ===== SPARKLE (separate layer, drawn last) =====
  if(p.spark) drawFinishSparkle(px, C, p.spark);
}

// open hand waving (palm + 3 fingers spread); tilt = tilt left(-1)/right(+1).
function drawWaveHand(px, C, x, y, tilt){
  x=Math.round(x); y=Math.round(y); var t=tilt||0;
  px(C.SKIN,    x-2, y-2, 5, 5);            // palm
  px(C.SKIN_HI, x-2, y-2, 2, 2);
  px(C.SKIN, x-2+t, y-5, 1, 3);            // finger
  px(C.SKIN, x+0+t, y-6, 1, 4);
  px(C.SKIN, x+2+t, y-5, 1, 3);
}

// sparkle ✦ around the head/side of the house (upper-right corner); n=magnitude (more stars when bright).
function drawFinishSparkle(px, C, n){
  function star(cx,cy,s,col){ px(col,cx-s,cy,s*2+1,1); px(col,cx,cy-s,1,s*2+1); }
  star(52,12,2,C.SPK);
  star(60,24,1,C.SPK_HI);
  if(n>1){
    star(46,8,2,C.SPK_HI);
    star(64,16,1,C.SPK);
    star(40,20,1,C.SPK_HI);
    star(58,6,1,C.SPK);
  }
}

/* ====== PAINT ANIMATION (house paint — paint roller) ======
   6 frame loop: stand next to the wall (right), one hand holding the ROLLER to sweep up and down along the wall,
   The other hand drops naturally; Paint TRAY placed on the ground. The sweeping rhythm is as steady as a painter's.
   GRID 2× (96×92) → render 48×46. Pivot: 2 feet FIXED at GROUND=76 (= Player.y); only
   hips/torso swings in a sweeping rhythm → heels do NOT lift, do not sink. Paint layer + FINAL paint drop (separate layer).
   SPR['player_paint_right'] / SPR['player_paint_left'].

   Parameters per frame:
     ba = lean your body towards the wall.   bob = hip swing (yin = reaching/standing on tiptoes, yang = bending towards the tray).
     rh=[x,y] = hand holding the roller handle.   rt=[x,y] = CENTER of roller drum (scan point).
     dip = 1 → roller in TRAY (do not draw fresh paint on the wall).   drip = drop of paint.
*/
function bakePaint(){
  var CW=96, CH=92;
  var HAIR='#1a2038', HAIR_MID='#252d4a', HAIR_HI='#303860';
  var SKIN=PAL.PLAYER_SKIN, SKIN_SH='#d4b89a', SKIN_HI='#fdf0e0';
  var EYE_WH='#f4f9f7', EYE_PU='#2d4a4a';
  var HOOD='#2a3560', HOOD_LT='#3a4878', HOOD_SH='#1a2240', HOOD_MID='#222d50', HOOD_ACC='#1e2848';
  var PANTS='#c8a87a', PANTS_SH='#a88860', PANTS_HI='#dcc090', PANTS_MID='#b89870';
  var SHOE='#2a3550', SHOE_HI='#3a4870', SHOE_MID='#222c44';
  var PAINT='#9cbf86', PAINT_HI='#bcd9a4', PAINT_DK='#6f9460';        // paint (sage green)
  var WALL='#d8cdb8', WALL_HI='#e8e0d0', WALL_DK='#b8ac94';           // stucco wall
  var ROLLER='#dcd6c8', ROLLER_HI='#f0ece0', ROLLER_DK='#a8a090';    // roller drum (foam)
  var TRAY='#7a7a82', TRAY_DK='#52525a';                             // metal tray
  var HANDLE='#6e4226', HANDLE_DK='#4a2c16';                         // rolling

  // 1 prepare (low) · 2 raise · 3 peak · 4 lower · 5 roll back to the tray · 6 return (loop)
  var F=[
    {ba:0.16, bob: 0, rh:[44,48], rt:[60,54], dip:0, drip:1},
    {ba:0.18, bob:-1, rh:[44,40], rt:[60,42], dip:0, drip:0},
    {ba:0.22, bob:-2, rh:[45,30], rt:[61,30], dip:0, drip:0},
    {ba:0.18, bob:-1, rh:[44,42], rt:[60,46], dip:0, drip:1},
    {ba:0.10, bob: 1, rh:[36,54], rt:[44,62], dip:1, drip:0},
    {ba:0.14, bob: 0, rh:[43,50], rt:[59,54], dip:0, drip:0},
  ];

  var C={HAIR:HAIR,HAIR_MID:HAIR_MID,HAIR_HI:HAIR_HI,SKIN:SKIN,SKIN_SH:SKIN_SH,SKIN_HI:SKIN_HI,
    EYE_WH:EYE_WH,EYE_PU:EYE_PU,HOOD:HOOD,HOOD_LT:HOOD_LT,HOOD_SH:HOOD_SH,HOOD_MID:HOOD_MID,HOOD_ACC:HOOD_ACC,
    PANTS:PANTS,PANTS_SH:PANTS_SH,PANTS_HI:PANTS_HI,PANTS_MID:PANTS_MID,SHOE:SHOE,SHOE_HI:SHOE_HI,SHOE_MID:SHOE_MID,
    PAINT:PAINT,PAINT_HI:PAINT_HI,PAINT_DK:PAINT_DK,WALL:WALL,WALL_HI:WALL_HI,WALL_DK:WALL_DK,
    ROLLER:ROLLER,ROLLER_HI:ROLLER_HI,ROLLER_DK:ROLLER_DK,TRAY:TRAY,TRAY_DK:TRAY_DK,HANDLE:HANDLE,HANDLE_DK:HANDLE_DK};

  var arrR=[], arrL=[];
  for(var fi=0; fi<F.length; fi++){
    var c=mkCanvas(CW,CH), x=ctxOf(c);
    drawPaintFrame(x, F[fi], C, CW, CH);
    arrR.push(c);
    var cl=mkCanvas(CW,CH), xl=ctxOf(cl);
    xl.translate(CW,0); xl.scale(-1,1); xl.drawImage(c,0,0);
    arrL.push(cl);
  }
  SPR['player_paint_right']=arrR;
  SPR['player_paint_left']=arrL;
}

// Draw a house painting frame. Order: shadow → wall + paint streak → legs → body → head → loose arms
//   → tray → hand + roller → paint drop (last applied).
function drawPaintFrame(x, p, C, CW, CH){
  var px=function(col,X,Y,W,H){ x.fillStyle=col; x.fillRect(X,Y,W,H); };
  var GROUND=76, HIPX=22;
  var bob=p.bob||0, ba=p.ba||0;
  var sinB=Math.sin(ba), cosB=Math.cos(ba);
  var hipY=GROUND-26+bob;

  // ===== ball at feet (fixed) =====
  x.fillStyle='rgba(50,35,20,0.22)';
  x.beginPath(); x.ellipse(HIPX+2,GROUND+2,17,4,0,0,Math.PI*2); x.fill();

  // ===== WALL + PAINT STRAW (background) =====
  drawWall(px, C);
  drawPaintStreak(px, C, p.rt[0], p.rt[1], p.dip);

  // ===== 2 FEET (GROUND anchor feet, DO NOT lift) =====
  carryLeg(px, C, HIPX, hipY, GROUND, -1, -4, 0, 5, true);
  carryLeg(px, C, HIPX, hipY, GROUND,  1,  4, 0, 7, false);

  // ===== BODY leans towards the wall + shrugs =====
  var TORSO=18;
  var shoulderX=Math.round(HIPX + sinB*TORSO);
  var shoulderY=Math.round(hipY  - cosB*TORSO);
  var steps=Math.max(TORSO, Math.round(Math.hypot(shoulderX-HIPX, hipY-shoulderY)));
  for(var t=0;t<=steps;t++){
    var f=t/steps;
    var cx=Math.round(HIPX + (shoulderX-HIPX)*f);
    var cy=Math.round(hipY  + (shoulderY-hipY)*f);
    px(C.HOOD,    cx-8, cy, 18, 2);
    px(C.HOOD_LT, cx-8, cy, 4, 2);
    px(C.HOOD_SH, cx+6, cy, 4, 2);
  }
  px(C.HOOD_ACC, Math.round((HIPX+shoulderX)/2)-1, Math.round((hipY+shoulderY)/2)-3, 3, 7);
  px(C.HOOD_MID, shoulderX-4, shoulderY+3, 8, 6);

  // ===== CHIBI HEAD (looking at the wall) =====
  var HW=26, HH=24;
  var hcx=Math.round(shoulderX + sinB*12);
  var hcy=Math.round(shoulderY - cosB*12);
  var hx=hcx-HW/2, hy=hcy-HH/2;
  px(C.SKIN, hx+2, hy+4, HW-4, HH-6);
  px(C.SKIN, hx+4, hy+2, HW-8, 2);
  px(C.SKIN, hx+4, hy+HH-4, HW-8, 2);
  px(C.SKIN_SH, hx+HW-8, hy+6, 6, HH-10);
  px(C.SKIN_HI, hx+2, hy+6, 4, HH-12);
  px(C.EYE_WH, hx+16, hy+10, 4, 4);
  px(C.EYE_PU, hx+18, hy+12, 2, 2);
  px(C.HAIR,   hx+16, hy+8, 5, 2);
  px(C.HAIR,    hx+0,  hy-2, HW, 10);
  px(C.HAIR_MID,hx+2,  hy,   HW-4, 6);
  px(C.HAIR_HI, hx+6,  hy,   10, 2);
  px(C.HAIR,    hx-2,  hy+2, 4, 8);
  px(C.HAIR,    hx+HW-2, hy+2, 4, 6);
  px(C.HAIR_MID,hx+4,  hy-4, HW-10, 4);

  // ===== THE OTHER HAND hangs down naturally (behind, near the hip) =====
  drawArm(px, C.HOOD_SH, shoulderX-2, shoulderY+5, HIPX+3, hipY+10);
  px(C.SKIN, HIPX+2, hipY+9, 3, 3);

  // ===== PAINT TRAY placed on the ground (in front of feet) =====
  drawPaintTray(px, C, 44, 67);

  // ===== FRONT HAND holds ROLLER (scans wall) =====
  drawArm(px, C.HOOD_LT, shoulderX+2, shoulderY+5, p.rh[0], p.rh[1]);
  px(C.SKIN, Math.round(p.rh[0])-1, Math.round(p.rh[1])-1, 3, 3);
  drawRoller(px, C, p.rh[0],p.rh[1], p.rt[0],p.rt[1]);

  // ===== PAINT DROPS (apply last, at the point where the roller touches the wall) =====
  if(p.drip) drawPaintDrip(px, C, p.rt[0]+3, p.rt[1]+6);
}

// stucco wall bên phải (panel), vài khe ván ngang
function drawWall(px, C){
  var X0=58, X1=88, top=18, base=68;
  px(C.WALL_DK, X0, top, X1-X0, base-top);
  px(C.WALL,    X0+1, top+1, X1-X0-2, base-top-2);
  px(C.WALL_HI, X0+1, top+1, 2, base-top-2);
  for(var y=top+10; y<base; y+=12){ px(C.WALL_DK, X0+1, y, X1-X0-2, 1); }
}

// coated paint strip (vertical strip) + FRESH paint patch around roller (only if tray is not dipped)
function drawPaintStreak(px, C, tx, ty, dip){
  var X=59, w=8, y0=28, y1=58;
  px(C.PAINT_DK, X, y0, w, y1-y0);
  px(C.PAINT,    X, y0, w-2, y1-y0);
  px(C.PAINT_HI, X, y0, 2, y1-y0);
  if(!dip){ px(C.PAINT_HI, Math.round(tx)-2, Math.round(ty)-6, 5, 12); }
}

// Paint ROLLER: rolling from hand (hx,hy) to shaft + roller drum (vertical cylinder) at (tx,ty)
function drawRoller(px, C, hx, hy, tx, ty){
  hx=Math.round(hx); hy=Math.round(hy); tx=Math.round(tx); ty=Math.round(ty);
  var n=Math.max(Math.abs(tx-hx),Math.abs(ty-hy),1);
  for(var i=0;i<=n;i++){
    var ix=Math.round(hx+(tx-hx)*i/n), iy=Math.round(hy+(ty-hy)*i/n);
    px(C.HANDLE_DK, ix-1, iy-1, 3, 3);
    px(C.HANDLE,    ix-1, iy-1, 2, 2);
  }
  px(C.ROLLER_DK, tx-3, ty-6, 6, 12);    // roller drum
  px(C.ROLLER,    tx-3, ty-6, 5, 12);
  px(C.ROLLER_HI, tx-3, ty-6, 2, 12);
  px(C.PAINT,     tx+1, ty-6, 2, 12);    // Paint stuck to the edge of the wall
}

// flat paint tray placed on the ground (x,y center)
function drawPaintTray(px, C, x, y){
  x=Math.round(x); y=Math.round(y);
  px(C.TRAY_DK, x-7, y-1, 16, 5);
  px(C.TRAY,    x-7, y-1, 16, 3);
  px(C.PAINT,   x-5, y,   11, 2);        // paint in tray
  px(C.PAINT_HI,x-5, y,   5, 1);
}

// A few drops of paint fell where the roller touched the wall
function drawPaintDrip(px, C, x, y){
  x=Math.round(x); y=Math.round(y);
  px(C.PAINT,    x,   y,   2, 2);
  px(C.PAINT_DK, x,   y+3, 1, 2);
  px(C.PAINT,    x+3, y+1, 1, 1);
}

/* ====== FROG SPRITE ======
   Canvas: 18×14, green frog, jumps 2 frames
   Frame 0: sitting Frame 1: jumping (legs stretched)
*/
function bakeFrog(){
  var BDY =PAL.FROG_BODY;   // green
  var BLY =PAL.FROG_BELLY;  // pale green belly
  var DK  =PAL.FROG_DK;     // dark
  var EY  =PAL.FROG_EYE;    // yellow eyes
  var EYD =PAL.FROG_EYE_DK; // pupil
  var SHDW='rgba(50,40,20,0.20)';

  SPR['n_frog']=[];
  for(var fr=0;fr<2;fr++){
    var c=mkCanvas(18,14), x=ctxOf(c);
    // ball
    x.fillStyle=SHDW;
    x.beginPath(); x.ellipse(9,13,7,1.5,0,0,Math.PI*2); x.fill();

    if(fr===0){
      // === Frame 0: frog sitting ===
      // hind legs (folded on both sides)
      px(x,DK,  1, 8, 3,4); px(x,BDY,2, 8,3,3); px(x,BLY,2,10,2,2);
      px(x,DK, 14, 8, 3,4); px(x,BDY,14,8,3,3); px(x,BLY,14,10,2,2);
      // finger chân gấp
      px(x,DK,  1,11, 4,1); px(x,BDY,1,11,3,1);
      px(x,DK, 14,11, 4,1); px(x,BDY,14,11,3,1);
      // body chính
      px(x,DK,  2, 4,14,7);
      px(x,BDY, 3, 5,12,5); // bright belly
      px(x,BLY, 4, 6,10,4); // The belly is very bright in the middle
      // back — darker
      px(x,DK,  2, 4,14,3);
      px(x,BDY, 3, 4,12,2);
      // dorsal dot (frog texture)
      px(x,DK,  6, 4, 2,2); px(x,DK,11, 4, 2,2);
      px(x,BDY, 6, 4, 1,1); px(x,BDY,11, 4, 1,1);
      // highlight left (ánh sáng trái)
      px(x,BDY, 2, 5, 3,3);
    } else {
      // === Frame 1: frog jumping (legs stretched out) ===
      // hind legs elongated
      px(x,DK,  0, 6, 4,2); px(x,BDY,1, 6,3,2); // left foot duỗi
      px(x,DK, 14, 6, 4,2); px(x,BDY,14,6,3,2); // right foot duỗi
      // finger chân duỗi thẳng
      px(x,DK,  0, 7, 2,1); px(x,DK, 2, 7, 2,1); // finger trái
      px(x,DK, 14, 7, 2,1); px(x,DK,16, 7, 2,1); // finger phải
      // body — hơi dẹt khi nhảy
      px(x,DK,  2, 5,14,6);
      px(x,BDY, 3, 5,12,5);
      px(x,BLY, 4, 6,10,4);
      px(x,DK,  2, 5,14,2);
      px(x,BDY, 3, 5,12,1);
      // dot back
      px(x,DK,  6, 5, 2,2); px(x,DK,11, 5, 2,2);
      px(x,BDY, 6, 5, 1,1); px(x,BDY,11, 5, 1,1);
      px(x,BDY, 2, 6, 3,3);
    }

    // === Head (common for both frames) ===
    // round head
    px(x,DK,  4, 1,10,5);
    px(x,BDY, 5, 2, 8,3);
    px(x,DK,  4, 1,10,2); // dark forehead
    // Wide snout/mouth
    px(x,DK,  3, 5,12,2);
    px(x,BLY, 4, 5,10,1); // bright lips
    // Eyes floating on both sides — characteristic of frogs
    px(x,EY,  3, 0, 4,4); px(x,EYD,4,1,2,2); px(x,BLY,4,1,1,1);
    px(x,EY, 11, 0, 4,4); px(x,EYD,12,1,2,2); px(x,BLY,12,1,1,1);
    // eye outline
    px(x,DK,  3, 0, 4,1); px(x,DK, 3, 0, 1,4); px(x,DK, 6, 0, 1,4); px(x,DK, 3, 3, 4,1);
    px(x,DK, 11, 0, 4,1); px(x,DK,11, 0, 1,4); px(x,DK,14, 0, 1,4); px(x,DK,11, 3, 4,1);
    // nose 2 lỗ
    px(x,DK,  7, 4, 1,1); px(x,DK,10, 4, 1,1);
    // highlight left back
    px(x,BDY, 4, 2, 2,2);

    SPR['n_frog'].push(c);
  }
}

/* ====== BIRD SPRITES — 3 species ======
   Each species: 12×10px, 3 frames (standing/flying1/flying2)
   bird1: golden sparrow (sparrow)
   bird2: blue-white bird (wagtail)
   bird3: red bird (robin)
*/
function bakeBirds(){
  var specs=[
    { id:'bird1', B:PAL.BIRD1_BODY, W:PAL.BIRD1_WING, H:PAL.BIRD1_HEAD, BK:PAL.BIRD1_BEAK },
    { id:'bird2', B:PAL.BIRD2_BODY, W:PAL.BIRD2_WING, H:PAL.BIRD2_HEAD, BK:PAL.BIRD2_BEAK },
    { id:'bird3', B:PAL.BIRD3_BODY, W:PAL.BIRD3_WING, H:PAL.BIRD3_HEAD, BK:PAL.BIRD3_BEAK },
  ];
  var SHDW='rgba(40,30,15,0.18)';
  var EYE='#1a1208';
  var EYE_HI='#ffffff';
  var BLY='#f8f4ec'; // general pale white belly

  for(var si=0;si<specs.length;si++){
    var sp=specs[si];
    SPR[sp.id]=[];
    for(var fr=0;fr<3;fr++){
      var c=mkCanvas(14,10), x=ctxOf(c);

      if(fr===0){
        // === Frame 0: Standing ===
        // ball nhỏ
        x.fillStyle=SHDW; x.beginPath(); x.ellipse(7,9,4,1,0,0,Math.PI*2); x.fill();
        // body
        px(x,sp.B, 3,3, 8,5);
        px(x,BLY,  4,4, 5,4); // bright belly
        // rollingh (gấp)
        px(x,sp.W, 2,3,10,4);
        px(x,sp.W, 3,2, 8,2);
        // tail
        px(x,sp.W,10,5, 3,3); px(x,sp.W,9,6,2,2);
        // feet
        px(x,'#9a7850',5,7,2,2); px(x,'#9a7850',8,7,2,2);
        px(x,'#9a7850',4,8,2,1); px(x,'#9a7850',7,8,3,1); px(x,'#9a7850',9,8,2,1);
      } else if(fr===1){
        // === Frame 1: Wings open (fly up) ===
        // body
        px(x,sp.B, 4,4, 6,4);
        px(x,BLY,  5,5, 4,3);
        // rollingh trên mở rộng
        px(x,sp.W, 0,0,14,3);
        px(x,sp.W, 1,3,12,2);
        px(x,sp.W, 2,2,10,1);
        // wing edges are brighter
        px(x,BLY,  1,0, 5,1); px(x,BLY, 9,0,4,1);
        // tail
        px(x,sp.W,10,5, 3,4); px(x,sp.W,8,6,2,3);
      } else {
        // === Frame 2: Wings closed (flying down) ===
        // body
        px(x,sp.B, 3,3, 8,5);
        px(x,BLY,  4,4, 5,4);
        // rollingh chụp xuống
        px(x,sp.W, 2,5,10,3);
        px(x,sp.W, 3,4, 8,2);
        px(x,sp.W, 1,6,12,2);
        px(x,BLY,  2,5, 5,1); // highlight wing edges
        // tail
        px(x,sp.W,10,6, 3,3); px(x,sp.W,9,7,2,2);
      }

      // === Head (general) — round, pointed beak ===
      px(x,sp.H, 2,1, 6,5);  // head
      px(x,sp.H, 3,0, 4,2);  // top of head
      // unique color on the top of the head
      if(si===0){ px(x,sp.W, 3,0, 3,1); px(x,sp.W,4,1,2,1); } // Sparrow: brown top
      if(si===1){ px(x,'#b0c0d0',3,0,4,1); }                   // wagtail: gray tip
      if(si===2){ px(x,sp.H,3,0,4,2); px(x,sp.B,4,0,2,1); }   // robin: red head
      // sharp beak
      px(x,sp.BK, 0,3, 3,2);
      px(x,sp.BK, 1,2, 2,1);
      px(x,'#7a6030',0,4,2,1); // ball dưới mỏ
      // Small round eyes — very detailed
      px(x,EYE,   4,2, 2,2);
      px(x,EYE_HI,4,2, 1,1); // specular
      // unmask (if any)
      if(si===1){ px(x,sp.H,1,3,3,1); } // wagtail: white stripe
      if(si===2){ px(x,'#f0a070',2,4,3,1); } // robin: orange brisket

      SPR[sp.id].push(c);
    }
  }
}

/* ====== BUILDING SPRITES ====== */
function bakeBuildings(){
  // fence 16x16
  { const c=mkCanvas(TS,TS), x=ctxOf(c);
    px(x,PAL.WOOD,6,0,4,16); px(x,PAL.WOOD_DARK,6,0,1,16); px(x,PAL.WOOD_DARK,9,0,1,16);
    px(x,PAL.WOOD_DARK,0,3,16,2); px(x,PAL.WOOD,0,4,16,1);
    px(x,PAL.WOOD_DARK,0,9,16,2); px(x,PAL.WOOD,0,10,16,1);
    SPR['b_fence']=c; }
  // path is bakeTile 'path'
  SPR['b_path']=SPR['path']||mkCanvas(TS,TS);
  // flowerbed 16x16
  { const c=mkCanvas(TS,TS), x=ctxOf(c);
    px(x,PAL.SOIL_TILLED,1,1,14,14); px(x,PAL.WOOD_DARK,0,0,16,1); px(x,PAL.WOOD_DARK,0,0,1,16);
    px(x,PAL.WOOD_DARK,15,0,1,16); px(x,PAL.WOOD_DARK,0,15,16,1);
    px(x,PAL.FLOWER_PINK,4,4,3,3); px(x,PAL.FLOWER_WHT,9,4,3,3);
    px(x,PAL.HEART_PINK,4,9,3,3); px(x,PAL.WHEAT_GOLD,9,9,3,3);
    SPR['b_flowerbed']=c; }
  // treeb (decorative built tree) — same as baked tall tree
  { const c=mkCanvas(TS,TS*2), x=ctxOf(c);
    px(x,PAL.STUMP,6,TS+4,4,TS-4);
    px(x,PAL.TREE_DARK,3,4,10,TS); px(x,PAL.TREE,4,2,8,TS);
    px(x,PAL.CLOUD_HI,7,3,2,2);
    SPR['b_treeb']=c; }
  // cottages
  SPR['b_cottageRed']=bakeCottage(PAL.ROOF_RED,PAL.ROOF_RED_DK,PAL.ROOF_RED_HI,PAL.ROOF_RED_MID,PAL.WOOD_DARK);
  SPR['b_cottageTeal']=bakeCottage(PAL.ROOF_TEAL,PAL.ROOF_TEALDK,PAL.ROOF_TEAL_HI,PAL.ROOF_TEAL_SH,PAL.TREE_DARK);
  // silo — 3D imitation ROUND HEAD (horizontal gradient) + metal rim + 2-rib cone
  { const W=2*TS, H=3*TS, c=mkCanvas(W,H), x=ctxOf(c);
    var bx0=2, bw=W-4;
    // Horizontal gradient: left light → right edge dark (cylindrical)
    px(x,PAL.SILO_DK,  bx0,TS,bw,H-TS);
    px(x,PAL.SILO_GREY,bx0,TS,bw-2,H-TS);
    px(x,PAL.ROCK_LT,  bx0,TS,4,H-TS);          // left light strip
    px(x,PAL.ROCK_HI,  bx0+1,TS,2,H-TS);        // brightest veins
    px(x,PAL.SILO_DK,  bx0+bw-3,TS,3,H-TS);     // right edge dark (hidden)
    // Horizontal metal rim (each ~7px) — top highlight + bottom shadow
    for(var ry=TS+4; ry<H-2; ry+=7){ px(x,PAL.ROCK_HI,bx0,ry,bw,1); px(x,PAL.ROCK_SH,bx0,ry+1,bw,1); }
    // border
    px(x,PAL.OUTLINE,bx0,TS,bw,1); px(x,PAL.OUTLINE,bx0,H-1,bw,1);
    px(x,PAL.OUTLINE,bx0,TS,1,H-TS); px(x,PAL.OUTLINE,W-3,TS,1,H-TS);
    // small intake port
    px(x,PAL.ROCK_SH,W/2-3,H-12,6,7); px(x,PAL.ROCK_DK,W/2-2,H-11,4,5);
    // Roof cone: left flank light / right flank dark + roof
    x.fillStyle=PAL.ROOF_RED; x.beginPath(); x.moveTo(W/2,0); x.lineTo(0,TS); x.lineTo(W,TS); x.closePath(); x.fill();
    x.fillStyle=PAL.ROOF_RED_DK; x.beginPath(); x.moveTo(W/2,0); x.lineTo(W,TS); x.lineTo(W/2,TS); x.closePath(); x.fill();
    px(x,PAL.ROOF_RED_HI,W/2-1,1,1,TS-1);       // bright roof
    px(x,PAL.OUTLINE,0,TS-1,W,1);               // hat fringe
    SPR['b_silo']=c; }
  // barn
  bakeBarn();
  // windmill
  bakeWindmillBody();
  bakeWindmillBlade();
  // icons for builds
  for(const id in BUILDS){
    if(SPR['ic_'+id]) continue; // already baked
    const fp=BUILDS[id].fp;
    const W=Math.min(fp[0],2)*TS, H=Math.min(fp[1],2)*TS;
    const c=mkCanvas(W,H), x=ctxOf(c);
    const src=SPR['b_'+id];
    if(src) x.drawImage(src,0,0,src.width,src.height,0,0,W,H);
    SPR['ic_'+id]=c;
  }
}

function bakeCottage(roof, roofDk, roofHi, roofMid, chimney){
  const W=4*TS, H=3*TS, c=mkCanvas(W,H), x=ctxOf(c);
  // ====== WALL — 3D pseudo box: bright left, dark right, foot pond & under roof ======
  px(x,PAL.CREAM_WALL,0,TS,W,H-TS);
  px(x,PAL.CREAM_HI, 0,TS+2,2,H-TS-4);       // The LEFT edge catches the light
  px(x,PAL.CREAM_HI, 0,TS+2,1,H-TS-4);
  px(x,PAL.CREAM_MID,W-3,TS,1,H-TS);         // gradually darkens to the right
  px(x,PAL.CREAM_DK, W-2,TS,2,H-TS);         // hidden side (dark)
  px(x,PAL.CREAM_DK, 0,H-3,W,3);             // Wall pond
  px(x,PAL.CREAM_MID,0,H-4,W,1);
  px(x,PAL.CREAM_DK, 0,TS,W,1);              // Pond right under the roof (shading the frill)
  px(x,PAL.CREAM_MID,0,TS+1,W,1);

  // ---- left window — FRAME + CONCRETE GLASS (dark top-left, light bottom-right) ----
  function window3D(wx){
    px(x,PAL.WOOD_DARK,wx,TS+5,10,9);          // outer frame
    px(x,'#9fb8b0',wx+1,TS+6,8,7);             // dark background glass (concave)
    px(x,PAL.GLASS,  wx+2,TS+7,6,5);           // middle light glass
    px(x,PAL.WATER_HI,wx+1,TS+6,3,2);          // top-left reflection
    px(x,PAL.GLASS_HI,wx+1,TS+6,2,1);
    px(x,PAL.WOOD_DARK,wx+1,TS+6,8,1);         // border trên (lõm)
    px(x,PAL.WOOD_DARK,wx+1,TS+12,8,1);        // border dưới
    px(x,PAL.WOOD_DARK,wx+1,TS+6,1,7);
    px(x,PAL.WOOD_DARK,wx+8,TS+6,1,7);
    px(x,PAL.WOOD_DARK,wx+4,TS+6,1,7);         // thanh chia
    px(x,PAL.WOOD,    wx,TS+14,10,2);          // door sill
    px(x,PAL.WOOD_HI, wx,TS+14,10,1);          // light pedestal
  }
  window3D(3); window3D(W-13);

  // ---- entrance door — recessed frame, light/dark wings, lintel + steps ----
  px(x,PAL.WOOD_DARK,W/2-5,TS+4,10,H-TS-4);    // door frame
  px(x,PAL.WOOD,     W/2-4,TS+5,8,H-TS-5);     // rollingh cửa
  px(x,PAL.WOOD_HI,  W/2-4,TS+5,2,H-TS-5);     // wing edge catching light (left)
  px(x,PAL.WOOD_DARK,W/2+2,TS+5,2,H-TS-5);     // right edge dark
  px(x,PAL.WOOD_DARK,W/2-1,TS+5,1,H-TS-5);     // middle slot
  px(x,'#2a2018',    W/2-5,TS+4,10,1);         // lintel (shadow on the door)
  px(x,PAL.COIN_GOLD,W/2+2,TS+11,2,3);         // handle
  px(x,PAL.SAND_DK,  W/2-6,H-2,12,2);          // steps (shadow)
  px(x,PAL.SAND,     W/2-6,H-2,12,1);

  // ====== ROOF — 2 RIBS (left light / right dark) + light roof + fringe ======
  x.fillStyle=roof;
  x.beginPath(); x.moveTo(-2,TS+2); x.lineTo(W/2,0); x.lineTo(W+2,TS+2); x.closePath(); x.fill();
  // RIGHT side is darker (shadow side)
  x.fillStyle=roofMid;
  x.beginPath(); x.moveTo(W/2,0); x.lineTo(W+2,TS+2); x.lineTo(W/2,TS+2); x.closePath(); x.fill();
  // row of tiles (alternating dark/light for depth)
  for(let r=4;r<TS;r+=5){ px(x,roofDk,0,r,W,1); px(x,roofHi,0,r+1,W,1); }
  // The right side is redrawn with dark tiles to keep the contrast between the two sides
  x.save(); x.beginPath(); x.moveTo(W/2,0); x.lineTo(W+2,TS+2); x.lineTo(W/2,TS+2); x.closePath(); x.clip();
  for(let r=4;r<TS;r+=5) px(x,roofDk,0,r,W,1);
  x.restore();
  // NOSE: left edge highlight + right edge shadow
  px(x,roofHi,W/2-2,1,1,TS);
  px(x,roofDk,W/2,0,2,TS+2);
  // Fringe: thick shadow + thin light edge on top
  px(x,roofDk,0,TS,W,3); px(x,roofHi,2,TS+1,W-4,1); px(x,'#2a2018',0,TS+3,W,1);

  // ====== Chimney — block bricks (light left, dark right, cap) ======
  px(x,chimney,W-14,1,6,TS);
  px(x,PAL.ROCK_HI,W-14,1,2,TS);              // bright reverse side
  px(x,PAL.ROCK_DK,W-10,1,2,TS);              // right side dark
  px(x,PAL.ROCK,W-15,0,8,5);                  // tube cap
  px(x,PAL.ROCK_HI,W-15,0,8,1);
  px(x,PAL.ROCK_DK,W-15,4,8,1);
  px(x,PAL.ROCK_HI,W-13,2,2,2); px(x,PAL.ROCK_DK,W-10,2,1,3);  // brick circuit
  return c;
}

function bakeBarn(){
  const W=5*TS, H=4*TS, c=mkCanvas(W,H), x=ctxOf(c);
  // body barn — ván gỗ ngang, khối hộp sáng trái/tối phải
  px(x,PAL.BARN_RED,0,TS,W,H-TS);
  px(x,PAL.BARN_RED_HI,0,TS+2,3,H-TS-4);                  // The left side is exposed to light
  px(x,PAL.BARN_RED_DK,W-3,TS,3,H-TS);                    // right side hidden (dark)
  for(let r=TS+4;r<H;r+=6){ px(x,PAL.ROOF_RED_DK,0,r,W,1); px(x,PAL.BARN_RED_HI,0,r+1,W,1); } // board + bright edge
  px(x,PAL.ROOF_RED_DK,0,TS,W,1);                         // Pond under the roof
  // border cột gỗ
  px(x,PAL.WOOD_DARK,0,TS,2,H-TS); px(x,PAL.WOOD_DARK,W-2,TS,2,H-TS);
  px(x,PAL.WOOD_DARK,W/2-1,TS,2,H-TS); // middle column
  px(x,PAL.WOOD_DARK,0,TS,W,2); px(x,PAL.WOOD_DARK,0,H-2,W,2);
  px(x,'#2a1a14',0,H-3,W,1);                              // Wall pond

  // warehouse window — straw yellow light
  px(x,PAL.WOOD_DARK,W/2-6,TS+3,12,10);
  px(x,PAL.WHEAT_GOLD,W/2-5,TS+4,10,8);
  px(x,PAL.COIN_GOLD,W/2-3,TS+5,4,4); // clear light
  px(x,PAL.WOOD_DARK,W/2-5,TS+4,10,1);
  px(x,PAL.WOOD_DARK,W/2-5,TS+11,10,1);
  px(x,PAL.WOOD_DARK,W/2-5,TS+4,1,8);
  px(x,PAL.WOOD_DARK,W/2+4,TS+4,1,8);
  px(x,PAL.WOOD_DARK,W/2-1,TS+4,2,8); // X cross bar
  px(x,PAL.WOOD_DARK,W/2-5,TS+7,10,1);

  // Large double sliding door — recessed frame + 2 light/dark panels
  px(x,PAL.WOOD_DARK,W/2-7,2*TS+2,14,H-2*TS-2);
  px(x,PAL.WOOD,W/2-6,2*TS+3,6,H-2*TS-3);
  px(x,PAL.WOOD,W/2,2*TS+3,6,H-2*TS-3);
  px(x,PAL.WOOD_HI,W/2-6,2*TS+3,1,H-2*TS-3);   // The left edge of the wing is bright
  px(x,PAL.WOOD_DARK,W/2-1,2*TS+3,1,H-2*TS-3); // middle slot lõm
  px(x,PAL.WOOD_DARK,W/2+5,2*TS+3,1,H-2*TS-3); // right edge dark
  // sliding door rails
  px(x,PAL.WOOD_DARK,W/2-7,2*TS+2,14,2); px(x,PAL.SILO_GREY,W/2-7,2*TS+2,14,1);
  // door crossbar
  for(let r=2*TS+6;r<H-2;r+=7) px(x,PAL.WOOD_DARK,W/2-6,r,12,1);
  // handle
  px(x,PAL.SILO_GREY,W/2-3,H-10,2,4); px(x,PAL.SILO_GREY,W/2+1,H-10,2,4);

  // ====== ROOF — 2 RIBS (left light / right dark) + roof + fringe ======
  x.fillStyle=PAL.ROOF_RED;
  x.beginPath(); x.moveTo(-2,TS+2); x.lineTo(W/2,0); x.lineTo(W+2,TS+2); x.closePath(); x.fill();
  x.fillStyle=PAL.ROOF_RED_MID;
  x.beginPath(); x.moveTo(W/2,0); x.lineTo(W+2,TS+2); x.lineTo(W/2,TS+2); x.closePath(); x.fill();
  for(let r=3;r<TS;r+=5){ px(x,PAL.ROOF_RED_DK,0,r,W,1); px(x,PAL.ROOF_RED_HI,0,r+1,W,1); }
  x.save(); x.beginPath(); x.moveTo(W/2,0); x.lineTo(W+2,TS+2); x.lineTo(W/2,TS+2); x.closePath(); x.clip();
  for(let r=3;r<TS;r+=5) px(x,PAL.ROOF_RED_DK,0,r,W,1);
  x.restore();
  px(x,PAL.ROOF_RED_HI,W/2-2,1,1,TS);          // bright roof
  px(x,PAL.ROOF_RED_DK,W/2,0,2,TS+2);
  px(x,PAL.ROOF_RED_DK,0,TS,W,3); px(x,PAL.ROOF_RED_HI,2,TS+1,W-4,1); px(x,'#2a1a14',0,TS+3,W,1);

  SPR['b_barn']=c;
}

function bakeWindmillBody(){
  const W=3*TS, H=4*TS, c=mkCanvas(W,H), x=ctxOf(c);
  var bx0=4, bw=W-8;
  // ROUND BODY: horizontal gradient (light left → dark right)
  px(x,PAL.WINDMILL_DK,bx0,TS,bw,H-TS);
  px(x,PAL.WINDMILL,   bx0,TS,bw-2,H-TS);
  px(x,PAL.CREAM_HI,   bx0,TS,3,H-TS);          // left light strip
  px(x,'#ffffff',      bx0+1,TS,1,H-TS);        // brightest veins
  px(x,PAL.WINDMILL_DK,bx0+bw-2,TS,2,H-TS);     // right edge dark
  // Horizontal rock veins (several lines) — bright + shiny edges
  for(var ry=TS+6; ry<H-4; ry+=9){ px(x,PAL.CLOUD_SHDW,bx0,ry+1,bw,1); px(x,PAL.CREAM_HI,bx0,ry,bw,1); }
  px(x,PAL.OUTLINE,bx0,TS,bw,1); px(x,PAL.OUTLINE,bx0,H-1,bw,1);
  px(x,PAL.OUTLINE,bx0,TS,1,H-TS); px(x,PAL.OUTLINE,W-5,TS,1,H-TS);
  // door — recessed frame + light/dark wing
  px(x,PAL.WOOD_DARK,W/2-3,H-12,6,12); px(x,PAL.WOOD,W/2-2,H-11,4,11);
  px(x,PAL.WOOD_HI,W/2-2,H-11,1,11); px(x,'#2a2018',W/2-3,H-12,6,1);
  // window — concave glass
  px(x,PAL.WOOD_DARK,W/2-4,TS+5,8,7); px(x,'#9fb8b0',W/2-3,TS+6,6,5);
  px(x,PAL.GLASS,W/2-2,TS+7,4,3); px(x,PAL.GLASS_HI,W/2-3,TS+6,2,1);
  px(x,PAL.WOOD_DARK,W/2-3,TS+6,6,1); px(x,PAL.WOOD_DARK,W/2-3,TS+10,6,1); px(x,PAL.WOOD_DARK,W/2-1,TS+6,1,5);
  // teal roof hat — 2 ribs (left light / right dark) + roof
  x.fillStyle=PAL.ROOF_TEAL;
  x.beginPath(); x.moveTo(W/2,-2); x.lineTo(1,TS+2); x.lineTo(W-1,TS+2); x.closePath(); x.fill();
  x.fillStyle=PAL.ROOF_TEAL_SH;
  x.beginPath(); x.moveTo(W/2,-2); x.lineTo(W-1,TS+2); x.lineTo(W/2,TS+2); x.closePath(); x.fill();
  px(x,PAL.ROOF_TEAL_HI,W/2-1,-1,1,TS+2);        // bright roof
  px(x,PAL.ROOF_TEALDK,W/2,-2,2,TS+4);
  px(x,PAL.OUTLINE,1,TS+1,W-2,1);                // hat fringe
  // wing shaft hub
  px(x,PAL.WOOD_DARK,W/2-2,12,4,4); px(x,PAL.WOOD,W/2-2,12,2,2);
  SPR['b_windmill']=c;
}

function bakeWindmillBlade(){
  const S=40, c=mkCanvas(S,S), x=ctxOf(c);
  const cx=S/2, cy=S/2;
  x.fillStyle=PAL.WINDMILL;
  for(let i=0;i<4;i++){
    x.save(); x.translate(cx,cy); x.rotate(i*Math.PI/2);
    x.fillRect(-2,-18,4,16); x.fillRect(-5,-18,10,6); x.restore();
  }
  x.fillStyle=PAL.WOOD_DARK; x.beginPath(); x.arc(cx,cy,3,0,Math.PI*2); x.fill();
  SPR['windmill_blade']=c;
}

/* ====== PET SPRITES ====== */
function bakePets(){
  bakePet('chicken', x=>{
    px(x,PAL.FLOWER_WHT,4,4,8,8); px(x,PAL.WHEAT_GOLD,4,4,2,2); px(x,PAL.ROOF_RED,4,2,3,3);
    px(x,PAL.WHEAT_GOLD,2,10,4,4); px(x,PAL.WHEAT_GOLD,10,10,4,4);
    px(x,PAL.WHEAT_GOLD,6,12,4,2); px(x,PAL.OUTLINE,7,5,1,1);
  });
  bakePet('bunny', x=>{
    px(x,PAL.FLOWER_WHT,4,6,8,7); px(x,PAL.HEART_PINK,5,3,2,4); px(x,PAL.HEART_PINK,9,3,2,4);
    px(x,PAL.FLOWER_WHT,5,4,1,3); px(x,PAL.FLOWER_WHT,9,4,1,3);
    px(x,PAL.HEART_PINK,6,10,1,2); px(x,PAL.OUTLINE,5,7,2,1); px(x,PAL.OUTLINE,9,7,2,1);
    px(x,PAL.HEART_PINK,3,12,3,2); px(x,PAL.HEART_PINK,10,12,3,2);
  });
  bakePet('cat', x=>{
    px(x,PAL.WOOD,3,5,10,8); px(x,PAL.WOOD_DARK,2,3,2,3); px(x,PAL.WOOD_DARK,12,3,2,3);
    px(x,PAL.LEAF,5,6,2,2); px(x,PAL.LEAF,9,6,2,2);
    px(x,PAL.HEART_PINK,7,8,2,1);
    px(x,PAL.WOOD,2,11,5,3); px(x,PAL.WOOD,9,11,5,3); px(x,PAL.WOOD_DARK,13,7,3,6);
  });
  bakePet('dog', x=>{
    px(x,PAL.CARROT_ORG,3,5,10,8); px(x,PAL.WOOD_DARK,3,5,10,2);
    px(x,PAL.CARROT_ORG,2,7,2,4); px(x,PAL.CARROT_ORG,12,7,2,4);
    px(x,PAL.OUTLINE,5,6,2,2); px(x,PAL.OUTLINE,9,6,2,2);
    px(x,PAL.HEART_PINK,7,8,2,1);
    px(x,PAL.CARROT_ORG,3,12,4,3); px(x,PAL.CARROT_ORG,9,12,4,3);
    px(x,PAL.CARROT_ORG,1,9,3,5);
  });
  // sleep variants (eyes closed)
  for(const sp of ['chicken','bunny','cat','dog']){
    const base=SPR['pet_'+sp][0];
    const c=mkCanvas(TS,TS), x=ctxOf(c);
    x.drawImage(base,0,0);
    px(x,PAL.CREAM_WALL,5,6,6,1); // eyes closed line
    SPR['pet_'+sp+'_sleep']=c;
  }
  // pet icons for shop/menu
  for(const sp of ['chicken','bunny','cat','dog']){
    SPR['ic_pet_'+sp]=SPR['pet_'+sp][0];
  }
}

function bakePet(id, drawFn){
  SPR['pet_'+id]=[];
  for(let fr=0;fr<2;fr++){
    const c=mkCanvas(TS,TS), x=ctxOf(c);
    drawFn(x);
    if(fr===1){ px(x,PAL.GRASS_BASE,4,13,4,2); px(x,PAL.GRASS_BASE,8,13,4,2); }
    SPR['pet_'+id].push(c);
  }
}

/* ====== ICONS (hotbar / shop) ====== */
function bakeIcons(){
  // hoe
  { const c=mkCanvas(TS,TS), x=ctxOf(c);
    px(x,PAL.WOOD,7,3,2,12); px(x,PAL.WOOD_DARK,7,3,1,12);
    px(x,PAL.SILO_GREY,3,1,10,4); px(x,PAL.ROCK_HI,4,2,5,2);
    SPR['ic_hoe']=c; }
  // watering can
  { const c=mkCanvas(TS,TS), x=ctxOf(c);
    px(x,PAL.WATER_PALE,2,4,10,8); px(x,PAL.WATER_DEEP,2,4,1,8); px(x,PAL.WATER_DEEP,2,4,10,1);
    px(x,PAL.WATER_DEEP,2,11,10,1); px(x,PAL.WATER_DEEP,11,4,1,8);
    px(x,PAL.WATER_PALE,12,6,3,2); px(x,PAL.WATER_HI,3,5,4,2);
    SPR['ic_can']=c; }
  // wood
  { const c=mkCanvas(TS,TS), x=ctxOf(c);
    px(x,PAL.WOOD,2,5,13,6); px(x,PAL.WOOD_DARK,2,5,13,2);
    px(x,PAL.STUMP,2,5,1,6); px(x,PAL.STUMP_DK,2,10,13,1);
    SPR['ic_wood']=c; }
  // fishing rod
  { const c=mkCanvas(TS,TS), x=ctxOf(c);
    for(let i=0;i<12;i++) px(x,PAL.WOOD,4+i,16-i,2,1);   // need cross
    px(x,PAL.WOOD_DARK,4,16,2,1); px(x,PAL.STUMP_HI,14,5,2,1);
    px(x,PAL.SILO_GREY,16,6,1,9);                          // wire
    px(x,PAL.ROOF_RED,15,14,3,3); px(x,PAL.FLOWER_WHT,15,14,2,1); // phao
    SPR['ic_rod']=c; }
  // fish
  { const c=mkCanvas(TS,TS), x=ctxOf(c);
    px(x,'#8fb8c8',4,8,11,6); px(x,'#c4e0ec',5,9,8,3); px(x,'#6a98aa',4,8,11,1);
    px(x,'#6a98aa',14,6,4,3); px(x,'#6a98aa',14,13,4,3); px(x,'#8fb8c8',15,10,2,3);
    px(x,PAL.OUTLINE,6,9,1,1); px(x,'#6a98aa',9,7,3,1);
    SPR['ic_fish']=c; }
  // coin
  { const c=mkCanvas(TS,TS), x=ctxOf(c);
    px(x,PAL.COIN_GOLD,5,3,6,10); px(x,PAL.WHEAT_GOLD,6,4,4,8);
    px(x,PAL.CLOUD_HI,7,5,2,2);
    SPR['ic_coin']=c; }
  // egg
  { const c=mkCanvas(TS,TS), x=ctxOf(c);
    px(x,PAL.FLOWER_WHT,5,3,6,10); px(x,PAL.CLOUD_HI,6,4,3,4);
    SPR['ic_egg']=c; }
  // found flower
  { const c=mkCanvas(TS,TS), x=ctxOf(c);
    px(x,PAL.LEAF,7,6,2,8); px(x,PAL.FLOWER_PINK,5,3,6,5);
    px(x,PAL.FLOWER_WHT,7,4,2,2); px(x,PAL.WHEAT_GOLD,7,5,2,1);
    SPR['ic_foundflower']=c; }
  // petfood
  { const c=mkCanvas(TS,TS), x=ctxOf(c);
    px(x,PAL.BARN_RED,2,6,12,8); px(x,PAL.ROOF_RED,2,6,12,3); px(x,PAL.ROOF_RED_DK,3,9,10,1);
    px(x,PAL.WOOD_DARK,5,7,2,2); px(x,PAL.WOOD,8,6,2,2); px(x,PAL.WOOD_DARK,10,7,2,2);
    SPR['ic_petfood']=c; }
  // seed icons per crop
  for(const id in CROPS){
    const cr=CROPS[id]; const c=mkCanvas(TS,TS), x=ctxOf(c);
    px(x,PAL.WOOD,4,6,8,8); px(x,PAL.WOOD_DARK,4,12,8,2);
    px(x,PAL.CREAM_WALL,5,4,6,3);
    px(x,cr.color,6,8,2,2); px(x,cr.accent,9,9,2,2); px(x,cr.color,7,11,2,2);
    SPR['ic_seed_'+id]=c;
  }
  // harvested crop icons
  for(const id in CROPS){ SPR['ic_crop_'+id]=SPR['crop_'+id][3]; }
  // treeseed icons
  const TREE_COLORS={tree:PAL.TREE,pine:PAL.PINE,fruit:PAL.BLOSSOM,willow:PAL.FERN,bush:PAL.BUSH};
  const TREE_DK={tree:PAL.TREE_DARK,pine:PAL.PINE_DK,fruit:PAL.FLOWER_PINK,willow:PAL.FERN_DK,bush:PAL.BUSH_DK};
  for(const id of ['tree','pine','fruit','willow','bush']){
    const col=TREE_COLORS[id], dk=TREE_DK[id];
    const c=mkCanvas(TS,TS), x=ctxOf(c);
    px(x,PAL.STUMP,7,8,2,4);
    px(x,col,5,4,7,5); px(x,dk,6,5,5,3);
    px(x,PAL.CLOUD_HI,7,5,1,1);
    SPR['ic_treeseed_'+id]=c;
  }
  // bag icon
  { const c=mkCanvas(TS,TS), x=ctxOf(c);
    px(x,PAL.WOOD,3,4,10,11); px(x,PAL.WOOD_DARK,3,4,10,2); px(x,PAL.WOOD_DARK,3,4,1,11); px(x,PAL.WOOD_DARK,12,4,1,11); px(x,PAL.WOOD_DARK,3,14,10,1);
    px(x,PAL.WOOD_DARK,6,4,1,4); px(x,PAL.WOOD_DARK,9,4,1,4);
    px(x,PAL.COIN_GOLD,7,9,2,2);
    SPR['ic_bag']=c; }
  // axe
  { const c=mkCanvas(TS,TS), x=ctxOf(c);
    px(x,PAL.WOOD,8,5,2,10); px(x,PAL.WOOD_DARK,8,5,1,10);
    px(x,PAL.SILO_GREY,4,3,7,6); px(x,PAL.ROCK_HI,5,4,4,3);
    px(x,PAL.ROCK_DK,4,7,7,2);
    SPR['ic_axe']=c; }
  // ⏳ time crystal — luminous hourglass in turquoise tones
  { const c=mkCanvas(TS,TS), x=ctxOf(c);
    // wooden frame top/bottom
    px(x,PAL.WOOD_DARK,4,2,9,1); px(x,PAL.WOOD_DARK,4,15,9,1);
    px(x,PAL.WOOD,4,3,9,1);      px(x,PAL.WOOD,4,14,9,1);
    // border thuỷ tinh hai bầu (hình đồng hồ cát)
    px(x,PAL.WATER_DEEP,5,3,1,3); px(x,PAL.WATER_DEEP,11,3,1,3);
    px(x,PAL.WATER_DEEP,5,12,1,3); px(x,PAL.WATER_DEEP,11,12,1,3);
    px(x,PAL.WATER_DEEP,7,7,1,2); px(x,PAL.WATER_DEEP,9,7,1,2);
    // Glowing sand/water in the upper (full) and lower (empty) bulbs
    px(x,PAL.WATER_MID,6,4,5,2); px(x,PAL.WATER_PALE,6,6,5,1); px(x,PAL.WATER_SURF,7,5,3,1);
    px(x,PAL.WATER_MID,7,12,3,2); px(x,PAL.WATER_PALE,6,13,5,1);
    // Mid-waist flow + sparkling highlight
    px(x,PAL.WATER_HI,8,8,1,3);
    px(x,PAL.WATER_GLINT,7,4,1,1); px(x,PAL.WATER_GLINT,10,13,1,1);
    SPR['ic_crystal']=c; }
}

/* ====== NATURE PROP SPRITES ====== */
// Helper: randomly spread leaf pixels on the canopy (seed from position, unchanged each frame)
function leafNoise(ctx2, seed, x0, y0, w, h, colDark, colHi, count){
  for(var i=0;i<count;i++){
    var rx=((Math.sin(seed*127.1+i*311.7)*43758.5453)%1+1)%1;
    var ry=((Math.sin(seed*93.7+i*217.3)*29847.2831)%1+1)%1;
    var lx=(x0+rx*w)|0, ly=(y0+ry*h)|0;
    var which=((Math.sin(seed*41.3+i*73.1)*8347.11)%1+1)%1;
    if(which<0.5) px(ctx2,colDark,lx,ly,1,1);
    else px(ctx2,colHi,lx,ly,1,1);
  }
}

function bakeNature(){

  // ==============================================================
  // FLAT PROPS — all ×1.3 compared to previous version
  // ==============================================================

  // Large stone — 28×21 (22×16×1.3)
  { var rc=mkCanvas(28,21), rx=ctxOf(rc);
    rx.fillStyle='rgba(50,38,25,0.20)';
    rx.beginPath(); rx.ellipse(17,20,11,2.5,0,0,Math.PI*2); rx.fill();
    // main stone block — wider oval (×1.3)
    px(rx,PAL.ROCK,     3, 9,22, 9);
    px(rx,PAL.ROCK,     5, 5,18, 5);
    px(rx,PAL.ROCK,     8, 3,12, 3);
    px(rx,PAL.ROCK,    10, 1, 8, 3);
    // highlight left
    px(rx,PAL.ROCK_LT,  3, 7,15, 8);
    px(rx,PAL.ROCK_LT,  5, 4,12, 5);
    px(rx,PAL.ROCK_LT,  6, 2, 8, 4);
    px(rx,PAL.ROCK_HI,  4, 5, 9, 5);
    px(rx,PAL.ROCK_HI,  5, 3, 6, 4);
    px(rx,PAL.ROCK_HI,  6, 2, 5, 2);
    px(rx,PAL.CLOUD_HI, 6, 3, 3, 1);
    px(rx,PAL.CLOUD_HI, 5, 4, 2, 1);
    // shadow right-dưới
    px(rx,PAL.ROCK_DK, 20, 6, 6,11);
    px(rx,PAL.ROCK_DK, 18, 4, 6, 5);
    px(rx,PAL.ROCK_DK,  3,14,22, 5);
    px(rx,PAL.ROCK_SH,  3,16,22, 3);
    // soft outline
    px(rx,PAL.ROCK_SH,  3, 9, 1, 6);
    px(rx,PAL.ROCK_SH, 24, 9, 1, 5);
    // cracked pattern
    px(rx,PAL.ROCK_DK, 10, 6, 1, 4);
    px(rx,PAL.ROCK_DK, 17, 5, 1, 3);
    px(rx,PAL.ROCK_DK,  7,11, 2, 2);
    SPR['n_rock']=rc; }

  // Pebble — 26×16 (×1.3)
  { var pbc=mkCanvas(26,16), pbx=ctxOf(pbc);
    pbx.fillStyle='rgba(50,38,25,0.18)';
    pbx.beginPath(); pbx.ellipse(13,15,12,2,0,0,Math.PI*2); pbx.fill();
    // large left pill
    px(pbx,PAL.ROCK,     1, 5,10, 8);
    px(pbx,PAL.ROCK_LT,  1, 4, 8, 5);
    px(pbx,PAL.ROCK_HI,  2, 4, 5, 3);
    px(pbx,PAL.CLOUD_HI, 2, 4, 3, 1);
    px(pbx,PAL.ROCK_DK,  9, 7, 3, 5);
    px(pbx,PAL.ROCK_SH,  1,11, 9, 3);
    // middle member
    px(pbx,PAL.ROCK,    10, 6, 8, 7);
    px(pbx,PAL.ROCK_LT, 10, 5, 5, 4);
    px(pbx,PAL.ROCK_HI, 11, 5, 3, 3);
    px(pbx,PAL.ROCK_DK, 16, 8, 3, 4);
    px(pbx,PAL.ROCK_SH, 10,11, 7, 3);
    // small pellet right
    px(pbx,PAL.ROCK,    18, 8, 7, 6);
    px(pbx,PAL.ROCK_LT, 18, 7, 4, 3);
    px(pbx,PAL.ROCK_HI, 18, 7, 2, 2);
    px(pbx,PAL.ROCK_DK, 23, 9, 3, 4);
    SPR['n_pebble']=pbc; }

  // Stump — 28×21 (×1.3)
  { var stc=mkCanvas(28,21), stx=ctxOf(stc);
    stx.fillStyle='rgba(50,38,25,0.20)';
    stx.beginPath(); stx.ellipse(15,20,12,2.5,0,0,Math.PI*2); stx.fill();
    // body trụ
    px(stx,PAL.STUMP,     4,12,20, 8);
    px(stx,PAL.STUMP_HI,  4,12, 4, 7);
    px(stx,PAL.STUMP_MID, 8,12,10, 8);
    px(stx,PAL.STUMP_DK, 21,12, 3, 8);
    px(stx,PAL.WOOD_DARK,23,13, 2, 7);
    // exposed roots
    px(stx,PAL.STUMP_DK,  1,17, 4, 3); px(stx,PAL.STUMP_MID,2,16,3,2);
    px(stx,PAL.STUMP_DK, 23,17, 4, 3); px(stx,PAL.STUMP_MID,23,16,3,2);
    // top side
    px(stx,PAL.WOOD,      5, 6,18, 7);
    px(stx,PAL.WOOD_HI,   5, 6,12, 3);
    px(stx,PAL.WOOD_MID, 19, 6, 4, 7);
    px(stx,PAL.WOOD_DARK, 4, 6, 1, 7);
    // Concentric wood grain
    px(stx,PAL.STUMP_MID,10, 6, 9, 1);
    px(stx,PAL.STUMP_MID, 9, 7,10, 1);
    px(stx,PAL.STUMP_MID, 9, 8,10, 1);
    px(stx,PAL.STUMP_MID, 9, 9, 9, 1);
    px(stx,PAL.STUMP_MID,10,10, 7, 1);
    px(stx,PAL.STUMP_HI, 12, 7, 5, 1);
    px(stx,PAL.STUMP_HI, 11, 8, 5, 1);
    px(stx,PAL.WOOD_HI,  13, 7, 3, 3);
    px(stx,PAL.CLOUD_HI, 13, 7, 1, 1);
    SPR['n_stump']=stc; }

  // Bush — 28×21 (×1.3)
  { var bsc=mkCanvas(28,21), bsx=ctxOf(bsc);
    bsx.fillStyle='rgba(50,38,25,0.18)';
    bsx.beginPath(); bsx.ellipse(14,20,13,2.5,0,0,Math.PI*2); bsx.fill();
    px(bsx,PAL.BUSH_DK,  1,14,26, 6);
    px(bsx,PAL.BUSH_DK,  4,10,20, 5);
    px(bsx,PAL.BUSH_MID, 1,12,26, 5);
    px(bsx,PAL.BUSH_MID, 4, 8,20, 5);
    px(bsx,PAL.BUSH_MID, 6, 5,16, 4);
    // left cluster
    px(bsx,PAL.BUSH,     1, 9,13, 7);
    px(bsx,PAL.BUSH,     2, 6,10, 4);
    px(bsx,PAL.BUSH,     4, 4, 8, 4);
    px(bsx,PAL.BUSH_HI,  2, 6, 7, 4);
    px(bsx,PAL.BUSH_HI,  4, 4, 5, 3);
    px(bsx,PAL.CLOUD_HI, 4, 4, 3, 1);
    // right cluster
    px(bsx,PAL.BUSH,    13, 9,14, 7);
    px(bsx,PAL.BUSH,    14, 6,12, 4);
    px(bsx,PAL.BUSH,    16, 4, 9, 4);
    px(bsx,PAL.BUSH_DK, 21, 7, 6, 7);
    px(bsx,PAL.BUSH_HI, 14, 6, 5, 3);
    // cluster in the middle of the top
    px(bsx,PAL.BUSH,     9, 3,10, 6);
    px(bsx,PAL.BUSH_HI,  9, 3, 6, 4);
    px(bsx,PAL.CLOUD_HI,10, 3, 4, 1);
    // dividers
    px(bsx,PAL.BUSH_DK, 12, 9, 3, 4);
    px(bsx,PAL.BUSH_DK,  7, 6, 3, 3);
    px(bsx,PAL.BUSH_DK, 18, 6, 3, 3);
    // leaf noise
    leafNoise(bsx,71, 2, 4,24,14,PAL.BUSH_DK,PAL.BUSH_HI,28);
    SPR['n_bush']=bsc; }

  // Reed / cattail — 26×29 (×1.3)
  { var ctc=mkCanvas(26,29), ctx2=ctxOf(ctc);
    // body trái
    px(ctx2,PAL.LEAF_HI,  4, 7, 3,22); px(ctx2,PAL.LEAF,     5, 6, 2,23);
    px(ctx2,PAL.LEAF_MID, 7, 8, 1,20); px(ctx2,PAL.LEAF_DK,  8, 9, 1,18);
    // body giữa
    px(ctx2,PAL.LEAF_HI, 11, 5, 3,24); px(ctx2,PAL.LEAF,    12, 4, 2,25);
    px(ctx2,PAL.LEAF_MID,14, 5, 1,22); px(ctx2,PAL.LEAF_DK, 15, 6, 1,21);
    // body phải
    px(ctx2,PAL.LEAF_HI, 18, 7, 3,22); px(ctx2,PAL.LEAF,    19, 6, 2,23);
    px(ctx2,PAL.LEAF_MID,21, 8, 1,20); px(ctx2,PAL.LEAF_DK, 22, 9, 1,18);
    // fruit
    px(ctx2,PAL.CATTAIL,    2, 2, 7, 9); px(ctx2,PAL.CATTAIL_DK,2,2,3,9);
    px(ctx2,PAL.CATTAIL_DK, 2,10, 7, 1); px(ctx2,PAL.STUMP_HI,  4,2,2,4);
    px(ctx2,PAL.CATTAIL_DK, 8, 5, 1, 5);
    // middle flower (big)
    px(ctx2,PAL.CATTAIL,    9, 0, 7,11); px(ctx2,PAL.CATTAIL_DK,9,0,3,11);
    px(ctx2,PAL.CATTAIL_DK, 9,10, 7, 1); px(ctx2,PAL.STUMP_HI, 10,0,3,4);
    px(ctx2,PAL.CATTAIL_DK,15, 2, 1, 7);
    // right cotton
    px(ctx2,PAL.CATTAIL,   17, 2, 7, 9); px(ctx2,PAL.CATTAIL_DK,17,2,3,9);
    px(ctx2,PAL.CATTAIL_DK,17, 9, 7, 1); px(ctx2,PAL.STUMP_HI, 18,2,2,4);
    px(ctx2,PAL.CATTAIL_DK,22, 5, 1, 5);
    SPR['n_cattail']=ctc; }

  // Duckweed / lily pad — new TS increase
  { var lilc=mkCanvas(TS,TS), lilx=ctxOf(lilc);
    px(lilx,PAL.LILY,      4,12,13, 6);
    px(lilx,PAL.LILY,      6,10, 9, 3);
    px(lilx,PAL.LILY,      5,17,11, 2);
    px(lilx,PAL.LAKE_HI,   7,13, 5, 3);
    px(lilx,PAL.LAKE_GLINT,8,13, 3, 1);
    px(lilx,PAL.LILY_DK,   4,12, 1, 7);
    px(lilx,PAL.LILY_DK,   4,12,13, 1);
    px(lilx,PAL.LILY_DK,   5,16,12, 2);
    px(lilx,PAL.LILY_DK,  11,12, 1, 6);
    px(lilx,PAL.FLOWER_PINK,16, 9, 4, 4);
    px(lilx,PAL.BLOSSOM_MID,16,10, 1, 1);
    px(lilx,PAL.FLOWER_WHT, 17, 9, 1, 1);
    SPR['n_lily']=lilc; }

  // ==============================================================
  // TALL TREES — all ×2 compared to the old version
  // leafNoise uses seed=tx*31+ty so that each tree instance is different
  // (seed is baked into the common sprite — use a fixed seed for a sample sprite,
  //  texture looks natural thanks to many pixels spread evenly)
  // ==============================================================

  // Broadleaf tree (tree) — 48×80
  { var TW=48, TH=80, tc=mkCanvas(TW,TH), tx=ctxOf(tc);
    tx.fillStyle='rgba(50,38,25,0.22)';
    tx.beginPath(); tx.ellipse(26,TH-1,16,4,0,0,Math.PI*2); tx.fill();
    // body — to dày
    px(tx,PAL.STUMP,    18,44,12,35);
    px(tx,PAL.STUMP_HI, 18,44, 4,33);
    px(tx,PAL.WOOD_MID, 20,48, 7,29);
    px(tx,PAL.STUMP_MID,26,44, 4,35);
    px(tx,PAL.STUMP_DK, 29,46, 2,33);
    px(tx,PAL.WOOD_DARK,30,48, 2,30);
    // exposed roots
    px(tx,PAL.STUMP_DK, 10,70, 9, 4); px(tx,PAL.STUMP_MID,12,68,6,4);
    px(tx,PAL.STUMP_DK, 29,70, 9, 4); px(tx,PAL.STUMP_MID,30,68,6,4);
    // shadow canopy → body
    px(tx,PAL.STUMP_DK, 15,44,18, 6);
    // === CANOPY — 6 layers, large canopy overflowing with many tiles ===
    // layer 1: outermost dark background
    px(tx,PAL.TREE_DARK, 2,50,44,10);
    px(tx,PAL.TREE_DARK, 5,42,38,10);
    px(tx,PAL.TREE_DARK, 8,34,32,10);
    px(tx,PAL.TREE_DARK,12,26,24,10);
    px(tx,PAL.TREE_DARK,15,18,18, 9);
    px(tx,PAL.TREE_DARK,18,10,12, 9);
    px(tx,PAL.TREE_DARK,20, 4, 8, 7);
    // layer 2: base
    px(tx,PAL.TREE_MID,  1,48,44,10);
    px(tx,PAL.TREE_MID,  4,40,38,10);
    px(tx,PAL.TREE_MID,  7,32,32,10);
    px(tx,PAL.TREE_MID, 11,24,24,10);
    px(tx,PAL.TREE_MID, 14,16,18, 9);
    px(tx,PAL.TREE_MID, 17, 8,12, 9);
    // Grade 3: mid
    px(tx,PAL.TREE,      2,46,32,10);
    px(tx,PAL.TREE,      4,38,28,10);
    px(tx,PAL.TREE,      6,30,26, 9);
    px(tx,PAL.TREE,      9,22,20, 9);
    px(tx,PAL.TREE,     12,14,14, 9);
    px(tx,PAL.TREE,     15, 6,10, 9);
    // layer 4: highlight left
    px(tx,PAL.TREE_LT,   2,44,20,10);
    px(tx,PAL.TREE_LT,   3,36,18,10);
    px(tx,PAL.TREE_LT,   4,28,16, 9);
    px(tx,PAL.TREE_LT,   6,20,12, 9);
    px(tx,PAL.TREE_LT,   9,12,10, 8);
    px(tx,PAL.TREE_LT,  12, 5, 8, 8);
    // layer 5: bright highlight top-left
    px(tx,PAL.TREE_HI,   3,40,14, 6);
    px(tx,PAL.TREE_HI,   4,32,12, 6);
    px(tx,PAL.TREE_HI,   5,24,10, 6);
    px(tx,PAL.TREE_HI,   8,16, 8, 6);
    px(tx,PAL.TREE_HI,  10, 8, 6, 6);
    px(tx,PAL.TREE_HI,  12, 3, 5, 6);
    // specular
    px(tx,PAL.CLOUD_HI, 13, 3, 3, 2);
    px(tx,PAL.CLOUD_HI,  5,28, 3, 2);
    // border phải tối
    px(tx,PAL.TREE_DARK,40,48, 5, 8);
    px(tx,PAL.TREE_DARK,37,40, 5, 8);
    px(tx,PAL.TREE_DARK,35,32, 4, 8);
    px(tx,PAL.TREE_DARK,32,24, 4, 7);
    px(tx,PAL.TREE_DARK,30,16, 3, 7);
    px(tx,PAL.TREE_DARK,28, 8, 3, 7);
    // leaf noise — 60 random leaf pixels (fixed seed)
    leafNoise(tx,13, 4,10,38,48,PAL.TREE_DARK,PAL.TREE_HI,60);
    SPR['n_tree']=tc; }

  // Pine (pine) — 38×84
  { var PPW=38, PPH=84, pc=mkCanvas(PPW,PPH), px2=ctxOf(pc);
    px2.fillStyle='rgba(50,38,25,0.20)';
    px2.beginPath(); px2.ellipse(20,PPH-1,12,3,0,0,Math.PI*2); px2.fill();
    // body
    px(px2,PAL.STUMP,    16,56, 8,27);
    px(px2,PAL.STUMP_HI, 16,56, 3,26);
    px(px2,PAL.STUMP_DK, 22,58, 2,25);
    // 6 triangular floors, each floor has 4 tones + right shadow
    var pT=[
      {y:68,w:36,yt:62,wt:30},{y:56,w:30,yt:50,wt:24},{y:44,w:24,yt:38,wt:18},
      {y:32,w:18,yt:26,wt:14},{y:20,w:12,yt:14,wt:8},{y:8,w:6,yt:2,wt:4}
    ];
    for(var ti=0;ti<pT.length;ti++){
      var t2=pT[ti];
      var x0=(PPW-t2.w)/2|0, x1=(PPW-t2.wt)/2|0;
      px(px2,PAL.PINE_DK, x0,t2.y,t2.w, 8);
      px(px2,PAL.PINE_MID,x1,t2.yt,t2.wt,6);
      px(px2,PAL.PINE,    x1+2,t2.yt+2,t2.wt-4,5);
      px(px2,PAL.PINE_HI, x1+2,t2.yt+2, Math.max(2,t2.wt/3|0),3);
      // shadow right
      px(px2,PAL.PINE_DK, x0+t2.w-4,t2.y+1,4,6);
    }
    // sharp top
    px(px2,PAL.PINE_DK, 16, 1, 8,10);
    px(px2,PAL.PINE_MID,17, 0, 6, 8);
    px(px2,PAL.PINE,    18, 0, 4, 7);
    px(px2,PAL.CLOUD_HI,19, 0, 2, 3);
    // leaf noise
    leafNoise(px2,37,4,2,30,80,PAL.PINE_DK,PAL.PINE_HI,50);
    SPR['n_pine']=pc; }

  // Fruit tree — 48×80, pink canopy
  { var FW=48, FH=80, fc=mkCanvas(FW,FH), fx=ctxOf(fc);
    fx.fillStyle='rgba(50,38,25,0.20)';
    fx.beginPath(); fx.ellipse(26,FH-1,14,4,0,0,Math.PI*2); fx.fill();
    // body — giống n_tree
    px(fx,PAL.STUMP,    18,44,12,35);
    px(fx,PAL.STUMP_HI, 18,44, 4,33);
    px(fx,PAL.WOOD_MID, 20,48, 7,29);
    px(fx,PAL.STUMP_DK, 29,46, 2,33);
    px(fx,PAL.WOOD_DARK,30,48, 2,30);
    px(fx,PAL.STUMP_DK, 10,70, 9, 4); px(fx,PAL.STUMP_MID,12,68,6,4);
    px(fx,PAL.STUMP_DK, 29,70, 9, 4); px(fx,PAL.STUMP_MID,30,68,6,4);
    px(fx,PAL.STUMP_DK, 15,44,18, 6);
    // bottom green leaves
    px(fx,PAL.TREE_DARK, 2,50,44,10); px(fx,PAL.TREE_DARK, 5,42,38,10);
    px(fx,PAL.TREE_DARK, 8,34,32,10); px(fx,PAL.TREE_DARK,12,26,24, 9);
    px(fx,PAL.TREE_MID,  3,48,34, 8); px(fx,PAL.TREE_MID,  5,40,30, 8);
    px(fx,PAL.TREE_MID,  7,32,26, 8); px(fx,PAL.TREE_MID, 10,24,20, 8);
    // blossom covers — many layers
    px(fx,PAL.BLOSSOM_DK, 1,50,46, 8); px(fx,PAL.BLOSSOM_DK, 4,42,40, 9);
    px(fx,PAL.BLOSSOM_DK, 7,34,34, 9); px(fx,PAL.BLOSSOM_DK,11,26,26, 9);
    px(fx,PAL.BLOSSOM_DK,14,18,20, 9); px(fx,PAL.BLOSSOM_DK,17,10,14, 9);
    px(fx,PAL.BLOSSOM_DK,20, 4,10, 7);
    px(fx,PAL.BLOSSOM_MID,2,48,36, 8); px(fx,PAL.BLOSSOM_MID,4,40,32, 8);
    px(fx,PAL.BLOSSOM_MID,6,32,28, 8); px(fx,PAL.BLOSSOM_MID,9,24,22, 8);
    px(fx,PAL.BLOSSOM_MID,12,16,16, 8);px(fx,PAL.BLOSSOM_MID,15, 8,12, 8);
    px(fx,PAL.BLOSSOM,    3,46,24, 8); px(fx,PAL.BLOSSOM,    5,38,20, 8);
    px(fx,PAL.BLOSSOM,    7,30,18, 8); px(fx,PAL.BLOSSOM,   10,22,14, 7);
    px(fx,PAL.BLOSSOM,   13,14,10, 7); px(fx,PAL.BLOSSOM,   15, 7, 8, 7);
    px(fx,PAL.FLOWER_PINK,3,44,14, 8); px(fx,PAL.FLOWER_PINK,5,36,12, 7);
    px(fx,PAL.FLOWER_PINK,7,28,10, 7); px(fx,PAL.FLOWER_PINK,9,20, 8, 6);
    px(fx,PAL.FLOWER_PINK,11,12, 6, 6);px(fx,PAL.FLOWER_PINK,13, 5, 5, 6);
    px(fx,PAL.FLOWER_WHT,  5,42, 8, 5); px(fx,PAL.FLOWER_WHT,7,34, 7, 4);
    px(fx,PAL.FLOWER_WHT,  9,26, 5, 4); px(fx,PAL.FLOWER_WHT,11,18,4, 4);
    px(fx,PAL.CLOUD_HI,   7,40, 4, 2); px(fx,PAL.CLOUD_HI,  11,12,3,2);
    // shadow right
    px(fx,PAL.BLOSSOM_DK,38,48, 7, 8); px(fx,PAL.BLOSSOM_DK,35,40, 7, 8);
    px(fx,PAL.BLOSSOM_DK,33,32, 6, 8); px(fx,PAL.BLOSSOM_DK,30,24, 5, 7);
    // leaf noise hoa
    leafNoise(fx,19,4,10,40,48,PAL.BLOSSOM_DK,PAL.FLOWER_WHT,55);
    SPR['n_fruit']=fc; }

  // Willow — 52×88, large canopy + long hanging branches
  { var WW=52, WH=88, wc=mkCanvas(WW,WH), wx=ctxOf(wc);
    wx.fillStyle='rgba(50,38,25,0.20)';
    wx.beginPath(); wx.ellipse(28,WH-1,16,4,0,0,Math.PI*2); wx.fill();
    // body
    px(wx,PAL.STUMP,    20,44,12,43);
    px(wx,PAL.STUMP_HI, 20,44, 4,42);
    px(wx,PAL.WOOD_MID, 22,48, 7,38);
    px(wx,PAL.STUMP_DK, 30,46, 2,42);
    px(wx,PAL.WOOD_DARK,31,48, 2,40);
    px(wx,PAL.STUMP_DK, 17,44,14, 6);
    // Hemispherical canopy — 5 tones
    px(wx,PAL.FERN_DK,  3,32,46,14); px(wx,PAL.FERN_DK,  6,22,40,12);
    px(wx,PAL.FERN_DK, 10,14,32,10); px(wx,PAL.FERN_DK, 14, 8,24, 8);
    px(wx,PAL.FERN_MID, 3,28,38,12); px(wx,PAL.FERN_MID, 6,20,36,10);
    px(wx,PAL.FERN_MID, 9,12,28, 9); px(wx,PAL.FERN_MID,13, 6,20, 8);
    px(wx,PAL.FERN,     3,24,28,10); px(wx,PAL.FERN,     6,16,24,10);
    px(wx,PAL.FERN,     9,10,20, 8); px(wx,PAL.FERN,    13, 4,14, 8);
    // highlight left
    px(wx,PAL.FERN_HI,  3,20,16, 8); px(wx,PAL.FERN_HI,  5,14,14, 8);
    px(wx,PAL.FERN_HI,  8, 8,10, 6); px(wx,PAL.FERN_HI, 12, 4, 8, 6);
    px(wx,PAL.CLOUD_HI,13, 4, 5, 2);
    // shadow right tán
    px(wx,PAL.FERN_DK, 42,28, 7,12); px(wx,PAL.FERN_DK, 38,20, 7,10);
    // drooping fruit branch — 4 strand
    px(wx,PAL.FERN_DK,  1,36, 3,50); px(wx,PAL.FERN_MID, 3,40, 2,46); px(wx,PAL.FERN,5,44,1,36);
    px(wx,PAL.FERN_DK,  8,40, 3,46); px(wx,PAL.FERN_MID,10,44, 2,42); px(wx,PAL.FERN,12,48,1,32);
    px(wx,PAL.FERN_DK, 14,38, 2,44); px(wx,PAL.FERN_MID,15,42, 1,40);
    // right drooping branch — 4 strands
    px(wx,PAL.FERN_DK, 48,36, 3,50); px(wx,PAL.FERN_MID,47,40, 2,46); px(wx,PAL.FERN,45,44,1,36);
    px(wx,PAL.FERN_DK, 41,40, 3,46); px(wx,PAL.FERN_MID,40,44, 2,42); px(wx,PAL.FERN,38,48,1,32);
    px(wx,PAL.FERN_DK, 36,38, 2,44); px(wx,PAL.FERN_MID,35,42, 1,40);
    // middle branch
    px(wx,PAL.FERN_DK, 22,42, 3,42); px(wx,PAL.FERN_MID,23,46, 2,38);
    px(wx,PAL.FERN_DK, 28,44, 3,40); px(wx,PAL.FERN_MID,28,48, 2,36);
    // tops lá cuối
    px(wx,PAL.FERN_HI,  2,82, 3, 5); px(wx,PAL.FERN_HI,  9,78, 3, 7);
    px(wx,PAL.FERN_HI, 46,82, 3, 5); px(wx,PAL.FERN_HI, 38,78, 3, 7);
    // leaf noise
    leafNoise(wx,29,4,10,44,30,PAL.FERN_DK,PAL.FERN_HI,45);
    SPR['n_willow']=wc; }

  // ==============================================================
  // Next FLAT PROPS — ×1.3
  // ==============================================================

  // Fern — 28×23
  { var fnc=mkCanvas(28,23), fnx=ctxOf(fnc);
    px(fnx,PAL.FERN_DK, 13,10, 2,13); px(fnx,PAL.FERN_MID,14, 9, 2,13);
    // left leaves
    px(fnx,PAL.FERN_DK,  1,17,12, 4); px(fnx,PAL.FERN,  2,15,10, 4);
    px(fnx,PAL.FERN_HI,  2,15, 6, 3);
    px(fnx,PAL.FERN_DK,  2,12,10, 5); px(fnx,PAL.FERN,  3,10, 9, 5);
    px(fnx,PAL.FERN_HI,  3,10, 5, 3);
    px(fnx,PAL.FERN_DK,  3, 8, 8, 4); px(fnx,PAL.FERN,  4, 7, 7, 4);
    px(fnx,PAL.FERN_HI,  4, 7, 4, 2);
    px(fnx,PAL.FERN,     1,14, 5, 1); px(fnx,PAL.FERN,  1,17, 5, 1); px(fnx,PAL.FERN,2, 9,5,1);
    // right leaf
    px(fnx,PAL.FERN_DK, 15,17,12, 4); px(fnx,PAL.FERN, 15,15,10, 4);
    px(fnx,PAL.FERN_HI, 16,15, 5, 3);
    px(fnx,PAL.FERN_DK, 15,12,10, 5); px(fnx,PAL.FERN, 16,10, 9, 5);
    px(fnx,PAL.FERN_HI, 17,10, 5, 3);
    px(fnx,PAL.FERN_DK, 16, 8, 8, 4); px(fnx,PAL.FERN, 16, 7, 7, 4);
    px(fnx,PAL.FERN_DK, 23,15, 4, 5); px(fnx,PAL.FERN_DK,22,10,4,5);
    // upper middle leaf
    px(fnx,PAL.FERN,     9, 4,10, 7); px(fnx,PAL.FERN_HI,9,4,6,4);
    px(fnx,PAL.CLOUD_HI,10, 4, 3, 1); px(fnx,PAL.FERN_DK,16,5,3,5);
    SPR['n_fern']=fnc; }

  // Mushroom — 26×26
  { var msc=mkCanvas(26,26), msx=ctxOf(msc);
    msx.fillStyle='rgba(50,38,25,0.20)';
    msx.beginPath(); msx.ellipse(14,25,8,2,0,0,Math.PI*2); msx.fill();
    // stalk
    px(msx,PAL.MUSH_STEM,    9,17, 8, 8);
    px(msx,PAL.CLOUD_HI,    10,17, 4, 7);
    px(msx,PAL.MUSH_STEM_DK,16,18, 2, 6);
    px(msx,PAL.MUSH_STEM_DK, 8,17, 1, 8);
    // hat dress
    px(msx,PAL.MUSH_STEM,    5,17,16, 3);
    px(msx,PAL.MUSH_STEM_DK, 5,17, 1, 3); px(msx,PAL.MUSH_STEM_DK,20,17,1,3);
    px(msx,PAL.CLOUD_HI,     6,17, 5, 1);
    // dome hat
    px(msx,PAL.MUSH_CAP_DK,  3,15,20, 3);
    px(msx,PAL.MUSH_CAP_DK,  4,10,18, 6);
    px(msx,PAL.MUSH_CAP_DK,  6, 7,14, 5);
    px(msx,PAL.MUSH_CAP_DK,  9, 4, 8, 4);
    px(msx,PAL.MUSH_CAP,     3,13,18, 5);
    px(msx,PAL.MUSH_CAP,     5, 8,15, 6);
    px(msx,PAL.MUSH_CAP,     7, 5,12, 5);
    px(msx,PAL.MUSH_CAP,     9, 3, 8, 3);
    // highlight left
    px(msx,PAL.MUSH_CAP_HI,  3,10,13, 5);
    px(msx,PAL.MUSH_CAP_HI,  4, 7,12, 5);
    px(msx,PAL.MUSH_CAP_HI,  6, 4, 8, 4);
    px(msx,PAL.MUSH_CAP_HI,  8, 3, 5, 3);
    // shadow right
    px(msx,PAL.MUSH_CAP_DK, 20,10, 4, 7);
    px(msx,PAL.MUSH_CAP_DK, 17, 7, 4, 5);
    px(msx,PAL.MUSH_CAP_DK, 15, 4, 3, 4);
    px(msx,PAL.CLOUD_HI,     6, 5, 4, 1); px(msx,PAL.CLOUD_HI,8,4,3,1);
    // larger white spots
    px(msx,PAL.CLOUD_HI,  4,11, 5, 4); px(msx,PAL.MUSH_CAP_DK,4,11,1,1);
    px(msx,PAL.CLOUD_HI, 14, 9, 4, 4); px(msx,PAL.MUSH_CAP_DK,14,9,1,1);
    px(msx,PAL.CLOUD_HI,  9, 6, 3, 3); px(msx,PAL.MUSH_CAP_DK,9,6,1,1);
    px(msx,PAL.CLOUD_HI, 17,12, 3, 3);
    SPR['n_mushroom']=msc; }

  // Tallgrass — 26×29
  { var tgc=mkCanvas(26,29), tgx=ctxOf(tgc);
    // blade 1
    px(tgx,PAL.LEAF_HI,  1, 8, 3, 4); px(tgx,PAL.LEAF,2, 7,2,20);
    px(tgx,PAL.LEAF_MID, 4, 8, 1,17); px(tgx,PAL.LEAF_DK,4,22,1,4);
    px(tgx,PAL.LEAF_HI,  0, 7, 2, 1);
    // blade 2
    px(tgx,PAL.LEAF_HI,  5, 4, 3, 4); px(tgx,PAL.LEAF,6,3,2,24);
    px(tgx,PAL.LEAF_MID, 8, 4, 1,21); px(tgx,PAL.LEAF_DK,8,22,1,4);
    px(tgx,PAL.LEAF_HI,  4, 3, 2, 1);
    // blade 3 (highest)
    px(tgx,PAL.LEAF_HI, 11, 1, 3, 4); px(tgx,PAL.LEAF,12,0,2,27);
    px(tgx,PAL.LEAF_MID,14, 1, 1,24); px(tgx,PAL.LEAF_DK,14,23,1,4);
    px(tgx,PAL.LEAF_HI, 10, 0, 2, 1);
    // blade 4
    px(tgx,PAL.LEAF_HI, 16, 4, 3, 4); px(tgx,PAL.LEAF,17,3,2,24);
    px(tgx,PAL.LEAF_MID,19, 4, 1,21); px(tgx,PAL.LEAF_DK,19,22,1,4);
    px(tgx,PAL.LEAF_HI, 15, 3, 2, 1);
    // blade 5
    px(tgx,PAL.LEAF_HI, 20, 7, 3, 4); px(tgx,PAL.LEAF,21,6,2,20);
    px(tgx,PAL.LEAF_MID,23, 7, 1,18); px(tgx,PAL.LEAF_DK,23,21,1,4);
    px(tgx,PAL.LEAF_HI, 22, 6, 2, 1);
    SPR['n_tallgrass']=tgc; }

  // Clover — 26×21
  { var clc=mkCanvas(26,21), clx=ctxOf(clc);
    px(clx,PAL.FERN_DK, 12,13, 2, 8); px(clx,PAL.FERN_MID,13,13, 1, 8);
    // left leaves
    px(clx,PAL.CLOVER_DK, 1, 9,10, 8); px(clx,PAL.CLOVER_DK,2, 6, 8, 4);
    px(clx,PAL.CLOVER,    2, 8, 9, 7); px(clx,PAL.CLOVER,   3, 5, 6, 4);
    px(clx,PAL.FERN_HI,   2, 6, 5, 4); px(clx,PAL.CLOUD_HI, 2, 6, 3, 1);
    px(clx,PAL.CLOVER_DK, 9, 8, 3, 7);
    // right leaf
    px(clx,PAL.CLOVER_DK,15, 9,10, 8); px(clx,PAL.CLOVER_DK,15, 6, 8, 4);
    px(clx,PAL.CLOVER,   14, 8, 9, 7); px(clx,PAL.CLOVER,   15, 5, 6, 4);
    px(clx,PAL.FERN_HI,  15, 6, 5, 4); px(clx,PAL.CLOUD_HI, 15, 6, 3, 1);
    px(clx,PAL.CLOVER_DK,22, 8, 3, 7);
    // upper middle leaf
    px(clx,PAL.CLOVER_DK, 6, 2,13, 8); px(clx,PAL.CLOVER,7, 1,11, 8);
    px(clx,PAL.FERN_HI,   7, 1, 7, 4); px(clx,PAL.CLOUD_HI,9,1,4,1);
    px(clx,PAL.CLOVER_DK,17, 2, 3, 7);
    SPR['n_clover']=clc; }
}

// ============================================================
// FOREST TREES BY TILESET — pixel style 100% similar to Nature_Tileset.png
// n_oak: dark green round canopy, short trunk, many prominent bumps
// n_tspine: multi-level pointed pine, clear shadow
// ============================================================
function bakeForestTrees(){

  // ----- Local PAL for oak: darker green than normal trees -----
  var OAK_DK  ='#3a6030';  // dark outside
  var OAK_MID ='#4e7a3e';  // mid
  var OAK_BASE='#649e52';  // base xanh
  var OAK_LT  ='#82be6a';  // morning
  var OAK_HI  ='#a0d882';  // highlight
  var OAK_GL  ='#c4f0a0';  // peak glint
  var TRK     = PAL.WOOD_DARK;
  var TRK_MID = PAL.WOOD_MID;
  var TRK_LT  = PAL.WOOD;

  // ----- n_oak: 52×84 (~2.3× higher than player) -----
  // Canopy: 3 round "clusters" floating like tileset, stacked; tall body
  { var OW=52, OH=84, oc=mkCanvas(OW,OH), ox=ctxOf(oc);
    // ball dưới thân
    ox.fillStyle='rgba(50,38,25,0.22)';
    ox.beginPath(); ox.ellipse(26,OH-1,17,4,0,0,Math.PI*2); ox.fill();

    // body cao
    px(ox,TRK,     20,54,13,30);
    px(ox,TRK_LT,  20,54, 4,28);
    px(ox,TRK_MID, 24,56, 6,26);
    px(ox,TRK,     30,54, 3,30);
    // exposed roots
    px(ox,TRK,     14,76, 8, 5); px(ox,TRK_MID,16,74,5,4);
    px(ox,TRK,     31,76, 8, 5); px(ox,TRK_MID,31,74,5,4);
    // shadow canopy → body
    px(ox,OAK_DK,  18,52,18, 5);

    // === CANOPY: 3 clusters of balls clearly separated ===
    // --- full dark background ---
    px(ox,OAK_DK,  4,30,44,26);
    px(ox,OAK_DK,  8,20,36,24);
    px(ox,OAK_DK, 14,10,24,20);
    px(ox,OAK_DK, 20, 3,14,16);

    // --- blue base middle layer ---
    px(ox,OAK_MID, 3,32,46,20);
    px(ox,OAK_MID, 7,22,38,22);
    px(ox,OAK_MID,13,12,26,18);
    px(ox,OAK_MID,19, 5,16,16);

    // --- MIDDLE cluster (biggest, top of canopy) ---
    px(ox,OAK_BASE,16,22,22,20);
    px(ox,OAK_BASE,19,14,16,15);
    px(ox,OAK_BASE,21, 7,12,12);
    px(ox,OAK_LT,  17,20,14,11);
    px(ox,OAK_LT,  19,13,11,10);
    px(ox,OAK_HI,  18,19, 9, 7);
    px(ox,OAK_HI,  20,11, 7, 6);
    px(ox,OAK_GL,  20,18, 4, 3);
    px(ox,OAK_GL,  21,10, 4, 2);

    // --- LEFT cluster ---
    px(ox,OAK_BASE, 4,34,20,16);
    px(ox,OAK_BASE, 7,26,16,13);
    px(ox,OAK_LT,   5,33,11,10);
    px(ox,OAK_LT,   7,25, 9, 9);
    px(ox,OAK_HI,   5,32, 7, 6);
    px(ox,OAK_GL,   6,32, 3, 2);

    // --- RIGHT cluster ---
    px(ox,OAK_BASE,29,34,20,16);
    px(ox,OAK_BASE,31,26,15,13);
    px(ox,OAK_LT,  31,33, 8, 8);
    // shadow right đậm (đặc trưng tileset)
    px(ox,OAK_DK,  43,30, 6,22);
    px(ox,OAK_DK,  40,20, 6,18);
    px(ox,OAK_DK,  37,12, 5,12);

    // --- cluster separation groove ---
    px(ox,OAK_DK,  21,38, 4, 7);
    px(ox,OAK_DK,  33,38, 4, 7);
    // --- outer border ---
    px(ox,OAK_DK,   4,30, 2, 5); px(ox,OAK_DK,46,30,2,5);
    px(ox,OAK_DK,   6,26, 2, 2); px(ox,OAK_DK,44,26,2,2);

    // light leaf noise fixed
    leafNoise(ox,53, 6,12,40,40,OAK_DK,OAK_HI,72);
    SPR['n_oak']=oc; }

  // -----Local PAL for tileset-pine -----
  var SP_DK  ='#2a5028';
  var SP_MID ='#3c7038';
  var SP_BASE='#509448';
  var SP_LT  ='#6ab85a';
  var SP_HI  ='#88d870';
  var SP_GL  ='#acf090';

  // ----- n_tspine: 40×92 — tileset-style multi-layer pine (~2.5× player high) -----
  // 7 clear triangular levels, each level has dark shadows
  { var SW=40, SH=92, sc=mkCanvas(SW,SH), sx2=ctxOf(sc);
    // ball
    sx2.fillStyle='rgba(50,38,25,0.20)';
    sx2.beginPath(); sx2.ellipse(20,SH-1,12,3,0,0,Math.PI*2); sx2.fill();

    // body
    px(sx2,TRK,     16,78, 9,14);
    px(sx2,TRK_LT,  16,78, 3,14);
    px(sx2,TRK_MID, 19,78, 3,14);
    px(sx2,TRK,     22,78, 2,14);

    // === 7 TRIANGLE FLOORS (from bottom to top) ===
    var tiers=[
      {y:70,w:34,lift:62,lw:27},
      {y:60,w:29,lift:52,lw:22},
      {y:50,w:24,lift:42,lw:18},
      {y:40,w:19,lift:32,lw:14},
      {y:30,w:15,lift:22,lw:11},
      {y:20,w:11,lift:12,lw: 8},
      {y:10,w: 8,lift: 4,lw: 5}
    ];
    for(var ti=0;ti<tiers.length;ti++){
      var t=tiers[ti];
      var cx=(SW-t.w)/2|0;
      var cx2=(SW-t.lw)/2|0;
      // dark background
      px(sx2,SP_DK,  cx,  t.y,  t.w, 10);
      // mid layer
      px(sx2,SP_MID, cx+1,t.lift,t.w-2,t.y-t.lift+6);
      // base
      px(sx2,SP_BASE,cx2, t.lift+2,t.lw, t.y-t.lift+4);
      // highlight left
      px(sx2,SP_LT,  cx2, t.lift+2,(t.lw/2)|0, t.y-t.lift+2);
      px(sx2,SP_HI,  cx2+1,t.lift+2,(t.lw/3)|0, (t.y-t.lift)|0);
      // shadow right đậm (đặc trưng tileset)
      px(sx2,SP_DK,  cx+t.w-4,t.lift+2,4, t.y-t.lift+7);
      px(sx2,SP_DK,  cx+t.w-2,t.lift+1,2, t.y-t.lift+8);
    }

    // sharp top
    px(sx2,SP_DK,  18, 0, 5,11);
    px(sx2,SP_MID, 18, 0, 4, 9);
    px(sx2,SP_BASE,19, 0, 3, 8);
    px(sx2,SP_LT,  19, 0, 2, 6);
    px(sx2,SP_GL,  19, 0, 1, 3);

    // peak glint mỗi tầng
    for(var ti2=0;ti2<tiers.length;ti2++){
      px(sx2,SP_GL,(SW/2-1)|0,tiers[ti2].lift+1,2,1);
    }

    leafNoise(sx2,61,5,5,30,78,SP_DK,SP_HI,48);
    SPR['n_tspine']=sc; }

  // ===== Zoom in on all normal trees ~13% for nearest-neighbor =====
  scaleSpriteUp('n_tree',1.13);
  scaleSpriteUp('n_pine',1.13);
  scaleSpriteUp('n_fruit',1.13);
  scaleSpriteUp('n_willow',1.13);
}

// scale 1 sprite SPR[key] to f factor (keep pixels — no smoothing)
function scaleSpriteUp(key,f){
  var s=SPR[key]; if(!s) return;
  var nw=Math.max(1,Math.round(s.width*f)), nh=Math.max(1,Math.round(s.height*f));
  var c=mkCanvas(nw,nh), x=ctxOf(c);
  x.imageSmoothingEnabled=false;
  x.drawImage(s,0,0,s.width,s.height,0,0,nw,nh);
  SPR[key]=c;
}

// ============================================================
// GROUND DETAILS — sand/path variation (S2) + transition border (S3)
// ============================================================
function bakeGroundDetail(){
  function eh(n){ return ((Math.sin(n*127.1)*43758.5453)%1+1)%1; }
  function copyOf(key){ var s=SPR[key]; if(!s) return mkCanvas(TS,TS);
    var c=mkCanvas(s.width,s.height); ctxOf(c).drawImage(s,0,0); return c; }

  // ----- S2: SAND variant (sand_v[0..2]) — even color, just a few very light grains -----
  var sandArr=[SPR['sand']||mkCanvas(TS,TS)];
  for(var v=1;v<=2;v++){
    var c=copyOf('sand'), x=ctxOf(c);
    for(var i=0;i<3;i++){
      var rx=(eh(v*13+i*7.1)*TS)|0, ry=(eh(v*29+i*3.7)*TS)|0;
      px(x,(i%2===0)?PAL.SAND_DRY:PAL.SAND_DK,rx,ry,1,1);
    }
    sandArr.push(c);
  }
  SPR['sand_v']=sandArr;

  // ----- S2: PATH variant (path_v[0..2]) -----
  var pathArr=[SPR['path']||mkCanvas(TS,TS)];
  for(var v=1;v<=2;v++){
    var c=copyOf('path'), x=ctxOf(c);
    for(var i=0;i<7;i++){
      var rx=(eh(v*17+i*5.3)*TS)|0, ry=(eh(v*23+i*9.1)*TS)|0;
      px(x,[PAL.PATH_DK,PAL.SOIL_WET,PAL.PATH][i%3],rx,ry,1,1);
    }
    // Smaller pebbles
    var gx=(eh(v*11.2)*(TS-3))|0, gy=(eh(v*19.7)*(TS-3))|0;
    px(x,PAL.ROCK,gx,gy,2,2); px(x,PAL.ROCK_HI,gx,gy,1,1); px(x,PAL.ROCK_DK,gx+1,gy+1,1,1);
    // Small cluster of grass on the road
    var tx=(eh(v*31.4)*(TS-3))|0, ty=(eh(v*37.8)*(TS-4))|0;
    px(x,PAL.GRASS_DARK,tx,ty+1,1,2); px(x,PAL.GRASS_BASE,tx+1,ty,1,2);
    pathArr.push(c);
  }
  SPR['path_v']=pathArr;

  // ----- S3: NORTH grass border (tile top), dither not straight -----
  { var c=mkCanvas(TS,TS), x=ctxOf(c);
    for(var cx=0;cx<TS;cx++){
      var hh=2+(eh(cx*1.7)*3|0);          // cao 2..4 px
      px(x,PAL.GRASS_BASE,cx,0,1,hh);
      px(x,PAL.GRASS_DARK,cx,hh-1,1,1);   // The dark bottom edge touches the sugar/sand
      if(eh(cx*2.9)<0.32) px(x,PAL.GRASS_HI,cx,0,1,1);
      if(eh(cx*4.3)<0.16) px(x,PAL.GRASS_DARK,cx,hh,1,1); // protruding grass blades
    }
    SPR['edgeGrass']=c; }

  // ----- S3: convex grass corner (NW) — rounded corner of road/sand -----
  { var c=mkCanvas(TS,TS), x=ctxOf(c);
    for(var cy=0;cy<7;cy++) for(var cx=0;cx<7;cx++){
      var lim=6-cy+(eh(cx*5.1+cy*2.3)*2|0);
      if(cx<lim){
        px(x, (cx+cy<3?PAL.GRASS_BASE:PAL.GRASS_DARK), cx,cy,1,1);
        if(cx+cy<2) px(x,PAL.GRASS_HI,cx,cy,1,1);
      }
    }
    SPR['cornerGrass']=c; }

  // ----- S3: foam border (sand→water) in the NORTH -----
  { var c=mkCanvas(TS,TS), x=ctxOf(c);
    for(var cx=0;cx<TS;cx++){
      var hh=1+(eh(cx*2.1+9)*2|0);        // 1..2 px
      px(x,PAL.SAND_WET,cx,0,1,hh+1);
      if(eh(cx*3.3+4)<0.5) px(x,PAL.WATER_FOAM,cx,0,1,1);
      else px(x,PAL.SAND_SOAK,cx,0,1,1);
    }
    SPR['edgeWater']=c; }
}

function bakeAll(){
  bakeTiles(); bakeGroundDetail(); bakeCrops(); bakePlayer(); bakeBuildings(); bakePets(); bakeNature(); bakeIcons();
  bakeFrog(); bakeBirds(); bakeForestTrees(); bakeDecor(); bakeCritters();
}
