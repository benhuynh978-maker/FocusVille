"use strict";
/* =====================================================================
   PASTEL VALLEY — cozy pixel farm. Single-file HTML5 canvas game.
   Sections: PALETTE → STRINGS → SPRITE DATA → SPRITE BAKING → INPUT →
   WORLD → ENTITIES → UPDATE → RENDER → UI → SAVE/LOAD → BOOT
   ===================================================================== */

/* ============================ PALETTE ============================ */
const PAL = {
  SKY_LIGHT:'#c6dbd5', SKY_DEEP:'#b4cec7',
  CLOUD:'#f4efdf', CLOUD_HI:'#fbf8ec', CLOUD_SHDW:'#e3decb',
  GRASS_BASE:'#a9c694', GRASS_DARK:'#97b683', GRASS_LIGHT:'#b8d2a4',
  SOIL_TILLED:'#b59a7d', SOIL_WET:'#9c8268', PATH:'#d9c9a8',
  WOOD:'#9b8268', WOOD_DARK:'#7a6450',
  TREE:'#8db483', TREE_DARK:'#79a071',
  CREAM_WALL:'#f1e8d4', ROOF_RED:'#c97f70', ROOF_RED_DK:'#b06a5e',
  ROOF_TEAL:'#84ada0', ROOF_TEALDK:'#6f988c',
  BARN_RED:'#c4756b', WINDMILL:'#efe9d8', SILO_GREY:'#cfd2c8',
  WHEAT_GOLD:'#e3cc8f', FLOWER_PINK:'#e8b9b3', FLOWER_WHT:'#f7f3e6',
  OUTLINE:'#6b5d52',
  UI_PANEL:'#f4efdf', UI_BORDER:'#9b8268', UI_TEXT:'#5f5346',
  WATER_PALE:'#a8cbc7', HEART_PINK:'#d98f86', COIN_GOLD:'#d9b86a',
  CARROT_ORG:'#d99a6e', PLAYER_SKIN:'#f5e0c8', PLAYER_HAIR:'#2a2f45',
  // helper extras (soft, derived)
  SHADOW:'rgba(107,93,82,0.18)', GLASS:'#bcd6cf', LEAF:'#8db483', LEAF_DK:'#79a071',
  // nature additions (water, sand, rocks, bushes) — all desaturated pastel
  WATER_DEEP:'#8fbab4', WATER_HI:'#c2ddd7', SAND:'#e3d6ba', SAND_DK:'#cdbf9f',
  ROCK:'#c2c4bd', ROCK_DK:'#a3a59d', ROCK_HI:'#d6d8d1',
  BUSH:'#9ec089', BUSH_DK:'#86aa74', CATTAIL:'#b89a6e', LILY:'#9bc09a',
  // extra flora
  PINE:'#84a98a', PINE_DK:'#6f9277', BLOSSOM:'#e9c2c8', FERN:'#8fb47e', FERN_DK:'#789c69',
  MUSH_CAP:'#cf8e84', MUSH_STEM:'#ece2cf', CLOVER:'#9cbe85', STUMP:'#a98e72', STUMP_DK:'#8a7259',
  // insects
  BEE_YEL:'#e3cc8f', BEE_DK:'#9b8268', DRAGON:'#9fc3c0', LADYBUG:'#cf8479', FIREFLY:'#f3edb0'
};

/* ============================ STRINGS (VI) ============================ */
const STRINGS = {
  title:'Thung Lũng Êm Đềm',
  coins:'xu', day:'Ngày',
  shop:'Cửa hàng', build:'Xây', pause:'Tạm dừng',
  tabBuy:'Mua', tabSell:'Bán', tabPets:'Pet',
  sellAll:'Bán hết', close:'Đóng', newGame:'Trò chơi mới', resume:'Tiếp tục',
  mute:'Tắt tiếng', unmute:'Bật tiếng',
  buildMode:'Chế độ Xây', demolish:'Phá dỡ', needBarn:'Cần có Chuồng',
  nothingToSell:'Không có gì để bán', adopted:'Đã nhận nuôi',
  cantAfford:'Không đủ xu', placed:'Đã đặt', demolished:'Đã phá dỡ',
  paused:'Tạm dừng',
  hunger:'Đói', happy:'Vui vẻ',
  // item names
  hoe:'Cuốc', can:'Bình tưới', axe:'Rìu', petfood:'Thức ăn pet',
  // crops
  turnip:'Củ cải', wheat:'Lúa mì', carrot:'Cà rốt', pinkflower:'Hoa hồng phấn',
  eggplant:'Cà tím', potato:'Khoai tây', scallion:'Hành lá', rice:'Lúa',
  turnipSeed:'Hạt củ cải', wheatSeed:'Hạt lúa mì', carrotSeed:'Hạt cà rốt', flowerSeed:'Hạt hoa hồng',
  eggplantSeed:'Hạt cà tím', potatoSeed:'Hạt khoai', scallionSeed:'Hạt hành', riceSeed:'Hạt lúa',
  // tree seeds
  treeSeedTree:'Hạt cây xanh', treeSeedPine:'Hạt thông', treeSeedFruit:'Hạt cây quả',
  treeSeedWillow:'Hạt liễu', treeSeedBush:'Hạt bụi cây',
  egg:'Trứng', foundFlower:'Hoa',
  // buildables
  fence:'Hàng rào gỗ', path:'Đường đất', flowerbed:'Luống hoa', treeb:'Cây xanh',
  cottageRed:'Nhà mái đỏ', cottageTeal:'Nhà mái xanh', silo:'Si-lô', barn:'Chuồng', windmill:'Cối xay gió',
  // pets
  chicken:'Gà', bunny:'Thỏ', cat:'Mèo', dog:'Chó',
  // tutorial toasts
  tut:[
    'Dùng cuốc (slot hotbar) xới đất',
    'Gieo hạt từ hotbar lên đất đã xới',
    'Tưới nước (bình tưới) mỗi giai đoạn',
    'Thu hoạch bằng tay không (E)',
    'Chặt cây bằng E để lấy Gỗ 🪵',
    'Nhấn Q để vào chế độ Xây',
    'Xây Chuồng bằng gỗ rồi nhận nuôi pet!'
  ]
};

/* ============================ CONFIG ============================ */
const VW = 480, VH = 270;       // internal resolution
const TS = 16;                  // tile size
const MAPW = 96, MAPH = 64;     // world in tiles (expanded)
const WORLD_W = MAPW*TS, WORLD_H = MAPH*TS;
const PLAYER_SPEED = 80;        // px/s
const DAY_LEN = 600;            // seconds per day (10 minutes = day, 10 minutes = night → 20 minutes/day)
const SAVE_KEY = 'pastel_valley_save';
const SAVE_VER = 4; // Increases when adding features that are not compatible with old saves

/* Vietnamese cute pet names pool */
const PET_NAMES = ['Mochi','Bông','Susu','Mật','Kẹo','Nắng','Bí','Tép','Mây','Đậu','Tấm','Mỡ','Bơ','Xoài','Cốm','Bắp'];

/* ============================ ITEM / DATA DEFS ============================ */
// Crops keyed by id
const CROPS = {
  turnip:   { name:STRINGS.turnip,    seedName:STRINGS.turnipSeed,   seedCost:10, stageTime:8,  sell:18, color:PAL.FLOWER_WHT, accent:PAL.FLOWER_PINK },
  wheat:    { name:STRINGS.wheat,     seedName:STRINGS.wheatSeed,    seedCost:15, stageTime:10, sell:28, color:PAL.WHEAT_GOLD, accent:PAL.WOOD_DARK },
  carrot:   { name:STRINGS.carrot,    seedName:STRINGS.carrotSeed,   seedCost:18, stageTime:12, sell:35, color:PAL.CARROT_ORG, accent:PAL.LEAF },
  eggplant: { name:STRINGS.eggplant,  seedName:STRINGS.eggplantSeed, seedCost:22, stageTime:14, sell:45, color:'#7a5c9e', accent:'#9b7dbf' },
  potato:   { name:STRINGS.potato,    seedName:STRINGS.potatoSeed,   seedCost:20, stageTime:12, sell:40, color:'#d4b87a', accent:'#a8895a' },
  scallion: { name:STRINGS.scallion,  seedName:STRINGS.scallionSeed, seedCost:12, stageTime:9,  sell:22, color:PAL.LEAF,   accent:PAL.LEAF_DK },
  rice:     { name:STRINGS.rice,      seedName:STRINGS.riceSeed,     seedCost:16, stageTime:11, sell:32, color:PAL.WHEAT_GOLD, accent:PAL.GRASS_BASE },
  flower:   { name:STRINGS.pinkflower,seedName:STRINGS.flowerSeed,   seedCost:30, stageTime:16, sell:62, color:PAL.FLOWER_PINK, accent:PAL.FLOWER_WHT }
};

// Buildables keyed by id. fp = footprint [w,h], wood = required wood, stages = number of construction stages
// timePerStage = seconds per stage
const BUILD_STAGES = ['Đổ móng','Mang vật liệu','Dựng khung','Xây tường','Lợp mái','Hoàn thiện'];
const BUILDS = {
  fence:      { name:STRINGS.fence,      wood:1,   fp:[1,1], blocks:true,  cat:'small', stages:1, timePerStage:2 },
  path:       { name:STRINGS.path,       wood:0,   fp:[1,1], blocks:false, cat:'small', stages:1, timePerStage:1 },
  flowerbed:  { name:STRINGS.flowerbed,  wood:2,   fp:[1,1], blocks:true,  cat:'small', stages:1, timePerStage:3 },
  treeb:      { name:STRINGS.treeb,      wood:3,   fp:[1,1], blocks:true,  cat:'small', stages:1, timePerStage:3 },
  cottageRed: { name:STRINGS.cottageRed, wood:40,  fp:[4,3], blocks:true,  cat:'big',  stages:6, timePerStage:10 },
  cottageTeal:{ name:STRINGS.cottageTeal,wood:40,  fp:[4,3], blocks:true,  cat:'big',  stages:6, timePerStage:10 },
  silo:       { name:STRINGS.silo,       wood:25,  fp:[2,3], blocks:true,  cat:'big',  stages:4, timePerStage:8 },
  barn:       { name:STRINGS.barn,       wood:50,  fp:[5,4], blocks:true,  cat:'big',  stages:6, timePerStage:12 },
  windmill:   { name:STRINGS.windmill,   wood:35,  fp:[3,4], blocks:true,  cat:'big',  stages:5, timePerStage:10 }
};

// Pets keyed by id
const PETS = {
  chicken: { name:STRINGS.chicken, price:80 },
  bunny:   { name:STRINGS.bunny,   price:120 },
  cat:     { name:STRINGS.cat,     price:150 },
  dog:     { name:STRINGS.dog,     price:200 }
};

/* ============================ SPRITE BAKING HELPERS ============================ */
// Make an offscreen canvas
function mkCanvas(w,h){ const c=document.createElement('canvas'); c.width=w; c.height=h; return c; }
function ctxOf(c){ const x=c.getContext('2d'); x.imageSmoothingEnabled=false; return x; }

// Draw a 2D string-grid sprite. `grid` is array of strings; `map` maps char->color (space/'.'=transparent)
function bakeGrid(grid, map, scale=1){
  const h = grid.length, w = grid[0].length;
  const c = mkCanvas(w*scale, h*scale); const x = ctxOf(c);
  for(let yy=0; yy<h; yy++){
    const row = grid[yy];
    for(let xx=0; xx<w; xx++){
      const ch = row[xx];
      if(ch===' '||ch==='.'||ch===undefined) continue;
      const col = map[ch];
      if(!col) continue;
      x.fillStyle = col;
      x.fillRect(xx*scale, yy*scale, scale, scale);
    }
  }
  return c;
}

// pixel rect helper for procedural sprites
function px(x,col,X,Y,W,H){ x.fillStyle=col; x.fillRect(X,Y,W,H); }

/* ---- baked sprite registry ---- */
const SPR = {};   // name -> canvas (or array of canvases for anim)

/* ====== GROUND / TILE SPRITES ====== */
function bakeTiles(){
  // grass variants (3) 16x16 with soft dither + tufts
  for(let v=0; v<3; v++){
    const c=mkCanvas(TS,TS), x=ctxOf(c);
    px(x,PAL.GRASS_BASE,0,0,TS,TS);
    // subtle darker patches (deterministic by v)
    const seed = v*97+13;
    function rnd(n){ return ((Math.sin(seed*12.9898+n*78.233)*43758.5453)%1+1)%1; }
    for(let i=0;i<10;i++){
      const gx=(rnd(i)*TS)|0, gy=(rnd(i+50)*TS)|0;
      x.fillStyle = (i%2? PAL.GRASS_DARK : PAL.GRASS_LIGHT);
      x.fillRect(gx,gy,1,1);
    }
    // a couple tufts
    if(v>0){
      px(x,PAL.GRASS_DARK,4,11,1,3); px(x,PAL.GRASS_DARK,5,12,1,2); px(x,PAL.GRASS_DARK,6,11,1,3);
    }
    if(v===2){
      px(x,PAL.GRASS_DARK,11,4,1,3); px(x,PAL.GRASS_DARK,12,5,1,2);
    }
    SPR['grass'+v]=c;
  }
  // flower overlays (pink / white / a little cluster) — 4 variants
  const fcols=[PAL.FLOWER_PINK, PAL.FLOWER_WHT, PAL.HEART_PINK, PAL.WHEAT_GOLD];
  for(let f=0; f<4; f++){
    const c=mkCanvas(TS,TS), x=ctxOf(c);
    const col = fcols[f];
    const fx=[3,10,7,12][f], fy=[5,9,11,4][f];
    px(x,col,fx,fy,2,2);
    px(x,PAL.FLOWER_WHT,fx+1,fy-1,1,1);
    px(x,PAL.GRASS_DARK,fx, fy+2,1,1);
    if(f===2){ px(x,col,fx+3,fy+1,2,2); px(x,PAL.FLOWER_WHT,fx+4,fy,1,1); } // little cluster
    SPR['flower'+f]=c;
  }
  // tilled soil
  {
    const c=mkCanvas(TS,TS), x=ctxOf(c);
    px(x,PAL.SOIL_TILLED,0,0,TS,TS);
    for(let r=2;r<TS;r+=4){ px(x,PAL.SOIL_WET,0,r,TS,1); }
    px(x,PAL.OUTLINE,0,0,TS,1); px(x,PAL.OUTLINE,0,0,1,TS);
    SPR['soil']=c;
  }
  // wet soil
  {
    const c=mkCanvas(TS,TS), x=ctxOf(c);
    px(x,PAL.SOIL_WET,0,0,TS,TS);
    for(let r=2;r<TS;r+=4){ px(x,PAL.WOOD_DARK,0,r,TS,1); }
    SPR['soilwet']=c;
  }
  // path
  {
    const c=mkCanvas(TS,TS), x=ctxOf(c);
    px(x,PAL.PATH,0,0,TS,TS);
    function rnd(n){ return ((Math.sin(n*78.233)*43758.5453)%1+1)%1; }
    for(let i=0;i<14;i++){ x.fillStyle = i%2?PAL.WOOD:PAL.CLOUD_SHDW; x.fillRect((rnd(i)*TS)|0,(rnd(i+9)*TS)|0,1,1); }
    SPR['path']=c;
  }
  // water (2 shimmer frames) + sand bank
  for(let w=0; w<2; w++){
    const c=mkCanvas(TS,TS), x=ctxOf(c);
    px(x,PAL.WATER_PALE,0,0,TS,TS);
    // gentle ripple rows; offset per frame for shimmer
    for(let r=2;r<TS;r+=4){ px(x,PAL.WATER_DEEP,0,r+ (w?1:0),TS,1); }
    px(x,PAL.WATER_HI, w?3:9, w?5:10, 4,1);
    px(x,PAL.WATER_HI, w?10:2, w?11:4, 3,1);
    SPR['water'+w]=c;
  }
  {
    const c=mkCanvas(TS,TS), x=ctxOf(c);
    px(x,PAL.SAND,0,0,TS,TS);
    function rnd(n){ return ((Math.sin(n*45.7)*23187.31)%1+1)%1; }
    for(let i=0;i<10;i++){ x.fillStyle = i%2?PAL.SAND_DK:PAL.CLOUD_HI; x.fillRect((rnd(i)*TS)|0,(rnd(i+7)*TS)|0,1,1); }
    SPR['sand']=c;
  }
}

/* ====== CROP SPRITES (4 stages each) ====== */
function bakeCrops(){
  for(const id in CROPS){
    const cr=CROPS[id]; SPR['crop_'+id]=[];
    for(let st=0; st<4; st++){
      const c=mkCanvas(TS,TS), x=ctxOf(c);
      if(st===0){ // sprout — two tiny green leaves
        px(x,PAL.LEAF_DK,7,11,2,3);
        px(x,PAL.LEAF,6,10,2,2); px(x,PAL.LEAF,9,10,2,2);
      } else if(st===1){ // small
        px(x,PAL.LEAF_DK,7,8,2,6);
        px(x,PAL.LEAF,5,8,2,3); px(x,PAL.LEAF,10,8,2,3);
        px(x,PAL.LEAF,6,6,4,2);
      } else if(st===2){ // mature (bushy, hint of crop color)
        px(x,PAL.LEAF_DK,6,6,5,8);
        px(x,PAL.LEAF,5,5,7,4);
        px(x,cr.color,7,9,3,3);
      } else { // harvestable — full crop, distinct per type
        if(id==='turnip'){
          px(x,PAL.LEAF,5,4,3,3); px(x,PAL.LEAF,9,4,3,3); px(x,PAL.LEAF_DK,7,5,3,3);
          px(x,cr.color,5,8,7,6); px(x,cr.accent,6,11,5,2);
          px(x,PAL.CLOUD_HI,6,9,2,1);
        } else if(id==='wheat'){
          for(let s=0;s<4;s++){ const gx=4+s*2; px(x,PAL.WOOD_DARK,gx,7,1,7); px(x,cr.color,gx-1,4,3,4); }
        } else if(id==='carrot'){
          px(x,PAL.LEAF,5,3,2,4); px(x,PAL.LEAF,8,3,2,4); px(x,PAL.LEAF,11,4,2,3);
          px(x,cr.color,6,8,5,5); px(x,PAL.ROOF_RED_DK,7,12,3,2);
          px(x,PAL.CLOUD_HI,7,9,1,2);
        } else if(id==='eggplant'){
          // green stem + long purple fruit
          px(x,PAL.LEAF_DK,7,4,2,6); px(x,PAL.LEAF,5,5,2,3); px(x,PAL.LEAF,10,5,2,3);
          px(x,cr.color,5,9,7,5); px(x,cr.accent,6,10,5,3);
          px(x,PAL.FLOWER_WHT,8,9,2,1);
        } else if(id==='potato'){
          // Lush leaves + lower half hidden tubers
          px(x,PAL.LEAF,4,4,4,4); px(x,PAL.LEAF,9,4,4,4); px(x,PAL.LEAF_DK,6,5,5,5);
          px(x,cr.color,4,10,9,5); px(x,cr.accent,5,12,7,2);
          px(x,PAL.CLOUD_HI,6,11,2,1); px(x,PAL.CLOUD_HI,10,11,2,1);
        } else if(id==='scallion'){
          // long straight tube, white at the base
          for(let i=0;i<4;i++){const gx=4+i*2; px(x,cr.color,gx,3,2,10); px(x,cr.accent,gx,10,2,3); px(x,PAL.FLOWER_WHT,gx,12,2,2);}
        } else if(id==='rice'){
          // Rice flowers are curved like wheat but thicker and pale yellow
          for(let s=0;s<3;s++){const gx=4+s*3; px(x,PAL.LEAF_DK,gx,7,1,6); px(x,cr.color,gx-1,3,3,5); px(x,cr.accent,gx,4,1,3);}
          px(x,PAL.LEAF,5,11,7,2);
        } else { // flower
          px(x,PAL.LEAF_DK,7,9,2,5);
          px(x,cr.color,5,4,7,6);
          px(x,cr.accent,7,6,3,3);
          px(x,PAL.FLOWER_WHT,8,5,1,1);
          px(x,PAL.HEART_PINK,5,4,2,2); px(x,PAL.HEART_PINK,10,4,2,2);
          px(x,PAL.HEART_PINK,5,8,2,2); px(x,PAL.HEART_PINK,10,8,2,2);
        }
      }
      SPR['crop_'+id][st]=c;
    }
  }
}

/* ====== PLAYER SPRITES (4 dir x 2 frame) ====== */
function bakePlayer(){
  // Skin: black-blue hair, navy hoodie, beige pants, light skin, blue eyes
  // Canvas 16×16, character occupies ~12×15 px, origin top-left corner
  const SK = '#f5e0c8';          // skin (warm light)
  const SK2= '#e8c9a8';          // shiny skin (cheeks/neck)
  const HR = '#2a2f45';          // black-dark blue hair
  const HR2= '#3a4060';          // highlighted hair
  const EYE= '#7ab8b2';          // light blue eyes
  const HOOD='#2d3a5c';          // dark navy hoodie
  const HOOD2='#3d4e72';         // middle hoodie
  const HOOD3='#4a5d82';         // bright/fold hoodie
  const PANT='#c9b490';          // beige pants
  const PANT2='#b8a07a';         // ball pants
  const SHOE_C='#5a4a38';        // dark brown shoes
  const OUT = PAL.OUTLINE;       // #6b5d52

  function body(c2d, dir, f){
    // === FOOT (bottom up) ===
    // step: frame 0 = stand still / step right up, frame 1 = step left up
    if(dir!==1){ // down / left / right — see the front
      // pants
      px(c2d,PANT, 5,10,3,4);  px(c2d,PANT, 8,10,3,4);
      px(c2d,PANT2,5,13,3,1);  px(c2d,PANT2,8,13,3,1);
      // Footsteps lifted
      if(f===0){ px(c2d,SHOE_C,5,14,3,2); px(c2d,SHOE_C,8,14,3,2); }
      else      { px(c2d,SHOE_C,4,14,3,2); px(c2d,SHOE_C,9,14,3,2); }
    } else { // upward — pants viewed from behind
      px(c2d,PANT2,5,10,3,4); px(c2d,PANT2,8,10,3,4);
      if(f===0){ px(c2d,SHOE_C,5,14,3,2); px(c2d,SHOE_C,8,14,3,2); }
      else      { px(c2d,SHOE_C,4,14,3,2); px(c2d,SHOE_C,9,14,3,2); }
    }

    // === BODY (hoodie) ===
    // main body
    px(c2d,HOOD, 4,6,8,4);
    px(c2d,HOOD2,5,6,6,3);       // The middle is brighter
    px(c2d,HOOD3,6,6,4,1);       // fold ngang vai
    // hoodie neck (middle zipper)
    if(dir!==1){ px(c2d,HOOD,7,6,2,1); px(c2d,SK,7,6,2,1); } // small tow line

    // === TAY ===
    // left hand + right hand (hoodie covers hands, wrist skin visible)
    if(dir===2){ // left direction — only one side visible
      if(f===0){ px(c2d,HOOD,2,7,2,3); px(c2d,SK,2,9,2,1); }
      else      { px(c2d,HOOD,2,6,2,3); px(c2d,SK,2,8,2,1); }
    } else if(dir===3){ // right direction
      if(f===0){ px(c2d,HOOD,12,7,2,3); px(c2d,SK,12,9,2,1); }
      else      { px(c2d,HOOD,12,6,2,3); px(c2d,SK,12,8,2,1); }
    } else { // down/up
      if(f===0){
        px(c2d,HOOD,3,7,2,3); px(c2d,SK,3,9,2,1);
        px(c2d,HOOD,11,7,2,3); px(c2d,SK,11,9,2,1);
      } else {
        px(c2d,HOOD,3,6,2,3); px(c2d,SK,3,8,2,1);
        px(c2d,HOOD,11,6,2,3); px(c2d,SK,11,8,2,1);
      }
    }

    // === HEAD ===
    // face/skin
    if(dir===1){ // facing up — only the hair and nape of the neck are visible
      px(c2d,HR, 4,1,8,5);
      px(c2d,HR2,5,1,6,2);       // highlight hair
      px(c2d,SK, 5,4,6,2);       // nape/ears
      px(c2d,HR, 4,5,8,2);       // neck hair
    } else { // front or ¾
      px(c2d,SK, 5,2,6,4);       // face
      px(c2d,SK2,5,5,6,1);       // Light shadow neck
      // hair
      px(c2d,HR, 4,1,8,3);       // top hair
      px(c2d,HR2,5,1,6,1);       // highlight hair strands
      px(c2d,HR, 4,2,1,2);       // left temple
      px(c2d,HR, 11,2,1,2);      // right temple
      // down hair (slightly flared)
      px(c2d,HR, 4,3,1,1); px(c2d,HR,11,3,1,1);
      // hair xoăn loe (tóc dày phồng)
      px(c2d,HR, 5,0,6,1);       // top of head
      px(c2d,HR, 4,0,1,2); px(c2d,HR,11,0,1,2);
      // eye
      if(dir===0){ // look down
        px(c2d,EYE,6,4,2,1); px(c2d,EYE,8,4,2,1);  // irises
        px(c2d,OUT,6,4,1,1); px(c2d,OUT,9,4,1,1);   // highlight
      } else if(dir===2){ // look left
        px(c2d,EYE,6,4,2,1);
        px(c2d,OUT,6,4,1,1);
      } else { // look right
        px(c2d,EYE,8,4,2,1);
        px(c2d,OUT,9,4,1,1);
      }
    }
  }

  const dirs=['down','up','left','right'];
  for(let d=0; d<4; d++){
    SPR['player_'+dirs[d]]=[];
    for(let f=0; f<2; f++){
      const c=mkCanvas(16,16), x=ctxOf(c);
      body(x,d,f);
      SPR['player_'+dirs[d]][f]=c;
    }
  }
}

/* ====== BUILDING SPRITES (baked at footprint*TS, top-down ¾) ====== */
function bakeBuildings(){
  // small ones 16x16
  // fence (single post + rails; connection drawn dynamically)
  {
    const c=mkCanvas(TS,TS), x=ctxOf(c);
    px(x,PAL.WOOD_DARK,6,4,4,11); px(x,PAL.WOOD,7,4,2,11);
    px(x,PAL.WOOD_DARK,5,3,6,2);
    SPR['b_fence']=c;
  }
  // flower bed
  {
    const c=mkCanvas(TS,TS), x=ctxOf(c);
    px(x,PAL.WOOD,1,9,14,6); px(x,PAL.WOOD_DARK,1,13,14,2);
    px(x,PAL.SOIL_TILLED,2,10,12,3);
    px(x,PAL.FLOWER_PINK,3,8,2,2); px(x,PAL.FLOWER_WHT,7,7,2,2); px(x,PAL.HEART_PINK,11,8,2,2);
    px(x,PAL.LEAF,5,9,1,2); px(x,PAL.LEAF,9,9,1,2);
    SPR['b_flowerbed']=c;
  }
  // tree (canopy visual larger; baked 16x24, anchored so trunk at bottom)
  {
    const c=mkCanvas(TS, TS+8), x=ctxOf(c);
    px(x,PAL.WOOD_DARK,7,16,3,7); px(x,PAL.WOOD,8,16,1,7);
    // canopy fluffy
    px(x,PAL.TREE_DARK,3,3,10,11);
    px(x,PAL.TREE,4,2,8,9);
    px(x,PAL.TREE,2,6,12,5);
    px(x,PAL.GRASS_LIGHT,5,3,3,2);
    px(x,PAL.TREE_DARK,4,11,9,3);
    SPR['b_treeb']=c;
  }

  // cottage red 4x3 -> 64x48
  SPR['b_cottageRed'] = bakeCottage(PAL.ROOF_RED, PAL.ROOF_RED_DK, true);
  SPR['b_cottageTeal']= bakeCottage(PAL.ROOF_TEAL, PAL.ROOF_TEALDK, false);

  // silo 2x3 -> 32x48
  {
    const W=2*TS, H=3*TS; const c=mkCanvas(W,H), x=ctxOf(c);
    px(x,PAL.SILO_GREY,6,14,W-12,H-16);
    px(x,PAL.CLOUD_SHDW,6,14,3,H-16);
    px(x,PAL.CLOUD_HI,W-9,14,2,H-16);
    for(let r=20;r<H-4;r+=6){ px(x,PAL.WOOD,6,r,W-12,1); }
    // teal dome
    px(x,PAL.ROOF_TEALDK,5,8,W-10,8);
    px(x,PAL.ROOF_TEAL,7,5,W-14,6);
    px(x,PAL.CLOUD_HI,9,5,2,2);
    px(x,PAL.OUTLINE,6,13,W-12,1);
    SPR['b_silo']=c;
  }

  // barn 5x4 -> 80x64
  SPR['b_barn']=bakeBarn();

  // windmill base 3x4 -> 48x64 (blades baked separately for rotation)
  SPR['b_windmill']=bakeWindmillBody();
  SPR['windmill_blade']=bakeWindmillBlade();
}

function bakeCottage(roof, roofDk, chimney){
  const W=4*TS, H=3*TS; const c=mkCanvas(W,H), x=ctxOf(c);
  // wall body
  px(x,PAL.CREAM_WALL,8,22,W-16,H-24);
  px(x,PAL.CLOUD_SHDW,8,22,3,H-24);
  px(x,PAL.OUTLINE,8,H-2,W-16,1);
  // roof (¾: trapezoid with depth)
  px(x,roofDk,4,12,W-8,12);
  px(x,roof,6,8,W-12,10);
  // roof dither highlight
  for(let i=8;i<W-8;i+=4){ px(x,PAL.CLOUD_HI,i,9,1,1); }
  px(x,roofDk,4,20,W-8,3);
  // door
  px(x,PAL.WOOD_DARK,W/2-4,H-14,8,12);
  px(x,PAL.WOOD,W/2-3,H-13,6,11);
  px(x,PAL.COIN_GOLD,W/2+1,H-8,1,1);
  // windows
  px(x,PAL.GLASS,14,28,6,6); px(x,PAL.OUTLINE,14,28,6,1); px(x,PAL.CLOUD_HI,15,29,2,2);
  px(x,PAL.GLASS,W-20,28,6,6); px(x,PAL.OUTLINE,W-20,28,6,1); px(x,PAL.CLOUD_HI,W-19,29,2,2);
  // chimney
  if(chimney){ px(x,PAL.WOOD_DARK,W-18,3,5,9); px(x,PAL.WOOD,W-17,3,3,9); }
  return c;
}

function bakeBarn(){
  const W=5*TS, H=4*TS; const c=mkCanvas(W,H), x=ctxOf(c);
  // body
  px(x,PAL.BARN_RED,6,28,W-12,H-30);
  px(x,PAL.ROOF_RED_DK,6,28,4,H-30);
  px(x,PAL.OUTLINE,6,H-2,W-12,1);
  // teal gambrel roof
  px(x,PAL.ROOF_TEALDK,2,16,W-4,14);
  px(x,PAL.ROOF_TEAL,8,8,W-16,12);
  px(x,PAL.ROOF_TEAL,4,16,W-8,6);
  for(let i=10;i<W-10;i+=4){ px(x,PAL.CLOUD_HI,i,10,1,1); }
  px(x,PAL.ROOF_TEALDK,2,26,W-4,4);
  // big X door
  const dx=W/2-12, dy=H-26, dw=24, dh=24;
  px(x,PAL.CREAM_WALL,dx,dy,dw,dh);
  px(x,PAL.WOOD_DARK,dx,dy,dw,2); px(x,PAL.WOOD_DARK,dx,dy+dh-2,dw,2);
  px(x,PAL.WOOD_DARK,dx,dy,2,dh); px(x,PAL.WOOD_DARK,dx+dw-2,dy,2,dh);
  px(x,PAL.WOOD_DARK,dx+dw/2-1,dy,2,dh);
  // X strokes
  x.strokeStyle=PAL.WOOD_DARK; x.lineWidth=2;
  x.beginPath(); x.moveTo(dx+1,dy+1); x.lineTo(dx+dw/2-1,dy+dh-1); x.stroke();
  x.beginPath(); x.moveTo(dx+dw/2-1,dy+1); x.lineTo(dx+1,dy+dh-1); x.stroke();
  x.beginPath(); x.moveTo(dx+dw-1,dy+1); x.lineTo(dx+dw/2+1,dy+dh-1); x.stroke();
  x.beginPath(); x.moveTo(dx+dw/2+1,dy+1); x.lineTo(dx+dw-1,dy+dh-1); x.stroke();
  // hayloft window
  px(x,PAL.WOOD_DARK,W/2-4,12,8,6); px(x,PAL.CLOUD_HI,W/2-3,13,2,2);
  return c;
}

function bakeWindmillBody(){
  const W=3*TS, H=4*TS; const c=mkCanvas(W,H), x=ctxOf(c);
  // tapering tower
  for(let yy=20; yy<H-2; yy++){
    const t = (yy-20)/(H-22);
    const halfTop=8, halfBot=18;
    const half = halfTop + (halfBot-halfTop)*t;
    px(x,PAL.WINDMILL, W/2-half, yy, half*2, 1);
  }
  px(x,PAL.CLOUD_SHDW, W/2-16, H-22, 4, 22);
  px(x,PAL.CLOUD_HI, W/2+10, H-22, 2, 22);
  // door + window
  px(x,PAL.WOOD_DARK,W/2-4,H-16,8,14); px(x,PAL.WOOD,W/2-3,H-15,6,13);
  px(x,PAL.GLASS,W/2-3,24,6,6); px(x,PAL.OUTLINE,W/2-3,24,6,1);
  // brown cap
  px(x,PAL.WOOD_DARK,W/2-12,8,24,12);
  px(x,PAL.WOOD,W/2-10,6,20,8);
  px(x,PAL.CLOUD_HI,W/2-6,7,3,1);
  return c;
}
function bakeWindmillBlade(){
  // baked 40x40 cross of 4 blades, rotated at draw time
  const S=40; const c=mkCanvas(S,S), x=ctxOf(c);
  const cx=S/2, cy=S/2;
  function blade(ang){
    x.save(); x.translate(cx,cy); x.rotate(ang);
    px(x,PAL.WOOD_DARK,-1,-18,3,18);
    px(x,PAL.CREAM_WALL,1,-17,6,15);
    px(x,PAL.CLOUD_HI,2,-16,2,12);
    x.restore();
  }
  for(let i=0;i<4;i++) blade(i*Math.PI/2);
  px(x,PAL.WOOD_DARK,cx-2,cy-2,4,4);
  return c;
}

/* ====== PET SPRITES ====== */
function bakePets(){
  // each: walk[2], plus sleep frame; small ~12px
  // CHICKEN
  bakePet('chicken', (x,f,sleep)=>{
    const B=PAL.CLOUD_HI, W2=PAL.CLOUD_SHDW, beak=PAL.CARROT_ORG, comb=PAL.ROOF_RED;
    px(x,B,4,6,8,6); px(x,W2,4,10,8,2);
    px(x,B,9,3,4,4); // head
    px(x,comb,10,1,3,2); // comb
    px(x,beak,12,5,2,1); // beak
    px(x,PAL.OUTLINE,11,4,1,1); // eye
    if(!sleep){ px(x,beak,5+(f?0:1),12,2,2); px(x,beak,8-(f?0:1),12,2,2); }
    else { px(x,PAL.OUTLINE,11,4,2,1); } // closed eye line
  });
  // BUNNY
  bakePet('bunny', (x,f,sleep)=>{
    const B=PAL.CLOUD_HI, S2=PAL.CLOUD_SHDW, pink=PAL.FLOWER_PINK;
    px(x,B,4,7,8,5); px(x,S2,4,10,8,2);
    px(x,B,8,4,4,5); // head
    px(x,B,7,1,2,4); px(x,B,10,1,2,4); // ears
    px(x,pink,7,2,1,2); px(x,pink,11,2,1,2);
    px(x,PAL.OUTLINE,10,6,1,1);
    px(x,PAL.CLOUD_HI,3,8,2,2); // tail puff
    if(!sleep){ px(x,B,5,12,2,1+(f?1:0)); px(x,B,8,12,2,1+(f?0:1)); }
    else { px(x,PAL.OUTLINE,9,6,2,1); }
  });
  // CAT
  bakePet('cat', (x,f,sleep)=>{
    const B='#cbb9a6', S2='#b09a82', E=PAL.LEAF_DK;
    px(x,B,4,6,8,6); px(x,S2,4,10,8,2);
    px(x,B,8,4,4,4); // head
    px(x,B,8,2,1,2); px(x,B,11,2,1,2); // ears
    px(x,B,3,7,2,2); // tail base
    px(x,B,1,5,2,3); // tail up
    if(!sleep){ px(x,E,9,6,1,1); px(x,PAL.OUTLINE,11,6,1,1); }
    else { px(x,PAL.OUTLINE,9,6,3,1); }
    if(!sleep){ px(x,B,5,12,2,1); px(x,B,8,12,2,1); }
  });
  // DOG
  bakePet('dog', (x,f,sleep)=>{
    const B=PAL.WOOD, S2=PAL.WOOD_DARK;
    px(x,B,4,6,8,6); px(x,S2,4,10,8,2);
    px(x,B,8,4,4,5); // head
    px(x,S2,7,3,2,4); // floppy ear
    px(x,PAL.OUTLINE,10,6,1,1);
    px(x,PAL.OUTLINE,11,8,1,1); // nose
    // tail wag
    px(x,B,2,5+(f?0:2),2,3);
    if(!sleep){ px(x,B,5,12,2,1); px(x,B,8,12,2,1); }
    else { px(x,PAL.OUTLINE,9,6,2,1); }
  });
}
function bakePet(id, drawFn){
  SPR['pet_'+id]=[];
  for(let f=0; f<2; f++){ const c=mkCanvas(TS,TS), x=ctxOf(c); drawFn(x,f,false); SPR['pet_'+id][f]=c; }
  const cs=mkCanvas(TS,TS), xs=ctxOf(cs); drawFn(xs,0,true); SPR['pet_'+id+'_sleep']=cs;
}

/* ====== ICONS (hotbar / shop) ====== */
function bakeIcons(){
  // hoe
  { const c=mkCanvas(TS,TS), x=ctxOf(c);
    px(x,PAL.WOOD,9,3,2,9); px(x,PAL.WOOD_DARK,9,3,1,9);
    px(x,PAL.SILO_GREY,4,3,6,3); px(x,PAL.CLOUD_HI,5,4,3,1);
    SPR['ic_hoe']=c; }
  // watering can
  { const c=mkCanvas(TS,TS), x=ctxOf(c);
    px(x,PAL.ROOF_TEAL,4,7,8,6); px(x,PAL.ROOF_TEALDK,4,11,8,2);
    px(x,PAL.ROOF_TEAL,3,5,3,3); // handle
    px(x,PAL.ROOF_TEALDK,11,6,3,1); // spout
    px(x,PAL.WATER_PALE,12,5,1,2);
    SPR['ic_can']=c; }
  // pet food (bowl + kibble)
  { const c=mkCanvas(TS,TS), x=ctxOf(c);
    px(x,PAL.ROOF_RED,3,9,10,4); px(x,PAL.ROOF_RED_DK,3,12,10,1);
    px(x,PAL.WOOD_DARK,5,7,2,2); px(x,PAL.WOOD,8,6,2,2); px(x,PAL.WOOD_DARK,10,7,2,2);
    SPR['ic_petfood']=c; }
  // seeds (per crop) — little pouch with crop color
  for(const id in CROPS){
    const cr=CROPS[id]; const c=mkCanvas(TS,TS), x=ctxOf(c);
    px(x,PAL.WOOD,4,6,8,8); px(x,PAL.WOOD_DARK,4,12,8,2);
    px(x,PAL.CREAM_WALL,5,4,6,3);
    px(x,cr.color,6,8,2,2); px(x,cr.accent,9,9,2,2); px(x,cr.color,7,11,2,2);
    SPR['ic_seed_'+id]=c;
  }
  // harvested crop icons (reuse final stage scaled)
  for(const id in CROPS){ SPR['ic_crop_'+id]=SPR['crop_'+id][3]; }
  // treeseed icons — small sapling with per-kind color
  const TREE_COLORS = {tree:PAL.TREE, pine:PAL.PINE, fruit:PAL.BLOSSOM, willow:PAL.FERN, bush:PAL.BUSH};
  const TREE_DK     = {tree:PAL.TREE_DARK, pine:PAL.PINE_DK, fruit:PAL.FLOWER_PINK, willow:PAL.FERN_DK, bush:PAL.BUSH_DK};
  for(const id of ['tree','pine','fruit','willow','bush']){
    const col=TREE_COLORS[id], dk=TREE_DK[id];
    const c=mkCanvas(TS,TS), x=ctxOf(c);
    // small pot base
    px(x,PAL.SOIL_TILLED,5,11,6,4); px(x,PAL.SOIL_WET,5,13,6,2);
    // tiny sapling stem + leaves
    px(x,PAL.STUMP,7,8,2,4);
    px(x,col,5,4,7,5); px(x,dk,6,5,5,3);
    px(x,PAL.CLOUD_HI,7,5,1,1);
    SPR['ic_treeseed_'+id]=c;
  }
  // egg
  { const c=mkCanvas(TS,TS), x=ctxOf(c);
    px(x,PAL.CLOUD_HI,5,4,6,9); px(x,PAL.CLOUD_SHDW,5,11,6,2);
    px(x,PAL.FLOWER_WHT,6,5,2,2);
    SPR['ic_egg']=c; }
  // found flower (sellable)
  { const c=mkCanvas(TS,TS), x=ctxOf(c);
    px(x,PAL.LEAF_DK,7,9,2,5);
    px(x,PAL.HEART_PINK,5,4,7,6); px(x,PAL.FLOWER_WHT,7,6,3,3);
    SPR['ic_foundflower']=c; }
  // coin
  { const c=mkCanvas(TS,TS), x=ctxOf(c);
    px(x,PAL.WOOD_DARK,5,4,6,8); px(x,PAL.COIN_GOLD,5,4,6,8);
    px(x,PAL.CLOUD_HI,6,5,2,2); px(x,PAL.WOOD,7,7,2,3);
    SPR['ic_coin']=c; }
  // build icons reuse building sprites (scaled in dom)
  SPR['ic_fence']=SPR['b_fence'];
  SPR['ic_path']=SPR['path'];
  SPR['ic_flowerbed']=SPR['b_flowerbed'];
  SPR['ic_treeb']=SPR['b_treeb'];
  SPR['ic_cottageRed']=SPR['b_cottageRed'];
  SPR['ic_cottageTeal']=SPR['b_cottageTeal'];
  SPR['ic_silo']=SPR['b_silo'];
  SPR['ic_barn']=SPR['b_barn'];
  SPR['ic_windmill']=SPR['b_windmill'];
  // pet icons
  for(const id in PETS){ SPR['ic_pet_'+id]=SPR['pet_'+id][0]; }
  // demolish (hammer)
  { const c=mkCanvas(TS,TS), x=ctxOf(c);
    px(x,PAL.WOOD,7,6,2,8); px(x,PAL.WOOD_DARK,7,6,1,8);
    px(x,PAL.SILO_GREY,4,3,8,4); px(x,PAL.CLOUD_SHDW,4,5,8,2);
    SPR['ic_demolish']=c; }
  // wood (horizontal log)
  { const c=mkCanvas(TS,TS), x=ctxOf(c);
    px(x,PAL.WOOD_DARK,2,6,12,4);
    px(x,PAL.WOOD,3,6,10,3);
    px(x,PAL.STUMP,2,6,2,4); px(x,PAL.STUMP,12,6,2,4);
    px(x,PAL.CLOUD_HI,4,7,3,1);
    // wood grain
    px(x,PAL.WOOD_DARK,6,8,6,1);
    SPR['ic_wood']=c; }
  // shopping bag
  { const c=mkCanvas(TS,TS), x=ctxOf(c);
    px(x,PAL.WOOD,5,7,6,8); px(x,PAL.WOOD_DARK,5,13,6,2);
    px(x,PAL.WOOD,4,8,1,6); px(x,PAL.WOOD,11,8,1,6);
    px(x,PAL.CREAM_WALL,6,4,4,4);
    px(x,PAL.WOOD_DARK,6,4,1,4); px(x,PAL.WOOD_DARK,9,4,1,4);
    px(x,PAL.COIN_GOLD,7,9,2,2);
    SPR['ic_bag']=c; }
  // ax (axe) — used when cutting down trees
  { const c=mkCanvas(TS,TS), x=ctxOf(c);
    px(x,PAL.WOOD,8,5,2,10); px(x,PAL.WOOD_DARK,8,5,1,10);
    px(x,PAL.SILO_GREY,4,3,7,6); px(x,PAL.ROCK_HI,5,4,4,3);
    px(x,PAL.ROCK_DK,4,7,7,2);
    SPR['ic_axe']=c; }
}

/* ====== NATURE PROP SPRITES (rock, bush, cattail, lily) ====== */
function bakeNature(){
  // rock — rounded grey boulder (anchored at tile bottom)
  {
    const c=mkCanvas(TS,TS), x=ctxOf(c);
    px(x,PAL.ROCK_DK,3,9,10,5);
    px(x,PAL.ROCK,4,6,8,6);
    px(x,PAL.ROCK,5,5,5,3);
    px(x,PAL.ROCK_HI,6,6,3,1);
    px(x,PAL.ROCK_DK,4,13,9,1);
    SPR['n_rock']=c;
  }
  // small rock / pebble cluster
  {
    const c=mkCanvas(TS,TS), x=ctxOf(c);
    px(x,PAL.ROCK_DK,4,10,4,3); px(x,PAL.ROCK,4,9,4,2); px(x,PAL.ROCK_HI,5,9,1,1);
    px(x,PAL.ROCK_DK,9,11,3,2); px(x,PAL.ROCK,9,10,3,2);
    SPR['n_pebble']=c;
  }
  // bush — round leafy shrub
  {
    const c=mkCanvas(TS,TS), x=ctxOf(c);
    px(x,PAL.BUSH_DK,3,6,10,8);
    px(x,PAL.BUSH,4,5,8,6);
    px(x,PAL.BUSH,2,8,12,4);
    px(x,PAL.GRASS_LIGHT,5,6,3,1);
    px(x,PAL.FLOWER_PINK,5,8,1,1); px(x,PAL.FLOWER_WHT,10,9,1,1); // tiny berries/buds
    SPR['n_bush']=c;
  }
  // cattail — reeds by the water (non-blocking)
  {
    const c=mkCanvas(TS,TS), x=ctxOf(c);
    px(x,PAL.LEAF_DK,5,4,1,10); px(x,PAL.LEAF,8,2,1,12); px(x,PAL.LEAF_DK,11,5,1,9);
    px(x,PAL.CATTAIL,7,3,3,4); // brown head on middle reed
    px(x,PAL.WOOD_DARK,8,3,1,4);
    SPR['n_cattail']=c;
  }
  // lily pad (sits on water, non-blocking)
  {
    const c=mkCanvas(TS,TS), x=ctxOf(c);
    px(x,PAL.LILY,4,7,8,4); px(x,PAL.BUSH_DK,4,10,8,1);
    px(x,PAL.WATER_DEEP,7,7,2,1); // notch
    px(x,PAL.FLOWER_WHT,9,6,2,2); px(x,PAL.FLOWER_PINK,9,7,1,1);
    SPR['n_lily']=c;
  }
  // pine / conifer — tall, anchored bottom (16x24)
  {
    const c=mkCanvas(TS,TS+8), x=ctxOf(c);
    px(x,PAL.STUMP,7,19,3,5); px(x,PAL.STUMP_DK,7,19,1,5);
    // layered triangles
    px(x,PAL.PINE_DK,3,13,10,6); px(x,PAL.PINE,4,12,8,5);
    px(x,PAL.PINE_DK,4,8,8,5);   px(x,PAL.PINE,5,7,6,4);
    px(x,PAL.PINE_DK,5,3,6,5);   px(x,PAL.PINE,6,2,4,4);
    px(x,PAL.CLOUD_HI,7,3,1,1);
    SPR['n_pine']=c;
  }
  // fruit / blossom tree — round canopy with pink blossoms (16x24)
  {
    const c=mkCanvas(TS,TS+8), x=ctxOf(c);
    px(x,PAL.STUMP_DK,7,16,3,8); px(x,PAL.STUMP,8,16,1,8);
    px(x,PAL.TREE_DARK,3,3,10,11); px(x,PAL.TREE,4,2,8,9); px(x,PAL.TREE,2,6,12,5);
    px(x,PAL.BLOSSOM,4,4,2,2); px(x,PAL.BLOSSOM,9,3,2,2); px(x,PAL.BLOSSOM,6,8,2,2);
    px(x,PAL.BLOSSOM,11,7,2,2); px(x,PAL.FLOWER_WHT,5,5,1,1); px(x,PAL.FLOWER_WHT,10,4,1,1);
    SPR['n_fruit']=c;
  }
  // willow — drooping rounded crown (16x24)
  {
    const c=mkCanvas(TS,TS+8), x=ctxOf(c);
    px(x,PAL.STUMP_DK,7,17,3,7); px(x,PAL.STUMP,8,17,1,7);
    px(x,PAL.TREE_DARK,3,3,10,8); px(x,PAL.TREE,4,2,8,6);
    // drooping strands
    for(let i=0;i<5;i++){ const dx=3+i*2; px(x,PAL.TREE_DARK,dx,10,1,7); px(x,PAL.TREE,dx,10,1,4); }
    px(x,PAL.GRASS_LIGHT,5,3,3,1);
    SPR['n_willow']=c;
  }
  // tree stump (flat-ish, blocking) 16x16
  {
    const c=mkCanvas(TS,TS), x=ctxOf(c);
    px(x,PAL.STUMP_DK,4,8,8,6); px(x,PAL.STUMP,4,7,8,4);
    px(x,PAL.STUMP_DK,6,8,4,2); px(x,PAL.CLOUD_HI,5,7,1,1);
    SPR['n_stump']=c;
  }
  // fern — feathery fronds (non-blocking) 16x16
  {
    const c=mkCanvas(TS,TS), x=ctxOf(c);
    for(let i=0;i<3;i++){ const bx=4+i*4; px(x,PAL.FERN_DK,bx,5,1,9);
      px(x,PAL.FERN,bx-1,7,1,1); px(x,PAL.FERN,bx+1,9,1,1); px(x,PAL.FERN,bx-1,11,1,1); px(x,PAL.FERN,bx+1,12,1,1); }
    SPR['n_fern']=c;
  }
  // mushroom cluster (non-blocking) 16x16
  {
    const c=mkCanvas(TS,TS), x=ctxOf(c);
    px(x,PAL.MUSH_STEM,5,9,2,4); px(x,PAL.MUSH_CAP,3,7,6,3); px(x,PAL.FLOWER_WHT,4,7,1,1); px(x,PAL.FLOWER_WHT,7,8,1,1);
    px(x,PAL.MUSH_STEM,10,11,2,3); px(x,PAL.MUSH_CAP,9,9,4,3); px(x,PAL.FLOWER_WHT,10,9,1,1);
    SPR['n_mushroom']=c;
  }
  // tall grass tuft (non-blocking) 16x16
  {
    const c=mkCanvas(TS,TS), x=ctxOf(c);
    px(x,PAL.GRASS_DARK,4,6,1,9); px(x,PAL.GRASS_DARK,6,4,1,11); px(x,PAL.GRASS_DARK,8,5,1,10);
    px(x,PAL.GRASS_LIGHT,7,4,1,4); px(x,PAL.GRASS_DARK,10,6,1,9); px(x,PAL.GRASS_LIGHT,11,7,1,7);
    SPR['n_tallgrass']=c;
  }
  // clover patch (non-blocking) 16x16
  {
    const c=mkCanvas(TS,TS), x=ctxOf(c);
    for(const [cx,cy] of [[5,9],[9,7],[7,11],[11,10]]){ px(x,PAL.CLOVER,cx,cy,2,2); px(x,PAL.BUSH_DK,cx,cy+2,1,1); }
    px(x,PAL.FLOWER_WHT,9,7,1,1);
    SPR['n_clover']=c;
  }
}

function bakeAll(){
  bakeTiles(); bakeCrops(); bakePlayer(); bakeBuildings(); bakePets(); bakeNature(); bakeIcons();
}

/* ============================ AUDIO (WebAudio — everything synthesized) ============================ */
const Audio = {
  ctx:null, muted:false, master:null, _noise:null, ambient:null,
  init(){
    try{ this.ctx = new (window.AudioContext||window.webkitAudioContext)(); }catch(e){ this.ctx=null; return; }
    this.master = this.ctx.createGain();
    this.master.gain.value = this.muted?0:1;
    this.master.connect(this.ctx.destination);
  },
  TRACKS:[
    {src:'Music/Mùa Lúa Non (2).mp3',    label:'Mùa Lúa Non'},
    {src:'Music/Sunlit Parcel Street.mp3', label:'Sunlit Parcel Street'},
    {src:'Music/Sunlit Parcel Street (1).mp3', label:'Sunlit Parcel St. 2'}
  ],
  trackIdx:0,
  setMuted(m){
    this.muted=m;
    if(this.master) this.master.gain.value = m?0:1;
    const bg=document.getElementById('bgMusic');
    if(bg){ bg.volume=m?0:0.45; }
    const btn=document.getElementById('muteBtn');
    if(btn) btn.textContent=m?'🔇':'🔊';
  },
  startBgMusic(){
    const bg=document.getElementById('bgMusic');
    if(!bg) return;
    bg.loop=false;
    bg.volume=this.muted?0:0.45;
    if(!bg._pasvAutoNext){
      bg._pasvAutoNext=true;
      bg.addEventListener('ended',()=>Audio.playTrack(Audio.trackIdx+1));
    }
    bg.play().catch(()=>{});
  },
  playTrack(idx){
    this.trackIdx=((idx%this.TRACKS.length)+this.TRACKS.length)%this.TRACKS.length;
    const t=this.TRACKS[this.trackIdx];
    const bg=document.getElementById('bgMusic');
    if(!bg) return;
    bg.src=t.src; bg.volume=this.muted?0:0.45;
    bg.play().catch(()=>{});
    const lbl=document.getElementById('trackName');
    if(lbl) lbl.textContent='♪ '+t.label;
  },
  // cached looping white-noise buffer (2 s)
  noise(){
    if(this._noise) return this._noise;
    const n=this.ctx.sampleRate*2, b=this.ctx.createBuffer(1,n,this.ctx.sampleRate), d=b.getChannelData(0);
    for(let i=0;i<n;i++) d[i]=Math.random()*2-1;
    this._noise=b; return b;
  },
  blip(freq, dur=0.08, type='sine', vol=0.12){
    if(this.muted || !this.ctx) return;
    if(this.ctx.state==='suspended') this.ctx.resume();
    const o=this.ctx.createOscillator(), g=this.ctx.createGain();
    o.type=type; o.frequency.value=freq;
    g.gain.setValueAtTime(vol, this.ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, this.ctx.currentTime+dur);
    o.connect(g); g.connect(this.master||this.ctx.destination);
    o.start(); o.stop(this.ctx.currentTime+dur);
  },
  // short pitch-glide tone (for pets / chirps)
  glide(f0, f1, dur, type='sine', vol=0.1){
    if(this.muted || !this.ctx) return;
    const t=this.ctx.currentTime, o=this.ctx.createOscillator(), g=this.ctx.createGain();
    o.type=type; o.frequency.setValueAtTime(f0,t); o.frequency.exponentialRampToValueAtTime(Math.max(20,f1),t+dur);
    g.gain.setValueAtTime(vol,t); g.gain.exponentialRampToValueAtTime(0.0001,t+dur);
    o.connect(g); g.connect(this.master); o.start(); o.stop(t+dur);
  },
  // filtered noise burst (footsteps, water splashes)
  noiseBurst(dur, freq, q, vol, type='bandpass'){
    if(this.muted || !this.ctx) return;
    const t=this.ctx.currentTime, src=this.ctx.createBufferSource(); src.buffer=this.noise();
    const f=this.ctx.createBiquadFilter(); f.type=type; f.frequency.value=freq; if(f.Q) f.Q.value=q;
    const g=this.ctx.createGain(); g.gain.setValueAtTime(vol,t); g.gain.exponentialRampToValueAtTime(0.0001,t+dur);
    src.connect(f); f.connect(g); g.connect(this.master); src.start(); src.stop(t+dur);
  },
  plant(){ this.blip(420,0.09,'sine'); this.noiseBurst(0.12,900,1,0.05); },
  water(){ this.blip(620,0.06,'triangle',0.07); this.noiseBurst(0.18,1400,0.7,0.04,'lowpass'); },
  harvest(){ this.blip(660,0.08,'square',0.07); setTimeout(()=>this.blip(880,0.08,'square',0.07),70); },
  coin(){ this.blip(880,0.06,'square',0.08); setTimeout(()=>this.blip(1180,0.07,'square',0.07),55); },
  heart(){ this.blip(720,0.1,'sine',0.1); setTimeout(()=>this.blip(960,0.1,'sine',0.08),80); },
  place(){ this.blip(150,0.13,'triangle',0.12); this.noiseBurst(0.16,400,0.8,0.08,'lowpass'); }, // wood "thump"
  step(){ this.noiseBurst(0.06,520,0.9,0.035); }, // soft footstep
  err(){ this.blip(160,0.12,'sawtooth',0.06); },
  // pet voices by species
  pet(species){
    if(species==='cat') this.glide(700,420,0.35,'sine',0.09);
    else if(species==='dog'){ this.blip(280,0.08,'square',0.1); setTimeout(()=>this.blip(230,0.1,'square',0.09),90); }
    else if(species==='chicken'){ this.blip(900,0.05,'triangle',0.08); setTimeout(()=>this.blip(760,0.06,'triangle',0.07),70); }
    else if(species==='bunny') this.glide(1100,1500,0.1,'sine',0.06);
  },
  chop(){ this.noiseBurst(0.09,300,1.2,0.18,'lowpass'); this.blip(180,0.08,'sawtooth',0.07); },
  cricket(){ const f=3800+Math.random()*400; this.blip(f,0.02,'square',0.025); setTimeout(()=>this.blip(f,0.02,'square',0.025),45); },
  bird(){ const f=1700+Math.random()*500; this.glide(f,f*1.4,0.12,'sine',0.05); },
  // ----- continuous ambient: stream + wind, proximity-driven -----
  startAmbient(){
    if(!this.ctx || this.ambient) return;
    const t=this.ctx.currentTime;
    // stream (bandpass noise)
    const wSrc=this.ctx.createBufferSource(); wSrc.buffer=this.noise(); wSrc.loop=true;
    const wFilt=this.ctx.createBiquadFilter(); wFilt.type='bandpass'; wFilt.frequency.value=850; wFilt.Q.value=0.5;
    const wGain=this.ctx.createGain(); wGain.gain.value=0;
    wSrc.connect(wFilt); wFilt.connect(wGain); wGain.connect(this.master); wSrc.start();
    // wind (low lowpass noise, slow swell)
    const aSrc=this.ctx.createBufferSource(); aSrc.buffer=this.noise(); aSrc.loop=true;
    const aFilt=this.ctx.createBiquadFilter(); aFilt.type='lowpass'; aFilt.frequency.value=320;
    const aGain=this.ctx.createGain(); aGain.gain.value=0.012;
    const lfo=this.ctx.createOscillator(); lfo.frequency.value=0.07; const lfoG=this.ctx.createGain(); lfoG.gain.value=0.01;
    lfo.connect(lfoG); lfoG.connect(aGain.gain);
    aSrc.connect(aFilt); aFilt.connect(aGain); aGain.connect(this.master); aSrc.start(); lfo.start();
    this.ambient={ wGain };
  },
  // call each frame: target water volume by proximity (0..1)
  updateWater(prox){
    if(!this.ambient) return;
    const g=this.ambient.wGain.gain, target=prox*0.05;
    g.setTargetAtTime(this.muted?0:target, this.ctx.currentTime, 0.4);
  }
};

/* ============================ INPUT ============================ */
const Input = {
  keys:{}, mouseX:0, mouseY:0, mouseTile:{x:0,y:0}, clicked:false, mouseDown:false,
  joy:{active:false, dx:0, dy:0}, touchAct:false
};
window.addEventListener('keydown', e=>{
  if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight',' '].includes(e.key)) e.preventDefault();
  Input.keys[e.key.toLowerCase()] = true;
  handleKeyDown(e);
});
window.addEventListener('keyup', e=>{
  Input.keys[e.key.toLowerCase()] = false;
  // Release E → stop cutting trees
  if((e.key.toLowerCase()==='e'||e.key===' ') && Player.chopping){
    Player.chopping=false; Game.chopTarget=null;
  }
});
// Clear all held movement input — prevents "stuck key / stuck joystick" drift
// when the window loses focus, a menu opens, or a touch is interrupted.
function clearMovement(){
  Input.keys={};
  Input.joy.active=false; Input.joy.dx=0; Input.joy.dy=0;
  const nub=document.getElementById('joyNub'); if(nub){ nub.style.left='31px'; nub.style.top='31px'; }
}
window.addEventListener('blur', clearMovement);
// visibilitychange is processed at the end of the file (saveGame + clearMovement at the same time)

/* ============================ WORLD ============================ */
const World = {
  // per-tile data
  grass:[],     // variant index 0..2
  flower:[],    // -1 none, else flower sprite idx
  soil:[],      // 0 none, 1 tilled, 2 wet
  crop:[],      // null or {id, stage, timer, wateredThisStage, bob}
  occ:[],       // building occupancy: building id index in buildings[] or -1
  terrain:[],   // 0 grass, 1 water, 2 sand (walkable bank/ford)
  natBlock:[],  // true = natural blocker (rock / tree / bush)
  scenery:[],   // pre-placed nature props {kind, tx, ty}
  sceneryMap:{},// 'tx,ty' -> kind (fast lookup for collision)
  init(){
    this.scenery=[]; this.sceneryMap={};
    for(let y=0;y<MAPH;y++){
      this.grass[y]=[]; this.flower[y]=[]; this.soil[y]=[]; this.crop[y]=[]; this.occ[y]=[];
      this.terrain[y]=[]; this.natBlock[y]=[];
      for(let x=0;x<MAPW;x++){
        const r = rnd2(x*7+y*13);
        this.grass[y][x] = r<0.6?0 : (r<0.85?1:2);
        this.flower[y][x] = (rnd2(x*31+y*17)<0.06) ? (rnd2(x*5+y*3)*4|0) : -1;
        this.soil[y][x]=0; this.crop[y][x]=null; this.occ[y][x]=-1;
        this.terrain[y][x]=0; this.natBlock[y][x]=false;
      }
    }
  },
  inBounds(x,y){ return x>=0&&y>=0&&x<MAPW&&y<MAPH; },
};
function rnd2(n){ return ((Math.sin(n*78.233)*43758.5453)%1+1)%1; }

/* ============================ GAME STATE ============================ */
const Game = {
  day:1, dayTimer:0,
  buildings:[],     // {id, tx, ty, fp:[w,h], anim?, buildStage, buildTimer, woodUsed}
  pets:[],          // Pet instances
  inventory:{},     // harvested goods (legacy, use Bag instead)
  windmillTimer:0,
  // build mode
  buildMode:false, buildSel:null, demolishMode:false,
  // tutorial
  tutIndex:0, tutDone:[],
  // misc
  butterflyTimer:0,
  // cut down trees
  chopTarget:null,  // {scIdx, timer, maxTime}
  // Temporary stumps after cutting
  deadStumps:[],    // [{tx,ty,timer}]
  // plants growing from seeds
  growingTrees:[]   // [{tx,ty,kind,timer,maxTime}]
};

/* ============================ BAG (STORAGE BAG) ============================ */
const BAG_SIZE = 30;
const Bag = {
  slots: [],   // [{type, id, count, icon, name}] or null
  open: false,
  init(){
    this.slots = new Array(BAG_SIZE).fill(null);
  },
  // add item to bag, return unaddable balance
  add(type, id, count=1, name='', icon=''){
    // Stack on slots of the same type first
    for(const s of this.slots){
      if(s && s.type===type && s.id===id){ s.count+=count; return 0; }
    }
    // empty slot
    for(let i=0;i<this.slots.length;i++){
      if(!this.slots[i]){ this.slots[i]={type,id,count,name,icon}; return 0; }
    }
    return count; // bag full
  },
  remove(idx, n=1){
    const s=this.slots[idx]; if(!s) return;
    s.count-=n;
    if(s.count<=0) this.slots[idx]=null;
  },
  count(type, id){
    let total=0;
    for(const s of this.slots){ if(s&&s.type===type&&s.id===id) total+=s.count; }
    return total;
  },
  spend(type, id, n){
    let need=n;
    for(let i=0;i<this.slots.length&&need>0;i++){
      const s=this.slots[i]; if(!s||s.type!==type||s.id!==id) continue;
      const take=Math.min(s.count,need); s.count-=take; need-=take;
      if(s.count<=0) this.slots[i]=null;
    }
    return need===0;
  }
};

/* ---- Player ---- */
const Player = {
  x: 30*TS, y: 24*TS, w:10, h:12,
  dir:'down', frame:0, animTimer:0, moving:false, chopping:false,
  hotbar:[],
  sel:0,
  init(){
    this.hotbar = [
      {type:'tool', id:'hoe', tool:'hoe', icon:'ic_hoe', name:STRINGS.hoe},
      {type:'tool', id:'can', tool:'can', icon:'ic_can', name:STRINGS.can},
      {type:'empty'},{type:'empty'},{type:'empty'},
      {type:'empty'},{type:'empty'},{type:'empty'},{type:'empty'}
    ];
    this.sel=0;
    this.chopping=false;
  },
  tileX(){ return Math.floor((this.x)/TS); },
  tileY(){ return Math.floor((this.y)/TS); },
  // faced tile (one in front)
  facedTile(){
    let tx=this.tileX(), ty=this.tileY();
    if(this.dir==='up') ty-=1;
    else if(this.dir==='down') ty+=1;
    else if(this.dir==='left') tx-=1;
    else if(this.dir==='right') tx+=1;
    return {x:tx, y:ty};
  }
};

/* ---- Pet class ---- */
class Pet {
  constructor(species, name, tx, ty){
    this.species=species; this.name=name;
    this.x=tx*TS+TS/2; this.y=ty*TS+TS/2;
    this.hunger=100; this.happy=80;
    this.state='idle'; this.stateTimer=rnd()*2;
    this.frame=0; this.animTimer=0;
    this.tx=this.x; this.ty=this.y; // wander target
    this.eggTimer=0; this.findTimer=0; this.petCd=0; this.idleTime=0;
    this.dir=1; this.bubbleTimer=0;
  }
}
function rnd(){ return Math.random(); }

/* legacy stubs — inventory moved to Bag */
function addInv(key,n=1){ Bag.add('misc',key,n,key,'ic_coin'); }

/* ============================ PARTICLES & FLOATIES ============================ */
const particles=[]; // {x,y,vx,vy,life,max,color,size,kind}
function spawnParticle(x,y,kind){
  if(kind==='water'){ for(let i=0;i<5;i++) particles.push({x,y,vx:(rnd()-0.5)*30,vy:-rnd()*30-10,life:0.5,max:0.5,color:PAL.WATER_PALE,size:1.5,kind:'drop'}); }
  else if(kind==='sparkle'){ for(let i=0;i<7;i++) particles.push({x,y,vx:(rnd()-0.5)*40,vy:-rnd()*40-10,life:0.7,max:0.7,color:rnd()<0.5?PAL.CLOUD_HI:PAL.WHEAT_GOLD,size:1.5,kind:'star'}); }
  else if(kind==='heart'){ for(let i=0;i<5;i++) particles.push({x,y,vx:(rnd()-0.5)*20,vy:-rnd()*30-15,life:0.9,max:0.9,color:PAL.HEART_PINK,size:2,kind:'heart'}); }
  else if(kind==='smoke'){ particles.push({x,y,vx:(rnd()-0.5)*6,vy:-12,life:2.2,max:2.2,color:PAL.CLOUD_SHDW,size:2,kind:'smoke'}); }
  else if(kind==='pop'){ for(let i=0;i<8;i++){ const a=i/8*Math.PI*2; particles.push({x,y,vx:Math.cos(a)*30,vy:Math.sin(a)*30,life:0.4,max:0.4,color:PAL.CLOUD_HI,size:1.5,kind:'star'}); } }
}
function updateParticles(dt){
  for(let i=particles.length-1;i>=0;i--){
    const p=particles[i]; p.life-=dt;
    p.x+=p.vx*dt; p.y+=p.vy*dt;
    if(p.kind!=='smoke') p.vy+=60*dt; else p.vy-=4*dt;
    if(p.life<=0) particles.splice(i,1);
  }
}

/* floaty +N xu text (world space) */
const floaties=[]; // {x,y,text,life,max,color}
function spawnFloaty(wx,wy,text,color){ floaties.push({x:wx,y:wy,text,life:1.1,max:1.1,color:color||PAL.COIN_GOLD}); }
function updateFloaties(dt){ for(let i=floaties.length-1;i>=0;i--){ const f=floaties[i]; f.life-=dt; f.y-=18*dt; if(f.life<=0) floaties.splice(i,1); } }

/* ---- ambient insects (butterfly, bee, dragonfly, firefly, ladybug) ---- */
const bugs=[]; // {kind,x,y,a,t,speed,wing,life}
function spawnBug(kind){
  // spawn just inside the visible area
  const x=Cam.x+rnd()*VW, y=Cam.y+rnd()*VH;
  const speed = kind==='dragonfly'?52 : kind==='bee'?30 : kind==='firefly'?14 : kind==='ladybug'?8 : 22;
  bugs.push({ kind, x, y, a:rnd()*Math.PI*2, t:rnd()*9999, speed, wing:0, life:8+rnd()*10, glow:rnd()*Math.PI*2 });
}
// keep the old name as an alias used by older calls
function spawnButterfly(){ spawnBug('butterfly'); }

/* ============================ CAMERA ============================ */
const Cam = { x:0, y:0,
  update(dt){
    const tx = Player.x - VW/2, ty = Player.y - VH/2;
    this.x += (tx-this.x)*Math.min(1,dt*6);
    this.y += (ty-this.y)*Math.min(1,dt*6);
    this.x = Math.max(0, Math.min(WORLD_W-VW, this.x));
    this.y = Math.max(0, Math.min(WORLD_H-VH, this.y));
  }
};

/* ============================ COLLISION ============================ */
function tileBlocked(tx,ty){
  if(!World.inBounds(tx,ty)) return true;
  if(World.terrain[ty][tx]===1) return true;   // water
  if(World.natBlock[ty][tx]){
    // type has its own AABB pixels → does not block by tile (check pixels in canWalk)
    const kind=World.sceneryMap[tx+','+ty];
    if(!kind||!SCENERY_HIT[kind]) return true; // pebble, old stump, etc. → still block tiles
    // tree/pine/fruit/willow/bush/rock → let pixel AABB process
  }
  const oi = World.occ[ty][tx];
  if(oi<0) return false;
  const b = Game.buildings[oi];
  if(!b) return false;
  if(!BUILDS[b.id].blocks) return false;
  // block only the last row of tiles of the footprint (building foot)
  const bottomRow = b.ty + b.fp[1] - 1;
  return ty >= bottomRow;
}
// pixel hitbox for each scenery type (offset from tx*TS, ty*TS): [ox,oy,w,h]
// oy starts near the bottom of the tile — only blocks the root/real part, not the remote
const SCENERY_HIT = {
  tree:   [4,12,8,4],   // stump: narrow strip at the end of the tile
  pine:   [4,12,8,4],
  fruit:  [4,12,8,4],
  willow: [3,12,10,4],
  bush:   [3,11,10,5],  // lower, smaller dust
  rock:   [3,10,10,6],  // stone: middle-end part of tile
  stump:  [3,12,10,3],
};
function canWalk(px_, py_){
  const hw=Player.w/2;
  const pleft=px_-hw, pright=px_+hw, ptop=py_+2, pbot=py_+Player.h/2;

  // tile-based block check (water, buildings, rocks via natBlock)
  const t=[[pleft,ptop],[pright,ptop],[pleft,pbot],[pright,pbot]];
  for(const [cx,cy] of t){
    const tx=Math.floor(cx/TS), ty=Math.floor(cy/TS);
    if(tileBlocked(tx,ty)) return false;
  }

  // pixel-precise AABB — only checks scenery within 2 tiles around the player
  const ptx=Math.floor(px_/TS), pty=Math.floor(py_/TS);
  for(const s of World.scenery){
    if(Math.abs(s.tx-ptx)>2||Math.abs(s.ty-pty)>2) continue;
    const hit=SCENERY_HIT[s.kind]; if(!hit) continue;
    const bx=s.tx*TS+hit[0], by=s.ty*TS+hit[1], bw=hit[2], bh=hit[3];
    if(pleft<bx+bw && pright>bx && ptop<by+bh && pbot>by) return false;
  }
  return true;
}

/* ============================ BUILDING OCCUPANCY ============================ */
function markOccupancy(bIndex, set){
  const b=Game.buildings[bIndex]; if(!b) return;
  const [w,h]=b.fp;
  for(let yy=0; yy<h; yy++) for(let xx=0; xx<w; xx++){
    const tx=b.tx+xx, ty=b.ty+yy;
    if(World.inBounds(tx,ty)) World.occ[ty][tx] = set? bIndex : -1;
  }
}
function rebuildOccupancy(){
  for(let y=0;y<MAPH;y++) for(let x=0;x<MAPW;x++) World.occ[y][x]=-1;
  for(let i=0;i<Game.buildings.length;i++) markOccupancy(i,true);
}
function areaFree(tx,ty,w,h){
  for(let yy=0; yy<h; yy++) for(let xx=0; xx<w; xx++){
    const X=tx+xx, Y=ty+yy;
    if(!World.inBounds(X,Y)) return false;
    if(World.terrain[Y][X]!==0) return false; // no building on water/sand
    if(World.natBlock[Y][X]) return false;     // no building on rocks/trees/bushes
    if(World.occ[Y][X]>=0) return false;
    if(World.soil[Y][X]!==0) return false; // keep clear of farmland
    if(World.crop[Y][X]) return false;
  }
  return true;
}

/* ============================ WORLD GEN (pre-placed) ============================ */
function placeBuilding(id, tx, ty, opts){
  const fp = BUILDS[id].fp.slice();
  const b = { id, tx, ty, fp, anim:0, starter:!!(opts&&opts.starter) };
  Game.buildings.push(b);
  markOccupancy(Game.buildings.length-1, true);
  return b;
}
function generateWorld(){
  World.init();
  Game.buildings=[];
  // starter cottage (red roof) — cannot demolish
  placeBuilding('cottageRed', 28, 20, {starter:true});
  // a few trees
  placeBuilding('treeb', 22, 18);
  placeBuilding('treeb', 38, 17);
  placeBuilding('treeb', 24, 27);
  placeBuilding('treeb', 41, 25);
  // short fence segment
  for(let i=0;i<5;i++) placeBuilding('fence', 33+i, 27);
  rebuildOccupancy();
  generateNature();
}

/* Deterministic natural features: river, pond, rocks, bushes, forest, flowers.
   Always skips occupied/farmed tiles so it reproduces identically on reload. */
function generateNature(){
  const occFree=(x,y)=> World.inBounds(x,y) && World.occ[y][x]<0 && World.soil[y][x]===0 && !World.crop[y][x];
  const inHome=(x,y)=> x>=16&&x<=46&&y>=10&&y<=34; // protected meadow around player start
  function setWater(x,y){ if(occFree(x,y)){ World.terrain[y][x]=1; World.natBlock[y][x]=false; World.flower[y][x]=-1; } }
  function setSand(x,y){ if(occFree(x,y) && World.terrain[y][x]!==1){ World.terrain[y][x]=2; World.flower[y][x]=-1; } }
  function addProp(kind,x,y,block){
    if(occFree(x,y) && World.terrain[y][x]===0 && !World.natBlock[y][x]){
      World.scenery.push({kind,tx:x,ty:y});
      World.sceneryMap[x+','+y]=kind;
      if(block) World.natBlock[y][x]=true;
      World.flower[y][x]=-1;
    }
  }

  // --- winding river down the right side, with sandy banks + a walkable ford ---
  for(let y=0; y<MAPH; y++){
    const cx = 74 + Math.round(Math.sin(y*0.18)*4 + Math.sin(y*0.05)*3);
    const ford = (y>=31 && y<=34);                 // shallow crossing
    for(let dx=-1; dx<=1; dx++){ const x=cx+dx; if(ford) setSand(x,y); else setWater(x,y); }
    setSand(cx-2,y); setSand(cx+2,y);
    if(!ford){
      if(rnd2(y*13+3)<0.30) addProp('cattail', cx-2, y, false);
      if(rnd2(y*7+9)<0.20 && World.inBounds(cx,y) && World.terrain[y][cx]===1) World.scenery.push({kind:'lily',tx:cx,ty:y});
    }
  }

  // --- pond (oval lake) bottom-left ---
  const pcx=20, pcy=52, prx=6, pry=4;
  for(let y=pcy-pry-1; y<=pcy+pry+1; y++) for(let x=pcx-prx-1; x<=pcx+prx+1; x++){
    const d=Math.pow((x-pcx)/prx,2)+Math.pow((y-pcy)/pry,2);
    if(d<=1) setWater(x,y); else if(d<=1.45) setSand(x,y);
  }
  for(let i=0;i<8;i++){ const a=i/8*Math.PI*2; addProp('cattail', Math.round(pcx+Math.cos(a)*(prx+1)), Math.round(pcy+Math.sin(a)*(pry+1)), false); }

  // --- scattered rocks & pebbles ---
  for(let i=0;i<46;i++){
    const x=(rnd2(i*3.1+1)*MAPW)|0, y=(rnd2(i*5.7+2)*MAPH)|0;
    if(inHome(x,y)) continue;
    const big = rnd2(i*2+1)<0.5;
    addProp(big?'rock':'pebble', x, y, big);
  }
  // --- bush clusters ---
  for(let c=0;c<16;c++){
    const bx=(rnd2(c*9.3+5)*MAPW)|0, by=(rnd2(c*4.1+6)*MAPH)|0;
    if(inHome(bx,by)) continue;
    const n=2+(rnd2(c)*3|0);
    for(let k=0;k<n;k++) addProp('bush', bx+((rnd2(c*7+k)*3|0)-1), by+((rnd2(c*11+k)*3|0)-1), true);
  }
  // --- forest groves: varied trees (round / pine / fruit / willow), biased to edges ---
  const treeKinds=['tree','tree','tree','pine','pine','fruit','fruit','willow']; // more
  for(let i=0;i<150;i++){
    const x=(rnd2(i*1.7+30)*MAPW)|0, y=(rnd2(i*2.3+40)*MAPH)|0;
    if(inHome(x,y)) continue;
    const edge = (x<14||x>MAPW-10||y<8||y>MAPH-10);
    if(!edge && rnd2(i*3+1)<0.5) continue;
    addProp(treeKinds[(rnd2(i*5+2)*treeKinds.length)|0], x, y, true);
  }
  // --- a couple of old stumps near groves ---
  for(let i=0;i<8;i++){
    const x=(rnd2(i*13+71)*MAPW)|0, y=(rnd2(i*7+19)*MAPH)|0;
    if(inHome(x,y)) continue; addProp('stump', x, y, true);
  }
  // --- low ground plants: ferns, mushrooms, tall grass, clover (non-blocking) ---
  const groundKinds=['fern','mushroom','tallgrass','tallgrass','clover'];
  for(let i=0;i<120;i++){
    const x=(rnd2(i*2.13+8)*MAPW)|0, y=(rnd2(i*3.77+17)*MAPH)|0;
    if(inHome(x,y) && rnd2(i)<0.7) continue; // a few near home, mostly outside
    addProp(groundKinds[(rnd2(i*9+4)*groundKinds.length)|0], x, y, false);
  }
  // --- extra wildflowers across the meadow & banks ---
  for(let i=0;i<170;i++){
    const x=(rnd2(i*2.9+11)*MAPW)|0, y=(rnd2(i*6.1+13)*MAPH)|0;
    if(World.inBounds(x,y) && World.terrain[y][x]===0 && World.occ[y][x]<0 && !World.natBlock[y][x] && World.flower[y][x]<0 && World.soil[y][x]===0){
      if(rnd2(i*8+3)<0.5) World.flower[y][x]=(rnd2(i)*4|0);
    }
  }
}

/* ============================ KEY HANDLING ============================ */
function handleKeyDown(e){
  const k = e.key.toLowerCase();
  if(UI.modalOpen){
    if(k==='escape'){ UI.closeModal(); }
    return;
  }
  if(k==='escape'){ if(Game.buildMode){ toggleBuildMode(); } else { UI.togglePause(); } return; }
  if(UI.paused) return;
  // hotbar number keys
  if(k>='1' && k<='9'){ Player.sel = parseInt(k)-1; UI.refreshHotbar(); markTutorialFromSelection(); return; }
  if(k==='q'){ toggleBuildMode(); return; }
  if(k==='i'){ UI.toggleBag(); return; }
  if(k==='p'){ UI.openPetMenu(); return; }
  if(k==='e' || k===' '){ doAction(); return; }
}

/* ============================ ACTIONS (use item on faced tile / click) ============================ */
function doAction(){
  if(Game.buildMode){ tryPlaceAtGhost(); return; }
  const ft = Player.facedTile();
  const pet = petAtTile(ft.x, ft.y) || nearestPetTo(ft.x, ft.y, 1);
  const slot = Player.hotbar[Player.sel];
  if(pet){
    if(slot && slot.type==='petfood' && slot.count>0){ feedPet(pet); return; }
    if(!slot || slot.type==='empty'){ strokePet(pet); return; }
  }
  // Try starting to chop down a tree if you are holding an ax or your bare hands next to the tree
  if(tryStartChop(ft.x, ft.y)) return;
  useItemOnTile(ft.x, ft.y);
}

/* ---- CUT TREES ---- */
const CHOPPABLE = new Set(['tree','pine','fruit','willow','bush']);
// chopping time (seconds) by type
function chopTime(kind){
  if(kind==='bush') return 1.5;
  if(kind==='pine'||kind==='fruit') return 3.5;
  return 4.5; // tree, willow
}
// wood received
function chopWood(kind){
  if(kind==='bush') return 1;
  if(kind==='pine') return 2;
  return 3;
}

function tryStartChop(tx,ty){
  // Find tight scenery at tile faced
  const idx = World.scenery.findIndex(s=>s.tx===tx&&s.ty===ty&&CHOPPABLE.has(s.kind));
  if(idx<0) return false;
  // You have to hold an ax to cut it
  const slot = Player.hotbar[Player.sel];
  const hasAxe = slot && slot.id==='axe';
  if(!hasAxe){
    spawnFloaty(tx*TS+8, ty*TS, 'Cần rìu! 🪓', PAL.ROOF_RED);
    return true; // consume action (don't fall through to useItemOnTile)
  }
  const sc = World.scenery[idx];
  // If you are already chopping this, skip it (updateChop will handle it).
  if(Game.chopTarget && Game.chopTarget.scIdx===idx) return true;
  const maxT = chopTime(sc.kind);
  Game.chopTarget = {scIdx:idx, timer:0, maxTime:maxT, tx, ty};
  Player.chopping = true;
  return true;
}

function updateChop(dt){
  if(!Game.chopTarget) return;
  const ct = Game.chopTarget;
  // If the player moves, stop tightly
  if(Player.moving){
    Player.chopping=false; Game.chopTarget=null; return;
  }
  // check tile faced is still correct
  const ft = Player.facedTile();
  if(ft.x!==ct.tx || ft.y!==ct.ty){
    Player.chopping=false; Game.chopTarget=null; return;
  }
  ct.timer+=dt;
  // ax sound every 0.5s
  ct._chopSndT=(ct._chopSndT||0)+dt;
  if(ct._chopSndT>0.55){ ct._chopSndT=0; Audio.chop(); }

  if(ct.timer>=ct.maxTime){
    // complete tight
    const sc = World.scenery[ct.scIdx];
    if(sc){
      const wood = chopWood(sc.kind);
      const leftover = Bag.add('wood','wood',wood,'Gỗ','ic_wood');
      if(leftover>0) spawnFloaty(sc.tx*TS+8, sc.ty*TS, 'Túi đầy!', PAL.ROOF_RED);
      else spawnFloaty(sc.tx*TS+8, sc.ty*TS, '+'+wood+' Gỗ', PAL.WOOD_DARK);
      UI.refreshWood();
      if(Bag.open) UI.renderBag();
      spawnParticle(sc.tx*TS+8, sc.ty*TS+4, 'pop');
      // Remove trees from the scenery
      World.scenery.splice(ct.scIdx,1);
      World.natBlock[sc.ty][sc.tx]=false;
      delete World.sceneryMap[sc.tx+','+sc.ty];
      // leave a temporary stump
      Game.deadStumps.push({tx:sc.tx, ty:sc.ty, timer:30});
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
      // Successful big tree → added scenery
      if(World.inBounds(g.tx,g.ty)){
        World.scenery.push({kind:g.kind, tx:g.tx, ty:g.ty});
        World.sceneryMap[g.tx+','+g.ty]=g.kind;
        World.natBlock[g.ty][g.tx]=true;
        World.flower[g.ty][g.tx]=-1;
      }
      Game.growingTrees.splice(i,1);
      spawnFloaty(g.tx*TS+8, g.ty*TS, 'Cây lớn! 🌱', PAL.TREE);
    }
  }
}

/* ============================ BUILDING HOUSES OF WOOD ============================ */
// building has buildStage < stages then it is under construction
// When the player stands in the building area → timer increases → stage++
// Leave → timer stops (no reset)
function updateBuildingConstruction(dt){
  const ptx=Player.tileX(), pty=Player.tileY();
  for(const b of Game.buildings){
    const bd=BUILDS[b.id];
    if(!bd) continue;
    const totalStages=bd.stages||1;
    if(b.buildStage>=totalStages) continue; // finished building

    // Check if the player is standing in the building area (±1 tile)
    const inRange=(ptx>=b.tx-1&&ptx<=b.tx+b.fp[0]&&pty>=b.ty-1&&pty<=b.ty+b.fp[1]);
    if(!inRange){ b._buildActive=false; continue; }

    b._buildActive=true;
    b.buildTimer=(b.buildTimer||0)+dt;

    // construction sound every 0.7s
    b._buildSndT=(b._buildSndT||0)+dt;
    if(b._buildSndT>0.7){ b._buildSndT=0; Audio.place(); }

    const timeNeeded=bd.timePerStage||8;
    if(b.buildTimer>=timeNeeded){
      b.buildTimer=0;
      b.buildStage=(b.buildStage||0)+1;
      b.anim=1;
      const stageName=BUILD_STAGES[Math.min(b.buildStage-1, BUILD_STAGES.length-1)];
      spawnFloaty(b.tx*TS+b.fp[0]*TS/2, b.ty*TS, stageName+'!', PAL.WOOD_DARK);
      spawnParticle(b.tx*TS+b.fp[0]*TS/2, b.ty*TS+b.fp[1]*TS/2, 'sparkle');
      if(b.buildStage>=totalStages){
        spawnParticle(b.tx*TS+b.fp[0]*TS/2, b.ty*TS+b.fp[1]*TS/2, 'pop');
        spawnFloaty(b.tx*TS+b.fp[0]*TS/2, b.ty*TS-8, 'Hoàn thành!', PAL.TREE_DARK);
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

function useItemOnTile(tx,ty){
  if(!World.inBounds(tx,ty)) return;
  const slot = Player.hotbar[Player.sel];
  // EMPTY HAND -> harvest crop
  if(!slot || slot.type==='empty'){
    harvestAt(tx,ty);
    return;
  }
  if(slot.type==='tool' && slot.tool==='hoe'){
    if(World.occ[ty][tx]<0 && World.terrain[ty][tx]===0 && !World.natBlock[ty][tx] && World.soil[ty][tx]===0 && !World.crop[ty][tx]){
      World.soil[ty][tx]=1; World.flower[ty][tx]=-1;
      Audio.water();
      spawnParticle(tx*TS+8-Cam.x+0, ty*TS+8, 'pop');
      markTutorial(0);
    }
    return;
  }
  if(slot.type==='tool' && slot.tool==='can'){
    if(World.soil[ty][tx]>=1){
      World.soil[ty][tx]=2;
      const cr=World.crop[ty][tx];
      if(cr) cr.wateredThisStage=true;
      Audio.water();
      spawnParticle((tx*TS+8), (ty*TS+8), 'water');
      markTutorial(2);
    }
    return;
  }
  if(slot.type==='seed'){
    if(World.soil[ty][tx]>=1 && !World.crop[ty][tx] && slot.count>0){
      World.crop[ty][tx] = { id:slot.crop, stage:0, timer:0, wateredThisStage:(World.soil[ty][tx]===2), bob:rnd()*Math.PI*2 };
      slot.count--;
      if(slot.count<=0){ Player.hotbar[Player.sel]={type:'empty'}; }
      Audio.plant();
      markTutorial(1);
      UI.refreshHotbar();
    }
    return;
  }
  if(slot.type==='treeseed'){
    // Plant on empty grass plots, no need to plow
    const canPlant = World.terrain[ty][tx]===0 && World.occ[ty][tx]<0
      && !World.natBlock[ty][tx] && World.soil[ty][tx]===0 && !World.crop[ty][tx]
      && !Game.growingTrees.find(g=>g.tx===tx&&g.ty===ty);
    if(canPlant && slot.count>0){
      const growTime = (slot.id==='bush')?60 : (slot.id==='pine'||slot.id==='willow')?120 : 90;
      Game.growingTrees.push({tx,ty,kind:slot.id,timer:0,maxTime:growTime});
      // mark tile as busy (temporary natBlock)
      World.natBlock[ty][tx]=true;
      slot.count--;
      if(slot.count<=0) Player.hotbar[Player.sel]={type:'empty'};
      Audio.plant();
      spawnFloaty(tx*TS+8, ty*TS, 'Trồng cây...', PAL.TREE);
      UI.refreshHotbar();
    }
    return;
  }
  if(slot.type==='petfood'){
    // tried to feed but no pet at tile -> nothing
    return;
  }
}

function harvestAt(tx,ty){
  const cr = World.crop[ty][tx];
  if(cr && cr.stage>=3){
    Bag.add('crop', cr.id, 1, CROPS[cr.id].name, 'ic_crop_'+cr.id);
    World.crop[ty][tx]=null;
    World.soil[ty][tx]=1;
    Audio.harvest();
    spawnParticle(tx*TS+8, ty*TS+6, 'sparkle');
    spawnFloaty(tx*TS+8, ty*TS, '+1 '+CROPS[cr.id].name, PAL.LEAF_DK);
    if(Bag.open) UI.renderBag();
    markTutorial(3);
  }
}

/* ============================ TUTORIAL ============================ */
function markTutorial(i){
  if(Game.tutDone[i]) return;
  Game.tutDone[i]=true;
  // advance toast to next undone
  UI.advanceTutorial();
}
function markTutorialFromSelection(){
  const slot=Player.hotbar[Player.sel];
  if(slot && slot.type==='seed') {/* hint satisfied when planted */}
}

/* ============================ BUILD MODE ============================ */
function toggleBuildMode(){
  Game.buildMode = !Game.buildMode;
  if(Game.buildMode){ UI.openBuildPanel(); }
  else { UI.closeBuildPanel(); Game.buildSel=null; Game.demolishMode=false; }
  markTutorial(5);
}
function tryPlaceAtGhost(){
  if(Game.demolishMode){ tryDemolishAtGhost(); return; }
  if(!Game.buildSel) return;
  const g = ghostTile();
  const id=Game.buildSel; const [w,h]=BUILDS[id].fp;
  const woodNeeded=BUILDS[id].wood||0;
  const hasWood = woodNeeded===0 || Bag.count('wood','wood')>=woodNeeded;
  if(areaFree(g.x,g.y,w,h) && hasWood){
    if(woodNeeded>0) Bag.spend('wood','wood',woodNeeded);
    const b=placeBuilding(id,g.x,g.y);
    b.buildStage=0; b.buildTimer=0;
    // Small items (fence, path, flowerbed, treeb) are built immediately
    if((BUILDS[id].stages||1)===1){ b.buildStage=1; b.anim=1; }
    Audio.place();
    if(woodNeeded>0) spawnFloaty(g.x*TS+w*TS/2, g.y*TS, '-'+woodNeeded+' Gỗ', PAL.WOOD_DARK);
    spawnParticle(g.x*TS+w*TS/2, g.y*TS+h*TS/2, 'pop');
    UI.refreshWood();
    if(Bag.open) UI.renderBag();
    UI.renderBuild();
  } else {
    Audio.err();
    if(!hasWood) spawnFloaty(g.x*TS+w*TS/2, g.y*TS, 'Cần '+woodNeeded+' Gỗ!', PAL.ROOF_RED);
  }
}
function tryDemolishAtGhost(){
  const g=ghostTile();
  const oi = World.inBounds(g.x,g.y)? World.occ[g.y][g.x] : -1;
  if(oi<0) return;
  const b=Game.buildings[oi];
  if(b.starter){ Audio.err(); return; }
  const woodBack = Math.floor((BUILDS[b.id].wood||0)*0.5);
  markOccupancy(oi,false);
  Game.buildings.splice(oi,1);
  rebuildOccupancy();
  if(woodBack>0){
    Bag.add('wood','wood',woodBack,'Gỗ','ic_wood');
    spawnFloaty(b.tx*TS+b.fp[0]*TS/2, b.ty*TS, '+'+woodBack+' Gỗ', PAL.WOOD_DARK);
    UI.refreshWood();
  }
  Audio.place();
  spawnParticle(b.tx*TS+b.fp[0]*TS/2, b.ty*TS+b.fp[1]*TS/2, 'smoke');
  UI.renderBuild();
}
function ghostTile(){
  // mouse tile if mouse moved recently, else player's faced top-left
  if(Input.usingMouse){
    const [w,h]=Game.buildSel?BUILDS[Game.buildSel].fp:[1,1];
    return { x: Math.floor(Input.mouseTile.x - (w-1)/2), y: Math.floor(Input.mouseTile.y - (h-1)/2) };
  } else {
    const ft=Player.facedTile();
    return { x:ft.x, y:ft.y };
  }
}

function hasBarn(){ return Game.buildings.some(b=>b.id==='barn'&&(b.buildStage||0)>=(BUILDS['barn'].stages||1)); }

/* ============================ PETS LOGIC ============================ */
function adoptPet(species){
  const barn = Game.buildings.find(b=>b.id==='barn'&&(b.buildStage||0)>=(BUILDS['barn'].stages||1));
  if(!barn){ Audio.err(); return false; }
  // spawn beside barn (to the left/right of door)
  let sx = barn.tx-1, sy = barn.ty+barn.fp[1];
  if(sx<1) sx=barn.tx+barn.fp[0];
  const name = PET_NAMES[(Math.random()*PET_NAMES.length)|0];
  const p=new Pet(species, name, sx, Math.min(sy,MAPH-2));
  Game.pets.push(p);
  Audio.heart();
  spawnParticle(p.x,p.y,'heart');
  spawnFloaty(sx*TS, sy*TS, STRINGS.adopted+'!', PAL.HEART_PINK);
  markTutorial(6);
  return true;
}
function petAtTile(tx,ty){
  for(const p of Game.pets){
    if(Math.floor(p.x/TS)===tx && Math.floor(p.y/TS)===ty) return p;
  }
  return null;
}
function nearestPetTo(tx,ty,maxDistTiles){
  let best=null, bd=1e9;
  for(const p of Game.pets){
    const d=Math.hypot(p.x/TS-(tx+0.5), p.y/TS-(ty+0.5));
    if(d<bd){ bd=d; best=p; }
  }
  return (best && bd<=maxDistTiles+0.5)? best : null;
}
function feedPet(p){
  // try hotbar first, then Bag
  const slot=Player.hotbar[Player.sel];
  let fed=false;
  if(slot&&slot.type==='petfood'&&slot.count>0){
    slot.count--; if(slot.count<=0) Player.hotbar[Player.sel]={type:'empty'};
    UI.refreshHotbar(); fed=true;
  } else if(Bag.count('petfood','petfood')>0){
    Bag.spend('petfood','petfood',1); fed=true;
    if(Bag.open) UI.renderBag();
  }
  if(!fed) return;
  p.hunger=100; p.happy=Math.min(100,p.happy+10);
  Audio.heart(); Audio.pet(p.species);
  spawnParticle(p.x,p.y-6,'heart');
}
function strokePet(p){
  if(p.petCd>0){ return; }
  p.happy=Math.min(100,p.happy+8); p.petCd=20;
  Audio.heart(); Audio.pet(p.species);
  spawnParticle(p.x,p.y-6,'heart');
}

function updatePets(dt){
  for(const p of Game.pets){
    p.hunger = Math.max(0, p.hunger - dt*0.2); // ~1 per 5s
    if(p.petCd>0) p.petCd-=dt;
    if(p.bubbleTimer>0) p.bubbleTimer-=dt;
    // happiness drift
    if(p.hunger<30){ p.happy=Math.max(0,p.happy - dt*0.8); p.bubbleTimer=1; }
    else { p.happy=Math.max(0,p.happy - dt*0.05); }

    // special abilities
    if(p.species==='chicken'){
      if(p.happy>=60){ p.eggTimer+=dt; if(p.eggTimer>=45){ p.eggTimer=0; Bag.add('egg','egg',1,STRINGS.egg,'ic_egg'); spawnFloaty(p.x,p.y-8,'+1 '+STRINGS.egg,PAL.WHEAT_GOLD); spawnParticle(p.x,p.y,'sparkle'); if(onScreen(p.x,p.y)) Audio.pet('chicken'); if(Bag.open) UI.renderBag(); } }
    } else if(p.species==='bunny'){
      p.findTimer+=dt; if(p.findTimer>=40+rnd()*20){ p.findTimer=0; Bag.add('flower','foundflower',1,STRINGS.foundFlower,'ic_foundflower'); spawnFloaty(p.x,p.y-8,'+1 '+STRINGS.foundFlower,PAL.HEART_PINK); spawnParticle(p.x,p.y,'sparkle'); if(Bag.open) UI.renderBag(); }
    }

    // STATE MACHINE
    p.stateTimer-=dt;
    p.animTimer+=dt;

    // dog follow when very happy
    if(p.species==='dog' && p.happy>=80){
      const dx=Player.x-p.x, dy=Player.y-p.y, d=Math.hypot(dx,dy);
      if(d>6*TS){ p.state='follow'; }
      else if(p.state==='follow' && d<2.5*TS){ p.state='idle'; p.stateTimer=1+rnd(); }
    }

    if(p.state==='follow'){
      const dx=Player.x-p.x, dy=Player.y-p.y, d=Math.hypot(dx,dy)||1;
      moveePet(p, (dx/d)*50*dt, (dy/d)*50*dt);
      p.dir = dx<0?2:1;
      if(d<3*TS){ p.state='idle'; p.stateTimer=1+rnd(); }
    } else if(p.state==='wander'){
      const dx=p.tx-p.x, dy=p.ty-p.y, d=Math.hypot(dx,dy);
      if(d<2){ p.state='idle'; p.stateTimer=1.5+rnd()*2.5; }
      else { const sp=(p.species==='cat'?22:30); moveePet(p,(dx/d)*sp*dt,(dy/d)*sp*dt); p.dir=dx<0?2:1; }
    } else if(p.state==='sleep'){
      if(p.stateTimer<=0){ p.state='idle'; p.stateTimer=2+rnd()*2; p.idleTime=0; }
      // Zzz
      if(rnd()<dt*0.6){ particles.push({x:p.x+4,y:p.y-8,vx:6,vy:-10,life:1.2,max:1.2,color:PAL.GLASS,size:2,kind:'zzz'}); }
    } else { // idle
      p.idleTime+=dt;
      const napChance = p.species==='cat'?6:14;
      if(p.stateTimer<=0){
        if(p.idleTime>napChance && rnd()<0.5){ p.state='sleep'; p.stateTimer=3+rnd()*4; }
        else {
          // pick wander target nearby walkable
          for(let tries=0;tries<8;tries++){
            const wx=Math.floor(p.x/TS)+((rnd()*6)|0)-3;
            const wy=Math.floor(p.y/TS)+((rnd()*6)|0)-3;
            if(World.inBounds(wx,wy) && !tileBlocked(wx,wy)){ p.tx=wx*TS+8; p.ty=wy*TS+8; p.state='wander'; p.stateTimer=4; break; }
          }
          if(p.state!=='wander'){ p.stateTimer=1+rnd(); }
        }
      }
    }
    // anim frame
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

/* ============================ CROP GROWTH ============================ */
function updateCrops(dt){
  for(let y=0;y<MAPH;y++) for(let x=0;x<MAPW;x++){
    const cr=World.crop[y][x];
    if(!cr) continue;
    if(cr.stage>=3){ cr.bob += dt*3; if(rnd()<dt*0.4) spawnParticle(x*TS+8,y*TS+4,'sparkle'); continue; }
    // advance only if watered this stage
    if(cr.wateredThisStage){
      cr.timer+=dt;
      const need=CROPS[cr.id].stageTime;
      if(cr.timer>=need){
        cr.timer=0; cr.stage++;
        cr.wateredThisStage=false;
        // soil reverts to tilled (dry) when stage advances; needs re-water
        if(World.soil[y][x]===2) World.soil[y][x]=1;
        if(cr.stage>=3) spawnParticle(x*TS+8,y*TS+4,'sparkle');
      }
    }
  }
}

/* ============================ DAY/NIGHT ============================ */
function dayTint(){
  // t in [0,1): 0-0.5 = day, 0.5-1.0 = night
  const t = Game.dayTimer/DAY_LEN;
  // Dawn: 0.0–0.10 (light orange → clear)
  if(t<0.10){ const k=1-(t/0.10); return {color:'#e8c9a8', alpha:0.20*k}; }
  // Daytime: 0.10–0.40 (no tint)
  if(t<0.40){ return {color:'#000', alpha:0}; }
  // Late afternoon: 0.40–0.52 (light orange yellow)
  if(t<0.52){ const k=(t-0.40)/0.12; return {color:'#d4936a', alpha:0.22*k}; }
  // Sunset: 0.52–0.62 (red orange → blue purple, fade to night)
  if(t<0.62){
    const k=(t-0.52)/0.10;
    // blend orange→purple by changing alpha + color
    if(k<0.5){ return {color:'#c97060', alpha:0.22+0.10*k}; }
    return {color:'#4a3a6a', alpha:0.27+0.20*(k-0.5)};
  }
  // At night: 0.62–0.72 (dark blue-purple)
  if(t<0.72){ const k=(t-0.62)/0.10; return {color:'#1a2a4a', alpha:0.37+0.25*k}; }
  // Night: 0.72–0.88 (stable dark blue-purple)
  if(t<0.88){ return {color:'#1a2a4a', alpha:0.62}; }
  // Dawn: 0.88–1.0 (dark → fading)
  const k=1-(t-0.88)/0.12; return {color:'#1a2a4a', alpha:0.62*k};
}
function isNight(){ const t=Game.dayTimer/DAY_LEN; return t>=0.50 && t<0.92; }

/* ============================ UPDATE LOOP ============================ */
function update(dt){
  if(UI.paused || UI.modalOpen){
    // still animate windmill blades + smoke a bit? keep minimal: only buildings anim
    updateBuildingAnims(dt);
    return;
  }
  updatePlayer(dt);
  Cam.update(dt);
  updateCrops(dt);
  updatePets(dt);
  updateChop(dt);
  updateDeadStumps(dt);
  updateGrowingTrees(dt);
  updateBuildingConstruction(dt);
  updateParticles(dt);
  updateFloaties(dt);
  updateBugs(dt);
  updateBuildingAnims(dt);
  updateAmbientAudio(dt);

  // chimney smoke for cottages
  Game.smokeTimer=(Game.smokeTimer||0)+dt;
  if(Game.smokeTimer>0.9){ Game.smokeTimer=0; emitChimneySmoke(); }

  // day cycle
  Game.dayTimer+=dt;
  if(Game.dayTimer>=DAY_LEN){ Game.dayTimer=0; Game.day++; UI.refreshDay(); }

  // windmill passive income (wood replaces coins)
  if(Game.buildings.some(b=>b.id==='windmill'&&(b.buildStage||0)>=(BUILDS['windmill'].stages||1))){
    Game.windmillTimer+=dt;
    if(Game.windmillTimer>=60){ Game.windmillTimer=0; Bag.add('wood','wood',1,'Gỗ','ic_wood'); UI.refreshWood(); const wm=Game.buildings.find(b=>b.id==='windmill'); spawnFloaty(wm.tx*TS+wm.fp[0]*TS/2, wm.ty*TS, '+1 Gỗ', PAL.WOOD_DARK); }
  }

  // ambient insect spawning — depends on time of day
  Game.bugTimer=(Game.bugTimer||0)+dt;
  if(Game.bugTimer>2.5){
    Game.bugTimer=0;
    const night = isNight();
    const cap = night?7:6;
    if(bugs.length<cap){
      if(night){
        if(rnd()<0.8) spawnBug('firefly');
      } else {
        const r=rnd();
        if(r<0.4) spawnBug('butterfly');
        else if(r<0.7) spawnBug('bee');              // bees by day
        else if(r<0.85 && playerNearWater(6)) spawnBug('dragonfly');
        else spawnBug('ladybug');
      }
    }
  }
}

function updateBuildingAnims(dt){
  Game.windAngle=(Game.windAngle||0)+dt*0.7;
  for(const b of Game.buildings){ if(b.anim>0) b.anim=Math.max(0,b.anim-dt*3); }
}
function emitChimneySmoke(){
  for(const b of Game.buildings){
    if(b.id==='cottageRed'){
      const sx=(b.tx*TS)+(b.fp[0]*TS)-16, sy=b.ty*TS+2;
      spawnParticle(sx,sy,'smoke');
    }
  }
}

// world point currently visible on screen?
function onScreen(wx,wy){ return wx>=Cam.x-8 && wx<=Cam.x+VW+8 && wy>=Cam.y-8 && wy<=Cam.y+VH+8; }
// is there water within `r` tiles of the player? (cheap local scan)
function playerNearWater(r){
  const ptx=Player.tileX(), pty=Player.tileY();
  for(let y=pty-r; y<=pty+r; y++) for(let x=ptx-r; x<=ptx+r; x++){
    if(World.inBounds(x,y) && World.terrain[y][x]===1) return true;
  }
  return false;
}
// distance (in tiles) from player to nearest water tile, capped — for ambient volume
function waterProximity(){
  const r=8, ptx=Player.tileX(), pty=Player.tileY(); let best=1e9;
  for(let y=pty-r; y<=pty+r; y++) for(let x=ptx-r; x<=ptx+r; x++){
    if(World.inBounds(x,y) && World.terrain[y][x]===1){ const d=Math.hypot(x-ptx,y-pty); if(d<best) best=d; }
  }
  if(best>r) return 0;
  return 1 - best/r; // 1 = standing next to water, 0 = far
}

function updateBugs(dt){
  for(let i=bugs.length-1;i>=0;i--){
    const b=bugs[i]; b.t+=dt; b.life-=dt; b.glow+=dt*3;
    if(b.kind==='ladybug'){
      // crawls slowly along the ground
      b.a += (rnd()-0.5)*dt*4;
      b.x += Math.cos(b.a)*b.speed*dt; b.y += Math.sin(b.a)*b.speed*dt;
    } else if(b.kind==='dragonfly'){
      // quick darting with pauses
      b.a += Math.sin(b.t*3)*dt*4;
      const dart = (Math.sin(b.t*1.3)>0.3)?1.6:0.3;
      b.x += Math.cos(b.a)*b.speed*dart*dt; b.y += Math.sin(b.a)*b.speed*dart*dt;
    } else {
      // butterfly / bee / firefly: gentle wandering flight
      b.a += Math.sin(b.t*2)*dt*1.6;
      b.x += Math.cos(b.a)*b.speed*dt; b.y += Math.sin(b.a)*b.speed*dt + Math.sin(b.t*6)*0.4;
    }
    b.wing+=dt*(b.kind==='dragonfly'?26:b.kind==='bee'?20:12);
    // cull when offscreen or lifetime ends
    const off = (b.x<Cam.x-40||b.x>Cam.x+VW+40||b.y<Cam.y-40||b.y>Cam.y+VH+40);
    if(b.life<=0 || (off && rnd()<dt*2)) bugs.splice(i,1);
  }
}

/* ---- ambient audio driven by the world each frame ---- */
function updateAmbientAudio(dt){
  // stream volume by proximity to water
  Audio.updateWater(waterProximity());
  // footstep timing handled in updatePlayer; here we schedule crickets & birds
  const night=isNight();
  Game._cricketT=(Game._cricketT||0)+dt;
  const cricketGap = night?1.1:3.5;
  if(Game._cricketT>cricketGap){ Game._cricketT=0; if(rnd()<(night?0.9:0.25)) Audio.cricket(); }
  Game._birdT=(Game._birdT||0)+dt;
  if(Game._birdT>5){ Game._birdT=0; if(!night && rnd()<0.4) Audio.bird(); }
}

/* ---- player movement & animation ---- */
function updatePlayer(dt){
  if(UI.paused||UI.modalOpen) return;
  let dx=0, dy=0;
  if(Input.keys['w']||Input.keys['arrowup']) dy-=1;
  if(Input.keys['s']||Input.keys['arrowdown']) dy+=1;
  if(Input.keys['a']||Input.keys['arrowleft']) dx-=1;
  if(Input.keys['d']||Input.keys['arrowright']) dx+=1;
  // joystick — only adds when actually active
  if(Input.joy.active && (Math.abs(Input.joy.dx)>0.05||Math.abs(Input.joy.dy)>0.05)){
    dx+=Input.joy.dx; dy+=Input.joy.dy;
  }

  const len=Math.hypot(dx,dy);
  Player.moving = len>0.1;
  if(Player.moving){
    dx/=len; dy/=len;
    // set direction (prefer vertical for facing? choose dominant)
    if(Math.abs(dx)>Math.abs(dy)) Player.dir = dx<0?'left':'right';
    else Player.dir = dy<0?'up':'down';
    const nx=Player.x+dx*PLAYER_SPEED*dt;
    const ny=Player.y+dy*PLAYER_SPEED*dt;
    if(canWalk(nx,Player.y)) Player.x=Math.max(Player.w/2,Math.min(WORLD_W-Player.w/2,nx));
    if(canWalk(Player.x,ny)) Player.y=Math.max(Player.h/2,Math.min(WORLD_H-Player.h/2,ny));
    // anim — footstep sound on each frame flip (one step per stride)
    Player.animTimer+=dt;
    if(Player.animTimer>0.16){ Player.animTimer=0; Player.frame=1-Player.frame; Audio.step(); }
  } else { Player.frame=0; }
}

/* ============================ RENDER ============================ */
const canvas=document.getElementById('game');
const ctx=canvas.getContext('2d');
ctx.imageSmoothingEnabled=false;

function render(){
  ctx.imageSmoothingEnabled=false;
  // sky base behind grass (so edges look soft)
  ctx.fillStyle=PAL.SKY_DEEP; ctx.fillRect(0,0,VW,VH);

  const camX=Math.round(Cam.x), camY=Math.round(Cam.y);
  const t0x=Math.floor(camX/TS), t0y=Math.floor(camY/TS);
  const t1x=Math.min(MAPW-1, t0x+Math.ceil(VW/TS)+1);
  const t1y=Math.min(MAPH-1, t0y+Math.ceil(VH/TS)+1);

  // LAYER 1: ground (grass / water / sand + flowers)
  const waterFrame = Math.floor(performance.now()/450)%2;
  for(let y=Math.max(0,t0y); y<=t1y; y++){
    for(let x=Math.max(0,t0x); x<=t1x; x++){
      const sx=x*TS-camX, sy=y*TS-camY;
      const tr=World.terrain[y][x];
      if(tr===1){ ctx.drawImage(SPR['water'+waterFrame], sx, sy); }
      else if(tr===2){ ctx.drawImage(SPR['sand'], sx, sy); }
      else {
        ctx.drawImage(SPR['grass'+World.grass[y][x]], sx, sy);
        if(World.flower[y][x]>=0 && World.soil[y][x]===0 && World.occ[y][x]<0){
          ctx.drawImage(SPR['flower'+World.flower[y][x]], sx, sy);
        }
      }
    }
  }
  // lily pads float flat on the water (drawn above ground, below props)
  for(const s of World.scenery){
    if(s.kind!=='lily') continue;
    if(s.tx<t0x-1||s.tx>t1x+1||s.ty<t0y-1||s.ty>t1y+1) continue;
    ctx.drawImage(SPR['n_lily'], s.tx*TS-camX, s.ty*TS-camY);
  }
  // LAYER 2: tilled soil & crops
  for(let y=Math.max(0,t0y); y<=t1y; y++){
    for(let x=Math.max(0,t0x); x<=t1x; x++){
      const sx=x*TS-camX, sy=y*TS-camY;
      const s=World.soil[y][x];
      if(s===1) ctx.drawImage(SPR['soil'],sx,sy);
      else if(s===2) ctx.drawImage(SPR['soilwet'],sx,sy);
      const cr=World.crop[y][x];
      if(cr){
        let oy=0;
        if(cr.stage>=3) oy=Math.round(Math.sin(cr.bob)*1);
        ctx.drawImage(SPR['crop_'+cr.id][cr.stage], sx, sy+oy-2);
      }
    }
  }
  // LAYER 2.5: paths drawn as walkable building (color tile) — but paths are buildings; draw non-blocking floor builds here
  for(const b of Game.buildings){
    if(b.id==='path'){ const sx=b.tx*TS-camX, sy=b.ty*TS-camY; ctx.drawImage(SPR['path'],sx,sy); }
  }

  // build collection of y-sortable drawables: buildings (non-path), trees, player, pets
  const drawables=[];
  for(let i=0;i<Game.buildings.length;i++){
    const b=Game.buildings[i];
    if(b.id==='path') continue;
    if(b.id==='fence') continue;
    // sort key = bottom footprint - 4px
    // player.y on home foot row ≈ (ty+fp[1])*TS - 4..+4 → render on home
    const sortY = (b.ty + b.fp[1])*TS - 5;
    drawables.push({type:'building', b, y:sortY});
  }
  for(const b of Game.buildings){
    if(b.id==='fence') drawables.push({type:'fence', b, y:(b.ty+1)*TS-8});
  }
  // scenery — sort key = base tile base (actual root base)
  // Player.y+4 < (ty+1)*TS-2 when standing in the same row → player renders before the tree ✓
  // Player.y+4 > (ty+1)*TS-2 when standing in the bottom row → player cover ✓
  for(const s of World.scenery){
    if(s.kind==='lily') continue;
    if(s.tx<t0x-2||s.tx>t1x+2||s.ty<t0y-2||s.ty>t1y+2) continue;
    drawables.push({type:'scenery', s, y: (s.ty+1)*TS - 2});
  }
  // Temporary stumps after cutting down trees
  for(const s of Game.deadStumps){
    if(s.tx<t0x-1||s.tx>t1x+1||s.ty<t0y-1||s.ty>t1y+1) continue;
    drawables.push({type:'stump', s, y:(s.ty+1)*TS});
  }
  // sapling
  for(const g of Game.growingTrees){
    if(g.tx<t0x-1||g.tx>t1x+1||g.ty<t0y-1||g.ty>t1y+1) continue;
    drawables.push({type:'sapling', g, y:(g.ty+1)*TS-4});
  }
  // player — actual sprite foot = Player.y + 4 (sprite anchor is Player.y-12, 16px high)
  drawables.push({type:'player', y:Player.y+4});
  // pets
  for(const p of Game.pets) drawables.push({type:'pet', p, y:p.y+4});

  drawables.sort((a,b)=>a.y-b.y);

  for(const d of drawables){
    if(d.type==='building') drawBuilding(d.b, camX, camY);
    else if(d.type==='fence') drawFence(d.b, camX, camY);
    else if(d.type==='scenery') drawScenery(d.s, camX, camY);
    else if(d.type==='stump') drawDeadStump(d.s,camX,camY);
    else if(d.type==='sapling') drawSapling(d.g,camX,camY);
    else if(d.type==='player') drawPlayer(camX,camY);
    else if(d.type==='pet') drawPet(d.p, camX, camY);
  }

  // faced-tile highlight (subtle) when not in build mode
  if(!Game.buildMode){
    const ft=Player.facedTile();
    if(World.inBounds(ft.x,ft.y)){
      const sx=ft.x*TS-camX, sy=ft.y*TS-camY;
      ctx.fillStyle='rgba(247,243,230,0.18)';
      ctx.fillRect(sx,sy,TS,TS);
      ctx.strokeStyle='rgba(155,130,104,0.5)'; ctx.lineWidth=1;
      ctx.strokeRect(sx+0.5,sy+0.5,TS-1,TS-1);
    }
  }

  // build ghost preview
  if(Game.buildMode && (Game.buildSel||Game.demolishMode)) drawGhost(camX,camY);

  // LAYER 3: particles
  drawParticles(camX,camY);

  // LAYER 4: cloud shadows (drifting translucent)
  drawCloudShadows(camX,camY);

  // floaty text
  drawFloaties(camX,camY);

  // ambient insects (above everything)
  drawBugs(camX,camY);

  // day/night tint
  const tint=dayTint();
  if(tint.alpha>0){ ctx.globalAlpha=tint.alpha; ctx.fillStyle=tint.color; ctx.fillRect(0,0,VW,VH); ctx.globalAlpha=1; }

  // pet exclamation bubbles & Zzz handled via particles + here:
  drawPetBubbles(camX,camY);
}

function drawBuilding(b, camX, camY){
  const id=b.id;
  let spr=SPR['b_'+id];
  let sx=b.tx*TS-camX, sy=b.ty*TS-camY;
  if(id==='treeb'){ sy=(b.ty+1)*TS-camY - SPR['b_treeb'].height; }
  const totalStages=BUILDS[id]?(BUILDS[id].stages||1):1;
  const isBuilding=(b.buildStage!==undefined)&&(b.buildStage<totalStages);
  const prog=buildProgress(b); // 0..1

  // shadow
  if(BUILDS[id].fp[0]>=2){
    ctx.fillStyle=PAL.SHADOW;
    ctx.beginPath();
    ctx.ellipse(b.tx*TS+(b.fp[0]*TS)/2-camX,(b.ty+b.fp[1])*TS-camY-1,b.fp[0]*TS*0.4,5,0,0,Math.PI*2);
    ctx.fill();
  }

  // anim pop scale
  let scale=1;
  if(b.anim>0){ scale=1+Math.sin(b.anim*Math.PI)*0.12; }
  const w=spr.width, h=spr.height;

  // Unfinished construction: draw clip from bottom up according to progress
  if(isBuilding && prog<1){
    const clipH=Math.ceil(h*prog);
    const clipY=h-clipH;
    ctx.globalAlpha=0.55+0.45*prog;
    // draw the built part (clip)
    ctx.drawImage(spr, 0, clipY, w, clipH, sx, sy+clipY, w, clipH);
    // draw scaffold (dashed rect)
    ctx.globalAlpha=1;
    ctx.strokeStyle=PAL.WOOD; ctx.lineWidth=1; ctx.setLineDash([3,2]);
    ctx.strokeRect(sx,sy,b.fp[0]*TS,b.fp[1]*TS);
    ctx.setLineDash([]);
    // Construction progress bar
    if(b._buildActive){
      const bw=b.fp[0]*TS-4, bh=4;
      const bx=sx+2, by=sy+b.fp[1]*TS-8;
      ctx.fillStyle='rgba(107,93,82,0.4)'; ctx.fillRect(bx,by,bw,bh);
      ctx.fillStyle=PAL.WHEAT_GOLD;
      const stageTimeProg=(b.buildTimer||0)/(BUILDS[id].timePerStage||8);
      ctx.fillRect(bx,by,Math.round(bw*Math.min(1,stageTimeProg)),bh);
    }
    // stage label
    const stageName=BUILD_STAGES[Math.min((b.buildStage||0), BUILD_STAGES.length-1)];
    ctx.fillStyle=PAL.UI_TEXT; ctx.font='bold 7px monospace'; ctx.textAlign='center';
    ctx.fillText(stageName, sx+b.fp[0]*TS/2, sy+b.fp[1]*TS+8);
    ctx.textAlign='left';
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
    ctx.drawImage(SPR['windmill_blade'], -20,-20);
    ctx.restore();
  }
}
function drawFence(b, camX, camY){
  const sx=b.tx*TS-camX, sy=b.ty*TS-camY;
  // rails connecting to adjacent fences
  const left = fenceAt(b.tx-1,b.ty), right=fenceAt(b.tx+1,b.ty);
  const up=fenceAt(b.tx,b.ty-1), down=fenceAt(b.tx,b.ty+1);
  ctx.fillStyle=PAL.WOOD_DARK;
  if(left) ctx.fillRect(sx-1,sy+6,9,2);
  if(right) ctx.fillRect(sx+8,sy+6,9,2);
  if(up) ctx.fillRect(sx+7,sy-1,2,9);
  if(down) ctx.fillRect(sx+7,sy+8,2,9);
  ctx.drawImage(SPR['b_fence'], sx, sy);
}
function fenceAt(tx,ty){
  if(!World.inBounds(tx,ty)) return false;
  const oi=World.occ[ty][tx]; if(oi<0) return false;
  return Game.buildings[oi] && Game.buildings[oi].id==='fence';
}
// tall props are anchored at their tile's bottom edge; flat props sit in-tile
const TALL_SCENERY = { tree:'b_treeb', pine:'n_pine', fruit:'n_fruit', willow:'n_willow' };
const FLAT_SCENERY = { rock:'n_rock', pebble:'n_pebble', bush:'n_bush', cattail:'n_cattail',
                       stump:'n_stump', fern:'n_fern', mushroom:'n_mushroom', tallgrass:'n_tallgrass', clover:'n_clover' };
function drawScenery(s, camX, camY){
  const sx=s.tx*TS-camX, sy=s.ty*TS-camY;
  // soft contact shadow (skip for tiny ground plants)
  if(s.kind!=='clover'&&s.kind!=='fern'&&s.kind!=='tallgrass'){
    ctx.fillStyle=PAL.SHADOW;
    ctx.beginPath(); ctx.ellipse(sx+8, sy+14, 5, 2, 0, 0, Math.PI*2); ctx.fill();
  }
  if(TALL_SCENERY[s.kind]){
    const spr=SPR[TALL_SCENERY[s.kind]];
    ctx.drawImage(spr, sx, (s.ty+1)*TS-camY-spr.height);
  } else if(FLAT_SCENERY[s.kind]){
    ctx.drawImage(SPR[FLAT_SCENERY[s.kind]], sx, sy);
  }
}
function drawPlayer(camX,camY){
  const sx=Math.round(Player.x-8-camX), sy=Math.round(Player.y-12-camY);
  ctx.fillStyle=PAL.SHADOW;
  ctx.beginPath(); ctx.ellipse(Player.x-camX, Player.y+2-camY, 5,2.5,0,0,Math.PI*2); ctx.fill();

  if(Player.chopping && Game.chopTarget){
    // tight animation: the character swings his arms according to the frame
    const ct=Game.chopTarget;
    const phase = Math.floor(ct.timer/0.22)%2; // faster than usual
    const spr=SPR['player_'+Player.dir][phase];
    // shift slightly to the right/left to show swinging
    const swing = phase===0 ? -2 : 2;
    ctx.save();
    ctx.translate(Player.x-camX, Player.y-camY);
    ctx.rotate(phase===0 ? -0.10 : 0.10);
    ctx.translate(-(Player.x-camX), -(Player.y-camY));
    ctx.drawImage(spr, sx+swing, sy);
    ctx.restore();
    // draw an ax (simple: small rectangle)
    const axOff = Player.dir==='left'?-10 : Player.dir==='right'?10 : (phase?4:-4);
    const ayOff = Player.dir==='up'?-8 : Player.dir==='down'?4 : -4;
    ctx.fillStyle=PAL.WOOD; ctx.fillRect(Player.x-camX+axOff-1, Player.y-camY+ayOff-1,3,6);
    ctx.fillStyle=PAL.SILO_GREY; ctx.fillRect(Player.x-camX+axOff-2, Player.y-camY+ayOff-2,4,3);
    // tight progress bar
    const bw=24, bh=4;
    const bx=Math.round(Player.x-camX-bw/2), by=sy-6;
    ctx.fillStyle='rgba(107,93,82,0.5)'; ctx.fillRect(bx,by,bw,bh);
    ctx.fillStyle=PAL.WHEAT_GOLD; ctx.fillRect(bx,by,Math.round(bw*(ct.timer/ct.maxTime)),bh);
    ctx.strokeStyle=PAL.OUTLINE; ctx.lineWidth=1; ctx.strokeRect(bx,by,bw,bh);
  } else {
    const spr=SPR['player_'+Player.dir][Player.moving?Player.frame:0];
    ctx.drawImage(spr,sx,sy);
  }
}

function drawDeadStump(s,camX,camY){
  const sx=s.tx*TS-camX, sy=s.ty*TS-camY;
  const alpha = Math.min(1, s.timer/5);
  ctx.globalAlpha=alpha;
  ctx.drawImage(SPR['n_stump'], sx, sy);
  ctx.globalAlpha=1;
}
function drawSapling(g, camX, camY){
  const sx=g.tx*TS-camX, sy=g.ty*TS-camY;
  const progress = g.timer/g.maxTime;
  // scale from 0.3 → 1.0 according to progress
  const scale = 0.3 + 0.7*progress;
  const TREE_COLORS = {tree:PAL.TREE, pine:PAL.PINE, fruit:PAL.BLOSSOM, willow:PAL.FERN, bush:PAL.BUSH};
  const TREE_DK     = {tree:PAL.TREE_DARK, pine:PAL.PINE_DK, fruit:PAL.FLOWER_PINK, willow:PAL.FERN_DK, bush:PAL.BUSH_DK};
  const col = TREE_COLORS[g.kind] || PAL.TREE;
  const dk  = TREE_DK[g.kind] || PAL.TREE_DARK;
  ctx.save();
  ctx.translate(sx+TS/2, sy+TS);
  ctx.scale(scale, scale);
  ctx.translate(-TS/2, -TS);
  // body
  ctx.fillStyle = PAL.STUMP;
  ctx.fillRect(6,10,4,6);
  // small foliage
  ctx.fillStyle = col;
  ctx.fillRect(3,4,10,8);
  ctx.fillStyle = dk;
  ctx.fillRect(5,5,6,5);
  ctx.fillStyle = PAL.CLOUD_HI;
  ctx.fillRect(6,5,2,2);
  ctx.restore();
  // Small progress bar below
  const bw=10, bh=2;
  const bx=sx+3, by=sy+TS-1;
  ctx.fillStyle='rgba(107,93,82,0.4)'; ctx.fillRect(bx,by,bw,bh);
  ctx.fillStyle=PAL.TREE; ctx.fillRect(bx,by,Math.round(bw*progress),bh);
}
function drawPet(p, camX, camY){
  let spr;
  if(p.state==='sleep') spr=SPR['pet_'+p.species+'_sleep'];
  else spr=SPR['pet_'+p.species][p.frame];
  const sx=Math.round(p.x-8-camX), sy=Math.round(p.y-10-camY);
  ctx.fillStyle=PAL.SHADOW;
  ctx.beginPath(); ctx.ellipse(p.x-camX, p.y+3-camY, 5,2,0,0,Math.PI*2); ctx.fill();
  // flip if facing left
  if(p.dir===2){
    ctx.save(); ctx.translate(sx+TS,sy); ctx.scale(-1,1); ctx.drawImage(spr,0,0); ctx.restore();
  } else ctx.drawImage(spr,sx,sy);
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
      ctx.fillStyle=p.color; ctx.globalAlpha=a*0.5; ctx.beginPath(); ctx.arc(sx,sy,p.size+1,0,Math.PI*2); ctx.fill();
    } else {
      ctx.fillStyle=p.color;
      ctx.fillRect(sx-p.size/2, sy-p.size/2, p.size, p.size);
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
let cloudOff=0;
function drawCloudShadows(camX,camY){
  cloudOff += 0.15;
  ctx.fillStyle='rgba(120,140,130,0.06)';
  for(let i=0;i<4;i++){
    const cx=((i*180 + cloudOff) % (VW+200)) - 100;
    const cy=(i*70 + 40) % VH;
    ctx.beginPath(); ctx.ellipse(cx, cy, 60, 26, 0, 0, Math.PI*2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(cx+30, cy+8, 40, 18, 0, 0, Math.PI*2); ctx.fill();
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
    }
  }
}

/* ---- ghost preview ---- */
function drawGhost(camX,camY){
  if(Game.demolishMode){
    const g=ghostTile();
    const oi=World.inBounds(g.x,g.y)?World.occ[g.y][g.x]:-1;
    if(oi>=0){
      const b=Game.buildings[oi];
      const sx=b.tx*TS-camX, sy=b.ty*TS-camY;
      ctx.fillStyle = b.starter?'rgba(201,127,112,0.35)':'rgba(217,184,106,0.35)';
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
  const valid = areaFree(g.x,g.y,w,h) && (woodNeeded2===0||Bag.count('wood','wood')>=woodNeeded2);
  const sx=g.x*TS-camX, sy=g.y*TS-camY;
  // draw building sprite translucent
  ctx.globalAlpha=0.6;
  let spr=SPR['b_'+id]||SPR['path'];
  let dy=sy;
  if(id==='treeb'){ dy=(g.y+1)*TS-camY-SPR['b_treeb'].height; }
  ctx.drawImage(spr, sx, dy);
  ctx.globalAlpha=1;
  // tint overlay
  ctx.fillStyle = valid? 'rgba(141,180,131,0.45)' : 'rgba(201,127,112,0.45)';
  ctx.fillRect(sx,sy,w*TS,h*TS);
  ctx.strokeStyle = valid? PAL.TREE_DARK : PAL.ROOF_RED_DK; ctx.lineWidth=1;
  ctx.strokeRect(sx+0.5,sy+0.5,w*TS-1,h*TS-1);
}

/* ============================ UI (DOM) ============================ */
const UI = {
  paused:false, modalOpen:false, tutTimer:0, tutShown:-1,
  modalLayer:document.getElementById('modalLayer'),
  modal:document.getElementById('modal'),
  hotbarEl:document.getElementById('hotbar'),
  toastsEl:document.getElementById('toasts'),
  dayEl:document.getElementById('dayBox'),
  petPopEl:document.getElementById('petPop'),

  bagPanelEl: null,
  init(){
    this.bagPanelEl = document.getElementById('bagPanel');
    this.buildHotbar();
    this.refreshDay();
    this.refreshWood();
    document.getElementById('bagBtn').onclick=()=>this.toggleBag();
    document.getElementById('petBtn').onclick=()=>this.openPetMenu();
    document.getElementById('buildBtn').onclick=()=>toggleBuildMode();
    document.getElementById('pauseBtn').onclick=()=>this.togglePause();
    document.getElementById('helpBtn').onclick=()=>this.toggleHelp();
    document.getElementById('muteBtn').onclick=()=>Audio.setMuted(!Audio.muted);
    document.getElementById('prevTrack').onclick=()=>Audio.playTrack(Audio.trackIdx-1);
    document.getElementById('nextTrack').onclick=()=>Audio.playTrack(Audio.trackIdx+1);
  },

  buildHotbar(){
    this.hotbarEl.innerHTML='';
    for(let i=0;i<9;i++){
      const slot=Player.hotbar[i];
      const el=document.createElement('div'); el.className='slot'+(i===Player.sel?' sel':'');
      el.innerHTML='<span class="key">'+(i+1)+'</span>';
      if(slot && slot.type!=='empty'){
        const c=document.createElement('canvas'); c.width=32;c.height=32;
        const x=c.getContext('2d'); x.imageSmoothingEnabled=false;
        const icon=SPR[slot.icon]||SPR['ic_coin'];
        x.drawImage(icon,0,0,icon.width,icon.height,0,0,32,32);
        el.appendChild(c);
        if(slot.count!==undefined){ const cnt=document.createElement('span'); cnt.className='cnt'; cnt.textContent=slot.count; el.appendChild(cnt); }
      }
      el.onclick=()=>{ Player.sel=i; this.refreshHotbar(); };
      this.hotbarEl.appendChild(el);
    }
  },
  refreshHotbar(){ this.buildHotbar(); },
  refreshDay(){ this.dayEl.textContent = STRINGS.day+' '+Game.day; },
  refreshWood(){
    const el=document.getElementById('woodAmt');
    if(el) el.textContent = Bag.count('wood','wood');
  },

  /* ---- Instructions ---- */
  helpOpen: false,
  toggleHelp(){
    this.helpOpen=!this.helpOpen;
    const el=document.getElementById('helpPanel');
    if(this.helpOpen){ this.renderHelp(); el.style.display='block'; }
    else el.style.display='none';
  },
  renderHelp(){
    const el=document.getElementById('helpPanel');
    const sections=[
      {title:'🌾 Trồng trọt', items:[
        'Trang bị <b>Cuốc</b> → nhấn E lên ô cỏ để xới đất',
        'Trang bị <b>hạt giống</b> → nhấn E lên ô đất để gieo',
        'Trang bị <b>Bình tưới</b> → nhấn E mỗi ngày để tưới nước',
        'Tay không + nhấn E lên cây chín để <b>thu hoạch</b>',
        'Cây có 4 giai đoạn: mầm → nhỏ → lớn → chín (thu hoạch)',
      ]},
      {title:'🌲 Trồng cây cối', items:[
        'Trang bị <b>hạt cây</b> (tree/pine/fruit/willow/bush) từ túi đồ',
        'Nhấn E lên ô cỏ trống (không cần cày) để trồng',
        'Cây mọc sau 1–2 phút thực, hiển thị thanh tiến độ',
        'Cây đã lớn có thể chặt bằng <b>Rìu</b> để lấy Gỗ',
      ]},
      {title:'🪓 Chặt cây', items:[
        'Trang bị <b>Rìu</b> vào hotbar',
        'Đứng cạnh cây và nhấn E — nhân vật bắt đầu chặt',
        'Bụi cây: 1.5s | Cây thông/quả: 3.5s | Cây xanh/liễu: 4s',
        'Nhặt được Gỗ khi hoàn thành',
      ]},
      {title:'🏠 Xây dựng', items:[
        'Nhấn Q hoặc nút <b>Xây</b> để vào chế độ xây',
        'Chọn công trình, đặt vị trí, xác nhận bằng click/E',
        'Đứng trong vùng công trình để <b>xây từng giai đoạn</b>',
        'Cần đủ Gỗ — Gỗ trừ khi bắt đầu mỗi giai đoạn',
        'Xây <b>Chuồng</b> trước khi nhận nuôi Pet',
      ]},
      {title:'🐾 Nuôi Pet', items:[
        'Xây Chuồng (50 Gỗ) hoàn chỉnh',
        'Nhấn P hoặc nút <b>Pet</b> → chọn loài → xác nhận mua',
        'Cho ăn: trang bị <b>Thức ăn Pet</b> → nhấn E gần pet',
        'Pet đói → độ vui giảm; hạnh phúc → sinh sản/cho trứng (gà)',
        'Chó hạnh phúc 80%+ sẽ <b>đi theo</b> bạn',
      ]},
      {title:'💰 Kiếm xu', items:[
        'Bán nông sản qua cửa hàng (S) hoặc tự động cuối ngày',
        'Cối xay gió tạo thụ động Gỗ mỗi ngày',
        'Trứng từ Gà — thu hoạch bằng E gần chuồng gà',
      ]},
      {title:'⌨️ Phím tắt', items:[
        'WASD / mũi tên: di chuyển',
        'E / Space: tương tác / thu hoạch',
        '1–9: chọn slot hotbar',
        'I: mở/đóng Túi đồ | P: Pet | Q: Xây | Esc: Tạm dừng',
      ]},
    ];
    let html=`<div class="hp-title">📖 Hướng Dẫn Chơi <button class="btn hp-close" onclick="UI.toggleHelp()">✕</button></div>`;
    for(const s of sections){
      html+=`<div class="hp-section"><h3>${s.title}</h3><ul>`;
      for(const item of s.items) html+=`<li>${item}</li>`;
      html+=`</ul></div>`;
    }
    el.innerHTML=html;
  },

  /* ---- Bag ---- */
  toggleBag(){
    Bag.open=!Bag.open;
    if(Bag.open){ if(Game.buildMode) toggleBuildMode(); this.renderBag(); this.bagPanelEl.classList.add('show'); }
    else { this.bagPanelEl.classList.remove('show'); }
    // bag does not block the game (side panel), does not set modalOpen
  },
  closeBag(){ Bag.open=false; this.bagPanelEl.classList.remove('show'); },
  renderBag(){
    let grid='<div class="bag-grid">';
    for(let i=0;i<BAG_SIZE;i++){
      const s=Bag.slots[i];
      if(s){
        grid+=`<div class="bag-slot" title="${s.name}" data-bidx="${i}">
          <canvas width="16" height="16" data-bic="${s.icon}"></canvas>
          <span class="cnt">${s.count>1?s.count:''}</span>
          <span class="nm">${s.name.slice(0,5)}</span></div>`;
      } else {
        grid+=`<div class="bag-slot" data-bidx="${i}"></div>`;
      }
    }
    grid+='</div>';
    this.bagPanelEl.innerHTML=`<div class="bpTitle">Túi đồ (${BAG_SIZE} ô)</div>${grid}
      <button class="btn" style="margin-top:8px" id="closeBag">Đóng</button>`;
    // draw icons
    this.bagPanelEl.querySelectorAll('canvas[data-bic]').forEach(c=>{
      const x=c.getContext('2d'); x.imageSmoothingEnabled=false;
      const spr=SPR[c.dataset.bic]; if(spr) x.drawImage(spr,0,0,spr.width,spr.height,0,0,16,16);
    });
    document.getElementById('closeBag').onclick=()=>this.closeBag();
    // Click slot to use item (put in hotbar if seed/petfood)
    this.bagPanelEl.querySelectorAll('[data-bidx]').forEach(el=>{
      el.onclick=()=>{ const i=+el.dataset.bidx; this.bagSlotClick(i); };
    });
  },
  bagSlotClick(i){
    const s=Bag.slots[i]; if(!s) return;
    // seed/treeseed/petfood/tool → add to hotbar
    if(s.type==='seed'||s.type==='treeseed'||s.type==='petfood'||s.type==='tool'){
      // Find empty slots in the hotbar
      let placed=false;
      for(let h=0;h<Player.hotbar.length;h++){
        if(Player.hotbar[h].type==='empty'){
          Player.hotbar[h]={type:s.type,id:s.id,crop:s.id,tool:s.id,icon:s.icon,name:s.name,count:s.count};
          Bag.slots[i]=null;
          placed=true; break;
        }
      }
      if(placed){ this.refreshHotbar(); this.renderBag(); }
    }
  },

  togglePause(){
    if(this.modalOpen && !this.paused){ this.closeModal(); return; }
    this.paused=!this.paused;
    if(this.paused) this.openPause(); else this.closeModal();
  },
  openPause(){
    this.modalOpen=true; this.paused=true; clearMovement();
    this.modal.innerHTML = `
      <div class="modalTitle">${STRINGS.paused}</div>
      <div style="display:flex;flex-direction:column;gap:8px;align-items:stretch;">
        <button class="btn" id="muteBtnModal">${Audio.muted?STRINGS.unmute:STRINGS.mute}</button>
        <button class="btn" id="newGameBtn">${STRINGS.newGame}</button>
        <button class="btn" id="resumeBtn">${STRINGS.resume}</button>
      </div>`;
    this.modalLayer.classList.add('show');
    document.getElementById('muteBtnModal').onclick=()=>{ Audio.setMuted(!Audio.muted); document.getElementById('muteBtnModal').textContent=Audio.muted?STRINGS.unmute:STRINGS.mute; };
    document.getElementById('newGameBtn').onclick=()=>{ if(confirm('Bắt đầu trò chơi mới? Tiến trình hiện tại sẽ mất.')){ newGame(); this.closeModal(); } };
    document.getElementById('resumeBtn').onclick=()=>this.closeModal();
  },

  closeModal(){
    this.modalLayer.classList.remove('show');
    this.modalOpen=false; this.paused=false;
  },

  /* ---- Pet adoption (from barn when built) ---- */
  openPetMenu(){
    if(Game.buildMode) toggleBuildMode();
    this.modalOpen=true; clearMovement();
    const barn=Game.buildings.find(b=>b.id==='barn'&&(b.buildStage||0)>=(BUILDS['barn'].stages||1));
    let body='';
    if(!barn){
      body=`<div class="row"><div class="nm">${STRINGS.needBarn}</div></div>`;
    } else {
      body+='<div class="list" style="max-height:50vh">';
      for(const id in PETS){
        body+=`<div class="row">
          <canvas class="ic" width="32" height="32" data-ic="ic_pet_${id}"></canvas>
          <div class="nm">${PETS[id].name}<small>${petDesc(id)}</small></div>
          <button class="btn" data-adopt="${id}">Nhận nuôi</button></div>`;
      }
      body+='</div>';
    }
    this.modal.innerHTML=`<div class="modalTitle">Nhận nuôi thú cưng</div>${body}
      <button class="btn" id="closePet" style="margin-top:10px">${STRINGS.close}</button>`;
    this.modal.querySelectorAll('canvas[data-ic]').forEach(c=>{
      const x=c.getContext('2d'); x.imageSmoothingEnabled=false;
      const icon=SPR[c.dataset.ic]; if(icon) x.drawImage(icon,0,0,icon.width,icon.height,0,0,32,32);
    });
    this.modal.querySelectorAll('[data-adopt]').forEach(b=>{ b.onclick=()=>{ adoptPet(b.dataset.adopt); this.closeModal(); }; });
    document.getElementById('closePet').onclick=()=>this.closeModal();
    this.modalLayer.classList.add('show');
  },
  refreshShopPetTab(){ /* no-op: shop removed */ },

  /* ---- BUILD PANEL ---- */
  buildPanelEl:document.getElementById('buildPanel'),
  openBuildPanel(){
    // Non-blocking side panel: the world keeps running and the map stays clickable.
    Game.demolishMode=false;
    if(!Game.buildSel) Game.buildSel='fence';
    this.renderBuild();
    this.buildPanelEl.classList.add('show');
  },
  closeBuildPanel(){ this.buildPanelEl.classList.remove('show'); },
  renderBuild(){
    const myWood=Bag.count('wood','wood');
    let rows='';
    for(const id in BUILDS){ const b=BUILDS[id];
      const sel = (!Game.demolishMode && Game.buildSel===id)?'sel':'';
      const afford = b.wood===0 || myWood>=b.wood;
      const woodStr = b.wood>0 ? b.wood+'🪵' : 'Miễn phí';
      const stagesStr = (b.stages||1)>1?` · ${b.stages} giai đoạn`:'';
      rows+=`<div class="row ${sel}" data-bsel="${id}">
        <canvas class="ic" width="32" height="32" data-ic="ic_${id}"></canvas>
        <div class="nm">${b.name}<small>${b.fp[0]}×${b.fp[1]}${stagesStr}${id==='barn'?' · cần cho pet':''}</small></div>
        <div class="price" style="color:${afford?'#8a6f57':'#c97f70'}">${woodStr}</div></div>`;
    }
    this.buildPanelEl.innerHTML=`
      <div class="bpTitle">${STRINGS.buildMode}</div>
      <div style="font-size:11px;opacity:0.8;margin-bottom:6px">Gỗ: ${myWood}🪵</div>
      <div class="list">${rows}</div>
      <div style="display:flex;gap:6px;margin-top:8px">
        <button class="btn ${Game.demolishMode?'sel':''}" id="demoBtn" style="flex:1">${STRINGS.demolish}</button>
        <button class="btn" id="closeBuild" style="flex:1">${STRINGS.close}</button>
      </div>
      <div style="margin-top:6px;font-size:10px;opacity:0.7">Click/E để đặt · đứng gần công trình để xây</div>`;
    // paint row icons into this panel
    this.buildPanelEl.querySelectorAll('canvas[data-ic]').forEach(c=>{
      const x=c.getContext('2d'); x.imageSmoothingEnabled=false;
      const icon=SPR[c.dataset.ic]; if(icon) x.drawImage(icon,0,0,icon.width,icon.height,0,0,32,32);
    });
    this.buildPanelEl.querySelectorAll('[data-bsel]').forEach(r=>{ r.onclick=()=>{ Game.buildSel=r.dataset.bsel; Game.demolishMode=false; this.renderBuild(); }; });
    document.getElementById('demoBtn').onclick=()=>{ Game.demolishMode=!Game.demolishMode; if(Game.demolishMode) Game.buildSel=null; else Game.buildSel='fence'; this.renderBuild(); };
    document.getElementById('closeBuild').onclick=()=>{ toggleBuildMode(); };
  },

  /* ---- TUTORIAL TOASTS ---- */
  advanceTutorial(){
    // find first not-done index to show
    let idx=-1;
    for(let i=0;i<STRINGS.tut.length;i++){ if(!Game.tutDone[i]){ idx=i; break; } }
    this.showTutToast(idx);
  },
  showTutToast(idx){
    if(idx<0){ return; }
    if(this.tutShown===idx) return;
    this.tutShown=idx;
    this.toastsEl.innerHTML='';
    const t=document.createElement('div'); t.className='toast'; t.textContent=STRINGS.tut[idx];
    this.toastsEl.appendChild(t);
    requestAnimationFrame(()=>t.classList.add('show'));
  },
  hideTut(){ this.toastsEl.innerHTML=''; this.tutShown=-1; },

  /* ---- PET POPUP ---- */
  showPetPopup(p, screenX, screenY){
    const hearts=Math.round(p.happy/20);
    let hs=''; for(let i=0;i<5;i++) hs+= i<hearts?'♥':'♡';
    this.petPopEl.innerHTML=`
      <div class="pn">${p.name} <small style="opacity:0.6">(${PETS[p.species].name})</small></div>
      <div style="color:${PAL.HEART_PINK};font-size:15px;letter-spacing:2px">${hs}</div>
      <div style="font-size:11px;margin-top:4px">${STRINGS.hunger}: ${Math.round(p.hunger)}</div>
      <div class="bar"><i style="width:${p.hunger}%"></i></div>`;
    this.petPopEl.style.left=Math.min(window.innerWidth-180, screenX)+'px';
    this.petPopEl.style.top=Math.max(10, screenY-90)+'px';
    this.petPopEl.style.display='block';
    clearTimeout(this._petPopTO);
    this._petPopTO=setTimeout(()=>{ this.petPopEl.style.display='none'; },3500);
  }
};

function petDesc(id){
  if(id==='chicken') return 'đẻ trứng khi vui';
  if(id==='bunny') return 'thỉnh thoảng tìm hoa';
  if(id==='cat') return 'ngủ trưa dễ thương';
  if(id==='dog') return 'đi theo bạn khi rất vui';
  return '';
}

/* shop transactions removed — use Bag instead */

/* ============================ MOUSE / CLICK HANDLING ============================ */
let scale=1, offX=0, offY=0;
function screenToWorld(clientX, clientY){
  const rect=canvas.getBoundingClientRect();
  const cxr=(clientX-rect.left)/rect.width*VW;
  const cyr=(clientY-rect.top)/rect.height*VH;
  return { x: cxr+Cam.x, y: cyr+Cam.y };
}
canvas.addEventListener('mousemove', e=>{
  Input.usingMouse=true;
  const w=screenToWorld(e.clientX,e.clientY);
  Input.mouseWorld=w;
  Input.mouseTile={ x:Math.floor(w.x/TS), y:Math.floor(w.y/TS) };
});
canvas.addEventListener('mousedown', e=>{
  if(UI.paused||UI.modalOpen) return;
  Input.usingMouse=true;
  const w=screenToWorld(e.clientX,e.clientY);
  const tx=Math.floor(w.x/TS), ty=Math.floor(w.y/TS);
  // pet click -> popup
  const pet=petAtTile(tx,ty);
  if(pet && !Game.buildMode){ UI.showPetPopup(pet, e.clientX, e.clientY); return; }
  if(Game.buildMode){ Input.mouseTile={x:tx,y:ty}; tryPlaceAtGhost(); return; }
  // act on tile if adjacent to player
  const pdx=Math.abs(tx-Player.tileX()), pdy=Math.abs(ty-Player.tileY());
  if(pdx<=1 && pdy<=1){
    const slot=Player.hotbar[Player.sel];
    if(pet){ if(slot&&slot.type==='petfood'&&slot.count>0) feedPet(pet); else if(!slot||slot.type==='empty') strokePet(pet); return; }
    useItemOnTile(tx,ty);
  }
});
window.addEventListener('keydown', ()=>{ Input.usingMouse=false; });

/* ============================ SAVE / LOAD ============================ */
function saveGame(){
  try{
    const data={
      day:Game.day, dayTimer:Game.dayTimer,
      px:Player.x, py:Player.y, dir:Player.dir,
      hotbar:Player.hotbar, sel:Player.sel,
      bagSlots:Bag.slots,
      buildings:Game.buildings.map(b=>({id:b.id,tx:b.tx,ty:b.ty,starter:b.starter,buildStage:b.buildStage,buildTimer:b.buildTimer})),
      pets:Game.pets.map(p=>({species:p.species,name:p.name,x:p.x,y:p.y,hunger:p.hunger,happy:p.happy})),
      deadStumps:Game.deadStumps,
      growingTrees:Game.growingTrees,
      soil:World.soil, crop:World.crop,
      tutDone:Game.tutDone, muted:Audio.muted,
      windmillTimer:Game.windmillTimer,
      ver:SAVE_VER
    };
    localStorage.setItem(SAVE_KEY, JSON.stringify(data));
  }catch(e){}
}
function loadGame(){
  let raw=null;
  try{ raw=localStorage.getItem(SAVE_KEY); }catch(e){ raw=null; }
  if(!raw){ return false; }
  try{
    const d=JSON.parse(raw);
    // save version mismatch → discard old save, start new
    if((d.ver||0) < SAVE_VER){ try{ localStorage.removeItem(SAVE_KEY); }catch(e){} return false; }
    Game.day=d.day||1; Game.dayTimer=d.dayTimer||0;
    Player.x=d.px||30*TS; Player.y=d.py||24*TS; Player.dir=d.dir||'down';
    Player.hotbar=d.hotbar||[]; Player.sel=d.sel||0;
    Game.tutDone=d.tutDone||[];
    Audio.setMuted(!!d.muted);
    Game.windmillTimer=d.windmillTimer||0;
    Game.deadStumps=d.deadStumps||[];
    Game.growingTrees=d.growingTrees||[];
    Game.chopTarget=null; Player.chopping=false;
    // Bag
    Bag.init();
    if(d.bagSlots){ for(let i=0;i<Math.min(BAG_SIZE,d.bagSlots.length);i++) Bag.slots[i]=d.bagSlots[i]; }
    // fallback if old save does not have bagSlots
    else { Bag.add('tool','hoe',1,'Cuốc','ic_hoe'); Bag.add('tool','can',1,'Bình tưới','ic_can'); }
    // world
    World.init();
    if(d.soil) for(let y=0;y<Math.min(MAPH,d.soil.length);y++){ if(!d.soil[y]) continue; for(let x=0;x<Math.min(MAPW,d.soil[y].length);x++){ World.soil[y][x]=d.soil[y][x]; if(d.crop&&d.crop[y]) World.crop[y][x]=d.crop[y][x]||null; } }
    Game.buildings=[];
    for(const b of (d.buildings||[])){
      if(!BUILDS[b.id]) continue;
      const nb={id:b.id,tx:b.tx,ty:b.ty,fp:BUILDS[b.id].fp.slice(),anim:0,starter:b.starter,
                buildStage:b.buildStage!==undefined?b.buildStage:(BUILDS[b.id].stages||1),
                buildTimer:b.buildTimer||0};
      Game.buildings.push(nb);
    }
    rebuildOccupancy();
    generateNature();
    // restore natBlock for growing trees (after generateNature which sets natBlock for scenery)
    for(const g of Game.growingTrees) if(World.inBounds(g.tx,g.ty)) World.natBlock[g.ty][g.tx]=true;
    Player.x=Math.max(Player.w/2, Math.min(WORLD_W-Player.w/2, Player.x));
    Player.y=Math.max(Player.h/2, Math.min(WORLD_H-Player.h/2, Player.y));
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
  Player.x=30*TS; Player.y=24*TS; Player.dir='down'; Player.chopping=false;
  Player.init();
  // Create inventory with default items
  Bag.init();
  Bag.add('tool','hoe',1,'Cuốc','ic_hoe');
  Bag.add('tool','can',1,'Bình tưới','ic_can');
  Bag.add('tool','axe',1,'Rìu','ic_axe');
  Bag.add('seed','turnip',10,'Hạt củ cải','ic_seed_turnip');
  Bag.add('seed','wheat',8,'Hạt lúa mì','ic_seed_wheat');
  Bag.add('seed','carrot',6,'Hạt cà rốt','ic_seed_carrot');
  Bag.add('seed','eggplant',5,'Hạt cà tím','ic_seed_eggplant');
  Bag.add('seed','potato',5,'Hạt khoai tây','ic_seed_potato');
  Bag.add('seed','scallion',4,'Hạt hành lá','ic_seed_scallion');
  Bag.add('seed','rice',6,'Hạt lúa','ic_seed_rice');
  Bag.add('seed','flower',4,'Hạt hoa hồng','ic_seed_flower');
  Bag.add('treeseed','tree',3,'Hạt cây xanh','ic_treeseed_tree');
  Bag.add('treeseed','pine',2,'Hạt thông','ic_treeseed_pine');
  Bag.add('treeseed','fruit',2,'Hạt cây ăn quả','ic_treeseed_fruit');
  Bag.add('treeseed','willow',2,'Hạt liễu','ic_treeseed_willow');
  Bag.add('treeseed','bush',3,'Hạt bụi cây','ic_treeseed_bush');
  Bag.add('petfood','petfood',10,'Thức ăn thú','ic_petfood');
  generateWorld();
  Cam.x=Player.x-VW/2; Cam.y=Player.y-VH/2;
  UI.refreshHotbar(); UI.refreshDay(); UI.refreshWood();
  UI.hideTut();
  Game.tutShown=-1; UI.tutShown=-1;
  UI.advanceTutorial();
}

/* autosave */
setInterval(()=>{ if(!UI.modalOpen) saveGame(); }, 20000);
document.addEventListener('visibilitychange', ()=>{ if(document.hidden){ saveGame(); clearMovement(); } });
window.addEventListener('beforeunload', saveGame);

/* ============================ RESIZE / SCALING ============================ */
function resize(){
  const ww=window.innerWidth, wh=window.innerHeight;
  let s=Math.min(ww/VW, wh/VH);
  // integer scale if >= 1; Below 1 still use float so the mobile doesn't look too small
  if(s>=2) s=Math.floor(s);
  s=Math.max(s, Math.min(ww/VW, wh/VH)); // Do not cut smaller than necessary
  canvas.width=VW; canvas.height=VH;
  canvas.style.width=(VW*s)+'px';
  canvas.style.height=(VH*s)+'px';
  ctx.imageSmoothingEnabled=false;
}
window.addEventListener('resize', resize);

/* ============================ TOUCH CONTROLS ============================ */
// Only reveal & enable the joystick after a REAL touch happens. Many desktop
// browsers (esp. Windows) report `ontouchstart` even with no touchscreen, which
// previously showed a joystick that could stick and auto-drift the player.
function setupTouch(){
  const touchUI=document.getElementById('touchUI');
  const joy=document.getElementById('joy'), nub=document.getElementById('joyNub');
  const actBtn=document.getElementById('actBtn');
  let joyId=null, cx0=0, cy0=0;
  function resetJoy(){ joyId=null; Input.joy.active=false; Input.joy.dx=0; Input.joy.dy=0; nub.style.left='31px'; nub.style.top='31px'; }
  // reveal touch UI on first genuine touch anywhere
  window.addEventListener('touchstart', ()=>{ touchUI.style.display='block'; }, {passive:true, once:true});

  joy.addEventListener('touchstart', e=>{ e.preventDefault(); const t=e.changedTouches[0]; joyId=t.identifier; const r=joy.getBoundingClientRect(); cx0=r.left+r.width/2; cy0=r.top+r.height/2; Input.joy.active=true; },{passive:false});
  window.addEventListener('touchmove', e=>{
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
    for(const t of e.changedTouches){ if(t.identifier===joyId){ ended=true; } }
    if(ended || (e.touches && e.touches.length===0)) resetJoy(); // bulletproof reset
  }
  window.addEventListener('touchend', endTouch);
  window.addEventListener('touchcancel', endTouch);
  actBtn.addEventListener('touchstart', e=>{ e.preventDefault(); if(!UI.paused&&!UI.modalOpen) doAction(); },{passive:false});
}

/* ============================ GAME LOOP ============================ */
let lastT=performance.now();
function loop(now){
  let dt=(now-lastT)/1000; lastT=now;
  if(dt>0.05) dt=0.05; // clamp big gaps
  update(dt);
  render();
  // tutorial: ensure first toast shows on boot
  requestAnimationFrame(loop);
}

/* ============================ BOOT ============================ */
function boot(){
  bakeAll();
  Audio.init();
  resize();
  Player.init();
  Bag.init();
  const loaded=loadGame();
  if(!loaded){
    generateWorld();
    // Default items for new games (enough to experience right away)
    Bag.add('tool','hoe',1,'Cuốc','ic_hoe');
    Bag.add('tool','can',1,'Bình tưới','ic_can');
    Bag.add('tool','axe',1,'Rìu','ic_axe');
    // vegetables
    Bag.add('seed','turnip',10,'Hạt củ cải','ic_seed_turnip');
    Bag.add('seed','wheat',8,'Hạt lúa mì','ic_seed_wheat');
    Bag.add('seed','carrot',6,'Hạt cà rốt','ic_seed_carrot');
    Bag.add('seed','eggplant',5,'Hạt cà tím','ic_seed_eggplant');
    Bag.add('seed','potato',5,'Hạt khoai tây','ic_seed_potato');
    Bag.add('seed','scallion',4,'Hạt hành lá','ic_seed_scallion');
    Bag.add('seed','rice',6,'Hạt lúa','ic_seed_rice');
    Bag.add('seed','flower',4,'Hạt hoa hồng','ic_seed_flower');
    // like trees
    Bag.add('treeseed','tree',3,'Hạt cây xanh','ic_treeseed_tree');
    Bag.add('treeseed','pine',2,'Hạt thông','ic_treeseed_pine');
    Bag.add('treeseed','fruit',2,'Hạt cây ăn quả','ic_treeseed_fruit');
    Bag.add('treeseed','willow',2,'Hạt liễu','ic_treeseed_willow');
    Bag.add('treeseed','bush',3,'Hạt bụi cây','ic_treeseed_bush');
    Bag.add('petfood','petfood',10,'Thức ăn thú','ic_petfood');
    Bag.add('wood','wood',15,'Gỗ','ic_wood');
    Bag.add('crop','turnip',3,'Củ cải','ic_crop_turnip');
    Bag.add('crop','wheat',3,'Lúa mì','ic_crop_wheat');
    Bag.add('crop','carrot',2,'Cà rốt','ic_crop_carrot');
    Bag.add('crop','eggplant',2,'Cà tím','ic_crop_eggplant');
    Bag.add('crop','flower',2,'Hoa hồng','ic_crop_flower');
  }
  Cam.x=Math.max(0,Math.min(WORLD_W-VW, Player.x-VW/2));
  Cam.y=Math.max(0,Math.min(WORLD_H-VH, Player.y-VH/2));
  UI.init();
  setupTouch();
  // show first tutorial step
  UI.advanceTutorial();
  // resume audio on first interaction
  const resume=()=>{ if(Audio.ctx && Audio.ctx.state==='suspended') Audio.ctx.resume(); Audio.startAmbient(); Audio.startBgMusic(); window.removeEventListener('pointerdown',resume); window.removeEventListener('keydown',resume); };
  window.addEventListener('pointerdown',resume); window.addEventListener('keydown',resume);
  requestAnimationFrame(loop);
}
window.addEventListener('load', boot);
