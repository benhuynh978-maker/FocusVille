const fs=require('fs'),path=require('path');
const base=path.join(__dirname,'..','Game chính - Copy','js');
const cfg=fs.readFileSync(path.join(base,'config.js'),'utf8');
const wld=fs.readFileSync(path.join(base,'world.js'),'utf8');
const stub=`
var SPR={};
var Game={buildings:[], bridge:null, crystals:99999};
var FV={canAfford:function(){return true;}, spend:function(){}};
var Player={x:0,y:0,w:14,h:16,tileX:function(){return Math.floor(this.x/21);},tileY:function(){return Math.floor(this.y/21);}};
function spawnFloaty(){} function spawnParticle(){}
var Audio={err:function(){}};
`;
(0,eval)(stub+'\n'+cfg+'\n'+wld+'\n; World.unlocked={}; generateWorld();');

let fail=0;
function bfsReach(sx,sy,gx,gy){
  if(tileBlocked(sx,sy)) return false;
  const key=(x,y)=>x+','+y; let q=[[sx,sy]],seen=new Set([key(sx,sy)]);
  while(q.length){ const [x,y]=q.shift();
    if(Math.abs(x-gx)<=1&&Math.abs(y-gy)<=1) return true;   // close to the gate
    for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){ const nx=x+dx,ny=y+dy;
      if(nx<0||ny<0||nx>=MAPW||ny>=MAPH||seen.has(key(nx,ny))) continue;
      if(tileBlocked(nx,ny)) continue; seen.add(key(nx,ny)); q.push([nx,ny]); } }
  return false;
}
const SPAWN=[16,34];
console.log('Spawn ('+SPAWN+') blocked?', tileBlocked(SPAWN[0],SPAWN[1]));
for(const r of LOCK_REGIONS){
  const gLocked=isLockedTile(r.gx,r.gy);
  const reach=bfsReach(SPAWN[0],SPAWN[1],r.gx,r.gy);
  const ok=!gLocked && reach;
  console.log((ok?'✅':'❌')+' '+r.id.padEnd(8)+' gate('+r.gx+','+r.gy+') giá '+String(r.price).padStart(3)+'⏳  | cổng-trong-vùng-khóa:'+gLocked+' | spawn→cổng:'+(reach?'TỚI':'KẸT'));
  if(!ok) fail++;
}
// simulate unlocking garden
Player.x=46*21; Player.y=47*21;
const beforeLock=isLockedTile(43,64);
tryUnlockRegion('garden');
const afterLock=isLockedTile(43,64);
console.log('\nMở khóa garden: trước='+beforeLock+' sau='+afterLock+' | unlocked.garden='+World.unlocked.garden);
if(!(beforeLock&&!afterLock&&World.unlocked.garden)) fail++;
// Count the remaining gates
console.log('Số điểm mở khóa còn lại:', World.lockGates.length, '(garden đã mở → còn 5)');
if(World.lockGates.length!==5) fail++;
console.log(fail?`\n${fail} LỖI`:'\n🎉 VÙNG KHÓA OK — mọi cổng tới được, không kẹt, mở khóa hoạt động');
process.exit(fail?1:0);
// Check that the west wall of the maze (x28,y54..74) is intact after opening the garden with tryUnlockRegion
let wallOK=0, wallTot=0;
for(let y=54;y<=74;y++){ wallTot++; if(World.sceneryMap['28,'+y]==='d_hedge') wallOK++; }
console.log('Tường tây mê cung sau mở khóa: '+wallOK+'/'+wallTot+' hedge còn nguyên');
