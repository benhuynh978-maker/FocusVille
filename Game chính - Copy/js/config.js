/* ============================================================
   CONFIG — Palette, strings, game constants, data definitions
   ============================================================ */

var PAL = {
  SKY_LIGHT:'#c6dbd5', SKY_DEEP:'#b4cec7',
  CLOUD:'#f4efdf', CLOUD_HI:'#fbf8ec', CLOUD_SHDW:'#e3decb',
  // Grass — 5 tones, light to dark (~10% darker to avoid blending with the background)
  GRASS_HI:'#b8d89e', GRASS_LIGHT:'#9fc28a', GRASS_BASE:'#82a870',
  GRASS_DARK:'#638a54', GRASS_DEEP:'#4a6e3e',
  SOIL_TILLED:'#b59a7d', SOIL_WET:'#9c8268', SOIL_HI:'#c8ad90', PATH:'#d4c49e', PATH_DK:'#b8a882',
  // Wood — 4 tones
  WOOD_HI:'#bfa98e', WOOD:'#9b8268', WOOD_MID:'#7a6450', WOOD_DARK:'#5e4c3b',
  // Broadleaf tree — 5 tones
  TREE_HI:'#b5d4a0', TREE_LT:'#9ec98a', TREE:'#82b870', TREE_MID:'#6aa058', TREE_DARK:'#507840',
  // House walls
  CREAM_HI:'#fdf5e4', CREAM_WALL:'#f1e8d4', CREAM_MID:'#d9cdb8', CREAM_DK:'#b8a990',
  ROOF_RED:'#c97f70', ROOF_RED_MID:'#b36a5a', ROOF_RED_DK:'#8f4f42', ROOF_RED_HI:'#dea090',
  ROOF_TEAL:'#84ada0', ROOF_TEALDK:'#6f988c', ROOF_TEAL_HI:'#a8cec4', ROOF_TEAL_SH:'#527870',
  BARN_RED:'#c4756b', BARN_RED_DK:'#8f4c44', BARN_RED_HI:'#de9c92',
  WINDMILL:'#efe9d8', WINDMILL_DK:'#c8c0aa', SILO_GREY:'#cfd2c8', SILO_DK:'#a0a49c',
  WHEAT_GOLD:'#e3cc8f', FLOWER_PINK:'#e8b9b3', FLOWER_WHT:'#f7f3e6',
  OUTLINE:'#4a3d32',
  UI_PANEL:'#f4efdf', UI_BORDER:'#9b8268', UI_TEXT:'#5f5346',
  HEART_PINK:'#d98f86', COIN_GOLD:'#d9b86a',
  CARROT_ORG:'#d99a6e', PLAYER_SKIN:'#f5e0c8', PLAYER_HAIR:'#2a2f45',
  SHADOW:'rgba(60,45,30,0.22)', GLASS:'#bcd6cf', GLASS_HI:'#dff0eb',
  LEAF_HI:'#b0d49a', LEAF:'#82b070', LEAF_MID:'#6a9458', LEAF_DK:'#507040',
  // River water — 8 tones
  WATER_ABYSS:'#4a8c84',  // deepest, dark bottom
  WATER_DEEP:'#6aada6',   // deep water
  WATER_MID:'#8fc8c0',    // mid water
  WATER_PALE:'#a8d8d0',   // shallow water
  WATER_SURF:'#c0e4dc',   // bright surface
  WATER_HI:'#d8f0e8',     // wave highlight
  WATER_FOAM:'#eef8f4',   // white foam on the wave crest
  WATER_GLINT:'#f8fefc',  // 1px specular
  // Breaking waves — rolling wave face
  WAVE_FACE:'#b4dcd4',    // front of the wave (pale turquoise)
  WAVE_CURL:'#daf0e8',    // bright curl edge
  WAVE_SH:'#5a9c94',      // shadow under the wave
  // Sand — 6 tones
  SAND_DRY:'#e8dcca',     // fully dry sand
  SAND:'#d8c8a8',         // normal sand
  SAND_HI:'#f0e8d0',      // bright sand grains
  SAND_DK:'#b8a882',      // dark sand
  SAND_WET:'#b8a878',     // wet sand (wave washed in)
  SAND_SOAK:'#9a8c60',    // water-soaked sand (just receded)
  SAND_DARK:'#887850',    // very wet dark sand
  LAKE_BASE:'#9ecbc4', LAKE_DEEP:'#7ab2ab', LAKE_HI:'#c8e4e0', LAKE_GLINT:'#ddf0ec',
  // Rock — 5 tones
  ROCK_HI:'#e0e2dc', ROCK_LT:'#caccc6', ROCK:'#a8aba4', ROCK_DK:'#828580', ROCK_SH:'#60625e',
  // Bush, pine, willow, fern — 4 tones each
  BUSH_HI:'#bcd4a4', BUSH:'#96c07e', BUSH_MID:'#74a05e', BUSH_DK:'#547840',
  CATTAIL:'#b89a6e', CATTAIL_DK:'#8a7050', LILY:'#9bc09a', LILY_DK:'#6ea06e',
  PINE_HI:'#a8c8a8', PINE:'#7aaa7a', PINE_MID:'#5a8a5a', PINE_DK:'#3e6840',
  BLOSSOM:'#f0ccd0', BLOSSOM_MID:'#d8a0a8', BLOSSOM_DK:'#b87880',
  FERN_HI:'#b4cc96', FERN:'#88b46a', FERN_MID:'#6a9450', FERN_DK:'#4c6e38',
  MUSH_CAP:'#cf8e84', MUSH_CAP_HI:'#e8b4ac', MUSH_CAP_DK:'#9a5c54', MUSH_STEM:'#ece2cf', MUSH_STEM_DK:'#c4b89c',
  CLOVER:'#9cbe85', CLOVER_DK:'#6a9458',
  // Tree stump — 4 tones
  STUMP_HI:'#c8ae90', STUMP:'#a08c6e', STUMP_MID:'#7e6c50', STUMP_DK:'#5c4e38',
  BEE_YEL:'#e3cc8f', BEE_DK:'#9b8268', DRAGON:'#9fc3c0', LADYBUG:'#cf8479', FIREFLY:'#f3edb0',
  // Frog
  FROG_BODY:'#7aaa6a', FROG_BELLY:'#c8dcb0', FROG_DK:'#4a7840', FROG_EYE:'#d4b86a', FROG_EYE_DK:'#2a1a08',
  // Birds — 3 species
  BIRD1_BODY:'#e8d0a0', BIRD1_WING:'#c4a068', BIRD1_HEAD:'#d4b870', BIRD1_BEAK:'#e09040',  // yellow sparrow
  BIRD2_BODY:'#f0e8e0', BIRD2_WING:'#8090a8', BIRD2_HEAD:'#606878', BIRD2_BEAK:'#d0c0a0',  // white-blue bird
  BIRD3_BODY:'#d07868', BIRD3_WING:'#8a3830', BIRD3_HEAD:'#b85040', BIRD3_BEAK:'#e8c060'   // red bird
};

var STRINGS = {
  title:'Pastel Valley',
  coins:'coins', day:'Day',
  shop:'Shop', build:'Build', pause:'Pause',
  tabBuy:'Buy', tabSell:'Sell', tabPets:'Pet',
  sellAll:'Sell All', close:'Close', newGame:'New Game', resume:'Resume',
  mute:'Mute', unmute:'Unmute',
  buildMode:'Build Mode', demolish:'Demolish', needBarn:'Need a Barn',
  nothingToSell:'Nothing to sell', adopted:'Adopted',
  cantAfford:'Not enough coins', placed:'Placed', demolished:'Demolished',
  paused:'Paused',
  hunger:'Hunger', happy:'Happy',
  hoe:'Hoe', can:'Watering Can', axe:'Axe', rod:'Fishing Rod', petfood:'Pet Food',
  turnip:'Turnip', wheat:'Wheat', carrot:'Carrot', pinkflower:'Pink Rose',
  eggplant:'Eggplant', potato:'Potato', scallion:'Scallion', rice:'Rice',
  turnipSeed:'Turnip Seeds', wheatSeed:'Wheat Seeds', carrotSeed:'Carrot Seeds', flowerSeed:'Rose Seeds',
  eggplantSeed:'Eggplant Seeds', potatoSeed:'Potato Seeds', scallionSeed:'Scallion Seeds', riceSeed:'Rice Seeds',
  treeSeedTree:'Tree Seed', treeSeedPine:'Pine Seed', treeSeedFruit:'Fruit Tree Seed',
  treeSeedWillow:'Willow Seed', treeSeedBush:'Bush Seed',
  egg:'Egg', foundFlower:'Flower',
  fence:'Wooden Fence', path:'Dirt Path', flowerbed:'Flower Bed', treeb:'Tree',
  cottageRed:'Red Cottage', cottageTeal:'Teal Cottage', silo:'Silo', barn:'Barn', windmill:'Windmill',
  chicken:'Chicken', bunny:'Bunny', cat:'Cat', dog:'Dog',
  tut:[
    'Focus in the dashboard timer to earn ⏳ Time Crystals',
    'Use the hoe (hotbar slot) to till soil',
    'Plant seeds onto tilled soil (costs 2 ⏳ each)',
    'Water (watering can) each growth stage',
    'Harvest with bare hands (E)',
    'Chop trees with E to get Wood 🪵',
    'Press B to open the Shop · M for the map',
    'Press Q to enter Build Mode',
    'Build a Barn with wood, then adopt a pet!'
  ]
};

/* ============================ CONFIG ============================ */
var VW = 480, VH = 270;
var TS = 21;
var MAPW = 128, MAPH = 96;
var WORLD_W = MAPW*TS, WORLD_H = MAPH*TS;
var PLAYER_SPEED = 105;
var DAY_LEN = 600;
var SAVE_KEY = 'pastel_valley_save';
var SAVE_VER = 18;   // 18: real economy — no infinite items/wood/crystals, starter bag is tools only -> discard old saves

// REAL ECONOMY: items in the bag are consumed when used (build/plant/feed). Wood is also a real resource.
var INFINITE_ITEMS = false;
var INFINITE_COUNT = 100;

/* ============================================================
   TIME CRYSTALS ⏳ — a "focus minute" unit earned from Pomodoro.
   Used to CHOP TREES and BUILD HOUSES (alongside wood). Synced with the dashboard.
   ============================================================ */
var CRYSTAL_KEY = 'fv_time_crystals';   // localStorage key shared with the dashboard
var CRYSTAL_NAME = 'Time Crystal';

// Real economy: crystals are earned only by focusing (1 focus minute = 1 crystal) and spent to chop/build.
var INFINITE_CRYSTALS = false;

// Crystal cost to chop a tree, by kind
function chopCrystalCost(kind){
  if(kind==='bush') return 1;
  return 2; // tree, pine, fruit, willow, oak, tspine
}
// Crystal cost to build — by building id (alongside the wood cost in BUILDS[id].wood)
var BUILD_CRYSTAL = {
  fence:1, gate:1, path:0, flowerbed:1, treeb:1,
  cottageRed:15, cottageTeal:15, silo:10, barn:20, windmill:12
};
function buildCrystalCost(id){ return (BUILD_CRYSTAL[id]!==undefined)?BUILD_CRYSTAL[id]:0; }

/* ============================================================
   [GP-3] ACHIEVEMENT TRACK by LIFETIME FOCUS MINUTES.
   Each milestone = a visible step on the Timeline: it grants a "focus dividend"
   (wood + crystal reward) and can UNLOCK advanced buildings.
   Fully data-driven — add/remove a milestone by editing this array only.
   ============================================================ */
var MILESTONES = [
  { min:10,  label:'Diligent Sprout 🌱',     wood:5,  crystals:2 },
  { min:25,  label:'Windmill Unlocked 🌬️',   wood:8,  crystals:3, unlock:'windmill' },
  { min:50,  label:'Hardworking Villager 🏡', wood:12, crystals:5 },
  { min:100, label:'Focus Master ⭐',         wood:20, crystals:8 },
  { min:200, label:'Village Legend ✨',       wood:35, crystals:15 },
];
// Buildings LOCKED until the matching focus-minute milestone (only when embedded in the dashboard).
// Auto-generated from MILESTONES entries that have 'unlock' to avoid duplicate declarations.
var BUILD_UNLOCK = (function(){
  var m={}; for(var i=0;i<MILESTONES.length;i++){ if(MILESTONES[i].unlock) m[MILESTONES[i].unlock]=MILESTONES[i].min; } return m;
})();
// Is the building id currently locked given total focus minutes? (standalone = always unlocked)
function buildLockedMin(id){
  if(typeof FV!=='undefined' && !FV.embedded) return 0;       // free play outside the dashboard -> all unlocked
  var need=BUILD_UNLOCK[id]; if(!need) return 0;
  var have=(typeof Game!=='undefined')?(Game.focusTotal|0):0;
  return have>=need ? 0 : need;                                // 0 = unlocked; >0 = minutes still needed
}

var PET_NAMES = ['Mochi','Cotton','Pudding','Honey','Candy','Sunny','Pumpkin','Peanut','Cloud','Bean','Biscuit','Butter','Mango','Maple','Berry','Corn'];

var CROPS = {
  turnip:   { name:STRINGS.turnip,    seedName:STRINGS.turnipSeed,   seedCost:10, stageTime:8,  sell:18, color:PAL.FLOWER_WHT, accent:PAL.FLOWER_PINK },
  wheat:    { name:STRINGS.wheat,     seedName:STRINGS.wheatSeed,    seedCost:15, stageTime:10, sell:28, color:PAL.WHEAT_GOLD, accent:PAL.WOOD_DARK },
  carrot:   { name:STRINGS.carrot,    seedName:STRINGS.carrotSeed,   seedCost:18, stageTime:12, sell:35, color:PAL.CARROT_ORG, accent:PAL.LEAF },
  eggplant: { name:STRINGS.eggplant,  seedName:STRINGS.eggplantSeed, seedCost:22, stageTime:14, sell:45, color:'#7a5c9e', accent:'#9b7dbf' },
  potato:   { name:STRINGS.potato,    seedName:STRINGS.potatoSeed,   seedCost:20, stageTime:12, sell:40, color:'#d4b87a', accent:'#a8895a' },
  scallion: { name:STRINGS.scallion,  seedName:STRINGS.scallionSeed, seedCost:12, stageTime:9,  sell:22, color:PAL.LEAF,   accent:PAL.LEAF_DK },
  rice:     { name:STRINGS.rice,      seedName:STRINGS.riceSeed,     seedCost:16, stageTime:11, sell:32, color:PAL.WHEAT_GOLD, accent:PAL.GRASS_BASE },
  flower:   { name:STRINGS.pinkflower,seedName:STRINGS.flowerSeed,   seedCost:30, stageTime:16, sell:62, color:PAL.FLOWER_PINK, accent:PAL.FLOWER_WHT }
};

// Catchable fish — rarities sum to ~1.0; col/col2 used to draw swimming fish
var FISH = {
  minnow:  { name:'Minnow',   sell:12, rarity:0.32, col:'#9ab0c0', col2:'#cad8e0' },
  carp:    { name:'Carp',     sell:30, rarity:0.26, col:'#c88a4a', col2:'#e8b878' },
  perch:   { name:'Perch',    sell:38, rarity:0.16, col:'#7a9a5a', col2:'#a8c87a' },
  catfish: { name:'Catfish',  sell:46, rarity:0.14, col:'#6a6458', col2:'#9a8e7a' },
  goldfish:{ name:'Goldfish', sell:82, rarity:0.08, col:'#e8a030', col2:'#f8d860' },
  boot:    { name:'Old Boot', sell:2,  rarity:0.04, col:'#5a4a3a', col2:'#7a6a55' }
};

var BUILD_STAGES = ['Foundation','Hauling Materials','Framing','Walls','Roofing','Finishing'];
var BUILDS = {
  fence:      { name:STRINGS.fence,      wood:1,   fp:[1,1], blocks:true,  cat:'small', stages:1, timePerStage:2 },
  gate:       { name:'Gate',             wood:2,   fp:[1,1], blocks:true,  cat:'small', stages:1, timePerStage:2 },
  path:       { name:STRINGS.path,       wood:0,   fp:[1,1], blocks:false, cat:'small', stages:1, timePerStage:1 },
  flowerbed:  { name:STRINGS.flowerbed,  wood:2,   fp:[1,1], blocks:true,  cat:'small', stages:1, timePerStage:3 },
  treeb:      { name:STRINGS.treeb,      wood:3,   fp:[1,1], blocks:true,  cat:'small', stages:1, timePerStage:3 },
  cottageRed: { name:STRINGS.cottageRed, wood:40,  fp:[4,3], blocks:true,  cat:'big',  stages:6, timePerStage:10 },
  cottageTeal:{ name:STRINGS.cottageTeal,wood:40,  fp:[4,3], blocks:true,  cat:'big',  stages:6, timePerStage:10 },
  silo:       { name:STRINGS.silo,       wood:25,  fp:[2,3], blocks:true,  cat:'big',  stages:4, timePerStage:8 },
  barn:       { name:STRINGS.barn,       wood:50,  fp:[5,4], blocks:true,  cat:'big',  stages:6, timePerStage:12 },
  windmill:   { name:STRINGS.windmill,   wood:35,  fp:[3,4], blocks:true,  cat:'big',  stages:5, timePerStage:10 }
};

var PETS = {
  chicken: { name:STRINGS.chicken, price:80 },
  bunny:   { name:STRINGS.bunny,   price:120 },
  cat:     { name:STRINGS.cat,     price:150 },
  dog:     { name:STRINGS.dog,     price:200 }
};
