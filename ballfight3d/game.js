// 아리스 시네니건 — 조작, 전투 규칙, 봇, 화면
const $=i=>document.getElementById(i);let ents=[],me=null,state='lobby',mode='brawl',clock=0,paused=false,camYaw=.5,camPit=.22,camD=15,camR=15,shk=0,hurtA=0;
const WIN=10,TIME=300,BOTS=7;let store={};try{store=JSON.parse(localStorage.getItem('aris')||'{}');}catch(_){}
const save=()=>{try{localStorage.setItem('aris',JSON.stringify(store));}catch(_){}};
let myC=BY[store.c]?store.c:21;$('sens').value=store.sens||100;$('vol').value=store.vol==null?60:store.vol;
// ---- 소리 ----
let AC=null,MG=null,last={};function unlock(){if(!AC)try{AC=new(window.AudioContext||webkitAudioContext)();MG=AC.createGain();MG.connect(AC.destination);setVol();}catch(_){}AC&&AC.state==='suspended'&&AC.resume().catch(()=>{});}
function setVol(){if(MG)MG.gain.value=$('vol').value/100*.5;}
function tone(f,f2,d,ty,g,de=0){const o=AC.createOscillator(),a=AC.createGain(),t=AC.currentTime+de;o.type=ty;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(Math.max(20,f2),t+d);a.gain.setValueAtTime(g,t);a.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(a).connect(MG);o.start(t);o.stop(t+d);}
let NB=null;function noise(d,f,g){if(!NB){NB=AC.createBuffer(1,AC.sampleRate,AC.sampleRate);const x=NB.getChannelData(0);for(let i=0;i<x.length;i++)x[i]=Math.random()*2-1;}const s=AC.createBufferSource(),q=AC.createBiquadFilter(),a=AC.createGain(),t=AC.currentTime;s.buffer=NB;q.type='lowpass';q.frequency.value=f;a.gain.setValueAtTime(g,t);a.gain.exponentialRampToValueAtTime(.001,t+d);s.connect(q).connect(a).connect(MG);s.start(t);s.stop(t+d);}
function snd(k){if(!AC||!MG||state!=='play')return;const n=performance.now();if(n-(last[k]||0)<60)return;last[k]=n;
  if(k==='hit'){noise(.09,1800,.5);tone(190,70,.1,'square',.18);}else if(k==='boom'){noise(.4,500,.9);tone(110,30,.35,'sine',.6);}else if(k==='jump')tone(260,520,.12,'square',.1);else if(k==='dash')noise(.16,2600,.25);else if(k==='swing')noise(.08,3500,.14);else if(k==='beam')tone(900,240,.4,'sawtooth',.12);else if(k==='hum')tone(70,160,.8,'sawtooth',.2);else if(k==='heal'){tone(520,780,.12,'sine',.2);tone(780,1040,.14,'sine',.2,.1);}else if(k==='die'){tone(420,90,.3,'square',.25);}else if(k==='ko'){tone(520,520,.08,'square',.2);tone(780,780,.16,'square',.2,.09);}else if(k==='pad')tone(180,900,.3,'sine',.4);else if(k==='ult'){tone(200,900,.35,'sawtooth',.2);noise(.3,1200,.3);}else if(k==='cloak')noise(.2,1500,.25);}
// ---- 캐릭터 개체 ----
const SP=[[-20,30],[24,24],[-30,-44],[30,-34],[60,8],[-60,4],[0,48],[10,-60],[-12,-30],[40,28]];
function label(e){const c=document.createElement('canvas');c.width=256;c.height=72;const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;const s=new T.Sprite(new T.SpriteMaterial({map:t,depthTest:true,transparent:true}));s.scale.set(5.4,1.52,1);s.position.y=7.6;e.m.add(s);e.lab={c,t,s,h:-1};}
function drawLab(e){const h=Math.ceil(e.hp);if(e.lab.h===h)return;e.lab.h=h;const x=e.lab.c.getContext('2d');x.clearRect(0,0,256,72);x.font='900 26px "Gothic A1",sans-serif';x.textAlign='center';x.lineWidth=6;x.strokeStyle='#15181d';x.fillStyle='#fff';let n=e.c.name;while(x.measureText(n).width>240)n=n.slice(0,-2)+'…';x.strokeText(n,128,30);x.fillText(n,128,30);x.fillStyle='#15181d';x.fillRect(38,44,180,18);x.fillStyle=h>50?'#25c05a':h>25?'#ffb02e':'#e8322c';x.fillRect(41,47,174*Math.max(0,h)/100,12);e.lab.t.needsUpdate=true;}
function make(cid,bot){const e={cid,c:BY[cid],kit:KIT[BY[cid].skill],bot,p:V(0,3,0),v:V(0,0,0),push:V(0,0,0),yaw:0,hp:100,lives:0,alive:false,ko:0,die:0,uses:0,mv:{x:0,z:0},ai:{t:0,wp:null}};e.m=avatar(cid);scene.add(e.m);if(bot)label(e);ents.push(e);spawn(e);return e;}
function spawn(e){let b=null,bd=-1;for(const s of SP){let d=99;for(const o of ents)if(o!==e&&o.alive)d=Math.min(d,Math.hypot(o.p.x-s[0],o.p.z-s[1]));d+=rnd(0,25);if(d>bd){bd=d;b=s;}}
  e.p.set(b[0],Math.max(floorAt(b[0],50,b[1]),0)+.1,b[1]);if(hitSolid(e.p.x,e.p.y+.05,e.p.z,R0,H0))e.p.y+=14;e.v.set(0,0,0);e.push.set(0,0,0);Object.assign(e,{hp:100,alive:true,inv:2,stun:0,slowT:0,slow:0,frz:0,dot:0,dotT:0,slip:0,launch:0,cloak:0,guard:0,counter:0,crown:0,cdE:0,cdR:0,cdQ:0,cdA:0,combo:0,comboT:0,cdV:0,cdF:0,block:false,blk:0,jumps:0,dash:null,an:null,nails:0,slamming:null,down:0,lastBy:null,lastT:0,coy:0,regen:0,dance:0,flash:0});e.lives++;e.m.visible=true;e.yaw=Math.atan2(-e.p.x,-e.p.z);if(e===me){camYaw=e.yaw;camPit=.22;}}
// 조준: 내 캐릭터는 화면 가운데, 가까이 겹친 상대에게 살짝 붙음
function camDir(){return V(Math.sin(camYaw)*Math.cos(camPit),-Math.sin(camPit),Math.cos(camYaw)*Math.cos(camPit));}
function findLock(e){if(e!==me)return near(e,60);const d=camDir(),o=cam.position;let b=null,bs=TOUCH?.42:.2;for(const f of foes(e)){if(f.cloak>0)continue;const q=mid(f).sub(o),L=q.length();if(D(e,f)>62)continue;const an=q.normalize().angleTo(d)+(D(e,f)<9?-.25:0)+L*.001;if(an<bs&&q.dot(d)>0){bs=an;b=f;}}return b;}
function aim(e){if(e.lock&&e.lock.alive){const t=mid(e.lock).addScaledVector(e.lock.v,e.bot?.04:.1);return t.sub(mid(e)).normalize();}
  if(e===me){const d=camDir(),o=cam.position.clone(),L=rayDist(o.clone().addScaledVector(d,camR),d,70)+camR;return o.addScaledVector(d,L).sub(mid(e)).normalize();}return V(Math.sin(e.yaw),0,Math.cos(e.yaw));}
// ---- 피해 ----
function hurt(o,d,u,x={}){if(!o.alive||o.inv>0||state!=='play')return;if(o.counter>0&&u!==o){o.stored=(o.stored||0)+d;d*=.15;bits(mid(o),'#e01a3a',4,8);}
  if(o.block&&u&&u!==o&&!x.brk){const s=x.from||u.p,w=V(s.x-o.p.x,0,s.z-o.p.z).normalize();if(w.dot(V(Math.sin(o.yaw),0,Math.cos(o.yaw)))>.1){o.blk+=d;arcFx(o,'#7fc4ff',3.2,1.57,.16);snd('swing');if(o.blk<35){if(x.k)o.push.addScaledVector(w,-Math.min(14,x.k*.4));return;}o.block=false;o.cdF=3;o.blk=0;x={...x,st:1.2};bits(mid(o),'#7fc4ff',14,16);snd('boom');}}
  if(u&&u!==o){if(u.crown>0)d*=1.5;if(u.bot)d*=o.bot?.6:.55;}if(o.guard>0)d*=.35;o.hp-=d;o.flash=.12;o.regen=0;if(u&&u!==o){o.lastBy=u;o.lastT=6;}
  if(x.nail)o.nails=(o.nails||0)+1;
  if(x.k&&!(o.guard>0)){const s=x.from||u.p;const a=V(o.p.x-s.x,0,o.p.z-s.z);if(a.lengthSq()<.01)a.set(Math.sin(u.yaw),0,Math.cos(u.yaw));a.normalize().multiplyScalar(x.k*1.15);if(x.quiet)o.push.addScaledVector(a,.3);else o.push.copy(a);if(x.k>30)o.launch=.6;}
  if(x.up&&!(o.guard>0))o.v.y=Math.max(o.v.y,x.up);if(x.st&&!(o.guard>0))o.stun=Math.max(o.stun,x.st*(o.bot?1:.6));if(x.freeze){o.frz=Math.max(o.frz,x.freeze*(o.bot?1:.6));o.stun=Math.max(o.stun,o.frz);}if(x.slow)o.slow=Math.max(o.slow,x.slow);if(x.dot){o.dot=x.dot;o.dotT=3;o.dotBy=u;}
  if(u===me||o===me)num(mid(o),Math.max(1,Math.round(d)),o===me?'#ff6a5a':'#fff');if(o===me){hurtA=Math.min(1,hurtA+d/30);shk=Math.max(shk,Math.min(.6,d/40));}
  if(!x.quiet)bits(mid(o),'#fff',4,10,.35);if(u===me||o===me||Math.random()<.3)snd('hit');if(o.hp<=0)die(o);}
function heal(e,n){if(!e.alive)return;const a=Math.min(100-e.hp,n);if(a<=0)return;e.hp+=a;if(e===me)num(mid(e),'+'+Math.round(a),'#5cf08a');}
function die(e){if(!e.alive)return;e.alive=false;e.hp=0;e.die++;e.resp=3;const by=e.lastT>0?e.lastBy:null;if(by){by.ko++;if(by===me)snd('ko');}feed(by,e);if(e===me)snd('die');
  // 팔다리가 흩어짐
  const a=e.m.userData;for(const q of[a.head,a.tor,a.aR,a.aL,a.lR,a.lL]){const w=V(),r=new T.Quaternion();q.getWorldPosition(w);q.getWorldQuaternion(r);const m=q.clone();m.position.copy(w);m.quaternion.copy(r);const v=e.push.clone().multiplyScalar(.4).add(V(rnd(-9,9),rnd(12,24),rnd(-9,9))),s=V(rnd(-8,8),rnd(-8,8),rnd(-8,8));fx(m,2.6,(o,k,dt)=>{v.y-=60*dt;o.position.addScaledVector(v,dt);const f=floorAt(o.position.x,o.position.y,o.position.z);if(o.position.y<f+.6&&f>-50){o.position.y=f+.6;v.y*=-.35;v.x*=.7;v.z*=.7;s.multiplyScalar(.6);}o.rotation.x+=s.x*dt;o.rotation.y+=s.y*dt;o.rotation.z+=s.z*dt;if(k>.85)o.scale.setScalar((1-k)/.15+.001);});FX[FX.length-1].keep=1;}
  bits(mid(e),e.c.color,14,18);e.m.visible=false;if(mode==='brawl'&&by&&by.ko>=WIN)finish();}
function shake(p,s){if(me)shk=Math.max(shk,s*clamp(1-p.distanceTo(me.p)/45,0,1));}
// ---- 행동 ----
const can=e=>e.alive&&e.stun<=0&&e.slip<=0&&!e.block&&state==='play';
function doJump(e){if(!can(e))return;if(e.coy>0||e.jumps<2){const f=e.coy>0;e.jumps=f?1:2;e.coy=0;e.v.y=f?37:34;e.ground=false;e.on=null;if(!f){an(e,'roll',.45);ringFx(e.p,'#fff',2.4,.3);}if(e===me)snd('jump');}}
// 평타 4연타: 4타 밀쳐내기 / 3타 뒤 점프 공격 = 어퍼컷 / 그냥 점프 공격 = 내려찍기
function doAtk(e){if(!can(e)||e.cdA>0||e.dash||e.slamming)return;e.lock=findLock(e);e.dance=0;e.cloak=0;const nx=e.comboT>0?e.combo+1:1,air=!e.ground&&e.coy<=.05,upper=nx===4&&((air&&e.v.y>0)||(!air&&e===me&&K.has('Space'))),a=face(e),t=e.lock&&D(e,e.lock)<15?e.lock:null;if(e===me)snd('swing');
  const go=(p)=>e.push.addScaledVector(V(a.x,0,a.z),p);
  if(upper){e.combo=0;e.comboT=0;e.cdA=.65;an(e,'upper',.45);if(!t||D(e,t)>4)go(t?18:8);e.v.y=Math.max(e.v.y,20);after(.08,e,()=>{arcFx(e,'#ffd21f',5,1.3,.28);strike(e,7,.2,o=>{hurt(o,11,e,{k:5,up:46,st:1.1});o.push.multiplyScalar(.4);ringFx(o.p,'#ffd21f',5,.35);});});return;}
  if(air){e.combo=0;e.comboT=0;e.cdA=.8;an(e,'down',.5);if(t&&D(e,t)>3.5)go(16);let got=false;after(.1,e,()=>{arcFx(e,'#ff5a3c',5,-1.3,.28);strike(e,7,-.2,o=>{got=true;downSlam(o,e,13);});if(!got){e.v.y=-70;e.slamming=()=>{ringFx(e.p,'#ff5a3c',6,.35);snd('boom');shake(e.p,.35);for(const o of foes(e))if(D(e,o)<6.5)downSlam(o,e,9);};}else e.v.y=10;});return;}
  const c=e.combo=nx>4?1:nx;e.comboT=c===4?0:1;e.cdA=c===4?.75:.3;an(e,['','hitR','hitL','hitR','kick'][c],c===4?.4:.26);if(!t||D(e,t)>4)go(t?20:9);
  after(.09,e,()=>{arcFx(e,c===4?'#ffd21f':'#fff',c===4?5.4:4,c===2?.3:-.2);strike(e,c===4?6.8:6,.3,o=>c===4?hurt(o,10,e,{k:58,up:20,st:.7}):hurt(o,5,e,{k:4,st:.6}));});if(c===4)e.combo=0;}
function strike(e,r,cone,f){const w=V(Math.sin(e.yaw),0,Math.cos(e.yaw));for(const o of foes(e)){const q=V(o.p.x-e.p.x,0,o.p.z-e.p.z),L=q.length();if(L<r&&Math.abs(o.p.y-e.p.y)<6.5&&(L<2.4||q.normalize().dot(w)>cone))f(o);}}
function downSlam(o,e,d){if(o.inv>0)return;hurt(o,d,e,{brk:1});o.block=false;if(!o.alive)return;const land=()=>{o.slip=Math.max(o.slip,1.1);o.down=1;ringFx(o.p,'#ff5a3c',7,.4);bits(o.p,['#8d6239','#c9ced6'],12,16,.6);shake(o.p,.5);snd('boom');};if(o.guard>0)return;if(o.ground)land();else{o.stun=Math.max(o.stun,.8);o.v.y=-75;o.push.multiplyScalar(.2);o.slamming=land;}}
function doE(e){if(!can(e)||e.cdE>0)return;e.lock=findLock(e);e.cdE=5;e.uses=Math.min(3,e.uses+1);e.dance=0;face(e);e.kit.e(e);if(e===me)snd('swing');}
function doR(e){if(!can(e)||e.uses<3)return;e.lock=findLock(e);e.uses=0;e.dance=0;e.cdE=Math.max(e.cdE,1.5);face(e);ringFx(e.p,e.c.color,7,.5,1);ringFx(e.p,'#fff',5,.4,3);if(e===me)snd('ult');e.kit.r(e);}
function doQ(e){if(!e.alive||state!=='play')return;const esc=(e.slip>0||e.stun>0)&&e.frz<=0;if(esc){if(e.cdV>0)return;e.cdV=14;e.slip=e.stun=e.down=0;e.slamming=null;e.push.set(0,0,0);e.cdQ=0;ringFx(e.p,'#fff',4,.3,2);}e.block=false;if(!can(e)||e.cdQ>0)return;e.cdQ=1.6;let x=e.mv.x,z=e.mv.z;const L=Math.hypot(x,z);if(L<.1){x=Math.sin(e.yaw);z=Math.cos(e.yaw);}else{x/=L;z/=L;}e.yaw=Math.atan2(x,z);e.dash={t:.28,x:x*46,z:z*46};e.inv=Math.max(e.inv,.3);an(e,'roll',.34);if(e===me)snd('dash');}
// ---- 매 프레임 ----
function stepEnt(e,dt){if(!e.alive){e.resp-=dt;if(e.resp<=0&&state==='play')spawn(e);return;}
  for(const k of['inv','stun','slowT','slow','frz','slip','launch','cloak','guard','counter','crown','cdE','cdQ','cdV','cdF','cdA','comboT','lastT','flash','coy'])e[k]=Math.max(0,e[k]-dt);
  if(e.dotT>0){const b=Math.floor(e.dotT/.5);e.dotT-=dt;if(Math.floor(e.dotT/.5)!==b)hurt(e,e.dot,e.dotBy,{quiet:1});if(!e.alive)return;}
  e.regen+=dt;if(e.regen>6)e.hp=Math.min(100,e.hp+5*dt);
  if(e.bot==='ai')think(e,dt);else if(e.bot)e.mv.x=e.mv.z=0;
  if(e===me){const w=(K.has('KeyF')||gHeld)&&e.stun<=0&&e.slip<=0&&!e.dash&&e.cdA<=0&&e.cdF<=0;if(w)e.yaw=camYaw;e.block=w;}else if(e.bot==='ai'){const A=e.ai;A.bk=Math.max(0,(A.bk||0)-dt);e.block=A.bk>0&&e.stun<=0&&e.slip<=0&&e.cdF<=0;}if(!e.block)e.blk=Math.max(0,e.blk-dt*8);
  const ok=e.block||can(e),sp=(e.run?25:16)*(e.crown>0?1.2:1)*(e.slow>0?.5:1)*(e.slowT>0?.35:1)*(e.block?.4:1);let tx=ok?e.mv.x*sp:0,tz=ok?e.mv.z*sp:0;
  if(e.dash){e.dash.t-=dt;e.v.x=e.dash.x;e.v.z=e.dash.z;e.v.y=e.dash.y!=null?e.dash.y:Math.max(e.v.y,-2);if(e.dash.t<=0){e.dash=null;e.v.x*=.3;e.v.z*=.3;}}
  else{const k=1-Math.exp(-dt*(e.ground?14:5));e.base=e.base||V();e.base.x+=(tx-e.base.x)*k;e.base.z+=(tz-e.base.z)*k;const f=Math.exp(-dt*(e.slip>0&&!e.down?.3:e.ground?5.5:1.8));e.push.x*=f;e.push.z*=f;e.push.y=0;e.v.x=e.base.x+e.push.x;e.v.z=e.base.z+e.push.z;if(!e.block&&Math.hypot(tx,tz)>.5&&(!e.an||e.an.n==='roll')){const y=Math.atan2(tx,tz);let d=y-e.yaw;d=Math.atan2(Math.sin(d),Math.cos(d));e.yaw+=d*(1-Math.exp(-dt*14));e.dance=0;}}
  if(!e.dash||e.dash.y==null)e.v.y=Math.max(-75,e.v.y-92*dt);
  moveBody(e,dt);if(e.wall&&e.launch>0&&e.push.length()>22){e.push.multiplyScalar(-.5);if(e.lastBy)hurt(e,6,e.lastBy,{st:.3});bits(mid(e),'#fff',8,12);}
  if(e.ground){e.coy=.12;e.jumps=0;if(e.slamming){const f=e.slamming;e.slamming=null;f();}}else if(e.coy<=0&&e.jumps===0)e.jumps=1;
  if(e.slip<=0)e.down=0;for(const p of pads)if(Math.hypot(e.p.x-p.x,e.p.z-p.z)<2.8&&Math.abs(e.p.y-p.y)<1.2&&e.v.y<5){e.v.y=p.pow;e.ground=false;e.jumps=1;e.coy=0;ringFx(e.p,'#2ee6ff',5);if(e===me)snd('pad');}
  for(const l of lava)if(e.p.y<.6&&e.p.x>l.x0&&e.p.x<l.x1&&e.p.z>l.z0&&e.p.z<l.z1){hurt(e,12,e.lastT>0?e.lastBy:e,{});e.v.y=30;e.jumps=1;bits(e.p,'#ff7a1f',10,14);if(!e.alive)return;}
  for(const p of packs)if(p.cd<=0&&Math.hypot(e.p.x-p.x,e.p.z-p.z)<2.8&&Math.abs(e.p.y-p.y)<4&&!(p.k==='hp'&&e.hp>=100)){if(p.k==='hp'){heal(e,50);p.cd=14;}else{e.crown=20;heal(e,100);e.uses=3;p.cd=50;ringFx(e.p,'#ffd21f',10,.7);}if(e===me)snd('heal');}
  if(e.p.y<-44){if(e.lastT<=0)e.lastBy=null;bits(e.p,'#fff',20,24,.9);die(e);return;}
  const s=e.crown>0?1.25:1;e.m.scale.setScalar(e.m.scale.x+(s-e.m.scale.x)*Math.min(1,dt*6));e.m.position.copy(e.p);e.m.rotation.y=e.yaw;pose(e,dt);
  const a=e.m.userData,c=e.flash>0?'#ff3020':e.frz>0?'#2f7fb0':e.inv>0?'#555f70':e.crown>0?'#6a5000':e.guard>0?'#304a70':'#000';for(const m of a.mats)m.emissive.set(c);const op=e.cloak>0?(e===me?.35:.06):1;if(a.op!==op){a.op=op;for(const m of[...a.mats,a.mF]){m.transparent=op<1;m.opacity=op;m.needsUpdate=true;}if(e.lab)e.lab.s.visible=op===1;}if(e.lab)drawLab(e);}
function think(e,dt){const A=e.ai;A.t-=dt;if(A.t<=0||!A.o||!A.o.alive){A.t=rnd(1.2,2.8);let b=null,bs=1e9;for(const o of foes(e)){if(o.cloak>0||o.inv>1)continue;const s=D(e,o)*rnd(.7,1.4)+(o===me?6:0);if(s<bs){bs=s;b=o;}}A.o=b;A.side=rnd(-1,1);A.nerve=rnd(0,1);if(e.hp<35){const h=packs.filter(p=>p.k==='hp'&&p.cd<=0&&p.y<2).sort((a,b)=>a.g.position.distanceTo(e.p)-b.g.position.distanceTo(e.p))[0];A.go=h&&Math.random()<.7?h:null;}else A.go=null;}
  if((e.slip>0||e.stun>.4)&&e.cdV<=0&&Math.random()<dt*.6)doQ(e);const o=A.o;let gx=0,gz=0,d=99;if(A.go&&A.go.cd<=0){gx=A.go.x-e.p.x;gz=A.go.z-e.p.z;}else if(o){gx=o.p.x-e.p.x;gz=o.p.z-e.p.z;d=D(e,o);}else{gx=-e.p.x;gz=-e.p.z;}
  const L=Math.hypot(gx,gz)||1;let x=gx/L,z=gz/L;if(o&&!A.go){const want=e.cdE>2&&A.nerve<.4?14:3.4;if(d<want){x=-x*.5-z*A.side;z=-z*.5+gx/L*A.side;}else{x+=-gz/L*A.side*.35;z+=gx/L*A.side*.35;}}
  if(A.un>0){A.un-=dt;const q=x;x=-z*A.us;z=q*A.us;}
  // 낭떠러지·용암 피하기
  const fx1=e.p.x+x*5,fz1=e.p.z+z*5;if(e.ground&&(Math.abs(fx1)>73||Math.abs(fz1)>73)&&floorAt(fx1,e.p.y,fz1)<-50){x=-e.p.x/80;z=-e.p.z/80;}for(const l of lava)if(e.p.y<4&&fx1>l.x0-1&&fx1<l.x1+1&&fz1>l.z0-1&&fz1<l.z1+1){z=1;x*=.5;}
  const n=Math.hypot(x,z)||1;e.mv.x=x/n;e.mv.z=z/n;e.run=d>18||!!A.go;
  if(e.wall&&e.ground&&Math.random()<dt*9)doJump(e);if(e.wall&&!e.ground&&e.v.y<4&&e.jumps<2)doJump(e);if(e.wall){A.st=(A.st||0)+dt;if(A.st>1){A.st=0;A.un=1.1;A.us=Math.random()<.5?-1:1;}}else A.st=Math.max(0,(A.st||0)-dt*.5);
  if(o&&e.ground&&o.p.y>e.p.y+3&&d<14&&Math.random()<dt*2)doJump(e);if(Math.random()<dt*.25)doJump(e);
  A.act=(A.act||0)-dt;if(o&&A.act<=0&&can(e)){A.act=rnd(.22,.55);if(e.block)return;if(d<9&&o.cdA>0&&Math.random()<.16){A.bk=rnd(.5,1);e.yaw=Math.atan2(gx,gz);return;}const see=()=>{const s=mid(e),q=mid(o).sub(s),l=q.length();return rayDist(s,q.normalize(),l)>=l-2;};if(e.uses>=3&&d<Math.min(30,e.kit.rg+4)&&Math.random()<.4&&see()){e.lock=o;doR(e);}else if(e.cdE<=0&&d<e.kit.rg&&Math.random()<.5&&see())doE(e);else if(d<6.5){if(e.comboT>0&&e.combo===3&&e.ground&&Math.random()<.35)doJump(e);doAtk(e);}else if(d<12&&Math.random()<.12)doQ(e);}}
function stepFx(dt){
  for(let i=TM.length-1;i>=0;i--){const t=TM[i];t.t-=dt;if(t.t<=0){TM.splice(i,1);if(!t.u||(t.u.alive&&t.u.lives===t.life))t.f();}}
  for(let i=FX.length-1;i>=0;i--){const f=FX[i];f.t+=dt;const k=Math.min(1,f.t/f.life);f.up(f.m,k,dt);if(k>=1){kill3(f.m,f.keep);FX.splice(i,1);}}
  for(let i=PR.length-1;i>=0;i--){const q=PR[i];q.t+=dt;let end=q.t>q.life;
    if(q.hom){const t=q.u.lock&&q.u.lock.alive?q.u.lock:near(q.u,50);if(t){const s=q.v.length(),w=mid(t).sub(q.p).normalize().multiplyScalar(s);q.v.lerp(w,1-Math.exp(-q.hom*dt)).setLength(s);}}
    if(q.back&&q.t>.55){const w=mid(q.u).sub(q.p);if(w.length()<2.5&&q.t>.8)end=true;if(!q.ret){q.ret=1;q.hit.clear();}q.v.lerp(w.normalize().multiplyScalar(q.v0||60),1-Math.exp(-7*dt));}
    if(q.g)q.v.y-=q.g*dt;const n=Math.max(1,Math.ceil(q.v.length()*dt/1.2));let wall=false;for(let j=0;j<n&&!end;j++){q.p.addScaledVector(q.v,dt/n);if(!q.wq&&!q.back&&hitSolid(q.p.x,q.p.y-.2,q.p.z,.2,.4)){wall=end=true;}
      for(const o of foes(q.u)){if(q.hit.has(o))continue;const dx=o.p.x-q.p.x,dz=o.p.z-q.p.z,dy=clamp(q.p.y,o.p.y,o.p.y+5.6)-q.p.y;if(dx*dx+dz*dz+dy*dy<(q.r+1.2)**2){q.hit.add(o);if(!q.boom)hurt(o,q.d,q.u,{from:q.p.clone().addScaledVector(q.v,-.1),k:q.k2||9,dot:q.dot,slow:q.slow,freeze:q.freeze,nail:q.nail,quiet:q.pierce});if(!q.pierce)end=true;if(end)break;}}}
    q.m.position.copy(q.p);if(q.k&&!q.tum&&['nail','knife','ice','shell','wave','pet','petal'].includes(q.k))q.m.lookAt(q.p.clone().add(q.v));else{q.m.rotation.y+=dt*11;if(q.tum||q.lob)q.m.rotation.x+=dt*8;}
    if(end){if(q.boom)boom(q.u,q.p.clone().setY(q.p.y-1),q.boom,q.d,q.c||'#ffb02e',{k:q.k2||18,freeze:q.freeze});else bits(q.p,q.c||'#ddd',3,8,.3);if(q.pool)zone(q.u,q.p,{c:q.pool,r:7,life:4,d:3,slow:1,o:.8});if(q.peel)peel(q.u,q.p);kill3(q.m);PR.splice(i,1);}}
  for(let i=ZN.length-1;i>=0;i--){const z=ZN[i];z.t+=dt;z.tk-=dt;let end=z.t>z.life;const tick=z.tk<=0;if(tick)z.tk=.5;if(!z.slip){z.m.material.opacity=(z.o||.35)*Math.min(1,(z.life-z.t)*2);}
    if(tick||z.slip)for(const o of foes(z.u))if(Math.hypot(o.p.x-z.p.x,o.p.z-z.p.z)<z.r+.6&&o.p.y-z.p.y<(z.ball?5:1.5)&&o.p.y-z.p.y>-3){if(z.slip){if(o.inv>0||z.t<.3)continue;o.slip=1;const s=Math.hypot(o.v.x,o.v.z)||1;o.push.set(o.v.x/s*40,0,o.v.z/s*40);o.launch=1;hurt(o,8,z.u,{});end=true;break;}hurt(o,z.d,z.u,{quiet:1,slow:z.slow});}
    if(end){kill3(z.m);ZN.splice(i,1);}}}
const shared=new Set([gS,gB,gR,gC,gArc,gK]);function kill3(m,keep){scene.remove(m);if(!keep)m.traverse(o=>{if(o.isMesh){if(!shared.has(o.geometry))o.geometry.dispose();o.material.dispose();}});}
// ---- 숫자·기록 ----
const NM=[];function num(p,t,c){if(NM.length>28)NM.shift().d.remove();const d=document.createElement('b');d.textContent=t;d.style.color=c;$('nums').append(d);NM.push({d,p:p.clone().add(V(rnd(-1,1),2.4,rnd(-1,1))),t:0});}
function stepNums(dt){for(let i=NM.length-1;i>=0;i--){const n=NM[i];n.t+=dt;n.p.y+=dt*4;const q=n.p.clone().project(cam);n.d.style.transform=`translate(${(q.x+1)/2*innerWidth}px,${(1-q.y)/2*innerHeight}px) translate(-50%,-50%) scale(${1+Math.max(0,.15-n.t)*5})`;n.d.style.opacity=q.z>1?0:n.t>.5?(0.8-n.t)/.3:1;if(n.t>.8){n.d.remove();NM.splice(i,1);}}}
const im=e=>{const i=new Image();i.src=e.c.img;i.alt='';return i;},sp=t=>{const s=document.createElement('span');s.textContent=t;return s;};
function feed(a,b){const d=document.createElement('div');if(a&&a!==b){d.append(im(a),sp(a.c.name));const x=document.createElement('span');x.textContent='›';d.append(x);}d.append(im(b),sp(b.c.name));if(!a){d.style.opacity=.75;d.append(sp('추락'));}$('feed').append(d);while($('feed').children.length>4)$('feed').firstChild.remove();setTimeout(()=>d.remove(),4500);}
const order=()=>[...ents].sort((a,b)=>b.ko-a.ko||a.die-b.die);
let hudT=0,sig='';function hud(dt){const cool=(id,v,m,r)=>{const b=$(id);b.classList.toggle('rdy',r);const u=b.querySelector('u');u.style.height=clamp(v/m,0,1)*100+'%';};
  for(const[a,b,c]of[['sQ','sE','sR'],['tQ','tE','tR']]){cool(a,me.cdQ,1.6,me.cdQ<=0);cool(b,me.cdE,5,me.cdE<=0);cool(c,3-me.uses,3,me.uses>=3);}for(const i of['sF','tF'])cool(i,me.cdF>0?35:me.blk,35,me.cdF<=0);$('sV').classList.toggle('on',me.cdV<=0);[...$('pips').children].forEach((p,i)=>p.classList.toggle('on',i<me.uses));
  $('hp').firstChild.style.width=me.hp+'%';$('hp').firstChild.style.background=me.hp>50?'#25c05a':me.hp>25?'#ff9d1f':'#e8322c';$('hp').lastChild.textContent=Math.ceil(me.hp);hurtA=Math.max(0,hurtA-dt*1.8);$('hurt').style.opacity=hurtA*.8;
  $('dead').hidden=me.alive;if(!me.alive)$('dead').textContent=Math.max(1,Math.ceil(me.resp));
  hudT-=dt;if(hudT<=0){hudT=.25;$('board').hidden=mode!=='brawl';$('clock').textContent=(Math.max(0,clock)/60|0)+':'+String(Math.ceil(Math.max(0,clock))%60).padStart(2,'0');const o=order(),s=o.map(e=>e.cid+':'+e.ko).join();if(s!==sig){sig=s;$('rows').replaceChildren(...(TOUCH?o.filter((e,i)=>i<3||e===me):o).map(e=>{const r=document.createElement('div');r.className='r'+(e===me?' mine':'');const b=document.createElement('b');b.textContent=e.ko;r.append(im(e),sp(e.c.name),b);return r;}));}}}
// ---- 입력 ----
const K=new Set(),joy={x:0,z:0};let locked=false,held=false,gHeld=false,tapW=0,spr=false;
const lock=()=>{if(TOUCH)return;try{const p=ren.domElement.requestPointerLock();p&&p.catch&&p.catch(()=>{});}catch(_){}};
document.addEventListener('pointerlockchange',()=>{const was=locked;locked=document.pointerLockElement===ren.domElement;if(was&&!locked&&state==='play')openMenu(true);});
addEventListener('keydown',e=>{if(state!=='play')return;if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Tab'].includes(e.code))e.preventDefault();if(e.repeat)return;if(e.code==='Escape'||e.code==='KeyP')return openMenu(!paused);if(paused)return;K.add(e.code);
  if(e.code==='Space')doJump(me);if(e.code==='Digit1'||e.code==='KeyE'||e.code==='KeyK')doE(me);if(e.code==='KeyG'||e.code==='KeyR'||e.code==='KeyL')doR(me);if(e.code==='KeyW'){const n=performance.now();if(n-tapW<280)spr=true;tapW=n;}if(e.code==='KeyQ')doQ(me);if(e.code==='KeyJ')held=true;if(e.code==='KeyT')me.dance=!me.dance;});
addEventListener('keyup',e=>{K.delete(e.code);if(e.code==='KeyW')spr=false;if(e.code==='KeyJ')held=false;});addEventListener('blur',()=>{K.clear();held=false;});
const turn=(dx,dy,s=.0024)=>{const k=s*$('sens').value/100;camYaw-=dx*k;camPit=clamp(camPit+dy*k,-.9,1.25);};
let drag=null;view.addEventListener('pointerdown',e=>{if(state!=='play'||paused)return;if(e.pointerType==='touch')return tDown(e);if(!locked){lock();drag=e.pointerId;}if(e.button===0)held=true;});
addEventListener('pointerup',e=>{if(e.pointerType==='touch')return tUp(e);held=false;drag=null;});addEventListener('pointercancel',e=>tUp(e));
addEventListener('pointermove',e=>{if(state!=='play'||paused)return;if(e.pointerType==='touch')return tMove(e);if(locked||drag!==null)turn(clamp(e.movementX,-200,200),clamp(e.movementY,-200,200));});
view.addEventListener('contextmenu',e=>e.preventDefault());addEventListener('wheel',e=>{if(state==='play')camD=clamp(camD+Math.sign(e.deltaY)*1.5,6,26);},{passive:true});
const tc={};function tDown(e){const L=e.clientX<innerWidth*.45&&e.clientY>innerHeight*.35;tc[e.pointerId]={j:L&&!Object.values(tc).some(t=>t.j),x:e.clientX,y:e.clientY,sx:e.clientX,sy:e.clientY};if(tc[e.pointerId].j){const s=$('stick').style;s.left=e.clientX+'px';s.bottom='auto';s.top=e.clientY+'px';s.margin='-62px';}}
function tMove(e){const t=tc[e.pointerId];if(!t)return;if(t.j){let x=e.clientX-t.sx,y=e.clientY-t.sy;const L=Math.hypot(x,y),m=Math.min(L,46);if(L){x=x/L*m;y=y/L*m;}joy.x=x/46;joy.z=-y/46;$('stick').firstChild.style.transform=`translate(${x}px,${y}px)`;}else{turn(e.clientX-t.x,e.clientY-t.y,.0062);t.x=e.clientX;t.y=e.clientY;}}
function tUp(e){const t=tc[e.pointerId];if(!t)return;delete tc[e.pointerId];if(t.j){joy.x=joy.z=0;$('stick').firstChild.style.transform='';$('stick').removeAttribute('style');}}
for(const[i,f]of[['tJ',doJump],['tE',doE],['tR',doR],['tQ',doQ]])$(i).addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();if(!paused)f(me);});
$('tA').addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();held=true;});for(const n of['pointerup','pointercancel','pointerleave'])$('tA').addEventListener(n,()=>held=false);
$('tF').addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();gHeld=true;});for(const n of['pointerup','pointercancel','pointerleave'])$('tF').addEventListener(n,()=>gHeld=false);
function input(dt){let x=(K.has('KeyD')?1:0)-(K.has('KeyA')?1:0),z=(K.has('KeyW')||K.has('ArrowUp')?1:0)-(K.has('KeyS')||K.has('ArrowDown')?1:0);if(joy.x||joy.z){x=joy.x;z=joy.z;}const r=(K.has('ArrowRight')?1:0)-(K.has('ArrowLeft')?1:0);if(r)camYaw-=r*dt*2.6;const L=Math.hypot(x,z);if(L>1){x/=L;z/=L;}
  const s=Math.sin(camYaw),c=Math.cos(camYaw);me.mv.x=s*z-c*x;me.mv.z=c*z+s*x;me.run=spr||K.has('ShiftLeft')||K.has('ShiftRight')||(TOUCH&&L>.92);if(held)doAtk(me);}
// ---- 카메라 ----
const focus=V();function camera(dt){if(state==='lobby'||!me){return;}const h=V(me.p.x,me.p.y+5,me.p.z);if(focus.distanceTo(h)>14)focus.copy(h);focus.lerp(h,1-Math.exp(-dt*22));const d=camDir(),side=V(-Math.cos(camYaw),0,Math.sin(camYaw)).multiplyScalar(cam.aspect<1?0:1.5),o=focus.clone().addScaledVector(side,rayDist(focus,side.clone().normalize(),2)>1.9?1:0),b=d.clone().negate(),want=Math.max(1.5,Math.min(camD,rayDist(o,b,camD+.6)-.6));camR=want<camR?want:camR+(want-camR)*(1-Math.exp(-dt*8));cam.position.copy(o).addScaledVector(b,camR);
  shk=Math.max(0,shk-dt*2.2);const q=shk*shk*1.6;cam.position.add(V(rnd(-q,q),rnd(-q,q),rnd(-q,q)));cam.lookAt(cam.position.clone().add(d));me.m.visible=me.alive&&camR>2.6;}
// ---- 로비 ----
let show=null;const POD=V(0,33.2,0);function lobby(){state='lobby';paused=false;clearAll();$('hud').hidden=true;$('end').hidden=true;$('menu').hidden=true;$('lobby').hidden=false;if(document.pointerLockElement)document.exitPointerLock();setShow();}
function clearAll(){for(const e of ents)kill3(e.m,1);ents=[];me=null;for(const l of[FX,PR,ZN])while(l.length)kill3(l.pop().m,1);TM.length=0;while(NM.length)NM.pop().d.remove();$('feed').replaceChildren();if(show){kill3(show.m,1);show=null;}}
function setShow(){if(show)kill3(show.m,1);show={m:avatar(myC),v:V(),ground:true,dance:1};show.m.position.copy(POD);show.m.scale.setScalar(1.15);scene.add(show.m);$('who').textContent=BY[myC].name;}
function lobbyCam(dt){const wide=innerWidth>760,a=Math.sin(worldT*.3)*.28,d=wide?17:19,dir=V(Math.sin(a),0,Math.cos(a));show.m.rotation.y=a;pose(show,dt);const r=V(Math.cos(a),0,-Math.sin(a));cam.position.copy(POD).addScaledVector(dir,d).add(V(0,5.5,0));const l=POD.clone().add(V(0,wide?3.4:-3.2,0)).addScaledVector(r,wide?clamp((cam.aspect-1)*4.5,0,4.6):0);cam.position.addScaledVector(r,wide?clamp((cam.aspect-1)*4.5,0,4.6):0);cam.lookAt(l);for(const p of packs)if(p.k==='crown')p.g.visible=false;}
$('grid').replaceChildren(...CHARS.filter(c=>KIT[c.skill]).map(c=>{const b=document.createElement('button');b.dataset.id=c.id;b.setAttribute('aria-label',c.name);const i=new Image();i.src=c.img;i.alt='';b.append(i,sp(c.name));if(c.id===myC)b.className='on';b.onclick=()=>{myC=store.c=c.id;save();for(const x of $('grid').children)x.classList.toggle('on',x===b);setShow();};return b;}));
function begin(m){unlock();clearAll();mode=m;clock=TIME;sig='';hudT=0;packs.forEach(p=>p.cd=0);state='play';paused=false;held=false;K.clear();me=make(myC,null);
  if(m==='brawl'){const pool=CHARS.filter(c=>c.id!==myC&&KIT[c.skill]).sort(()=>Math.random()-.5);for(let i=0;i<BOTS;i++)make(pool[i].id,'ai');}else for(let i=0;i<4;i++){const e=make(pick(CHARS).id,'dummy');e.p.set(-6+i*8,.2,38);e.home=1;}
  if(m==='free'){me.p.set(6,.2,26);me.yaw=camYaw=0;}focus.set(me.p.x,me.p.y+5,me.p.z);$('lobby').hidden=true;$('end').hidden=true;$('hud').hidden=false;lock();}
function finish(){if(state!=='play')return;state='end';held=false;const o=order(),w=o[0];$('endT').textContent=w===me?'1등!':w.c.name+' 승리';$('rank').replaceChildren(...o.map(e=>{const r=document.createElement('div');if(e===me)r.className='mine';const b=document.createElement('b');b.textContent=e.ko+'킬';r.append(im(e),sp(e.c.name),b);return r;}));for(const e of ents)e.dance=e===w;setTimeout(()=>{if(state==='end'){$('end').hidden=false;if(document.pointerLockElement)document.exitPointerLock();}},1400);}
function openMenu(v){paused=v;$('menu').hidden=!v;K.clear();held=false;if(v){if(document.pointerLockElement)document.exitPointerLock();}else lock();}
$('play').onclick=()=>begin('brawl');$('free').onclick=()=>begin('free');$('menuB').onclick=()=>openMenu(true);$('mGo').onclick=()=>openMenu(false);$('mHome').onclick=$('home').onclick=lobby;$('again').onclick=()=>begin(mode);
$('sens').oninput=()=>{store.sens=+$('sens').value;save();};$('vol').oninput=()=>{store.vol=+$('vol').value;setVol();save();};
// ---- 고리 ----
function tick(dt){if(state==='lobby'){stepWorld(dt);lobbyCam(dt);return;}if(paused)return;stepWorld(dt);if(state==='play'){input(dt);if(mode==='brawl'){clock-=dt;if(clock<=0)finish();}}else{for(const e of ents)e.mv.x=e.mv.z=0;}
  for(const e of ents)stepEnt(e,dt);stepFx(dt);camera(dt);stepNums(dt);hud(dt);}
let pt=performance.now();function loop(t){requestAnimationFrame(loop);const dt=Math.min(.05,(t-pt)/1000);pt=t;tick(dt);const f=state==='lobby'?POD:me.p;sun.position.set(f.x+42,f.y+85,f.z+30);sun.target.position.set(f.x,f.y,f.z);ren.render(scene,cam);}
lobby();requestAnimationFrame(loop);
