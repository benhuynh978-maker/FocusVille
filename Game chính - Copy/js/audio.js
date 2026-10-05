/* ============================================================
   AUDIO — WebAudio synthesized sounds + background music
   ============================================================ */

var Audio = {
  ctx:null, muted:false, master:null, _noise:null, ambient:null,
  init(){
    try{ this.ctx=new (window.AudioContext||window.webkitAudioContext)(); }catch(e){ this.ctx=null; return; }
    this.master=this.ctx.createGain();
    this.master.gain.value=this.muted?0:1;
    this.master.connect(this.ctx.destination);
  },
  TRACKS:[
    {src:'Music/Yellow Wheat.mp3',         label:'Yellow Wheat'},
    {src:'Music/Sunlit Parcel Street.mp3', label:'Sunlit Parcel Street'},
    {src:'Music/Sunlit Parcel Street (1).mp3', label:'Sunlit Parcel St. 2'},
    {src:'Music/Early.mp3',               label:'Early'},
    {src:'Music/New Wheat Season.mp3',     label:'New Wheat Season'},
    {src:'Music/Noon.mp3',                label:'Noon'}
  ],
  trackIdx:0,
  setMuted(m){
    this.muted=m;
    if(this.master) this.master.gain.value=m?0:1;
    const bg=document.getElementById('bgMusic');
    if(bg) bg.volume=m?0:0.45;
    const btn=document.getElementById('muteBtn');
    if(btn) btn.textContent=m?'🔇':'🔊';
  },
  startBgMusic(){
    const bg=document.getElementById('bgMusic');
    if(!bg) return;
    bg.loop=false; bg.volume=this.muted?0:0.45;
    if(!bg._pasvAutoNext){
      bg._pasvAutoNext=true;
      bg.addEventListener('ended',()=>Audio.playTrack(Audio.trackIdx+1));
    }
    bg.play().catch(()=>{});
  },
  playTrack(idx){
    this.trackIdx=((idx%this.TRACKS.length)+this.TRACKS.length)%this.TRACKS.length;
    const t=this.TRACKS[this.trackIdx];
    const bg=document.getElementById('bgMusic');
    if(!bg) return;
    bg.src=t.src; bg.volume=this.muted?0:0.45;
    bg.play().catch(()=>{});
    const lbl=document.getElementById('trackName');
    if(lbl) lbl.textContent='♪ '+t.label;
  },
  noise(){
    if(this._noise) return this._noise;
    const n=this.ctx.sampleRate*2, b=this.ctx.createBuffer(1,n,this.ctx.sampleRate), d=b.getChannelData(0);
    for(let i=0;i<n;i++) d[i]=Math.random()*2-1;
    this._noise=b; return b;
  },
  blip(freq,dur=0.08,type='sine',vol=0.12){
    if(this.muted||!this.ctx) return;
    if(this.ctx.state==='suspended') this.ctx.resume();
    const o=this.ctx.createOscillator(), g=this.ctx.createGain();
    o.type=type; o.frequency.value=freq;
    g.gain.setValueAtTime(vol,this.ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001,this.ctx.currentTime+dur);
    o.connect(g); g.connect(this.master||this.ctx.destination);
    o.start(); o.stop(this.ctx.currentTime+dur);
  },
  glide(f0,f1,dur,type='sine',vol=0.1){
    if(this.muted||!this.ctx) return;
    const t=this.ctx.currentTime, o=this.ctx.createOscillator(), g=this.ctx.createGain();
    o.type=type; o.frequency.setValueAtTime(f0,t); o.frequency.exponentialRampToValueAtTime(Math.max(20,f1),t+dur);
    g.gain.setValueAtTime(vol,t); g.gain.exponentialRampToValueAtTime(0.0001,t+dur);
    o.connect(g); g.connect(this.master); o.start(); o.stop(t+dur);
  },
  noiseBurst(dur,freq,q,vol,type='bandpass'){
    if(this.muted||!this.ctx) return;
    const t=this.ctx.currentTime, src=this.ctx.createBufferSource(); src.buffer=this.noise();
    const f=this.ctx.createBiquadFilter(); f.type=type; f.frequency.value=freq; if(f.Q) f.Q.value=q;
    const g=this.ctx.createGain(); g.gain.setValueAtTime(vol,t); g.gain.exponentialRampToValueAtTime(0.0001,t+dur);
    src.connect(f); f.connect(g); g.connect(this.master); src.start(); src.stop(t+dur);
  },
  plant(){ this.blip(420,0.09,'sine'); this.noiseBurst(0.12,900,1,0.05); },
  water(){ this.blip(620,0.06,'triangle',0.07); this.noiseBurst(0.18,1400,0.7,0.04,'lowpass'); },
  harvest(){ this.blip(660,0.08,'square',0.07); setTimeout(()=>this.blip(880,0.08,'square',0.07),70); },
  coin(){ this.blip(880,0.06,'square',0.08); setTimeout(()=>this.blip(1180,0.07,'square',0.07),55); },
  heart(){ this.blip(720,0.1,'sine',0.1); setTimeout(()=>this.blip(960,0.1,'sine',0.08),80); },
  place(){ this.blip(150,0.13,'triangle',0.12); this.noiseBurst(0.16,400,0.8,0.08,'lowpass'); },
  step(){ this.noiseBurst(0.06,520,0.9,0.035); },
  err(){ this.blip(160,0.12,'sawtooth',0.06); },
  pet(species){
    if(species==='cat') this.glide(700,420,0.35,'sine',0.09);
    else if(species==='dog'){ this.blip(280,0.08,'square',0.1); setTimeout(()=>this.blip(230,0.1,'square',0.09),90); }
    else if(species==='chicken'){ this.blip(900,0.05,'triangle',0.08); setTimeout(()=>this.blip(760,0.06,'triangle',0.07),70); }
    else if(species==='bunny') this.glide(1100,1500,0.1,'sine',0.06);
  },
  chop(){ this.noiseBurst(0.09,300,1.2,0.18,'lowpass'); this.blip(180,0.08,'sawtooth',0.07); },
  cricket(){ const f=3800+Math.random()*400; this.blip(f,0.02,'square',0.025); setTimeout(()=>this.blip(f,0.02,'square',0.025),45); },
  bird(){ const f=1700+Math.random()*500; this.glide(f,f*1.4,0.12,'sine',0.05); },
  frog(){
    if(this.muted||!this.ctx) return;
    // "croak" — frog call: glide down low + burst noise
    this.glide(320,180,0.14,'sine',0.07);
    setTimeout(()=>this.glide(260,150,0.1,'sine',0.06),120);
    this.noiseBurst(0.1,200,0.6,0.04,'lowpass');
  },
  // bee buzzing — fast vibrating sawtooth
  buzz(){
    if(this.muted||!this.ctx) return;
    const t=this.ctx.currentTime, o=this.ctx.createOscillator(), g=this.ctx.createGain();
    const lfo=this.ctx.createOscillator(), lg=this.ctx.createGain();
    o.type='sawtooth'; o.frequency.value=210;
    lfo.frequency.value=27; lg.gain.value=28; lfo.connect(lg); lg.connect(o.frequency);
    g.gain.setValueAtTime(0.0001,t); g.gain.linearRampToValueAtTime(0.035,t+0.06);
    g.gain.linearRampToValueAtTime(0.0001,t+0.5);
    o.connect(g); g.connect(this.master); o.start(); lfo.start(); o.stop(t+0.5); lfo.stop(t+0.5);
  },
  // night owl — "hoo... hoo"
  owl(){
    if(this.muted||!this.ctx) return;
    this.glide(400,300,0.25,'sine',0.08);
    setTimeout(()=>this.glide(380,290,0.32,'sine',0.07),360);
  },
  // wind rustling leaves
  rustle(){
    if(this.muted||!this.ctx) return;
    this.noiseBurst(0.6,1200,0.4,0.028,'bandpass');
  },
  // water splash (wading/fishing/frog jumping)
  splash(){
    if(this.muted||!this.ctx) return;
    this.noiseBurst(0.22,1500,0.5,0.07,'lowpass');
    this.glide(820,300,0.15,'sine',0.05);
  },
  // tree falling "crash"
  treefall(){
    if(this.muted||!this.ctx) return;
    this.noiseBurst(0.5,260,0.5,0.16,'lowpass');
    this.blip(90,0.4,'sawtooth',0.08);
    setTimeout(()=>this.noiseBurst(0.3,180,0.4,0.1,'lowpass'),130);
  },
  // rooster crowing at dawn
  rooster(){
    if(this.muted||!this.ctx) return;
    this.glide(680,920,0.12,'square',0.07);
    setTimeout(()=>this.glide(960,640,0.32,'square',0.08),140);
  },
  // cicada at noon
  cicada(){
    if(this.muted||!this.ctx) return;
    this.noiseBurst(0.85,4200,3,0.02,'bandpass');
  },
  // UI click
  click(){ this.blip(660,0.03,'square',0.05); },
  // fish caught sound
  reelCatch(){
    if(this.muted||!this.ctx) return;
    this.blip(520,0.07,'triangle',0.07);
    setTimeout(()=>this.blip(780,0.09,'triangle',0.08),80);
    setTimeout(()=>this.blip(1040,0.1,'triangle',0.07),170);
  },
  // casting the fishing rod
  cast(){
    if(this.muted||!this.ctx) return;
    this.glide(900,400,0.18,'sine',0.05);
    setTimeout(()=>this.splash(),180);
  },
  // footstep by terrain: 0=grass,2=sand,3=path,1/4=water
  stepOn(tr){
    if(this.muted||!this.ctx) return;
    if(tr===2) this.noiseBurst(0.07,900,0.6,0.045,'bandpass');      // sand rustling
    else if(tr===3||tr===5) this.noiseBurst(0.05,360,1.2,0.05,'lowpass'); // hard path/stone
    else if(tr===6||tr===8){ this.blip(150,0.05,'triangle',0.05); this.noiseBurst(0.04,300,1,0.03,'lowpass'); } // hollow wood
    else if(tr===7){ this.noiseBurst(0.1,260,0.5,0.06,'lowpass'); } // squelchy mud
    else if(tr===1||tr===4) this.splash();                          // water
    else this.noiseBurst(0.06,520,0.9,0.03);                        // soft grass
  },
  // rain sound (light lowpass noise)
  rain(intensity=0.5){
    if(this.muted||!this.ctx) return;
    const vol=intensity*0.04;
    this.noiseBurst(0.3,800,0.3,vol,'lowpass');
  },
  startAmbient(){
    if(!this.ctx||this.ambient) return;
    const t=this.ctx.currentTime;
    const wSrc=this.ctx.createBufferSource(); wSrc.buffer=this.noise(); wSrc.loop=true;
    const wFilt=this.ctx.createBiquadFilter(); wFilt.type='bandpass'; wFilt.frequency.value=850; wFilt.Q.value=0.5;
    const wGain=this.ctx.createGain(); wGain.gain.value=0;
    wSrc.connect(wFilt); wFilt.connect(wGain); wGain.connect(this.master); wSrc.start();
    const aSrc=this.ctx.createBufferSource(); aSrc.buffer=this.noise(); aSrc.loop=true;
    const aFilt=this.ctx.createBiquadFilter(); aFilt.type='lowpass'; aFilt.frequency.value=320;
    const aGain=this.ctx.createGain(); aGain.gain.value=0.012;
    const lfo=this.ctx.createOscillator(); lfo.frequency.value=0.07; const lfoG=this.ctx.createGain(); lfoG.gain.value=0.01;
    lfo.connect(lfoG); lfoG.connect(aGain.gain);
    aSrc.connect(aFilt); aFilt.connect(aGain); aGain.connect(this.master); aSrc.start(); lfo.start();
    this.ambient={ wGain };
  },
  updateWater(prox){
    if(!this.ambient) return;
    const g=this.ambient.wGain.gain, target=prox*0.05;
    g.setTargetAtTime(this.muted?0:target,this.ctx.currentTime,0.4);
  }
};
