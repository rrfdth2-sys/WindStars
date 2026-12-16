import assert from "node:assert/strict";
import {readFileSync as read} from "node:fs";
import {createHash} from "node:crypto";
import {createServer} from "vite";
const sha=b=>createHash("sha256").update(b).digest("hex"),j=p=>JSON.parse(read(p));
const field=process.argv[2], file="studio/examples/m02/creekwind-south.route.json",route=j(file).map;
assert.equal(sha(read(field)),"5f8dda3f718691496ee73b17378a9d4e8ba35e2ba39e227682b01fe52da21fd4");
const D=j(field);globalThis.location={search:"?studio=2"};globalThis.sessionStorage={getItem:()=>JSON.stringify({districts:D,id:"creekwind",start:D.find(p=>p.id==="creekwind").start})};
const ssr=await createServer({configFile:false,logLevel:"error",appType:"custom",server:{middlewareMode:true,watch:null,hmr:false},optimizeDeps:{noDiscovery:true,include:[]},define:{__WS_PRIVATE_CREEK__:"false",__WS_PRIVATE_FACADES__:"false"}});
try{
const {height,path,reserved}=await ssr.ssrLoadModule("/src/land.ts");
const {waters}=await ssr.ssrLoadModule("/src/cartography/water/map.ts");
const {compileFixedRailLane}=await ssr.ssrLoadModule("/src/cartography/rail-line.ts");
const main=compileFixedRailLane("main",route.runs[0].edges,.16,6,0);
const plots=j("src/world/plots.json");
const solid=[...plots.stones.map(([x,z,r],i)=>({x,z,r:.85*r,id:"stone."+i})),...D.flatMap(d=>d.features).filter(f=>f.solid&&/Tree|Pine/.test(f.model??"")).map(f=>({x:f.points[0][0],z:f.points[0][2],r:.35*f.scale,id:f.id}))];
const ground=(x,z)=>{const a=Math.floor(x),b=Math.floor(z),i=x-a,k=z-b;return i+k<1?(1-i-k)*height(a,b)+i*height(a+1,b)+k*height(a,b+1):(i+k-1)*height(a+1,b+1)+(1-i)*height(a,b+1)+(1-k)*height(a+1,b);};
const f=process.argv[3],c=j(f);
const branch=compileFixedRailLane("main",[{id:c.stableDeviceCandidateId+".closed-test",points:c.candidate.controls}],.16,6,0);
const p=branch.at(9),b=branch.at(9.45),site=main.at(43);
const actual=8.020658313654081;
const length=10.25;const end=b.position.map((x,i)=>x+b.tangent[i]*length);
const start=p.position;
const bent={id:"m02.jade-s43.return.s43-outbound.rail",points:[start,start.map((x,i)=>x+p.tangent[i]*(length+.45)/3),end.map((x,i)=>x-b.tangent[i]*(length+.45)/3),end]};
const lane=compileFixedRailLane("main",[bent],.16,6,0);
const R=(await import("../node_modules/@dimforge/rapier3d-compat/rapier.es.js")).default;await R.init();
const pts=plots.stones.map(([x,z,r],i)=>({id:"stone."+i,x,z,r:.8*r,lo:height(x,z)-1,hi:height(x,z)+r*.78}));
for(const d of D)for(const v of d.features)if(v.solid&&/Tree|Pine/.test(v.model??""))pts.push({id:v.id,x:v.points[0][0],z:v.points[0][2],r:.35*v.scale,lo:v.points[0][1],hi:v.points[0][1]+5*v.scale});
const world=new R.World({x:0,y:0,z:0}),meshParts=[],benches=[],checks=[];
const K=(x,z)=>reserved(x,z,.3)||path(x,z)<2||waters.surface(x,z,10.35);
const o=(x,y,z)=>pts.find(p=>Math.hypot(p.x-x,p.z-z)<p.r+.12&&y>=p.lo-.12&&y<=p.hi+.12);
const sample=(s,v,h)=>{const {position:p,tangent:t}=lane.at(s),n=Math.hypot(t[0],t[2]);return[p[0]-v*t[2]/n,p[1]+h,p[2]+v*t[0]/n];};
const marks=[];
for(let i=0;i<=116;i++)for(const v of [-1.38,-.69,0,.69,1.38]){
 const q=lane.lengthM*i/116,[x,y,z]=sample(q,v,0),d=y-ground(x,z);
 checks.push({s:q,d});
 if(K(x,z)||o(x,y,z))marks.push({q,x,y,z,protected:K(x,z),object:o(x,y,z)?.id});
}
assert(!marks.length,JSON.stringify({fail:marks.slice(0,15)}));
const minClear=Math.min(...checks.map(x=>x.d)),maxClear=Math.max(...checks.map(x=>x.d));
assert(minClear>-.24,"native cut needed: "+JSON.stringify({minClear,hit:checks.find(p=>p.d===minClear)}));
const faces=[0,1,2,0,2,3,4,6,5,4,7,6,0,4,5,0,5,1,1,5,6,1,6,2,2,6,7,2,7,3,3,7,4,3,4,0];
function part(id,d0,d1,v0,v1,lo,hi,role){
 const vertices=[[d0,v0,lo],[d0,v1,lo],[d0,v1,hi],[d0,v0,hi],[d1,v0,lo],[d1,v1,lo],[d1,v1,hi],[d1,v0,hi]].map(([s,v,h])=>sample(s,v,h));
 meshParts.push({id:"m02.return.s43-next."+id,role,vertices,indices:faces});
}
const alignPads=[.5,3.6,6.8,10.2];for(const s of alignPads){
 let hit=null;
 for(const v of [.42,.85,0,-.45,-.85]){
  const gird=[-.46,0,.46].flatMap(a=>[-.46,0,.46].map(b=>sample(s+a,v+b,0)));const y=gird.map(([x,,,],i)=>ground(x,gird[i][2]));
  if(gird.some(([x,,z],i)=>K(x,z)||o(x,y[i],z)))continue;
  const lo=Math.min(...y)-.20,top=sample(s,v,-.25)[1];
  if(top<Math.max(...y)+.02)continue;
  hit={s,v,lo,top,points:gird.map(([x,,z],i)=>[x,y[i],z])};break;
 }
 if(hit){benches.push(hit);part("founding."+s,s-.46,s+.46,hit.v-.46,hit.v+.46,hit.lo-sample(s,0,0)[1],-.25,"real-founded-bent");}
}
assert(benches.length>=3&&benches[0].s<1.2&&benches.at(-1).s>9,"incomplete support "+JSON.stringify(benches));
for(let i=0;i<12;i++){
 const s=lane.lengthM*i/12,e=lane.lengthM*(i+1)/12;
 part("deck."+i,s,e,-1.36,1.36,-.26,-.01,"rail-deck");
 for(const v of [-.53,.53])part("head."+i+"."+v,s,e,v-.037,v+.037,.055,.206,"running-head");
}
const stockEdges=main.edges.filter(x=>x.s0<64&&x.s1>43);
function hd(typ,s,v){
 const p=typ.at(s),h=Math.hypot(p.tangent[0],p.tangent[2]);return[p.position[0]-p.tangent[2]/h*v,p.position[1]+.206,p.position[2]+p.tangent[0]/h*v];
}
const other=[];for(let z=45;z<=65;z+=.045)for(const d of [-.53,.53])other.push(hd(main,z,d));
let minSteelClear=Infinity;
for(let q=0;q<lane.lengthM;q+=.04)for(const d of [-.53,.53]){
 const p=hd(lane,q,d);for(const a of other)minSteelClear=Math.min(minSteelClear,Math.hypot(p[0]-a[0],p[1]-a[1],p[2]-a[2]));
}
assert(minSteelClear>.13,"must stop for real common throat, new static rail overlaps primary steel by "+minSteelClear);
let lastCommonDeckS=0;
const oldCenter=[];
for(let z=45;z<=66;z+=.025)oldCenter.push(main.at(z).position);
for(let q=0;q<=lane.lengthM;q+=.025){
 const p=lane.at(q).position;
 if(oldCenter.some(a=>Math.hypot(a[0]-p[0],a[2]-p[2])<2.75))lastCommonDeckS=q;
}
assert(lastCommonDeckS>0&&lastCommonDeckS<lane.lengthM);
const ids=new Set();for(const m of meshParts){const h=world.createCollider(R.ColliderDesc.trimesh(Float32Array.from(m.vertices.flat()),Uint32Array.from(m.indices)));if(m.role==="running-head")ids.add(h.handle);}
for(const p of pts.filter(p=>p.x>284&&p.x<304&&p.z>124&&p.z<139))world.createCollider(R.ColliderDesc.cylinder((p.hi-p.lo)/2,p.r).setTranslation(p.x,(p.hi+p.lo)/2,p.z));
const rawGround=[];
for(let x=286;x<=302;x++)for(let z=129;z<=135;z++){
 const a=[x,height(x,z),z],b=[x,height(x,z+1),z+1],c=[x+1,height(x+1,z),z],d=[x+1,height(x+1,z+1),z+1];rawGround.push(a,b,c,b,d,c);
}
world.createCollider(R.ColliderDesc.trimesh(Float32Array.from(rawGround.flat()),Uint32Array.from({length:rawGround.length},(_,i)=>i)));
world.step();
const body=new R.Cuboid(1.722,1.145,1.167);
let shell=0,rays=0,railError=0;
for(let i=0;i<=126;i++){
 const u=.035+(lane.lengthM-.07)*i/126,[x,y,z]=sample(u,0,1.63),t=lane.at(u).tangent,n=-Math.atan2(t[2],t[0])/2;
 world.intersectionsWithShape({x,y,z},{x:0,y:Math.sin(n),z:0,w:Math.cos(n)},body,()=>{shell++;return true;});
 for(const v of [-.53,.53]){
  const [x,y,z]=sample(u,v,.38),h=world.castRay(new R.Ray({x,y,z},{x:0,y:-1,z:0}),.38,true,undefined,undefined,undefined,undefined,c=>ids.has(c.handle));assert(h);rays++;railError=Math.max(railError,Math.abs(.174-h.timeOfImpact));
 }
}
assert(shell===0&&railError<.006,JSON.stringify({shell,railError}));
world.free();
console.log(JSON.stringify({schema:"windstars.m02.return.s43-next.v1",stage:"isolated closed actual native geometry, no link and no G changes, actual game motion NOT RUN",source:{districts:sha(read(field)),s43:sha(read(f)),installedWeb:"76e0cf9",previousStop:actual},geometry:{id:"m02.jade-s43.return.s43-next",revision:1,gaugeM:1.06,edges:[bent],sockets:[{id:"m02.return.s43-next.stock-in",position:p.position,tangent:p.tangent.map(x=>-x),lockedClosed:true,originalSteelAtS:9},{id:"m02.return.s43-next.closed-out",position:lane.at(lane.lengthM).position,tangent:lane.at(lane.lengthM).tangent,lockedClosed:true}],lengthM:lane.lengthM,sharedFormation:{endsAtNewSApprox:lastCommonDeckS,rule:"Where existing common formation overlaps, join/crop the under-deck geometry on physical assembly; stock rails and complete service remain unchanged, no duplicated rail."},minRadiusM:lane.edges[0].radius,maxGrade:lane.edges[0].grade,parts:meshParts,benches,checked:{groundSamples:checks.length,minClear,maxClear,nearestExistingMainSteelCenterDistanceM:minSteelClear,chassisQueries:127,boxHits:shell,railHeadQueries:rays,railError}},unbuilt:["Current physical buffer at s9.45 is intentionally kept; host must either use test assembly rollback body without buffer or do not attempt through access. No rail load accepted across seam.","No structural modifications to main rail or s43 blade, old station, B25/default G; external end remains locked and blocks access."]}));
}finally{await ssr.close()}
