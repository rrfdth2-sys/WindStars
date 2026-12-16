import assert from "node:assert/strict";
import {readFileSync as read} from "node:fs";
import {createHash} from "node:crypto";
import {createServer} from "vite";
const sha=b=>createHash("sha256").update(b).digest("hex");
const json=p=>JSON.parse(read(p));
const [field,candidateFile,farmFile,oldFile,houseFile]=process.argv.slice(2);
assert(field&&candidateFile,"usage: node tests/m02-s43-cw-ring-side-tail-build.mjs <pinned districts.json> <s43 survey geometry> <farm candidate.json> <bridge rev2.json> <actual loft GLB>");
assert.equal(sha(read(field)),"5f8dda3f718691496ee73b17378a9d4e8ba35e2ba39e227682b01fe52da21fd4");
const g="studio/examples/m02/jade-west-return.geometry.json";
assert.equal(sha(read(g)),"2245bee6f908f51fa99b16ec0e435e4ae42f91894bdec0753332222953e984e1");
const districts=json(field);
globalThis.location={search:"?studio=2"};
globalThis.sessionStorage={getItem:()=>JSON.stringify({districts,id:"creekwind",start:districts.find(p=>p.id==="creekwind").start})};
const s=await createServer({configFile:false,logLevel:"error",appType:"custom",server:{middlewareMode:true,watch:null,hmr:false},optimizeDeps:{noDiscovery:true,include:[]},define:{__WS_PRIVATE_CREEK__:"false",__WS_PRIVATE_FACADES__:"false"}});
try{
const {height,path,reserved}=await s.ssrLoadModule("/src/land.ts");
const {waters}=await s.ssrLoadModule("/src/cartography/water/map.ts");
const {withinWorld}=await s.ssrLoadModule("/src/cartography/active.ts");
const mesh=(x,z)=>{const a=Math.floor(x),b=Math.floor(z),i=x-a,j=z-b,y1=height(a+1,b),y2=height(a,b+1);return i+j<1?(1-i-j)*height(a,b)+i*y1+j*y2:(i+j-1)*height(a+1,b+1)+(1-i)*y2+(1-j)*y1};
assert.equal(sha(read(process.argv[4])),"6db213e41fac57d7c1597ab0b6c0f91e8495435cec546f80acd4a19509d9cb13");
const old=json(process.argv[4]),p=old.geometry.sockets[1].position,t=old.geometry.sockets[1].tangent,n=Math.hypot(t[0],t[2]),ux=t[0]/n,uz=t[2]/n;
const w=districts.find(d=>d.id==="creekwind").ways.find(w=>w.id==="cw-ring");
function dd(x,z){
 let best=Infinity,result=null;
 for(let j=1;j<w.points.length;j++){
  const a=w.points[j-1], b=w.points[j],dx=b[0]-a[0],dz=b[2]-a[2],f=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[2])*dz)/(dx*dx+dz*dz)));
  const q=a.slice(0,3).map((v,i)=>v+f*(b[i]-v)),d=Math.hypot(x-q[0],z-q[2]);if(d<best){best=d;result=q;}
 }
 return {d:best,q:result};
}

const {compileFixedRailLane}=await s.ssrLoadModule("/src/cartography/rail-line.ts");
assert.equal(sha(read(oldFile)),"638c4bfc9af606959e8a0ebf47825432d480578d98e7897661ff18543780b2ee");
const original=json(oldFile).geometry,oldLane=compileFixedRailLane("main",original.edges,.16,6,0);
const {railFrame}=await s.ssrLoadModule("/src/cartography/rail-volume.ts");
const ramp=3.5,g0=t[1]/n,g1=.10,RAD=6.70,shift=2.36,A=Math.acos(1-shift/(2*RAD)),h0=Math.atan2(uz,ux);
const V0=1.03,L1=RAD*A,endStraight=2.25;
const y=m=>p[1]+(m<ramp?g0*m+(g1-g0)*m*m/(2*ramp):(g0+g1)*ramp/2+(m-ramp)*g1);
const grade=m=>g0+(g1-g0)*Math.min(1,m/ramp);
let X=p[0],Z=p[2],H=h0,S=0;
const edges=[{length:V0,direction:0},{length:L1,direction:-1},{length:L1,direction:1},{length:endStraight,direction:0}].map(({length,direction},i)=>{
 const T=H+direction*length/RAD,from=[X,y(S),Z],g=grade(S),q=direction?4*RAD*Math.tan(length/RAD/4)/3:length/3;
 if(direction){
   X+=RAD*(Math.sin(T)-Math.sin(H))/direction;
   Z-=RAD*(Math.cos(T)-Math.cos(H))/direction;
 }else{X+=length*Math.cos(H);Z+=length*Math.sin(H);}
 S+=length;
 const to=[X,y(S),Z],line={id:"m02.return.s43.cw-ring-side-tail."+i,points:[from,[from[0]+q*Math.cos(H),from[1]+q*g,from[2]+q*Math.sin(H)],[X-q*Math.cos(T),to[1]-q*grade(S),Z-q*Math.sin(T)],to]};
 H=T;return line;
});
const lane=compileFixedRailLane("main",edges,.16,6,0),len=lane.lengthM;
const a0=lane.at(0),a1=lane.at(len),dot=a0.tangent.reduce((u,v,i)=>u+v*t[i],0);
assert(dot>.99985&&Math.hypot(...a0.position.map((a,i)=>a-p[i]))<.001);
const loc=(s,w,h=0)=>{const {position:q,tangent:t}=lane.at(s),n=Math.hypot(t[0],t[2]);return [q[0]-w*t[2]/n,q[1]+h,q[2]+w*t[0]/n]};
const roots=districts.flatMap(d=>d.features).filter(f=>f.solid&&/Tree|Pine/.test(f.model??"")).map(f=>({id:f.id,x:f.points[0][0],z:f.points[0][2],r:.35*f.scale,lo:f.points[0][1],hi:f.points[0][1]+5*f.scale}));
const raw=json("src/world/plots.json"),rocks=raw.stones.map(([x,z,r],i)=>({id:"stone."+i,x,z,r:.8*r,lo:height(x,z)-1,hi:height(x,z)+.78*r}));
const objects=[...roots,...rocks];
const solid=(x,y,z)=>objects.some(o=>y>=o.lo-.16&&y<=o.hi+.16&&Math.hypot(x-o.x,z-o.z)<o.r+.16);
const dry=(x,z)=>withinWorld(x,z)&&!waters.surface(x,z,10.35);
const keep=(x,z)=>!reserved(x,z,.3)&&dd(x,z).d>w.width/2+1.32;
const parts=[],foot=[];
const face=[0,1,2,0,2,3,4,6,5,4,7,6,0,4,5,0,5,1,1,5,6,1,6,2,2,6,7,2,7,3,3,7,4,3,4,0];
function part(id,s0,s1,w0,w1,b,h,role,g=b,f=h){
 const vertices=[[s0,w0,b],[s0,w1,b],[s0,w1,h],[s0,w0,h],[s1,w0,g],[s1,w1,g],[s1,w1,f],[s1,w0,f]].map(x=>loc(...x));
 parts.push({id:"m02.return.s43.cw-ring-rev3."+id,role,vertices,indices:face});
}
for(const k of [0,1]){
 const options=k===0?[.80]:[len-1.05,len-1.85,len-2.55,len-.64];
 const picks=options.map(station=>({station,samples:[-.42,0,.42].flatMap(d=>[-1.64,-1.34,-1.04,1.04,1.34,1.64].map(w=>{const [x,y,z]=loc(station+d,w);return [x,mesh(x,z),z]}))}));
 const found=picks.find(q=>q.samples.every(([x,y,z])=>dry(x,z)&&keep(x,z)&&!solid(x,y,z)));
 assert(found,JSON.stringify(picks.map(p=>({s:p.station,blocked:p.samples.filter(([x,y,z])=>!dry(x,z)||!keep(x,z)||solid(x,y,z))}))));
 const {station,samples}=found;
 const base=Math.min(...samples.map(p=>p[1]))-.20-loc(station,0)[1];
 const title="foot"+k;for(const w of [-1.34,1.34])part(title+"."+w,station-.42,station+.42,w-.30,w+.30,base,-.22,"founded-abutment");
 part("crosshead"+k,station-.42,station+.42,-2.02,2.02,-.55,-.13,"grounded-bearing-crosshead");
 foot.push({station,samples,embedM:.20});
}
const panels=Math.ceil(len/.43);
for(let i=0;i<panels;i++){
 const a=len*i/panels,b=len*(i+1)/panels;
 part("deck"+i,a,b,-1.96,1.96,-.25,-.025,"shallow-deck");
 for(const w of [-.53,.53])part("head"+i+"."+w,a,b,w-.037,w+.037,.05,.206,"running-head");
 for(const w of [-1.85,1.85]){
   part("lower"+i+"."+w,a,b,w-.10,w+.10,-.22,.10,"outer-low-chord");
   part("upper"+i+"."+w,a,b,w-.09,w+.09,1.02,1.26,"outer-high-chord");
   if(i%2===0)part("diagonal"+i+"."+w,a,Math.min(len,b+(b-a)),w-.065,w+.065,0,.17,"outer-truss-diagonal",1,1.16);
   else part("diagonal"+i+"."+w,a,Math.min(len,b+(b-a)),w-.065,w+.065,1,1.16,"outer-truss-diagonal",0,.17);
 }
}
for(const [k,{station}] of foot.entries())for(const w of [-1.85,1.85])part("post"+k+"."+w,station-.14,station+.14,w-.115,w+.115,-.21,1.20,"truss-end-load-transfer");
const guards=[];
for(let i=0;i<=160;i++)for(const v of [-1.94,-.97,0,.97,1.94]){
 const d=len*i/160, [x,y,z]=loc(d,v);
 assert(dry(x,z)&&!solid(x,y,z)&&y-mesh(x,z)>1.5);
 if(reserved(x,z,.3))assert(dd(x,z).d<3,JSON.stringify({x,z,"another reserve":dd(x,z)}));
 if(dd(x,z).d<w.width/2+.4)guards.push({d,x,z,walkingY:Math.max(mesh(x,z),dd(x,z).q[1]),nominalUnder:y-.25});
}
assert(guards.length>40);
// Also used by native runtime; reject bad mesh data before Float32 (it
// would otherwise silently turn a stale string / undefined into NaN).
for(const p of parts){
 assert(typeof p.role==="string"&&p.role.length>0);
 assert(p.vertices.flat().every(Number.isFinite));
 for(let j=0;j<p.indices.length;j+=3){
  const [a,b,c]=p.indices.slice(j,j+3).map(i=>p.vertices[i]);
  const U=b.map((v,i)=>v-a[i]), V=c.map((v,i)=>v-a[i]);
  assert(Math.hypot(U[1]*V[2]-U[2]*V[1],U[2]*V[0]-U[0]*V[2],U[0]*V[1]-U[1]*V[0])>1e-6,p.id+" degenerate triangle");
 }
}
const R=(await import("../node_modules/@dimforge/rapier3d-compat/rapier.es.js")).default;await R.init();
const local=(x,y,z)=>[(x-p[0])*ux+(z-p[2])*uz,y-p[1],-(x-p[0])*uz+(z-p[2])*ux];
const vec=(x,y,z)=>{const a=local(x,y,z);return {x:a[0],y:a[1],z:a[2]}};
const world=new R.World({x:0,y:0,z:0}),heads=new Set(),realStructure=new Set(),owners=new Map();
for(const p of [...old.geometry.parts,...parts]){
 const ctr=p.vertices.reduce((r,a)=>r.map((x,i)=>x+a[i]/p.vertices.length),[0,0,0]);
 const c=world.createCollider(R.ColliderDesc.trimesh(Float32Array.from(p.vertices.flatMap(a=>a.map((v,i)=>v-ctr[i]))),Uint32Array.from(p.indices)).setTranslation(...ctr));
 owners.set(c.handle,p.id);
 (p.role==="running-head"?heads:realStructure).add(c.handle);
}
for(const o of objects.filter(q=>q.x>313&&q.x<328&&q.z>102&&q.z<118))world.createCollider(R.ColliderDesc.cylinder((o.hi-o.lo)/2,o.r).setTranslation(o.x,(o.hi+o.lo)/2,o.z));
world.step();
let minClear=Infinity,blocked=0,oldBelow=0,sample=0;
for(const g of guards){
 const ray=new R.Ray({x:g.x,y:g.walkingY+.035,z:g.z},{x:0,y:1,z:0});
 const h=world.castRay(ray,4,true,undefined,undefined,undefined,undefined,c=>realStructure.has(c.handle));
 assert(h,JSON.stringify(g));const c=h.timeOfImpact+.035; minClear=Math.min(minClear,c);
 if(c<2.4)blocked++;
 if((p[1]+(g.x-p[0])*g0/ux-.5)-g.walkingY<2.4)oldBelow++;
}
assert(blocked===0&&oldBelow>10,{minClear,blocked,oldBelow});
let rays=0,err=0,bodySweep=0;
const T=await import("three"), V=T.Vector3,Q=T.Quaternion,G=T.Matrix4,up=new V(0,1,0);
const B=read(houseFile),m0=B.readUInt32LE(12),gl=JSON.parse(B.subarray(20,20+m0)),bin=28+m0;
assert.equal(sha(B),"aeec7c41d2c03b1308a59cd4e84f3f9057059f697f24097debe98229d5b77167");
const prim=gl.meshes[0].primitives[0],pa=gl.accessors[prim.attributes.POSITION],ia=gl.accessors[prim.indices];
assert(ia.count===37*36&&pa.componentType===5126&&[5123,5125].includes(ia.componentType)&&(!gl.bufferViews[pa.bufferView].byteStride||gl.bufferViews[pa.bufferView].byteStride===12));
const off=r=>bin+(r.byteOffset??0)+(gl.bufferViews[r.bufferView].byteOffset??0);
const index=j=>ia.componentType===5125?B.readUInt32LE(off(ia)+j*4):B.readUInt16LE(off(ia)+j*2),vertex=j=>new V(...[0,1,2].map(i=>B.readFloatLE(off(pa)+index(j)*12+i*4)));
const houseWorld=new R.World({x:0,y:0,z:0}), seen=new Map(), base=new Q().setFromAxisAngle(up,-84*Math.PI/180),origin=new V(326,17.745,107);
for (let i=0;i<ia.count;i+=36){
 const A=vertex(i),X=vertex(i+1).sub(A),Y=vertex(i+5).sub(A),Z=A.clone().sub(vertex(i+7)),L=[X.length(),Y.length(),Z.length()];
 const C=A.clone().addScaledVector(X,.5).addScaledVector(Y,.5).addScaledVector(Z,-.5).applyQuaternion(base).add(origin);
 const q=base.clone().multiply(new Q().setFromRotationMatrix(new G().makeBasis(X.normalize(),Y.normalize(),Z.normalize())));
 if(i===36*36)assert(C.distanceTo(new V(326.16723633,22.82746696,108.59123230))<.000030);
 const c=houseWorld.createCollider(R.ColliderDesc.cuboid(...L.map(a=>a/2)).setTranslation(...C.toArray()).setRotation(q));seen.set(c.handle,i/36);
}
houseWorld.step();
const shell=(halfL,halfW)=>new R.Cuboid(halfL,(2.54-.352)/2,halfW),mid=(2.54+.352)/2;
function sweep(scene,geometry,body,spec,ext=0){
 const find=s=>{const f=railFrame(geometry.at(Math.min(s,geometry.lengthM)));if(s>geometry.lengthM)f.p.addScaledVector(f.f,s-geometry.lengthM);return f};
 const length=geometry.lengthM+(spec==="structure"?-1.72:ext),count=Math.ceil(length/.075),hits=[];
 for(const dir of [1,-1])for(let i=0;i<count;i++){
  const a=(dir===1?i:count-i)*length/count,b=a+dir*length/count,F=find(a),G=find(b),from=F.p.clone().addScaledVector(F.u,mid),to=G.p.clone().addScaledVector(G.u,mid);
  const h=scene.castShape(from,F.q,to.clone().sub(from),body,.022,1,true)?.collider??scene.intersectionWithShape(to,G.q,body);
  if(h)hits.push({a,b,dir,owner:spec==="structure"?owners.get(h.handle):seen.get(h.handle)});
 }
 return {sweeps:count*2,hits};
}
const oldHouse=sweep(houseWorld,oldLane,shell(1.22,.66),"house"),newHouse=sweep(houseWorld,lane,shell(1.22,.66),"house",.90),surveyedEnvelope=sweep(houseWorld,lane,shell(1.70,1.145),"house",0),native=sweep(world,lane,shell(1.70,1.145),"structure");
assert(oldHouse.hits.some(h=>h.owner===35)&&oldHouse.hits.some(h=>h.owner===36));
assert(newHouse.hits.length===0&&surveyedEnvelope.hits.length===0&&native.hits.length===0,JSON.stringify({newHouse:{...newHouse,hits:newHouse.hits.slice(0,3)},surveyedEnvelope:{...surveyedEnvelope,hits:surveyedEnvelope.hits.slice(0,3)},native:{...native,hits:native.hits.slice(0,3)}}));
bodySweep=native.sweeps;
houseWorld.free();
const q={x:0,y:Math.sin(-Math.atan2(uz,ux)/2),z:0,w:Math.cos(-Math.atan2(uz,ux)/2)},box=shell(1.70,1.145),pos=d=>{const [x,y,z]=loc(d,0,1.63);return {x,y,z}};
for(let i=-10;i<=180;i++)for(const w of [-.53,.53]){
 const d=i<0?i*.02:.008+(len-.022)*i/180;
 const [x,y,z]=d<0?[p[0]+d*ux-w*uz,p[1]+d*g0+.38,p[2]+d*uz+w*ux]:loc(d,w,.38);
 const rr=world.castRay(new R.Ray({x,y,z},{x:0,y:-1,z:0}),.38,true,undefined,undefined,undefined,undefined,c=>heads.has(c.handle));
 assert(rr,"running heads "+d);rays++;err=Math.max(err,Math.abs(rr.timeOfImpact-.174));
}
assert(err<.002,"wheel head thickness track error "+err);
const [fx,fy,fz]=loc(4.90,0,1.08), obstruction=world.createCollider(R.ColliderDesc.cuboid(.27,.58,.30).setTranslation(fx,fy,fz));world.step();
const a=pos(2), b=pos(5.1), ob=world.castShape(a,q,{x:b.x-a.x,y:b.y-a.y,z:b.z-a.z},box,.022,1,true);
assert(ob?.collider.handle===obstruction.handle&&ob.time_of_impact>0&&ob.time_of_impact<1);
const physicalStopControl=ob.time_of_impact;world.free();
console.log(JSON.stringify({schema:"windstars.m02.return.cw-ring-span.v1",state:"closed Rev3 lateral tail; genuine untouched cw-loft, native clear and real underside; production touch/operation NOT RUN",source:{farmBypass:sha(read(process.argv[4])),supersedesBridgeOnly:sha(read(oldFile)),terrain:sha(read(field))},geometry:{id:"m02.return.s43.cw-ring",revision:3,gaugeM:1.06,edges,parts,foundations:foot,links:[],lengthM:len,grade:Math.max(...lane.edges.map(e=>e.grade)),sockets:[{id:"m02.return.s43.cw-ring.south",position:a0.position,tangent:a0.tangent.map(x=>-x),lockedClosed:true,peer:old.geometry.sockets[1].id},{id:"m02.return.s43.cw-ring.north",position:a1.position,tangent:a1.tangent,lockedClosed:true}],pedestrian:{id:w.id,width:w.width,guardSamples:guards.length,underBeamMinM:minClear,bothBankNoPiersInOldWay:true,reserveUnchanged:true,requiredClearM:2.4,straightHalfMUnderdeckNegative:{pointsBelow:oldBelow}},native:{frame:"global metre poses, centroid-relative per-part mesh buffers",bodySweep,rays,err,physicalStopControl,lateralOffsetM:shift,sameStartPoseM:Math.hypot(...a0.position.map((x,i)=>x-original.sockets[0].position[i])),sameStartTangentDot:dot,foundingBentSpanM:foot[1].station-foot[0].station,roofPart36Source:"original GLB box, neither moved nor scaled",minimumRadiusM:Math.min(...lane.edges.map(e=>e.radius??Infinity)),originalHouseCOL:{id:"cw-loft",sha:sha(B),legacyBoxes:37,negativeCount:oldHouse.hits.length,negativeOwners:[...new Set(oldHouse.hits.map(p=>p.owner))],newLoadedSweeps:newHouse.sweeps,widerEnvelopeSweeps:surveyedEnvelope.sweeps},numericNondegenerateTriangles:parts.reduce((a,p)=>a+p.indices.length/3,0)}},invalid:"No map links, opening, or change to real old walking trail."}));
}finally{await s.close()}
