// 아리스 시네니건 — 장면, 맵, 충돌, 아바타
const T=THREE,V=(x,y,z)=>new T.Vector3(x,y,z),rnd=(a,b)=>a+Math.random()*(b-a),clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),pick=a=>a[Math.floor(Math.random()*a.length)];
const TOUCH=matchMedia('(pointer:coarse)').matches;if(TOUCH)document.body.classList.add('touch');
const view=document.getElementById('view');
const ren=new T.WebGLRenderer({antialias:!TOUCH,powerPreference:'high-performance'});
ren.setPixelRatio(Math.min(devicePixelRatio,TOUCH?1.5:2));ren.shadowMap.enabled=true;ren.shadowMap.type=T.PCFSoftShadowMap;view.appendChild(ren.domElement);
const scene=new T.Scene();scene.background=new T.Color('#e8cfae');scene.fog=new T.Fog('#e6cdb0',130,360);{const c=document.createElement('canvas');c.width=2048;c.height=1024;const x=c.getContext('2d'),g=x.createLinearGradient(0,0,0,1024);for(const[a,b]of[[0,'#8e99a6'],[.22,'#b4b1a8'],[.38,'#dccfae'],[.47,'#ecc79c'],[.51,'#dba88c'],[1,'#a08c84']])g.addColorStop(a,b);x.fillStyle=g;x.fillRect(0,0,2048,1024);
  for(let i=0;i<46;i++){const X=Math.random()*2048,Y=rnd(150,450),S=(.35+(450-Y)/300)*rnd(26,58);for(const[col,dy,al]of[['#a99f95',10,.10],['#f3e8d2',0,.13],['#fff8e8',-8,.12]])for(let k=0;k<16;k++){const px=X+rnd(-3.2,3.2)*S,py=Y+dy*S/40+rnd(-.5,.45)*S,r=S*rnd(.4,1);for(const ox of[0,-2048,2048]){const q=x.createRadialGradient(px+ox,py,0,px+ox,py,r);q.addColorStop(0,col);q.addColorStop(1,'rgba(240,225,200,0)');x.globalAlpha=al*1.5;x.fillStyle=q;x.fillRect(px+ox-r,py-r,r*2,r*2);}}}
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;scene.add(new T.Mesh(new T.SphereGeometry(540,32,24),new T.MeshBasicMaterial({map:t,side:T.BackSide,fog:false,depthWrite:false})));}
const cam=new T.PerspectiveCamera(65,1,.3,600);
scene.add(new T.HemisphereLight('#fff1e0','#a39c98',2.15));
const sun=new T.DirectionalLight('#ffe0b8',1.9);sun.castShadow=true;sun.shadow.mapSize.set(TOUCH?1024:2048,TOUCH?1024:2048);
Object.assign(sun.shadow.camera,{left:-55,right:55,top:55,bottom:-55,near:10,far:220});sun.shadow.bias=-.0006;sun.shadow.normalBias=.05;scene.add(sun,sun.target);
// 폰은 항상 가로: 세로로 들고 있으면 #stage를 90도 돌리고 좌표도 같이 돌림
let VW=innerWidth,VH=innerHeight,ROT=false;const PX=e=>ROT?e.clientY:e.clientX,PY=e=>ROT?innerWidth-e.clientX:e.clientY;
function resize(){ROT=TOUCH&&innerHeight>innerWidth;VW=ROT?innerHeight:innerWidth;VH=ROT?innerWidth:innerHeight;const R=document.documentElement;R.classList.toggle('rot',ROT);R.classList.toggle('pt',VW<=760&&VW<VH);R.classList.toggle('nw',VW<=900);R.classList.toggle('sh',VH<=480);R.classList.toggle('xs',VH<=350);R.style.setProperty('--vw',VW/100+'px');R.style.setProperty('--vh',VH/100+'px');const w=VW,h=VH;ren.setSize(w,h,false);cam.aspect=w/h;cam.fov=w<h?78:65;cam.updateProjectionMatrix();}
addEventListener('resize',resize);resize();

// ---- 맵: 상자를 모아 한 번에 그림 (윗면은 블록 돌기) ----
const solids=[],movers=[],pads=[],lava=[],packs=[];
const topG={p:[],n:[],u:[],c:[]},sideG={p:[],n:[],u:[],c:[]};
function quad(g,a,b,c,d,n,uw,uh,col){for(const [v,s,t] of [[a,0,0],[b,uw,0],[c,uw,uh],[a,0,0],[c,uw,uh],[d,0,uh]]){g.p.push(...v);g.n.push(...n);g.u.push(s,t);g.c.push(col.r,col.g,col.b);}}
function boxQuads(x,y,z,w,h,d,color,T1,S1){const c=new T.Color(color),X=x-w/2,X2=x+w/2,Y=y,Y2=y+h,Z=z-d/2,Z2=z+d/2;
  quad(T1,[X,Y2,Z2],[X2,Y2,Z2],[X2,Y2,Z],[X,Y2,Z],[0,1,0],w/2,d/2,c);
  quad(S1,[X,Y,Z2],[X2,Y,Z2],[X2,Y2,Z2],[X,Y2,Z2],[0,0,1],w/4,h/4,c);quad(S1,[X2,Y,Z],[X,Y,Z],[X,Y2,Z],[X2,Y2,Z],[0,0,-1],w/4,h/4,c);
  quad(S1,[X2,Y,Z2],[X2,Y,Z],[X2,Y2,Z],[X2,Y2,Z2],[1,0,0],d/4,h/4,c);quad(S1,[X,Y,Z],[X,Y,Z2],[X,Y2,Z2],[X,Y2,Z],[-1,0,0],d/4,h/4,c);
  quad(S1,[X,Y,Z],[X2,Y,Z],[X2,Y,Z2],[X,Y,Z2],[0,-1,0],w/4,d/4,c);}
// x,z 가운데 / y 바닥
function box(x,y,z,w,h,d,color,ghost){boxQuads(x,y,z,w,h,d,color,topG,sideG);if(!ghost){const s={x0:x-w/2,x1:x+w/2,y0:y,y1:y+h,z0:z-d/2,z1:z+d/2,dx:0,dy:0,dz:0};solids.push(s);return s;}}
// 부서지는 상자: 약 4칸 크기 조각으로 나눠 둠
const BR=[],DEAD=[];
function bx(x,y,z,w,h,d,color){const a=Math.max(1,Math.round(w/4.5)),b=Math.max(1,Math.round(h/4.5)),c=Math.max(1,Math.round(d/4.5)),W=w/a,Hh=h/b,D=d/c;
  for(let i=0;i<a;i++)for(let j=0;j<b;j++)for(let k=0;k<c;k++){const X=x-w/2+W*(i+.5),Y=y+Hh*j,Z=z-d/2+D*(k+.5),s={x0:X-W/2,x1:X+W/2,y0:Y,y1:Y+Hh,z0:Z-D/2,z1:Z+D/2,dx:0,dy:0,dz:0,c:color,i:BR.length,br:1};solids.push(s);BR.push(s);}}
const gUnit=new T.BoxGeometry(1,1,1);
function canvasTex(n,f){const c=document.createElement('canvas');c.width=c.height=n;f(c.getContext('2d'),n);const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8;t.colorSpace=T.SRGBColorSpace;return t;}
const studT=canvasTex(128,x=>{x.fillStyle='#f4f4f4';x.fillRect(0,0,128,128);for(let i=0;i<260;i++){x.fillStyle=`rgba(${i%2?'0,0,0':'255,255,255'},${rnd(.02,.07)})`;x.fillRect(rnd(0,128),rnd(0,128),rnd(1,5),rnd(1,5));}});
const sideT=canvasTex(128,x=>{x.fillStyle='#fff';x.fillRect(0,0,128,128);for(let i=0;i<120;i++){x.fillStyle=`rgba(0,0,0,${rnd(.01,.04)})`;x.fillRect(rnd(0,128),rnd(0,128),rnd(1,6),rnd(1,3));}});
const matTop=new T.MeshLambertMaterial({map:studT,vertexColors:true}),matSide=new T.MeshLambertMaterial({map:sideT,vertexColors:true});
function geo(g){const b=new T.BufferGeometry();b.setAttribute('position',new T.Float32BufferAttribute(g.p,3));b.setAttribute('normal',new T.Float32BufferAttribute(g.n,3));b.setAttribute('uv',new T.Float32BufferAttribute(g.u,2));b.setAttribute('color',new T.Float32BufferAttribute(g.c,3));return b;}
function tree(x,z,y=0,s=1){bx(x,y,z,1.6*s,5*s,1.6*s,'#8a5a34');bx(x,y+5*s,z,7*s,3*s,7*s,'#2f9e44');bx(x,y+8*s,z,4.6*s,2.4*s,4.6*s,'#46b957');}
function mover(ax,ay,az,bx,by,bz,w,d,per,color){const a={p:[],n:[],u:[],c:[]},b={p:[],n:[],u:[],c:[]};boxQuads(0,0,0,w,1.2,d,color,a,b);const g=new T.Group(),m1=new T.Mesh(geo(a),matTop),m2=new T.Mesh(geo(b),matSide);for(const m of[m1,m2]){m.castShadow=m.receiveShadow=true;g.add(m);}scene.add(g);
  const s={dx:0,dy:0,dz:0,mv:1};solids.push(s);movers.push({g,s,a:V(ax,ay,az),b:V(bx,by,bz),w,d,per,p:V(ax,ay,az)});}
function pad(x,y,z,pow){const m=new T.Mesh(new T.CylinderGeometry(2.4,2.4,.35,24),new T.MeshBasicMaterial({color:'#2ee6ff'}));m.position.set(x,y+.18,z);scene.add(m);const r=new T.Mesh(new T.TorusGeometry(2.6,.22,8,28),new T.MeshLambertMaterial({color:'#fff'}));r.rotation.x=Math.PI/2;r.position.set(x,y+.2,z);scene.add(r);pads.push({x,y,z,pow,m});}
const HALF=132;
const inv=(x,y,z,W,h,d)=>solids.push({x0:x-W/2,x1:x+W/2,y0:y,y1:y+h,z0:z-d/2,z1:z+d/2,dx:0,dy:0,dz:0});
const mark=(x,z,W,d,c='#e9e7e2',y=.09)=>boxQuads(x,y,z,W,.03,d,c,topG,sideG);
// 건물: 층마다 벽 - 창문 띠 - 벽, 속은 비어 있고 전부 부서짐
function bld(x,z,W,D,fl,c,o={}){const H=o.fh||7,cc=new T.Color(c),dk='#'+cc.clone().multiplyScalar(.82).getHexString();for(let f=0;f<fl;f++){const y=.12+f*H;
    for(const s of[-1,1])for(const ax of[0,1]){const L=ax?D-2.4:W,n=Math.max(2,Math.round(L/5.6)),q=L/n;for(let i=0;i<n;i++){const t=-L/2+q*(i+.5),px=ax?x+s*(W/2-.6):x+t,pz=ax?z+t:z+s*(D/2-.6),a=ax?1.2:q,b=ax?q:1.2,door=f===0&&!ax&&Math.abs(t)<q*.75&&(o.back||s===(z>0?-1:1));
      if(door){bx(px,y+H-1.6,pz,a,1.6,b,dk);continue;}bx(px,y,pz,a,2.3,b,f===0?dk:c);bx(px,y+2.3,pz,ax?.7:q*.98,H-3.9,ax?q*.98:.7,(i+f)%7===5?'#dfeef5':'#a8cfe4');bx(px,y+H-1.6,pz,a,1.6,b,c);}}
    bx(x,y+H-.5,z,W-2.4,.5,D-2.4,f===fl-1?'#c9c8c6':'#b9b4ad');}
  const T0=.12+fl*H;for(const s of[-1,1]){bx(x,T0,z+s*(D/2-.6),W,1.2,1.2,dk);bx(x+s*(W/2-.6),T0,z,1.2,1.2,D-2.4,dk);}return T0;}
function lamp(x,z,dx){bx(x,.1,z,.7,11,.7,'#3a3d45');bx(x+dx*1.6,11.1,z,4,.5,.9,'#3a3d45');bx(x+dx*2.8,10.7,z,1.6,.4,.8,'#fff3c4');}
function carP(x,z,c,rot){const L=8.5,W=4;bx(x,.7,z,rot?L:W,1.7,rot?W:L,c);bx(x,2.4,z,rot?4.4:3.6,1.5,rot?3.6:4.4,'#bfd9e6');for(const s of[-1,1])for(const t of[-1,1])box(rot?x+t*2.7:x+s*1.7,.05,rot?z+s*1.7:z+t*2.7,rot?1.7:.6,1.5,rot?.6:1.7,'#17181b',true);}
const FOUNT={up(){}};const TOWER={x:24,z:-62},TRAIN={z:-108,x:-400,t:9,on:false,hit:new Set()};
(function build(){
  box(0,-6,0,HALF*2,6,HALF*2,'#a7a5a2');inv(0,-1,0,HALF*2,1.08,HALF*2);
  const road=(x,z,W,d,y=.08)=>box(x,0,z,W,y,d,'#25262b',true);
  // 공원을 도는 순환 도로 + 사방으로 뻗는 길
  for(const s of[-1,1]){road(0,s*38,90,14);road(s*38,0,14,62,.081);road(s*88,0,86,14,.082);road(0,s*(s<0?72:88),14,s<0?54:86,.082);road(0,s*83,250,12,.079);}
  for(const s of[-1,1]){for(const k of[-1,1]){mark(k*26,s*44.6,37,.45);mark(k*26,s*31.4,24,.45);mark(s*44.6,k*26,.45,37);mark(s*31.4,k*22,.45,18);mark(s*88,k*6.5,84,.45);mark(k*6.5,s*62,.45,30);}
    for(let q=-4;q<=4;q++){mark(q*8.6,s*38,4,.4);mark(s*38,q*6.4,.4,3.6);}for(let q=0;q<10;q++)mark(s*(50+q*8),0,4,.4);for(let q=0;q<4;q++)mark(0,s*(50+q*8),.4,4);for(let q=-14;q<=14;q++)mark(q*8.6,s*83,4,.35);
    for(let q=0;q<6;q++){mark(-6+q*2.4,s*29.6,1.3,2.8);mark(s*29.6,-6+q*2.4,2.8,1.3);mark(-6+q*2.4,s*47.4,1.3,3.2);mark(s*47.4,-6+q*2.4,3.2,1.3);}}
  // ===== 만남의 공원 =====
  box(0,0,0,57,.14,57,'#c7bfb2');for(const s of[-1,1])for(const t of[-1,1]){box(s*17.5,.1,t*17.5,19,.22,19,'#7fae6a');for(const[a,b,W,d]of[[17.5,8.2,19,.8],[8.2,17.5,.8,19]]){box(s*a,.1,t*b,W,.6,d,'#d9d3c8');}
    tree(s*22,t*22,.3,1);tree(s*13,t*23.5,.3,.75);tree(s*23.5,t*12.5,.3,.75);
    for(let q=0;q<9;q++)box(s*(10.5+q*1.7),.3,t*10.3,1.1,.9,1.1,['#ff7a9a','#ffd24a','#f4f0ff','#ff9f5a'][q%4],true);for(let q=0;q<8;q++)box(s*10.3,.3,t*(12.2+q*1.7),1.1,.9,1.1,['#ffd24a','#ff7a9a','#ff9f5a','#f4f0ff'][q%4],true);
    // 벤치
    for(const[a,b,W,d]of[[17,6.2,6,1.6],[6.2,17,1.6,6]]){bx(s*a,.14,t*b,W,1.3,d,'#9a6b42');}
    // 공원 가로등
    bx(s*8,.14,t*8,.5,8,.5,'#3a3d45');bx(s*8,8.1,t*8,1.5,1.5,1.5,'#fff3c4');}
  for(let q=0;q<4;q++)box(0,.1,0,19-q*1.2,.06+q*.02,19-q*1.2,q%2?'#b7ada0':'#d6cfc4');
  // 분수
  {const st=new T.MeshLambertMaterial({color:'#e4e0d8'}),wa=new T.MeshLambertMaterial({color:'#7fc8e6',transparent:true,opacity:.85}),C=(r1,r2,h,y,m)=>{const o=new T.Mesh(new T.CylinderGeometry(r1,r2,h,28),m);o.position.set(0,y,0);o.castShadow=o.receiveShadow=true;scene.add(o);return o;};
   C(6.6,6.9,1.5,.9,st);C(6,6,.1,1.62,wa);C(1,1.4,3.4,3,st);C(3,1.2,.9,4.6,st);C(2.6,2.6,.1,5.02,wa);C(.4,.6,2,6,st);inv(0,0,0,9.6,1.65,13);inv(0,0,0,13,1.65,9.6);inv(0,1.6,0,3,3.5,3);
   const N=TOUCH?40:90,dr=new T.InstancedMesh(new T.BoxGeometry(.22,.4,.22),new T.MeshBasicMaterial({color:'#dff4ff',transparent:true,opacity:.85}),N),m4=new T.Matrix4();dr.frustumCulled=false;scene.add(dr);FOUNT.up=()=>{for(let i=0;i<N;i++){const k=(worldT*.75+i*.618)%1,a=i*2.399,low=i%2,r=low?2.4+k*2.8:k*2.3,y=low?5+k*2.4-k*k*6:7+k*3.4-k*k*5.3;m4.makeTranslation(Math.cos(a)*r,y,Math.sin(a)*r);dr.setMatrixAt(i,m4);}dr.instanceMatrix.needsUpdate=true;};}
  // 정자
  for(const s of[-1,1])for(const t of[-1,1])bx(-17.5+s*3.6,.3,17.5+t*3.6,.9,6,.9,'#b5472f');bx(-17.5,6.3,17.5,10.5,.9,10.5,'#3f5a52');bx(-17.5,7.2,17.5,7,1,7,'#4d6e63');bx(-17.5,8.2,17.5,3.4,1,3.4,'#5b8274');box(-17.5,.3,17.5,9,.5,9,'#c79a63');
  // 놀이터: 미끄럼틀 겸 계단
  for(let q=0;q<4;q++)bx(14+q*2,.3,17,2,1.2+q*1.3,4,['#ffd24a','#ff7a5a','#5ab4ff','#7fd08a'][q]);bx(22.4,.3,17,3,5.6,4,'#5ab4ff');
  // 입구 문 + 이름판
  const sg=document.createElement('canvas');sg.width=512;sg.height=112;const sx=sg.getContext('2d');sx.fillStyle='#2f5d46';sx.fillRect(0,0,512,112);sx.strokeStyle='#f2e6c8';sx.lineWidth=8;sx.strokeRect(8,8,496,96);sx.fillStyle='#fff8e4';sx.font='900 66px "Gothic A1","Apple SD Gothic Neo","Noto Sans KR",sans-serif';sx.textAlign='center';sx.textBaseline='middle';sx.fillText('만남의 공원',256,60);const stx=new T.CanvasTexture(sg);stx.colorSpace=T.SRGBColorSpace;
  for(const s of[-1,1]){for(const k of[-1,1])box(k*7.6,0,s*27.6,1.6,9.6,1.6,'#d9d3c8');box(0,9.6,s*27.6,18,.9,2,'#3f5a52');box(0,7,s*27.6,13.4,2.6,.5,'#2f5d46');for(const k of[-1,1]){const m=new T.Mesh(new T.PlaneGeometry(12.8,2.5),new T.MeshBasicMaterial({map:stx}));m.position.set(0,8.3,s*27.6+k*.28);m.rotation.y=k>0?0:Math.PI;scene.add(m);}}
  for(const s of[-1,1])for(const k of[-1,1]){box(s*18.5,.1,k*27.9,20,1.7,.8,'#6f9c5c');box(s*27.9,.1,k*18.5,.8,1.7,20,'#6f9c5c');}
  // ===== 건물 =====
  const L1='#8d86c6',P1='#e39aa5',C1='#d8ccb6',B1='#a9bccd',W1='#c4cfdb',G1='#b9c7b4';
  bld(24,-62,18,18,5,W1,{fh:6.6,back:1});bld(52,-62,18,18,5,W1,{fh:6.6,back:1});bx(38,20,-62,10,1,6,'#9aa3ad');
  const ring=[[12,-8],[12,0],[12,8],[8,12],[0,12],[-8,12],[-12,8],[-12,0],[-12,-8],[-8,-12],[0,-12],[8,-12]];for(let i=0;i<13;i++){const[a,b]=ring[i%12];bx(24+a,3.6+i*2.35,-62+b,5,.8,5,'#6d7480');}
  bld(-28,-61,30,20,3,L1);bld(-64,-61,24,20,2,P1);bld(-104,-61,30,20,3,B1);bld(88,-61,28,20,2,L1);bld(117,-61,18,20,4,C1);
  bld(62,-22,26,18,2,P1,{back:1});bld(102,-24,30,20,3,G1);bld(-62,-22,24,18,3,W1);bld(-102,-23,30,20,2,L1);
  bld(62,21,26,16,1,'#e9e6e1',{fh:8,back:1});bx(62,8.6,12.6,20,2.4,.8,'#d8352e');bld(104,22,30,18,2,P1);bld(-62,22,26,18,2,C1);bld(-104,23,28,20,4,B1);
  bld(-30,61,28,20,2,B1,{back:1});bld(-66,61,26,20,3,P1);bld(-106,61,26,20,2,G1);bld(28,61,24,20,3,L1);bld(62,61,26,20,2,W1);bld(104,61,32,20,3,C1);
  bld(-104,108,34,24,2,L1);bld(-62,108,26,24,3,W1);bld(-28,108,22,24,1,P1,{fh:9});bld(30,108,26,24,2,G1);bld(68,108,26,24,4,B1);bld(108,108,30,24,2,P1);
  // 역과 선로
  box(0,0,TRAIN.z,HALF*2,.1,12,'#6f6a63');for(const s of[-1,1])box(0,.1,TRAIN.z+s*2.6,HALF*2,.35,.5,'#3f4147',true);for(let i=-32;i<=32;i++)mark(i*4,TRAIN.z,1.4,8,'#4c3b2c',.11);
  box(0,0,-98,84,1.5,7,'#cfcbc4');mark(0,-101.1,84,.6,'#f0c419',1.51);for(const x of[-34,-12,12,34])bx(x,1.5,-97,1,8,1,'#d8352e');bx(0,9.5,-97.5,80,.7,7,'#e9e6e1');for(const x of[-23,23])bx(x,1.5,-96.4,7,1.5,1.8,'#9a6b42');
  // 거리 소품
  for(const s of[-1,1]){for(const z of[-58,58])lamp(s*9,z,-s);for(const x of[60,100]){bx(s*x,.1,9,.7,11,.7,'#3a3d45');bx(s*x,11.1,7.4,.9,.5,4,'#3a3d45');}for(const t of[-1,1]){bx(s*47,.1,t*47,.7,11,.7,'#3a3d45');bx(s*45.4,11.1,t*47,4,.5,.9,'#3a3d45');}}
  for(const[x,z,c]of[[10.5,50,'#c8372e'],[-10.5,-50,'#e8e6e2'],[50,10.4,'#3566b0'],[-50,-10.4,'#c8372e'],[25.5,29.9,'#3566b0']])bx(x,.1,z,3,6.5,2.4,c);
  carP(-4,-54,'#c8372e');carP(4,66,'#e4e2de');carP(-20,41.5,'#3566b0',1);carP(18,-34.5,'#e2b01f',1);carP(-70,-3.6,'#3c3f47',1);carP(80,3.6,'#c8372e',1);carP(41.5,14,'#8d86c6');carP(-34.6,-12,'#e4e2de');carP(-80,85.8,'#e2b01f',1);carP(84,-80.2,'#3566b0',1);
  for(const[x,z]of[[-46,12],[46,-12],[82,12],[-82,-12],[-84,40],[84,40],[-46,72],[46,72],[-84,-42],[78,-42]])tree(x,z,0,.85);
  // 바깥 벽 (안 부서짐) — 선로 쪽은 터널
  {const H1=HALF-1,tz=TRAIN.z;for(const s of[-1,1]){box(0,0,s*H1,HALF*2,20,2,'#a09fa3');box(s*H1,0,(tz+7+HALF)/2,2,20,HALF-tz-7,'#a09fa3');box(s*H1,0,(tz-7-HALF)/2,2,20,HALF+tz-7,'#a09fa3');box(s*H1,12,tz,2,8,14,'#a09fa3');box(s*(HALF+.6),0,tz,.4,12,13,'#050506',true);inv(s*(HALF+.2),0,tz,1,14,14);}}
  const m1=new T.Mesh(geo(topG),matTop),m2=new T.Mesh(geo(sideG),matSide);for(const m of[m1,m2]){m.castShadow=m.receiveShadow=true;scene.add(m);}
  // 먼 산
  for(let i=0;i<26;i++){const a=i/26*6.283,r=rnd(360,420),m=new T.Mesh(new T.ConeGeometry(rnd(45,85),rnd(38,i%6===0?120:75),5),new T.MeshBasicMaterial({color:i%2?'#a59b96':'#b3a69c',fog:false}));m.position.set(Math.cos(a)*r,4,Math.sin(a)*r);m.rotation.y=rnd(0,3);scene.add(m);}
  const gr=new T.Mesh(new T.CircleGeometry(520,40),new T.MeshBasicMaterial({color:'#9c958f'}));gr.rotation.x=-Math.PI/2;gr.position.y=-7;scene.add(gr);
  // 도심 바깥 빌딩 (배경)
  const og=new T.InstancedMesh(new T.BoxGeometry(1,1,1),new T.MeshLambertMaterial({color:'#fff'}),40),m4=new T.Matrix4();for(let i=0;i<40;i++){const a=i/40*6.283+rnd(-.05,.05),r=rnd(200,275),h=rnd(34,86);m4.makeScale(rnd(16,30),h,rnd(16,30)).setPosition(Math.cos(a)*r,h/2-6,Math.sin(a)*r);og.setMatrixAt(i,m4);og.setColorAt(i,new T.Color(pick(['#b7b3b6','#a6a3b8','#c9b0ae','#aeb8c0'])));}scene.add(og);
  // 열차
  const g=new T.Group(),L=c=>new T.MeshLambertMaterial({color:c}),A=(m,x,y,z,a,b,c)=>{const o=new T.Mesh(gUnit,m);o.position.set(x,y,z);o.scale.set(a,b,c);o.castShadow=true;g.add(o);};
  for(let i=0;i<4;i++){const x=-i*31;A(L('#dfe3e6'),x,5.4,0,30,8.4,8);A(L('#e2b01f'),x,3.2,0,30.1,1.5,8.1);for(let k=-3;k<=3;k++)A(L(k%3?'#33424d':'#aab2b8'),x+k*4,6.4,0,2.8,k%3?2.6:5.4,8.15);A(L('#26282c'),x,.9,0,27,1,6.4);}
  A(L('#e2b01f'),15.1,5,0,.5,7,7.6);A(L('#1c2429'),15.4,7,0,.3,2.8,6.4);for(const s of[-1,1])A(new T.MeshBasicMaterial({color:'#fffbe0'}),15.5,3.2,s*2.6,.3,1,1.2);g.visible=false;scene.add(g);TRAIN.g=g;
  // 회복 꾸러미 + 왕관
  const cross=()=>{const g=new T.Group(),m=new T.MeshLambertMaterial({color:'#fff'}),r=new T.MeshBasicMaterial({color:'#e8322c'});g.add(new T.Mesh(new T.BoxGeometry(2,2,2),m));for(const[W,h]of[[1.4,.45],[.45,1.4]])for(const d of[0,1])g.add(new T.Mesh(d?new T.BoxGeometry(2.05,h,W):new T.BoxGeometry(W,h,2.05),r));return g;};
  for(const[x,y,z]of[[-17.5,.8,17.5],[17.5,.3,-17.5],[-28,.2,-61],[-64,14.2,-61],[52,33.2,-62],[62,.2,21],[-104,.2,23],[28,.2,61],[104,.2,61],[-23,1.5,-98],[-62,.2,108],[102,.2,-24]]){const g=cross();g.position.set(x,y+1.6,z);g.traverse(o=>o.castShadow=true);scene.add(g);packs.push({x,y,z,g,cd:0,k:'hp'});}
  const c=new T.Group(),gm=new T.MeshStandardMaterial({color:'#ffc400',metalness:.5,roughness:.3});c.add(new T.Mesh(new T.CylinderGeometry(1.3,1.1,.8,12,1,true),gm));gm.side=T.DoubleSide;for(let i=0;i<6;i++){const s=new T.Mesh(new T.ConeGeometry(.38,1.2,6),gm);s.position.set(Math.cos(i*1.047)*1.2,.9,Math.sin(i*1.047)*1.2);c.add(s);}
  c.scale.setScalar(1.3);c.position.set(24,35.2,-62);scene.add(c);packs.push({x:24,y:33.1,z:-62,g:c,cd:0,k:'crown'});
})();
// 열차: 20초마다 지나가며 치인 사람을 날림
function stepTrain(dt){const t=TRAIN;if(!t.on){t.t-=dt;if(t.t<=0){t.on=true;t.x=-240;t.hit.clear();t.g.visible=true;snd('train');}return;}t.x+=135*dt;t.g.position.set(t.x,0,t.z);if(t.x>350){t.on=false;t.g.visible=false;t.t=rnd(16,24);return;}
  for(const e of ents)if(e.alive&&!t.hit.has(e)&&Math.abs(e.p.z-t.z)<5&&e.p.y<9.4&&e.p.x<t.x+17&&e.p.x>t.x-110){t.hit.add(e);hurt(e,38,e.lastT>0?e.lastBy:e,{from:V(e.p.x-3,e.p.y,t.z),brk:1,rag:1.3,up:34});if(e.alive){e.push.set(86,0,e.p.z<t.z?-14:14);e.launch=1;}shake(e.p,1);}}
// 조각 그리기 + 빠른 충돌용 격자
const uG=new T.BoxGeometry(1,1,1);{const u=uG.attributes.uv;for(let i=8;i<12;i++)u.setXY(i,u.getX(i),u.getY(i));}
const mS2=new T.MeshLambertMaterial({map:sideT}),brM=new T.InstancedMesh(uG,[mS2,mS2,new T.MeshLambertMaterial({map:studT}),mS2,mS2,mS2],BR.length);brM.castShadow=brM.receiveShadow=true;brM.frustumCulled=false;scene.add(brM);
const _m=new T.Matrix4(),_q=new T.Quaternion();function setBr(s,k){_m.compose(V((s.x0+s.x1)/2,(s.y0+s.y1)/2,(s.z0+s.z1)/2),_q,V(s.x1-s.x0,s.y1-s.y0,s.z1-s.z0).multiplyScalar(Math.max(k,.0001)));brM.setMatrixAt(s.i,_m);brM.instanceMatrix.needsUpdate=true;}
for(const s of BR){setBr(s,1);brM.setColorAt(s.i,new T.Color(s.c));}
const GR=new Map(),mvS=solids.filter(s=>s.mv),gk=(i,j)=>i*4096+j;for(const s of solids)if(!s.mv)for(let i=Math.floor(s.x0/8);i<=Math.floor(s.x1/8);i++)for(let j=Math.floor(s.z0/8);j<=Math.floor(s.z1/8);j++){const k=gk(i,j);GR.has(k)?GR.get(k).push(s):GR.set(k,[s]);}
// 부수기: 반경 안의 조각이 날아가고 14초쯤 뒤 다시 생김
function smash(p,r){let n=0;const cap=TOUCH?10:24,seen=new Set();for(let gi=Math.floor((p.x-r)/8);gi<=Math.floor((p.x+r)/8);gi++)for(let gj=Math.floor((p.z-r)/8);gj<=Math.floor((p.z+r)/8);gj++)for(const s of GR.get(gk(gi,gj))||[]){if(!s.br||s.dead||seen.has(s))continue;seen.add(s);const x=p.x-clamp(p.x,s.x0,s.x1),y=p.y-clamp(p.y,s.y0,s.y1),z=p.z-clamp(p.z,s.z0,s.z1);if(x*x+y*y+z*z>r*r)continue;s.dead=true;DEAD.push({s,t:worldT+rnd(13,17),k:0});setBr(s,0);if(n++<cap)for(let i=0;i<2;i++)chunk(V((s.x0+s.x1)/2,(s.y0+s.y1)/2,(s.z0+s.z1)/2),s.c,p);}if(n)snd('crash');return n;}
function chunk(q,c,from){const m=new T.Mesh(gB,ml(c)),d=q.clone().sub(from).setY(0);if(d.lengthSq()<.1)d.set(rnd(-1,1),0,rnd(-1,1));d.normalize();const v=d.multiplyScalar(rnd(6,22)).add(V(rnd(-5,5),rnd(8,24),rnd(-5,5))),s=V(rnd(-9,9),rnd(-9,9),rnd(-9,9)),z=rnd(.7,1.9);m.position.copy(q).add(V(rnd(-1,1),rnd(-1,1),rnd(-1,1)));m.scale.set(z,z*rnd(.6,1),z);m.castShadow=!TOUCH;
  fx(m,rnd(2.2,3.6),(o,k,dt)=>{v.y-=62*dt;o.position.addScaledVector(v,dt);if(v.y<0){const f=floorAt(o.position.x,o.position.y,o.position.z);if(o.position.y<f+z/2&&f>-50){o.position.y=f+z/2;v.y*=-.3;v.x*=.6;v.z*=.6;s.multiplyScalar(.5);}}o.rotation.x+=s.x*dt;o.rotation.y+=s.y*dt;o.rotation.z+=s.z*dt;if(k>.85)o.scale.multiplyScalar(.86);});}
function rebuild(all){for(let i=DEAD.length-1;i>=0;i--){const d=DEAD[i],s=d.s;if(!all){if(worldT<d.t)continue;if(d.k===0&&ents.some(e=>e.alive&&e.p.x+1.3>s.x0&&e.p.x-1.3<s.x1&&e.p.z+1.3>s.z0&&e.p.z-1.3<s.z1&&e.p.y<s.y1+.3&&e.p.y+6>s.y0)){d.t=worldT+1;continue;}d.k+=.08;if(d.k<1){setBr(s,d.k);continue;}if(ents.some(e=>e.alive&&e.p.x+1>s.x0&&e.p.x-1<s.x1&&e.p.z+1>s.z0&&e.p.z-1<s.z1&&e.p.y<s.y1&&e.p.y+5.4>s.y0)){d.k=0;d.t=worldT+1;setBr(s,0);continue;}}setBr(s,1);s.dead=false;DEAD.splice(i,1);}}
function crater(p,r){const y=floorAt(p.x,p.y+1,p.z);if(y<-50)return;const g=new T.Group(),n=TOUCH?7:11,m=ml('#7a5a3c'),d=new T.Mesh(gS,mb('#3d2c1c'));d.scale.set(r*.75,.08,r*.75);d.position.y=.12;g.add(d);for(let i=0;i<n;i++){const a=i/n*6.283,o=new T.Mesh(gB,m);o.position.set(Math.cos(a)*r*.8,.1,Math.sin(a)*r*.8);o.scale.set(r*.42,rnd(.7,1.3),r*.34);o.rotation.set(0,-a,rnd(.3,.65),'YXZ');g.add(o);}g.position.set(p.x,y,p.z);fx(g,5,(o,k)=>{o.scale.y=k>.85?Math.max(.01,(1-k)/.15):Math.min(1,k*30);});}
// 집어 던지는 물건
const props=[];
function initProps(){for(const[x,z,k]of[[-10,10,"trash"],[10,-10,"trash"],[10,10,"trash"],[-10,-10,"trash"],[-15,17,"chair"],[-20,18,"chair"],[56,20,"chair"],[68,20,"chair"],[58,25,"chair"],[69,25,"chair"],[-22,-60,"chair"],[-34,-62,"chair"],[-12,52,"drum"],[12,-52,"drum"],[52,-10,"trash"],[-52,10,"trash"],[-26,-97,"trash"],[26,-97,"trash"],[84,-44,"drum"],[-84,44,"drum"],[-48,52,"trash"],[48,-48,"drum"],[90,10,"trash"],[-90,-10,"trash"],[-10,92,"drum"],[10,94,"trash"],[24,60,"chair"],[48,96,"drum"]]){const m=model(k,'',1);m.traverse(o=>{if(o.isMesh)o.castShadow=true;});scene.add(m);const y=Math.max(0,floorAt(x,3,z));props.push({x,y,z,k,m,cd:0,by:null});}}
function stepProps(dt){for(const p of props){if(p.by){if(!p.by.alive||p.by.hold!==p){p.by.hold=null;p.by=null;p.cd=4;continue;}p.m.position.set(p.by.p.x,p.by.p.y+7.9,p.by.p.z);p.m.rotation.y=p.by.yaw;}else if(p.cd>0){p.cd-=dt;p.m.visible=p.cd<=0;}else{p.m.visible=true;p.m.position.set(p.x,p.y+1.5,p.z);}}}
let worldT=0;
function stepWorld(dt){worldT+=dt;for(const m of movers){const u=.5-.5*Math.cos(worldT/m.per*6.283),n=m.a.clone().lerp(m.b,u),s=m.s;s.dx=n.x-m.p.x;s.dy=n.y-m.p.y;s.dz=n.z-m.p.z;m.p.copy(n);m.g.position.copy(n);s.x0=n.x-m.w/2;s.x1=n.x+m.w/2;s.y0=n.y;s.y1=n.y+1.2;s.z0=n.z-m.d/2;s.z1=n.z+m.d/2;}
  for(const p of pads)p.m.material.color.setHSL(.52,1,.55+.12*Math.sin(worldT*5));for(const l of lava)l.m.material.color.setHSL(.045+.02*Math.sin(worldT*2),1,.53);
  for(const p of packs){p.cd=Math.max(0,p.cd-dt);p.g.visible=p.cd<=0;p.g.rotation.y+=dt*1.6;p.g.position.y=p.y+2+Math.sin(worldT*2.4+p.x)*.25;}stepTrain(dt);FOUNT.up();if(DEAD.length)rebuild();stepProps(dt);}

// ---- 충돌 ----
const R0=1,H0=5.4;
function hitSolid(x,y,z,r,h){const t=s=>!s.dead&&x+r>s.x0&&x-r<s.x1&&z+r>s.z0&&z-r<s.z1&&y<s.y1-.001&&y+h>s.y0+.001;for(const s of mvS)if(t(s))return s;for(let i=Math.floor((x-r)/8);i<=Math.floor((x+r)/8);i++)for(let j=Math.floor((z-r)/8);j<=Math.floor((z+r)/8);j++){const L=GR.get(gk(i,j));if(L)for(const s of L)if(t(s))return s;}return null;}
function moveBody(e,dt){const p=e.p,v=e.v;
  if(e.on&&e.on.dx!=null){p.x+=e.on.dx;p.z+=e.on.dz;p.y+=e.on.dy;}
  const n=Math.max(1,Math.ceil(Math.max(Math.abs(v.x),Math.abs(v.y),Math.abs(v.z))*dt/.8)),h=dt/n;e.wall=false;const was=e.ground;e.ground=false;e.on=null;
  for(let i=0;i<n;i++){
    for(const ax of['x','z']){const o=p[ax];p[ax]+=v[ax]*h;const s=hitSolid(p.x,p.y,p.z,R0,H0);if(s){const up=s.y1-p.y;if((was||e.ground)&&up<=1.7&&!hitSolid(p.x,s.y1+.01,p.z,R0,H0)){p.y=s.y1+.005;e.ground=true;}else{p[ax]=o;e.wall=true;e.ws=s;if(e.slip>0||e.launch>0)v[ax]*=-.6;else v[ax]=0;}}}
    p.y+=v.y*h;const s=hitSolid(p.x,p.y,p.z,R0,H0);if(s){if(v.y<=0||p.y>s.y1-1){p.y=s.y1;e.ground=true;e.on=s;v.y=0;}else{p.y=s.y0-H0-.01;v.y=Math.min(0,v.y);}}
  }
  if(!e.ground&&was&&v.y<=0){const s=hitSolid(p.x,p.y-1.2,p.z,R0,1.2);if(s&&p.y-s.y1<1.2){p.y=s.y1;e.ground=true;e.on=s;v.y=0;}}}
const limb=(e,n,t,c='#ff2838')=>{e.gl={n,t,c,s:false};};
function floorAt(x,y,z){let b=-99;const L=GR.get(gk(Math.floor(x/8),Math.floor(z/8)));for(const A of[mvS,L||[]])for(const s of A)if(!s.dead&&x>s.x0&&x<s.x1&&z>s.z0&&z<s.z1&&s.y1<=y+2&&s.y1>b)b=s.y1;return b;}
function rayDist(o,d,max){let best=max;for(const s of solids){if(s.dead)continue;let t0=0,t1=best,ok=true;for(const[a,l,h]of[['x',s.x0,s.x1],['y',s.y0,s.y1],['z',s.z0,s.z1]]){if(Math.abs(d[a])<1e-6){if(o[a]<l||o[a]>h){ok=false;break;}}else{let q=(l-o[a])/d[a],w=(h-o[a])/d[a];if(q>w)[q,w]=[w,q];t0=Math.max(t0,q);t1=Math.min(t1,w);if(t0>t1){ok=false;break;}}}if(ok&&t0<best)best=t0;}return best;}

// ---- 아바타 ----
const BY={};for(const c of CHARS){BY[c.id]=c;const i=new Image();i.src=c.img;c.im=i;c.skin='#d9b48f';c.tex=null;}
function charTex(c){if(c.tex)return c.tex;const cv=document.createElement('canvas');cv.width=cv.height=160;const t=c.tex=new T.CanvasTexture(cv);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;const x=cv.getContext('2d',{willReadFrequently:true});
  const draw=()=>{x.drawImage(c.im,0,0,160,160);const d=x.getImageData(0,0,160,14).data;let r=0,g=0,b=0,n=d.length/4;for(let i=0;i<d.length;i+=4){r+=d[i];g+=d[i+1];b+=d[i+2];}c.skin=`rgb(${r/n|0},${g/n|0},${b/n|0})`;c.subs&&c.subs.forEach(f=>f(c.skin));t.needsUpdate=true;};
  c.subs=[];if(c.im.complete&&c.im.naturalWidth)draw();else c.im.onload=draw;return t;}
const BG=(w,h,d,oy=0)=>{const g=new T.BoxGeometry(w,h,d);g.translate(0,oy,0);return g;};
const gLeg=BG(.96,2,.96,-1),gArm=BG(.9,2.1,.9,-.85),gTor=BG(2,2,1),gHead=BG(2.1,2.1,2.1,1.05),gHand=BG(.92,.5,.92,-1.75);
function avatar(cid){const c=BY[cid],tex=charTex(c),g=new T.Group(),body=new T.Group();g.add(body);
  const base=new T.Color(c.color),L=x=>new T.MeshLambertMaterial({color:x});const mT=L(base),mA=L(base.clone().lerp(new T.Color('#fff'),.14)),mL=L(base.clone().lerp(new T.Color('#10131a'),.55)),mS=L(c.skin),mF=new T.MeshBasicMaterial({map:tex});c.subs.push(s=>mS.color.set(s));mS.color.set(c.skin);
  const M=(q,m,p,x,y,z)=>{const o=new T.Mesh(q,m);o.position.set(x,y,z);o.castShadow=true;p.add(o);return o;};
  const up=new T.Group();up.position.y=2;body.add(up);body.rotation.order='YXZ';up.rotation.order='YXZ';const tor=M(gTor,mT,up,0,1,0),head=M(gHead,[mS,mS,mS,mS,mF,mS],up,0,2.02,0),aR=M(gArm,mA,up,-1.46,1.85,0),aL=M(gArm,mA,up,1.46,1.85,0),lR=M(gLeg,mL,body,-.5,2,0),lL=M(gLeg,mL,body,.5,2,0);M(gHand,mS,aR,0,0,0);M(gHand,mS,aL,0,0,0);
  for(const[o,sz,oy]of[[aR,[1.12,2.5,1.12],-.92],[aL,[1.12,2.5,1.12],-.92],[lR,[1.14,2.2,1.14],-1],[lL,[1.14,2.2,1.14],-1]]){const q=new T.Mesh(gB,new T.MeshBasicMaterial({color:'#ff2030',transparent:true,opacity:.75}));q.scale.set(...sz);q.position.y=oy;q.visible=false;o.add(q);o.userData.gl=q;}const mats=[mT,mA,mL,mS];if(c.skill==='boseung'){const s=new T.Group();for(const[m,y,z,a,b,d]of[[L('#e9eef5'),0,2.5,.12,.34,4.2],[L('#2a1c24'),0,-.1,.26,.3,1.2],[L('#caa24a'),0,.55,.7,.7,.16]]){const o=new T.Mesh(gB,m);o.position.set(0,y,z);o.scale.set(a,b,d);o.castShadow=true;s.add(o);}s.position.set(0,-1.8,0);s.rotation.x=.35;aR.add(s);}for(const l of[lR,lL])l.rotation.order='YXZ';g.userData={body,up,tor,head,aR,aL,lR,lL,mats,mF};return g;}
function pose(e,dt){const a=e.m.userData,s=Math.hypot(e.v.x,e.v.z);e.ph=(e.ph||0)+dt*(4+s*.42);const w=e.ground?Math.min(1,s/12):0,sn=Math.sin(e.ph)*w*1.05,k=1-Math.exp(-dt*18);let AR=[-sn,0,-.05],AL=[sn,0,.05],LR=sn,LL=-sn,lean=w*.12,tz=0,by=Math.abs(Math.cos(e.ph))*w*.14,by2=0,spin=0;
  if(w<.05&&e.ground){AR[0]=AL[0]=Math.sin(worldT*2)*.04;}
  if(!e.ground){AR=[-2.7,0,-.25];AL=[-2.7,0,.25];LR=.35;LL=-.25;if(e.v.y<-12){AR[2]=-1.3;AL[2]=1.3;}}
  if(e.an){e.an.t+=dt;const u=e.an.t/e.an.d;if(u>=1)e.an=null;else{const n=e.an.n,q=Math.sin(Math.min(1,u*1.6)*Math.PI);
    if(n==='hitR'){AR=[-1.6-q*.5,q*.9,0];by2=q*.5;}if(n==='hitL'){AL=[-1.6-q*.5,-q*.9,0];by2=-q*.5;}if(n==='kick'){LR=-1.7*q;AR=[.6*q,0,-.6*q];AL=[.6*q,0,.6*q];lean=-.35*q;}
    if(n==='cast'){AR=[-1.57,0,.12];AL=[-1.57,0,-.12];}if(n==='side'){tz=.45*(e.sd||0)*Math.sin(u*3.14);AR=[.5,0,-.7];AL=[.5,0,.7];LR=.5;LL=-.7;}if(n==='back'){lean=-.45*Math.sin(u*3.14);AR=[-.8,0,-.4];AL=[-.8,0,.4];}if(n==='rush'){lean=.55;AR=[-1.9,0,0];AL=[.9,0,.2];}if(n==='climb'){AR=[-2.6-Math.sin(u*12)*.5,0,0];AL=[-2.6+Math.sin(u*12)*.5,0,0];LR=-.9+Math.sin(u*12)*.6;LL=-.9-Math.sin(u*12)*.6;lean=.1;}if(n==='upper'){AR=[-1-2.1*Math.min(1,u*3),0,0];AL=[.5,0,.3];lean=-.25;by2=u*1.2;}if(n==='down'){AR=AL=[u<.25?-3.1:-.7,0,0];lean=u<.25?-.3:.8;LR=LL=-.5;}if(n==='throw'){AR=[u<.35?-3:-3+(u-.35)*3.4,0,0];}if(n==='slam'){AR=AL=[u<.45?-3.1:-.9,0,0];lean=u<.45?-.2:.6;}if(n==='spin'){spin=u*Math.PI*4;AR=[-1.57,0,-1.4];AL=[-1.57,0,1.4];}if(n==='roll'){a.body.rotation.x=0;lean=u*6.283;LR=LL=-1.6;AR=[-1.2,0,0];AL=[-1.2,0,0];}if(n==='up'){AR=[-3,0,-.3];AL=[-3,0,.3];}}}
  else if(e.dance){const t=worldT*7;AR=[-1.6+Math.sin(t)*1.2,0,-.4];AL=[-1.6-Math.sin(t)*1.2,0,.4];LR=Math.sin(t)*.5;LL=-LR;by=Math.abs(Math.sin(t))*.5;spin=Math.sin(t*.5)*.7;}
  if(e.hold){AR=[-2.95,0,-.1];AL=[-2.95,0,.1];}if(e.block){AR=[-1.9,.75,0];AL=[-1.9,-.75,0];lean=.12;}if(e.flT>0){const q=e.flT/.26;lean-=.5*q;by2+=(e.fls||1)*.55*q;tz+=(e.fls||1)*.28*q;}if(e.slip>0){lean=-1.5;AR=[-3,0,-.6];AL=[-3,0,.6];}
  const roll=e.an&&e.an.n==='roll',L=(o,r)=>{o.rotation.x+=(r[0]-o.rotation.x)*k;o.rotation.y+=(r[1]-o.rotation.y)*k;o.rotation.z+=(r[2]-o.rotation.z)*k;};L(a.aR,AR);L(a.aL,AL);a.lR.rotation.x+=(LR-a.lR.rotation.x)*k;a.lL.rotation.x+=(LL-a.lL.rotation.x)*k;
  if(roll){a.body.rotation.x=lean;a.body.position.set(0,2.6-2.6*Math.cos(lean),-2.6*Math.sin(lean));}else{a.body.rotation.x=Math.abs(a.body.rotation.x)>2?0:a.body.rotation.x+(lean-a.body.rotation.x)*k;a.body.position.set(0,e.slip>0&&e.down?.55:by,0);}
  a.body.rotation.y=spin+by2;if(e.slip>0&&!e.ground)a.body.rotation.z+=dt*8*(e.fls||1);else{const z=a.body.rotation.z;a.body.rotation.z=Math.atan2(Math.sin(z),Math.cos(z));a.body.rotation.z+=(tz-a.body.rotation.z)*k;}
  for(const n of['aR','aL','lR','lL']){const g=a[n].userData.gl,on=e.gl&&e.gl.n===n&&e.gl.t>0;g.visible=!!on;if(on){g.material.color.set(e.gl.c);g.material.opacity=Math.min(.8,e.gl.t*8);if(e.gl.s=!e.gl.s){const m=new T.Mesh(gB,mb(e.gl.c,.4));g.updateWorldMatrix(true,false);g.matrixWorld.decompose(m.position,m.quaternion,m.scale);fx(m,.16,(o,q)=>o.material.opacity=.4*(1-q));}}}if(e.gl)e.gl.t-=dt;}
