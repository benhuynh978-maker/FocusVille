/* ============================================================
   UI — DOM panels: hotbar, bag, build, pet, pause, tutorial,
        help, mouse handling
   ============================================================ */

var UI = {
  paused:false, modalOpen:false, tutTimer:0, tutShown:-1,
  modalLayer:document.getElementById('modalLayer'),
  modal:document.getElementById('modal'),
  hotbarEl:document.getElementById('hotbar'),
  toastsEl:document.getElementById('toasts'),
  dayEl:document.getElementById('dayBox'),
  petPopEl:document.getElementById('petPop'),
  bagPanelEl:null,
  chestPanelEl:null,

  init(){
    this.bagPanelEl=document.getElementById('bagPanel');
    this.chestPanelEl=document.getElementById('chestPanel');
    this.buildHotbar();
    this.refreshDay();
    this.refreshWood();
    document.getElementById('bagBtn').onclick=()=>this.toggleBag();
    var _sb=document.getElementById('shopBtn'); if(_sb) _sb.onclick=()=>this.openShop();
    document.getElementById('petBtn').onclick=()=>this.openPetMenu();
    document.getElementById('buildBtn').onclick=()=>toggleBuildMode();
    document.getElementById('pauseBtn').onclick=()=>this.togglePause();
    document.getElementById('helpBtn').onclick=()=>this.toggleHelp();
    document.getElementById('muteBtn').onclick=()=>Audio.setMuted(!Audio.muted);
    document.getElementById('prevTrack').onclick=()=>Audio.playTrack(Audio.trackIdx-1);
    document.getElementById('nextTrack').onclick=()=>Audio.playTrack(Audio.trackIdx+1);
    if(typeof Minimap!=='undefined') Minimap.init();
  },

  buildHotbar(){
    this.hotbarEl.innerHTML='';
    for(let i=0;i<9;i++){
      const slot=Player.hotbar[i];
      const el=document.createElement('div'); el.className='slot'+(i===Player.sel?' sel':'');
      el.innerHTML='<span class="key">'+(i+1)+'</span>';
      if(slot&&slot.type!=='empty'){
        const c=document.createElement('canvas'); c.width=32; c.height=32;
        const x=c.getContext('2d'); x.imageSmoothingEnabled=false;
        const icon=SPR[slot.icon]||SPR['ic_coin'];
        x.drawImage(icon,0,0,icon.width,icon.height,0,0,32,32);
        el.appendChild(c);
        if(slot.count!==undefined){ const cnt=document.createElement('span'); cnt.className='cnt'; cnt.textContent=slot.count; el.appendChild(cnt); }
        el.draggable=true;
        el.addEventListener('dragstart',e=>{ e.dataTransfer.setData('src','hotbar:'+i); e.dataTransfer.effectAllowed='move'; el.classList.add('dragging'); });
        el.addEventListener('dragend',()=>el.classList.remove('dragging'));
      }
      el.onclick=()=>{ Player.sel=i; this.refreshHotbar(); };
      el.addEventListener('contextmenu',e=>e.preventDefault());
      el.addEventListener('dragover',e=>{ e.preventDefault(); e.dataTransfer.dropEffect='move'; el.classList.add('drag-over'); });
      el.addEventListener('dragleave',()=>el.classList.remove('drag-over'));
      el.addEventListener('drop',e=>{
        e.preventDefault(); el.classList.remove('drag-over');
        const src=e.dataTransfer.getData('src');
        if(!src) return;
        const [from,idxStr]=src.split(':'); const idx=+idxStr;
        if(from==='hotbar') this._swapHotbar(idx,i);
        else if(from==='bag') this._bagToHotbar(idx,i);
      });
      this.hotbarEl.appendChild(el);
    }
  },
  refreshHotbar(){ this.buildHotbar(); },
  refreshDay(){ this.dayEl.textContent=STRINGS.day+' '+Game.day; },
  refreshWood(){
    const el=document.getElementById('woodAmt');
    if(el) el.textContent=Bag.count('wood','wood');
  },

  /* ---- Drag & drop: swap two hotbar slots ---- */
  _swapHotbar(a,b){
    if(a===b) return;
    const tmp=Player.hotbar[a]; Player.hotbar[a]=Player.hotbar[b]; Player.hotbar[b]=tmp;
    this.refreshHotbar();
  },

  /* ---- Drag & drop: bag → a specific hotbar slot ---- */
  _bagToHotbar(bagIdx,hotbarIdx){
    const s=Bag.slots[bagIdx]; if(!s) return;
    const h=Player.hotbar[hotbarIdx];
    if(h&&h.type!=='empty'){
      // target slot has an item → swap with the bag
      Bag.slots[bagIdx]={type:h.type,id:h.id,count:h.count||1,name:h.name,icon:h.icon};
    } else {
      Bag.slots[bagIdx]=null;
    }
    Player.hotbar[hotbarIdx]={type:s.type,id:s.id,crop:s.id,tool:s.id,icon:s.icon,name:s.name,count:s.count};
    this.refreshHotbar(); this.renderBag();
  },

  /* ---- Drag & drop: hotbar → a specific bag slot ---- */
  _hotbarToBag(hotbarIdx,bagIdx){
    const s=Player.hotbar[hotbarIdx]; if(!s||s.type==='empty') return;
    const b=Bag.slots[bagIdx];
    if(b){
      // target slot has an item → swap with the hotbar
      Player.hotbar[hotbarIdx]={type:b.type,id:b.id,crop:b.id,tool:b.id,icon:b.icon,name:b.name,count:b.count};
    } else {
      Player.hotbar[hotbarIdx]={type:'empty'};
    }
    Bag.slots[bagIdx]={type:s.type,id:s.id,count:s.count||1,name:s.name,icon:s.icon};
    this.refreshHotbar(); this.renderBag();
  },

  /* ---- Drag & drop: swap two bag slots ---- */
  _swapBag(a,b){
    if(a===b) return;
    const tmp=Bag.slots[a]; Bag.slots[a]=Bag.slots[b]; Bag.slots[b]=tmp;
    this.renderBag();
  },

  /* ---- Help ---- */
  helpOpen:false,
  toggleHelp(){
    this.helpOpen=!this.helpOpen;
    const el=document.getElementById('helpPanel');
    if(this.helpOpen){ this.renderHelp(); el.style.display='block'; }
    else el.style.display='none';
  },
  renderHelp(){
    const el=document.getElementById('helpPanel');
    const sections=[
      {title:'⏳ Time Crystals',items:[
        '<b>Earn crystals by focusing</b> in the dashboard timer — every minute of study gives ⏳',
        'Crystals are the main currency: planting, the Shop, and unlocking new regions all cost ⏳',
        'Your balance carries between the dashboard and the farm',
      ]},
      {title:'🌾 Farming',items:[
        'Equip the <b>Hoe</b> → press E on a grass tile to till soil',
        'Equip <b>seeds</b> → press E on tilled soil to plant — <b>costs 2 ⏳ per planting</b>',
        'Equip the <b>Watering Can</b> → press E each day to water',
        'Bare hands + press E on a ripe crop to <b>harvest</b>',
      ]},
      {title:'🌲 Planting Trees',items:[
        'Equip a <b>tree seed</b> from the bag, then press E on an empty grass tile (also costs 2 ⏳)',
        'Trees grow in 1–2 minutes, with a progress bar',
        'Grown trees can be chopped with the <b>Axe</b> for Wood',
      ]},
      {title:'🪓 Chopping',items:[
        'Equip the <b>Axe</b> in your hotbar',
        'Stand on <b>any side</b> of a tree and press E',
        'Bush: 1.5s · Pine/Fruit: 3.5s · Green/Willow: 4.5s',
      ]},
      {title:'🎣 Fishing',items:[
        'Equip the <b>Fishing Rod</b>, then <b>face the water</b> (1–3 tiles ahead) and press E to cast',
        'Wait for the float to bob, then <b>press E again the moment a fish bites</b> to reel it in',
        'Reeling too early cancels the cast — just try again',
      ]},
      {title:'🛒 Shop',items:[
        'Press <b>B</b> to open the Shop (buy with ⏳)',
        'Sells everything <b>except Tools</b>: crop seeds 2⏳ · tree seeds 4⏳ · pet food 3⏳ · crops 5⏳ · wood 1⏳',
        'If you don\'t have enough crystals, the purchase is blocked with a "need more ⏳" notice',
      ]},
      {title:'🎁 Treasure Chest',items:[
        'A chest sits at the <b>center of the flower maze</b>',
        'Stand next to <b>any side</b> of it and press <b>E</b> to open (Esc / I to close)',
        'Inside is the <b>x2 Crystal</b> reward — take it into your bag',
      ]},
      {title:'✨ x2 Crystal',items:[
        'Taking it from the chest <b>doubles every crystal you earn for 7 days</b>',
        'The 7-day timer starts the moment it enters your bag',
        'When it expires it disappears on its own',
      ]},
      {title:'🗺️ Unlocking Regions',items:[
        'Six areas are hidden under fog — walk to the <b>unlock sign</b> and press E to pay ⏳',
        'Lake with the Bridge 100 · Campsite 300 · Abandoned Houses 350',
        'Blue-Flame Shrine 400 · Flower Maze Garden 500 · Fishing Village 500',
      ]},
      {title:'🌫️ Flower Maze',items:[
        'Inside the maze, <b>fog limits your view</b> and you <b>walk slower</b>',
        'Find your way through the hedges to reach the chest at the center',
      ]},
      {title:'🎒 Bag',items:[
        'Press <b>I</b> to open the bag',
        '<b>Drag</b> items between the bag and hotbar to move them',
        '<b>Click</b> a bag slot to move it to the first empty hotbar slot',
        'Drag between slots of the same kind to swap positions',
      ]},
      {title:'🌧 Weather',items:[
        'The sky may <b>darken</b> then start a light rain',
        'Rain creates puddles on the ground',
        'After a while the rain stops and the sky clears again',
      ]},
      {title:'🏠 Building',items:[
        'Press Q → pick a building → place it → E to build',
        'Stand within the build area to advance each stage',
        'Build a <b>Barn</b> before adopting a Pet',
      ]},
      {title:'🐾 Pets',items:[
        'Finish building a Barn (50 Wood)',
        'Press P → pick a species → confirm purchase',
        'Feeding: equip Pet Food → press E near a pet',
      ]},
      {title:'⌨️ Shortcuts',items:[
        'WASD / arrows: move · E / Space: interact · 1–9: select hotbar slot',
        '<b>I</b>: Bag · <b>Q</b>: Build · <b>B</b>: Shop · <b>P</b>: Pet · <b>M</b>: Map · <b>Esc</b>: Pause',
      ]},
    ];
    let html=`<div class="hp-title">📖 How to Play <button class="btn hp-close" onclick="UI.toggleHelp()">✕</button></div>`;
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
  },
  closeBag(){ Bag.open=false; this.bagPanelEl.classList.remove('show'); },
  renderBag(){
    const grid=document.createElement('div'); grid.className='bag-grid';
    for(let i=0;i<BAG_SIZE;i++){
      const s=Bag.slots[i];
      const el=document.createElement('div');
      el.className='bag-slot'+(s?'':' empty'); el.dataset.bidx=i;
      if(s){
        el.title=s.name;
        const c=document.createElement('canvas'); c.width=16; c.height=16; c.dataset.bic=s.icon;
        el.appendChild(c);
        const cnt=document.createElement('span'); cnt.className='cnt';
        cnt.textContent=(s.id==='x2crystal'&&typeof x2RemainingLabel==='function')?x2RemainingLabel():(s.count>1?s.count:'');
        el.appendChild(cnt);
        const nm=document.createElement('span'); nm.className='nm'; nm.textContent=s.name.slice(0,5); el.appendChild(nm);
        el.draggable=true;
        el.addEventListener('dragstart',e=>{ e.dataTransfer.setData('src','bag:'+i); e.dataTransfer.effectAllowed='move'; el.classList.add('dragging'); });
        el.addEventListener('dragend',()=>el.classList.remove('dragging'));
        el.onclick=()=>this.bagSlotClick(i);
      }
      el.addEventListener('dragover',e=>{ e.preventDefault(); e.dataTransfer.dropEffect='move'; el.classList.add('drag-over'); });
      el.addEventListener('dragleave',()=>el.classList.remove('drag-over'));
      el.addEventListener('drop',e=>{
        e.preventDefault(); el.classList.remove('drag-over');
        const src=e.dataTransfer.getData('src'); if(!src) return;
        const [from,idxStr]=src.split(':'); const idx=+idxStr;
        if(from==='bag') this._swapBag(idx,i);
        else if(from==='hotbar') this._hotbarToBag(idx,i);
      });
      grid.appendChild(el);
    }
    this.bagPanelEl.innerHTML='';
    const title=document.createElement('div'); title.className='bpTitle'; title.textContent='Bag ('+BAG_SIZE+' slots)'; this.bagPanelEl.appendChild(title);
    this.bagPanelEl.appendChild(grid);
    const hint=document.createElement('div'); hint.style.cssText='font-size:10px;opacity:0.7;margin:4px 0'; hint.textContent='Drag to move items · Click to send to hotbar'; this.bagPanelEl.appendChild(hint);
    const closeBtn=document.createElement('button'); closeBtn.className='btn'; closeBtn.style.marginTop='4px'; closeBtn.textContent='Close'; closeBtn.onclick=()=>this.closeBag(); this.bagPanelEl.appendChild(closeBtn);
    this.bagPanelEl.querySelectorAll('canvas[data-bic]').forEach(c=>{
      const x=c.getContext('2d'); x.imageSmoothingEnabled=false;
      const spr=SPR[c.dataset.bic]; if(spr) x.drawImage(spr,0,0,spr.width,spr.height,0,0,16,16);
    });
  },
  bagSlotClick(i){
    const s=Bag.slots[i]; if(!s) return;
    let placed=false;
    for(let h=0;h<Player.hotbar.length;h++){
      if(Player.hotbar[h].type==='empty'){
        Player.hotbar[h]={type:s.type,id:s.id,crop:s.id,tool:s.id,icon:s.icon,name:s.name,count:s.count};
        Bag.slots[i]=null; placed=true; break;
      }
    }
    if(!placed) spawnFloaty(Player.x-Cam.x,Player.y-Cam.y-20,'Hotbar full!',PAL.ROOF_RED);
    if(placed){ this.refreshHotbar(); this.renderBag(); }
  },

  /* ---- CHEST ---- */
  openChest(){
    if(Game.buildMode) toggleBuildMode();
    if(Bag.open) this.closeBag();
    Chest.open=true; this.renderChest(); this.chestPanelEl.classList.add('show');
  },
  closeChest(){ Chest.open=false; if(this.chestPanelEl) this.chestPanelEl.classList.remove('show'); },
  toggleChest(){ if(Chest.open) this.closeChest(); else this.openChest(); },
  _slotEl(s, onClick){
    const el=document.createElement('div'); el.className='bag-slot'+(s?'':' empty');
    if(s){
      el.title=s.name||'';
      const c=document.createElement('canvas'); c.width=16; c.height=16; c.dataset.cic=s.icon; el.appendChild(c);
      const cnt=document.createElement('span'); cnt.className='cnt'; cnt.textContent=s.count>1?s.count:''; el.appendChild(cnt);
      const nm=document.createElement('span'); nm.className='nm'; nm.textContent=(s.name||'').slice(0,5); el.appendChild(nm);
      el.onclick=onClick;
    }
    return el;
  },
  renderChest(){
    const wrap=this.chestPanelEl; if(!wrap) return;
    wrap.innerHTML='';
    const title=document.createElement('div'); title.className='bpTitle'; title.textContent='🧰 Chest ('+CHEST_SIZE+' slots)'; wrap.appendChild(title);
    // chest grid
    const sub1=document.createElement('div'); sub1.className='cpSub'; sub1.textContent='In the chest — click to TAKE to your bag'; wrap.appendChild(sub1);
    const cg=document.createElement('div'); cg.className='bag-grid';
    for(let i=0;i<CHEST_SIZE;i++) cg.appendChild(this._slotEl(Chest.slots[i],()=>this.chestTake(i)));
    wrap.appendChild(cg);
    // your bag grid
    const sub2=document.createElement('div'); sub2.className='cpSub'; sub2.textContent='Your bag — click to STORE into the chest'; wrap.appendChild(sub2);
    const bg=document.createElement('div'); bg.className='bag-grid';
    for(let i=0;i<BAG_SIZE;i++) bg.appendChild(this._slotEl(Bag.slots[i],()=>this.chestStore(i)));
    wrap.appendChild(bg);
    const closeBtn=document.createElement('button'); closeBtn.className='btn'; closeBtn.style.marginTop='6px'; closeBtn.textContent='Close'; closeBtn.onclick=()=>this.closeChest(); wrap.appendChild(closeBtn);
    // draw icons (both grids)
    wrap.querySelectorAll('canvas[data-cic]').forEach(c=>{
      const x=c.getContext('2d'); x.imageSmoothingEnabled=false;
      const spr=SPR[c.dataset.cic]; if(spr) x.drawImage(spr,0,0,spr.width,spr.height,0,0,16,16);
    });
  },
  chestTake(i){            // chest → bag
    const s=Chest.slots[i]; if(!s) return;
    const leftover=Bag.add(s.type,s.id,s.count,s.name,s.icon);
    if(leftover>0){ spawnFloaty(Player.x-Cam.x,Player.y-Cam.y-20,'Bag full!',PAL.ROOF_RED); s.count=leftover; }
    else Chest.slots[i]=null;
    if(typeof onChestTake==='function') onChestTake(s);   // Phase D hook (x2 item)
    this.renderChest();
  },
  chestStore(i){           // bag → chest
    const s=Bag.slots[i]; if(!s) return;
    if(!Chest.add(s)){ spawnFloaty(Player.x-Cam.x,Player.y-Cam.y-20,'Chest full!',PAL.ROOF_RED); return; }
    Bag.slots[i]=null;
    this.renderChest();
  },

  togglePause(){
    if(this.modalOpen&&!this.paused){ this.closeModal(); return; }
    this.paused=!this.paused;
    if(this.paused) this.openPause(); else this.closeModal();
  },
  openPause(){
    this.modalOpen=true; this.paused=true; clearMovement();
    this.modal.innerHTML=`
      <div class="modalTitle">${STRINGS.paused}</div>
      <div style="display:flex;flex-direction:column;gap:8px;align-items:stretch;">
        <button class="btn" id="muteBtnModal">${Audio.muted?STRINGS.unmute:STRINGS.mute}</button>
        <button class="btn" id="newGameBtn">${STRINGS.newGame}</button>
        <button class="btn" id="resumeBtn">${STRINGS.resume}</button>
      </div>`;
    this.modalLayer.classList.add('show');
    document.getElementById('muteBtnModal').onclick=()=>{ Audio.setMuted(!Audio.muted); document.getElementById('muteBtnModal').textContent=Audio.muted?STRINGS.unmute:STRINGS.mute; };
    document.getElementById('newGameBtn').onclick=()=>{ if(confirm('Start a new game? Your current progress will be lost.')){ newGame(); this.closeModal(); } };
    document.getElementById('resumeBtn').onclick=()=>this.closeModal();
  },
  closeModal(){
    this.modalLayer.classList.remove('show');
    this.modalOpen=false; this.paused=false;
  },

  /* ---- Pet menu ---- */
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
          <button class="btn" data-adopt="${id}">Adopt</button></div>`;
      }
      body+='</div>';
    }
    this.modal.innerHTML=`<div class="modalTitle">Adopt a Pet</div>${body}
      <button class="btn" id="closePet" style="margin-top:10px">${STRINGS.close}</button>`;
    this.modal.querySelectorAll('canvas[data-ic]').forEach(c=>{
      const x=c.getContext('2d'); x.imageSmoothingEnabled=false;
      const icon=SPR[c.dataset.ic]; if(icon) x.drawImage(icon,0,0,icon.width,icon.height,0,0,32,32);
    });
    this.modal.querySelectorAll('[data-adopt]').forEach(b=>{ b.onclick=()=>{ adoptPet(b.dataset.adopt); this.closeModal(); }; });
    document.getElementById('closePet').onclick=()=>this.closeModal();
    this.modalLayer.classList.add('show');
  },
  refreshShopPetTab(){ },

  /* ---- ITEM SHOP (buy with Time Crystals; Tools are NOT sold) ---- */
  _shopCatalog(){
    var cap=s=>s.charAt(0).toUpperCase()+s.slice(1);
    var list=[];
    // seeds (one per crop) — 2⏳
    for(var id in CROPS) list.push({type:'seed',id:id,price:2,name:STRINGS[id+'Seed']||(id+' Seeds'),icon:'ic_seed_'+id});
    // tree seeds — 4⏳
    var trees=['tree','pine','fruit','willow','bush'];
    for(var i=0;i<trees.length;i++){ var t=trees[i]; list.push({type:'treeseed',id:t,price:4,name:STRINGS['treeSeed'+cap(t)]||(t+' Seed'),icon:'ic_treeseed_'+t}); }
    // pet food — 3⏳
    list.push({type:'petfood',id:'petfood',price:3,name:STRINGS.petfood||'Pet Food',icon:'ic_petfood'});
    // crops — 5⏳
    for(var id2 in CROPS) list.push({type:'crop',id:id2,price:5,name:STRINGS[id2]||id2,icon:'ic_crop_'+id2});
    // wood — 1⏳
    list.push({type:'wood',id:'wood',price:1,name:'Wood',icon:'ic_wood'});
    return list;   // no 'tool' entries → labor tools are not sold
  },
  _crystalsNow(){ return (typeof Game!=='undefined'&&Game.crystals)?(Game.crystals|0):0; },
  openShop(){
    if(Game.buildMode) toggleBuildMode();
    if(Bag.open) this.closeBag();
    if(typeof Chest!=='undefined'&&Chest.open) this.closeChest();
    this.modalOpen=true; clearMovement();
    this.renderShop();
    this.modalLayer.classList.add('show');
  },
  renderShop(){
    var inf=(typeof INFINITE_CRYSTALS!=='undefined'&&INFINITE_CRYSTALS);
    var bal=inf?'∞':this._crystalsNow();
    var cat=this._shopCatalog();
    var rows='<div class="list" style="max-height:52vh">';
    for(var i=0;i<cat.length;i++){ var it=cat[i];
      rows+=`<div class="row">
        <canvas class="ic" width="32" height="32" data-ic="${it.icon}"></canvas>
        <div class="nm">${it.name}</div>
        <button class="btn" data-buy="${i}">${it.price} ⏳</button></div>`;
    }
    rows+='</div>';
    this.modal.innerHTML=`<div class="modalTitle">${STRINGS.shop||'Shop'}</div>
      <div style="font-size:12px;opacity:0.85;margin-bottom:6px">Balance: ⏳ <b>${bal}</b> · (tools are not sold)</div>
      ${rows}
      <div id="shopMsg" style="min-height:16px;font-size:12px;font-weight:bold;color:#c97f70;margin-top:6px"></div>
      <button class="btn" id="closeShop" style="margin-top:6px">${STRINGS.close||'Close'}</button>`;
    var self=this;
    this.modal.querySelectorAll('canvas[data-ic]').forEach(function(c){
      var x=c.getContext('2d'); x.imageSmoothingEnabled=false;
      var icon=SPR[c.dataset.ic]; if(icon) x.drawImage(icon,0,0,icon.width,icon.height,0,0,32,32);
    });
    this.modal.querySelectorAll('[data-buy]').forEach(function(b){ b.onclick=function(){ self.buyShopItem(cat[+b.dataset.buy]); }; });
    document.getElementById('closeShop').onclick=function(){ self.closeModal(); };
  },
  _shopMsg(t,good){
    var el=document.getElementById('shopMsg'); if(!el) return;
    el.style.color=good?'#5a9c5a':'#c97f70'; el.textContent=t;
  },
  buyShopItem(it){
    if(!it) return;
    var afford=(typeof FV==='undefined')||FV.canAfford(it.price);
    if(!afford){
      var need=Math.max(0, it.price - this._crystalsNow());
      this._shopMsg('Need '+need+' more crystals ⏳!');
      if(typeof Audio!=='undefined'&&Audio.err) Audio.err();
      return;   // BLOCK buy
    }
    if(typeof FV!=='undefined') FV.spend(it.price);
    Bag.add(it.type,it.id,1,it.name,it.icon);
    if(typeof Audio!=='undefined'&&Audio.place) Audio.place();
    this._shopMsg('Bought '+it.name+' (-'+it.price+'⏳)', true);
    if(Bag.open) this.renderBag();
    this.renderShop();   // refresh balance (renderShop clears the message → show it again)
    this._shopMsg('Bought '+it.name+' (-'+it.price+'⏳)', true);
  },

  /* ---- Build panel ---- */
  buildPanelEl:document.getElementById('buildPanel'),
  openBuildPanel(){
    Game.demolishMode=false;
    if(!Game.buildSel) Game.buildSel='fence';
    this.renderBuild();
    this.buildPanelEl.classList.add('show');
  },
  closeBuildPanel(){ this.buildPanelEl.classList.remove('show'); },
  renderBuild(){
    const myWood=Bag.count('wood','wood');
    const infCry=(typeof INFINITE_CRYSTALS!=='undefined'&&INFINITE_CRYSTALS);
    const myCry=(typeof Game!=='undefined'&&Game.crystals)?Game.crystals:0;
    const myCryStr=infCry?'∞':myCry;
    const embedded=(typeof FV!=='undefined'&&FV.embedded);
    let rows='';
    for(const id in BUILDS){ const b=BUILDS[id];
      if(id==='gate') continue;   // gates are fixed map features, not placeable by the player
      const sel=(!Game.demolishMode&&Game.buildSel===id)?'sel':'';
      const cry=(typeof buildCrystalCost==='function')?buildCrystalCost(id):0;
      // [GP-3] advanced buildings stay locked until the focus-minute milestone is reached
      const lockMin=(typeof buildLockedMin==='function')?buildLockedMin(id):0;
      const afford=lockMin===0 && (b.wood===0||myWood>=b.wood)&&(infCry||!embedded||myCry>=cry);
      let parts=[]; if(b.wood>0) parts.push(b.wood+'🪵'); if(embedded&&cry>0) parts.push(cry+'⏳');
      const woodStr=lockMin>0 ? ('🔒 '+lockMin+'′ focus') : (parts.length?parts.join(' '):'Free');
      const stagesStr=(b.stages||1)>1?` · ${b.stages} stages`:'';
      rows+=`<div class="row ${sel}" data-bsel="${id}">
        <canvas class="ic" width="32" height="32" data-ic="ic_${id}"></canvas>
        <div class="nm">${b.name}<small>${b.fp[0]}×${b.fp[1]}${stagesStr}${id==='barn'?' · needed for pets':''}</small></div>
        <div class="price" style="color:${afford?'#8a6f57':'#c97f70'}">${woodStr}</div></div>`;
    }
    this.buildPanelEl.innerHTML=`
      <div class="bpTitle">${STRINGS.buildMode}</div>
      <div style="font-size:11px;opacity:0.8;margin-bottom:6px">Wood: ${myWood}🪵${(embedded||infCry)?' · ⏳ '+myCryStr:''}</div>
      <div class="list">${rows}</div>
      <div style="display:flex;gap:6px;margin-top:8px">
        <button class="btn ${Game.demolishMode?'sel':''}" id="demoBtn" style="flex:1">${STRINGS.demolish}</button>
        <button class="btn" id="closeBuild" style="flex:1">${STRINGS.close}</button>
      </div>
      <div style="margin-top:6px;font-size:10px;opacity:0.7">Click/E to place · stand nearby to build</div>`;
    this.buildPanelEl.querySelectorAll('canvas[data-ic]').forEach(c=>{
      const x=c.getContext('2d'); x.imageSmoothingEnabled=false;
      const icon=SPR[c.dataset.ic]; if(icon) x.drawImage(icon,0,0,icon.width,icon.height,0,0,32,32);
    });
    this.buildPanelEl.querySelectorAll('[data-bsel]').forEach(r=>{ r.onclick=()=>{ Game.buildSel=r.dataset.bsel; Game.demolishMode=false; this.renderBuild(); }; });
    document.getElementById('demoBtn').onclick=()=>{ Game.demolishMode=!Game.demolishMode; if(Game.demolishMode) Game.buildSel=null; else Game.buildSel='fence'; this.renderBuild(); };
    document.getElementById('closeBuild').onclick=()=>{ toggleBuildMode(); };
  },

  /* ---- Tutorial ---- */
  advanceTutorial(){
    let idx=-1;
    for(let i=0;i<STRINGS.tut.length;i++){ if(!Game.tutDone[i]){ idx=i; break; } }
    this.showTutToast(idx);
  },
  showTutToast(idx){
    if(idx<0) return;
    if(this.tutShown===idx) return;
    this.tutShown=idx;
    this.toastsEl.innerHTML='';
    const t=document.createElement('div'); t.className='toast'; t.textContent=STRINGS.tut[idx];
    this.toastsEl.appendChild(t);
    requestAnimationFrame(()=>t.classList.add('show'));
  },
  hideTut(){ this.toastsEl.innerHTML=''; this.tutShown=-1; },

  /* ---- Pet popup ---- */
  showPetPopup(p,screenX,screenY){
    const hearts=Math.round(p.happy/20);
    let hs=''; for(let i=0;i<5;i++) hs+=i<hearts?'♥':'♡';
    this.petPopEl.innerHTML=`
      <div class="pn">${p.name} <small style="opacity:0.6">(${PETS[p.species].name})</small></div>
      <div style="color:${PAL.HEART_PINK};font-size:15px;letter-spacing:2px">${hs}</div>
      <div style="font-size:11px;margin-top:4px">${STRINGS.hunger}: ${Math.round(p.hunger)}</div>
      <div class="bar"><i style="width:${p.hunger}%"></i></div>`;
    this.petPopEl.style.left=Math.min(window.innerWidth-180,screenX)+'px';
    this.petPopEl.style.top=Math.max(10,screenY-90)+'px';
    this.petPopEl.style.display='block';
    clearTimeout(this._petPopTO);
    this._petPopTO=setTimeout(()=>{ this.petPopEl.style.display='none'; },3500);
  }
};

function petDesc(id){
  if(id==='chicken') return 'lays eggs when happy';
  if(id==='bunny') return 'occasionally finds flowers';
  if(id==='cat') return 'takes cute naps';
  if(id==='dog') return 'follows you when very happy';
  return '';
}

/* ---- MOUSE / CLICK ---- */
var scale=1, offX=0, offY=0;
function screenToWorld(clientX,clientY){
  const rect=canvas.getBoundingClientRect();
  const cxr=(clientX-rect.left)/rect.width*VW;
  const cyr=(clientY-rect.top)/rect.height*VH;
  return {x:cxr+Cam.x,y:cyr+Cam.y};
}
canvas.addEventListener('mousemove',e=>{
  Input.usingMouse=true;
  const w=screenToWorld(e.clientX,e.clientY);
  Input.mouseWorld=w;
  Input.mouseTile={x:Math.floor(w.x/TS),y:Math.floor(w.y/TS)};
});
canvas.addEventListener('mousedown',e=>{
  if(UI.paused||UI.modalOpen) return;
  if(typeof isObserve==='function' && isObserve()) return;   // observe mode: no mouse interaction
  Input.usingMouse=true;
  const w=screenToWorld(e.clientX,e.clientY);
  const tx=Math.floor(w.x/TS), ty=Math.floor(w.y/TS);
  const pet=petAtTile(tx,ty);
  if(pet&&!Game.buildMode){ UI.showPetPopup(pet,e.clientX,e.clientY); return; }
  if(Game.buildMode){ Input.mouseTile={x:tx,y:ty}; tryPlaceAtGhost(); return; }
  // ---- CHEST: click the chest tile while standing nearby → open/close ----
  if(typeof Chest!=='undefined' && World.chest && tx===World.chest.tx && ty===World.chest.ty
     && typeof nearChest==='function' && nearChest()){ UI.toggleChest(); return; }
  const pdx=Math.abs(tx-Player.tileX()), pdy=Math.abs(ty-Player.tileY());
  if(pdx<=1&&pdy<=1){
    const slot=Player.hotbar[Player.sel];
    if(pet){ if(slot&&slot.type==='petfood'&&slot.count>0) feedPet(pet); else if(!slot||slot.type==='empty') strokePet(pet); return; }
    useItemOnTile(tx,ty);
  }
});
window.addEventListener('keydown',()=>{ Input.usingMouse=false; });

/* ============================================================
   MINIMAP — small map in the top-right corner; toggle with M or click
   ============================================================ */
var Minimap = {
  visible:true, dirty:true, base:null, marks:[],
  el:null, btn:null, mctx:null, W:160, H:120,
  init(){
    this.el=document.getElementById('minimap');
    this.btn=document.getElementById('minimapBtn');
    if(this.el){
      this.W=this.el.width; this.H=this.el.height;
      this.mctx=this.el.getContext('2d'); this.mctx.imageSmoothingEnabled=false;
      this.el.addEventListener('click',()=>this.toggle());
    }
    if(this.btn) this.btn.addEventListener('click',()=>this.toggle());
    this.apply();
  },
  toggle(){ this.visible=!this.visible; this.apply(); },
  apply(){
    if(this.el) this.el.style.display=this.visible?'block':'none';
    if(this.btn) this.btn.style.display=this.visible?'none':'block';
  },
  // build a 1px/tile base + landmark list (runs once after the world is created)
  build(){
    var bc=mkCanvas(MAPW,MAPH), bx=ctxOf(bc);
    var COL={0:'#9ccf7a',1:'#5a92c4',2:'#e4cf9a',3:'#bda06a',4:'#5a92c4',
             5:'#a8a29a',6:'#9a7b4e',7:'#7a6248',8:'#9a7b4e'};
    for(var y=0;y<MAPH;y++) for(var x=0;x<MAPW;x++){
      bx.fillStyle=COL[World.terrain[y][x]]||'#9ccf7a'; bx.fillRect(x,y,1,1);
    }
    var TREES={tree:1,pine:1,oak:1,willow:1,fruit:1,tspine:1,bush:1,d_deadtree:1};
    for(var i=0;i<World.scenery.length;i++){ var s=World.scenery[i];
      if(TREES[s.kind]&&World.inBounds(s.tx,s.ty)){ bx.fillStyle='#4f8a4a'; bx.fillRect(s.tx,s.ty,1,1); }
    }
    this.base=bc;
    this.marks=[];
    var LAND={d_altar:'#6cf0a0',d_ruin:'#8a7e72',d_well:'#ffe08a',d_fountain:'#8fd8ff',
              d_greenhouse:'#bdf0a0',d_marketstall:'#f0b46a',d_tent:'#e58a7a'};
    for(var i=0;i<World.scenery.length;i++){ var s=World.scenery[i];
      if(LAND[s.kind]) this.marks.push({x:s.tx,y:s.ty,c:LAND[s.kind]});
    }
    for(var bi=0;bi<Game.buildings.length;bi++){ var b=Game.buildings[bi];
      if(b.id&&b.id!=='fence'&&b.id!=='path') this.marks.push({x:b.tx,y:b.ty,c:'#e0625a'});
    }
    if(Game.bridge) this.marks.push({x:Game.bridge.xc,y:Game.bridge.y0,c:'#caa06a'});
    this.dirty=false;
  },
  draw(){
    if(!this.visible||!this.mctx) return;
    if(this.dirty||!this.base) this.build();
    var c=this.mctx, kx=this.W/MAPW, ky=this.H/MAPH;
    c.imageSmoothingEnabled=false;
    c.clearRect(0,0,this.W,this.H);
    c.drawImage(this.base,0,0,MAPW,MAPH,0,0,this.W,this.H);
    // landmark dots
    for(var i=0;i<this.marks.length;i++){ var m=this.marks[i], mx=m.x*kx, my=m.y*ky;
      c.fillStyle='rgba(40,30,20,0.7)'; c.fillRect(mx-1.5,my-1.5,5,5);
      c.fillStyle=m.c; c.fillRect(mx-0.5,my-0.5,3,3);
    }
    // current camera view rectangle
    var vx=Cam.x/TS*kx, vy=Cam.y/TS*ky, vw=VW/TS*kx, vh=VH/TS*ky;
    c.strokeStyle='rgba(255,255,255,0.55)'; c.lineWidth=1;
    c.strokeRect(Math.round(vx)+0.5,Math.round(vy)+0.5,Math.round(vw),Math.round(vh));
    // PLAYER MARKER — big white dot with a bold outline
    var px=Player.x/TS*kx, py=Player.y/TS*ky;
    c.fillStyle='rgba(30,22,16,0.92)'; c.beginPath(); c.arc(px,py,4.5,0,Math.PI*2); c.fill();
    c.fillStyle='#ffffff'; c.beginPath(); c.arc(px,py,3,0,Math.PI*2); c.fill();
  }
};
