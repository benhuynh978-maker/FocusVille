/* Bake player walk + check 4 frames/directions + print foot stride (horizontal angle) to confirm swing. */
const fs=require('fs'),path=require('path');
const base=path.join(__dirname,'..','Game chính - Copy','js');
const cfg=fs.readFileSync(path.join(base,'config.js'),'utf8');
const spr=fs.readFileSync(path.join(base,'sprites.js'),'utf8');
const stub=`
var SPR={};
function _ctx(c){ var tx=0,ty=0,st=[]; return {
  imageSmoothingEnabled:false, fillStyle:'#000',
  fillRect:function(X,Y,W,H){ c._rects.push([X+tx,Y+ty,W,H]); },
  save:function(){ st.push([tx,ty]); }, restore:function(){ var p=st.pop()||[0,0]; tx=p[0]; ty=p[1]; },
  translate:function(dx,dy){ tx+=dx; ty+=dy; }, scale:function(){}, rotate:function(){},
  beginPath:function(){}, ellipse:function(){}, arc:function(){}, fill:function(){},
  moveTo:function(){}, lineTo:function(){}, closePath:function(){}, stroke:function(){}, drawImage:function(){}
};}
function _fake(){ var o={width:1,height:1,_rects:[]}; o.getContext=function(){ if(!this._c)this._c=_ctx(this); return this._c; }; return o; }
var document={createElement:function(){ return _fake(); }};
`;
(0,eval)(stub+'\n'+cfg+'\n'+spr+'\n; bakePlayer();');

let fail=0;
['down','up','left','right'].forEach(d=>{
  const a=SPR['player_'+d];
  const okN = a && a.length===4;
  console.log((okN?'✅':'❌')+' player_'+d+' có '+(a?a.length:0)+' frame');
  if(!okN){ fail++; return; }
  let oob=0; a.forEach(c=>c._rects.forEach(([X,Y,W,H])=>{ if(X<-1||Y<-1||X+W>25||Y+H>39) oob++; }));
  if(oob) { console.log('   ❌ '+oob+' rect ngoài khung'); fail++; }
});
function footExtent(c){ let mn=99,mx=-99; c._rects.forEach(([X,Y,W,H])=>{ if(Y>=32&&Y<=37){ mn=Math.min(mn,X); mx=Math.max(mx,X+W); } }); return [mn,mx]; }
console.log('\nStride chân (right) theo frame (x-extent giày):');
SPR['player_right'].forEach((c,i)=>{ const [a,b]=footExtent(c); console.log('  frame'+i+': ['+a+'..'+b+'] rộng '+(b-a)); });
const widths=SPR['player_right'].map(c=>{const[a,b]=footExtent(c);return b-a;});
const varies = new Set(widths).size>1;
console.log((varies?'✅':'❌')+' Bề rộng sải thay đổi theo frame (có swing)');
if(!varies) fail++;
console.log(fail?`\n${fail} LỖI`:'\n🎉 WALK BAKE OK (4 frame/hướng, có swing, trong khung)');
process.exit(fail?1:0);
