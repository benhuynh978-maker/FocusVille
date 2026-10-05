/* Test reward flow x2: seed into chest → take out bag → active buff (dashboard ×2)
   → expires and automatically deletes items + clears keys. Stub localStorage. */
const fs=require('fs'), path=require('path');
const base=path.join(__dirname,'..','Game chính - Copy','js');
const cfg=fs.readFileSync(path.join(base,'config.js'),'utf8');
const ent=fs.readFileSync(path.join(base,'entities.js'),'utf8');
const integ=fs.readFileSync(path.join(base,'integration.js'),'utf8');

const stub=`
var __ls=new Map();
var localStorage={ getItem:k=>__ls.has(k)?__ls.get(k):null, setItem:(k,v)=>__ls.set(k,String(v)), removeItem:k=>__ls.delete(k) };
var window={}, document={ createElement:()=>({getContext:()=>({})}) };
var location={ search:'' };
var SPR={}, Cam={x:0,y:0};
`;
(0,eval)(stub+'\n'+cfg+'\n'+ent+'\n'+integ);

let fail=0;
function ok(c,m){ console.log((c?'✅':'❌')+' '+m); if(!c) fail++; }

Bag.init(); Chest.init();

// 1) seed reward
seedChestReward();
ok(Chest.has('x2crystal'), 'Rương có tinh thể x2 sau seed');
// The second seed does not duplicate
seedChestReward();
let cnt=Chest.slots.filter(s=>s&&s.id==='x2crystal').length;
ok(cnt===1, 'Seed lần 2 KHÔNG tạo thêm (chỉ 1)');

// 2) take out the bag (simulate UI.chestTake)
let i=Chest.slots.findIndex(s=>s&&s.id==='x2crystal'), s=Chest.slots[i];
let leftover=Bag.add(s.type,s.id,s.count,s.name,s.icon);
if(leftover>0) s.count=leftover; else Chest.slots[i]=null;
onChestTake(s);
ok(Bag.slots.some(b=>b&&b.id==='x2crystal'), 'Tinh thể x2 đã vào túi');
ok(Chest.rewardClaimed===true, 'Cờ rewardClaimed = true');
ok(FV.x2Active(), 'Buff x2 đang hiệu lực');
ok(FV.x2Remaining()>6.9*24*3600*1000, 'Còn ~7 ngày: '+x2RemainingLabel());

// 3) duplicated dashboard (replicate isX2Active)
function dashIsX2Active(){ var v=parseInt(localStorage.getItem('fv_x2_expire'),10); return !isNaN(v)&&Date.now()<v; }
ok(dashIsX2Active(), 'Dashboard.isX2Active() = true (mỗi phút +2 thay vì +1)');

// 4) Can't get it back: seed again after claiming → don't add
seedChestReward();
ok(!Chest.has('x2crystal'), 'Sau khi nhận, seed lại KHÔNG đặt thưởng nữa (lấy 1 lần)');

// 5) expires → updateX2Buff automatically deletes + cleans the key
localStorage.setItem('fv_x2_expire', String(Date.now()-1000));
ok(!FV.x2Active(), 'Buff đã hết hạn');
updateX2Buff(0);
ok(!Bag.slots.some(b=>b&&b.id==='x2crystal'), 'Item x2 tự xoá khỏi túi khi hết hạn');
ok(localStorage.getItem('fv_x2_expire')===null, 'Key fv_x2_expire đã được dọn');
ok(!dashIsX2Active(), 'Dashboard trở lại +1 (hết x2)');

console.log(fail? `\n${fail} test FAIL`:'\n🎉 TẤT CẢ TEST x2 PASS');
process.exit(fail?1:0);
