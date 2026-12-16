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
const prev=json(process.argv[4]); 
assert.equal(sha(read(process.argv[4])),"b6ac5cf2f9cc8671ade061d9fee9a9c0fc7eed93b512884e871be3857e70854a"); 
const {compileFixedRailLane}=await s.ssrLoadModule("/src/cartography/rail-line.ts");
const current=compileFixedRailLane("main",prev.geometry.edges,.16,6,0); 

const build=(id,length,right,r=6.35,grade=-.028,startM=current.lengthM)=>{
 const existing=current.at(startM), entryPoint=existing.position,h0=Math.atan2(existing.tangent[2],existing.tangent[0]),g0=existing.tangent[1]/Math.hypot(existing.tangent[0],existing.tangent[2]);
 let start=entryPoint,h=h0,gradeIn=g0;
 const edges=[];for(let i=0;i<Math.ceil(length/3);i++){
 const ds=length/Math.ceil(length/3),angle=right*ds/r,h1=h+angle,dr=right*r;
 const next=[start[0]+(Math.sin(h1)-Math.sin(h))*dr,start[1]+(gradeIn+grade)*ds/2,start[2]-(Math.cos(h1)-Math.cos(h))*dr];
 const d=(4/3)*r*Math.tan(Math.abs(angle)/4);
 edges.push({id:"m02.return."+id.toLowerCase()+"."+i,points:[start,[start[0]+d*Math.cos(h),start[1]+d*gradeIn,start[2]+d*Math.sin(h)],[next[0]-d*Math.cos(h1),next[1]-d*grade,next[2]-d*Math.sin(h1)],next]});
 start=next;h=h1;gradeIn=grade;
 }
 return edges;
};
const test=(edges)=>{
const lane=compileFixedRailLane("main",edges,.16,6,0);
const samples=[];
for(let m=0;m<=lane.lengthM+.001;m+=.125){
 const {position:p,tangent:t}=lane.at(m),n=Math.hypot(t[0],t[2]);
 let bad=[]; for(const v of [-1.38,-.69,0,.69,1.38]){
 const [x,y,z]=[p[0]-v*t[2]/n,p[1],p[2]+v*t[0]/n];
 const gg=y-mesh(x,z),fc=Math.hypot(x-310,z-115)-3.6;
 const reason=[!withinWorld(x,z)?"outside":null,reserved(x,z,.3)?"reserve":null,fc<.35?"crop":null,path(x,z)<2?"road":null,waters.surface(x,z,10.35)?"water":null,gg<.05?"rock":null].filter(Boolean);
 if(reason.length)bad.push({v,x,z,gg,fc,reason});
 }
 samples.push({m,p,bad});
}
return {length:lane.lengthM,tail:lane.at(lane.lengthM),sampleAt2m:samples[16],sampleAt5m:samples[40],sampleAt8m:samples[64],bad:samples.find(s=>s.bad.length),firsts:Object.fromEntries(["outside","reserve","crop","road","water","rock"].map(k=>[k,samples.find(s=>s.bad.some(b=>b.reason.includes(k)))?.m??null]))};
};

const V=build("farm-bypass",3.8,1,6.35,-.028,6);
const p=V.at(-1).points, end=p[3],dv=p[3].map((a,i)=>a-p[2][i]),horizontal=Math.hypot(dv[0],dv[2]);
const extend=(run)=>{const step=dv.map(a=>a/horizontal*run/3);return [...V,{id:"m02.return.s43.farm-bypass.north",points:[end,...[1,2,3].map(k=>end.map((a,i)=>a+k*step[i]))]}]};
const edges=extend(5.7), lane=compileFixedRailLane("main",edges,.16,6,0), existing=current.at(6);
const lerp=(a,b,u)=>a.map((x,i)=>x+(b[i]-x)*u);
const split=(P,u)=>{const a=lerp(P[0],P[1],u),b=lerp(P[1],P[2],u),c=lerp(P[2],P[3],u),d=lerp(a,b,u),e=lerp(b,c,u);return [P[0],a,d,lerp(d,e,u)]};
const cutRaw=prev.geometry.edges[1], cpt=existing.position, dist=a=>Math.hypot(...a.map((x,i)=>x-cpt[i]));
let lo=0,hi=1;
for(let i=0;i<100;i++){const a=(2*lo+hi)/3,b=(lo+2*hi)/3;if(dist(split(cutRaw.points,a)[3])<dist(split(cutRaw.points,b)[3]))hi=b;else lo=a;}
const prefixEdges=[prev.geometry.edges[0],{...cutRaw,points:split(cutRaw.points,(lo+hi)/2)}];
assert(dist(prefixEdges[1].points[3])<1e-8);
const joined=compileFixedRailLane("main",[...prefixEdges,...edges],.16,6,0);
assert(Math.abs(joined.lengthM-(6+lane.lengthM))<.001);
const prefixPartWindow=[];
const oldSteps=Math.ceil(current.lengthM/.44);
for(let i=0;i<oldSteps;i++) for(const side of ["deck","head--0.53","head-0.53"]){
 const id="m02.return.s43.elbow."+ (side==="deck"?"deck-"+i:"head-"+i+"."+side.slice(5)); 
 assert(prev.geometry.parts.some(p=>p.id===id),id);
 const start=i*current.lengthM/oldSteps,end=(i+1)*current.lengthM/oldSteps;
 if(start>=6)prefixPartWindow.push({id,edit:"omit"});
 else if(end>6){
  // Preserve the old start quartet and cut the tail at the exact real
  // rail frame, not a projection onto a guessed world X/Z plane.
  const part=prev.geometry.parts.find(p=>p.id===id);
  const offset=side==="deck"?0:Number(side.slice(5)),w=side==="deck"?1.36:.037;
  const al=side==="deck"?[-.25,-.015]:[.055,.206],t=existing.tangent,m=Math.hypot(t[0],t[2]);
  const row=(v,h)=>[cpt[0]-v*t[2]/m,cpt[1]+h,cpt[2]+v*t[0]/m];
  const vertices=[...part.vertices.slice(0,4),row(offset-w,al[0]),row(offset+w,al[0]),row(offset+w,al[1]),row(offset-w,al[1])]; 
  prefixPartWindow.push({id,edit:"replace",part:{...part,vertices}});
 }
}
for(const pad of [5.7,7.45]){
 const id="m02.return.s43.elbow.founded-"+pad,part=prev.geometry.parts.find(p=>p.id===id),data=prev.geometry.pads.find(p=>Math.abs(p.m-pad)<=.320001);
 assert(part&&data,id);
 if(data.m-.46>=6)prefixPartWindow.push({id,edit:"omit"});
 else if(data.m+.46>6){
  const {v,bot,m}=data, t=existing.tangent, h=Math.hypot(t[0],t[2]);
  const row=(w,y)=>[cpt[0]-w*t[2]/h,cpt[1]+y,cpt[2]+w*t[0]/h];
  prefixPartWindow.push({id,edit:"replace",part:{...part,vertices:[...part.vertices.slice(0,4),row(v-.46,bot-current.at(m).position[1]),row(v+.46,bot-current.at(m).position[1]),row(v+.46,-.23),row(v-.46,-.23)]}});
 }
}
const failures={naiveWest:test(build("west",9,-1,6.35)),naiveEast:test(build("east",12,1,6.35)),extensionIntoReserve:test(extend(12))};
assert(failures.naiveEast.firsts.crop&&failures.naiveWest.firsts.crop&&failures.extensionIntoReserve.firsts.reserve);
assert(!test(edges).bad);
const R=(await import("../node_modules/@dimforge/rapier3d-compat/rapier.es.js")).default;await R.init();
const roots=districts.flatMap(d=>d.features).filter(f=>f.solid&&/Tree|Pine/.test(f.model??"")).map(f=>({id:f.id,x:f.points[0][0],z:f.points[0][2],r:.35*f.scale,low:f.points[0][1],high:f.points[0][1]+5*f.scale}));
const raw=json("src/world/plots.json"),rocks=raw.stones.map(([x,z,r],i)=>({id:"stone."+i,x,z,r:.8*r,low:height(x,z)-1,high:height(x,z)+.78*r}));
const objects=[...roots,...rocks];
const K=(x,z)=>Math.hypot(x-310,z-115)<3.95||!withinWorld(x,z)||reserved(x,z,.3)||path(x,z)<2||waters.surface(x,z,10.35);
const object=(x,y,z,r=.12)=>objects.find(o=>y>=o.low-.10&&y<=o.high+.10&&Math.hypot(o.x-x,o.z-z)<o.r+r);
const loc=(s,v,h=0)=>{const {position:p,tangent:t}=lane.at(s),n=Math.hypot(t[0],t[2]);return [p[0]-v*t[2]/n,p[1]+h,p[2]+v*t[0]/n];};
const head=lane.at(0),tail=lane.at(lane.lengthM);
const minAngle=head.tangent.reduce((r,x,i)=>r+x*existing.tangent[i],0),gap=Math.hypot(...head.position.map((x,i)=>x-existing.position[i]));
assert(gap<.001&&minAngle>.99985);

const bad=[],gaps=[];
for(let i=0;i<=140;i++){
 const m=lane.lengthM*i/140,p=lane.at(m).position;

 for(const v of [-1.38,-.69,0,.69,1.38]){
   const [x,y,z]=loc(m,v),clear=y-mesh(x,z);
   gaps.push(clear);if(K(x,z)||object(x,y,z)||clear<.05)bad.push({m,x,y,z,clear,guard:K(x,z),object:object(x,y,z)?.id});
 }
}
assert(!bad.length,JSON.stringify(bad.slice(0,8)));

const boxes=[],pads=[],face=[0,1,2,0,2,3,4,6,5,4,7,6,0,4,5,0,5,1,1,5,6,1,6,2,2,6,7,2,7,3,3,7,4,3,4,0];
function part(id,d0,d1,v0,v1,b,t,role){
 const vertices=[[d0,v0,b],[d0,v1,b],[d0,v1,t],[d0,v0,t],[d1,v0,b],[d1,v1,b],[d1,v1,t],[d1,v0,t]].map(([s,w,h])=>loc(s,w,h));
 boxes.push({id:"m02.return.s43.farm-bypass."+id,role,vertices,indices:face});
}
for(const at of [.55,2.8,5.1,7.3,9.0]){
 let hit=null;
 for(const v of [.4,-.4,0,.8,-.8])for(const m of [at,at-.32,at+.32]){
   if(hit||m<.46||m>lane.lengthM-.46)continue;
   const pts=[-.46,0,.46].flatMap(a=>[-.46,0,.46].map(b=>loc(m+a,v+b)));
   const y=pts.map(([x,,z])=>mesh(x,z));
   const bot=Math.min(...y)-.18,top=loc(m,v,-.23)[1];
   if(top<Math.max(...y)+.02||pts.some(([x,,z],i)=>K(x,z)||object(x,y[i],z)))continue;
   hit={m,v,bot,top,pts:pts.map(([x,,z],i)=>[x,y[i],z])};
 }
 assert(hit,"HOLD no dry founded landing around "+at);pads.push(hit);
 part("founded-"+at,hit.m-.46,hit.m+.46,hit.v-.46,hit.v+.46,hit.bot-loc(hit.m,hit.v)[1],-.23,"grounded-bent");
}
const n=Math.ceil(lane.lengthM/.44);
for(let i=0;i<n;i++){
 const a=lane.lengthM*i/n,b=lane.lengthM*(i+1)/n;
 part("deck-"+i,a,b,-1.36,1.36,-.25,-.015,"rail-deck");
 for(const v of [-.53,.53])part("head-"+i+"."+v,a,b,v-.037,v+.037,.055,.206,"running-head");
}
const world=new R.World({x:0,y:0,z:0}),heads=new Set();
const edits=new Map(prefixPartWindow.map(x=>[x.id,x]));
const oldParts=prev.geometry.parts.flatMap(p=>{const e=edits.get(p.id);return e?(e.edit==="omit"?[]:[e.part]):[p]});

for(const m of [...oldParts,...boxes]){const c=world.createCollider(R.ColliderDesc.trimesh(Float32Array.from(m.vertices.flat()),Uint32Array.from(m.indices)));if(m.role==="running-head")heads.add(c.handle);}
for(const p of objects.filter(x=>x.x>308&&x.x<325&&x.z>109&&x.z<130))world.createCollider(R.ColliderDesc.cylinder((p.high-p.low)/2,p.r).setTranslation(p.x,(p.high+p.low)/2,p.z));
const rawGround=[];
for(let x=308;x<=324;x++)for(let z=109;z<=130;z++){
 const a=[x,height(x,z),z],b=[x,height(x,z+1),z+1],c=[x+1,height(x+1,z),z],d=[x+1,height(x+1,z+1),z+1];rawGround.push(a,b,c,b,d,c);
}
world.createCollider(R.ColliderDesc.trimesh(Float32Array.from(rawGround.flat()),Uint32Array.from({length:rawGround.length},(_,i)=>i)));
world.step();
let shell=0,err=0,rays=0;
for(let i=0;i<=128;i++){
 const d=.035+(lane.lengthM-.07)*i/128,[x,y,z]=loc(d,0,1.63),t=lane.at(d).tangent,h=-Math.atan2(t[2],t[0])/2;
 world.intersectionsWithShape({x,y,z},{x:0,y:Math.sin(h),z:0,w:Math.cos(h)},new R.Cuboid(1.722,1.145,1.167),()=>{shell++;return true;});
 for(const v of [-.53,.53]){
   const [x,y,z]=loc(d,v,.38),hit=world.castRay(new R.Ray({x,y,z},{x:0,y:-1,z:0}),.38,true,undefined,undefined,undefined,undefined,c=>heads.has(c.handle));
   assert(hit,"rail head gap at "+d);err=Math.max(err,Math.abs(.174-hit.timeOfImpact));rays++;
 }
}
assert(shell===0&&err<.009,JSON.stringify({shell,err}));

const seam=[];
for(let i=-20;i<=20;i++){
 const p=joined.at(6+i*.01),n=Math.hypot(p.tangent[0],p.tangent[2]);
 for(const offset of [-.53,.53]){
  const ray=new R.Ray({x:p.position[0]-offset*p.tangent[2]/n,y:p.position[1]+.38,z:p.position[2]+offset*p.tangent[0]/n},{x:0,y:-1,z:0});
  const hit=world.castRay(ray,.38,true,undefined,undefined,undefined,undefined,c=>heads.has(c.handle));
  assert(hit,"prefix seam head "+i);seam.push(Math.abs(.174-hit.timeOfImpact));
 }
}
assert(Math.max(...seam)<.001);
world.free();
const minimized=Object.fromEntries(Object.entries(failures).map(([k,v])=>[k,{failure:v.bad,firsts:v.firsts}]));
console.log(JSON.stringify({schema:"windstars.m02.return.s43-farm-bypass.v1",stage:"closed native geometry only; no construction over protected farmland; L2 NOT RUN",source:{terrain:sha(read(field)),supersedesUninstalledElbowTail:sha(read(process.argv[4])),corridor:"2a49cb0"},geometry:{id:"m02.jade-s43.return.s43-farm-bypass",revision:1,gaugeM:1.06,edges,parts:boxes,pads,prefix:{retainedArcM:6,edges:prefixEdges,partEdits:prefixPartWindow,joinedLengthM:joined.lengthM,seamHeadRays:seam.length,maxSeamHeadErrorM:Math.max(...seam)},lengthM:lane.lengthM,links:[],sockets:[{id:"m02.return.s43-farm-bypass.elbow-cut",position:head.position,tangent:head.tangent.map(v=>-v),peerArcM:6,lockedClosed:true},{id:"m02.return.s43-farm-bypass.north-hold",position:tail.position,tangent:tail.tangent,lockedClosed:true}],continuity:{gapM:gap,dot:minAngle},measurement:{oldGroundAndProtectProbes:gaps.length,datumMin:Math.min(...gaps),datumMax:Math.max(...gaps),gradeMax:Math.max(...lane.edges.map(e=>e.grade)),radiusMin:Math.min(...lane.edges.map(e=>e.radius??Infinity)),chassisQueries:129,chassisHits:shell,shaftRailRays:rays,maxHeadErrorM:err}},negative:minimized,permission:"Only replace uninstalled isolated elbow s6 to s8.005; do not mutate old station or reserves or open either port."}));
}finally{await s.close()}
