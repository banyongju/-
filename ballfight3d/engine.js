// ===== 볼파이트 3D: 시뮬레이션 코어 (방장/로컬에서만 돌아감, 상태는 직렬화 가능하게 유지) =====
const W=600,H=600;
const CHARS=window.CHARS,CBYID={};for(const c of CHARS)CBYID[c.id]=c;
const CH={};            // 캐릭터별 기술 (chars3d.js)
const OBJ={};           // 오브젝트 종류별 step
const GSTEP=[];         // 매 프레임 공통 처리(중독·출혈·미끄러짐 등)
let S=null;             // 게임 상태
let nid=1;
const rnd=(a,b)=>a+Math.random()*(b-a);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
function segDist(px,py,ax,ay,bx,by){const dx=bx-ax,dy=by-ay,l=dx*dx+dy*dy||1;let t=((px-ax)*dx+(py-ay)*dy)/l;t=clamp(t,0,1);return Math.hypot(px-(ax+dx*t),py-(ay+dy*t));}
const WEAP=[{len:48,dmg:5,spin:3.2},{len:72,dmg:5,spin:2.4},{len:30,dmg:5,spin:5.6}];

function newBall(cid,slot,team){const c=CBYID[cid],w=WEAP[Math.floor(Math.random()*3)];
  const b={i:slot,cid,skill:c.skill,name:c.name,col:c.color,x:slot%2?470:130,y:200+Math.random()*200,vx:0,vy:0,r:26,hp:300,maxHp:300,team,p:slot+1,
    g:0,cnt:0,ult:3,alive:true,stun:0,slow:0,inv:0,wa:Math.random()*6.28,wlen:w.len,wdmg:w.dmg,wspin:w.spin*(Math.random()<.5?-1:1),fac:slot%2?Math.PI:0,
    vis:{},ctl:0,wb:0,shield:0,flash:0,ai:{t:0,ox:0,oy:0}};
  return b;}

function startGame(p1,p2,mode){nid=1;
  S={t:0,balls:[],objs:[],fx:[],over:null,mode,shake:0,bg:null};
  const a=newBall(p1,0,1),b=newBall(p2,1,2);S.balls.push(a,b);
  a.ctl=(mode==='solo'||mode==='local'||mode==='online')?1:0;
  b.ctl=(mode==='local')?2:(mode==='online')?3:0;
  for(const x of S.balls){const C=CH[x.skill];if(C&&C.init)C.init(x);}
}
function addBall(o){o.i=S.balls.length;S.balls.push(o);return o;}

// ---- 효과 (렌더/소리용 이벤트) ----
function fx(k,o){o.k=k;o.id=nid++;o.t=0;o.life=o.life||.6;S.fx.push(o);return o;}
function burst(x,y,c,n,sp){fx('burst',{x,y,c,n:n||10,sp:sp||200,life:.7});}
function ring(x,y,c,r0,r1,life){fx('ring',{x,y,c,r0,r1,life:life||.4});}
function num(x,y,t,c){fx('num',{x,y,txt:String(t),c:c||'#fff',life:.8});}
function snd(s){fx('snd',{s,life:.05});}
function shake(v){S.shake=Math.max(S.shake,v);}
function obj(k,o){o.k=k;o.id=nid++;o.t=0;S.objs.push(o);return o;}

// ---- 대상 찾기 ----
function enemies(b){return S.balls.filter(o=>o.alive&&o.team!==b.team&&!o.vis.untarget);}
function nearest(b){let best=null,bd=1e9;for(const o of enemies(b)){const d=dist(o,b);if(d<bd){bd=d;best=o;}}return best;}
function air(o){return !!(o.vis.untarget||o.vis.hide);}
function ballById(i){return S.balls[i];}

// ---- 데미지 ----
function hurt(o,d,src,opt){if(!o||!o.alive||d<=0)return 0;opt=opt||{};
  if(o.inv>0&&!opt.pierce)return 0;
  const OC=CH[o.skill];if(OC&&OC.onHurt){d=OC.onHurt(o,d,src,opt);if(d<=0)return 0;}
  if(src&&src!==o){const SC=CH[src.skill];if(SC&&SC.onDeal){d=SC.onDeal(src,o,d,opt);}if(src.dmgMul)d*=src.dmgMul;}
  if(o.dmgTaken)d*=o.dmgTaken;
  d=Math.round(d*10)/10;
  if(o.shield>0){const c=Math.min(o.shield,d*2);o.shield-=c;d-=c/2;num(o.x,o.y-30,'-'+Math.ceil(c),'#7fbfff');if(d<=0)return 0;}
  if(OC&&OC.preDeath&&o.hp-d<=0){if(OC.preDeath(o,d,src))return 0;}
  o.hp-=d;o.flash=.12;num(o.x+rnd(-8,8),o.y-30,'-'+(d%1?d.toFixed(1):d),opt.col||'#ff5a4a');
  if(o.hp<=0){o.hp=0;kill(o);}
  return d;}
function heal(o,h){if(!o.alive)return;const a=Math.min(o.maxHp-o.hp,h);if(a>0){o.hp+=a;num(o.x,o.y-34,'+'+Math.round(a),'#4ade80');}}
function kill(o){if(!o.alive)return;o.alive=false;burst(o.x,o.y,o.col,30,320);ring(o.x,o.y,'#fff',10,90,.5);snd('die');shake(.4);
  const C=CH[o.skill];if(C&&C.onDie)C.onDie(o);}
function knock(o,from,f){const a=Math.atan2(o.y-from.y,o.x-from.x);o.vx+=Math.cos(a)*f;o.vy+=Math.sin(a)*f;}

// ---- 입력 ----
const IN={1:{x:0,y:0,j:0,k:0},2:{x:0,y:0,j:0,k:0},3:{x:0,y:0,j:0,k:0}};
function ultReady(b){const C=CH[b.skill];if(!C)return false;return (C.ultPct?C.ultPct(b):((b.cnt%b.ult)/(b.ult-1)*100))>=99.5;}
function ultPct(b){const C=CH[b.skill];if(!C)return 0;return clamp(C.ultPct?C.ultPct(b):((b.cnt%b.ult)/(b.ult-1)*100),0,100);}
function useSkill(b){const C=CH[b.skill];if(!C||!C.skill)return;b.g=0;C.skill(b);snd('skill');}
function canAct(b){return b.alive&&!(b.stun>0)&&!b.busy;}

// ---- AI ----
function aiStep(b,dt){const T=nearest(b);if(!T){b.mvx=0;b.mvy=0;return;}const A=b.ai;A.t-=dt;
  if(A.t<=0){A.t=rnd(.6,1.4);const a=rnd(0,6.28);A.ox=Math.cos(a);A.oy=Math.sin(a);A.want=rnd(70,150);}
  const dx=T.x-b.x,dy=T.y-b.y,d=Math.hypot(dx,dy)||1;let mx=dx/d,my=dy/d;
  if(d<A.want){mx=-mx*.4+(-my)*.9;my=-my*.4+(mx)*.9;}
  mx+=A.ox*.6;my+=A.oy*.6;const m=Math.hypot(mx,my)||1;b.mvx=mx/m;b.mvy=my/m;
  if(b.g>=1&&canAct(b))useSkill(b);}

// ---- 메인 스텝 ----
function step(dt){if(!S||S.over)return;S.t+=dt;S.shake=Math.max(0,S.shake-dt*1.6);
  for(const b of S.balls){if(!b.alive)continue;const C=CH[b.skill]||{};
    b.stun=Math.max(0,b.stun-dt);b.slow=Math.max(0,b.slow-dt);b.inv=Math.max(0,b.inv-dt);b.flash=Math.max(0,b.flash-dt);
    // 게이지
    if(!b.noGauge&&b.g<1)b.g=Math.min(1,b.g+dt/((C.gaugeT&&C.gaugeT(b))||5.5));
    // 입력/AI
    if(b.ally){if(C.allyStep)C.allyStep(b,dt);}
    else if(b.ctl){const I=IN[b.ctl];b.mvx=I.x;b.mvy=I.y;
      if(I.j!==b._j){b._j=I.j;if(b.g>=1&&canAct(b)&&!ultReady(b))useSkill(b);}
      if(I.k!==b._k){b._k=I.k;if(b.g>=1&&canAct(b)&&ultReady(b))useSkill(b);}}
    else aiStep(b,dt);
    // 이동
    const spd=(C.speed?C.speed(b):260)*(b.slow>0?.5:1);
    const sp=Math.hypot(b.vx,b.vy);
    if(b.stun>0){b.vx*=Math.pow(.05,dt);b.vy*=Math.pow(.05,dt);}
    else if(!b.lockMove){
      if(sp>spd*1.6){ // 돌진·넉백 중: 방향만 살짝 조정
        if(b.mvx||b.mvy){const a=Math.atan2(b.vy,b.vx),t=Math.atan2(b.mvy,b.mvx);let dd=Math.atan2(Math.sin(t-a),Math.cos(t-a));const mxr=2.4*dt;dd=clamp(dd,-mxr,mxr);b.vx=Math.cos(a+dd)*sp;b.vy=Math.sin(a+dd)*sp;}
        b.vx*=Math.pow(.6,dt);b.vy*=Math.pow(.6,dt);}
      else{const k=Math.min(1,dt*9);b.vx+=((b.mvx||0)*spd-b.vx)*k;b.vy+=((b.mvy||0)*spd-b.vy)*k;}}
    if(C.step)C.step(b,dt);
    if(C.vis)b.vis=C.vis(b)||{};
    if(!b.alive)continue;
    b.x+=b.vx*dt;b.y+=b.vy*dt;
    if(b.x<b.r){b.x=b.r;b.vx=Math.abs(b.vx)*.8;b.wb++;}if(b.x>W-b.r){b.x=W-b.r;b.vx=-Math.abs(b.vx)*.8;b.wb++;}
    if(b.y<b.r){b.y=b.r;b.vy=Math.abs(b.vy)*.8;b.wb++;}if(b.y>H-b.r){b.y=H-b.r;b.vy=-Math.abs(b.vy)*.8;b.wb++;}
    const mv=Math.hypot(b.mvx||0,b.mvy||0);if(mv>.1)b.fac=Math.atan2(b.mvy,b.mvx);else if(Math.hypot(b.vx,b.vy)>40)b.fac=Math.atan2(b.vy,b.vx);
    // 무기 회전 + 타격
    if(b.wlen&&!b.vis.noWeapon){b.wa+=b.wspin*dt;const ex=b.x+Math.cos(b.wa)*(b.r+b.wlen),ey=b.y+Math.sin(b.wa)*(b.r+b.wlen),sx=b.x+Math.cos(b.wa)*b.r,sy=b.y+Math.sin(b.wa)*b.r;
      for(const o of S.balls){if(!o.alive||o.team===b.team||air(o)||air(b))continue;const key=b.i+'_'+o.i;if((S.cd=S.cd||{})[key]>S.t)continue;
        if(segDist(o.x,o.y,sx,sy,ex,ey)<o.r+3){S.cd[key]=S.t+.45;hurt(o,b.wdmg,b);knock(o,b,160);burst(o.x,o.y,'#fff',5,150);snd('hit');}}}}
  // 공끼리 충돌
  const bs=S.balls;for(let i=0;i<bs.length;i++)for(let j=i+1;j<bs.length;j++){const a=bs[i],c=bs[j];if(!a.alive||!c.alive||air(a)||air(c)||a.vis.ghost||c.vis.ghost)continue;
    const dx=c.x-a.x,dy=c.y-a.y,d=Math.hypot(dx,dy)||1,m=a.r+c.r;if(d<m){const nx=dx/d,ny=dy/d,o=(m-d)/2;a.x-=nx*o;a.y-=ny*o;c.x+=nx*o;c.y+=ny*o;
      const rv=(c.vx-a.vx)*nx+(c.vy-a.vy)*ny;if(rv<0){const im=-rv*.9;a.vx-=nx*im;a.vy-=ny*im;c.vx+=nx*im;c.vy+=ny*im;}
      const Ca=CH[a.skill],Cc=CH[c.skill];if(Ca&&Ca.onTouch)Ca.onTouch(a,c);if(Cc&&Cc.onTouch)Cc.onTouch(c,a);}}
  for(const f of GSTEP)f(dt);
  // 오브젝트
  for(const o of S.objs){o.t+=dt;const F=OBJ[o.k];if(!F||F(o,dt)===false)o.dead=true;}
  S.objs=S.objs.filter(o=>!o.dead);
  for(const f of S.fx)f.t+=dt;S.fx=S.fx.filter(f=>f.t<f.life);
  // 승패
  const t1=bs.some(b=>b.alive&&b.team===1&&!b.ally),t2=bs.some(b=>b.alive&&b.team===2&&!b.ally);
  if(!t1||!t2){S.over={win:t1?1:t2?2:0};snd('win');}
}
