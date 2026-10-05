/* Run real generateWorld() in Node and then BFS according to game collision rules (tileBlocked)
   to confirm: from the garden, reach the box NEXT to the chest in the center of the maze. */
const fs = require('fs');
const path = require('path');
const base = path.join(__dirname, '..', 'Game chính - Copy', 'js');
const cfg = fs.readFileSync(path.join(base,'config.js'),'utf8');
const wld = fs.readFileSync(path.join(base,'world.js'),'utf8');

const stub = `
var SPR={};
var Game={buildings:[], bridge:null};
`;
(0, eval)(stub + '\n' + cfg + '\n' + wld + '\n; generateWorld(); World.unlocked.garden=true;');

const CX = World.chest.tx, CY = World.chest.ty;
console.log('Rương ở tâm:', CX+','+CY, ' (natBlock='+World.natBlock[CY][CX]+')');

// starting point: outside the garden south of the maze
const start = [World.chest.tx, World.chest.ty+12];
function blocked(tx,ty){ return tileBlocked(tx,ty); }
if(blocked(start[0],start[1])){ console.log('❌ ô xuất phát bị chặn'); process.exit(1); }

const key=(x,y)=>x+','+y;
let q=[start], seen=new Set([key(...start)]), reached=false, steps=0;
const goals = [[CX-1,CY],[CX+1,CY],[CX,CY-1],[CX,CY+1]];
const isGoal=(x,y)=>goals.some(g=>g[0]===x&&g[1]===y);
while(q.length){
  const [x,y]=q.shift(); steps++;
  if(isGoal(x,y)){ reached=true; break; }
  for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
    const nx=x+dx, ny=y+dy;
    if(nx<0||ny<0||nx>=MAPW||ny>=MAPH) continue;
    if(seen.has(key(nx,ny))) continue;
    if(blocked(nx,ny)) continue;
    seen.add(key(nx,ny)); q.push([nx,ny]);
  }
}
// count sprites & village/garden flowers
let hedges=0, flowers=0, huts=0;
for(const s of World.scenery){
  if(s.kind==='d_hedge') hedges++;
  else if(s.kind&&s.kind.indexOf('d_flower_')===0) flowers++;
  else if(s.kind&&s.kind.indexOf('d_fishhut')===0) huts++;
}
console.log('Hàng rào mê cung:', hedges, '| Hoa decor:', flowers, '| Chòi chài:', huts);
console.log('Tổng scenery:', World.scenery.length);
console.log('BFS (luật game) tới ô kề rương:', reached?'✅ TỚI ĐƯỢC':'❌ KHÔNG TỚI', '| ô đã duyệt='+seen.size);

// Check that the maze corridors are passable (all 0's in the block must be unblocked)
let MX0=28,MY0=54,MW=31,MH=21, badCorridor=0;
// Deduce the path from the terrain cobble in the block
for(let ry=0;ry<MH;ry++) for(let rx=0;rx<MW;rx++){
  const tx=MX0+rx, ty=MY0+ry;
  const isChest=(tx===CX&&ty===CY);
  const corridor = World.terrain[ty][tx]===5 && !isChest;
  if(corridor && blocked(tx,ty)) badCorridor++;
}
console.log('Ô lối mê cung bị chặn nhầm:', badCorridor);

process.exit(reached && badCorridor===0 ? 0 : 1);
