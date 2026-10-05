/* Headless bake test for NEW decor sprites (Phase A).
   The canvas stub captures the fillRect to check the boundary. */
const fs = require('fs');
const path = require('path');

const base = path.join(__dirname, '..', 'Game chính - Copy', 'js');
const configSrc = fs.readFileSync(path.join(base, 'config.js'), 'utf8');
const decorSrc  = fs.readFileSync(path.join(base, 'decor.js'),  'utf8');

const stub = `
var SPR = {};
function mkCanvas(w,h){ return {width:w,height:h,_rects:[],_ctx:null}; }
function ctxOf(c){
  if(!c._ctx){ c._ctx={ imageSmoothingEnabled:false, fillStyle:'#000', _c:c,
    fillRect:function(X,Y,W,H){ this._c._rects.push([X,Y,W,H]); },
    beginPath:function(){}, ellipse:function(){}, fill:function(){},
    save:function(){}, restore:function(){}, translate:function(){}, rotate:function(){}, drawImage:function(){} }; }
  return c._ctx;
}
function px(x,col,X,Y,W,H){ x.fillStyle=col; x.fillRect(X,Y,W,H); }
`;

const full = stub + '\n' + configSrc + '\n' + decorSrc + '\n; bakeDecor();';
(0, eval)(full);

const NEW = [
  'd_flower_orange','d_flower_pink','d_flower_white','d_flower_green',
  'd_fishhut','d_fishhut2','d_fishhut3','d_lighthouse',
  'd_dryingrack','d_fishnet','d_fishbasket',
  'd_hedge','d_chest','d_chest_open'
];

let fail = 0;
for(const k of NEW){
  const c = SPR[k];
  if(!c){ console.log('❌ MISSING', k); fail++; continue; }
  let oob = 0, minX=1e9,minY=1e9,maxX=-1e9,maxY=-1e9;
  for(const [X,Y,W,H] of c._rects){
    if(X<0||Y<0||X+W>c.width||Y+H>c.height) oob++;
    minX=Math.min(minX,X); minY=Math.min(minY,Y);
    maxX=Math.max(maxX,X+W); maxY=Math.max(maxY,Y+H);
  }
  const tag = oob? '❌':'✅';
  if(oob) fail++;
  console.log(`${tag} ${k.padEnd(16)} ${c.width}x${c.height}  rects=${String(c._rects.length).padStart(3)}  used=[${minX}..${maxX} , ${minY}..${maxY}]  oob=${oob}`);
}
console.log(fail? `\nFAIL: ${fail} sprite có vấn đề` : '\nOK: tất cả sprite mới bake sạch, không tràn khung');
process.exit(fail?1:0);
