// ===== 볼파이트 3D: 캐릭터 기술 =====
// 오브젝트에는 공을 직접 넣지 않고 번호(si)로 저장 (온라인 전송 때문)

// ---- 공통 상태: 중독(헤이방껴), 출혈, 바나나 미끄러짐 ----
GSTEP.push(dt=>{for(const o of S.balls){if(!o.alive)continue;
  if(o.fpSt>0){o.fpTick=(o.fpTick||0)+dt;if(o.fpTick>=.6){o.fpTick-=.6;hurt(o,o.fpSt,ballById(o.fpSrc),{pierce:true,col:'#9bd24a'});}
    if(S.t-(o.fpLast||0)>2.5){o.fpSt=0;o.fpTick=0;}}
  if(o.bleedT>0){o.bleedT-=dt;o.bleedAcc=(o.bleedAcc||0)+dt;if(o.bleedAcc>=.5){o.bleedAcc-=.5;hurt(o,o.bleedD||2,ballById(o.bleedSrc),{col:'#c0334d'});}}
  if(o.bnSlipT>0){o.bnSlipT-=dt;const sp=Math.hypot(o.vx,o.vy)||1,tv=900+(o.bnSlipLv||0)*200;if(sp<tv*.9){o.vx=o.vx/sp*tv;o.vy=o.vy/sp*tv;}
    if(o.wb>o.bnWb){o.bnWb=o.wb;hurt(o,5+(o.bnSlipLv||0)*2,ballById(o.bnSrc));burst(o.x,o.y,'#ffe066',10,240);shake(.15);snd('hit');}
    if(o.bnSlipT<=0){o.vx*=.35;o.vy*=.35;o.bnSlipLv=0;}}}});

const MAGIC=new Set(['shiny','cam','bia','fire','flower','seth','naeng','evolto','wng','rango','omae','song']);
const FEMALE=new Set(['모잉','쿠쿠양','연민하','비앙카','네라뷸','이름을도무지뭔지모르겠는년','케이','스탠리','헤이방껴']);

// ===================== 모잉 =====================
CH.moing={speed:()=>285,gaugeT:()=>4.5,
  skill(b){b.cnt++;if(b.cnt%b.ult===0){mgBed(b);return;}const T=nearest(b);if(!T)return;
    const a=Math.atan2(T.y-b.y,T.x-b.x);b.vx=Math.cos(a)*950;b.vy=Math.sin(a)*950;b.mg={t:0,fly:0,hit:-1,tk:0};snd('dash');
    const A=mgTong(b);if(A)mgWhip(b,A);},
  step(b,dt){
    if(b.bed){const B=b.bed;B.t+=dt;b.vx=b.vy=0;b.lockMove=true;const A=mgTong(b);
      B.acc=(B.acc||0)+dt;if(B.acc>=.4){B.acc-=.4;if(A&&A.hp>1){A.hp=Math.max(0,A.hp-4);heal(b,2);b.mgBed=Math.min(30,(b.mgBed||0)+1);if(A.hp<=0)kill(A);}}
      if(B.t>=7){b.bed=null;b.lockMove=false;b.dmgTaken=1;b.vis.bed=0;}return;}
    const M=b.mg;if(!M)return;M.t+=dt;
    if(M.hit<0){M.fly+=Math.hypot(b.vx,b.vy)*dt;
      for(const o of S.balls){if(!o.alive||o.team===b.team||air(o))continue;if(dist(o,b)<o.r+b.r+14){M.hit=o.i;M.mul=1+Math.min(1.5,M.fly/450);M.ht=0;b.busy=true;snd('kiss');if(M.mul>1.4)burst(b.x,b.y,'#ff7aa8',14,260);break;}}
      if(M.t>.9){b.mg=null;}return;}
    const T=ballById(M.hit);M.ht+=dt;b.vx=b.vy=0;b.lockMove=true;
    if(T&&T.alive){const a=Math.atan2(b.y-T.y,b.x-T.x);b.x=T.x+Math.cos(a)*(T.r+b.r-4);b.y=T.y+Math.sin(a)*(T.r+b.r-4);T.vx*=.3;T.vy*=.3;
      while(M.tk<4&&M.ht>=(M.tk+1)*.25){M.tk++;const m=M.mul*(1+(b.mgBed||0)*.04),d=hurt(T,8*m,b);if(d>0)heal(b,d*.5);fx('heart',{x:T.x,y:T.y,life:.5});}}
    if(M.ht>=1.1||!T||!T.alive){b.mg=null;b.busy=false;b.lockMove=false;const a=rnd(0,6.28);b.vx=Math.cos(a)*300;b.vy=Math.sin(a)*300;}},
  vis(b){return {bed:b.bed?1:0};}};
function mgTong(b){const A=S.balls.find(o=>o.alive&&o.skill==='tong'&&o.own===b.i);return A||null;}
function mgBed(b){b.bed={t:0};b.mg=null;b.busy=false;b.dmgTaken=.5;b.mgBed=0;snd('ult');ring(b.x,b.y,'#ff9ad0',20,120,.6);
  let A=mgTong(b);if(!A){A=addBall({cid:4,skill:'tong',name:'통깡이',col:'#c9b8a6',x:clamp(b.x+(b.x<300?80:-80),40,560),y:b.y,vx:0,vy:0,r:30,hp:100,maxHp:100,team:b.team,p:0,
      g:0,cnt:0,ult:99,alive:true,stun:0,slow:0,inv:0,wa:0,wlen:0,wdmg:0,wspin:0,fac:0,vis:{face:'tong'},ctl:0,wb:0,shield:0,flash:0,ai:{t:0},ally:true,own:b.i,noGauge:true,th:1});}
  else{A.hp=Math.min(A.maxHp,A.hp+30);}}
function mgWhip(b,A){const ax=A.x,ay=A.y;obj('whip',{si:b.i,tx:ax,ty:ay,life:.5});
  setTimeout(()=>{if(!S||!b.alive||!A.alive)return;A.tgBuff=4;burst(A.x,A.y,'#ff4a6a',12,220);snd('whip');
    for(const o of enemies(b)){if(segDist(o.x,o.y,b.x,b.y,ax,ay)<o.r+14){hurt(o,7,b);knock(o,b,300);}}},150);}
OBJ.whip=(o,dt)=>o.t<o.life;
CH.tong={speed:()=>150,
  allyStep(b,dt){const T=nearest(b);if(b.tgBuff>0)b.tgBuff-=dt;
    if(T){const dx=T.x-b.x,dy=T.y-b.y,d=Math.hypot(dx,dy)||1;const want=d>200?1:d<120?-1:0;b.mvx=dx/d*want*.8;b.mvy=dy/d*want*.8;b.fac=Math.atan2(dy,dx);}
    b.th-=dt;if(b.th<=0&&T){b.th=b.tgBuff>0?.8:1.6;b.jet={t:0,dur:b.tgBuff>0?.8:.6,em:0};}
    if(b.jet&&T){const J=b.jet;J.t+=dt;J.em+=dt;const a=Math.atan2(T.y-b.y,T.x-b.x);
      while(J.em>.03){J.em-=.03;const aa=a+rnd(-.06,.06),sp=rnd(540,620);obj('drop',{x:b.x+Math.cos(a)*b.r,y:b.y+Math.sin(a)*b.r,vx:Math.cos(aa)*sp,vy:Math.sin(aa)*sp,team:b.team,si:b.i,dmg:b.tgBuff>0?2:1.2,life:rnd(.5,.7)});}
      if(J.t>=J.dur)b.jet=null;}},
  vis(b){return {face:'tong',buff:b.tgBuff>0?1:0};}};
OBJ.drop=(q,dt)=>{q.x+=q.vx*dt;q.y+=q.vy*dt;q.vx*=Math.pow(.35,dt);q.vy*=Math.pow(.35,dt);
  for(const o of S.balls){if(!o.alive||o.team===q.team||air(o))continue;if(Math.hypot(o.x-q.x,o.y-q.y)<o.r+4){hurt(o,q.dmg,ballById(q.si));o.slow=Math.max(o.slow,.4);q.land=1;break;}}
  if(q.t>=q.life||q.x<0||q.x>W||q.y<0||q.y>H)q.land=1;
  if(q.land){if(Math.random()<.45&&!S.objs.some(p=>p.k==='puddle'&&Math.hypot(p.x-q.x,p.y-q.y)<26))obj('puddle',{x:clamp(q.x,0,W),y:clamp(q.y,0,H),r:rnd(30,40),team:q.team,life:3.5});return false;}};
OBJ.puddle=(p,dt)=>{for(const o of S.balls){if(!o.alive||o.team===p.team||air(o))continue;if(Math.hypot(o.x-p.x,o.y-p.y)<p.r+o.r*.5)o.slow=Math.max(o.slow,.25);}return p.t<p.life;};

// ===================== 헤이방껴 =====================
CH.fart={speed:()=>265,
  init(b){b.fpPx=b.x;b.fpPy=b.y;b.fpD=0;},
  skill(b){b.cnt++;if(b.cnt%b.ult===0){b.quake={t:0,n:0,boom:false};snd('ult');shake(.4);return;}
    ring(b.x,b.y,'#9bd24a',20,110,.4);snd('boom');for(const o of enemies(b)){if(dist(o,b)<110+o.r){hurt(o,7,b,{pierce:true});knock(o,b,350);fpPoison(o,b,2);}}
    for(let i=0;i<3;i++){const a=i*2.09+rnd(0,1);fpGas(b,b.x+Math.cos(a)*60,b.y+Math.sin(a)*60,2,7);}},
  step(b,dt){b.fpD+=Math.min(60,Math.hypot(b.x-b.fpPx,b.y-b.fpPy));b.fpPx=b.x;b.fpPy=b.y;
    if(b.fpD>=55){b.fpD=0;fpGas(b,b.x-Math.cos(b.fac)*b.r,b.y-Math.sin(b.fac)*b.r,1,6);if(Math.random()<.3)snd('fart');}
    const Q=b.quake;if(Q){Q.t+=dt;while(Q.n<4&&Q.t>=Q.n*.5){Q.n++;shake(.3);ring(b.x,b.y,'#8fbf3a',30,260,.5);snd('boom');
        for(const o of enemies(b)){if(dist(o,b)<260){hurt(o,3,b,{pierce:true});fpGas(b,o.x+rnd(-40,40),o.y+rnd(-40,40),rnd(0,1)<.5?2:3,9);}}
        for(let i=0;i<5;i++)fpGas(b,rnd(40,560),rnd(40,560),2,9);}
      // 맵 70% 이상 덮이면 대폭발
      if(!Q.boom){let area=0;for(const g of S.objs)if(g.k==='gas'&&g.team===b.team)area+=Math.PI*g.r*g.r*1.3;if(area>W*H*.7){Q.boom=true;fx('flash',{c:'#c8f05a',life:.5});shake(1);snd('mega');for(const o of enemies(b))hurt(o,35,b,{pierce:true});}}
      if(Q.t>4)b.quake=null;}}};
function fpGas(b,x,y,lv,life){x=clamp(x,10,W-10);y=clamp(y,10,H-10);const near=S.objs.find(g=>g.k==='gas'&&g.team===b.team&&Math.hypot(g.x-x,g.y-y)<30);
  if(near){near.lv=Math.min(3,Math.max(near.lv,lv)+(lv>=near.lv?1:0));near.life=Math.max(near.life-near.t,life)+near.t;near.r=30+near.lv*8;return;}
  obj('gas',{x,y,lv,r:30+lv*8,team:b.team,si:b.i,life,hitT:{}});
  const mine=S.objs.filter(g=>g.k==='gas');if(mine.length>90)mine[0].dead=true;}
function fpPoison(o,b,n){o.fpSt=Math.min(6,(o.fpSt||0)+n);o.fpLast=S.t;o.fpSrc=b.i;}
OBJ.gas=(g,dt)=>{for(const o of S.balls){if(!o.alive||o.team===g.team||air(o))continue;if(Math.hypot(o.x-g.x,o.y-g.y)<g.r+o.r*.6){const k=o.i;if((g.hitT[k]||-9)+.5<g.t){g.hitT[k]=g.t;fpPoison(o,ballById(g.si),g.lv);}}}return g.t<g.life;};

// ===================== 에볼토 =====================
CH.evolto={speed:b=>b.evAwake?285:250,
  ultPct(b){return b.evAwake?((b.evU||0)%3)/2*100:Math.min(100,(b.evBaseN||0)/2*100);},
  init(b){b.evPx=b.x;b.evPy=b.y;b.evPd=0;b.evChick=0;b.evBaseN=0;b.evU=0;b.portals=0;},
  skill(b){const T=nearest(b);
    if(!b.evAwake){b.evBaseN++;if(b.evBaseN>=3){evAwaken(b);return;}const a=T?Math.atan2(T.y-b.y,T.x-b.x):b.fac;b.beam={t:0,a,tick:0};snd('fartbeam');return;}
    b.evU++;if(b.evU%3===0){if(!T)return;obj('bh',{x:T.x,y:T.y,team:b.team,si:b.i,R:6,big:1,life:7,acc:0});snd('ult');shake(.5);return;}
    // 포탈: 최대 3개, 4번째는 폭파
    const mine=S.objs.filter(o=>o.k==='portal'&&o.si===b.i);
    if(mine.length>=3){for(const p of mine){p.dead=true;ring(p.x,p.y,'#ff8a2a',10,90,.5);heal(b,6);}b.inv=2;b.g=.5;snd('boom');shake(.4);return;}
    const a=T?Math.atan2(T.y-b.y,T.x-b.x):b.fac;obj('portal',{x:clamp(b.x+Math.cos(a)*70+rnd(-30,30),30,570),y:clamp(b.y+Math.sin(a)*70+rnd(-30,30),30,570),team:b.team,si:b.i,life:30});},
  step(b,dt){const T=nearest(b);
    if(!b.evAwake){
      // 이동하며 똥
      b.evPd+=Math.min(60,Math.hypot(b.x-b.evPx,b.y-b.evPy));b.evPx=b.x;b.evPy=b.y;
      if(b.evPd>=110){b.evPd=0;obj('poop',{x:b.x-Math.cos(b.fac)*(b.r+6),y:b.y-Math.sin(b.fac)*(b.r+6),fuse:rnd(10,20),team:b.team,si:b.i,s:rnd(.7,1.1)});snd('poop');
        const m=S.objs.filter(o=>o.k==='poop'&&o.si===b.i);if(m.length>40)m[0].fuse=m[0].t+.3;}
      // 치킨
      if(!b.eat){b.evChick+=dt;if(b.evChick>=6&&!b.beam){b.evChick=0;b.eat={t:0,n:0};}}
      else{const E=b.eat;E.t+=dt;b.vx*=Math.pow(.2,dt);b.vy*=Math.pow(.2,dt);if(E.t>=.3*(E.n+1)&&E.n<5){E.n++;heal(b,4);snd('chomp');}if(E.t>=1.65)b.eat=null;}
      // 똥싸포
      const B=b.beam;if(B){B.t+=dt;if(T&&B.t<.25)B.a=Math.atan2(T.y-b.y,T.x-b.x);const ca=Math.cos(B.a),sa=Math.sin(B.a);
        if(B.t<=.2){b.vx*=.8;b.vy*=.8;}
        else{b.vx+=(-ca*950-b.vx)*Math.min(1,dt*10);b.vy+=(-sa*950-b.vy)*Math.min(1,dt*10);B.tick-=dt;
          if(Math.random()<dt*40)fx('corn',{x:b.x+ca*rnd(20,300),y:b.y+sa*rnd(20,300),life:1.5});
          if(B.tick<=0){B.tick=.1;for(const o of enemies(b)){const rx=o.x-b.x,ry=o.y-b.y,al=rx*ca+ry*sa,pp=Math.abs(-rx*sa+ry*ca);if(al>0&&pp<o.r+16){hurt(o,3,b);o.vx+=ca*60;o.vy+=sa*60;}}}}
        if(B.t>=1.2)b.beam=null;}
      return;}
    // 각성: 칼 던지기, 블랙홀 구슬, 심장/흡수
    b.knT=(b.knT||0)-dt;if(T&&b.knT<=0){b.knT=1;const ps=S.objs.filter(o=>o.k==='portal'&&o.si===b.i);const tgt=ps.length?ps[Math.floor(Math.random()*ps.length)]:T;const a=Math.atan2(tgt.y-b.y,tgt.x-b.x);
      obj('knife',{x:b.x,y:b.y,vx:Math.cos(a)*700,vy:Math.sin(a)*700,team:b.team,si:b.i,dmg:7,life:1.6,used:{}});snd('swish');}
    b.orbT=(b.orbT||0)-dt;if(T&&b.orbT<=0){b.orbT=5;const a=Math.atan2(T.y-b.y,T.x-b.x);obj('bh',{x:b.x,y:b.y,vx:Math.cos(a)*260,vy:Math.sin(a)*260,team:b.team,si:b.i,R:4,big:0,life:3.2,acc:0});}
    if(T){if(FEMALE.has(T.name)){b.rageT=(b.rageT||0)-dt;if(b.rageT<=0){b.rageT=.45;const a=Math.atan2(T.y-b.y,T.x-b.x);b.vx=Math.cos(a)*820;b.vy=Math.sin(a)*820;}
        b.grabT=(b.grabT||0)-dt;if(b.grabT<=0&&dist(T,b)<T.r+b.r+12){b.grabT=.6;hurt(T,50,b);burst(T.x,T.y,'#b0001a',26,320);snd('rip');shake(.3);
          const a=Math.atan2(b.y-T.y,b.x-T.x)+rnd(-.6,.6);obj('heart',{x:clamp(b.x+Math.cos(a)*rnd(80,160),20,580),y:clamp(b.y+Math.sin(a)*rnd(80,160),20,580),life:999,rot:rnd(0,6)});
          const hs=S.objs.filter(o=>o.k==='heart');if(hs.length>60)hs[0].dead=true;}}
      else{b.sipT=(b.sipT||0)-dt;if(b.sipT<=0&&dist(T,b)<160){b.sipT=1.2;hurt(T,5,b);heal(b,3);fx('siphon',{si:b.i,ti:T.i,life:.5});}}}},
  vis(b){return {face:b.evAwake?'evolto':null,aura:b.evAwake?'#c8102e':null,eat:b.eat?1:0,beam:b.beam&&b.beam.t>.2?b.beam.a:null};}};
function evAwaken(b){b.evAwake=true;S.bg='evbg';fx('flash',{c:'#ffffff',life:.6});burst(b.x,b.y,'#c8102e',40,420);shake(1);snd('ult');b.beam=null;b.eat=null;}
OBJ.poop=(p,dt)=>{if(!p.boom&&p.t>.35&&p.fuse-p.t>.12){for(const o of S.balls){if(!o.alive||o.team===p.team||air(o))continue;if(Math.hypot(o.x-p.x,o.y-p.y)<o.r+11*p.s){p.fuse=p.t+.12;break;}}}
  if(p.t>=p.fuse){const src=ballById(p.si);ring(p.x,p.y,'#8a5a20',10,75,.4);burst(p.x,p.y,'#6b3d14',14,260);snd('boom');
    for(const o of S.balls){if(!o.alive||o.team===p.team||air(o))continue;if(Math.hypot(o.x-p.x,o.y-p.y)<70+o.r){hurt(o,8,src);knock(o,p,300);}}return false;}return true;};
OBJ.knife=(k,dt)=>{k.x+=k.vx*dt;k.y+=k.vy*dt;
  for(const p of S.objs){if(p.k!=='portal'||p.si!==k.si||k.cloned||Math.hypot(p.x-k.x,p.y-k.y)>24)continue;k.cloned=1;const a=Math.atan2(k.vy,k.vx);
    for(const da of [-.05,.05])obj('knife',{x:p.x,y:p.y,vx:Math.cos(a+da)*760,vy:Math.sin(a+da)*760,team:k.team,si:k.si,dmg:k.dmg*1.5,life:1.4,used:{},cloned:1});ring(p.x,p.y,'#ff8a2a',6,40,.3);}
  for(const o of S.balls){if(!o.alive||o.team===k.team||air(o)||k.used[o.i])continue;if(Math.hypot(o.x-k.x,o.y-k.y)<o.r+6){k.used[o.i]=1;hurt(o,k.dmg,ballById(k.si));burst(k.x,k.y,'#c0334d',6,160);return false;}}
  return k.t<k.life&&k.x>-20&&k.x<W+20&&k.y>-20&&k.y<H+20;};
OBJ.portal=(p,dt)=>p.t<p.life;
OBJ.heart=(h,dt)=>true;
OBJ.bh=(h,dt)=>{if(h.vx){h.x+=h.vx*dt;h.y+=h.vy*dt;h.vx*=Math.pow(.4,dt);h.vy*=Math.pow(.4,dt);}
  const u=h.t/h.life,R=h.big?(u<.15?6+104*(u/.15)*(u/.15)*(3-2*u/.15):u>.9?110*(1-(u-.9)/.1):110):(Math.min(1,h.t/.6)*50);h.R=R;
  h.acc+=dt;const tick=h.acc>=.25;if(tick)h.acc-=.25;
  for(const o of S.balls){if(!o.alive||o.team===h.team||air(o))continue;const dx=h.x-o.x,dy=h.y-o.y,d=Math.hypot(dx,dy)||1,reach=R*2.6+60;if(d<reach){const f=(h.big?1.8:1.4)*(1-d/reach)*700*dt;o.vx+=dx/d*f*3;o.vy+=dy/d*f*3;
      if(tick&&d<R+o.r)hurt(o,h.big?4:2,ballById(h.si));}}
  if(h.t>=h.life){if(h.big){fx('flash',{c:'#ffd27a',life:.4});ring(h.x,h.y,'#ffd27a',20,200,.6);for(const o of S.balls){if(o.alive&&o.team!==h.team&&Math.hypot(o.x-h.x,o.y-h.y)<200)hurt(o,20,ballById(h.si));}snd('mega');}return false;}return true;};

// ===================== 왔는가 =====================
CH.wng={speed:b=>b.wnAwake?310:295,gaugeT:b=>b.wnAwake?3.5:3,
  ultPct(b){return b.wnAwake?100:Math.min(4,b.wnUses||0)/4*100;},
  init(b){b.shield=80;b.wnUses=0;},
  skill(b){b.wnUses++;const T=nearest(b);
    if(!b.wnAwake&&b.wnUses>=5){b.wnAwake=true;b.dmgMul=1.2;heal(b,20);fx('flash',{c:'#ff2a2a',life:.4});fx('glasses',{x:b.x,y:b.y,life:1.2});burst(b.x,b.y,'#ff2a2a',30,360);snd('ult');shake(.6);}
    if(!T)return;
    if(!b.wnAwake){const k=['sblue','sred','flurry','dkick'][(b.wnUses-1)%4];b.wn={k,t:0,T:T.i,n:0};snd('wn_'+k);return;}
    const pool=['blue','red','purple'];let k=pool[Math.floor(Math.random()*3)];if(k===b.wnLast&&Math.random()<.7)k=pool[(pool.indexOf(k)+1)%3];b.wnLast=k;
    const a=Math.atan2(T.y-b.y,T.x-b.x);
    if(k==='blue'){obj('wblue',{x:b.x+Math.cos(a)*60,y:b.y+Math.sin(a)*60,a,team:b.team,si:b.i,mode:'carry',life:1.8,acc:0});snd('hum');}
    if(k==='red'){const bl=S.objs.find(o=>o.k==='wblue'&&o.si===b.i&&o.mode==='linger'&&enemies(b).some(e=>Math.hypot(e.x-o.x,e.y-o.y)<260));const tx=bl?bl.x:T.x,ty=bl?bl.y:T.y,aa=Math.atan2(ty-b.y,tx-b.x);
      obj('wred',{x:b.x,y:b.y,vx:Math.cos(aa)*1250,vy:Math.sin(aa)*1250,team:b.team,si:b.i,life:1.2,toBlue:bl?bl.id:0});snd('zip');fx('flash',{c:'#ff3030',life:.25,inv:1});}
    if(k==='purple'){b.wnP={t:0,a};b.busy=true;snd('charge');}},
  step(b,dt){const W2=b.wn;if(W2){W2.t+=dt;const T=ballById(W2.T);if(!T||!T.alive){b.wn=null;return;}const a=Math.atan2(T.y-b.y,T.x-b.x);
      if(W2.k==='sblue'){if(!W2.o){W2.o=obj('sorb',{x:b.x+Math.cos(a)*50,y:b.y+Math.sin(a)*50,c:'#3a8bff',life:1.3}).id;}
        if(W2.t<1.3){const d=dist(T,b)||1;T.vx+=(b.x-T.x)/d*900*dt;T.vy+=(b.y-T.y)/d*900*dt;}
        else if(!W2.done){W2.done=1;b.vx=Math.cos(a)*900;b.vy=Math.sin(a)*900;W2.dash=1;}
        if(W2.dash&&dist(T,b)<T.r+b.r+10){hurt(T,12,b);knock(T,b,520);snd('punch');b.wn=null;}else if(W2.t>2)b.wn=null;}
      else if(W2.k==='sred'){if(!W2.done){W2.done=1;obj('sred',{x:b.x,y:b.y,vx:Math.cos(a)*1250*.55,vy:Math.sin(a)*1250*.55,team:b.team,si:b.i,life:1.2});}b.wn=null;}
      else if(W2.k==='flurry'){if(dist(T,b)>T.r+b.r+30){b.vx=Math.cos(a)*600;b.vy=Math.sin(a)*600;if(W2.t>1.2)b.wn=null;return;}
        b.vx*=.3;b.vy*=.3;if(W2.n===0){W2.n=1;W2.h=W2.t;hurt(T,8,b);knock(T,b,120);snd('kick');fx('kick',{si:b.i,a,life:.25});}
        else{const k=Math.floor((W2.t-W2.h)/.1);while(W2.n<8&&W2.n<=k){W2.n++;hurt(T,3,b);fx('punch',{si:b.i,a,life:.12});snd('punch');}if(W2.n>=8){knock(T,b,400);b.wn=null;}}}
      else if(W2.k==='dkick'){if(dist(T,b)>T.r+b.r+30){b.vx=Math.cos(a)*620;b.vy=Math.sin(a)*620;if(W2.t>1.2)b.wn=null;return;}
        if(W2.n===0){W2.n=1;W2.h=W2.t;hurt(T,9,b);fx('kick',{si:b.i,a,life:.25});snd('kick');}
        else if(W2.t-W2.h>.3){hurt(T,13,b);knock(T,b,600);fx('kick',{si:b.i,a,life:.3});snd('kick');shake(.2);b.wn=null;}}}
    const P=b.wnP;if(P){P.t+=dt;b.vx*=.5;b.vy*=.5;const T=nearest(b);if(T)P.a=Math.atan2(T.y-b.y,T.x-b.x);
      if(!P.c){P.c=obj('pcharge',{si:b.i,life:2.3}).id;}
      if(P.t>=2.3){b.wnP=null;b.busy=false;obj('wpurple',{x:b.x,y:b.y,vx:Math.cos(P.a)*720,vy:Math.sin(P.a)*720,team:b.team,si:b.i,life:1.6,used:{}});snd('boom');shake(.4);}}},
  vis(b){return {eyes:b.wnAwake?1:0,blind:b.wnAwake?0:1};}};
OBJ.sorb=(o,dt)=>o.t<o.life;OBJ.pcharge=(o,dt)=>o.t<o.life;
OBJ.sred=(q,dt)=>{q.x+=q.vx*dt;q.y+=q.vy*dt;const src=ballById(q.si);
  for(const o of S.balls){if(!o.alive||o.team===q.team||air(o))continue;if(Math.hypot(o.x-q.x,o.y-q.y)<o.r+10){hurt(o,16,src);knock(o,q,650);ring(q.x,q.y,'#ff3030',8,70,.35);snd('pop');return false;}}
  if(q.t>q.life||q.x<0||q.x>W||q.y<0||q.y>H){ring(q.x,q.y,'#ff3030',8,50,.3);return false;}return true;};
OBJ.wblue=(o,dt)=>{const b=ballById(o.si);o.acc+=dt;
  if(o.mode==='carry'){if(b&&b.alive){const T=nearest(b);if(T){const ta=Math.atan2(T.y-b.y,T.x-b.x);let d=Math.atan2(Math.sin(ta-o.a),Math.cos(ta-o.a));o.a+=clamp(d,-3*dt,3*dt);}
      const tx=b.x+Math.cos(o.a)*(70+o.t*90),ty=b.y+Math.sin(o.a)*(70+o.t*90);o.x+=(tx-o.x)*Math.min(1,dt*8);o.y+=(ty-o.y)*Math.min(1,dt*8);}
    for(const e of S.balls){if(!e.alive||e.team===o.team||air(e))continue;const d=Math.hypot(e.x-o.x,e.y-o.y);if(d<70){e.x+=(o.x-e.x)*Math.min(1,dt*6);e.y+=(o.y-e.y)*Math.min(1,dt*6);e.vx*=.5;e.vy*=.5;if(o.acc>=.07)hurt(e,2,b);}}
    if(o.acc>=.07)o.acc=0;
    if(o.t>=o.life){o.mode='linger';o.life=o.t+14;}return true;}
  for(const e of S.balls){if(!e.alive||e.team===o.team||air(e))continue;const dx=o.x-e.x,dy=o.y-e.y,d=Math.hypot(dx,dy)||1;if(d<200){e.vx+=dx/d*220*dt;e.vy+=dy/d*220*dt;}}
  return o.t<o.life;};
OBJ.wred=(q,dt)=>{const b=ballById(q.si);
  if(q.toBlue){const bl=S.objs.find(o=>o.id===q.toBlue);if(bl&&Math.hypot(bl.x-q.x,bl.y-q.y)<40){bl.dead=true;obj('wcombo',{x:bl.x,y:bl.y,team:q.team,si:q.si,life:.8});return false;}}
  if(q.drag!=null){const T=ballById(q.drag);if(!T||!T.alive||!b||!b.alive)return false;const a=Math.atan2(b.y-q.y,b.x-q.x);q.x+=Math.cos(a)*900*dt;q.y+=Math.sin(a)*900*dt;T.x=q.x;T.y=q.y;T.vx=T.vy=0;
    if(Math.hypot(b.x-q.x,b.y-q.y)<b.r+T.r+6){hurt(T,30,b);knock(T,b,700);fx('bflash',{x:T.x,y:T.y,life:.6});snd('crack');shake(.7);return false;}return q.t<3;}
  if(q.back){if(!b||!b.alive)return false;const a=Math.atan2(b.y-q.y,b.x-q.x);q.x+=Math.cos(a)*1000*dt;q.y+=Math.sin(a)*1000*dt;if(Math.hypot(b.x-q.x,b.y-q.y)<b.r)return false;}
  else{q.x+=q.vx*dt;q.y+=q.vy*dt;}
  for(const o of S.balls){if(!o.alive||o.team===q.team||air(o))continue;if(Math.hypot(o.x-q.x,o.y-q.y)<o.r+10){hurt(o,20,b);q.drag=o.i;ring(q.x,q.y,'#ff3030',8,60,.3);return true;}}
  if(!q.back&&(q.t>.7||q.x<0||q.x>W||q.y<0||q.y>H))q.back=1;return q.t<2.5;};
OBJ.wcombo=(o,dt)=>{if(o.t>=o.life){fx('flash',{c:'#ffffff',life:.6});ring(o.x,o.y,'#c070ff',20,300,.7);snd('mega');shake(1);const b=ballById(o.si);
    for(const e of S.balls){if(!e.alive||e.team===o.team)continue;const d=Math.hypot(e.x-o.x,e.y-o.y);if(d<150)hurt(e,55,b);else if(d<300)hurt(e,35,b);}return false;}return true;};
OBJ.wpurple=(q,dt)=>{q.x+=q.vx*dt;q.y+=q.vy*dt;const b=ballById(q.si);
  for(const o of S.balls){if(!o.alive||o.team===q.team||air(o)||q.used[o.i])continue;if(Math.hypot(o.x-q.x,o.y-q.y)<o.r+55){q.used[o.i]=1;hurt(o,70,b);knock(o,q,700);shake(.6);}}
  return q.t<q.life&&q.x>-80&&q.x<W+80&&q.y>-80&&q.y<H+80;};

// ===================== 에이전트 준승 =====================
CH.agent={speed:b=>b.agP2?330:270,
  ultPct(b){return b.agSnipe||b.agExec?100:((b.cnt||0)%3)/2*100;},
  skill(b){const T=nearest(b);if(!T)return;b.cnt++;
    if(b.agP2){if(b.cnt%3===0){b.agExec={t:0,T:T.i,n:0};b.vis.hideFx=1;snd('cloak');return;}b.agRush={t:0,n:0,T:T.i,next:0};return;}
    if(b.cnt%3===0){b.agSnipe={t:0,T:T.i,ax:T.x,ay:T.y};snd('cloak');return;}
    b.agCloak={t:0};burst(b.x,b.y,'#6a6e78',16,140);snd('cloak');},
  step(b,dt){const T=nearest(b);
    if(!b.agP2&&b.hp<=150&&!b.agSnipe&&!b.agCloak){b.agP2=true;fx('glasses',{x:b.x,y:b.y,life:1.2});ring(b.x,b.y,'#e8eef8',20,90,.6);shake(.4);snd('cloak');}
    if(b.agSnipe){const P=b.agSnipe,O=ballById(P.T);P.t+=dt;b.lockMove=true;b.vx*=.1;b.vy*=.1;
      if(O&&O.alive){const k=Math.min(1,dt*(P.t<1.2?7:2));P.ax+=(O.x-P.ax)*k;P.ay+=(O.y-P.ay)*k;}
      if(P.t>=1.6&&!P.fired){P.fired=1;const a=Math.atan2(P.ay-b.y,P.ax-b.x),ca=Math.cos(a),sa=Math.sin(a);
        for(const o of enemies(b)){const rx=o.x-b.x,ry=o.y-b.y,al=rx*ca+ry*sa,pp=Math.abs(-rx*sa+ry*ca);if(al>0&&pp<o.r+8){hurt(o,45,b);o.vx+=ca*700;o.vy+=sa*700;}}
        fx('snipe',{x:b.x,y:b.y,a,life:.5});shake(.5);snd('snipe');}
      if(P.t>=2){b.agSnipe=null;b.lockMove=false;}return;}
    if(b.agCloak){const C=b.agCloak;C.t+=dt;b.agShot=(b.agShot||0)-dt;if(T&&b.agShot<=0){b.agShot=.9;agShoot(b,T,2);}
      if(C.t>=3){b.agCloak=null;if(T){const ta=Math.atan2(T.vy||0,T.vx||1)+Math.PI;burst(b.x,b.y,'#6a6e78',12,140);b.x=clamp(T.x+Math.cos(ta)*(T.r+b.r+4),26,574);b.y=clamp(T.y+Math.sin(ta)*(T.r+b.r+4),26,574);
          hurt(T,20,b);T.bleedT=3;T.bleedD=2;T.bleedSrc=b.i;knock(T,b,380);fx('stab',{si:b.i,ti:T.i,life:.55});snd('stab');shake(.25);}}return;}
    if(b.agP2){
      if(b.agExec){const E=b.agExec,O=ballById(E.T);E.t+=dt;b.lockMove=true;b.vx=b.vy=0;if(!O||!O.alive){b.agExec=null;b.lockMove=false;return;}
        if(E.t>=.6){O.vx*=.2;O.vy*=.2;const k=Math.floor((E.t-.6)/.09);while(E.n<Math.min(10,k+1)){E.n++;const a=rnd(0,6.28);b.x=clamp(O.x+Math.cos(a)*(O.r+b.r+4),26,574);b.y=clamp(O.y+Math.sin(a)*(O.r+b.r+4),26,574);hurt(O,4,b);fx('slash',{si:b.i,a:a+Math.PI,life:.2});snd('stab');}
          if(E.n>=10&&!E.fin&&E.t>=1.65){E.fin=1;hurt(O,25,b);knock(O,b,700);fx('slash',{si:b.i,a:Math.atan2(O.y-b.y,O.x-b.x),big:1,life:.3});shake(.45);}
          if(E.fin&&E.t>=1.9){b.agExec=null;b.lockMove=false;}}return;}
      if(b.agRush){const R=b.agRush,O=ballById(R.T);R.t+=dt;if(!O||!O.alive){b.agRush=null;return;}
        if(R.t>=R.next&&R.n<5){R.n++;R.next=R.t+.22;const a=Math.atan2(O.y-b.y,O.x-b.x)+(R.n%2?.5:-.5);b.vx=Math.cos(a)*1100;b.vy=Math.sin(a)*1100;R.hit=0;}
        if(!R.hit&&dist(O,b)<O.r+b.r+18){R.hit=1;hurt(O,7,b);knock(O,b,160);fx('slash',{si:b.i,a:Math.atan2(O.y-b.y,O.x-b.x),life:.2});snd('stab');}
        if(R.n>=5&&R.t>=R.next)b.agRush=null;return;}
      if(T){b.agM=(b.agM||0)-dt;const d=dist(T,b);if(!b.ctl){const a=Math.atan2(T.y-b.y,T.x-b.x);b.mvx=Math.cos(a);b.mvy=Math.sin(a);}
        if(d<b.r+T.r+26&&b.agM<=0){b.agC=((b.agC||0)%3)+1;const a=Math.atan2(T.y-b.y,T.x-b.x);if(b.agC<3){b.agM=.32;hurt(T,5,b);knock(T,b,120);fx('slash',{si:b.i,a,life:.2});snd('stab');}else{b.agM=.75;hurt(T,9,b);knock(T,b,520);fx('punch',{si:b.i,a,life:.2});snd('punch');shake(.2);}}}
      return;}
    b.agShot=(b.agShot||0)-dt;if(T&&b.agShot<=0){b.agShot=1.3;agShoot(b,T,1);}},
  vis(b){return {alpha:(b.agCloak||(b.agExec&&b.agExec.t<.6)||(b.agSnipe))?.15:1,untarget:(b.agCloak||(b.agExec&&b.agExec.t<.6)||b.agSnipe)?1:0,knife:b.agP2?1:0,snipe:b.agSnipe&&!b.agSnipe.fired?[b.agSnipe.ax,b.agSnipe.ay,b.agSnipe.t]:null};}};
// 은신 중엔 타겟 불가
const _airOrig=air;air=function(o){return _airOrig(o)||!!(o.agCloak||(o.agExec&&o.agExec.t<.6)||o.agSnipe);};
function agShoot(b,T,mul){const a=Math.atan2(T.y-b.y,T.x-b.x)+rnd(-.05,.05);obj('bullet',{x:b.x+Math.cos(a)*b.r,y:b.y+Math.sin(a)*b.r,vx:Math.cos(a)*1300,vy:Math.sin(a)*1300,team:b.team,si:b.i,dmg:5*mul,amb:mul>1?1:0});snd('pew');}
OBJ.bullet=(q,dt)=>{q.x+=q.vx*dt;q.y+=q.vy*dt;for(const o of S.balls){if(!o.alive||o.team===q.team||air(o))continue;if(Math.hypot(o.x-q.x,o.y-q.y)<o.r+4){hurt(o,q.dmg,ballById(q.si));burst(q.x,q.y,q.amb?'#ff4a4a':'#ffe0a0',5,140);return false;}}
  return q.t<1.2&&q.x>-20&&q.x<W+20&&q.y>-20&&q.y<H+20;};

// ===================== 바나나도현 =====================
CH.banana={speed:()=>270,
  skill(b){b.cnt++;const T=nearest(b);if(b.cnt%3===0){b.bnRain={t:0,n:0};bnEat(b,15);snd('ult');return;}
    bnEat(b,7);if(!T)return;for(let i=0;i<3;i++){const a=Math.atan2(T.y-b.y,T.x-b.x)+(i-1)*.35,d=dist(T,b)*rnd(.7,1.1);bnThrow(b,b.x+Math.cos(a)*d+T.vx*.25,b.y+Math.sin(a)*d+T.vy*.25,0,.2+i*.14);}},
  step(b,dt){if(b.bnEatT>0)b.bnEatT-=dt;b.bnAuto=(b.bnAuto||0)+dt;
    if(b.bnAuto>=4&&!b.bnRain){b.bnAuto=0;const T=nearest(b);if(T)bnThrow(b,T.x+T.vx*.3+rnd(-30,30),T.y+T.vy*.3+rnd(-30,30),0,0);}
    if(b.bnRain){const R=b.bnRain;R.t+=dt;const k=Math.floor(R.t/.12);while(R.n<Math.min(12,k)){R.n++;const T=nearest(b);let x,y;if(T&&R.n%2){x=T.x+rnd(-80,80);y=T.y+rnd(-80,80);}else{x=rnd(30,570);y=rnd(30,570);}bnThrow(b,x,y,1,0);}
      if(R.n>=12&&R.t>2.4)b.bnRain=null;}},
  vis(b){return {eat:b.bnEatT>0?1:0};}};
function bnEat(b,h){b.bnEatT=.6;heal(b,h);snd('chomp');}
function bnThrow(b,tx,ty,sky,delay){obj('bfly',{x0:b.x,y0:b.y,x:b.x,y:b.y,tx:clamp(tx,14,586),ty:clamp(ty,14,586),dur:sky?1:clamp(Math.hypot(tx-b.x,ty-b.y)/600,.35,.8),team:b.team,si:b.i,sky,delay:delay||0});}
OBJ.bfly=(f,dt)=>{if(f.t<f.delay)return true;const u=Math.min(1,(f.t-f.delay)/f.dur);f.u=u;f.x=f.x0+(f.tx-f.x0)*u;f.y=f.y0+(f.ty-f.y0)*u;
  if(u>=1){const src=ballById(f.si);if(f.sky){for(const o of S.balls){if(!o.alive||o.team===f.team||air(o))continue;if(Math.hypot(o.x-f.tx,o.y-f.ty)<o.r+16)hurt(o,4,src);}burst(f.tx,f.ty,'#ffe066',6,140);}
    obj('peel',{x:f.tx,y:f.ty,team:f.team,si:f.si,life:9,rot:rnd(0,6.28)});const ps=S.objs.filter(o=>o.k==='peel');if(ps.length>18)ps[0].dead=true;return false;}return true;};
OBJ.peel=(p,dt)=>{if(p.t<.15)return true;for(const o of S.balls){if(!o.alive||o.team===p.team||air(o))continue;if(Math.hypot(o.x-p.x,o.y-p.y)<o.r+10){bnSlip(o,p.si);return false;}}return p.t<p.life;};
function bnSlip(o,si){snd('slip');if(o.bnSlipT>0){o.bnSlipLv=Math.min(3,(o.bnSlipLv||0)+1);o.bnSlipT=Math.max(o.bnSlipT,1.6)+.6;burst(o.x,o.y,'#ffe066',10,260);return;}
  o.bnSlipLv=0;o.bnSlipT=1.8;o.bnWb=o.wb;o.bnSrc=si;let sp=Math.hypot(o.vx,o.vy);if(sp<1){const a=rnd(0,6.28);o.vx=Math.cos(a);o.vy=Math.sin(a);sp=1;}o.vx=o.vx/sp*950;o.vy=o.vy/sp*950;}

// ===================== 각귀 =====================
CH.gakuya={speed:b=>b.gkF===2?600:b.gkF===1?530:300,gaugeT:()=>6,
  ultPct(b){return b.gkF?((b.cnt||0)%3)/2*100:0;},
  init(b){b.gkF=0;b.hp=b.maxHp=50;b.noGauge=true;b.g=0;},
  onHurt(b,d,src){if(b.gkEvoT>0)return 0;if(src&&src!==b&&MAGIC.has(src.skill)){d*=.3;burst(b.x,b.y,'#b9a8d8',4,120);}return d;},
  preDeath(b){if(b.gkF>=2)return false;b.gkF++;b.gkEvoT=1.4;b.maxHp=b.gkF===1?150:300;b.hp=b.maxHp;b.noGauge=false;b.g=0;b.cnt=0;b.gkRage=null;b.gkHold=null;
    fx('flash',{c:b.gkF===2?'#5a0010':'#1a1020',life:.8});ring(b.x,b.y,'#e8e4ee',20,220,.8);burst(b.x,b.y,'#e8e4ee',40,420);shake(.7);snd('screech');
    for(const o of enemies(b)){if(dist(o,b)<220)knock(o,b,700);}return true;},
  skill(b){if(!b.gkF)return;const T=nearest(b);if(!T)return;b.cnt++;
    if(b.cnt%3===0){b.gkRage={t:0,n:0,next:.35,T:T.i};snd('screech');shake(.3);return;}
    b.gkHold={t:0,T:T.i,bus:b.gkF===2?1:0,col:['#d23a3a','#2e6fd8','#e8c02a','#3aa35a','#eeeeee'][Math.floor(Math.random()*5)]};},
  step(b,dt){const T=nearest(b);if(b.gkEvoT>0){b.gkEvoT-=dt;b.vx=b.vy=0;b.inv=Math.max(b.inv,.05);return;}
    if(!b.gkF){b.g=0;if(T&&!b.ctl){const a=Math.atan2(T.y-b.y,T.x-b.x);b.mvx=Math.cos(a);b.mvy=Math.sin(a);}return;}
    if(b.gkPunchT>0)b.gkPunchT-=dt;
    if(b.gkHold){const H2=b.gkHold;H2.t+=dt;b.vx*=.2;b.vy*=.2;const O=ballById(H2.T);if(O&&O.alive)H2.a=Math.atan2(O.y-b.y,O.x-b.x);
      if(H2.t>=.6){const a=H2.a||b.fac,sp=H2.bus?640:720;obj('car',{x:b.x,y:b.y,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp,team:b.team,si:b.i,col:H2.col,bus:H2.bus});b.gkHold=null;snd('swing');}return;}
    if(b.gkRage){const R=b.gkRage;R.t+=dt;let O=ballById(R.T);if(!O||!O.alive){O=T;if(O)R.T=O.i;}if(!O){b.gkRage=null;return;}
      if(R.n<4&&R.t>=R.next){R.n++;R.next=R.t+.5;R.hit=0;const a=Math.atan2(O.y-b.y,O.x-b.x);b.vx=Math.cos(a)*1250;b.vy=Math.sin(a)*1250;snd('swing');}
      if(!R.hit&&dist(O,b)<O.r+b.r+10){R.hit=1;hurt(O,12,b);knock(O,b,650);O.stun=Math.max(O.stun,.25);burst((b.x+O.x)/2,(b.y+O.y)/2,'#fff',10,240);snd('punch');shake(.3);}
      if(R.n>=4&&R.t>=R.next&&!R.slam){R.slam=1;R.st=R.t;}
      if(R.slam){b.vx=b.vy=0;if(R.t-R.st>=.5&&!R.done){R.done=1;ring(b.x,b.y,'#e8e4ee',30,140,.6);shake(.6);snd('boom');for(const o of enemies(b)){const d=dist(o,b);if(d<130+o.r){hurt(o,d<70?22:14,b);knock(o,b,600);o.stun=Math.max(o.stun,.3);}}}
        if(R.t-R.st>=.7)b.gkRage=null;}return;}
    if(T){if(!b.ctl){const a=Math.atan2(T.y-b.y,T.x-b.x);b.mvx=Math.cos(a);b.mvy=Math.sin(a);}
      const d=dist(T,b);if(d<b.r+T.r+(b.gkF===2?66:48)&&!(b.gkPunchT>0)){b.gkPunchT=b.gkF===2?.5:.6;b.gkArm=(b.gkArm||0)^1;fx('gpunch',{si:b.i,a:Math.atan2(T.y-b.y,T.x-b.x),arm:b.gkArm,life:.22});hurt(T,b.gkF===2?8:6,b);knock(T,b,b.gkF===2?560:480);snd('punch');shake(.15);}}},
  onTouch(b,o){if(!b.gkF&&o.team!==b.team){b.gkBump=(b.gkBump||0);if(S.t>b.gkBump){b.gkBump=S.t+.7;hurt(o,3,b);}}},
  vis(b){return {legs:b.gkF===2?2.2:b.gkF===1?1.6:.55,arms:b.gkF===2?1.8:b.gkF===1?1.3:.45,rage:b.gkRage?1:0,final:b.gkF===2?1:0,hold:b.gkHold?(b.gkHold.bus?'bus':b.gkHold.col):null};}};
OBJ.car=(c,dt)=>{c.x+=c.vx*dt;c.y+=c.vy*dt;c.rot=(c.rot||0)+dt*9;const src=ballById(c.si);let hit=false;
  for(const o of S.balls){if(!o.alive||o.team===c.team||air(o))continue;if(Math.hypot(o.x-c.x,o.y-c.y)<o.r+(c.bus?36:20)){hurt(o,c.bus?26:18,src);knock(o,c,c.bus?900:700);o.stun=Math.max(o.stun,c.bus?.5:.3);hit=true;break;}}
  if(hit||c.x<-10||c.x>W+10||c.y<-10||c.y>H+10){fx('explo',{x:clamp(c.x,10,590),y:clamp(c.y,10,590),big:c.bus,life:.7});snd('boom');shake(c.bus?.55:.35);return false;}return true;};
