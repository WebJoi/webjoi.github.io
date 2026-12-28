// 3D-двигатель для сайта. Собран tools/build_engine.py из tools/engine_shell.js и модели двигателя: править там.
// startEngine(stage, onPick) → { explode(0..1), isolate(id | null) }
window.startEngine = function (stage, onPick) {
  "use strict";
  const THREE = window.THREE;
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
const TAU=Math.PI*2, R=.8, L=2.9, CROWN=.65, TILT=20*Math.PI/180;
const SX=.5, SY=4.72, UX=Math.sin(TILT), UY=Math.cos(TILT), DCAM=2.31, LIFT=.2, RB=.46;
const TH_IN=105*Math.PI/180, TH_EX=615*Math.PI/180;
const camX=SX+UX*DCAM, camY=SY+UY*DCAM;
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)), lerp=(a,b,k)=>a+(b-a)*k, smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
const pinY=th=>R*Math.cos(th)+Math.sqrt(L*L-(R*Math.sin(th))**2);
const roofY=x=>4.72+(SX-Math.min(1,Math.abs(x)))*Math.tan(TILT);
/* Профиль кулачка: плавная вершина и крутые бока; из него же берётся подъём клапана */
const A=.85,B=.23,C=LIFT/(A*(A+B)/2),D=C*A/B;
const bump=p=>{p=Math.abs(p);return p<A?LIFT-C*p*p/2:p<A+B?D*(A+B-p)**2/2:0};
const dBump=p=>{const s=Math.sign(p);p=Math.abs(p);return s*(p<A?-C*p:p<A+B?-D*(A+B-p):0)};
const camLift=(th,c)=>{const d=((th-c)/2+Math.PI*5)%TAU-Math.PI;return bump(d)};
const camPhase=(th,c)=>((th-c)/2+Math.PI*5)%TAU-Math.PI;


  const canvas = document.createElement("canvas");
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(getComputedStyle(stage).backgroundColor);
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new THREE.RoomEnvironment(), .04).texture;
  const camera = new THREE.PerspectiveCamera(32, 1, .1, 200);
  const key = new THREE.DirectionalLight("#fff3e2", 2.4);
  key.position.set(6, 12, 10);
  key.castShadow = true;
  key.shadow.mapSize.setScalar(innerWidth < 900 ? 1024 : 2048);
  Object.assign(key.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, far: 40 });
  key.shadow.bias = -.0006;
  key.shadow.normalBias = .02;
  key.target.position.set(0, 2.5, 0);
  const rim = new THREE.DirectionalLight("#cfe2f2", 2.6);
  rim.position.set(-8, 5, -9);
  const flash = new THREE.PointLight("#ff9a3c", 0, 5, 1.6);
  flash.position.set(0, 4.55, .7);
  scene.add(key, key.target, rim, flash);

const parts={},order=['piston','rod','crank','flywheel','block','head','cams','valves','chain','plug','sump'];
function part(id,off,ctx,focus,dist,dir){
  const g=new THREE.Group();scene.add(g);
  return parts[id]={id,g,off:new THREE.Vector3(...off),ctx,focus:new THREE.Vector3(...focus),dist,dir,mats:[],meshes:[],w:1};
}
function mat(p,o){const m=new THREE.MeshStandardMaterial({metalness:.75,roughness:.38,...o});m.userData.base=o.opacity??1;m.userData.em=m.emissive.clone();p.mats.push(m);return m}
function add(p,geo,m,parent,pos,rot){
  const e=new THREE.Mesh(geo,m);if(pos)e.position.set(...pos);if(rot)e.rotation.set(...rot);
  e.castShadow=e.receiveShadow=true;e.userData.part=p.id;(parent||p.g).add(e);p.meshes.push(e);return e}
const shape=(pts,holes=[])=>{const s=new THREE.Shape(pts.map(q=>new THREE.Vector2(...q)));for(const[x,y,r]of holes){const h=new THREE.Path();h.absarc(x,y,r,0,TAU,true);s.holes.push(h)}return s};
const ext=(s,z0,z1,seg=24)=>{const g=new THREE.ExtrudeGeometry(s,{depth:z1-z0,bevelEnabled:false,curveSegments:seg});g.translate(0,0,z0);return g};
const bev=(s,z0,z1,b=.025)=>{const g=new THREE.ExtrudeGeometry(s,{depth:z1-z0-2*b,bevelThickness:b,bevelSize:b,bevelOffset:-b,bevelSegments:2,curveSegments:32});g.translate(0,0,z0+b);return g};
const cyl=(r,h,r2=r,n=40)=>new THREE.CylinderGeometry(r2,r,h,n);
const lathe=(pts,n=64,a=0,b=TAU)=>new THREE.LatheGeometry(pts.map(q=>new THREE.Vector2(...q)),n,a,b);
const mir=pts=>pts.map(([x,y])=>[-x,y]).reverse();
const X90=[Math.PI/2,0,0], ENAMEL={color:'#b93422',metalness:.1,roughness:.45};

// Поршень
{const p=part('piston',[-1.2,1.5,3.8],['rod','block','head'],[0,3.5,0],8.5);
 const al=mat(p,{color:'#cfd2d4',roughness:.3}),st=mat(p,{color:'#54585c',roughness:.3}),pin=mat(p,{color:'#eceff1',roughness:.15,metalness:.95});
 const g=p.move=new THREE.Group();p.g.add(g);
 const o=[[0,.6],[.8,.6],[.86,.65],[.95,.65],[.97,.63]];
 for(const y of[.52,.39,.26])o.push([.97,y+.035],[.9,y+.035],[.9,y-.035],[.97,y-.035]);
 o.push([.97,-.47],[.94,-.5],[.84,-.5],[.84,.38],[0,.38]);
 add(p,lathe(o),al,g);
 for(const y of[.52,.39,.26])add(p,lathe([[.91,y-.026],[.992,y-.026],[.992,y+.026],[.91,y+.026]]),st,g);
 add(p,cyl(.2,1.95),pin,g,null,X90);
 for(const s of[-1,1])add(p,new THREE.TorusGeometry(.215,.028,10,36),st,g,[0,0,s*.955]);}

// Шатун
{const p=part('rod',[-1.2,-.1,3.8],['piston','crank'],[0,1.7,0],11);
 const m=mat(p,{color:'#a9b2b8',roughness:.42}),br=mat(p,{color:'#c79a4b',roughness:.3}),b=mat(p,{color:'#3c4145'});
 const g=p.move=new THREE.Group();p.g.add(g);
 const ring=(y,ro,ri,h)=>{const s=new THREE.Shape();s.absarc(0,y,ro,0,TAU);const k=new THREE.Path();k.absarc(0,y,ri,0,TAU,true);s.holes.push(k);return bev(s,-h/2,h/2)};
 add(p,ring(0,.33,.24,.4),m,g);add(p,ring(0,.245,.2,.42),br,g);
 add(p,ring(-L,.44,.28,.36),m,g);add(p,ring(-L,.285,.22,.38),br,g);
 add(p,bev(shape([[-.15,-.27],[.15,-.27],[.23,-L+.36],[-.23,-L+.36]]),-.06,.06,.01),m,g);
 for(const s of[-1,1])add(p,bev(shape([[s*.09,-.27],[s*.16,-.27],[s*.25,-L+.33],[s*.17,-L+.33]].sort(()=>0)),-.13,.13,.015),m,g);
 for(const s of[-1,1]){add(p,new THREE.BoxGeometry(.17,.34,.3),m,g,[s*.46,-L,0]);add(p,cyl(.06,.5,.06,6),b,g,[s*.47,-L,0])}
 add(p,new THREE.BoxGeometry(1.1,.012,.31),b,g,[0,-L,0]).visible=false;}

// Коленвал
{const p=part('crank',[-1.2,-1.5,3.8],['rod','piston'],[0,.4,0],10,[.75,.3,1]);
 const m=mat(p,{color:'#8d969c',roughness:.4}),j=mat(p,{color:'#eef1f3',roughness:.12,metalness:.95});
 const g=p.move=new THREE.Group();p.g.add(g);
 const s=new THREE.Shape();s.absarc(0,R,.37,0,Math.PI);s.lineTo(-.42,0);s.absarc(0,0,1.25,Math.PI*1.1,Math.PI*1.9);s.lineTo(.42,0);s.closePath();
 add(p,bev(s,.22,.44,.03),m,g);add(p,bev(s,-.44,-.22,.03),m,g);
 add(p,cyl(.22,.5),j,g,[0,R,0],X90);
 add(p,cyl(.25,.62),j,g,[0,0,.73],X90);add(p,cyl(.17,.4),j,g,[0,0,1.2],X90);
 add(p,cyl(.25,1.3),j,g,[0,0,-1.07],X90);add(p,cyl(.18,1.3),j,g,[0,0,-2.3],X90);
 add(p,new THREE.BoxGeometry(.07,.07,.3),m,g,[0,.18,1.2]);}

const gear=(n,r0,r1,hole,extra=[])=>{const q=[];for(let i=0;i<n;i++)for(const[f,r]of[[0,r0],[.28,r0],[.4,r1],[.62,r1],[.74,r0]]){const a=(i+f)/n*TAU;q.push([Math.cos(a)*r,Math.sin(a)*r])}return shape(q,[[0,0,hole],...extra])};
const holes=(n,r,h)=>Array.from({length:n},(_,i)=>[Math.cos(i/n*TAU)*r,Math.sin(i/n*TAU)*r,h]);

// Маховик
{const p=part('flywheel',[0,.3,-4.4],['crank','rod','piston'],[0,.35,-2],10.5,[1,.35,-.75]);
 const m=mat(p,{color:'#6d757b',roughness:.45}),t=mat(p,{color:'#c3c8cb',roughness:.3}),w=mat(p,{color:'#fff',metalness:0,roughness:.6});
 const g=p.move=new THREE.Group();p.g.add(g);
 add(p,ext(gear(84,1.68,1.76,1.5),-2.86,-2.62),t,g);
 add(p,bev(shape(Array.from({length:96},(_,i)=>[Math.cos(i/96*TAU)*1.52,Math.sin(i/96*TAU)*1.52]),[[0,0,1.2]]),-2.95,-2.5,.03),m,g);
 add(p,bev(shape(Array.from({length:96},(_,i)=>[Math.cos(i/96*TAU)*1.22,Math.sin(i/96*TAU)*1.22]),[[0,0,.18],...holes(6,.78,.24)]),-2.82,-2.66,.015),m,g);
 for(const[x,y]of holes(6,.36,0))add(p,cyl(.06,.1,.06,6),t,g,[x,y,-2.86],X90);
 for(const z of[-2.955,-2.495])add(p,new THREE.BoxGeometry(.07,.26,.012),w,g,[0,1.36,z]);}

// Блок цилиндров
{const p=part('block',[0,0,0],['piston','rod'],[0,2.3,-.4],11);
 const m=mat(p,{color:'#7f878c',roughness:.6,metalness:.55}),cut=mat(p,ENAMEL),st=mat(p,{color:'#d8dcde',roughness:.16,metalness:.95,side:THREE.DoubleSide}),wat=mat(p,{color:'#2f86c4',metalness:0,roughness:.15,opacity:.55});
 const half=(ri,ro)=>{const s=new THREE.Shape();if(ro){s.absarc(0,0,ro,0,Math.PI)}else{s.moveTo(1.6,0);s.lineTo(1.6,1.45);s.lineTo(1.45,1.6);s.lineTo(-1.45,1.6);s.lineTo(-1.6,1.45);s.lineTo(-1.6,0)}s.lineTo(-ri,0);s.absarc(0,0,ri,Math.PI,0,true);s.closePath();return s};
 const up=(s,y0,y1)=>{const g=ext(s,0,y1-y0,48);g.rotateX(-Math.PI/2);g.translate(0,y0,0);return g};
 add(p,up(half(1.36),1.5,4.4),m);add(p,up(half(1.12),1.35,1.55),m);
 add(p,up(half(1.0,1.12),1.35,4.4),st);
 const wm=add(p,up(half(1.125,1.355),1.55,4.36),wat);wm.castShadow=false;
 const face=(x0,x1,y0,y1)=>{for(const s of[-1,1])add(p,new THREE.PlaneGeometry(x1-x0,y1-y0),cut,null,[s*(x0+x1)/2,(y0+y1)/2,.004]).castShadow=false};
 face(1.36,1.6,1.55,4.4);face(1.12,1.6,1.35,1.55);
 const r=[[1.12,1.35],[1.36,1.24],[1.5,1.0],[1.5,-.1],[1.75,-.1],[1.75,1.05],[1.6,1.35]];
 for(const q of[r,mir(r)])add(p,ext(shape(q),-1.45,0),[cut,m]);
 add(p,ext(shape([[-1.75,-.1],[-.4,-.1],[.4,-.1],[1.75,-.1],[1.75,1.05],[1.6,1.35],[-1.6,1.35],[-1.75,1.05]]),-1.6,-1.45),m);
 add(p,new THREE.TorusGeometry(.33,.08,14,44),m,null,[0,0,-1.5]);
 add(p,cyl(.3,.02),mat(p,{color:'#0e0f10',metalness:0,roughness:1}),null,[0,0,-1.445],X90);
 for(const s of[-1,1])add(p,new THREE.BoxGeometry(.4,.12,1.5),m,null,[s*1.93,-.04,-.8]);}

// Головка
{const p=part('head',[0,1.2,0],['valves','piston','block'],[0,5.35,0],10);
 const m=mat(p,{color:'#aeb4b8',roughness:.5,metalness:.6}),cut=mat(p,ENAMEL),gk=mat(p,{color:'#c08a3e',roughness:.5}),pipeI=mat(p,{color:'#5d7f97',roughness:.5}),pipeE=mat(p,{color:'#8b6a58',roughness:.55});
 const at=(d,v)=>[SX+UX*d+UY*v,SY+UY*d-UX*v], qb=(a,b,c,n=14)=>Array.from({length:n+1},(_,i)=>{const t=i/n,k=1-t;return[k*k*a[0]+2*k*t*b[0]+t*t*c[0],k*k*a[1]+2*k*t*b[1]+t*t*c[1]]});
 const low=[...qb(at(0,.27),[.92,4.98],[1.6,5.0]),[1.6,4.46],[1,4.46],[1,roofY(1)]];
 const right=[...qb(at(0,-.27),[.36,5.45],[1.6,5.45]),[1.6,6.0],at(1.5,.39),at(1.02,.39),at(1.02,-.39),at(1.5,-.39)];
 for(const q of[low,mir(low)])add(p,ext(shape(q),-.55,0),[cut,m]);
 add(p,ext(shape([[0,roofY(0)],...right,...mir(right)]),-.55,0),[cut,m]);
 const b=[[1,4.46],[1.6,4.46],[1.6,6.0],[1.3,6.05]];
 add(p,ext(shape([[0,roofY(0)],[1,roofY(1)],...b,...mir(b),[-1,roofY(1)]]),-1.6,-.55),m);
 const g=new THREE.Shape();g.moveTo(1.6,0);g.lineTo(1.6,1.6);g.lineTo(-1.6,1.6);g.lineTo(-1.6,0);g.lineTo(-1.01,0);g.absarc(0,0,1.01,Math.PI,0,true);g.closePath();
 const gg=ext(g,0,.06,48);gg.rotateX(-Math.PI/2);gg.translate(0,4.4,0);add(p,gg,gk);
 for(const s of[-1,1]){
  add(p,new THREE.BoxGeometry(.42,.74,.26),m,null,[s*camX,6.32,-1.05]);
  add(p,new THREE.TorusGeometry(.2,.075,12,32),m,null,[s*camX,camY,-1.05]);
  const f=[[1.6,4.86],[1.6,5.0],[2.35,5.0],[2.35,4.9]],f2=[[1.6,5.45],[1.6,5.59],[2.35,5.55],[2.35,5.45]];
  for(const q of[f,f2])add(p,ext(shape(s>0?q:mir(q)),-.55,0),[cut,s<0?pipeI:pipeE]);
  add(p,ext(shape(s>0?[[1.6,5],[2.35,5],[2.35,5.45],[1.6,5.45]]:[[-2.35,5],[-1.6,5],[-1.6,5.45],[-2.35,5.45]]),-.65,-.55),s<0?pipeI:pipeE);}}

// Клапаны с пружинами и толкателями
const valve={};
{const p=part('valves',[0,2.4,0],['cams','head','piston'],[0,5.5,0],7);
 const vi=mat(p,{color:'#8fc0de',roughness:.22}),ve=mat(p,{color:'#c98d72',roughness:.28}),sp=mat(p,{color:'#dfe3e5',roughness:.22,metalness:.9}),bk=mat(p,{color:'#7b858b',roughness:.25});
 const v=[[0,0],[.33,0],[.34,.03],[.27,.1],[.14,.19],[.07,.32],[.05,.5],[.05,1.72],[0,1.72]];
 class Helix extends THREE.Curve{getPoint(t){const a=t*TAU*4.5;return new THREE.Vector3(Math.cos(a)*.25,t,Math.sin(a)*.25)}}
 const hx=new THREE.TubeGeometry(new Helix,170,.034,8);
 for(const[k,s,mm]of[['in',-1,vi],['ex',1,ve]]){
  const g=new THREE.Group();g.position.set(s*SX,SY,0);g.rotation.z=-s*TILT;p.g.add(g);
  const mv=new THREE.Group();g.add(mv);add(p,lathe(v,48),mm,mv);
  add(p,lathe([[0,1.66],[.3,1.66],[.3,1.5],[.36,1.5],[.36,1.83],[.34,1.85],[0,1.85]],48),bk,mv);
  valve[k]={mv,spring:add(p,hx,sp,g,[0,1.05,0])};}}

// Распредвалы
const camG={};
{const p=part('cams',[0,3.2,0],['valves'],[0,6.1,-.4],7.5,[.6,.35,1]);
 const m=mat(p,{color:'#d2d6d8',roughness:.2,metalness:.9}),c=mat(p,{color:'#b9a36e',roughness:.25});
 const q=[];for(let i=0;i<160;i++){const a=i/160*TAU,p0=a>Math.PI?a-TAU:a,h=RB+bump(p0),d=dBump(p0);q.push([h*Math.cos(a)-d*Math.sin(a),h*Math.sin(a)+d*Math.cos(a)])}
 for(const[k,s]of[['in',-1],['ex',1]]){const g=camG[k]=new THREE.Group();g.position.set(s*camX,camY,0);p.g.add(g);
  add(p,cyl(.13,2.5),m,g,[0,0,-.85],X90);add(p,bev(shape(q),-.17,.17,.02),c,g);add(p,cyl(.18,.07),m,g,[0,0,.3],X90);add(p,cyl(.18,.07),m,g,[0,0,-.5],X90);}}

// Цепь ГРМ
const CZ=-2.0,wheels=[],chain={};
{const p=part('chain',[0,.6,-2.3],['cams','crank'],[0,3.6,-1.8],17,[.55,.25,-1]);
 const m=mat(p,{color:'#a7afb4',roughness:.35}),d1=mat(p,{color:'#d5b25c',roughness:.3}),d2=mat(p,{color:'#4a5056',roughness:.35}),w=mat(p,{color:'#fff',metalness:0,roughness:.6});
 const pitch=.11,rc=16*pitch/TAU,rs=rc*2,cs=[[0,0,rc],[camX,camY,rs],[-camX,camY,rs]];
 for(const[i,c]of cs.entries()){const g=new THREE.Group();g.position.set(c[0],c[1],0);p.g.add(g);wheels.push(g);
  add(p,ext(gear(i?32:16,c[2]-.05,c[2]+.035,i?.13:.17,i?holes(5,.33,.1):[]),CZ-.035,CZ+.035),m,g);
  for(const z of[-.045,.045])add(p,cyl(i?.055:.04,.02),w,g,[0,c[2]*(i?.86:.77),CZ+z],X90);}
 const pts=[],nrm=cs.map((c,i)=>{const e=cs[(i+1)%3],dx=e[0]-c[0],dy=e[1]-c[1];return Math.atan2(dy,dx)-Math.acos((c[2]-e[2])/Math.hypot(dx,dy))});
 cs.forEach((c,i)=>{let a=nrm[(i+2)%3],b=nrm[i];while(b<a)b+=TAU;for(let k=0;k<=24;k++){const t=lerp(a,b,k/24);pts.push([c[0]+Math.cos(t)*c[2],c[1]+Math.sin(t)*c[2]])}});
 pts.push(pts[0]);const S=[0];for(let i=1;i<pts.length;i++)S.push(S[i-1]+Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]));
 const len=S.at(-1),n=Math.round(len/pitch/2)*2;
 const at=s=>{s=((s%len)+len)%len;let i=1;while(S[i]<s)i++;const k=(s-S[i-1])/(S[i]-S[i-1]);return[lerp(pts[i-1][0],pts[i][0],k),lerp(pts[i-1][1],pts[i][1],k),Math.atan2(pts[i][1]-pts[i-1][1],pts[i][0]-pts[i-1][0])]};
 const lk=[d1,d2].map((mm,i)=>{const e=new THREE.InstancedMesh(new THREE.BoxGeometry(.105,.075,i?.17:.11),mm,n/2);e.frustumCulled=false;e.castShadow=true;e.userData.part='chain';p.g.add(e);p.meshes.push(e);return e});
 const M=new THREE.Matrix4;
 chain.set=th=>{for(let i=0;i<n;i++){const[x,y,a]=at(i*len/n-th*rc);M.makeRotationZ(a).setPosition(x,y,CZ);lk[i%2].setMatrixAt(i>>1,M)}lk.forEach(e=>{e.instanceMatrix.needsUpdate=true;e.computeBoundingSphere()})}}

// Свеча
{const p=part('plug',[0,4.7,.6],['head','piston','block'],[0,5.45,0],8);
 const m=mat(p,{color:'#c9ced1',roughness:.25,metalness:.9}),w=mat(p,{color:'#f4f2ec',metalness:0,roughness:.18}),e=mat(p,{color:'#7d8488'});
 const y=4.9;
 add(p,lathe([[0,y-.02],[.075,y-.02],[.09,y+.02],[.09,y+.6],[.17,y+.62],[.17,y+.72],[0,y+.72]]),m);
 for(let i=0;i<7;i++)add(p,new THREE.TorusGeometry(.09,.013,6,28),e,null,[0,y+.08+i*.07,0],X90);
 add(p,cyl(.21,.2,.21,6),m,null,[0,y+.8,0]);
 add(p,lathe([[.14,y+.9],[.14,y+1.02],[.12,y+1.06],[.13,y+1.12],[.11,y+1.17],[.12,y+1.24],[.1,y+1.29],[.11,y+1.36],[.085,y+1.42],[.075,y+1.72],[0,y+1.74]]),w);
 add(p,cyl(.05,.18),m,null,[0,y+1.82,0]);
 add(p,cyl(.022,.08),e,null,[0,y-.05,0]);
 add(p,new THREE.BoxGeometry(.025,.17,.05),e,null,[.075,y-.095,0]);add(p,new THREE.BoxGeometry(.1,.025,.05),e,null,[.035,y-.172,0]);}

// Поддон
{const p=part('sump',[0,-2.0,0],['crank','rod','block'],[0,-.1,0],10,[.4,.25,1]);
 const m=mat(p,{color:'#4f565b',roughness:.5}),cut=mat(p,ENAMEL),oil=mat(p,{color:'#c98312',metalness:0,roughness:.08,opacity:.82}),b=mat(p,{color:'#c3c8cb'});
 const o=[[1.95,-.1],[1.95,-.2],[1.75,-.2],[1.75,-.5],[1.45,-1.95]],i=[[1.33,-1.83],[1.62,-.48],[1.62,-.1]];
 add(p,ext(shape([...o,...mir(o),...mir(i),...i]),-1.5,0),[cut,m]);
 add(p,ext(shape([...o,...mir(o)]),-1.62,-1.5),m);
 add(p,ext(shape([[1.33,-1.83],[1.42,-1.42],[-1.42,-1.42],[-1.33,-1.83]]),-1.5,-.02),oil).castShadow=false;
 add(p,cyl(.11,.12,.11,6),b,null,[.8,-2,-.8]);}

/* ───────── Эффекты: газ, искра, жидкости, стрелки ───────── */
let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
function dots(n,r,mt){const e=new THREE.InstancedMesh(new THREE.SphereGeometry(r,10,8),mt||new THREE.MeshBasicMaterial({toneMapped:false}),n);e.frustumCulled=false;for(let i=0;i<n;i++)e.setColorAt(i,new THREE.Color('#fff'));scene.add(e);
 const M=new THREE.Matrix4,c=new THREE.Color;return{e,n,set(i,x,y,z,s,col){M.makeScale(s,s,s).setPosition(x,y,z);e.setMatrixAt(i,M);e.setColorAt(i,col||c)},done(){e.instanceMatrix.needsUpdate=true;e.instanceColor.needsUpdate=true}}}
const gas=dots(240,.034),fluid=dots(170,.04);
const P=Array.from({length:240},()=>({r:Math.sqrt(rnd())*.88,a:rnd()*TAU,h:.04+rnd()*.92,d:rnd(),z:(rnd()-.5)*.5,k:rnd()*TAU,j:rnd()-.5}));
const cB=new THREE.Color('#63b3e4'),cP=new THREE.Color('#d9e2f2'),cF=new THREE.Color('#ffb04a'),cR=new THREE.Color('#e0592a'),cG=new THREE.Color('#a39a92'),cO=new THREE.Color('#e39a1d'),cH=new THREE.Color('#ff5a3c'),col=new THREE.Color;
function along(q,t,o){t=clamp(t)*(q.length-1);const i=Math.min(q.length-2,Math.floor(t)),k=t-i;for(let j=0;j<3;j++)o[j]=lerp(q[i][j],q[i+1][j],k);return o}
const V=[0,0,0];
function gasUpdate(th,time,vis){
  gas.e.visible=vis>.01;if(!gas.e.visible)return;
  const t=th/Math.PI,crown=pinY(th)+CROWN;
  P.forEach((p,i)=>{
    const x=p.r*Math.cos(p.a)+.02*Math.sin(time*3+p.k),z=p.r*Math.sin(p.a)+.02*Math.cos(time*2.6+p.k),top=roofY(x)-.05;
    const H=[x,lerp(crown+.05,top,p.h),z],pi=clamp((t-p.d*.72)/.4),qx=clamp((t-2.98-p.d*.66)/.36);let s=vis;
    if(qx>0){along([H,[.42,4.52,p.z*.5],[.72,5.02,p.z*.6],[1.4,5.23+p.j*.25,p.z*.6],[2.7,5.23+p.j*.4,p.z]],qx,V);if(qx>=1)s=0}
    else if(pi<1){along([[-2.7,5.23+p.j*.4,p.z],[-1.4,5.23+p.j*.25,p.z*.6],[-.72,5.02,p.z*.6],[-.42,4.52,p.z*.5],H],pi,V);if(pi<=0)s=0}
    else{V[0]=H[0];V[1]=H[1];V[2]=H[2]}
    if(t<2)col.copy(cB).lerp(cP,clamp(t-1));
    else{const b=(t-1.97)*9>Math.hypot(x,H[1]-4.8,z);b?col.copy(cF).lerp(cR,clamp((t-2.1)*1.1)).lerp(cG,clamp((t-2.75)*2)):col.copy(cP)}
    gas.set(i,V[0],V[1],V[2],s*(t>2&&t<2.9?1.35:1),col)});
  gas.done()}
const add2={transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false};
const fire=new THREE.Mesh(cyl(.96,1),new THREE.MeshBasicMaterial({color:'#ff7a22',...add2}));scene.add(fire);
const spark=new THREE.Group();scene.add(spark);
const bolt=new THREE.Mesh(new THREE.SphereGeometry(.045,14,12),new THREE.MeshBasicMaterial({color:'#e8f4ff',...add2})),halo=new THREE.Mesh(new THREE.SphereGeometry(.17,20,16),new THREE.MeshBasicMaterial({color:'#6fb4ff',opacity:.4,...add2}));
spark.add(bolt,halo);spark.position.set(0,4.79,.03);

const basic=(c,o=1)=>new THREE.MeshBasicMaterial({color:c,transparent:true,opacity:o,toneMapped:false,depthTest:false,depthWrite:false});
function arrow(c,len=.7){const g=new THREE.Group(),m=basic(c),a=new THREE.Mesh(cyl(.045,len-.2),m),b=new THREE.Mesh(new THREE.ConeGeometry(.13,.24,20),m);a.position.y=-(len-.2)/2;b.position.y=-(len-.1);b.rotation.x=Math.PI;g.add(a,b);g.renderOrder=5;a.renderOrder=b.renderOrder=5;g.m=m;return g}
const fx={};for(const id of order){fx[id]=new THREE.Group();fx[id].visible=false;scene.add(fx[id])}
const line=(q,c,o=.9)=>{const l=new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(q.map(v=>new THREE.Vector3(...v))),new THREE.LineBasicMaterial({color:c,transparent:true,opacity:o,toneMapped:false,depthTest:false}));l.renderOrder=4;return l};
const ball=(c,r=.07)=>{const b=new THREE.Mesh(new THREE.SphereGeometry(r,20,16),basic(c));b.renderOrder=6;return b};
const push=[-.5,0,.5].map(x=>{const a=arrow('#ffffff',.62);a.position.x=x;a.position.z=.4;fx.piston.add(a);return a});
const rodMid=th=>{const y=pinY(th);return[R*Math.sin(th)/2,(y+R*Math.cos(th))/2,.3]},ring360=f=>Array.from({length:120},(_,i)=>f(i/120*TAU));
fx.rod.add(line(ring360(rodMid),'#fff'),line(ring360(a=>[R*Math.sin(a),R*Math.cos(a),.3]),'#ff9a3c'),line([[0,L-R,.3],[0,L+R,.3]],'#63b3e4'));
const rb=[ball('#fff'),ball('#ff9a3c'),ball('#63b3e4')];fx.rod.add(...rb);
fx.crank.add(line(ring360(a=>[R*Math.sin(a),R*Math.cos(a),.5]),'#fff',.7));const cb=ball('#fff'),ca=arrow('#ff9a3c',1);fx.crank.add(cb,ca);
const glow=new THREE.Mesh(new THREE.TorusGeometry(1.86,.035,10,120),basic('#ff9a3c'));glow.position.z=-2.74;fx.flywheel.add(glow);
const cc={in:ball('#63b3e4',.06),ex:ball('#ff9a3c',.06)};fx.cams.add(cc.in,cc.ex);

function fluidUpdate(time,th){
  const m=iso==='block'?1:iso==='sump'?2:0;fluid.e.visible=m>0;if(!m)return;
  for(let i=0;i<fluid.n;i++){const p=P[i];
    if(m===1){const s=i%2?1:-1,t=(time*.16+p.d)%1,a=t<.5?0:(t-.5)*2;const ang=s*(Math.PI/2)*(1-smooth((t-.55)/.45)*.95);
      const y=1.65+t*2.65+p.j*.1;fluid.set(i,Math.sin(ang)*1.24,y,-Math.cos(ang)*1.24+.05+p.z*.1*(1-a),1.1*Math.sin(Math.PI*clamp(t*8,0,.5))*clamp((1-t)*9),col.copy(cB).lerp(cH,t))}
    else{const t=(time*.28+p.d)%1,s=p.j>0?1:-1;
      if(t<.45){const k=t/.45;along([[s*.95,-1.5,-1.35],[s*.5,-1.5,-1.35],[s*.12,-.35,-1.3],[0,0,-1.1],[R*Math.sin(th)*.9,R*Math.cos(th)*.9,.1]],k,V)}
      else{const k=(t-.45)/.55,x=(p.r+.2)*Math.cos(p.a)*1.1,y0=lerp(.9,.1,p.h);V[0]=x*Math.min(1,.4+k*2);V[1]=lerp(y0,-1.42,k*k);V[2]=.15+p.z*.8}
      fluid.set(i,V[0],V[1],V[2],1.15*clamp(t*20)*clamp((1-t)*20),cO)}}
  fluid.done()}


  // ---------- Состояние ----------
  let theta = .5, iso = null, ex = 0, exGoal = 0, isoK = 0, time = 0, hover = null, tween = null, frameE = 0;
function pose(th){
  const y=pinY(th);parts.piston.move.position.y=y;
  parts.rod.move.position.y=y;parts.rod.move.rotation.z=Math.asin(R*Math.sin(th)/L);
  parts.crank.move.rotation.z=parts.flywheel.move.rotation.z=-th;
  for(const[k,s,c]of[['in',-1,TH_IN],['ex',1,TH_EX]]){const l=camLift(th,c);valve[k].mv.position.y=-l;valve[k].spring.scale.y=.42-l;
    camG[k].rotation.z=Math.atan2(-UY,-s*UX)-camPhase(th,c)}
  wheels[0].rotation.z=-th;wheels[1].rotation.z=wheels[2].rotation.z=-th/2;chain.set(th)}

function effects(th,t){
  const vis=Math.max(clamp(1-ex*(1-isoK)*6),0)*(iso&&!['piston','rod','head','valves','plug'].includes(iso)?1-isoK:1);
  gasUpdate(th,time,vis);
  const burn=th>TAU?Math.exp(-(th-TAU)*1.5)*clamp((th-TAU)*6):0,cr=pinY(th)+CROWN;
  fire.visible=vis*burn>.01;fire.material.opacity=burn*.4*vis;fire.scale.y=Math.max(.05,4.62-cr);fire.position.y=(4.62+cr)/2;
  flash.intensity=burn*26*vis;
  const sp=th>TAU-.3&&th<TAU+.12;spark.visible=sp&&vis>.3;if(sp)spark.scale.setScalar(.7+.6*Math.random());
  for(const id of order)fx[id].visible=iso===id&&isoK>.6;
  const st=Math.floor(t);
  push.forEach((a,i)=>{const k=st===2?1-(t-2)*.7:0;a.visible=k>0;a.position.y=cr+.68+(i===1?.1:0)+.05*Math.sin(time*9);a.m.opacity=k});
  const pin=[R*Math.sin(th),R*Math.cos(th)];
  rb[0].position.set(...rodMid(th));rb[1].position.set(...pin,.3);rb[2].position.set(0,pinY(th),.3);
  cb.position.set(...pin,.5);ca.visible=st===2;ca.position.set(...pin,.5);ca.rotation.z=-th-Math.PI/2+Math.PI;ca.m.opacity=1-(t-2)*.6;
  glow.material.opacity=st===2?t-2:lerp(1,.12,((t+1)%4)/3);
  for(const[k,s,c]of[['in',-1,TH_IN],['ex',1,TH_EX]]){const p=camPhase(th,c),l=bump(p),o=dBump(p),d=1.85-l;cc[k].visible=l>.003;cc[k].position.set(s*SX+s*UX*d+UY*o,SY+UY*d-s*UX*o,.2)}
  fluidUpdate(time,th)}


  // ---------- Камера: размер берём у блока на странице, а не у окна ----------
  const DIR = [.5, .24, 1];
  const ctl = new THREE.OrbitControls(camera, canvas);
  ctl.enableDamping = true;
  ctl.dampingFactor = .08;
  ctl.enableZoom = ctl.enablePan = false; // колесо и палец листают страницу
  canvas.style.touchAction = "pan-y";
  ctl.addEventListener("start", () => { tween = null; });
  const fit = (d) => d * Math.max(1, .86 / camera.aspect);
  const overview = (e) => ({ t: new THREE.Vector3(0, lerp(2.65, 3, e), lerp(-.4, -.2, e)), d: fit(lerp(17.4, 23, e)) });

  function flyTo(t, d, dir, sec = 1.2) {
    const from = camera.position.clone().sub(ctl.target);
    const v = dir ? new THREE.Vector3(...dir) : from.clone();
    tween = { k: 0, sec: calm.matches ? .001 : sec, t0: ctl.target.clone(), t1: t.clone(), s0: new THREE.Spherical().setFromVector3(from), s1: new THREE.Spherical().setFromVector3(v.normalize().multiplyScalar(d)) };
    let a = tween.s1.theta - tween.s0.theta;
    while (a > Math.PI) a -= TAU;
    while (a < -Math.PI) a += TAU;
    tween.s1.theta = tween.s0.theta + a;
  }

  function look(sec) {
    if (iso) { const p = parts[iso]; flyTo(p.focus, fit(p.dist * .85), p.dir || DIR, sec); }
    else { const o = overview(exGoal); flyTo(o.t, o.d, sec ? null : DIR, sec); }
  }

  function resize() {
    const w = stage.clientWidth, h = stage.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    look(.001);
    draw(0);
  }

  // ---------- Кадр ----------
  function draw(dt) {
    time += dt;
    if (!calm.matches) theta = (theta + 2.2 * dt) % (TAU * 2);
    ex += (exGoal - ex) * (calm.matches ? 1 : 1 - Math.exp(-dt * 4));
    if (Math.abs(exGoal - ex) < .0005) ex = exGoal;
    isoK += ((iso ? 1 : 0) - isoK) * (calm.matches ? 1 : 1 - Math.exp(-dt * 4));
    if (!iso && isoK < .002) isoK = 0;
    if (iso && isoK > .998) isoK = 1;
    const e = smooth(ex) * (1 - smooth(isoK));
    pose(theta);
    for (const id of order) {
      const p = parts[id];
      p.g.position.copy(p.off).multiplyScalar(e);
      const goal = !iso || id === iso ? 1 : parts[iso].ctx.includes(id) ? .13 : 0;
      p.w += (goal - p.w) * (calm.matches ? 1 : 1 - Math.exp(-dt * 5));
      if (Math.abs(goal - p.w) < .004) p.w = goal;
      p.g.visible = p.w > .005;
      for (const m of p.mats) {
        const o = m.opacity = p.w * m.userData.base, tr = o < .985;
        if (m.transparent !== tr) { m.transparent = tr; m.needsUpdate = true; }
        m.depthWrite = p.w > .6 && m.userData.base === 1;
        m.emissive.set(hover === id && iso !== id ? "#5a2a1c" : "#000");
      }
      for (const q of p.meshes) q.castShadow = p.w > .6 && !(q.material.userData?.base < 1);
    }
    effects(theta, theta / Math.PI);
    if (!iso && !tween && Math.abs(ex - frameE) > .0005) {
      const a = overview(frameE), b = overview(ex), v = camera.position.clone().sub(ctl.target).multiplyScalar(b.d / a.d);
      ctl.target.add(b.t.sub(a.t));
      camera.position.copy(ctl.target).add(v);
    }
    frameE = ex;
    if (tween) {
      tween.k = Math.min(1, tween.k + dt / tween.sec);
      const k = smooth(tween.k), a = tween.s0, b = tween.s1;
      ctl.target.lerpVectors(tween.t0, tween.t1, k);
      camera.position.setFromSpherical(new THREE.Spherical(lerp(a.radius, b.radius, k), lerp(a.phi, b.phi, k), lerp(a.theta, b.theta, k))).add(ctl.target);
      if (tween.k === 1) tween = null;
    }
    ctl.update();
    renderer.render(scene, camera);
  }

  // Считаем кадры, только пока двигатель виден на экране
  let last = 0, id = 0, seen = false;
  // Слабый телефон не успевает: считаем кадры и сначала рисуем меньше точек, затем убираем тени
  let ratio = Math.min(devicePixelRatio, 2), count = 0, since = 0;
  function ease(now) {
    if (!count++) { since = now; return; }
    if (count < 30) return;
    const slow = (now - since) / (count - 1) > 30; // меньше 33 кадров в секунду
    count = 0;
    if (!slow) return;
    if (ratio > 1) { ratio = Math.max(1, ratio - .5); renderer.setPixelRatio(ratio); resizeOnly(); }
    else if (key.castShadow) key.castShadow = false;
  }
  const resizeOnly = () => renderer.setSize(stage.clientWidth, stage.clientHeight, false);
  function loop(now) {
    id = requestAnimationFrame(loop);
    ease(now);
    draw(Math.min(.05, (now - last) / 1000));
    last = now;
  }
  new IntersectionObserver(([e]) => {
    if (e.isIntersecting === seen) return;
    seen = e.isIntersecting;
    cancelAnimationFrame(id);
    if (seen) { last = performance.now(); count = 0; id = requestAnimationFrame(loop); }
  }).observe(stage);

  // ---------- Нажатие на деталь ----------
  const ray = new THREE.Raycaster(), mouse = new THREE.Vector2();
  let down = null;
  function hit(e) {
    const r = canvas.getBoundingClientRect();
    mouse.set((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2);
    ray.setFromCamera(mouse, camera);
    const list = order.filter((i) => parts[i].w > .6).flatMap((i) => parts[i].meshes.filter((m) => m.visible));
    return ray.intersectObjects(list, false)[0]?.object.userData.part || null;
  }
  canvas.addEventListener("pointerdown", (e) => { down = [e.clientX, e.clientY]; });
  canvas.addEventListener("pointercancel", () => { down = null; });
  canvas.addEventListener("pointerup", (e) => {
    if (down && Math.hypot(e.clientX - down[0], e.clientY - down[1]) < 6) { const p = hit(e); if (p) onPick(p); }
    down = null;
  });
  canvas.addEventListener("pointermove", (e) => {
    if (e.pointerType === "touch" || e.buttons) return;
    hover = hit(e);
    canvas.classList.toggle("hit", !!hover);
  });
  canvas.addEventListener("pointerleave", () => { hover = null; });

  camera.position.set(...DIR).normalize().multiplyScalar(20).add(new THREE.Vector3(0, 2.5, 0));
  ctl.target.set(0, 2.5, 0);
  resize();
  new ResizeObserver(resize).observe(stage);
  stage.append(canvas);

  return {
    order, draw,
    explode(v) { exGoal = v; },
    isolate(part) { iso = part; hover = null; look(1.2); if (!part) frameE = ex; }
  };
};
