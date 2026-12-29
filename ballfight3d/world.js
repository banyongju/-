// 아리스 시네니건 — 장면, 맵, 충돌, 아바타
const T=THREE,V=(x,y,z)=>new T.Vector3(x,y,z),rnd=(a,b)=>a+Math.random()*(b-a),clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),pick=a=>a[Math.floor(Math.random()*a.length)];
const TOUCH=matchMedia('(pointer:coarse)').matches;if(TOUCH)document.body.classList.add('touch');
const view=document.getElementById('view');
const ren=new T.WebGLRenderer({antialias:!TOUCH,powerPreference:'high-performance'});
ren.setPixelRatio(Math.min(devicePixelRatio,TOUCH?1.5:2));ren.shadowMap.enabled=true;ren.shadowMap.type=T.PCFSoftShadowMap;view.appendChild(ren.domElement);
const scene=new T.Scene();scene.background=new T.Color('#7cc6f2');scene.fog=new T.Fog('#a9dbf7',120,330);
const cam=new T.PerspectiveCamera(65,1,.3,600);
scene.add(new T.HemisphereLight('#ffffff','#8aa27a',1.9));
const sun=new T.DirectionalLight('#fff3d6',2.4);sun.castShadow=true;sun.shadow.mapSize.set(TOUCH?1024:2048,TOUCH?1024:2048);
Object.assign(sun.shadow.camera,{left:-55,right:55,top:55,bottom:-55,near:10,far:220});sun.shadow.bias=-.0006;sun.shadow.normalBias=.05;scene.add(sun,sun.target);
function resize(){const w=innerWidth,h=innerHeight;ren.setSize(w,h,false);cam.aspect=w/h;cam.fov=w<h?78:65;cam.updateProjectionMatrix();}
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
function canvasTex(n,f){const c=document.createElement('canvas');c.width=c.height=n;f(c.getContext('2d'),n);const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8;t.colorSpace=T.SRGBColorSpace;return t;}
const studT=canvasTex(128,(x)=>{x.fillStyle='#f0f0f0';x.fillRect(0,0,128,128);x.fillStyle='rgba(0,0,0,.2)';x.beginPath();x.arc(67,69,39,0,7);x.fill();x.fillStyle='#fff';x.beginPath();x.arc(64,64,38,0,7);x.fill();x.fillStyle='#f3f3f3';x.beginPath();x.arc(65,65,34,0,7);x.fill();});
const sideT=canvasTex(128,(x)=>{x.fillStyle='#fff';x.fillRect(0,0,128,128);x.strokeStyle='rgba(0,0,0,.13)';x.lineWidth=3;x.strokeRect(0,0,128,128);});
const matTop=new T.MeshLambertMaterial({map:studT,vertexColors:true}),matSide=new T.MeshLambertMaterial({map:sideT,vertexColors:true});
function geo(g){const b=new T.BufferGeometry();b.setAttribute('position',new T.Float32BufferAttribute(g.p,3));b.setAttribute('normal',new T.Float32BufferAttribute(g.n,3));b.setAttribute('uv',new T.Float32BufferAttribute(g.u,2));b.setAttribute('color',new T.Float32BufferAttribute(g.c,3));return b;}
function tree(x,z,y=0,s=1){bx(x,y,z,1.6*s,5*s,1.6*s,'#8a5a34');bx(x,y+5*s,z,7*s,3*s,7*s,'#2f9e44');bx(x,y+8*s,z,4.6*s,2.4*s,4.6*s,'#46b957');}
function mover(ax,ay,az,bx,by,bz,w,d,per,color){const a={p:[],n:[],u:[],c:[]},b={p:[],n:[],u:[],c:[]};boxQuads(0,0,0,w,1.2,d,color,a,b);const g=new T.Group(),m1=new T.Mesh(geo(a),matTop),m2=new T.Mesh(geo(b),matSide);for(const m of[m1,m2]){m.castShadow=m.receiveShadow=true;g.add(m);}scene.add(g);
  const s={dx:0,dy:0,dz:0,mv:1};solids.push(s);movers.push({g,s,a:V(ax,ay,az),b:V(bx,by,bz),w,d,per,p:V(ax,ay,az)});}
function pad(x,y,z,pow){const m=new T.Mesh(new T.CylinderGeometry(2.4,2.4,.35,24),new T.MeshBasicMaterial({color:'#2ee6ff'}));m.position.set(x,y+.18,z);scene.add(m);const r=new T.Mesh(new T.TorusGeometry(2.6,.22,8,28),new T.MeshLambertMaterial({color:'#fff'}));r.rotation.x=Math.PI/2;r.position.set(x,y+.2,z);scene.add(r);pads.push({x,y,z,pow,m});}
const HALF=76;
(function build(){
  box(0,-6,0,HALF*2,6,HALF*2,'#5cc04f');box(0,-12,0,HALF*2-14,6,HALF*2-14,'#8d6239');box(0,-20,0,HALF*2-44,8,HALF*2-44,'#75502d');
  // 길
  box(0,0,0,12,.12,HALF*2,'#c9ced6');box(0,0,-44,HALF*2,.1,10,'#c9ced6');box(0,0,44,HALF*2,.1,10,'#c9ced6');
  // 가운데 탑 + 나선 발판
  box(0,0,0,30,2,30,'#f1f3f5');for(const s of[-1,1]){box(0,0,s*16,10,1,2,'#dfe3e8');box(s*16,0,0,2,1,10,'#dfe3e8');}
  for(let i=0;i<10;i++)bx(0,2+i*3,0,12,3,12,i%3===2?'#ffffff':'#e8322c');
  const ring=[[9,-6],[9,0],[9,6],[6,9],[0,9],[-6,9],[-9,6],[-9,0],[-9,-6],[-6,-9],[0,-9],[6,-9]],cs=['#ffd21f','#0a7be0','#ff8a1f','#25c05a'];
  for(let i=0;i<15;i++){const[a,b]=ring[i%12];bx(a,3.5+i*1.95,b,4.6,1,4.6,cs[i%4]);}
  box(0,32,0,18,1.2,18,'#ffd21f');for(const[a,b]of[[-8,-8],[8,-8],[-8,8],[8,8]])box(a,33.2,b,1.4,4,1.4,'#fff');
  // 남서: 빨간 벽돌집 (안에 들어갈 수 있음)
  const h=(x,z)=>{bx(x,0,z,24,.6,20,'#d8b98a');bx(x-11.5,.6,z,1,11,20,'#c4513d');bx(x+11.5,.6,z,1,11,20,'#c4513d');bx(x,.6,z+9.5,22,11,1,'#c4513d');bx(x-7.5,.6,z-9.5,7,11,1,'#c4513d');bx(x+7.5,.6,z-9.5,7,11,1,'#c4513d');bx(x,8.6,z-9.5,8,3,1,'#c4513d');bx(x,11.6,z,27,1.2,23,'#3b4654');bx(x+5,12.8,z+4,4,5,4,'#c4513d');
    for(let i=0;i<8;i++)bx(x-15-(i>3?0:0),i*1.55,z-9+i*2.4,4,1.55,2.4,'#e8b04a');bx(x+5,.6,z+5,7,2.2,4,'#0a7be0');};
  h(-46,20);h(48,-20);
  // 북서: 컨테이너
  const con=[[-52,0,-24,18,'#0a7be0'],[-52,7,-24,18,'#ff8a1f'],[-34,0,-26,8,'#25c05a',18],[-50,0,-62,18,'#e8322c'],[-32,0,-62,16,'#ffd21f'],[-41,7,-62,18,'#8b46d6'],[-64,0,-44,8,'#ff5fa8',16]];
  for(const[x,y,z,w,c,d]of con)bx(x,y,z,w,7,d||8,c);
  bx(-43,0,-30,4,3.4,4,'#b9824a');bx(-22,0,-34,4,4,4,'#b9824a');bx(-22,0,-30,4,4,4,'#a87240');bx(-22,4,-32,4,4,4,'#c89255');
  // 남동: 계단 언덕
  for(let i=0;i<6;i++)box(50,i*2,46+i*.8,40-i*6,2,36-i*5.4,i%2?'#4fb344':'#69cc5c');tree(50,50,12,.8);tree(36,60);tree(64,36,2);
  // 북동: 용암 다리
  lava.push({x0:22,x1:70,z0:-68,z1:-50});for(const[x,z]of[[26,-59],[34,-55],[42,-62],[50,-56],[58,-61],[66,-57]])box(x,0,z,4.6,2.6,4.6,'#5a6170');box(46,0,-71,20,9,5,'#5a6170');
  // 남쪽 놀이터
  for(let i=0;i<5;i++)bx(-16-i*6,0,58,5,2.6+i*2.6,5,cs[i%4]);bx(-54,0,62,18,13,14,'#8b46d6');bx(-54,13,62,20,1,16,'#fff');
  bx(14,0,62,5,5,5,'#ff5fa8');bx(20,0,66,5,9,5,'#0a7be0');bx(14,0,70,5,13,5,'#ffd21f');
  // 외곽 낮은 담 (중간이 비어 떨어질 수 있음)
  for(const s of[-1,1])for(const k of[-52,52]){box(k,0,s*75,36,2.6,2,'#fff');box(s*75,0,k,2,2.6,36,'#fff');}
  for(const[x,z]of[[-68,-6],[-26,-8],[26,10],[70,12],[24,30],[-24,38],[70,-34],[-70,40],[28,-34]])tree(x,z,0,rnd(.85,1.15));
  // 공중 섬
  box(-92,10,-20,14,3,14,'#5cc04f');box(94,14,24,16,3,16,'#5cc04f');tree(97,27,17,.7);
  mover(-71,1,-20,-83,11.4,-20,6,6,9,'#ffd21f');mover(71,1,24,84,15.6,24,6,6,10,'#ffd21f');mover(-30,14,20,-10.5,20,14,5,5,8,'#2ee6ff');mover(34,14,-20,11.5,24,-10,5,5,9,'#2ee6ff');
  pad(0,2,-12.5,0);pads.pop();
  pad(-20,0,-12,58);pad(22,0,16,58);pad(-12,0,-68,52);pad(30,0,40,50);
  const m1=new T.Mesh(geo(topG),matTop),m2=new T.Mesh(geo(sideG),matSide);for(const m of[m1,m2]){m.castShadow=m.receiveShadow=true;scene.add(m);}
  for(const l of lava){const m=new T.Mesh(new T.PlaneGeometry(l.x1-l.x0,l.z1-l.z0),new T.MeshBasicMaterial({color:'#ff5a14'}));m.rotation.x=-Math.PI/2;m.position.set((l.x0+l.x1)/2,.14,(l.z0+l.z1)/2);scene.add(m);l.m=m;}
  // 구름·먼 바다
  const cg=new T.BoxGeometry(1,1,1),cm=new T.MeshBasicMaterial({color:'#fff',transparent:true,opacity:.9,fog:false});for(let i=0;i<26;i++){const a=i/26*6.28,r=rnd(170,280),c=new T.Mesh(cg,cm);c.scale.set(rnd(18,46),rnd(5,9),rnd(12,26));c.position.set(Math.cos(a)*r,rnd(30,95),Math.sin(a)*r);scene.add(c);}
  const sea=new T.Mesh(new T.CircleGeometry(520,40),new T.MeshBasicMaterial({color:'#3c9fe0'}));sea.rotation.x=-Math.PI/2;sea.position.y=-46;scene.add(sea);
  // 회복 꾸러미 + 왕관
  const cross=()=>{const g=new T.Group(),m=new T.MeshLambertMaterial({color:'#fff'}),r=new T.MeshBasicMaterial({color:'#e8322c'});g.add(new T.Mesh(new T.BoxGeometry(2,2,2),m));for(const[w,h]of[[1.4,.45],[.45,1.4]])for(const d of[0,1])g.add(new T.Mesh(d?new T.BoxGeometry(2.05,h,w):new T.BoxGeometry(w,h,2.05),r));return g;};
  for(const[x,y,z]of[[-46,.6,24],[48,.6,-16],[-41,14,-62],[50,12,42],[-92,13,-20],[46,9,-71],[-54,14,62],[14,13,70]]){const g=cross();g.position.set(x,y+1.6,z);g.traverse(o=>o.castShadow=true);scene.add(g);packs.push({x,y,z,g,cd:0,k:'hp'});}
  const g=new T.Group(),gm=new T.MeshStandardMaterial({color:'#ffc400',metalness:.5,roughness:.3});g.add(new T.Mesh(new T.CylinderGeometry(1.3,1.1,.8,12,1,true),gm));gm.side=T.DoubleSide;for(let i=0;i<6;i++){const s=new T.Mesh(new T.ConeGeometry(.38,1.2,6),gm);s.position.set(Math.cos(i*1.047)*1.2,.9,Math.sin(i*1.047)*1.2);g.add(s);}
  g.scale.setScalar(1.3);g.position.set(0,35.2,0);scene.add(g);packs.push({x:0,y:33.2,z:0,g,cd:0,k:'crown'});
})();
// 조각 그리기 + 빠른 충돌용 격자
const uG=new T.BoxGeometry(1,1,1);{const u=uG.attributes.uv;for(let i=8;i<12;i++)u.setXY(i,u.getX(i)*2,u.getY(i)*2);}
const mS2=new T.MeshLambertMaterial({map:sideT}),brM=new T.InstancedMesh(uG,[mS2,mS2,new T.MeshLambertMaterial({map:studT}),mS2,mS2,mS2],BR.length);brM.castShadow=brM.receiveShadow=true;brM.frustumCulled=false;scene.add(brM);
const _m=new T.Matrix4(),_q=new T.Quaternion();function setBr(s,k){_m.compose(V((s.x0+s.x1)/2,(s.y0+s.y1)/2,(s.z0+s.z1)/2),_q,V(s.x1-s.x0,s.y1-s.y0,s.z1-s.z0).multiplyScalar(Math.max(k,.0001)));brM.setMatrixAt(s.i,_m);brM.instanceMatrix.needsUpdate=true;}
for(const s of BR){setBr(s,1);brM.setColorAt(s.i,new T.Color(s.c));}
const GR=new Map(),mvS=solids.filter(s=>s.mv),gk=(i,j)=>i*4096+j;for(const s of solids)if(!s.mv)for(let i=Math.floor(s.x0/8);i<=Math.floor(s.x1/8);i++)for(let j=Math.floor(s.z0/8);j<=Math.floor(s.z1/8);j++){const k=gk(i,j);GR.has(k)?GR.get(k).push(s):GR.set(k,[s]);}
// 부수기: 반경 안의 조각이 날아가고 14초쯤 뒤 다시 생김
function smash(p,r){let n=0;const cap=TOUCH?10:24;for(const s of BR){if(s.dead)continue;const x=p.x-clamp(p.x,s.x0,s.x1),y=p.y-clamp(p.y,s.y0,s.y1),z=p.z-clamp(p.z,s.z0,s.z1);if(x*x+y*y+z*z>r*r)continue;s.dead=true;DEAD.push({s,t:worldT+rnd(13,17),k:0});setBr(s,0);if(n++<cap)for(let i=0;i<2;i++)chunk(V((s.x0+s.x1)/2,(s.y0+s.y1)/2,(s.z0+s.z1)/2),s.c,p);}if(n)snd('crash');return n;}
function chunk(q,c,from){const m=new T.Mesh(gB,ml(c)),d=q.clone().sub(from).setY(0);if(d.lengthSq()<.1)d.set(rnd(-1,1),0,rnd(-1,1));d.normalize();const v=d.multiplyScalar(rnd(6,22)).add(V(rnd(-5,5),rnd(8,24),rnd(-5,5))),s=V(rnd(-9,9),rnd(-9,9),rnd(-9,9)),z=rnd(.7,1.9);m.position.copy(q).add(V(rnd(-1,1),rnd(-1,1),rnd(-1,1)));m.scale.set(z,z*rnd(.6,1),z);m.castShadow=!TOUCH;
  fx(m,rnd(2.2,3.6),(o,k,dt)=>{v.y-=62*dt;o.position.addScaledVector(v,dt);if(v.y<0){const f=floorAt(o.position.x,o.position.y,o.position.z);if(o.position.y<f+z/2&&f>-50){o.position.y=f+z/2;v.y*=-.3;v.x*=.6;v.z*=.6;s.multiplyScalar(.5);}}o.rotation.x+=s.x*dt;o.rotation.y+=s.y*dt;o.rotation.z+=s.z*dt;if(k>.85)o.scale.multiplyScalar(.86);});}
function rebuild(all){for(let i=DEAD.length-1;i>=0;i--){const d=DEAD[i],s=d.s;if(!all){if(worldT<d.t)continue;if(d.k===0&&ents.some(e=>e.alive&&e.p.x+1.3>s.x0&&e.p.x-1.3<s.x1&&e.p.z+1.3>s.z0&&e.p.z-1.3<s.z1&&e.p.y<s.y1+.3&&e.p.y+6>s.y0)){d.t=worldT+1;continue;}d.k+=.08;if(d.k<1){setBr(s,d.k);continue;}if(ents.some(e=>e.alive&&e.p.x+1>s.x0&&e.p.x-1<s.x1&&e.p.z+1>s.z0&&e.p.z-1<s.z1&&e.p.y<s.y1&&e.p.y+5.4>s.y0)){d.k=0;d.t=worldT+1;setBr(s,0);continue;}}setBr(s,1);s.dead=false;DEAD.splice(i,1);}}
function crater(p,r){const y=floorAt(p.x,p.y+1,p.z);if(y<-50)return;const g=new T.Group(),n=TOUCH?7:11,m=ml('#7a5a3c'),d=new T.Mesh(gS,mb('#3d2c1c'));d.scale.set(r*.75,.08,r*.75);d.position.y=.12;g.add(d);for(let i=0;i<n;i++){const a=i/n*6.283,o=new T.Mesh(gB,m);o.position.set(Math.cos(a)*r*.8,.1,Math.sin(a)*r*.8);o.scale.set(r*.42,rnd(.7,1.3),r*.34);o.rotation.set(0,-a,rnd(.3,.65),'YXZ');g.add(o);}g.position.set(p.x,y,p.z);fx(g,5,(o,k)=>{o.scale.y=k>.85?Math.max(.01,(1-k)/.15):Math.min(1,k*30);});}
// 집어 던지는 물건
const props=[];
function initProps(){for(const[x,z,k]of[[-9,-20,'trash'],[9,24,'trash'],[-14,34,'chair'],[-40,20,'chair'],[-50,17,'chair'],[44,-22,'chair'],[52,-18,'chair'],[-28,-36,'drum'],[-38,-50,'drum'],[24,-40,'drum'],[8,-34,'trash'],[-8,50,'trash'],[60,-8,'drum'],[-62,10,'trash'],[34,22,'chair'],[-26,48,'drum'],[18,4,'trash'],[-20,8,'chair']]){const m=model(k,'',1);m.traverse(o=>{if(o.isMesh)o.castShadow=true;});scene.add(m);const y=Math.max(0,floorAt(x,3,z));props.push({x,y,z,k,m,cd:0,by:null});}}
function stepProps(dt){for(const p of props){if(p.by){if(!p.by.alive||p.by.hold!==p){p.by.hold=null;p.by=null;p.cd=4;continue;}p.m.position.set(p.by.p.x,p.by.p.y+7.9,p.by.p.z);p.m.rotation.y=p.by.yaw;}else if(p.cd>0){p.cd-=dt;p.m.visible=p.cd<=0;}else{p.m.visible=true;p.m.position.set(p.x,p.y+1.5,p.z);}}}
let worldT=0;
function stepWorld(dt){worldT+=dt;for(const m of movers){const u=.5-.5*Math.cos(worldT/m.per*6.283),n=m.a.clone().lerp(m.b,u),s=m.s;s.dx=n.x-m.p.x;s.dy=n.y-m.p.y;s.dz=n.z-m.p.z;m.p.copy(n);m.g.position.copy(n);s.x0=n.x-m.w/2;s.x1=n.x+m.w/2;s.y0=n.y;s.y1=n.y+1.2;s.z0=n.z-m.d/2;s.z1=n.z+m.d/2;}
  for(const p of pads)p.m.material.color.setHSL(.52,1,.55+.12*Math.sin(worldT*5));for(const l of lava)l.m.material.color.setHSL(.045+.02*Math.sin(worldT*2),1,.53);
  for(const p of packs){p.cd=Math.max(0,p.cd-dt);p.g.visible=p.cd<=0;p.g.rotation.y+=dt*1.6;p.g.position.y=p.y+2+Math.sin(worldT*2.4+p.x)*.25;}if(DEAD.length)rebuild();stepProps(dt);}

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
  const tor=M(gTor,mT,body,0,3,0),head=M(gHead,[mS,mS,mS,mS,mF,mS],body,0,4.02,0),aR=M(gArm,mA,body,-1.46,3.85,0),aL=M(gArm,mA,body,1.46,3.85,0),lR=M(gLeg,mL,body,-.5,2,0),lL=M(gLeg,mL,body,.5,2,0);M(gHand,mS,aR,0,0,0);M(gHand,mS,aL,0,0,0);
  for(const[o,sz,oy]of[[aR,[1.12,2.5,1.12],-.92],[aL,[1.12,2.5,1.12],-.92],[lR,[1.14,2.2,1.14],-1],[lL,[1.14,2.2,1.14],-1]]){const q=new T.Mesh(gB,new T.MeshBasicMaterial({color:'#ff2030',transparent:true,opacity:.75}));q.scale.set(...sz);q.position.y=oy;q.visible=false;o.add(q);o.userData.gl=q;}const mats=[mT,mA,mL,mS];g.userData={body,tor,head,aR,aL,lR,lL,mats,mF};return g;}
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
