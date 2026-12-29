// ===== 볼파이트 3D: 화면 흐름, 조작, HUD, 소리, 온라인 =====
(function(){
const $=id=>document.getElementById(id);
const READY=new Set(Object.keys(CH).filter(k=>k!=='tong'));
let pick=[4,37],tab=0,running=false,mode=null,view=null,last=performance.now();
const touchDev=('ontouchstart' in window)||navigator.maxTouchPoints>0;

// ---- 캐릭터 선택 ----
function renderSel(){const g=$('grid');g.innerHTML='';
  for(const c of CHARS){const ok=READY.has(c.skill);const d=document.createElement('div');d.className='opt'+(ok?'':' soon')+(pick[0]===c.id?' p1':'')+(pick[1]===c.id?' p2':'');
    d.innerHTML=(c.hidden?'<span class="hid">히든</span>':'')+'<img src="'+c.img+'"><b></b>';d.querySelector('b').textContent=c.name;
    if(ok)d.onclick=()=>{if(net.role==='guest'){pick[1]=c.id;}else if(net.role==='host'){pick[0]=c.id;}else pick[tab]=c.id;renderSel();net.sendPick();snd('click');};
    g.appendChild(d);}
  $('pk1').textContent='1P: '+CBYID[pick[0]].name;$('pk2').textContent='2P: '+CBYID[pick[1]].name;}
$('tab1').onclick=()=>{tab=0;$('tab1').className='on1';$('tab2').className='ghost';};
$('tab2').onclick=()=>{tab=1;$('tab2').className='on2';$('tab1').className='ghost';};

// ---- 게임 시작/종료 ----
function showGame(on){$('sel').style.display=on?'none':'';$('modes').style.display=on?'none':'flex';$('game').style.display=on?'block':'none';$('hud').style.display=on?'flex':'none';$('topbtn').style.display=on?'flex':'none';
  $('pad').style.display=on&&touchDev&&(mode==='solo'||mode==='online'||mode==='guest')?'block':'none';if(on)R.resize();}
function begin(m){mode=m;R.clear();startGame(pick[0],pick[1],m);running=true;view=null;$('over').style.display='none';showGame(true);}
function home(){running=false;S=null;mode=mode==='guest'?'guest':null;showGame(false);$('over').style.display='none';renderSel();}
$('mSolo').onclick=()=>{unlock();begin('solo');};
$('mLocal').onclick=()=>{unlock();begin('local');};
$('mWatch').onclick=()=>{unlock();begin('watch');};
$('mOnline').onclick=()=>{unlock();$('netModal').style.display='flex';};
const doRetry=()=>{if(net.role==='guest'){net.send({t:'cmd',c:'retry'});return;}begin(mode);if(net.role==='host')net.send({t:'start'});};
const doHome=()=>{if(net.role==='guest'){net.send({t:'cmd',c:'home'});return;}home();if(net.role==='host')net.send({t:'home'});};
$('bRetry').onclick=$('oRetry').onclick=doRetry;$('bHome').onclick=$('oHome').onclick=doHome;

// ---- 키보드 / 조이스틱 ----
const keys=new Set();const pad={x:0,y:0};const cnt={1:{j:0,k:0},2:{j:0,k:0}};
addEventListener('keydown',e=>{if(e.target&&e.target.tagName==='INPUT')return;const k=e.code;
  if(['KeyW','KeyA','KeyS','KeyD','KeyJ','KeyK','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Period','Slash','Space'].includes(k)&&(running||net.role==='guest'))e.preventDefault();
  if(e.repeat)return;keys.add(k);const two=mode==='local';
  if(k==='KeyJ'||(!two&&k==='Period'))cnt[1].j++;if(k==='KeyK'||(!two&&k==='Slash'))cnt[1].k++;
  if(two&&k==='Period')cnt[2].j++;if(two&&k==='Slash')cnt[2].k++;},{passive:false});
addEventListener('keyup',e=>keys.delete(e.code));addEventListener('blur',()=>keys.clear());
function kv(u,d,l,r){let x=(keys.has(r)?1:0)-(keys.has(l)?1:0),y=(keys.has(d)?1:0)-(keys.has(u)?1:0);const m=Math.hypot(x,y);return m?{x:x/m,y:y/m}:{x:0,y:0};}
function myVec(){const two=mode==='local';let v=kv('KeyW','KeyS','KeyA','KeyD');if(!v.x&&!v.y&&!two)v=kv('ArrowUp','ArrowDown','ArrowLeft','ArrowRight');if(!v.x&&!v.y&&(pad.x||pad.y))v={x:pad.x,y:pad.y};return v;}
(function(){const base=$('padBase'),knob=$('padKnob');let id=null;
  const mv=(cx,cy)=>{const r=base.getBoundingClientRect(),ox=r.left+r.width/2,oy=r.top+r.height/2;let dx=cx-ox,dy=cy-oy;const m=Math.hypot(dx,dy),R2=r.width/2-10;if(m>R2){dx=dx/m*R2;dy=dy/m*R2;}knob.style.left=(40+dx)+'px';knob.style.top=(40+dy)+'px';const n=Math.hypot(dx,dy)/R2;if(n<.18){pad.x=pad.y=0;}else{const l=Math.hypot(dx,dy);pad.x=dx/l;pad.y=dy/l;}};
  const end=()=>{id=null;knob.style.left='40px';knob.style.top='40px';pad.x=pad.y=0;};
  base.addEventListener('pointerdown',e=>{id=e.pointerId;try{base.setPointerCapture(id);}catch(_){}mv(e.clientX,e.clientY);e.preventDefault();});
  base.addEventListener('pointermove',e=>{if(e.pointerId===id)mv(e.clientX,e.clientY);});base.addEventListener('pointerup',end);base.addEventListener('pointercancel',end);
  $('padJ').addEventListener('pointerdown',e=>{e.preventDefault();cnt[1].j++;});$('padK').addEventListener('pointerdown',e=>{e.preventDefault();cnt[1].k++;});})();
// 카메라 기준 방향(화면 위 = 아레나 위)이라 그대로 사용
function feedInput(){const v=myVec();IN[1].x=v.x;IN[1].y=v.y;IN[1].j=cnt[1].j;IN[1].k=cnt[1].k;
  if(mode==='local'){const v2=kv('ArrowUp','ArrowDown','ArrowLeft','ArrowRight');IN[2].x=v2.x;IN[2].y=v2.y;IN[2].j=cnt[2].j;IN[2].k=cnt[2].k;}}

// ---- HUD ----
function hud(st){const h=$('hud');const main=st.balls.filter(b=>!b.ally&&b.p);let html='';
  for(const b of main){const u=b.ult!=null?b.ult:ultPct(b);html+='<div class="card"><div class="nm"><i style="background:'+(b.team===1?'#2e86e4':'#ff6a4a')+'">'+b.p+'P</i><span></span></div>'+
    '<div class="bar"><div style="width:'+(clamp(b.hp/b.maxHp,0,1)*100)+'%"></div><span>'+Math.ceil(b.hp)+'</span></div><div class="g"><div style="width:'+(b.g*100)+'%"></div></div><div class="u"><div style="width:'+u+'%"></div></div></div>';}
  if(h._h!==html){h._h=html;h.innerHTML=html;const sp=h.querySelectorAll('.nm span');main.forEach((b,i)=>{if(sp[i])sp[i].textContent=b.name;});}
  const me=st.balls[mode==='guest'?1:0];if(me&&touchDev){const rd=me.g>=1,ur=(me.ult!=null?me.ult:ultPct(me))>=99.5;$('padJ').className='pb'+(rd&&!ur?'':' dim');$('padK').className='pb'+(rd&&ur?'':' dim');}
  if(st.over&&$('over').style.display!=='flex'){$('over').style.display='flex';const w=st.over.win;$('overT').textContent=w?(w+'P 승리!'):'무승부!';}}

// ---- 소리 ----
let AC=null;function unlock(){try{AC=AC||new (window.AudioContext||window.webkitAudioContext)();AC.resume();}catch(e){}}
addEventListener('pointerdown',unlock,{once:true});
const SND={hit:[['square',220,110,.06,.12]],skill:[['triangle',520,880,.12,.15]],die:[['sawtooth',300,60,.5,.25]],win:[['triangle',523,523,.15,.2],['triangle',659,659,.15,.2,.15],['triangle',784,784,.3,.2,.3]],
  dash:[['noise',0,0,.2,.25,0,1500]],kiss:[['sine',900,1400,.12,.2]],whip:[['noise',0,0,.06,.6,0,3000]],boom:[['noise',0,0,.4,.6,0,500],['sine',90,40,.4,.4]],fart:[['sawtooth',90,60,.25,.15]],mega:[['noise',0,0,.9,.9,0,400],['sine',70,30,.8,.6]],
  poop:[['sine',160,90,.12,.2]],chomp:[['noise',0,0,.1,.4,0,900]],fartbeam:[['sawtooth',70,55,1.2,.25]],swish:[['noise',0,0,.15,.3,0,2500]],rip:[['noise',0,0,.35,.6,0,1200]],ult:[['sawtooth',200,800,.4,.25],['triangle',400,1200,.4,.2]],
  hum:[['sine',80,90,1.6,.25]],zip:[['sine',1800,600,.2,.2]],charge:[['sawtooth',200,900,2,.15]],crack:[['noise',0,0,.3,.9,0,4000],['square',60,40,.3,.3]],pop:[['sine',600,200,.15,.3]],punch:[['noise',0,0,.08,.6,0,800]],kick:[['noise',0,0,.12,.6,0,600]],
  cloak:[['sine',400,2000,.4,.15]],snipe:[['noise',0,0,.5,1,0,2600],['sine',110,40,.4,.5]],stab:[['noise',0,0,.08,.6,0,3500]],pew:[['noise',0,0,.07,.4,0,1400]],slip:[['sine',900,180,.35,.25]],screech:[['sawtooth',900,300,.6,.2]],swing:[['noise',0,0,.25,.4,0,1500]],
  click:[['square',880,880,.04,.08]],wn_sblue:[['sine',300,600,.4,.2]],wn_sred:[['sine',700,300,.2,.2]],wn_flurry:[['noise',0,0,.1,.4,0,900]],wn_dkick:[['noise',0,0,.1,.4,0,700]]};
function snd(k){if(!AC)return;const L=SND[k];if(!L)return;const t0=AC.currentTime;
  for(const [ty,f0,f1,dur,vol,del,fq] of L){const t=t0+(del||0);const g=AC.createGain();g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+dur);g.connect(AC.destination);
    if(ty==='noise'){const n=AC.createBufferSource(),bf=AC.createBuffer(1,Math.max(1,AC.sampleRate*dur),AC.sampleRate),d=bf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;n.buffer=bf;const fl=AC.createBiquadFilter();fl.type='bandpass';fl.frequency.value=fq||1000;n.connect(fl);fl.connect(g);n.start(t);}
    else{const o=AC.createOscillator();o.type=ty;o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(Math.max(20,f1),t+dur);o.connect(g);o.start(t);o.stop(t+dur+.05);}}}
let sndN=0;R.sfx=k=>{if(sndN>8)return;sndN++;snd(k);};setInterval(()=>sndN=0,100);

// ---- 루프 ----
function loop(now){const dt=Math.min(.05,(now-last)/1000);last=now;
  if(running&&S){feedInput();step(dt/2);step(dt/2);R.frame(S,dt);hud(S);if(net.role==='host')net.pushState();}
  else if(mode==='guest'&&view){R.frame(view,dt);hud(view);net.guestInput();}
  requestAnimationFrame(loop);}
R.init($('game'));renderSel();requestAnimationFrame(loop);
window.__g={begin,home,get S(){return S;},IN,cnt,keys,setPick(a,b){pick=[a,b];renderSel();}};

// ---- 온라인 (방장이 게임을 돌리고 상태를 보내줌, 친구는 입력만 보냄) ----
const net={role:null,peer:null,conn:null,rd:{h:0,g:0},lastSend:0,
  send(d){try{if(this.conn&&this.conn.open)this.conn.send(d);}catch(e){}},
  sendPick(){if(this.role==='host')this.send({t:'pick',p:0,i:pick[0]});if(this.role==='guest')this.send({t:'pick',p:1,i:pick[1]});},
  pushState(){const n=performance.now();if(n-this.lastSend<50||!this.conn||!this.conn.open)return;const dc=this.conn.dataChannel;if(dc&&dc.bufferedAmount>300000)return;this.lastSend=n;
    const balls=S.balls.map(b=>({i:b.i,cid:b.cid,name:b.name,col:b.col,x:Math.round(b.x),y:Math.round(b.y),r:b.r,hp:b.hp,maxHp:b.maxHp,team:b.team,p:b.p,alive:b.alive,g:b.g,ult:ultPct(b),wa:b.wa,wlen:b.wlen,fac:b.fac,vis:b.vis,flash:b.flash,shield:b.shield,ally:b.ally}));
    this.send({t:'s',st:{balls,objs:S.objs,fx:S.fx,bg:S.bg,shake:S.shake,over:S.over}});},
  guestInput(){const n=performance.now();if(n-(this.lastIn||0)<33)return;this.lastIn=n;const v=myVec();this.send({t:'in',x:v.x,y:v.y,j:cnt[1].j,k:cnt[1].k});}};
const st=t=>$('netStatus').textContent=t;
function toast(t){const e=$('toast');e.textContent=t;e.style.display='block';clearTimeout(toast.h);toast.h=setTimeout(()=>e.style.display='none',2600);}
try{$('netName').value=localStorage.getItem('bf3Name')||'';}catch(e){}
$('netName').oninput=()=>{try{localStorage.setItem('bf3Name',$('netName').value);}catch(e){}};
const myName=()=>($('netName').value||'').trim().slice(0,12)||(net.role==='host'?'방장':'친구');
function rtcOk(){try{const pc=new RTCPeerConnection();pc.createDataChannel('t');pc.close();return true;}catch(e){st('이 브라우저는 실시간 연결이 막혀 있어요. 크롬·사파리로 직접 열어주세요');return false;}}
function code4(){const A='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';let c='';for(let i=0;i<4;i++)c+=A[Math.floor(Math.random()*A.length)];return c;}
function badge(t){$('netBadge').style.display=t?'flex':'none';$('netBadgeT').textContent=t||'';}
function syncReady(){const n=net.rd.h+net.rd.g;$('netReady').textContent=((net.role==='host'?net.rd.h:net.rd.g)?'준비 취소 ':'준비 ')+'('+n+'/2)';}
function leave(){try{net.conn&&net.conn.close();}catch(e){}try{net.peer&&net.peer.destroy();}catch(e){}const wasGuest=net.role==='guest';net.role=net.peer=net.conn=null;net.rd={h:0,g:0};badge('');
  $('netMain').style.display='';$('netRoom').style.display='none';$('netLeave').style.display='none';$('netReady').style.display='none';st('');if(wasGuest||mode==='guest'){mode=null;view=null;showGame(false);}renderSel();}
$('netClose').onclick=()=>$('netModal').style.display='none';$('netLeave').onclick=leave;$('netQuit').onclick=leave;
function roomUi(c){$('netMain').style.display='none';$('netRoom').style.display='';$('netCodeShow').textContent=c;$('netLeave').style.display='';}
function onConnected(c){$('netReady').style.display='';net.rd={h:0,g:0};syncReady();net.send({t:'name',n:myName()});net.sendPick();badge('방 '+c+' · 연결됨');
  st(net.role==='host'?'친구 접속! 방장은 1P, 친구는 2P를 골라요':'접속 완료! 2P 캐릭터를 골라줘');}
function onData(d){if(!d)return;
  if(d.t==='name'){net.other=String(d.n||'상대').slice(0,12);toast(net.other+' 님이 들어왔어요!');snd('win');badge('방 '+($('netCodeShow').textContent)+' · '+myName()+' vs '+net.other);}
  else if(d.t==='pick'&&CBYID[d.i]&&READY.has(CBYID[d.i].skill)){pick[d.p]=d.i;renderSel();snd('click');}
  else if(d.t==='rdy'&&net.role==='host'){net.rd.g=d.v?1:0;syncReady();tryStart();}
  else if(d.t==='ready'&&net.role==='guest'){net.rd.h=d.h;net.rd.g=d.g;syncReady();}
  else if(d.t==='in'&&net.role==='host'){IN[3].x=+d.x||0;IN[3].y=+d.y||0;IN[3].j=d.j|0;IN[3].k=d.k|0;}
  else if(d.t==='cmd'&&net.role==='host'){if(d.c==='retry')doRetry();if(d.c==='home')doHome();}
  else if(d.t==='start'&&net.role==='guest'){mode='guest';$('netModal').style.display='none';R.clear();$('over').style.display='none';view=null;showGame(true);cnt[1].j=cnt[1].k=0;}
  else if(d.t==='home'&&net.role==='guest'){view=null;showGame(false);mode='guest';renderSel();$('netModal').style.display='flex';}
  else if(d.t==='s'&&net.role==='guest'){if(!view&&!$('game').style.display.includes('block')){mode='guest';showGame(true);}view=d.st;}}
function tryStart(){if(net.role==='host'&&net.rd.h&&net.rd.g){net.rd={h:0,g:0};syncReady();net.send({t:'ready',h:0,g:0});$('netModal').style.display='none';IN[3].j=IN[3].k=0;begin('online');net.send({t:'start'});}}
$('netReady').onclick=()=>{if(net.role==='host'){net.rd.h=net.rd.h?0:1;syncReady();net.send({t:'ready',h:net.rd.h,g:net.rd.g});tryStart();}else{net.rd.g=net.rd.g?0:1;syncReady();net.send({t:'rdy',v:net.rd.g});}};
$('netHost').onclick=()=>{if(!rtcOk())return;const c=code4();st('연결 준비 중...');net.peer=new Peer('nsbf3d-'+c);net.role='host';
  net.peer.on('open',()=>{roomUi(c);st('친구가 이 코드를 입력하길 기다리는 중...');badge('방 '+c+' · 대기 중');});
  net.peer.on('error',e=>st('연결 오류: '+e.type));
  net.peer.on('connection',cn=>{if(net.conn&&net.conn.open){cn.close();return;}net.conn=cn;cn.on('open',()=>onConnected(c));cn.on('data',onData);cn.on('close',()=>{net.conn=null;toast('친구가 나갔어요');badge('방 '+c+' · 대기 중');$('netReady').style.display='none';});});};
$('netJoin').onclick=()=>{const c=($('netCode').value||'').trim().toUpperCase();if(c.length<4){st('방 코드 4자리를 입력해줘');return;}if(!rtcOk())return;st('접속 중...');
  net.peer=new Peer();net.role='guest';net.peer.on('error',e=>st(e.type==='peer-unavailable'?'그 코드의 방이 없어요':'연결 오류: '+e.type));
  net.peer.on('open',()=>{net.conn=net.peer.connect('nsbf3d-'+c,{reliable:true});net.conn.on('open',()=>{roomUi(c);onConnected(c);mode='guest';});net.conn.on('data',onData);net.conn.on('close',()=>{toast('방장이 방을 나갔어요');leave();});});};
window.__net=net;
})();
