/* ============================================================
   DECOR — Decorative objects & mosaics (detailed pixel art)
   Based on Exterior_Tileset, Nature_Tileset, GRASS+, Floor_Detail
   All sprites bake into SPR[] with prefix 'd_'
   ============================================================ */

function bakeDecor(){

  /* ---- Local palette (sticks to tileset color) ---- */
  // Warm wood planks (barrels, trunks, chairs, floors, counters)
  var PLK_HI='#d8b888', PLK='#bb8e57', PLK_MID='#8c6238', PLK_DK='#5e3f22', PLK_SH='#46301b';
  // Iron belt/hinge
  var IRON='#6a5e52', IRON_HI='#8a7e70', IRON_DK='#463d34';
  // Red-orange stall roof (awning)
  var AWN='#cf7a68', AWN_DK='#a8504a', AWN_HI='#e6a08e', AWN_CR='#f0e4cc', AWN_CRDK='#d6c5a4';
  // Lantern
  var LMP_PST='#4a5550', LMP_PST_HI='#5e6a64', LMP_FRM='#3a4540', LMP_GLS='#f6e6a0', LMP_GLOW='#fcf4cc', LMP_GLS_DK='#d8c070';
  // Campfire
  var FIRE_CORE='#fdf6d0', FIRE_Y='#f8e070', FIRE_O='#f0a040', FIRE_R='#df5e36', FIRE_DK='#a83a26';
  // Tent
  var TENT='#cf7468', TENT_DK='#a8504a', TENT_HI='#e29a8c', TENT_CR='#efe6d4', TENT_CRDK='#cdbf9f', TENT_SH='#7a3a36';
  // Hoa
  var FL_RED='#e05858', FL_RED_DK='#b83c3c', FL_BLU='#6a8ad8', FL_BLU_DK='#4a66b0',
      FL_YEL='#f2d65c', FL_YEL_DK='#cfa838', FL_PUR='#a878c8', FL_PUR_DK='#7e54a0', FL_CTR='#f8ecc0';
  // Boat
  var BOAT='#b58a56', BOAT_DK='#8a6238', BOAT_IN='#d8bc8a', BOAT_IN_DK='#b89868', BOAT_RIM='#6e4f30';
  var OL=PAL.OUTLINE;
  // PAL color alias is used a lot
  var STUMP=PAL.STUMP, STUMP_HI=PAL.STUMP_HI, STUMP_MID=PAL.STUMP_MID, STUMP_DK=PAL.STUMP_DK;
  var WOOD=PAL.WOOD, WOOD_MID=PAL.WOOD_MID, WOOD_DARK=PAL.WOOD_DARK, WOOD_HI=PAL.WOOD_HI;
  var ROCK=PAL.ROCK, ROCK_LT=PAL.ROCK_LT, ROCK_HI=PAL.ROCK_HI, ROCK_DK=PAL.ROCK_DK, ROCK_SH=PAL.ROCK_SH;
  var CLOUD_HI=PAL.CLOUD_HI;
  var CLOVER=PAL.CLOVER, CLOVER_DK=PAL.CLOVER_DK, FERN_HI=PAL.FERN_HI;
  var MUSH_STEM=PAL.MUSH_STEM, MUSH_CAP=PAL.MUSH_CAP, MUSH_CAP_HI=PAL.MUSH_CAP_HI;
  var LEAF=PAL.LEAF, LEAF_HI=PAL.LEAF_HI, CARROT_ORG=PAL.CARROT_ORG;
  var SAND_SOAK=PAL.SAND_SOAK;
  var GRASS_DARK=PAL.GRASS_DARK, GRASS_DEEP=PAL.GRASS_DEEP, GRASS_BASE=PAL.GRASS_BASE;

  /* ============================================================
     1. WOOD LOGS (d_log) — 32×15
     ============================================================ */
  { var c=mkCanvas(32,15), x=ctxOf(c);
    x.fillStyle='rgba(50,38,25,0.22)';
    x.beginPath(); x.ellipse(16,14,15,2,0,0,Math.PI*2); x.fill();
    // horizontal body
    px(x,OL,      3,2,27,11);
    px(x,STUMP,   4,3,25, 9);
    px(x,STUMP_HI,4,3,25, 2);
    px(x,STUMP,   4,5,25, 3);
    px(x,STUMP_MID,4,8,25, 3);
    px(x,STUMP_DK,4,10,25,2);
    // Bark veins along the trunk
    px(x,PLK_DK,  9,4,1,7); px(x,PLK_DK, 15,3,1,8);
    px(x,PLK_DK, 21,4,1,7); px(x,PLK_DK, 26,3,1,8);
    px(x,STUMP_HI,12,4,1,5); px(x,STUMP_HI,18,4,1,5);
    // left cut end — round five
    px(x,OL,     1,3,4,9);
    px(x,WOOD,   2,4,3,7);
    px(x,WOOD_MID,2,5,2,5);
    px(x,WOOD_HI,3,6,1,3);
    px(x,STUMP_DK,3,7,1,1);
    // right cutting head
    px(x,OL,     28,3,3,9);
    px(x,WOOD,   28,4,3,7);
    px(x,WOOD_MID,29,5,2,5);
    px(x,WOOD_HI,29,6,1,2);
    // Small mushrooms growing on wood
    px(x,MUSH_STEM,11,1,2,2); px(x,MUSH_CAP,10,0,4,2); px(x,MUSH_CAP_HI,11,0,1,1);
    SPR['d_log']=c; }

  /* ============================================================
     2. WOODEN BARREL (d_barrel) — 18×24
     ============================================================ */
  { var c=mkCanvas(18,24), x=ctxOf(c);
    x.fillStyle='rgba(50,38,25,0.22)';
    x.beginPath(); x.ellipse(9,23,7,2,0,0,Math.PI*2); x.fill();
    // per-row silhouette
    var rows=[[4,6,12],[5,5,13],[6,4,14],[7,3,15],[8,3,15],[9,3,15],[10,3,15],[11,3,15],
              [12,3,15],[13,3,15],[14,3,15],[15,3,15],[16,4,14],[17,4,14],[18,5,13],[19,5,13],[20,6,12]];
    for(var i=0;i<rows.length;i++){ px(x,OL,rows[i][1],rows[i][0],rows[i][2]-rows[i][1]+1,1); }
    // wooden surface
    px(x,PLK,    4,5,10,16);
    px(x,PLK_HI, 4,5, 3,16);
    px(x,PLK,    7,5, 3,16);
    px(x,PLK_MID,10,5,3,16);
    px(x,PLK_DK, 13,5,1,16);
    // vertical plank (split line)
    px(x,PLK_DK, 6,5,1,16); px(x,PLK_DK, 9,5,1,16); px(x,PLK_DK,12,5,1,16);
    // Upper & lower iron belt
    px(x,IRON,   3,7,12,2); px(x,IRON_HI,3,7,12,1);
    px(x,IRON,   3,17,12,2);px(x,IRON_HI,3,17,12,1);
    px(x,IRON_DK,3,8,12,1); px(x,IRON_DK,3,18,12,1);
    // top cover
    px(x,OL,     5,3,8,3);
    px(x,PLK_MID,6,4,6,2);
    px(x,PLK_HI, 6,4,3,1);
    px(x,PLK_DK, 6,5,6,1);
    SPR['d_barrel']=c; }

  /* ============================================================
     3. WOODEN COX (d_crate) — 20×19
     ============================================================ */
  { var c=mkCanvas(20,19), x=ctxOf(c);
    x.fillStyle='rgba(50,38,25,0.22)';
    x.beginPath(); x.ellipse(10,18,9,2,0,0,Math.PI*2); x.fill();
    px(x,OL,    2,3,16,14);
    px(x,PLK,   3,4,14,12);
    // bright frame
    px(x,PLK_HI,3,4,14,2);
    px(x,PLK_HI,3,4,2,12);
    px(x,PLK_MID,3,13,14,3);
    px(x,PLK_DK,14,4,3,12);
    // Diagonal wooden brace (X shape) + border
    px(x,PLK_DK, 3,9,14,1);   // horizontal in the middle
    px(x,PLK_DK, 9,4,1,12);   // along the middle
    // corner nail
    px(x,IRON,  4,5,1,1); px(x,IRON,15,5,1,1); px(x,IRON,4,14,1,1); px(x,IRON,15,14,1,1);
    px(x,IRON,  9,9,2,1);
    // highlight the top face
    px(x,PLK_HI,5,5,3,1); px(x,PLK_HI,11,5,3,1);
    SPR['d_crate']=c; }

  /* ============================================================
     4. WOODEN BENCH (d_bench) — 32×20
     ============================================================ */
  { var c=mkCanvas(32,20), x=ctxOf(c);
    x.fillStyle='rgba(50,38,25,0.20)';
    x.beginPath(); x.ellipse(16,19,14,2,0,0,Math.PI*2); x.fill();
    // backrest (2 horizontal bars)
    px(x,OL,   3,2,26,2); px(x,PLK,3,2,26,2); px(x,PLK_HI,4,2,24,1);
    px(x,OL,   3,5,26,2); px(x,PLK,3,5,26,2); px(x,PLK_HI,4,5,24,1);
    // sitting face
    px(x,OL,   2,9,28,4);
    px(x,PLK,  3,9,26,3);
    px(x,PLK_HI,3,9,26,1);
    px(x,PLK_MID,3,11,26,1);
    px(x,PLK_DK,3,12,26,1);
    // board along the seat
    px(x,PLK_DK,10,9,1,3); px(x,PLK_DK,21,9,1,3);
    // chair legs
    px(x,OL,   4,13,3,6); px(x,PLK_MID,5,13,2,6); px(x,PLK_DK,6,13,1,6);
    px(x,OL,  25,13,3,6); px(x,PLK_MID,26,13,2,6); px(x,PLK_DK,27,13,1,6);
    // Connecting backrest pillar
    px(x,PLK_MID,5,3,2,7); px(x,PLK_MID,25,3,2,7);
    SPR['d_bench']=c; }

  /* ============================================================
     5. STREET LIGHT (d_lantern) — TALL 16×64 (higher than people's heads)
     ============================================================ */
  { var c=mkCanvas(16,64), x=ctxOf(c);
    x.fillStyle='rgba(50,38,25,0.22)';
    x.beginPath(); x.ellipse(8,63,6,2,0,0,Math.PI*2); x.fill();
    // flared sole
    px(x,OL,     3,59,10,5);
    px(x,LMP_FRM,4,59, 8,4);
    px(x,LMP_PST_HI,4,59,8,1);
    px(x,OL,     5,57, 6,2);
    px(x,LMP_FRM,5,57, 6,1);
    // long column
    px(x,OL,     6,22, 4,37);
    px(x,LMP_PST,6,22, 3,37);
    px(x,LMP_PST_HI,6,22,1,37);
    px(x,LMP_FRM,9,22, 1,37);
    // decorative ring in the middle of the column
    px(x,LMP_FRM,5,40, 6,2); px(x,LMP_PST_HI,5,40,6,1);
    // supporting hand
    px(x,LMP_PST,4,24, 8,2); px(x,LMP_PST_HI,4,24,8,1);
    // light box (glass) — larger
    px(x,OL,     2,5, 12,18);
    px(x,LMP_FRM,3,6, 10,16);
    px(x,LMP_GLS,4,7,  8,14);
    px(x,LMP_GLOW,5,9, 6,11);
    px(x,FIRE_CORE,7,12,2,5);   // the fire inside
    px(x,LMP_GLS_DK,4,19,8,1);
    // glass frame (divided)
    px(x,LMP_FRM,8,7,1,14); px(x,LMP_FRM,4,13,8,1);
    // peak roof
    px(x,OL,     3,1,10,5);
    px(x,LMP_FRM,4,1, 8,4);
    px(x,LMP_PST_HI,5,1,4,1);
    px(x,LMP_FRM,7,0, 2,1);
    SPR['d_lantern']=c; }

  /* ============================================================
     6. DIRECTION COLUMN (d_signpost) — TALL 22×34
     ============================================================ */
  { var c=mkCanvas(22,34), x=ctxOf(c);
    x.fillStyle='rgba(50,38,25,0.22)';
    x.beginPath(); x.ellipse(9,33,6,2,0,0,Math.PI*2); x.fill();
    // column
    px(x,OL,    7,8,5,25);
    px(x,PLK_MID,8,8,3,25);
    px(x,PLK_HI, 8,8,1,25);
    px(x,PLK_DK,10,8,1,25);
    // right sign (arrow)
    px(x,OL,    9,4,12,6);
    px(x,PLK,  10,5, 9,4);
    px(x,PLK_HI,10,5, 9,1);
    px(x,PLK_DK,10,8, 9,1);
    px(x,OL,   19,4,2,6); px(x,OL,20,5,1,1); px(x,OL,20,8,1,1); // sharp nose
    px(x,PLK_MID,19,5,1,4);
    px(x,PLK_DK,12,6,5,1);  // fake letters
    // Small fruit sign
    px(x,OL,    1,12,9,5);
    px(x,PLK,   2,13,7,3);
    px(x,PLK_HI,2,13,7,1);
    px(x,OL,    0,12,2,5); px(x,PLK_MID,1,13,1,3);
    px(x,PLK_DK,3,14,4,1);
    SPR['d_signpost']=c; }

  /* ============================================================
     7. WOODEN SIGNBOARD (d_signboard) — 26×22
     ============================================================ */
  { var c=mkCanvas(26,22), x=ctxOf(c);
    x.fillStyle='rgba(50,38,25,0.20)';
    x.beginPath(); x.ellipse(13,21,9,2,0,0,Math.PI*2); x.fill();
    // 2 piles
    px(x,OL,   4,9,3,12); px(x,PLK_MID,5,9,2,12); px(x,PLK_DK,6,9,1,12);
    px(x,OL,  19,9,3,12); px(x,PLK_MID,20,9,2,12);px(x,PLK_DK,21,9,1,12);
    // table
    px(x,OL,   2,2,22,11);
    px(x,PLK,  3,3,20,9);
    px(x,PLK_HI,3,3,20,2);
    px(x,PLK_MID,3,9,20,2);
    px(x,PLK_DK,3,11,20,1);
    // horizontal plank
    px(x,PLK_DK,3,6,20,1);
    // fake letters (khắc)
    px(x,PLK_SH,6,5,5,1); px(x,PLK_SH,13,5,7,1);
    px(x,PLK_SH,6,9,9,1);
    // 4 corner nails
    px(x,IRON,4,4,1,1); px(x,IRON,21,4,1,1); px(x,IRON,4,10,1,1); px(x,IRON,21,10,1,1);
    SPR['d_signboard']=c; }

  /* ============================================================
     8. MULTI-COLOR FLOWERS (d_flower_red/blue/yellow/purple) — 14×13
     ============================================================ */
  // TALL FLOWERS — many flowers scattered on 1 cell (16×22, ​​anchored at the bottom of the cell). Lay with the wind (SWAY_FLAT).
  function bakeFlower(name,petal,petalDk){
    var c=mkCanvas(16,22), x=ctxOf(c);
    var G=GRASS_DARK, GD=GRASS_DEEP, GB=GRASS_BASE;
    function stem(sx,topY,h){ px(x,G,sx,topY,1,h); px(x,GD,sx,topY+(h>>1),1,h-(h>>1)); }
    function bloom(bx,by){            // 4×4 large cotton
      px(x,petalDk,bx,by,4,4); px(x,petal,bx+1,by,2,1); px(x,petal,bx,by+1,4,2);
      px(x,petal,bx+1,by+3,2,1); px(x,FL_CTR,bx+1,by+1,2,2);
    }
    function bloomSm(bx,by){          // small cotton 3×3
      px(x,petalDk,bx,by,3,3); px(x,petal,bx,by,3,2); px(x,FL_CTR,bx+1,by+1,1,1);
    }
    // grass at the base of the cluster
    px(x,GB,2,18,2,3); px(x,GB,12,18,2,3); px(x,GD,7,19,2,3); px(x,GB,5,20,1,2); px(x,GB,10,20,1,2);
    // 5 different high and low stems
    stem(3,9,12);    // left
    stem(7,4,17);    // middle highest
    stem(11,8,13);   // right
    stem(5,13,8);    // front-left low
    stem(10,14,7);   // front-right low
    // Small leaves on stem
    px(x,GB,2,12,2,1); px(x,GB,12,11,2,1); px(x,GB,8,9,2,1);
    // Flowers at the tip of each stem (far → near so that the previous flower weighs on the next flower)
    bloomSm(2,6); bloom(5,1); bloomSm(10,5); bloomSm(4,10); bloomSm(9,11);
    SPR[name]=c;
  }
  bakeFlower('d_flower_red', FL_RED, FL_RED_DK);
  bakeFlower('d_flower_blue',FL_BLU, FL_BLU_DK);
  bakeFlower('d_flower_yellow',FL_YEL,FL_YEL_DK);
  bakeFlower('d_flower_purple',FL_PUR,FL_PUR_DK);
  // 4 NEW colors → all 8 color ranges for the flower garden
  bakeFlower('d_flower_orange','#f2954c','#cf6a2a');
  bakeFlower('d_flower_pink',  '#f08ab0','#d05f8c');
  bakeFlower('d_flower_white', '#f4f0e8','#d2c8b6');
  bakeFlower('d_flower_green', '#86cc5c','#57983a');

  /* ============================================================
     9. Mossrock (d_mossrock) — 26×19
     ============================================================ */
  { var c=mkCanvas(26,19), x=ctxOf(c);
    x.fillStyle='rgba(50,38,25,0.20)';
    x.beginPath(); x.ellipse(13,18,12,2,0,0,Math.PI*2); x.fill();
    // stone block
    px(x,OL,    3,6,20,11);
    px(x,ROCK,  4,7,18, 9);
    px(x,ROCK_LT,4,7,11, 6);
    px(x,ROCK_HI,5,8, 7, 4);
    px(x,CLOUD_HI,6,8, 3, 1);
    px(x,ROCK_DK,17,8, 5, 7);
    px(x,ROCK_SH,4,14,18,2);
    // cracked pattern
    px(x,ROCK_DK,11,9,1,4); px(x,ROCK_DK,9,12,4,1);
    // covered with moss
    px(x,CLOVER_DK,5,6,14,2); px(x,CLOVER,5,6,11,1);
    px(x,CLOVER_DK,4,7,3,2); px(x,CLOVER,4,7,2,1);
    px(x,CLOVER_DK,15,7,5,2); px(x,CLOVER,16,7,3,1);
    px(x,FERN_HI,7,6,2,1); px(x,FERN_HI,12,6,2,1);
    SPR['d_mossrock']=c; }

  /* ============================================================
     10. Puddle (d_puddle) — 28×14, flat on the ground
     ============================================================ */
  { var c=mkCanvas(28,14), x=ctxOf(c);
    // moist soil border
    px(x,SAND_SOAK,3,4,22,8); px(x,SAND_SOAK,6,2,16,2); px(x,SAND_SOAK,6,12,16,1);
    // water surface
    px(x,PAL.WATER_PALE,5,4,18,7);
    px(x,PAL.WATER_PALE,8,3,12,1); px(x,PAL.WATER_PALE,8,11,12,1);
    px(x,PAL.WATER_MID,6,7,16,4);
    px(x,PAL.WATER_SURF,7,4,12,2);
    // reflective highlights
    px(x,PAL.WATER_HI,9,5,6,1); px(x,PAL.WATER_HI,11,8,4,1);
    px(x,PAL.WATER_GLINT,10,5,3,1);
    SPR['d_puddle']=c; }

  /* ============================================================
     11. STONE FENCE (d_stonefence) — 24×20
     ============================================================ */
  { var c=mkCanvas(24,20), x=ctxOf(c);
    x.fillStyle='rgba(50,38,25,0.20)';
    x.beginPath(); x.ellipse(12,19,11,2,0,0,Math.PI*2); x.fill();
    // Low stone wall — 2 rows of blocks
    px(x,OL,   1,7,22,11);
    // bottom row
    px(x,ROCK, 2,12,20,5);
    px(x,ROCK_LT,2,12,20,2);
    px(x,ROCK_DK,2,16,20,1);
    px(x,ROCK_SH,8,12,1,5); px(x,ROCK_SH,15,12,1,5);  // mortar joints
    // upper row (off block)
    px(x,ROCK, 3,8,18,4);
    px(x,ROCK_LT,3,8,18,2);
    px(x,ROCK_HI,4,8,6,1);
    px(x,ROCK_SH,11,8,1,4); px(x,ROCK_SH,5,8,1,4); px(x,ROCK_SH,17,8,1,4);
    // highlight stone cap
    px(x,CLOUD_HI,5,8,2,1); px(x,CLOUD_HI,13,8,2,1);
    // wall moss
    px(x,CLOVER_DK,2,16,5,1); px(x,CLOVER_DK,16,16,5,1);
    SPR['d_stonefence']=c; }

  /* ============================================================
     12. ARCH STONE GATE (d_stonegate) — TALL 42×66 (passable)
     ============================================================ */
  { var c=mkCanvas(42,66), x=ctxOf(c);
    x.fillStyle='rgba(50,38,25,0.22)';
    x.beginPath(); x.ellipse(21,65,18,3,0,0,Math.PI*2); x.fill();
    // 2 tall pillars
    px(x,OL,    1,16,11,49);  px(x,OL,30,16,11,49);
    px(x,ROCK,  2,17, 9,48);  px(x,ROCK,31,17, 9,48);
    px(x,ROCK_LT,2,17, 4,48); px(x,ROCK_LT,31,17,4,48);
    px(x,ROCK_HI,2,17, 2,16); px(x,ROCK_HI,31,17,2,16);
    px(x,ROCK_DK,9,18, 2,46); px(x,ROCK_DK,38,18,2,46);
    // Horizontal rock vein (stack)
    for(var gy=23;gy<65;gy+=7){ px(x,ROCK_SH,2,gy,9,1); px(x,ROCK_SH,31,gy,9,1); }
    px(x,CLOUD_HI,3,18,3,1); px(x,CLOUD_HI,32,18,3,1);
    // The arch connects 2 pillars
    px(x,OL,    1,2,40,15);
    px(x,ROCK,  2,3,38,13);
    px(x,ROCK_LT,2,3,38,4);
    px(x,ROCK_HI,3,3,16,2);
    px(x,ROCK_DK,2,13,38,3);
    // The base of the arch curves inwards (suggesting a hole).
    px(x,ROCK_DK,11,14,4,3); px(x,ROCK_DK,27,14,4,3);
    px(x,ROCK_SH,12,16,3,2); px(x,ROCK_SH,27,16,3,2);
    // keystone
    px(x,OL,    18,1,6,5); px(x,ROCK_HI,19,2,4,3); px(x,ROCK_SH,20,5,2,9);
    // arch circuit
    px(x,ROCK_SH,9,7,2,7); px(x,ROCK_SH,31,7,2,7);
    px(x,ROCK_SH,15,4,1,3); px(x,ROCK_SH,26,4,1,3);
    // hanging vines
    px(x,CLOVER_DK,6,16,2,8); px(x,CLOVER,6,16,1,6); px(x,FERN_HI,6,15,2,2);
    px(x,CLOVER_DK,34,16,2,9); px(x,CLOVER,35,16,1,6); px(x,FERN_HI,34,15,2,2);
    px(x,CLOVER_DK,20,15,2,5); px(x,CLOVER,20,15,1,4);
    SPR['d_stonegate']=c; }

  /* ============================================================
     13. BOAT mooring post (d_mooringpost) — 10×22
     ============================================================ */
  { var c=mkCanvas(10,22), x=ctxOf(c);
    x.fillStyle='rgba(50,38,25,0.22)';
    x.beginPath(); x.ellipse(5,21,4,1.5,0,0,Math.PI*2); x.fill();
    px(x,OL,   2,4,6,17);
    px(x,PLK_MID,3,4,4,17);
    px(x,PLK_HI,3,4,1,17);
    px(x,PLK_DK,6,4,1,17);
    // round top
    px(x,OL,   2,2,6,3);
    px(x,PLK,  3,2,4,2);
    px(x,PLK_HI,3,2,2,1);
    // wrapped rope
    px(x,WOOD_DARK,2,9,6,2); px(x,STUMP_HI,2,9,6,1);
    px(x,WOOD_DARK,1,11,2,2);  // rope hanging down
    SPR['d_mooringpost']=c; }

  /* ============================================================
     14. WOODEN BOAT (d_boat) — 42×22, floating on water
     ============================================================ */
  { var c=mkCanvas(42,22), x=ctxOf(c);
    // water bubbles under the boat
    x.fillStyle='rgba(40,80,75,0.22)';
    x.beginPath(); x.ellipse(21,19,19,3,0,0,Math.PI*2); x.fill();
    // boat body (boat shape, pointed nose at both ends)
    var hull=[[6,4,37],[7,3,38],[8,2,39],[9,2,39],[10,3,38],[11,5,36],[12,8,33]];
    for(var i=0;i<hull.length;i++){ px(x,OL,hull[i][1],hull[i][0],hull[i][2]-hull[i][1]+1,1); }
    // boat bed
    px(x,BOAT_IN, 4,5,34,4);
    px(x,BOAT_IN_DK,4,8,34,2);
    px(x,BOAT_IN_DK,6,5,2,4); px(x,BOAT_IN_DK,34,5,2,4);
    // outer edge
    px(x,BOAT,    3,7,36,3);
    px(x,BOAT,    5,10,32,2);
    px(x,BOAT_DK, 4,11,34,2);
    px(x,BOAT_RIM,3,7,36,1);
    // sitting board (2 horizontal bars)
    px(x,BOAT_DK,13,5,3,4); px(x,BOAT,13,5,3,1);
    px(x,BOAT_DK,26,5,3,4); px(x,BOAT,26,5,3,1);
    // curved nose & tail
    px(x,BOAT_RIM,2,8,2,2); px(x,BOAT_RIM,38,8,2,2);
    px(x,BOAT_DK,2,8,2,1); px(x,BOAT_DK,38,8,2,1);
    // The oar is placed horizontally
    px(x,PLK_DK,16,3,14,1); px(x,PLK_MID,16,3,14,1);
    px(x,PLK,   28,2,6,1);  // Cheo village
    px(x,PLK_DK,28,3,6,1);
    SPR['d_boat']=c; }

  /* ============================================================
     15. CAMPfire (d_campfire) — 30×26
     ============================================================ */
  { var c=mkCanvas(30,26), x=ctxOf(c);
    x.fillStyle='rgba(40,30,20,0.25)';
    x.beginPath(); x.ellipse(15,24,13,3,0,0,Math.PI*2); x.fill();
    // stone ring around the fire
    var stones=[[2,18],[7,21],[14,22],[21,21],[26,18],[24,14],[4,14]];
    for(var i=0;i<stones.length;i++){
      var sx=stones[i][0], sy=stones[i][1];
      px(x,OL,sx,sy,5,4); px(x,ROCK,sx+1,sy+1,3,2); px(x,ROCK_HI,sx+1,sy+1,2,1); px(x,ROCK_DK,sx+3,sy+2,1,1);
    }
    // Crossed wooden firewood
    px(x,OL,    7,17,16,3);
    px(x,STUMP, 8,17,14,2); px(x,STUMP_HI,8,17,14,1); px(x,WOOD,9,17,2,2); px(x,WOOD,20,17,2,2);
    px(x,OL,    9,19,14,2);
    px(x,STUMP_MID,9,19,12,1);
    // flame (multi-layered, will flicker if desired — static here)
    px(x,FIRE_R,  11,9,8,9);
    px(x,FIRE_R,  10,12,10,5);
    px(x,FIRE_O,  12,8,6,9);
    px(x,FIRE_O,  11,13,8,4);
    px(x,FIRE_Y,  13,9,4,7);
    px(x,FIRE_Y,  12,12,6,3);
    px(x,FIRE_CORE,14,11,2,4);
    // Sparks flew
    px(x,FIRE_Y,16,5,1,1); px(x,FIRE_O,12,4,1,1); px(x,FIRE_CORE,15,2,1,1);
    SPR['d_campfire']=c; }

  /* ============================================================
     16. CAMPING TENT (d_tent) — TALL 46×40
     ============================================================ */
  { var c=mkCanvas(46,40), x=ctxOf(c);
    x.fillStyle='rgba(50,38,25,0.22)';
    x.beginPath(); x.ellipse(23,39,21,3,0,0,Math.PI*2); x.fill();
    // per-row silhouette
    for(var ry=6;ry<=36;ry++){
      var half=Math.round((ry-6)*0.62)+1;
      var xl=23-half, w=half*2;
      px(x,OL,xl-1,ry,w+2,1);
    }
    // fabric side left (light) / right (dark)
    for(var ry=7;ry<=35;ry++){
      var half=Math.round((ry-6)*0.62);
      px(x,TENT,    23-half,ry,half,1);     // left
      px(x,TENT_DK, 23,ry,half,1);          // right tối
    }
    px(x,TENT_HI,  20,9,2,22);             // Bright vein of left tentacle
    px(x,TENT_SH,  24,9,2,24);             // Live ball right
    // Horizontal decorative stripes
    px(x,TENT_CR, 10,26,26,2); px(x,TENT_CRDK,10,28,26,1);
    px(x,TENT_CR, 14,18,18,2); px(x,TENT_CRDK,14,20,18,1);
    // tent door (open triangle)
    px(x,TENT_SH, 19,22,8,14);
    px(x,TENT_DK, 20,23,6,13);
    px(x,OL,      23,22,1,14);            // middle door gap
    px(x,TENT_CR, 18,22,2,14); px(x,TENT_CR,26,22,2,14);  // rolling door flap
    // top post & rope
    px(x,OL,     22,2,3,5); px(x,PLK_MID,22,2,2,5);
    px(x,PLK_HI, 22,2,1,3);
    px(x,WOOD_DARK,24,7,10,1);  // right tension string
    px(x,WOOD_DARK,12,7,10,1);  // left tension string
    px(x,OL,9,34,2,3); px(x,OL,35,34,2,3); // soil pile
    SPR['d_tent']=c; }

  /* ============================================================
     17. WATER WELL (d_well) — TALL 44×58 (roof over head)
     ============================================================ */
  { var c=mkCanvas(44,58), x=ctxOf(c);
    x.fillStyle='rgba(50,38,25,0.22)';
    x.beginPath(); x.ellipse(22,57,17,3,0,0,Math.PI*2); x.fill();
    // stone well wall (higher)
    px(x,OL,    5,37,34,19);
    px(x,ROCK,  6,38,32,17);
    px(x,ROCK_LT,6,38,14,16);
    px(x,ROCK_HI,7,39, 8, 5);
    px(x,ROCK_DK,31,40, 7,14);
    px(x,ROCK_SH,6,52,32,2);
    // stone block (mạch)
    px(x,ROCK_SH,14,38,1,16); px(x,ROCK_SH,22,38,1,16); px(x,ROCK_SH,30,38,1,16);
    px(x,ROCK_SH,6,45,32,1);
    px(x,CLOUD_HI,8,39,3,1); px(x,CLOUD_HI,16,46,3,1);
    // well mouth + water
    px(x,OL,    9,35,26,5);
    px(x,'#2e4a46',11,36,22,3);
    px(x,PAL.WATER_DEEP,12,36,20,2);
    px(x,PAL.WATER_HI,17,36,6,1); px(x,PAL.WATER_GLINT,20,36,2,1);
    // moss at the foot of the well
    px(x,CLOVER_DK,6,51,6,2); px(x,CLOVER,7,51,4,1);
    px(x,CLOVER_DK,29,52,7,2); px(x,CLOVER,30,52,4,1);
    // 2 roof support columns (high)
    px(x,OL,    8,14,4,24); px(x,PLK_MID,9,14,2,24); px(x,PLK_HI,9,14,1,24); px(x,PLK_DK,10,14,1,24);
    px(x,OL,   32,14,4,24); px(x,PLK_MID,33,14,2,24);px(x,PLK_HI,33,14,1,24);px(x,PLK_DK,34,14,1,24);
    // rotating shaft + crank
    px(x,WOOD_DARK,11,18,22,2); px(x,WOOD,11,18,22,1);
    px(x,IRON,    6,17,3,4); px(x,IRON_HI,6,17,1,4);  // left crank
    // rope + bucket
    px(x,WOOD_DARK,21,20,1,8);
    px(x,OL,    17,28,10,8);
    px(x,PLK,   18,29,8,6);
    px(x,PLK_HI,18,29,8,1);
    px(x,IRON,  18,31,8,1); px(x,IRON,18,34,8,1);
    px(x,PLK_DK,18,35,8,1);
    px(x,IRON,  18,27,8,1);  // bucket handle
    // well roof (wooden gable) — lower support
    px(x,OL,    2,12,40,3);
    for(var ry=0;ry<6;ry++){
      var w=6+ry*6; var xl=22-w/2|0;
      px(x,ry<3?AWN:STUMP_MID,xl,12-ry,w,1);
    }
    // detailed tiled roof
    px(x,OL,    3,10,38,2);
    px(x,AWN,   4,8,36,3);
    px(x,AWN_HI,5,8,34,1);
    px(x,AWN_DK,4,10,36,1);
    px(x,AWN,   9,5,26,3);
    px(x,AWN_HI,10,5,24,1);
    px(x,AWN,  15,2,14,3);
    px(x,AWN_HI,16,2,12,1);
    px(x,OL,   20,1,4,1);  // top
    // tile lines
    px(x,AWN_DK,11,6,1,5); px(x,AWN_DK,21,3,1,8); px(x,AWN_DK,30,6,1,5);
    SPR['d_well']=c; }

  /* ============================================================
     18. MARKET STALL / STALL (d_marketstall) — TALL 64×56
     ============================================================ */
  { var c=mkCanvas(64,56), x=ctxOf(c);
    x.fillStyle='rgba(50,38,25,0.22)';
    x.beginPath(); x.ellipse(32,55,28,3,0,0,Math.PI*2); x.fill();
    // 2 support columns
    px(x,OL,    4,18,5,36); px(x,PLK_MID,5,18,3,36); px(x,PLK_HI,5,18,1,36); px(x,PLK_DK,7,18,1,36);
    px(x,OL,   55,18,5,36); px(x,PLK_MID,56,18,3,36);px(x,PLK_HI,56,18,1,36);px(x,PLK_DK,58,18,1,36);
    // wooden counter
    px(x,OL,    2,38,60,8);
    px(x,PLK,   3,39,58,6);
    px(x,PLK_HI,3,39,58,2);
    px(x,PLK_MID,3,43,58,1);
    px(x,PLK_DK,3,44,58,1);
    // boards along the table top
    for(var bx=10;bx<60;bx+=8) px(x,PLK_DK,bx,39,1,6);
    // ===== awning =====
    px(x,OL,    0,6,64,4);
    px(x,PLK_DK,1,9,62,2);   // horizontal beams supporting the roof
    // Sloping roof with red-cream stripes
    for(var mx=0;mx<64;mx+=8){
      px(x,AWN,   mx,3,4,5);
      px(x,AWN_CR,mx+4,3,4,5);
    }
    px(x,AWN_HI, 0,3,64,1);
    px(x,OL,     0,2,64,1);
    // serrated fringe
    for(var mx=0;mx<64;mx+=8){
      px(x,AWN,   mx,8,4,3); px(x,AWN_DK,mx,10,4,1);
      px(x,AWN_CR,mx+4,8,4,2); px(x,AWN_CRDK,mx+4,10,4,1);
      // sharp nose răng cưa
      px(x,AWN,mx+1,11,2,1); px(x,AWN_CR,mx+5,11,2,1);
    }
    // ===== goods on counter =====
    // vegetable basket (left)
    px(x,OL,   9,30,12,9); px(x,STUMP_MID,10,31,10,7); px(x,STUMP,10,31,10,2);
    px(x,STUMP_DK,10,36,10,2);
    px(x,CARROT_ORG,11,29,2,3); px(x,LEAF,11,28,2,1);   // carrot
    px(x,CARROT_ORG,14,29,2,3); px(x,LEAF,14,28,2,1);
    px(x,FL_RED,17,30,2,2); px(x,FL_RED,12,31,2,2);     // tomato
    px(x,LEAF_HI,15,31,3,2);
    // stack of squash/fruit (middle)
    px(x,OL,   27,31,11,8); px(x,'#d99a4e',28,32,9,6); px(x,'#e8b870',28,32,9,2);
    px(x,'#b87a38',28,36,9,1); px(x,LEAF,32,30,2,2);
    // small barrel (right) + apple
    px(x,OL,   43,30,12,9); px(x,PLK,44,31,10,7); px(x,PLK_HI,44,31,10,2); px(x,PLK_DK,44,36,10,2);
    px(x,IRON,44,33,10,1);
    px(x,FL_RED,45,29,2,2); px(x,FL_RED,48,29,2,2); px(x,FL_RED,51,29,2,2);
    px(x,LEAF_HI,46,29,1,1); px(x,LEAF_HI,49,29,1,1);
    // table giá treo
    px(x,OL,   24,13,16,8); px(x,PLK,25,14,14,6); px(x,PLK_HI,25,14,14,1);
    px(x,PLK_SH,27,16,10,1); px(x,PLK_SH,27,18,7,1);
    px(x,WOOD_DARK,31,11,2,3);  // hanging rope
    SPR['d_marketstall']=c; }

  /* ============================================================
     19. WOODEN FLOOR/DOCK (d_dock) — 56×34, flat, water overflow
     ============================================================ */
  { var c=mkCanvas(56,34), x=ctxOf(c);
    // underwater ball
    x.fillStyle='rgba(40,80,75,0.18)';
    x.beginPath(); x.ellipse(30,30,26,4,0,0,Math.PI*2); x.fill();
    // ===== wooden floor =====
    px(x,OL,    2,8,52,20);
    px(x,PLK,   3,9,50,18);
    px(x,PLK_HI,3,9,50,2);
    px(x,PLK_MID,3,24,50,2);
    px(x,PLK_DK,3,26,50,1);
    // vertical plank (joint line)
    for(var py2=12;py2<27;py2+=4){ px(x,PLK_DK,3,py2,50,1); px(x,PLK_HI,3,py2+1,50,1); }
    // nail
    for(var px2=8;px2<52;px2+=12){ px(x,IRON,px2,10,1,1); px(x,IRON,px2,25,1,1); }
    // ===== 4 corner pillars =====
    function post(px3,py3){
      px(x,OL,px3,py3,5,7); px(x,PLK_MID,px3+1,py3,3,7); px(x,PLK_HI,px3+1,py3,1,7); px(x,PLK_DK,px3+3,py3,1,7);
      px(x,OL,px3,py3-2,5,3); px(x,PLK,px3+1,py3-2,3,2);
    }
    post(4,27); post(47,27); post(4,5); post(47,5);
    // ===== bucket + fishing rod for angle =====
    px(x,OL,   7,18,7,7); px(x,PLK,8,19,5,5); px(x,IRON,8,21,5,1); px(x,PLK_DK,8,23,5,1);
    px(x,WOOD_DARK,44,4,1,18); px(x,WOOD,44,4,1,1);  // fishing rod
    px(x,WOOD_DARK,45,4,8,1);
    px(x,IRON_HI,52,4,1,4);   // fishing line
    SPR['d_dock']=c; }

  /* ============================================================
     20. HONEYCOMB (d_beehive) — TALL 24×36 (straw skep + bees)
     ============================================================ */
  { var c=mkCanvas(24,36), x=ctxOf(c);
    x.fillStyle='rgba(50,38,25,0.22)'; x.beginPath(); x.ellipse(12,35,11,3,0,0,Math.PI*2); x.fill();
    var SK='#d8b86a',SKD='#b08a3e',SKH='#ecd49a';
    px(x,OL,4,30,16,4); px(x,PLK_MID,5,31,14,2); px(x,PLK_DK,5,33,14,1);   // pedestal
    px(x,OL,3,8,18,23); px(x,SK,4,9,16,21);                                // skep arch
    for(var br=11;br<30;br+=4){ px(x,SKD,4,br,16,1); }                     // straw rim
    px(x,SKD,14,10,6,20); px(x,SKH,5,10,4,18);                             // glossy/bright
    px(x,OL,9,25,5,3); px(x,'#2a1c10',10,26,3,2);                          // nest door
    px(x,OL,9,5,6,4); px(x,SKD,10,6,4,2); px(x,SKH,10,5,2,1);             // top knob
    px(x,'#e3cc8f',1,15,2,1); px(x,'#9b8268',1,15,1,1);                    // ong bay
    px(x,'#e3cc8f',21,20,2,1); px(x,'#9b8268',22,20,1,1);
    SPR['d_beehive']=c; }

  /* ============================================================
     21. SCARECROW (d_scarecrow) — TALL 24×46
     ============================================================ */
  { var c=mkCanvas(24,46), x=ctxOf(c);
    x.fillStyle='rgba(50,38,25,0.22)'; x.beginPath(); x.ellipse(12,45,9,3,0,0,Math.PI*2); x.fill();
    var SH='#9aa86a',SHD='#76864a',ST='#e3cc8f',STD='#c0a050';
    px(x,OL,10,14,4,31); px(x,PLK_MID,10,14,2,31); px(x,PLK_DK,13,14,1,31); // vertical pile
    px(x,OL,2,18,20,3); px(x,PLK_MID,2,19,20,1);                            // tay ngang
    px(x,OL,5,20,14,12); px(x,SH,6,21,12,10); px(x,SHD,6,28,12,2); px(x,SHD,12,21,1,10); // shirt
    px(x,ST,1,19,5,2); px(x,ST,18,19,5,2);                                  // straw sleeve
    px(x,STD,2,21,2,2); px(x,STD,20,21,2,2);
    px(x,OL,7,6,10,11); px(x,'#d8c48a',8,7,8,9); px(x,STD,8,15,8,1);        // straw bag head
    px(x,OL,9,10,2,2); px(x,OL,13,10,2,2); px(x,OL,10,13,5,1);             // eyes + mouth
    px(x,OL,4,3,16,4); px(x,'#b08a4e',5,4,14,2); px(x,'#8a6a38',5,6,14,1);  // hat brim
    px(x,OL,9,0,6,4); px(x,'#b08a4e',10,1,4,3);                             // top nón
    px(x,ST,6,31,2,4); px(x,ST,16,31,2,4); px(x,ST,11,16,2,2);             // straw sticks out
    SPR['d_scarecrow']=c; }

  /* ============================================================
     22. FOUNTAIN (d_fountain) — TALL 44×40
     ============================================================ */
  { var c=mkCanvas(44,40), x=ctxOf(c);
    x.fillStyle='rgba(50,38,25,0.22)'; x.beginPath(); x.ellipse(22,39,19,3,0,0,Math.PI*2); x.fill();
    px(x,OL,4,26,36,12); px(x,ROCK,5,27,34,10); px(x,ROCK_LT,5,27,16,9); px(x,ROCK_HI,6,28,8,3);
    px(x,ROCK_DK,33,28,6,8); px(x,ROCK_SH,5,35,34,2);                       // bottom tank
    px(x,PAL.WATER_MID,8,28,28,5); px(x,PAL.WATER_SURF,10,28,22,2); px(x,PAL.WATER_HI,12,28,8,1);
    px(x,OL,18,12,8,16); px(x,ROCK,19,12,6,15); px(x,ROCK_LT,19,12,2,15); px(x,ROCK_DK,24,13,1,14); // pillar
    px(x,OL,13,16,18,5); px(x,ROCK,14,17,16,3); px(x,PAL.WATER_SURF,16,17,12,1); // upstairs tank
    px(x,ROCK_HI,21,8,2,5);                                                 // faucet
    px(x,PAL.WATER_HI,21,3,2,6); px(x,PAL.WATER_GLINT,21,2,1,2);            // trickle
    px(x,PAL.WATER_SURF,18,6,1,4); px(x,PAL.WATER_SURF,25,6,1,4);           // torn on both sides
    SPR['d_fountain']=c; }

  /* ============================================================
     23. TRellis (d_trellis) — TALL 30×42 (can pass through)
     ============================================================ */
  { var c=mkCanvas(30,42), x=ctxOf(c);
    x.fillStyle='rgba(50,38,25,0.20)'; x.beginPath(); x.ellipse(15,41,12,2,0,0,Math.PI*2); x.fill();
    px(x,OL,2,8,4,33); px(x,PLK,3,8,2,33); px(x,PLK_HI,3,8,1,33);          // pillar trái
    px(x,OL,24,8,4,33); px(x,PLK,25,8,2,33); px(x,PLK_HI,25,8,1,33);       // pillar phải
    px(x,OL,2,4,26,5); px(x,PLK,3,5,24,3); px(x,PLK_HI,3,5,24,1);          // arch
    for(var lx2=7;lx2<24;lx2+=5){ px(x,PLK_MID,lx2,9,1,29); }              // vertical grid
    for(var ly2=15;ly2<40;ly2+=8){ px(x,PLK_MID,3,ly2,24,1); }            // horizontal grid
    var FOL='#6aa058',FOLD='#4c7838';
    px(x,FOL,0,5,9,6); px(x,FOLD,0,9,9,2); px(x,FOL,21,5,9,6); px(x,FOLD,21,9,9,2); px(x,FOL,10,2,10,5); // Domed climbing leaves
    px(x,FL_RED,3,5,2,2); px(x,FL_YEL,7,4,2,2); px(x,FL_PUR,14,2,2,2); px(x,FL_BLU,22,5,2,2);
    px(x,FOL,0,20,5,9); px(x,FL_RED,1,24,2,2); px(x,FL_YEL,2,27,2,2);     // left climbing leaves
    px(x,FOL,25,22,5,9); px(x,FL_BLU,26,26,2,2);                          // climbing leaves on the right pillar
    SPR['d_trellis']=c; }

  /* ============================================================
     24. BIRDBATH (d_birdbath) — TALL 20×32
     ============================================================ */
  { var c=mkCanvas(20,32), x=ctxOf(c);
    x.fillStyle='rgba(50,38,25,0.20)'; x.beginPath(); x.ellipse(10,31,8,2,0,0,Math.PI*2); x.fill();
    px(x,OL,7,16,6,15); px(x,ROCK,8,16,4,14); px(x,ROCK_LT,8,16,1,14); px(x,ROCK_DK,11,17,1,13); // pillar
    px(x,OL,4,29,12,3); px(x,ROCK,5,29,10,2);                              // sole
    px(x,OL,2,10,16,8); px(x,ROCK,3,11,14,6); px(x,ROCK_LT,3,11,7,5); px(x,ROCK_DK,13,12,4,5); // tank
    px(x,PAL.WATER_MID,5,12,10,3); px(x,PAL.WATER_SURF,6,12,7,1); px(x,PAL.WATER_HI,7,12,3,1);
    px(x,'#6a6878',13,8,3,3); px(x,'#d0c0a0',14,9,1,1); px(x,OL,12,9,1,1); // perching bird
    SPR['d_birdbath']=c; }

  /* ============================================================
     25. MAILBOX (d_mailbox) — TALL 16×30
     ============================================================ */
  { var c=mkCanvas(16,30), x=ctxOf(c);
    x.fillStyle='rgba(50,38,25,0.20)'; x.beginPath(); x.ellipse(8,29,6,2,0,0,Math.PI*2); x.fill();
    px(x,OL,6,14,4,15); px(x,PLK_MID,7,14,2,15); px(x,PLK_HI,7,14,1,15); px(x,PLK_DK,9,14,1,15); // stake
    px(x,OL,1,5,13,10); px(x,'#c97f70',2,6,11,8);                          // red box
    px(x,'#de9c92',2,6,11,2); px(x,'#8f4f42',2,12,11,2);
    px(x,OL,1,5,3,10); px(x,'#b36a5a',2,6,1,8);                            // left dome cover
    px(x,'#8f4f42',9,9,3,3);                                               // mail slot
    px(x,OL,13,5,1,6); px(x,'#c4756b',12,5,2,2); px(x,'#de9c92',12,5,1,1); // flag
    SPR['d_mailbox']=c; }

  /* ============================================================
     26. GREENHOUSE (d_greenhouse) — TALL 78×72 (the size of a house)
     ============================================================ */
  { var c=mkCanvas(78,72), x=ctxOf(c);
    x.fillStyle='rgba(50,38,25,0.24)'; x.beginPath(); x.ellipse(39,71,36,4,0,0,Math.PI*2); x.fill();
    var GF='#cfd2c8',GFD='#9aa09a',GL=PAL.GLASS,GLH=PAL.GLASS_HI;
    // glass body
    px(x,OL,2,26,74,44); px(x,GL,3,27,72,42);
    for(var gx=3;gx<75;gx+=12) px(x,GFD,gx,27,1,42);          // vertical frame
    px(x,GFD,3,44,72,1); px(x,GFD,3,58,72,1);                 // khung ngang
    // diagonal glass
    px(x,GLH,7,29,4,12); px(x,GLH,28,29,4,14); px(x,GLH,50,29,4,12); px(x,GLH,64,30,3,10);
    px(x,GFD,2,68,74,2);                                      // wall base
    // tree inside (dimly)
    px(x,'#6aa058',7,52,9,12); px(x,'#82b870',8,49,4,4); px(x,FL_RED,9,51,2,2);
    px(x,'#6aa058',28,52,11,12); px(x,'#82b870',30,48,4,4); px(x,FL_YEL,31,51,2,2);
    px(x,'#6aa058',52,53,10,11); px(x,FL_PUR,54,51,2,2);
    px(x,'#7a5a3a',7,64,58,3);                                // soil bed
    // sloping glass roof (peaked, narrow top → wide bottom)
    for(var yy=2;yy<=26;yy++){
      var frac=(yy-2)/24, w=Math.round(8+frac*68), xl=Math.round(39-w/2);
      px(x,(yy%5===2?GFD:GL),xl,yy,w,1);
    }
    px(x,OL,2,25,74,2);                                       // roof fringe
    px(x,GFD,37,2,4,10); px(x,GLH,22,14,6,5); px(x,GLH,50,14,6,5); // roof + light
    // middle glass door — HIGHER THAN THE CHARACTER (~38px, person ~36px), 2 wings
    px(x,OL,28,31,23,39); px(x,GFD,29,32,21,38);
    px(x,GL,31,33,17,36); px(x,GFD,39,33,1,36);              // slit divides into 2 wings
    px(x,GLH,33,35,3,12); px(x,GLH,42,35,3,10);              // door glass
    px(x,IRON,37,51,2,3); px(x,IRON,41,51,2,3);              // double handle
    SPR['d_greenhouse']=c; }

  /* ============================================================
     30. DEAD TREE (d_deadtree) — TALL 34×60, bare branches (abandoned area)
     ============================================================ */
  { var c=mkCanvas(34,60), x=ctxOf(c);
    var BARK='#6e5942', BHI='#8c765a', BDK='#473726';
    x.fillStyle='rgba(50,38,25,0.22)'; x.beginPath(); x.ellipse(17,58,12,3,0,0,Math.PI*2); x.fill();
    // main body
    px(x,OL,13,20,8,38); px(x,BARK,14,20,6,37);
    px(x,BHI,14,20,2,37); px(x,BDK,18,20,2,37);
    // buttress roots
    px(x,OL,10,54,14,5); px(x,BARK,11,55,12,3); px(x,BDK,18,55,5,3);
    // rotten hole
    px(x,'#2a2018',15,34,3,4);
    // left branch
    px(x,OL,8,22,6,3); px(x,BARK,8,22,5,2);
    px(x,OL,4,18,5,3); px(x,BARK,4,18,4,2);
    px(x,OL,2,13,3,5); px(x,BARK,2,13,2,4);
    // right branch
    px(x,OL,20,25,7,3); px(x,BARK,20,25,6,2);
    px(x,OL,25,20,5,3); px(x,BARK,25,20,4,2);
    px(x,OL,28,14,3,6); px(x,BARK,28,14,2,5);
    // bare tops
    px(x,OL,12,7,7,14); px(x,BARK,13,7,5,13); px(x,BHI,13,7,1,13);
    px(x,OL,9,3,4,6); px(x,BARK,9,3,3,5);
    px(x,OL,16,1,3,8); px(x,BARK,16,1,2,7);
    // foot moss
    px(x,CLOVER_DK,12,51,6,3); px(x,CLOVER,13,52,3,1);
    SPR['d_deadtree']=c; }

  /* ============================================================
     31. ANCIENT STONE (d_stele) — TALL 16×34, moss covered + engraved with runes
     ============================================================ */
  { var c=mkCanvas(16,34), x=ctxOf(c);
    x.fillStyle='rgba(50,38,25,0.22)'; x.beginPath(); x.ellipse(8,33,7,2,0,0,Math.PI*2); x.fill();
    px(x,OL,3,4,11,29); px(x,ROCK,4,5,9,27);
    px(x,ROCK_LT,4,5,4,26); px(x,ROCK_HI,5,6,2,10);
    px(x,ROCK_DK,10,6,3,25); px(x,ROCK_SH,4,30,9,2);
    px(x,OL,4,3,9,2); px(x,ROCK_LT,5,3,5,1);
    // engraved with concave runes + dim blue light
    px(x,ROCK_SH,6,10,4,1); px(x,ROCK_SH,7,12,2,3); px(x,ROCK_SH,6,16,4,1);
    px(x,ROCK_SH,7,19,1,3); px(x,ROCK_SH,9,19,1,3); px(x,ROCK_SH,6,24,4,1);
    px(x,'#9ad8b0',6,9,4,1); px(x,'#9ad8b0',6,15,3,1); px(x,'#9ad8b0',6,23,3,1);
    // moss
    px(x,CLOVER_DK,3,25,5,4); px(x,CLOVER,4,26,3,2);
    px(x,CLOVER_DK,9,27,4,4); px(x,CLOVER,10,28,2,2);
    px(x,CLOVER_DK,4,4,4,2); px(x,CLOVER,5,4,2,1);
    px(x,FERN_HI,5,25,1,1); px(x,FERN_HI,10,27,1,1);
    SPR['d_stele']=c; }

  /* ============================================================
     32. ANCIENT STONE ALTAR + BLUE FIRE (d_altar) — TALL 30×42
     ============================================================ */
  { var c=mkCanvas(30,42), x=ctxOf(c);
    x.fillStyle='rgba(50,38,25,0.24)'; x.beginPath(); x.ellipse(15,41,13,3,0,0,Math.PI*2); x.fill();
    // pedestal đá đáy
    px(x,OL,2,26,26,14); px(x,ROCK,3,27,24,12);
    px(x,ROCK_LT,3,27,24,3); px(x,ROCK_DK,3,36,24,3); px(x,ROCK_SH,3,33,24,1);
    px(x,ROCK_SH,9,27,1,12); px(x,ROCK_SH,16,27,1,12); px(x,ROCK_SH,22,27,1,12);
    // altar surface (upper step)
    px(x,OL,5,20,20,7); px(x,ROCK_LT,6,21,18,5);
    px(x,ROCK,6,24,18,2); px(x,ROCK_HI,7,21,8,2);
    px(x,ROCK_SH,10,23,10,1); px(x,'#9ad8b0',10,22,10,1); // tabletop runes
    // moss 2 bên
    px(x,CLOVER_DK,2,33,6,5); px(x,CLOVER,3,34,4,3);
    px(x,CLOVER_DK,22,34,6,5); px(x,CLOVER,23,35,4,3);
    // cup of fire
    px(x,OL,11,16,8,5); px(x,ROCK,12,17,6,3); px(x,ROCK_DK,12,19,6,1);
    // Mysterious BLUE FIRE
    var GFC='#e6fff0', GFH='#a8f8c8', GF='#5ce89a', GFD='#2bb877', GFS='#1a8a58';
    px(x,GFS,12,9,6,8); px(x,GFD,12,7,6,9); px(x,GF,13,5,4,11);
    px(x,GFH,14,7,2,8); px(x,GFC,14,9,1,5);
    px(x,GF,14,2,2,4); px(x,GFH,14,3,1,3);
    px(x,GFD,11,11,1,4); px(x,GFD,18,11,1,3);
    px(x,GFH,10,4,1,1); px(x,GFH,19,6,1,1); px(x,GFC,16,1,1,1);
    SPR['d_altar']=c; }

  /* ============================================================
     32b. RUNES CARVED STONE PILLAR (d_obelisk) — TALL 22×52, tall column with glowing letters
     ============================================================ */
  { var c=mkCanvas(22,52), x=ctxOf(c);
    x.fillStyle='rgba(40,30,40,0.26)'; x.beginPath(); x.ellipse(11,51,11,3,0,0,Math.PI*2); x.fill();
    // pedestal đáy
    px(x,OL,2,44,18,8); px(x,ROCK,3,45,16,6); px(x,ROCK_LT,3,45,16,2); px(x,ROCK_DK,3,49,16,2);
    // column body tapers up (pointy top)
    px(x,OL,5,6,12,39); px(x,ROCK,6,7,10,37);
    px(x,ROCK_LT,6,7,3,37); px(x,ROCK_DK,13,7,3,37); px(x,ROCK_SH,9,7,1,37);
    // sharp top
    px(x,OL,7,2,8,5); px(x,ROCK,8,3,6,3); px(x,ROCK_LT,8,3,2,3); px(x,ROCK_DK,12,3,2,3);
    px(x,OL,9,0,4,3); px(x,ROCK,10,1,2,2);
    // RUNES glows green engraved along its body
    var RC='#a8f8c8', RG='#5ce89a';
    px(x,RG,9,12,3,1); px(x,RC,10,12,1,1);
    px(x,RG,8,16,5,1); px(x,RC,10,16,1,1);
    px(x,RG,9,20,3,2); px(x,RC,10,20,1,1);
    px(x,RG,8,25,5,1); px(x,RG,10,26,1,3); px(x,RC,10,27,1,1);
    px(x,RG,9,32,3,1); px(x,RC,10,32,1,1);
    px(x,RG,8,36,5,1); px(x,RC,9,36,1,1);
    // foot moss cột
    px(x,CLOVER_DK,3,46,5,5); px(x,CLOVER,4,47,3,3);
    px(x,CLOVER_DK,14,47,5,4); px(x,CLOVER,15,48,3,2);
    SPR['d_obelisk']=c; }

  /* ============================================================
     32c. BLUE FIRE TOrch (d_bluetorch) — TALL 14×34, stone pile + blue flame
     ============================================================ */
  { var c=mkCanvas(14,34), x=ctxOf(c);
    x.fillStyle='rgba(40,30,40,0.22)'; x.beginPath(); x.ellipse(7,33,7,2,0,0,Math.PI*2); x.fill();
    // stake đá đứng
    px(x,OL,4,12,6,21); px(x,ROCK,5,13,4,19);
    px(x,ROCK_LT,5,13,1,19); px(x,ROCK_DK,8,13,1,19);
    px(x,ROCK_SH,5,20,4,1); px(x,ROCK_SH,5,26,4,1);
    // cup of fire trên đỉnh
    px(x,OL,3,9,8,4); px(x,ROCK,4,10,6,2); px(x,ROCK_DK,4,11,6,1);
    // BLUE FLAME
    var GFC='#e6fff0', GFH='#a8f8c8', GF='#5ce89a', GFD='#2bb877', GFS='#1a8a58';
    px(x,GFS,4,4,6,7); px(x,GFD,4,3,6,7); px(x,GF,5,1,4,9);
    px(x,GFH,6,3,2,6); px(x,GFC,6,5,1,3);
    px(x,GF,6,0,2,2); px(x,GFH,3,3,1,1); px(x,GFH,10,4,1,1);
    SPR['d_bluetorch']=c; }

  /* ============================================================
     32d. BROKEN STONE PILLAR (d_brokenpillar) — TALL 24×30, horizontally broken pillar
     ============================================================ */
  { var c=mkCanvas(24,30), x=ctxOf(c);
    x.fillStyle='rgba(40,30,40,0.24)'; x.beginPath(); x.ellipse(12,29,12,3,0,0,Math.PI*2); x.fill();
    // pedestal tròn đáy
    px(x,OL,3,22,18,8); px(x,ROCK,4,23,16,6); px(x,ROCK_LT,4,23,16,2); px(x,ROCK_DK,4,27,16,2);
    // The base of the column is still standing (horizontal break ~middle)
    px(x,OL,6,9,11,14); px(x,ROCK,7,10,9,12);
    px(x,ROCK_LT,7,10,3,12); px(x,ROCK_DK,13,10,3,12);
    // Jagged fracture surface on top
    px(x,ROCK_DK,7,9,9,2); px(x,OL,7,8,3,1); px(x,OL,12,8,4,1);
    px(x,ROCK_SH,9,11,1,11); px(x,ROCK_SH,12,11,1,11);
    // The broken column lay lying next to it
    px(x,OL,15,18,8,6); px(x,ROCK,16,19,6,4); px(x,ROCK_LT,16,19,6,1); px(x,ROCK_DK,16,22,6,1);
    px(x,ROCK_SH,18,19,1,4); px(x,ROCK_SH,20,19,1,4);
    // moss phủ
    px(x,CLOVER_DK,4,24,6,4); px(x,CLOVER,5,25,3,2);
    px(x,CLOVER_DK,6,17,4,5); px(x,CLOVER,7,18,2,3);
    px(x,CLOVER_DK,16,22,6,2);
    SPR['d_brokenpillar']=c; }

  /* ============================================================
     33. Abandoned House (d_ruin) — STRUCT anchor-left 66×62, footprint 3×3
     ============================================================ */
  { var c=mkCanvas(66,62), x=ctxOf(c);
    var RW='#a89a82', RWH='#c3b89e', RWD='#7c705c', RWB='#6e5638', RWBD='#463725', RF='#9a6555', RFD='#6e4439', DK='#231b15';
    x.fillStyle='rgba(50,38,25,0.20)'; x.beginPath(); x.ellipse(33,60,31,4,0,0,Math.PI*2); x.fill();
    // bottom rock foundation
    px(x,OL,2,50,62,11); px(x,ROCK,3,51,60,9);
    px(x,ROCK_LT,3,51,60,2); px(x,ROCK_DK,3,57,60,3);
    px(x,ROCK_SH,14,51,1,9); px(x,ROCK_SH,30,51,1,9); px(x,ROCK_SH,46,51,1,9); px(x,ROCK_SH,56,51,1,9);
    // LEFT WALL (high, hollow window)
    px(x,OL,4,18,26,33); px(x,RW,5,19,24,31);
    px(x,RWH,5,19,3,31); px(x,RWD,25,19,4,31);
    px(x,RWD,12,24,2,18); px(x,ROCK,15,30,5,8); px(x,ROCK_DK,15,30,5,2);
    px(x,RW,5,16,4,3); px(x,RW,11,15,5,4); px(x,RW,19,17,4,2); px(x,RW,24,16,5,3);
    px(x,OL,5,15,4,1); px(x,OL,11,14,5,1); px(x,OL,24,15,5,1);
    px(x,OL,9,28,11,12); px(x,DK,10,29,9,10);
    px(x,RWB,9,27,11,1); px(x,RWB,14,28,1,12);
    // DOOR is empty
    px(x,OL,30,30,13,21); px(x,DK,31,31,11,20);
    px(x,RWB,30,29,13,2); px(x,RWBD,30,30,1,21); px(x,RWBD,42,30,1,21);
    px(x,OL,29,28,16,3); px(x,RWB,30,29,14,1); px(x,RWBD,30,30,14,1);
    // RIGHT WALL (low collapse)
    px(x,OL,43,33,20,18); px(x,RW,44,34,18,16);
    px(x,RWH,44,34,3,16); px(x,RWD,58,34,4,16);
    px(x,ROCK,49,40,7,9); px(x,ROCK_DK,49,40,7,2);
    px(x,RW,44,31,5,3); px(x,RW,52,32,4,2); px(x,RW,57,33,5,2);
    px(x,OL,44,30,5,1); px(x,OL,57,32,5,1);
    // The broken roof still has one left patch
    for(var ry=0;ry<10;ry++){ px(x,(ry%3===0?RFD:RF),4,7+ry,Math.max(0,28-ry*2),2); }
    px(x,OL,3,6,30,2); px(x,RFD,4,7,2,20);
    px(x,RWB,30,9,8,2); px(x,RWBD,30,10,8,1); px(x,RWB,33,13,9,2);
    // VINES / MOSES
    px(x,CLOVER_DK,5,40,5,10); px(x,CLOVER,6,41,3,8);
    px(x,CLOVER_DK,25,22,4,16); px(x,CLOVER,26,24,2,12);
    px(x,CLOVER_DK,44,44,6,6); px(x,CLOVER,45,45,4,4);
    px(x,CLOVER_DK,57,38,5,12); px(x,CLOVER,58,40,3,9);
    px(x,FERN_HI,7,41,1,2); px(x,FERN_HI,26,25,1,2); px(x,FERN_HI,58,41,1,2);
    px(x,CLOVER_DK,3,57,12,3); px(x,CLOVER_DK,28,58,16,2); px(x,CLOVER_DK,50,57,12,3);
    // PILLED ROCK spread first
    px(x,OL,46,53,7,5); px(x,ROCK,47,54,5,3); px(x,ROCK_LT,47,54,5,1);
    px(x,OL,2,56,6,4); px(x,ROCK,3,57,4,2);
    px(x,OL,20,55,5,4); px(x,ROCK,21,56,3,2);
    SPR['d_ruin']=c; }

  /* ============================================================
     33b. Abandoned House #2 (d_ruin2) — STRUCT 50×54, footprint 2×2
          The small house's roof collapsed, the chimney was broken, and the door collapsed
     ============================================================ */
  { var c=mkCanvas(50,54), x=ctxOf(c);
    var RW='#9c8f78', RWH='#bbb094', RWD='#736650', RWB='#6a5234', RWBD='#41331f', RF='#8a5f50', RFD='#5e3c33', DK='#221a14';
    x.fillStyle='rgba(50,38,25,0.20)'; x.beginPath(); x.ellipse(25,52,23,4,0,0,Math.PI*2); x.fill();
    // stone foundation
    px(x,OL,2,42,46,11); px(x,ROCK,3,43,44,9); px(x,ROCK_LT,3,43,44,2); px(x,ROCK_DK,3,49,44,3);
    px(x,ROCK_SH,12,43,1,9); px(x,ROCK_SH,26,43,1,9); px(x,ROCK_SH,40,43,1,9);
    // wall body (1 block, tilted slightly right, hole)
    px(x,OL,5,16,40,27); px(x,RW,6,17,38,25);
    px(x,RWH,6,17,3,25); px(x,RWD,40,17,4,25);
    px(x,ROCK,28,26,7,9); px(x,ROCK_DK,28,26,7,2);   // Broken wall revealing rocks
    px(x,DK,30,28,3,5);
    // Empty window
    px(x,OL,10,24,9,9); px(x,DK,11,25,7,7); px(x,RWB,10,23,9,1);
    // The main door is dilapidated
    px(x,OL,20,30,11,13); px(x,DK,21,31,9,12);
    px(x,RWB,20,29,11,2); px(x,RWBD,20,30,1,13); px(x,RWBD,30,30,1,13);
    // Half broken roof (left slope)
    for(var ry=0;ry<9;ry++){ px(x,(ry%3===0?RFD:RF),5,9+ry,Math.max(0,30-ry*3),2); }
    px(x,OL,4,8,32,2); px(x,RFD,5,9,2,16);
    px(x,RWB,28,12,9,2);   // exposed purlins
    // broken chimney
    px(x,OL,33,4,8,9); px(x,ROCK,34,5,6,8); px(x,ROCK_DK,34,5,6,2); px(x,ROCK_SH,37,5,1,8);
    px(x,ROCK,36,2,4,3); px(x,OL,36,2,4,1);   // Broken piece on top
    // vines/moss
    px(x,CLOVER_DK,6,32,5,10); px(x,CLOVER,7,33,3,8);
    px(x,CLOVER_DK,40,28,4,14); px(x,CLOVER,41,30,2,10);
    px(x,CLOVER_DK,3,49,14,3); px(x,CLOVER_DK,30,50,16,2);
    px(x,FERN_HI,8,33,1,2); px(x,FERN_HI,41,31,1,2);
    // Stone fell in front of the house
    px(x,OL,34,46,7,5); px(x,ROCK,35,47,5,3); px(x,ROCK_LT,35,47,5,1);
    px(x,OL,6,47,5,4); px(x,ROCK,7,48,3,2);
    SPR['d_ruin2']=c; }

  /* ============================================================
     33c. RUBBISH PILL (d_ruin3) — STRUCT 46×34, footprint 2×1
          Only the foundation remains + a few broken wall columns + fallen purlins
     ============================================================ */
  { var c=mkCanvas(46,34), x=ctxOf(c);
    var RW='#9c8f78', RWH='#bbb094', RWD='#736650', RWB='#6a5234', RWBD='#41331f', DK='#221a14';
    x.fillStyle='rgba(50,38,25,0.20)'; x.beginPath(); x.ellipse(23,32,21,4,0,0,Math.PI*2); x.fill();
    // stone foundation còn nguyên hình chữ nhật
    px(x,OL,2,20,42,13); px(x,ROCK,3,21,40,11); px(x,ROCK_LT,3,21,40,2); px(x,ROCK_DK,3,29,40,3);
    px(x,ROCK_SH,11,21,1,11); px(x,ROCK_SH,22,21,1,11); px(x,ROCK_SH,33,21,1,11);
    // 2 broken wall columns protrude from the foundation
    px(x,OL,5,6,9,15); px(x,RW,6,7,7,14); px(x,RWH,6,7,2,14); px(x,RWD,11,7,2,14);
    px(x,RW,6,4,3,3); px(x,RW,11,5,3,2); px(x,OL,6,3,3,1);   // jagged broken edges
    px(x,OL,30,10,8,11); px(x,RW,31,11,6,10); px(x,RWH,31,11,2,10); px(x,RWD,35,11,2,10);
    px(x,RW,31,8,3,3); px(x,OL,31,7,3,1);
    // Wooden purlins poured diagonally on the foundation
    px(x,OL,13,16,20,4); px(x,RWB,14,17,18,2); px(x,RWBD,14,18,18,1);
    px(x,OL,16,22,16,3); px(x,RWB,17,22,14,1); px(x,RWBD,17,23,14,1);
    // fallen stone + rubble
    px(x,OL,18,12,6,5); px(x,ROCK,19,13,4,3); px(x,ROCK_LT,19,13,4,1);
    px(x,OL,38,24,6,5); px(x,ROCK,39,25,4,3);
    px(x,OL,2,27,5,4); px(x,ROCK,3,28,3,2);
    // moss phủ
    px(x,CLOVER_DK,6,17,6,4); px(x,CLOVER,7,18,3,2);
    px(x,CLOVER_DK,31,18,5,3); px(x,CLOVER,32,19,3,2);
    px(x,CLOVER_DK,3,29,40,3);
    px(x,FERN_HI,8,18,1,2); px(x,FERN_HI,32,19,1,1);
    SPR['d_ruin3']=c; }

  /* ============================================================
     34. BROKEN FENCE (d_brokenfence) — FLAT 24×18 (abandoned area)
     ============================================================ */
  { var c=mkCanvas(24,18), x=ctxOf(c);
    var FW='#8a6e48', FWH='#a88a5e', FWD='#5e4628';
    x.fillStyle='rgba(50,38,25,0.18)'; x.beginPath(); x.ellipse(12,17,10,2,0,0,Math.PI*2); x.fill();
    // stake trái đứng
    px(x,OL,2,3,5,14); px(x,FW,3,5,3,11); px(x,FWH,3,5,1,11); px(x,FWD,5,5,1,11);
    // stake phải gãy nghiêng
    px(x,OL,17,7,5,10); px(x,FW,18,8,3,8); px(x,FWD,20,8,1,8); px(x,FWD,18,15,4,2);
    // Broken horizontal bar (with gap in the middle)
    px(x,OL,2,7,8,3); px(x,FW,2,8,7,1); px(x,FWD,2,9,7,1);
    px(x,OL,14,9,6,3); px(x,FW,14,10,5,1);
    px(x,OL,2,12,9,3); px(x,FW,3,13,7,1); px(x,FWD,3,14,7,1);
    // The board fell to the ground
    px(x,OL,9,15,8,2); px(x,FWD,9,15,8,1);
    // moss
    px(x,CLOVER_DK,2,14,4,3); px(x,CLOVER,2,14,2,2); px(x,CLOVER_DK,18,14,4,3);
    SPR['d_brokenfence']=c; }

  /* ============================================================
     35. BRIDGE RAIL Piles (d_bridgepost) — FLAT 21×24, full-tile (connected)
     ============================================================ */
  { var c=mkCanvas(21,24), x=ctxOf(c);
    var BP='#9a7b4e', BPH='#bb9b66', BPD='#6e5230';
    // 2 horizontal rails connect adjacent piles
    px(x,OL,0,8,21,3);  px(x,BP,0,9,21,1); px(x,BPD,0,10,21,1);
    px(x,OL,0,13,21,3); px(x,BP,0,14,21,1); px(x,BPD,0,15,21,1);
    // stake đứng giữa (đè lên rail)
    px(x,OL,8,3,6,20); px(x,BP,9,4,4,18); px(x,BPH,9,4,1,18); px(x,BPD,12,4,1,18);
    px(x,OL,8,2,6,2); px(x,BPH,9,3,4,1);
    SPR['d_bridgepost']=c; }

  /* ============================================================
     ==== COASTAL FISHING VILLAGE ====
     ============================================================ */

  /* 36. FISHING HUT ON PILES (d_fishhut / d_fishhut2 / d_fishhut3)
        STRUCT footprint 2×1, sprite 52×54 — pitched roof, floor on piles, mesh cover
     ============================================================ */
  function bakeFishHut(name,RF,RFD,RFH){
    var c=mkCanvas(52,54), x=ctxOf(c);
    x.fillStyle='rgba(40,60,70,0.20)'; x.beginPath(); x.ellipse(24,52,24,4,0,0,Math.PI*2); x.fill();
    // stake nâng nhà
    function stilt(sx){
      px(x,OL,sx,40,4,13); px(x,PLK_MID,sx+1,40,2,13); px(x,PLK_HI,sx+1,40,1,13); px(x,PLK_DK,sx+3,40,1,13);
    }
    stilt(6); stilt(16); stilt(30); stilt(42);
    px(x,PLK_DK,8,44,24,2); px(x,PLK_DK,20,46,24,2);   // diagonal bracing
    // floor
    px(x,OL,3,36,46,5); px(x,PLK,4,37,44,3); px(x,PLK_HI,4,37,44,1); px(x,PLK_DK,4,39,44,1);
    // plank wall
    px(x,OL,5,20,42,17); px(x,PLK,6,21,40,15);
    px(x,PLK_HI,6,21,40,2); px(x,PLK_MID,6,32,40,3); px(x,PLK_DK,6,35,40,1);
    for(var wx=12;wx<46;wx+=8){ px(x,PLK_DK,wx,21,1,15); }
    // door
    px(x,OL,10,25,9,11); px(x,PLK_DK,11,26,7,10); px(x,WOOD_DARK,11,26,7,1);
    px(x,IRON,16,30,1,1);
    // door sổ
    px(x,PLK,27,23,11,1);
    px(x,OL,28,24,9,8); px(x,'#bcd6cf',29,25,7,6);
    px(x,PLK_MID,32,24,1,8); px(x,PLK_MID,28,28,9,1);
    // sloping roof
    for(var ry=0;ry<14;ry++){
      var w=Math.round(48-ry*3), xl=Math.round(26-w/2);
      px(x,(ry%3===0?RFD:RF),xl,19-ry,w,1);
    }
    px(x,OL,1,18,50,2); px(x,RFH,5,7,7,1); px(x,RFH,9,5,5,1);
    px(x,RFD,25,2,2,17);                     // live roof
    px(x,OL,24,1,4,3); px(x,RF,25,1,2,2);    // top
    // right wall mesh + buoy
    var NETD='#9a8e6e', NET='#c8bda0';
    for(var ny=22;ny<35;ny+=3){ px(x,NETD,40,ny,7,1); }
    for(var nx=40;nx<48;nx+=3){ px(x,NETD,nx,22,1,13); }
    px(x,NET,40,22,7,1);
    px(x,'#d87a5a',46,30,3,3); px(x,'#e8a888',46,30,2,1);
    SPR[name]=c;
  }
  bakeFishHut('d_fishhut', '#d8b86a','#b08a3e','#ecd49a');   // yellow straw roof
  bakeFishHut('d_fishhut2','#7e98a8','#5a7080','#a8c0cc');   // Gray-blue wooden roof
  bakeFishHut('d_fishhut3','#bd7a5a','#8a5238','#d89a78');   // red brown roof

  /* 37. LIGHTHOUSE (d_lighthouse) — STRUCT footprint 2×1, sprite 40×98
        White-red striped tower, glowing light room, peaked roof
     ============================================================ */
  { var c=mkCanvas(40,98), x=ctxOf(c);
    var LW='#efe7d7', LWD='#cabea8', LWH='#fff8ea', LR='#d2594a', LRD='#a23e38', LRH='#e8836f';
    x.fillStyle='rgba(40,50,60,0.22)'; x.beginPath(); x.ellipse(20,96,19,4,0,0,Math.PI*2); x.fill();
    // foundation stone at the base of the tower
    px(x,OL,3,85,34,12); px(x,ROCK,4,86,32,10); px(x,ROCK_LT,4,86,32,3); px(x,ROCK_DK,4,93,32,3);
    px(x,ROCK_SH,11,86,1,10); px(x,ROCK_SH,20,86,1,10); px(x,ROCK_SH,29,86,1,10);
    px(x,CLOVER_DK,5,92,6,3); px(x,CLOVER,6,92,3,1); px(x,CLOVER_DK,26,93,7,2);
    // tapered tower body + stripes
    var Hh=62;
    for(var i=0;i<Hh;i++){
      var yy=85-i, frac=i/Hh;
      var w=Math.round(24-frac*9), xl=Math.round(20-w/2);
      var band=Math.floor(i/9)%2;
      px(x,band?LR:LW,xl,yy,w,1);
      px(x,band?LRH:LWH,xl,yy,1,1);
      px(x,band?LRD:LWD,xl+w-1,yy,1,1);
    }
    // door chân tháp + cửa sổ tròn
    px(x,OL,17,76,6,9); px(x,'#46301b',18,77,4,8); px(x,'#6a4a2a',18,77,4,1);
    px(x,OL,18,56,4,4); px(x,'#bcd6cf',19,57,2,2);
    // gallery floor + railing
    px(x,OL,7,21,26,3); px(x,'#8a8074',8,21,24,1); px(x,'#6a6258',8,22,24,1);
    for(var rx=8;rx<32;rx+=3){ px(x,OL,rx,17,1,5); }
    px(x,OL,7,16,26,1);
    // halo
    px(x,'rgba(255,246,200,0.20)',2,8,36,9);
    // lamp room (glass + light core)
    px(x,OL,10,7,20,11); px(x,'#384a4c',11,8,18,9);
    px(x,'#f6e6a0',12,9,16,7); px(x,'#fff6d2',14,10,12,5); px(x,'#ffffff',17,11,6,3);
    px(x,'#384a4c',16,8,1,9); px(x,'#384a4c',23,8,1,9);
    // peak roof đỏ + chỏm vàng
    px(x,OL,9,2,22,6);
    for(var ry=0;ry<5;ry++){ var rw=22-ry*4, rxl=20-(rw>>1); px(x,(ry<2?LR:LRD),rxl,6-ry,rw,1); }
    px(x,OL,17,0,6,3); px(x,'#e8c25a',18,0,4,2); px(x,'#f6e09a',18,0,2,1);
    SPR['d_lighthouse']=c; }

  /* 38. FISH DRYING RACK (d_dryingrack) — TALL 32×34, hanging silver fish + net
     ============================================================ */
  { var c=mkCanvas(32,34), x=ctxOf(c);
    x.fillStyle='rgba(50,38,25,0.20)'; x.beginPath(); x.ellipse(16,33,13,2,0,0,Math.PI*2); x.fill();
    px(x,OL,3,6,4,27); px(x,PLK_MID,4,6,2,27); px(x,PLK_HI,4,6,1,27); px(x,PLK_DK,5,6,1,27);
    px(x,OL,25,6,4,27); px(x,PLK_MID,26,6,2,27); px(x,PLK_HI,26,6,1,27); px(x,PLK_DK,27,6,1,27);
    px(x,OL,3,6,26,2); px(x,PLK,4,6,24,1); px(x,PLK_DK,4,7,24,1);     // upper beam
    px(x,OL,3,18,26,2); px(x,PLK,4,18,24,1);                          // middle beam
    function dfish(fx,fy){
      px(x,OL,fx+1,fy,1,1);
      px(x,'#9aa8b0',fx,fy+1,3,6); px(x,'#c8d4dc',fx,fy+2,2,3); px(x,'#7a8894',fx,fy+6,3,1);
      px(x,'#3a2a1c',fx,fy+2,1,1);
    }
    dfish(6,8); dfish(11,8); dfish(16,8); dfish(21,8);
    var NETD='#9a8e6e';
    for(var ny=21;ny<31;ny+=3) px(x,NETD,5,ny,22,1);
    for(var nx=5;nx<28;nx+=4) px(x,NETD,nx,21,1,9);
    SPR['d_dryingrack']=c; }

  /* 39. FISHNET (d_fishnet) — FLAT 28×18, non-blocking
     ============================================================ */
  { var c=mkCanvas(28,18), x=ctxOf(c);
    x.fillStyle='rgba(50,38,25,0.16)'; x.beginPath(); x.ellipse(14,16,12,2,0,0,Math.PI*2); x.fill();
    var NET='#cabfa0', NETD='#9a8e6e';
    px(x,OL,3,5,22,10); px(x,NETD,4,6,20,8); px(x,NET,4,6,20,2);
    for(var ny=7;ny<14;ny+=2) px(x,'#8a7e60',5,ny,18,1);
    for(var nx=5;nx<23;nx+=3) px(x,'#8a7e60',nx,6,1,8);
    px(x,'#c47a48',6,4,3,3); px(x,'#e0a070',6,4,2,1);     // phao
    px(x,'#c47a48',18,4,3,3); px(x,'#e0a070',18,4,2,1);
    px(x,'#e0985a',13,11,4,4); px(x,'#f0b878',14,12,2,2); // starfish
    SPR['d_fishnet']=c; }

  /* 40. DAN FISH Basket (d_fishbasket) — FLAT 18×22, original block
     ============================================================ */
  { var c=mkCanvas(18,22), x=ctxOf(c);
    x.fillStyle='rgba(50,38,25,0.20)'; x.beginPath(); x.ellipse(9,21,7,2,0,0,Math.PI*2); x.fill();
    var WK='#caa46a', WKD='#9a7842', WKH='#e0c590';
    px(x,OL,2,9,14,12); px(x,WK,3,10,12,10); px(x,WKH,3,10,12,1); px(x,WKD,3,18,12,2);
    px(x,WKD,3,12,12,1); px(x,WKD,3,15,12,1);
    for(var bx=5;bx<15;bx+=3) px(x,WKD,bx,10,1,10);
    px(x,OL,1,8,16,2); px(x,WKH,2,8,14,1);
    // fish sticking out
    px(x,'#9aa8b0',4,4,4,6); px(x,'#c8d4dc',5,5,2,4); px(x,'#7a8894',4,4,1,2); px(x,'#3a2a1c',5,5,1,1);
    px(x,'#9aa8b0',9,3,5,7); px(x,'#c8d4dc',10,4,3,5); px(x,'#7a8894',13,3,1,2); px(x,'#3a2a1c',10,5,1,1);
    px(x,'#7a8894',9,8,5,1);
    SPR['d_fishbasket']=c; }

  /* ============================================================
     ==== LABYRINTH & CHESTS ====
     ============================================================ */

  /* 41. TREE FENCE — MAZY WALL (d_hedge) — TALL 23×30
        fill the box, match seamlessly, HARD BLOCKING (don't enter SCENERY_HIT)
     ============================================================ */
  { var c=mkCanvas(23,30), x=ctxOf(c);
    var HG_HI='#86b86a', HG='#5e9648', HG_MID='#4a7a38', HG_DK='#386028', HG_SH='#2a4a1e';
    x.fillStyle='rgba(40,55,30,0.22)'; x.beginPath(); x.ellipse(11,29,11,2,0,0,Math.PI*2); x.fill();
    // The leaf block fills the width (joining adjacent cells)
    px(x,HG_SH,0,5,23,24);
    px(x,HG_DK,0,6,23,22);
    px(x,HG_MID,1,7,21,19);
    px(x,HG,1,7,21,12);
    px(x,HG_HI,1,7,21,4);
    px(x,HG_SH,0,5,2,2); px(x,HG_SH,21,5,2,2);   // Round the top 2 corners
    // dot the textured leaves (keep the left/right edges intact for seamless stitching)
    var dots=[[4,10],[9,9],[14,11],[18,10],[6,14],[12,15],[17,16],[3,19],[19,18],[10,21],[15,22],[7,24]];
    for(var i=0;i<dots.length;i++){ px(x,HG_HI,dots[i][0],dots[i][1],2,1); px(x,HG_DK,dots[i][0],dots[i][1]+1,2,1); }
    px(x,HG_SH,1,26,21,3);                        // dark legs
    SPR['d_hedge']=c; }

  /* 42. TREASURE CHEST — CLOSED (d_chest) — TALL 26×22, ​​HARD BLOCKING
     ============================================================ */
  { var c=mkCanvas(26,22), x=ctxOf(c);
    var CW='#a9743f', CWH='#c89860', CWD='#7c5128', CWS='#5a3a1c';
    var GD='#e8c25a', GDH='#f6e09a', GDD='#b8923a';
    x.fillStyle='rgba(50,38,25,0.24)'; x.beginPath(); x.ellipse(13,21,12,2,0,0,Math.PI*2); x.fill();
    // trunk body
    px(x,OL,3,11,20,10); px(x,CW,4,12,18,8);
    px(x,CWH,4,12,18,1); px(x,CWS,4,19,18,1); px(x,CWD,18,12,4,8);
    px(x,CWD,9,12,1,8); px(x,CWD,15,12,1,8);
    // domed lid closed
    px(x,OL,3,4,20,8);
    for(var ry=0;ry<4;ry++){ var w=20-ry*2, xl=13-(w>>1); px(x,(ry<2?CW:CWH),xl,5+ry,w,2); }
    px(x,CWH,5,5,16,1); px(x,CWS,4,11,18,1);
    // vertical + horizontal yellow belt
    px(x,GD,7,4,2,17); px(x,GDH,7,4,1,17); px(x,GDD,8,4,1,17);
    px(x,GD,17,4,2,17); px(x,GDH,17,4,1,17); px(x,GDD,18,4,1,17);
    px(x,GD,3,10,20,2); px(x,GDH,3,10,20,1);
    // lock
    px(x,GD,11,12,4,4); px(x,GDH,11,12,4,1); px(x,CWS,12,14,2,2);
    px(x,GDD,4,5,1,1); px(x,GDD,21,5,1,1); px(x,GDD,4,18,1,1); px(x,GDD,21,18,1,1);
    SPR['d_chest']=c; }

  /* 43. CHEST — OPEN (d_chest_open) — TALL 26×26, revealing x2 glowing crystals
     ============================================================ */
  { var c=mkCanvas(26,26), x=ctxOf(c);
    var CW='#a9743f', CWH='#c89860', CWD='#7c5128', CWS='#5a3a1c';
    var GD='#e8c25a', GDH='#f6e09a';
    var CR='#9fe0f5', CRH='#e8fbff', CRD='#5aa8c8';
    x.fillStyle='rgba(50,38,25,0.24)'; x.beginPath(); x.ellipse(13,25,12,2,0,0,Math.PI*2); x.fill();
    px(x,'rgba(160,230,255,0.28)',5,3,16,13);   // halo tỏa
    // trunk body
    px(x,OL,3,15,20,10); px(x,CW,4,16,18,8);
    px(x,CWH,4,16,18,1); px(x,CWS,4,23,18,1); px(x,CWD,18,16,4,8);
    px(x,CWD,9,16,1,8); px(x,CWD,15,16,1,8);
    // open ark mouth (dark)
    px(x,OL,4,12,18,4); px(x,CWS,5,13,16,3); px(x,'#3a2a1a',6,14,14,2);
    // x2 crystal glows
    px(x,CRD,11,7,5,8); px(x,CR,12,7,3,7); px(x,CRH,12,8,1,4);
    px(x,CR,12,5,2,3); px(x,CRH,12,5,1,2); px(x,'#ffffff',13,9,1,1);
    px(x,GD,11,11,1,1); px(x,GD,15,11,1,1);     // small ×2 sign
    px(x,CRH,9,4,1,1); px(x,CRH,17,6,1,1); px(x,CRH,13,2,1,2);
    // rear cover
    px(x,OL,3,0,20,7);
    for(var ry=0;ry<3;ry++){ var w=20-ry*2, xl=13-(w>>1); px(x,(ry<1?CWD:CW),xl,1+ry,w,2); }
    px(x,CWH,5,1,16,1);
    px(x,GD,7,0,2,7); px(x,GD,17,0,2,7);
    // body belt
    px(x,GD,7,15,2,10); px(x,GD,17,15,2,10); px(x,GD,3,22,20,2);
    SPR['d_chest_open']=c; }

  /* 44. ITEM ICON "Crystal x2" (ic_x2crystal) — 16×16 for bag/chest slot */
  { var c=mkCanvas(16,16), x=ctxOf(c);
    var CR='#9fe0f5', CRH='#e8fbff', CRD='#5aa8c8', CRS='#3a7e98';
    // standing crystal
    px(x,OL,6,1,3,1); px(x,OL,4,3,7,1); px(x,OL,3,5,9,6); px(x,OL,5,11,5,2);
    px(x,CRD,4,2,6,10); px(x,CR,5,2,4,9); px(x,CRH,5,3,2,6);
    px(x,CRS,8,4,2,7); px(x,'#ffffff',6,3,1,3);
    px(x,CRH,3,4,1,1); px(x,CRH,11,6,1,1);
    // Gold x2 badge bottom-right corner
    var GD='#f2c84a', GDH='#fbe89a', GDD='#b8923a';
    px(x,OL,9,9,7,7); px(x,GDD,10,10,5,5); px(x,GD,10,10,5,4); px(x,GDH,10,10,5,1);
    px(x,'#5a3a10',11,11,1,1); px(x,'#5a3a10',13,11,1,1); px(x,'#5a3a10',12,12,1,1); px(x,'#5a3a10',11,13,1,1); px(x,'#5a3a10',13,13,1,1); // x
    px(x,'#5a3a10',14,11,1,4); px(x,'#5a3a10',14,11,1,1);  // 2
    SPR['ic_x2crystal']=c; }

}

/* ============================================================
   WILD ANIMALS — 7 species, 2 frames, default LEFT rotation
   (drawCritters flip when going right)
   ============================================================ */
function bakeCritters(){
  var OL=PAL.OUTLINE;
  function frames(w,h,fn){
    var a=[];
    for(var f=0;f<2;f++){
      var c=mkCanvas(w,h), x=ctxOf(c);
      x.fillStyle='rgba(50,38,25,0.22)';
      x.beginPath(); x.ellipse(w/2,h-1,w*0.34,2,0,0,Math.PI*2); x.fill();
      fn(x,f); a.push(c);
    }
    return a;
  }

  // ----- SOC (16×16) -----
  SPR['cr_squirrel']=frames(16,16,function(x,f){
    var B='#b06a3a',BL='#e8c8a0',T='#c47a48',D='#7a4824';
    px(x,OL,11,2,5,11); px(x,T,11,3,4,10); px(x,'#d89060',12,3,2,6); px(x,D,13,9,2,3); // tail
    px(x,OL,4,7,8,7); px(x,B,5,8,6,5); px(x,BL,5,10,4,3);                                // body
    px(x,OL,1,5,5,6); px(x,B,2,6,4,5); px(x,BL,2,9,2,2);                                 // head
    px(x,OL,2,4,2,2); px(x,B,2,4,2,1);                                                   // tai
    px(x,'#1a120c',3,7,1,1); px(x,'#d89060',1,8,1,1);                                    // eyes + nose
    if(f===0){ px(x,D,5,13,2,2); px(x,D,9,13,2,2); } else { px(x,D,6,13,2,2); px(x,D,10,13,2,2); }
  });

  // ----- FOX (22×15) -----
  SPR['cr_fox']=frames(22,15,function(x,f){
    var B='#d97a40',C='#f0e4d4',D='#7a3e1e',LG='#5a2e18';
    px(x,OL,16,5,6,7); px(x,B,16,6,5,5); px(x,C,20,6,2,4);          // tail
    px(x,OL,5,5,12,6); px(x,B,6,6,11,5); px(x,C,7,9,8,2);           // body
    px(x,OL,1,4,6,6); px(x,B,2,5,5,5); px(x,C,2,8,3,2);             // head
    px(x,OL,1,2,3,3); px(x,D,2,2,2,2); px(x,OL,4,2,3,3); px(x,D,5,2,2,2); // tai
    px(x,'#1a120c',3,6,1,1); px(x,LG,1,7,1,1);                      // eyes + nose
    if(f===0){ px(x,LG,7,11,2,3); px(x,LG,13,11,2,3); } else { px(x,LG,8,11,2,3); px(x,LG,14,11,2,3); }
  });

  // ----- YOUNG DEER (24×24) -----
  SPR['cr_deer']=frames(24,24,function(x,f){
    var B='#c39468',D='#9a6e44',S='#ece0c8',LG='#7a5436';
    if(f===0){ px(x,LG,7,17,2,6); px(x,LG,11,17,2,6); px(x,LG,16,17,2,6); px(x,LG,20,17,2,6); }
    else { px(x,LG,8,17,2,6); px(x,LG,10,17,2,6); px(x,LG,17,17,2,6); px(x,LG,19,17,2,6); }
    px(x,OL,6,9,16,9); px(x,B,7,10,14,7); px(x,D,7,15,14,2);
    px(x,S,9,11,2,2); px(x,S,13,12,2,2); px(x,S,16,11,2,2);          // spots. spots
    px(x,OL,3,3,6,9); px(x,B,4,4,4,8);                              // ancient
    px(x,OL,1,2,5,5); px(x,B,2,3,4,4); px(x,S,2,5,2,2);             // head
    px(x,OL,2,0,1,3); px(x,D,2,0,1,2); px(x,OL,4,0,1,3); px(x,D,4,0,1,2); // tai
    px(x,'#1a120c',3,4,1,1); px(x,'#3a2a1c',1,5,1,1);
    px(x,B,21,10,2,3); px(x,S,22,11,1,2);                           // tail
  });

  // ----- Hedgehog (16×12) -----
  SPR['cr_hedgehog']=frames(16,12,function(x,f){
    var FC='#d8c0a0',SP='#7a5c40',SP2='#5a4430',LG='#b89a78';
    px(x,OL,4,2,11,7); px(x,SP,5,3,9,6);
    for(var i=0;i<5;i++){ px(x,SP2,5+i*2,2,1,2); px(x,SP,6+i*2,3,1,2); }
    px(x,SP2,5,7,9,1);
    px(x,OL,1,5,5,5); px(x,FC,2,6,4,4);
    px(x,'#2a1c12',1,7,1,1); px(x,'#1a120c',3,7,1,1);
    if(f===0){ px(x,LG,5,10,2,1); px(x,LG,10,10,2,1); } else { px(x,LG,6,10,2,1); px(x,LG,11,10,2,1); }
  });

  // ----- OWL (16×18) -----
  SPR['cr_owl']=frames(16,18,function(x,f){
    var B='#9c7a52',DISC='#e8dcc0',W='#7a5e3e',BK='#d8a040',FT='#c89048';
    px(x,OL,3,4,10,12); px(x,B,4,5,8,10);
    px(x,W,4,6,2,8); px(x,W,10,6,2,8);
    px(x,DISC,6,9,4,5); px(x,W,6,10,4,1); px(x,W,6,12,4,1);          // striped belly
    px(x,DISC,4,4,8,5);                                             // disc surface
    px(x,OL,3,2,2,3); px(x,B,3,3,2,2); px(x,OL,11,2,2,3); px(x,B,11,3,2,2); // tufts
    px(x,'#1a120c',5,5,2,2); px(x,'#1a120c',9,5,2,2);
    px(x,'#ffffff',5,5,1,1); px(x,'#ffffff',9,5,1,1);
    px(x,BK,7,7,2,2); px(x,'#a86810',7,8,2,1);
    px(x,FT,5,15,2,2); px(x,FT,9,15,2,2);
    if(f===1){ px(x,W,3,5,2,2); px(x,W,11,5,2,2); }
  });

  // ----- CROW (16×13) -----
  SPR['cr_crow']=frames(16,13,function(x,f){
    var B='#2c303c',SH='#454c5e',BK='#3a3a40',LG='#26262c';
    px(x,OL,3,4,10,6); px(x,B,4,5,9,5); px(x,SH,5,5,4,1);
    px(x,OL,12,5,4,3); px(x,B,12,6,4,2);                            // tail
    px(x,OL,1,3,5,5); px(x,B,2,4,4,4);                              // head
    px(x,BK,0,5,2,1); px(x,BK,0,6,1,1);                             // mine
    px(x,'#d8c060',3,5,1,1);
    if(f===0){ px(x,SH,5,6,6,2); px(x,OL,5,8,7,1); } else { px(x,SH,5,5,6,2); px(x,B,4,3,3,2); }
    px(x,LG,6,10,1,2); px(x,LG,9,10,1,2);
  });

  // ----- MOUSE (12×9) -----
  SPR['cr_mouse']=frames(12,9,function(x,f){
    var B='#9a8a7a',BL='#cabcaa',EAR='#caa0a0',EIN='#a87878',T='#b0a090';
    px(x,T,9,5,3,1); px(x,T,11,4,1,1);                              // tail
    px(x,OL,2,3,8,5); px(x,B,3,4,7,3); px(x,BL,4,6,5,1);            // body
    px(x,OL,2,1,4,3); px(x,EAR,3,2,2,2); px(x,EIN,3,2,1,1);         // tai
    px(x,B,1,4,2,2); px(x,'#3a2a24',0,5,1,1);                       // nose
    px(x,'#1a120c',3,4,1,1);
    if(f===0){ px(x,EIN,4,7,1,1); px(x,EIN,7,7,1,1); } else { px(x,EIN,5,7,1,1); px(x,EIN,8,7,1,1); }
  });
}
