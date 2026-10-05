const fs=require('fs'),path=require('path');
const base=path.join(__dirname,'..','Game chính - Copy','js');
const cfg=fs.readFileSync(path.join(base,'config.js'),'utf8');
const spr=fs.readFileSync(path.join(base,'sprites.js'),'utf8');
const stub=`
var SPR={};
function _ctx(){return {imageSmoothingEnabled:false,fillStyle:'#000',
  fillRect:function(){},save:function(){},restore:function(){},translate:function(){},scale:function(){},rotate:function(){},
  beginPath:function(){},moveTo:function(){},lineTo:function(){},closePath:function(){},arc:function(){},ellipse:function(){},
  fill:function(){},stroke:function(){},clip:function(){},drawImage:function(){}};}
function _fake(){var o={width:1,height:1};o.getContext=function(){return _ctx();};return o;}
var document={createElement:function(){return _fake();}};
`;
(0,eval)(stub+'\n'+cfg+'\n'+spr+'\n; bakeBuildings();');
const TSv=TS;
const want={b_cottageRed:[4*TSv,3*TSv],b_cottageTeal:[4*TSv,3*TSv],b_silo:[2*TSv,3*TSv],b_barn:[5*TSv,4*TSv],b_windmill:[3*TSv,4*TSv]};
let fail=0;
for(const k in want){
  const s=SPR[k]; const ok=s && s.width===want[k][0] && s.height===want[k][1];
  console.log((ok?'✅':'❌')+' '+k+' '+(s?s.width+'x'+s.height:'MISSING')+' (cần '+want[k][0]+'x'+want[k][1]+')');
  if(!ok) fail++;
}
console.log(fail?`\n${fail} LỖI`:'\n🎉 BUILDINGS BAKE OK — kích thước/footprint giữ nguyên');
process.exit(fail?1:0);
