// ===== 볼파이트 3D: 렌더링 (three.js) — 상태(S 또는 받은 스냅샷)만 보고 그림 =====
const R={};
(function(){
const T3=THREE;
let renderer,scene,cam,floorMat,floorTex,bgTex,root,objRoot,fxRoot,dirLight;
const ballMeshes={},objMeshes={},seenFx=new Set(),parts=[];
const texCache={};
function faceTex(key){if(texCache[key])return texCache[key];const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d');
  const src=key==='evolto'?XIMG.evolto:key==='tong'?XIMG.tong:(CBYID[key]&&CBYID[key].img);const t=new T3.CanvasTexture(c);texCache[key]=t;
  if(src){const im=new Image();im.onload=()=>{x.save();x.beginPath();x.arc(64,64,62,0,6.283);x.clip();x.drawImage(im,0,0,128,128);x.restore();t.needsUpdate=true;};im.src=src;}
  return t;}
function mkFloorTex(){const c=document.createElement('canvas');c.width=c.height=512;const x=c.getContext('2d');
  for(let i=0;i<8;i++)for(let j=0;j<8;j++){x.fillStyle=(i+j)%2?'#efe6d2':'#e3d8c0';x.fillRect(i*64,j*64,64,64);}
  x.strokeStyle='rgba(120,100,70,.25)';x.lineWidth=2;for(let i=0;i<=8;i++){x.beginPath();x.moveTo(i*64,0);x.lineTo(i*64,512);x.stroke();x.beginPath();x.moveTo(0,i*64);x.lineTo(512,i*64);x.stroke();}
  x.strokeStyle='rgba(200,60,60,.35)';x.lineWidth=4;x.beginPath();x.arc(256,256,70,0,6.283);x.stroke();
  const t=new T3.CanvasTexture(c);t.anisotropy=4;return t;}
R.init=function(el){renderer=new T3.WebGLRenderer({antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,window.innerWidth<700?1.5:2));renderer.shadowMap.enabled=true;renderer.shadowMap.type=T3.PCFSoftShadowMap;
  el.appendChild(renderer.domElement);scene=new T3.Scene();scene.background=new T3.Color('#bfd6e8');scene.fog=new T3.Fog('#bfd6e8',1400,2600);
  cam=new T3.PerspectiveCamera(45,1,10,5000);
  scene.add(new T3.HemisphereLight(0xffffff,0x8a7a60,1.0));dirLight=new T3.DirectionalLight(0xffffff,1.1);dirLight.position.set(120,700,180);dirLight.target.position.set(300,0,300);dirLight.castShadow=true;
  dirLight.shadow.mapSize.set(1024,1024);const sc=dirLight.shadow.camera;sc.left=-420;sc.right=420;sc.top=420;sc.bottom=-420;sc.near=100;sc.far=1400;scene.add(dirLight);scene.add(dirLight.target);
  floorTex=mkFloorTex();floorMat=new T3.MeshStandardMaterial({map:floorTex,roughness:.95});const fl=new T3.Mesh(new T3.PlaneGeometry(600,600),floorMat);fl.rotation.x=-Math.PI/2;fl.position.set(300,0,300);fl.receiveShadow=true;scene.add(fl);
  const ground=new T3.Mesh(new T3.PlaneGeometry(4000,4000),new T3.MeshStandardMaterial({color:'#9fbf86',roughness:1}));ground.rotation.x=-Math.PI/2;ground.position.set(300,-2,300);ground.receiveShadow=true;scene.add(ground);
  const wm=new T3.MeshStandardMaterial({color:'#8a6a4a',roughness:.8});
  for(const [x,z,w,d] of [[300,-8,632,16],[300,608,632,16],[-8,300,16,600],[608,300,16,600]]){const m=new T3.Mesh(new T3.BoxGeometry(w,26,d),wm);m.position.set(x,13,z);m.castShadow=true;m.receiveShadow=true;scene.add(m);}
  root=new T3.Group();objRoot=new T3.Group();fxRoot=new T3.Group();scene.add(root,objRoot,fxRoot);
  bgTex=null;R.resize();addEventListener('resize',R.resize);};
R.resize=function(){if(!renderer)return;const w=innerWidth,h=innerHeight;renderer.setSize(w,h);cam.aspect=w/h;cam.updateProjectionMatrix();};
R.clear=function(){for(const k in ballMeshes){const M=ballMeshes[k];root.remove(M.g);if(M.laser)scene.remove(M.laser);if(M.dot)scene.remove(M.dot);if(M.beamG)scene.remove(M.beamG);delete ballMeshes[k];}for(const k in objMeshes){objRoot.remove(objMeshes[k]);delete objMeshes[k];}
  for(const p of parts)fxRoot.remove(p.m);parts.length=0;seenFx.clear();document.getElementById('nums').innerHTML='';floorMat.map=floorTex;floorMat.needsUpdate=true;};

// ---- 공 ----
const sphG=new T3.SphereGeometry(1,28,20);
function mkBall(b){const g=new T3.Group();const mat=new T3.MeshStandardMaterial({color:b.col||'#888',roughness:.45,metalness:.05,transparent:true});
  const sph=new T3.Mesh(sphG,mat);sph.scale.setScalar(b.r);sph.position.y=b.r;sph.castShadow=true;g.add(sph);
  const fm=new T3.SpriteMaterial({map:faceTex(b.cid),transparent:true,depthTest:true});const face=new T3.Sprite(fm);face.scale.set(b.r*1.86,b.r*1.86,1);face.position.y=b.r+2;face.renderOrder=2;g.add(face);
  const wpv=new T3.Group();wpv.position.y=b.r*.9;const wm=new T3.Mesh(new T3.CylinderGeometry(2.6,2.6,Math.max(1,b.wlen||1),8),new T3.MeshStandardMaterial({color:'#5a5a64',metalness:.6,roughness:.3}));
  wm.rotation.z=Math.PI/2;wm.position.x=b.r+(b.wlen||0)/2;wm.castShadow=true;wpv.add(wm);const tip=new T3.Mesh(new T3.SphereGeometry(5,10,8),new T3.MeshStandardMaterial({color:'#d8d8e0',metalness:.7,roughness:.2}));tip.position.x=b.r+(b.wlen||0);wpv.add(tip);g.add(wpv);
  const hpC=document.createElement('canvas');hpC.width=128;hpC.height=20;const hpT=new T3.CanvasTexture(hpC);const hp=new T3.Sprite(new T3.SpriteMaterial({map:hpT,depthTest:false,transparent:true}));hp.scale.set(64,10,1);hp.position.y=b.r*2+20;hp.renderOrder=5;g.add(hp);
  const aura=new T3.Mesh(new T3.TorusGeometry(b.r+6,2.2,8,40),new T3.MeshBasicMaterial({color:'#ff3030',transparent:true,opacity:.6}));aura.rotation.x=Math.PI/2;aura.position.y=3;aura.visible=false;g.add(aura);
  const limbs=new T3.Group();g.add(limbs);
  const M={g,sph,mat,face,fm,wpv,hp,hpC,hpT,aura,limbs,lastHp:-1,cid:b.cid,key:null};root.add(g);return M;}
const limbMat=new T3.MeshStandardMaterial({color:'#e6e2ec',roughness:.6});const jointMat=new T3.MeshStandardMaterial({color:'#9a94a6'});
function limb(grp,a,b2,w){const d=new T3.Vector3().subVectors(b2,a);const L=d.length();const m=new T3.Mesh(new T3.CylinderGeometry(w,w,L,6),limbMat);m.position.copy(a).addScaledVector(d,.5);m.quaternion.setFromUnitVectors(new T3.Vector3(0,1,0),d.normalize());m.castShadow=true;grp.add(m);}
function updBall(M,b,tm){const v=b.vis||{};M.g.visible=b.alive||false;if(!b.alive)return;
  M.g.position.set(b.x,0,b.y);
  const key=v.face||b.cid;if(M.key!==key){M.key=key;M.fm.map=faceTex(key);M.fm.needsUpdate=true;}
  const al=v.alpha==null?1:v.alpha;M.mat.opacity=al;M.fm.opacity=al;M.hp.visible=al>.5;M.wpv.visible=!!b.wlen&&al>.5;
  M.wpv.rotation.y=-b.wa;
  const fl=b.flash>0;M.mat.emissive=new T3.Color(fl?'#ff2020':'#000000');M.mat.emissiveIntensity=fl?.6:0;
  if(M.lastHp!==Math.round(b.hp)+'/'+b.maxHp+'/'+Math.round(b.shield||0)){M.lastHp=Math.round(b.hp)+'/'+b.maxHp+'/'+Math.round(b.shield||0);const x=M.hpC.getContext('2d');x.clearRect(0,0,128,20);x.fillStyle='rgba(0,0,0,.55)';x.fillRect(0,0,128,20);
    x.fillStyle=b.team===1?'#4aa3ff':'#ff6a4a';x.fillRect(2,2,124*clamp(b.hp/b.maxHp,0,1),16);if(b.shield>0){x.fillStyle='rgba(140,200,255,.85)';x.fillRect(2,14,124*clamp(b.shield/100,0,1),4);}
    x.fillStyle='#fff';x.font='bold 14px sans-serif';x.textAlign='center';x.fillText(Math.ceil(b.hp),64,15);M.hpT.needsUpdate=true;}
  const aura=v.aura||(v.rage?'#ff3030':v.final?'#8a1020':v.eyes?'#ff2a2a':v.buff?'#ff3a5a':v.knife?'#c8d4ea':null);M.aura.visible=!!aura&&al>.5;if(aura){M.aura.material.color.set(aura);M.aura.material.opacity=.45+.25*Math.sin(tm*8);}
  // 각귀 팔다리
  if(v.legs!=null){const sig=v.legs.toFixed(2)+'_'+v.arms.toFixed(2)+'_'+Math.floor(tm*8)%4;if(M.lsig!==sig){M.lsig=sig;while(M.limbs.children.length)M.limbs.remove(M.limbs.children[0]);
      const r=b.r,LS=v.legs,AS=v.arms,ph=Math.floor(tm*8)%4*1.57;
      for(let i=0;i<4;i++){const side=i<2?-1:1,fwd=i%2?-1:1,sw=Math.sin(ph+(i%3?0:3.14))*.35;const h=new T3.Vector3(fwd*r*.4,r*.5,side*r*.55),k=new T3.Vector3(h.x+fwd*r*.6*LS,r*.5+r*.55*LS,h.z+side*r*.7*LS),f=new T3.Vector3(h.x+(fwd*r*.95+sw*r)*LS,0,h.z+side*r*.5*LS);limb(M.limbs,h,k,3.2);limb(M.limbs,k,f,2.6);}
      for(const s of [-1,1]){const sh=new T3.Vector3(r*.2,r*1.2,s*r*.85),e=new T3.Vector3(r*.2+r*.8*AS,r*1.1,s*r*(.85+.3*AS)),hd=new T3.Vector3(r*.25+r*1.25*AS,r*.9,s*r*.5);limb(M.limbs,sh,e,3);limb(M.limbs,e,hd,2.6);const fist=new T3.Mesh(new T3.SphereGeometry(6,8,6),jointMat);fist.position.copy(hd);M.limbs.add(fist);}}
    M.limbs.rotation.y=-b.fac;M.limbs.visible=true;}else M.limbs.visible=false;
  // 에이전트 2페이즈 칼
  if(v.knife&&!M.knife){const k=new T3.Mesh(new T3.BoxGeometry(30,2,5),new T3.MeshStandardMaterial({color:'#dfe6ee',metalness:.8,roughness:.2}));k.position.set(b.r+12,b.r,0);M.knife=new T3.Group();M.knife.add(k);M.g.add(M.knife);}
  if(M.knife){M.knife.visible=!!v.knife&&al>.5;M.knife.rotation.y=-b.fac-.6;}
  // 잡고 있는 자동차/버스
  if(v.hold){if(!M.hold||M.holdK!==v.hold){if(M.hold)M.g.remove(M.hold);M.hold=mkCar(v.hold==='bus'?1:0,v.hold==='bus'?'#f2b705':v.hold);M.holdK=v.hold;M.hold.position.y=b.r*2+30;M.g.add(M.hold);}M.hold.visible=true;M.hold.rotation.z=Math.sin(tm*20)*.08;}
  else if(M.hold)M.hold.visible=false;
  // 침대
  if(v.bed&&!M.bed){M.bed=new T3.Group();const fr=new T3.Mesh(new T3.BoxGeometry(80,14,110),new T3.MeshStandardMaterial({color:'#8a5a3a'}));fr.position.y=7;const mt=new T3.Mesh(new T3.BoxGeometry(74,10,104),new T3.MeshStandardMaterial({color:'#ffd6e8'}));mt.position.y=18;const pl=new T3.Mesh(new T3.BoxGeometry(50,8,24),new T3.MeshStandardMaterial({color:'#fff'}));pl.position.set(0,26,-36);M.bed.add(fr,mt,pl);M.g.add(M.bed);}
  if(M.bed)M.bed.visible=!!v.bed;const cy=v.bed?b.r+16:b.r;M.sph.position.y=cy;
  // 얼굴은 공 표면에서 카메라 쪽으로 붙임
  const dx=cam.position.x-b.x,dy=cam.position.y-cy,dz=cam.position.z-b.y,dl=Math.hypot(dx,dy,dz)||1;M.face.position.set(dx/dl*b.r*1.02,cy+dy/dl*b.r*1.02,dz/dl*b.r*1.02);
  // 에볼토 똥싸포 / 먹기 표시는 효과로
}
function mkCar(bus,col){const g=new T3.Group();const body=new T3.Mesh(new T3.BoxGeometry(bus?84:44,bus?26:18,bus?30:24),new T3.MeshStandardMaterial({color:col,roughness:.5}));body.position.y=bus?18:12;body.castShadow=true;g.add(body);
  const win=new T3.Mesh(new T3.BoxGeometry(bus?78:20,bus?9:9,(bus?30:24)+.5),new T3.MeshStandardMaterial({color:'#aad7ff',roughness:.2}));win.position.y=bus?24:20;g.add(win);
  const wg=new T3.CylinderGeometry(6,6,4,12),wmat=new T3.MeshStandardMaterial({color:'#222'});for(const x of bus?[-28,28]:[-14,14])for(const z of [-1,1]){const w=new T3.Mesh(wg,wmat);w.rotation.x=Math.PI/2;w.position.set(x,6,z*(bus?15:12));g.add(w);}
  if(bus){const st=new T3.Mesh(new T3.BoxGeometry(84.5,3,30.5),new T3.MeshStandardMaterial({color:'#d23a3a'}));st.position.y=14;g.add(st);}return g;}

// ---- 오브젝트 ----
const MB=(c,o)=>new T3.MeshBasicMaterial(Object.assign({color:c,transparent:true},o||{}));
const MS=(c,o)=>new T3.MeshStandardMaterial(Object.assign({color:c},o||{}));
function mkObj(o){let m;
  switch(o.k){
  case 'gas':m=new T3.Mesh(sphG,MB('#9bd24a',{opacity:.25,depthWrite:false}));break;
  case 'poop':{m=new T3.Group();const mt=MS('#6b3d14',{roughness:.7});for(let i=0;i<3;i++){const s=new T3.Mesh(new T3.SphereGeometry(9-i*2.5,10,8),mt);s.position.y=5+i*6;s.scale.y=.7;s.castShadow=true;m.add(s);}break;}
  case 'peel':{m=new T3.Group();const mt=MS('#ffd83a');for(let i=0;i<4;i++){const p=new T3.Mesh(new T3.BoxGeometry(18,2,7),mt);p.rotation.y=i*Math.PI/2+.3;p.position.set(Math.cos(i*Math.PI/2+.3)*7,1.5,-Math.sin(i*Math.PI/2+.3)*7);m.add(p);}const c=new T3.Mesh(new T3.CylinderGeometry(5,5,5,10),MS('#e8b820'));c.position.y=3;m.add(c);break;}
  case 'bfly':{m=new T3.Mesh(new T3.CapsuleGeometry?new T3.CapsuleGeometry(4,16,4,8):new T3.CylinderGeometry(4,4,22,8),MS('#ffd83a'));m.castShadow=true;break;}
  case 'drop':m=new T3.Mesh(new T3.SphereGeometry(4,8,6),MS('#d0e4f4',{roughness:.2}));break;
  case 'puddle':m=new T3.Mesh(new T3.CircleGeometry(1,24),MB('#8fb0cf',{opacity:.35,depthWrite:false}));m.rotation.x=-Math.PI/2;break;
  case 'knife':{m=new T3.Group();const k=new T3.Mesh(new T3.BoxGeometry(26,2,5),MS('#e8eef5',{metalness:.8,roughness:.2}));m.add(k);break;}
  case 'portal':{m=new T3.Group();const t=new T3.Mesh(new T3.TorusGeometry(22,4,10,32),MB('#ff8a2a',{opacity:.9}));const t2=new T3.Mesh(new T3.CircleGeometry(20,24),MB('#2a0a00',{opacity:.85}));t.rotation.x=t2.rotation.x=-Math.PI/2;t.position.y=t2.position.y=2;m.add(t,t2);break;}
  case 'bh':{m=new T3.Group();const core=new T3.Mesh(sphG,MB('#000000',{opacity:1}));const disk=new T3.Mesh(new T3.TorusGeometry(1.7,.35,10,48),MB(o.big?'#ffb030':'#ff6a20',{opacity:.85}));disk.rotation.x=Math.PI/2.4;const glow=new T3.Mesh(sphG,MB(o.big?'#ffd27a':'#ff7a30',{opacity:.18,depthWrite:false}));glow.scale.setScalar(2.4);m.add(core,disk,glow);m.userData={core,disk,glow};break;}
  case 'heart':{m=new T3.Group();const mt=MS('#9a0016',{roughness:.4});const a=new T3.Mesh(new T3.SphereGeometry(6,10,8),mt),c=a.clone(),d=new T3.Mesh(new T3.ConeGeometry(8.5,12,10),mt);a.position.set(-4,6,0);c.position.set(4,6,0);d.rotation.z=Math.PI;d.position.y=0;m.add(a,c,d);m.rotation.x=-Math.PI/2.4;break;}
  case 'sorb':m=new T3.Mesh(new T3.SphereGeometry(12,16,12),MB('#3a8bff',{opacity:.85}));break;
  case 'sred':case 'wred':m=new T3.Mesh(new T3.SphereGeometry(o.k==='sred'?10:8,14,10),MB('#ff2a2a'));break;
  case 'wblue':{m=new T3.Group();m.add(new T3.Mesh(new T3.SphereGeometry(26,20,14),MB('#3a8bff',{opacity:.8})),new T3.Mesh(new T3.SphereGeometry(60,20,14),MB('#6ab0ff',{opacity:.15,depthWrite:false})));break;}
  case 'wcombo':m=new T3.Mesh(sphG,MB('#b060ff',{opacity:.7}));break;
  case 'pcharge':{m=new T3.Group();m.add(new T3.Mesh(new T3.SphereGeometry(12,14,10),MB('#3a8bff')),new T3.Mesh(new T3.SphereGeometry(12,14,10),MB('#ff2a2a')),new T3.Mesh(sphG,MB('#a050ff',{opacity:.7})));break;}
  case 'wpurple':{m=new T3.Group();m.add(new T3.Mesh(new T3.SphereGeometry(55,24,18),MB('#9a40ff',{opacity:.85})),new T3.Mesh(new T3.SphereGeometry(80,20,14),MB('#d0a0ff',{opacity:.2,depthWrite:false})));break;}
  case 'bullet':m=new T3.Mesh(new T3.BoxGeometry(18,3,3),MB(o.amb?'#ff4a4a':'#ffd060'));break;
  case 'whip':{const g=new T3.BufferGeometry();g.setAttribute('position',new T3.BufferAttribute(new Float32Array(25*3),3));m=new T3.Line(g,new T3.LineBasicMaterial({color:'#5a3418'}));m.frustumCulled=false;break;}
  case 'car':m=mkCar(o.bus,o.bus?'#f2b705':o.col);break;
  default:m=new T3.Mesh(new T3.SphereGeometry(6,8,6),MB('#fff'));}
  objRoot.add(m);return m;}
function updObj(m,o,st,tm){
  switch(o.k){
  case 'gas':{m.scale.set(o.r,o.r*.55,o.r);m.position.set(o.x,o.r*.3,o.y);m.material.opacity=(.14+.07*o.lv)*Math.min(1,(o.life-o.t)/1.2+.2);m.material.color.set(o.lv>=3?'#7aa82a':o.lv===2?'#8fbf3a':'#b4dc6a');break;}
  case 'poop':{m.position.set(o.x,0,o.y);m.scale.setScalar(o.s||1);const blink=o.fuse-o.t<1.2&&Math.floor(tm*12)%2;m.children.forEach(c=>c.material.emissive&&c.material.emissive.set(blink?'#ff2020':'#000'));break;}
  case 'peel':m.position.set(o.x,0,o.y);m.rotation.y=o.rot;break;
  case 'bfly':{const u=o.u||0;if(o.sky)m.position.set(o.tx,(1-u)*320+6,o.ty);else m.position.set(o.x,6+Math.sin(u*Math.PI)*50,o.y);m.rotation.set(tm*8,tm*5,0);break;}
  case 'drop':m.position.set(o.x,10,o.y);break;
  case 'puddle':m.position.set(o.x,.6,o.y);m.scale.setScalar(o.r);m.material.opacity=.35*Math.min(1,(o.life-o.t)/.8);break;
  case 'knife':m.position.set(o.x,22,o.y);m.rotation.y=-Math.atan2(o.vy,o.vx);break;
  case 'portal':m.position.set(o.x,0,o.y);m.children[0].rotation.z=tm*3;break;
  case 'bh':{const Rr=Math.max(2,o.R||6);m.position.set(o.x,Rr+4,o.y);m.userData.core.scale.setScalar(Rr);m.userData.disk.scale.setScalar(Rr);m.userData.disk.rotation.z=tm*(o.big?2:3);m.userData.glow.scale.setScalar(Rr*2.4);break;}
  case 'heart':m.position.set(o.x,3,o.y);break;
  case 'sorb':m.position.set(o.x,28,o.y);m.scale.setScalar(.8+.2*Math.sin(tm*20));break;
  case 'sred':case 'wred':m.position.set(o.x,24,o.y);break;
  case 'wblue':m.position.set(o.x,30,o.y);m.rotation.y=tm*2;m.children[1].visible=o.mode!=='linger'||true;if(o.mode==='linger')m.scale.setScalar(.7);break;
  case 'wcombo':m.position.set(o.x,30,o.y);m.scale.setScalar(20+o.t/o.life*120);m.material.opacity=.7*(1-o.t/o.life*.5);break;
  case 'pcharge':{const b=st.balls[o.si];if(!b)break;const u=Math.min(1,o.t/1.4);m.position.set(b.x,b.r*2+30,b.y);m.children[0].position.x=-40*(1-u);m.children[1].position.x=40*(1-u);m.children[2].scale.setScalar(u>=1?20+Math.min(1,(o.t-1.4)/.9)*30:0.01);break;}
  case 'wpurple':m.position.set(o.x,40,o.y);m.rotation.y=tm*3;break;
  case 'bullet':m.position.set(o.x,22,o.y);m.rotation.y=-Math.atan2(o.vy,o.vx);break;
  case 'whip':{const b=st.balls[o.si];if(!b)break;const p=m.geometry.attributes.position.array;const u=o.t/o.life,ext=Math.sin(Math.min(1,u*2)*Math.PI/2);
    for(let i=0;i<25;i++){const f=i/24;const x=b.x+(o.tx-b.x)*f*ext,z=b.y+(o.ty-b.y)*f*ext;const off=Math.sin(f*6-u*20)*14*f*(1-u);const nx=-(o.ty-b.y),nz=(o.tx-b.x),nl=Math.hypot(nx,nz)||1;p[i*3]=x+nx/nl*off;p[i*3+1]=24;p[i*3+2]=z+nz/nl*off;}m.geometry.attributes.position.needsUpdate=true;break;}
  case 'car':m.position.set(o.x,0,o.y);m.rotation.y=-(o.rot||0);break;
  default:m.position.set(o.x||0,10,o.y||0);}
}

// ---- 효과 ----
const pG=new T3.BoxGeometry(1,1,1);
function addPart(x,y,z,vx,vy,vz,c,life,s,grav){const m=new T3.Mesh(pG,new T3.MeshBasicMaterial({color:c,transparent:true}));m.position.set(x,y,z);m.scale.setScalar(s);fxRoot.add(m);parts.push({m,vx,vy,vz,life,t:0,grav:grav==null?600:grav});}
function addRing(x,z,c,r0,r1,life,y){const m=new T3.Mesh(new T3.TorusGeometry(1,.06,6,40),new T3.MeshBasicMaterial({color:c,transparent:true}));m.rotation.x=Math.PI/2;m.position.set(x,y||4,z);fxRoot.add(m);parts.push({m,ring:[r0,r1],life,t:0});}
function addMesh(m,life,upd){fxRoot.add(m);parts.push({m,life,t:0,upd});}
const nums=[];
function spawnFx(f,st){
  switch(f.k){
  case 'burst':for(let i=0;i<Math.min(f.n,24);i++){const a=Math.random()*6.28,s=f.sp*(.4+Math.random()*.8);addPart(f.x,20,f.y,Math.cos(a)*s,180+Math.random()*200,Math.sin(a)*s,f.c,.6+Math.random()*.4,3+Math.random()*3);}break;
  case 'ring':addRing(f.x,f.y,f.c,f.r0,f.r1,f.life);break;
  case 'num':{const d=document.createElement('div');d.className='num';d.textContent=f.txt;d.style.color=f.c;document.getElementById('nums').appendChild(d);nums.push({d,x:f.x,y:f.y,t:0,life:.8});break;}
  case 'snd':R.sfx&&R.sfx(f.s);break;
  case 'flash':{const d=document.createElement('div');d.style.cssText='position:fixed;inset:0;z-index:3;pointer-events:none;background:'+f.c+';opacity:.7;transition:opacity '+f.life+'s';if(f.inv)d.style.mixBlendMode='difference';document.body.appendChild(d);requestAnimationFrame(()=>{d.style.opacity='0';});setTimeout(()=>d.remove(),f.life*1000+50);break;}
  case 'corn':for(let i=0;i<4;i++){const a=Math.random()*6.28;addPart(f.x,10,f.y,Math.cos(a)*120,250,Math.sin(a)*120,Math.random()<.35?'#9a6a1e':'#f4c430',1.4,4,700);}break;
  case 'heart':for(let i=0;i<3;i++)addPart(f.x+Math.random()*20-10,50,f.y,0,60,0,'#ff5aa0',.5,6,0);break;
  case 'glasses':for(let i=0;i<2;i++)addPart(f.x+(i?8:-8),60,f.y,(i?1:-1)*150,350,-60,'#c9b27a',1.1,7,700);break;
  case 'siphon':{const a=st.balls[f.si],b=st.balls[f.ti];if(a&&b){const g=new T3.BufferGeometry().setFromPoints([new T3.Vector3(a.x,26,a.y),new T3.Vector3(b.x,26,b.y)]);addMesh(new T3.Line(g,new T3.LineBasicMaterial({color:'#c0334d',transparent:true})),f.life);}break;}
  case 'stab':case 'slash':case 'punch':case 'kick':case 'gpunch':{const b=st.balls[f.si];if(!b)break;const ti=f.ti!=null?st.balls[f.ti]:null;const a=f.a!=null?f.a:(ti?Math.atan2(ti.y-b.y,ti.x-b.x):b.fac);
    const big=f.big?1.6:1;const col=f.k==='stab'?'#e8eef5':f.k==='slash'?(f.big?'#ff3c50':'#eef4ff'):f.k==='kick'?'#ffcf60':'#ffffff';
    const m=new T3.Mesh(new T3.TorusGeometry((b.r+26)*big,f.k==='slash'?4:3,6,24,f.k==='punch'||f.k==='gpunch'?.8:2),new T3.MeshBasicMaterial({color:col,transparent:true}));m.rotation.x=-Math.PI/2;m.rotation.z=a-(f.k==='punch'||f.k==='gpunch'?.4:1);m.position.set(b.x,b.r,b.y);addMesh(m,f.life);
    if(f.k!=='slash')for(let i=0;i<6;i++)addPart(b.x+Math.cos(a)*(b.r+30),b.r,b.y+Math.sin(a)*(b.r+30),Math.cos(a+Math.random()-.5)*200,80,Math.sin(a+Math.random()-.5)*200,col,.3,3,0);break;}
  case 'snipe':{const L=900;const m=new T3.Mesh(new T3.BoxGeometry(L,4,4),new T3.MeshBasicMaterial({color:'#fffbe0',transparent:true}));m.position.set(f.x+Math.cos(f.a)*L/2,24,f.y+Math.sin(f.a)*L/2);m.rotation.y=-f.a;addMesh(m,f.life);break;}
  case 'bflash':for(let i=0;i<20;i++){const a=Math.random()*6.28;addPart(f.x,24,f.y,Math.cos(a)*400,Math.random()*300,Math.sin(a)*400,Math.random()<.5?'#000':'#ff1a1a',.5,5,0);}break;
  case 'explo':{const m=new T3.Mesh(sphG,new T3.MeshBasicMaterial({color:'#ff9a30',transparent:true}));m.position.set(f.x,10,f.y);addMesh(m,f.life,(p,u)=>{p.m.scale.setScalar((20+70*u)*(f.big?1.6:1));p.m.material.opacity=1-u;});for(let i=0;i<16;i++){const a=Math.random()*6.28;addPart(f.x,15,f.y,Math.cos(a)*300,250,Math.sin(a)*300,Math.random()<.5?'#ffb040':'#555',.7,5);}break;}
  }}
R.frame=function(st,dt,myTeam){if(!renderer||!st)return;const tm=performance.now()/1000;
  // 카메라: 아레나 전체가 보이게, 화면 비율에 맞춰 거리 조절
  const asp=cam.aspect,dist=asp<1.25?Math.min(1900,300/(.414*asp)/1.02):700;const sh=(st.shake||0)*14;
  cam.position.set(300+(Math.random()-.5)*sh,dist*.85,300+dist*.72+(Math.random()-.5)*sh);cam.lookAt(300,0,asp<1?300:320);
  if(st.bg==='evbg'&&!bgTex){bgTex=new T3.TextureLoader().load(XIMG.evbg);}
  const wantBg=st.bg==='evbg'?bgTex:floorTex;if(floorMat.map!==wantBg){floorMat.map=wantBg;floorMat.needsUpdate=true;}
  // 공
  const live=new Set();for(const b of st.balls){const k=b.i;live.add(String(k));let M=ballMeshes[k];if(!M||M.cid!==b.cid){if(M)root.remove(M.g);M=ballMeshes[k]=mkBall(b);}updBall(M,b,tm);}
  for(const k in ballMeshes)if(!live.has(k)){const M=ballMeshes[k];root.remove(M.g);if(M.laser)scene.remove(M.laser);if(M.dot)scene.remove(M.dot);if(M.beamG)scene.remove(M.beamG);delete ballMeshes[k];}
  // 오브젝트
  const lo=new Set();for(const o of st.objs){lo.add(o.id);let m=objMeshes[o.id];if(!m)m=objMeshes[o.id]=mkObj(o);updObj(m,o,st,tm);}
  for(const id in objMeshes)if(!lo.has(+id)){objRoot.remove(objMeshes[id]);delete objMeshes[id];}
  // 효과
  for(const f of st.fx){if(seenFx.has(f.id))continue;seenFx.add(f.id);spawnFx(f,st);}if(seenFx.size>3000){const a=[...seenFx].slice(-1500);seenFx.clear();a.forEach(x=>seenFx.add(x));}
  for(const p of parts){p.t+=dt;const u=p.t/p.life;if(p.ring){const r=p.ring[0]+(p.ring[1]-p.ring[0])*u;p.m.scale.set(r,r,r);p.m.material.opacity=1-u;}
    else if(p.upd)p.upd(p,u);else if(p.vx!=null){p.vy-=p.grav*dt;p.m.position.x+=p.vx*dt;p.m.position.y=Math.max(1,p.m.position.y+p.vy*dt);p.m.position.z+=p.vz*dt;p.m.material.opacity=1-u;}
    else if(p.m.material)p.m.material.opacity=1-u;
    if(p.t>=p.life){fxRoot.remove(p.m);p.dead=1;}}
  for(let i=parts.length-1;i>=0;i--)if(parts[i].dead)parts.splice(i,1);
  // 에볼토 똥싸포 빔
  for(const b of st.balls){const v=b.vis||{};const M=ballMeshes[b.i];if(!M)continue;
    if(v.beam!=null&&b.alive){if(!M.beam){M.beam=new T3.Mesh(new T3.CylinderGeometry(14,14,1,12,1,true),new T3.MeshBasicMaterial({color:'#7a4a1c',transparent:true,opacity:.85}));M.beam.rotation.z=Math.PI/2;M.beamG=new T3.Group();M.beamG.add(M.beam);scene.add(M.beamG);}
      M.beamG.visible=true;M.beamG.position.set(b.x,b.r*.6,b.y);M.beamG.rotation.y=-v.beam;M.beam.scale.set(1+.15*Math.sin(tm*40),900,1);M.beam.position.x=450;}
    else if(M.beamG)M.beamG.visible=false;
    if(v.snipe&&b.alive){if(!M.laser){M.laser=new T3.Line(new T3.BufferGeometry().setFromPoints([new T3.Vector3(),new T3.Vector3()]),new T3.LineBasicMaterial({color:'#ff2020'}));M.laser.frustumCulled=false;scene.add(M.laser);
        M.dot=new T3.Mesh(new T3.TorusGeometry(14,1.5,6,24),new T3.MeshBasicMaterial({color:'#ff2020'}));M.dot.rotation.x=Math.PI/2;scene.add(M.dot);}
      M.laser.visible=M.dot.visible=true;const p=M.laser.geometry.attributes.position.array;p[0]=b.x;p[1]=24;p[2]=b.y;p[3]=v.snipe[0];p[4]=24;p[5]=v.snipe[1];M.laser.geometry.attributes.position.needsUpdate=true;M.dot.position.set(v.snipe[0],6,v.snipe[1]);M.dot.scale.setScalar(1.6-Math.min(1,v.snipe[2]/1.2)*.9);}
    else if(M.laser){M.laser.visible=M.dot.visible=false;}}
  renderer.render(scene,cam);
  // 숫자
  const w=innerWidth,h=innerHeight,v3=new T3.Vector3();for(const n of nums){n.t+=dt;v3.set(n.x,60+n.t*60,n.y).project(cam);n.d.style.left=((v3.x+1)/2*w)+'px';n.d.style.top=((1-v3.y)/2*h)+'px';n.d.style.opacity=String(1-n.t/n.life);if(n.t>=n.life){n.d.remove();n.dead=1;}}
  for(let i=nums.length-1;i>=0;i--)if(nums[i].dead)nums.splice(i,1);
};
})();
