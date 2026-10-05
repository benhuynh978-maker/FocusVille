/* Generate a W×H (odd) maze using a recursive backtracker (perfect maze = many dead ends)
   + 3×3 reward chamber in the center + 1 bottom port + verify BFS center reachable.
   Convention: room is in ODD index, wall is in EVEN index + border. 1=wall (fence), 0=path. */
const W = 31, H = 21;                 // maze core 30×20 → odd frame 31×21
function seeded(s){ return function(){ s=(s*1103515245+12345)&0x7fffffff; return s/0x7fffffff; }; }
const rnd = seeded(20260616);

let g = Array.from({length:H}, ()=>Array(W).fill(1));
const key=(r,c)=>r+','+c;
const visited = new Set();
function carve(r,c){
  g[r][c]=0; visited.add(key(r,c));
  let dirs=[[-2,0],[2,0],[0,-2],[0,2]];
  for(let i=dirs.length-1;i>0;i--){ const j=Math.floor(rnd()*(i+1)); [dirs[i],dirs[j]]=[dirs[j],dirs[i]]; }
  for(const [dr,dc] of dirs){
    const nr=r+dr, nc=c+dc;
    if(nr<1||nc<1||nr>H-2||nc>W-2) continue;
    if(visited.has(key(nr,nc))) continue;
    g[r+dr/2][c+dc/2]=0;
    carve(nr,nc);
  }
}
carve(1,1);

// center + 3×3 reward chamber
const CR=Math.floor(H/2), CC=Math.floor(W/2);   // (10,15)
for(let r=CR-1;r<=CR+1;r++) for(let c=CC-1;c<=CC+1;c++) g[r][c]=0;
// Bottom entrance gate at center column
g[H-1][CC]=0;

// BFS from the gate to the box NEXT to the center (the center is considered an obstacle because the chest is placed)
const isWall=(r,c)=> r<0||c<0||r>=H||c>=W || g[r][c]===1 || (r===CR&&c===CC);
let q=[[H-1,CC]], seen=new Set([key(H-1,CC)]), reached=false, far=0, maxK=key(H-1,CC);
let dist={}; dist[key(H-1,CC)]=0;
while(q.length){
  const [r,c]=q.shift();
  if(Math.abs(r-CR)+Math.abs(c-CC)===1) reached=true;
  if(dist[key(r,c)]>far){ far=dist[key(r,c)]; maxK=key(r,c); }
  for(const [dr,dc] of [[1,0],[-1,0],[0,1],[0,-1]]){
    const nr=r+dr,nc=c+dc;
    if(isWall(nr,nc)||seen.has(key(nr,nc))) continue;
    seen.add(key(nr,nc)); dist[key(nr,nc)]=dist[key(r,c)]+1; q.push([nr,nc]);
  }
}
// Count dead ends (blocks with only 1 exit) — measure "difficulty"
let deadends=0;
for(let r=1;r<H-1;r++) for(let c=1;c<W-1;c++){
  if(g[r][c]!==0) continue;
  let n=0; for(const [dr,dc] of [[1,0],[-1,0],[0,1],[0,-1]]) if(g[r+dr]&&g[r+dr][c+dc]===0) n++;
  if(n===1) deadends++;
}

console.log('\nMÊ CUNG '+W+'×'+H+' (█=rào, ·=lối, ◆=cổng, ★=rương):');
for(let r=0;r<H;r++){
  let line='';
  for(let c=0;c<W;c++){
    if(r===CR&&c===CC) line+='★';
    else if(r===H-1&&c===CC) line+='◆';
    else line += g[r][c]? '█':'·';
  }
  console.log('  '+line);
}
console.log('\nBFS cổng→kề tâm: '+(reached?'✅ TỚI ĐƯỢC':'❌ KHÔNG TỚI')+' | ô lối tới được: '+seen.size+' | ngõ cụt: '+deadends+' | đường dài nhất từ cổng: '+far);

console.log('\n--- MAZE literal (dán vào world.js) ---');
let out='    var MAZE=[\n';
for(let r=0;r<H;r++){ out += '      ['+g[r].join(',')+']'+(r<H-1?',':'')+'\n'; }
out+='    ];';
console.log(out);
process.exit(reached?0:1);
