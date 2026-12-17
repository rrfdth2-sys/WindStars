import assert from 'node:assert/strict';import {createHash} from 'node:crypto';import {Scene,Vector3 as V, Quaternion} from 'three';
import {readFileSync as read} from 'node:fs';
import {createServer} from 'vite';
import {resolve} from 'node:path';
const [f,r,e,first,repo=process.cwd()]=process.argv.slice(2),engine=resolve(repo,'node_modules/@dimforge/rapier3d-compat/rapier.es.js'), sha=p=>createHash('sha256').update(read(p)).digest('hex'),D=JSON.parse(read(f));
assert.equal(sha(f),'5f8dda3f718691496ee73b17378a9d4e8ba35e2ba39e227682b01fe52da21fd4');
globalThis.location={search:"?studio=2"};globalThis.sessionStorage={getItem:()=>JSON.stringify({districts:D,id:"creekwind",start:D.find(p=>p.id==="creekwind").start})};
const s=await createServer({root:repo,resolve:{alias:{'@dimforge/rapier3d-compat':engine}},configFile:false,logLevel:'error',appType:'custom',server:{middlewareMode:true,watch:null,hmr:false},optimizeDeps:{noDiscovery:true,include:[]},define:{__WS_PRIVATE_CREEK__:'false',__WS_PRIVATE_FACADES__:'false'}});
try{
const {height,path,reserved}=await s.ssrLoadModule('/src/land.ts');const {withinWorld}=await s.ssrLoadModule('/src/cartography/active.ts');const {waters}=await s.ssrLoadModule('/src/cartography/water/map.ts');
const cfg=JSON.parse(read(r)),p=cfg.map.runs[0].edges[0].points[0],ca=cfg.map.runs[0].edges[0].points[1],dx=p[0]-ca[0],dz=p[2]-ca[2],len=Math.hypot(dx,dz),d=[dx/len,dz/len],n=[-d[1],d[0]];
const plots=JSON.parse(read(resolve(repo,'src/world/plots.json')));
const route=cfg.map.runs[0], E=JSON.parse(read(e)), R=(await s.ssrLoadModule(engine)).default;
const q=(x,z)=>{const a=Math.floor(x),b=Math.floor(z),i=x-a,j=z-b;return i+j<=1?(1-i-j)*height(a,b)+i*height(a+1,b)+j*height(a,b+1):(i+j-1)*height(a+1,b+1)+(1-i)*height(a,b+1)+(1-j)*height(a+1,b);};
assert.deepEqual([sha(r),sha(e)],['047e651407c8af895b4e5455e420009c4fd4ec476e25c18e95bf0c8e588fccc7','b23da4199b00a1949c24685118af967e798a46451520481de229307a335fa4c5']);
const pins=process.argv[7], edge={...JSON.parse(read(pins)).picked[0].edge,id:"m02.trunk.silver.foothill-west.01.edge"}, id='m02.trunk.silver.foothill-west.01';
const {compileFixedRailLane}=await s.ssrLoadModule('/src/cartography/rail-line.ts'),{railFrame}=await s.ssrLoadModule('/src/cartography/rail-volume.ts');
const L=compileFixedRailLane('main',[edge],.16,6,0),D0=compileFixedRailLane('main',cfg.map.runs[0].edges,.16,6,0);
assert.deepEqual(L.at(0).position,D0.at(0).position);assert(L.at(0).tangent.every((v,i)=>Math.abs(v+D0.at(0).tangent[i])<1e-9));
const local=(lane,a,w,y)=>{const {p,right}=railFrame(lane.at(a));return p.clone().addScaledVector(right,w).add(new V(0,y,0)).toArray();};
const V3=([x,y,z])=>({x,y,z}), parts=[],girders=[],feet=[];
const near=v=>Math.hypot(v[0]-p[0],v[1]-p[2])<22,rocks=plots.stones.filter(near),trees=plots.plants.filter(near);
const guard=(x,y,z)=>{const g=q(x,z);assert(withinWorld(x,z)&&path(x,z)>=2.15&&!reserved(x,z,.15)&&!waters.surface(x,z,g)&&!rocks.some(v=>Math.hypot(v[0]-x,v[1]-z)<.8*v[2]+.20)&&!trees.some(v=>Math.hypot(v[0]-x,v[1]-z)<.35*v[2]+.2));return g;};
const profile=(name,lane,A,B,wl,wr,lo,hi,role,stock=false)=>{
 const steps=Math.max(1,Math.ceil((B-A)/.18)),vertices=[],indices=[0,1,2,0,2,3];
 for(let i=0;i<=steps;i++){
 const a=A+(B-A)*i/steps, zz=(w,y)=>local(lane,a,w,typeof y==='function'?y(a,w):y);
 vertices.push(zz(wl,lo),zz(wr,lo),zz(wr,hi),zz(wl,hi));
 if(i){const k=4*(i-1);for(let b=0;b<4;b++){const c=(b+1)%4;indices.push(k+b,k+4+b,k+4+c,k+b,k+4+c,k+c);}}
 }
 const t=4*steps;indices.push(t,t+2,t+1,t,t+3,t+2);
 const part={id:id+'.'+name,role,positions:vertices.flat(),indices};
 if(!stock)parts.push(part);return part;
};
let minClear=Infinity,sampled=0;
for(let a=.002;a<L.lengthM;a+=.045)for(let w=-1.18;w<1.19;w+=.13){
 const [x,y,z]=local(L,a,w,0),g=guard(x,y,z);assert(y-.15-g>.04);minClear=Math.min(minClear,y-.15-g);sampled++;
}
for(const [i,a] of [0.43,2.65,4.95,7.2,9.45,11.72,13.6,L.lengthM-.43].entries())for(const [j,w] of [-.74,.74].entries()){
 const floor=(s,b)=>{const [x,y,z]=local(L,s,b,0);return guard(x,y,z)-y-.125;};
 const part=profile('pier.'+i+'.'+j,L,a-.21,a+.21,w-.18,w+.18,floor,-.15,'real-founded-bent');
 feet.push({id:part.id,a,w,base:'every vertex bears below the exact original terrain'});
}
for(const [i,w] of [-.74,.74].entries())girders.push(profile('girder.'+i,L,0,L.lengthM,w-.12,w+.12,-.16,-.08,'real-supported-stringer'));
profile('deck',L,0,L.lengthM,-1.18,1.18,-.09,-.04,'rail-deck');
for(const [i,w] of [-.53,.53].entries())profile('continuous-steel.'+i,L,0,L.lengthM,w-.037,w+.037,.056,.206,'running-head');
const A=L.lengthM;
const nearCap=profile('closed-east',L,.08,.26,-.65,.65,.12,1.49,'closed-physical-engineering-stop'), farCap=profile('closed-southwest',L,A-.28,A-.10,-.65,.65,.12,1.49,'closed-physical-engineering-stop');
await R.init();const W=new R.World({x:0,y:0,z:0}),scene=new Scene(),owners=new Map(),mount=await s.ssrLoadModule('/src/cartography/m02-earthwork-mount.ts');
const M=JSON.parse(read(resolve(repo,'studio/examples/m02/mirror-lake.earthwork.json'))),MR=JSON.parse(read(resolve(repo,'studio/examples/m02/mirror-lake.route.json'))); mount.mountM02Earthwork(scene,{world:W},[...E.strips,...M.strips],[...cfg.map.stops,...MR.map.stops]);
function mountPart(m){const f=Float32Array.from(m.positions),c=[-41,5,-66],n=W.createCollider(R.ColliderDesc.trimesh(f.map((v,k)=>v-c[k%3]),Uint32Array.from(m.indices),R.TriMeshFlags.FIX_INTERNAL_EDGES).setTranslation(...c));owners.set(n.handle,m.id);return n;}
const shapes=new Map(parts.filter(x=>x!==nearCap).map(p=>[p.id,mountPart(p)]));
const shell=new R.Cuboid(1.70,(2.56-.352)/2,1.145),center=f=>new V(0,(2.56+.352)/2,0).applyQuaternion(f.q).add(f.p),isHead=new Set(parts.filter(p=>p.role==='running-head').map(p=>shapes.get(p.id).handle));
W.updateSceneQueries();let sweeps=0,rays=0,worstErr=0,bearing=0;
const steel=(a,w)=>W.castRayAndGetNormal(new R.Ray(V3(local(L,a,w,.38)),{x:0,y:-1,z:0}),.29,true,undefined,undefined,undefined,undefined,c=>isHead.has(c.handle));
for(let a=.03;a<A-2.35;a+=.018)for(const dd of [-.16,.16]){
 if(a+dd<0)continue;
 const f=railFrame(L.at(a)),g=railFrame(L.at(a+dd)),c=center(f),t=center(g),hit=W.castShape(c,f.q,t.clone().sub(c),shell,.022,1,true);
 assert(!hit,JSON.stringify({a,dd,id:owners.get(hit?.collider?.handle)??'retained ridge platform'}));sweeps++;
}
for(let a=.002;a<A-.002;a+=.018)for(const w of [-.53,.53]){
 const ray=steel(a,w);assert(ray&&ray.normal.y>=.92&&Math.abs(ray.timeOfImpact-.174)<.024);rays++;worstErr=Math.max(worstErr,Math.abs(ray.timeOfImpact-.174));
}
for(const F of feet){
 const ray=W.castRay(new R.Ray(V3(local(L,F.a,F.w,-.10)),{x:0,y:-1,z:0}),.12,true,undefined,undefined,undefined,undefined,c=>owners.get(c.handle)===F.id);
 assert(ray&&Math.abs(ray.timeOfImpact-.05)<.001);bearing++;
}
const stop=(a,b,c)=>{
 const f=railFrame(L.at(a)),g=railFrame(L.at(b)),v=center(f);return W.castShape(v,f.q,center(g).sub(v.clone()),shell,.022,1,true,undefined,undefined,undefined,undefined,u=>owners.get(u.handle)===c.id);
};
assert(stop(A-2.4,A-1.45,farCap));mountPart(nearCap);W.updateSceneQueries();assert(stop(2.4,1.45,nearCap));
W.removeCollider(shapes.get(feet[0].id),true);W.removeCollider(shapes.get(parts.find(x=>x.id.endsWith('continuous-steel.0')).id),true);W.updateSceneQueries();
assert(!steel(A/2,-.53)&&steel(A/2,.53));
assert(!W.castRay(new R.Ray(V3(local(L,feet[0].a,feet[0].w,-.10)),{x:0,y:-1,z:0}),.12,true,undefined,undefined,undefined,undefined,c=>owners.get(c.handle)===feet[0].id));
console.log(JSON.stringify({schema:'windstars.forge.m02.silver-ridge-meadow-feeder.v1',source:[sha(f),sha(r),sha(e),sha(pins)],gaugeM:1.06,parts,edges:[edge],newLengthM:A,stationAdded:0,links:[],ports:[{id:id+'.east',peer:cfg.map.ports[0].id,xyz:L.at(0).position,tangent:L.at(0).tangent.map(v=>-v),closed:true,cap:nearCap.id},{id:id+'.southwest',xyz:L.at(A).position,tangent:L.at(A).tangent,closed:true,cap:farCap.id}],proof:{sampled,minClear,sweeps,rays,worstErr,bearing,grade:L.edges[0].grade,radius:L.edges[0].radius,noCuts:true,noGroundEdits:true,missingSteelReject:true,missingFoundationReject:true,bothEndsRealCaps:true,originalFormationAndPlatformsMounted:true,productionDrive:'NOT RUN'},region:'L0'},null,2));
}finally{await s.close()}
