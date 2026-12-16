import assert from "node:assert/strict";
import {readFileSync as read} from "node:fs";
import {createHash} from "node:crypto";
import {createServer} from "vite";
const sha=b=>createHash("sha256").update(b).digest("hex");
const json=p=>JSON.parse(read(p));
const [field,candidateFile]=process.argv.slice(2);
assert(field&&candidateFile,"usage: node tests/m02-s43-farm-bypass-build.mjs <pinned districts.json> <s43 survey geometry> <north elbow candidate.json>");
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
const L=10.5, ramp=3.5,g0=t[1]/n,g1=.1;
const y=m=>p[1]+(m<ramp?g0*m+(g1-g0)*m*m/(2*ramp):(g0+g1)*ramp/2+(m-ramp)*g1);
const center=m=>[p[0]+m*ux,y(m),p[2]+m*uz],grade=m=>g0+(g1-g0)*Math.min(1,m/ramp);
const ctrl=(a,g,d)=>[a[0]+d*ux,a[1]+d*g,a[2]+d*uz];
const edges=[[0,ramp],[ramp,L]].map(([a,b],i)=>({id:"m02.return.s43.cw-ring."+i,points:[center(a),ctrl(center(a),grade(a),(b-a)/3),ctrl(center(b),grade(b),-(b-a)/3),center(b)]}));
const lane=compileFixedRailLane("main",edges,.16,6,0),len=lane.lengthM;
const a0=lane.at(0),a1=lane.at(len),dot=a0.tangent.reduce((u,v,i)=>u+v*t[i],0);
assert(dot>.99985&&Math.hypot(...a0.position.map((a,i)=>a-p[i]))<.001);
const loc=(s,w,h=0)=>{const pos=lane.at(s).position;return [pos[0]-w*uz,pos[1]+h,pos[2]+w*ux]};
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
 parts.push({id:"m02.return.s43.cw-ring."+id,role,vertices,indices:face});
}
for(const [k,station] of [[0,.8],[1,9.15]]){
 const samples=[-.42,0,.42].flatMap(d=>[-2,-1.63,-1.32,0,1.32,1.63,2].map(w=>{const [x,y,z]=loc(station+d,w);return [x,mesh(x,z),z]}));
 assert(samples.every(([x,y,z])=>dry(x,z)&&keep(x,z)&&!solid(x,y,z)),JSON.stringify({station,samples}));
 const base=Math.min(...samples.map(p=>p[1]))-.20-loc(station,0)[1];
 const title="foot"+k;for(const w of [-1.34,1.34])part(title+"."+w,station-.42,station+.42,w-.30,w+.30,base,-.22,"founded-abutment");
 part("crosshead"+k,station-.42,station+.42,-2.02,2.02,-.55,-.13,"grounded-bearing-crosshead");
 foot.push({station,samples,embedM:.20});
}
const panels=Math.ceil(len/.65);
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
for(const [k,station] of [[0,.8],[1,9.15]])for(const w of [-1.85,1.85])part("post"+k+"."+w,station-.14,station+.14,w-.115,w+.115,-.21,1.20,"truss-end-load-transfer");
const guards=[];
for(let i=0;i<=160;i++)for(const v of [-1.94,-.97,0,.97,1.94]){
 const d=len*i/160, [x,y,z]=loc(d,v);
 assert(dry(x,z)&&!solid(x,y,z)&&y-mesh(x,z)>1.5);
 if(reserved(x,z,.3))assert(dd(x,z).d<3,"another reserve, not this road");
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
const q={x:0,y:Math.sin(-Math.atan2(uz,ux)/2),z:0,w:Math.cos(-Math.atan2(uz,ux)/2)};
const box=new R.Cuboid(1.722,1.145,1.167),pos=d=>{const [x,y,z]=loc(d,0,1.63);return {x,y,z}};
for(const dir of [1,-1])for(let i=0;i<112;i++){
 const a=(dir===1?i:112-i)*(len-1.76)/112,b=a+dir*(len-1.76)/112,A=pos(a),B=pos(b);
 const hit=world.castShape(A,q,{x:B.x-A.x,y:B.y-A.y,z:B.z-A.z},box,.022,1,true);
 assert(!hit,JSON.stringify({dir,a,handle:hit?.collider.handle,owner:owners.get(hit?.collider.handle),A,B,q,toi:hit?.time_of_impact,w1:hit?.witness1,w2:hit?.witness2,overlap:world.intersectionWithShape(A,q,box)?.handle}));bodySweep++;
}
for(let i=-10;i<=180;i++)for(const w of [-.53,.53]){
 const d=i<0?i*.02:.008+(len-.022)*i/180;
 const [x,y,z]=d<0?[p[0]+d*ux-w*uz,p[1]+d*g0+.38,p[2]+d*uz+w*ux]:loc(d,w,.38);
 const rr=world.castRay(new R.Ray({x,y,z},{x:0,y:-1,z:0}),.38,true,undefined,undefined,undefined,undefined,c=>heads.has(c.handle));
 assert(rr,"running heads "+d);rays++;err=Math.max(err,Math.abs(rr.timeOfImpact-.174));
}
assert(err<.002);
const [fx,fy,fz]=loc(4.90,0,1.08), obstruction=world.createCollider(R.ColliderDesc.cuboid(.27,.58,.30).setTranslation(fx,fy,fz));world.step();
const a=pos(2), b=pos(5.1), ob=world.castShape(a,q,{x:b.x-a.x,y:b.y-a.y,z:b.z-a.z},box,.022,1,true);
assert(ob?.collider.handle===obstruction.handle&&ob.time_of_impact>0&&ob.time_of_impact<1);
const physicalStopControl=ob.time_of_impact;world.free();
console.log(JSON.stringify({schema:"windstars.m02.return.cw-ring-span.v1",state:"closed rev2; numeric diagonals, actual global-position native sweep PASS with per-part collider origins; Web and pedestrian touch NOT RUN",source:{farmBypass:sha(read(process.argv[4])),terrain:sha(read(field))},geometry:{id:"m02.return.s43.cw-ring",revision:2,gaugeM:1.06,edges,parts,foundations:foot,links:[],lengthM:len,grade:Math.max(...lane.edges.map(e=>e.grade)),sockets:[{id:"m02.return.s43.cw-ring.south",position:a0.position,tangent:a0.tangent.map(x=>-x),lockedClosed:true,peer:old.geometry.sockets[1].id},{id:"m02.return.s43.cw-ring.north",position:a1.position,tangent:a1.tangent,lockedClosed:true}],pedestrian:{id:w.id,width:w.width,guardSamples:guards.length,underBeamMinM:minClear,bothBankNoPiersInOldWay:true,reserveUnchanged:true,requiredClearM:2.4,straightHalfMUnderdeckNegative:{pointsBelow:oldBelow}},native:{frame:"global metre poses, centroid-relative per-part mesh buffers",bodySweep,rays,err,physicalStopControl,numericNondegenerateTriangles:parts.reduce((a,p)=>a+p.indices.length/3,0)}},invalid:"No map links, opening, or change to real old walking trail."}));
}finally{await s.close()}
