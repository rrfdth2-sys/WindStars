import assert from 'node:assert/strict';import {createHash} from 'node:crypto';import {Scene,Vector3 as V, Quaternion} from 'three';
import {readFileSync as read} from 'node:fs';
import {createServer} from 'vite';
import {resolve} from 'node:path';
const [f,r,e,repo=process.cwd()]=process.argv.slice(2),engine=resolve(repo,'node_modules/@dimforge/rapier3d-compat/rapier.es.js'), sha=p=>createHash('sha256').update(read(p)).digest('hex'),D=JSON.parse(read(f));
assert.deepEqual([sha(f),sha(r),sha(e)],['5f8dda3f718691496ee73b17378a9d4e8ba35e2ba39e227682b01fe52da21fd4','04539160a7ba680648ff5739af9801cdfe24e62e8e6c7c9f17ac0439ced94819','7998abd951289231f86cd5310e8d29a09c944b45cfa069e0f65e66529d965e3c']);
globalThis.location={search:"?studio=2"};globalThis.sessionStorage={getItem:()=>JSON.stringify({districts:D,id:"creekwind",start:D.find(p=>p.id==="creekwind").start})};
const s=await createServer({root:repo,resolve:{alias:{'@dimforge/rapier3d-compat':engine}},configFile:false,logLevel:'error',appType:'custom',server:{middlewareMode:true,watch:null,hmr:false},optimizeDeps:{noDiscovery:true,include:[]},define:{__WS_PRIVATE_CREEK__:'false',__WS_PRIVATE_FACADES__:'false'}});
try{
const {height,path,reserved}=await s.ssrLoadModule('/src/land.ts');const {withinWorld}=await s.ssrLoadModule('/src/cartography/active.ts');const {waters}=await s.ssrLoadModule('/src/cartography/water/map.ts');
const cfg=JSON.parse(read(r)),p=cfg.map.runs[0].edges.at(-1).points.at(-1),ca=cfg.map.runs[0].edges.at(-1).points.at(-2),dx=p[0]-ca[0],dz=p[2]-ca[2],len=Math.hypot(dx,dz),d=[dx/len,dz/len],n=[-d[1],d[0]];
const plots=JSON.parse(read(resolve(repo,'src/world/plots.json')));
const route=cfg.map.runs[0], E=JSON.parse(read(e)), R=(await s.ssrLoadModule(engine)).default;
await R.init();const id='m02.trunk.mirror.meadow.01',size=11.2, parts=[], support=[], V3=([x,y,z])=>({x,y,z});
const at=(a,b,y)=>[p[0]+a*d[0]+b*n[0],p[1]+y,p[2]+a*d[1]+b*n[1]];
const point=(a,b)=>at(a,b,0), q=(x,z)=>{const a=Math.floor(x),b=Math.floor(z),i=x-a,j=z-b;return i+j<=1?(1-i-j)*height(a,b)+i*height(a+1,b)+j*height(a,b+1):(i+j-1)*height(a+1,b+1)+(1-i)*height(a,b+1)+(1-j)*height(a+1,b);};
let scope=0,minRoad=Infinity,minDry=Infinity;
for(let a=.02;a<=size;a+=.045)for(let b=-1.34;b<1.35;b+=.16){
 const [x,y,z]=point(a,b),g=q(x,z),rd=path(x,z);
 assert(withinWorld(x,z)&&rd>=2&&(!reserved(x,z,.15))&&!waters.surface(x,z,g)&&!waters.surface(x,z,y-.35));
 for(const [i,v] of plots.stones.entries())assert(Math.hypot(x-v[0],z-v[1])>=v[2]*.8+.20,`old scenery stone ${i}`);
 for(const [i,v] of plots.plants.entries())assert(Math.hypot(x-v[0],z-v[1])>=v[2]*.35+.20,`old scenery tree ${i}`);
 scope++;minRoad=Math.min(minRoad,rd);minDry=Math.min(minDry,y-g);
}
const ix=[0,1,2,0,2,3,4,6,5,4,7,6,0,4,5,0,5,1,1,5,6,1,6,2,2,6,7,2,7,3,3,7,4,3,4,0];
function box(name,a,b,c,d0,y0,y1,role){const positions=[[a,c,y0],[a,d0,y0],[a,d0,y1],[a,c,y1],[b,c,y0],[b,d0,y0],[b,d0,y1],[b,c,y1]].flatMap(([m,w,y])=>at(m,w,y));const piece={id:id+'.'+name,role,positions,indices:ix};parts.push(piece);return piece;}
for(let i=0;i<4;i++){
 const a=.25+i*2.9,b=Math.min(size-.18,a+.36);if(!(b>a))continue;
 for(const w of [-.74,.74]){
  const pts=[a,(a+b)/2,b].flatMap(s=>[w-.19,w,w+.19].map(v=>point(s,v))),g=pts.map(([x,y,z])=>q(x,z));
  const lowest=Math.min(...g),highest=Math.max(...g);assert(highest<=p[1]-.27&&lowest>=p[1]-2.1);
  const p0=box('pier.'+i+'.'+(w<0?'left':'right'),a,b,w-.19,w+.19,lowest-p[1]-.15,-.25,'real-founded-bent');
  support.push({id:p0.id,pts,ground:g,a,b,w});
 }
}
box('left-continuous-girder',0,size,-.84,-.64,-.32,-.13,'real-supported-stringer');
box('right-continuous-girder',0,size,.64,.84,-.32,-.13,'real-supported-stringer');
box('deck',0,size,-1.23,1.23,-.17,-.04,'rail-deck');
const newHeads=[-.53,.53].map((w,i)=>box(i?'head-right':'head-left',0,size,w-.037,w+.037,.056,.206,'running-head'));
const cap=box('closed-east-buffer',10.90,11.12,-.65,.65,.12,1.49,'closed-physical-engineering-stop');
const W=new R.World({x:0,y:0,z:0}),owners=new Map(),scene=new Scene(), mount=await s.ssrLoadModule('/src/cartography/m02-earthwork-mount.ts');
mount.mountM02Earthwork(scene,{world:W},E.strips,cfg.construction.stops.map(p=>({id:p.id})));
function physical(m,stock=false){const f=Float32Array.from(m.positions),c=[70,2,-36];const collider=W.createCollider(R.ColliderDesc.trimesh(f.map((x,i)=>x-c[i%3]),Uint32Array.from(m.indices),R.TriMeshFlags.FIX_INTERNAL_EDGES).setTranslation(...c));owners.set(collider.handle,{id:m.id,stock});return collider;}
const oldHeads=[-.53,.53].map((w,i)=>physical(box('old-test-head-'+i,-1,0,w-.037,w+.037,.056,.206,'reference-test-only'),true));parts.splice(parts.length-2,2);
const natives=parts.map(m=>physical(m)), headRefs=new Set([...oldHeads,...newHeads.map(m=>natives[parts.indexOf(m)])].map(c=>c.handle));W.updateSceneQueries();
const yaw=-Math.atan2(d[1],d[0]),rot=new Quaternion().setFromAxisAngle(new V(0,1,0),yaw);
const boxShape=new R.Cuboid(1.70,(2.56-.352)/2,1.145);
let nSweep=0,nRays=0,minNormal=1,worstErr=0,bearing=0;
for(let a=.015;a<8.96;a+=.025){
 for(const ds of [-.20,.20]){
  const x=at(a,0,(2.56+.352)/2),v=at(a+ds,0,(2.56+.352)/2).map((z,i)=>z-x[i]);
  const hit=W.castShape(V3(x),rot,V3(v),boxShape,.022,1,true);
  assert(!hit,`old world or candidate obstruction at ${a}: ${owners.get(hit?.collider?.handle)?.id}`);nSweep++;
 }
 for(const b of [-.53,.53]){const v=at(a,b,.38),h=W.castRayAndGetNormal(new R.Ray(V3(v),{x:0,y:-1,z:0}),.29,true,undefined,undefined,undefined,undefined,c=>headRefs.has(c.handle));assert(h&&h.normal.y>=.92&&Math.abs(h.timeOfImpact-.174)<.024);nRays++;minNormal=Math.min(minNormal,h.normal.y);worstErr=Math.max(worstErr,Math.abs(h.timeOfImpact-.174));}
}
for(const a of support){
 const yy=at((a.a+a.b)/2,a.w,-.20), c=natives[parts.findIndex(p=>p.id===a.id)];
 const h=W.castRay(new R.Ray(V3(yy),{x:0,y:-1,z:0}),.11,true,undefined,undefined,undefined,undefined,z=>z.handle===c.handle);
 assert(h&&h.timeOfImpact>.03&&h.timeOfImpact<.07);bearing++;
}
const end=at(9.2,0,(2.56+.352)/2), capHit=W.castShape(V3(end),rot,V3([d[0],0,d[1]]),boxShape,.022,1,true);
assert.equal(owners.get(capHit?.collider?.handle)?.id,cap.id);
const exactS=(w,old=true)=>{
 const q=at(old?-.002:.002,w,.38);return W.castRay(new R.Ray(V3(q),{x:0,y:-1,z:0}),.29,true,undefined,undefined,undefined,undefined,c=>headRefs.has(c.handle)&&owners.get(c.handle).stock===old);
};
for(const w of [-.53,.53])assert(exactS(w,true)&&exactS(w,false));
W.removeCollider(natives[parts.indexOf(newHeads[0])],true);W.updateSceneQueries();assert(!exactS(-.53,false)&&exactS(-.53,true));
const edge={id:id+'.edge',points:[point(0,0),point(size/3,0),point(2*size/3,0),point(size,0)]};
console.log(JSON.stringify({schema:'windstars.forge.m02.world-trunk-physical.v1',gaugeM:1.06,routeLink:false,source:[sha(f),sha(r),sha(e)],parts,edges:[edge],newLengthM:size,stationAdded:0,ports:[{id:id+'.mirror',peer:'m02.mirror-lake.east',xyz:point(0,0),tangent:[-d[0],0,-d[1]],closed:true},{id:id+'.meadow-side',xyz:point(size,0),tangent:[d[0],0,d[1]],cap:cap.id,closed:true}],proof:{scope,minRoad,minDry,bearing,nSweep,nRays,minNormal,worstErr,capStops:true,missingCandidateRailRejected:true,donorFootwayNativeMeshIncluded:true,donorSteelLocalPrototypeNotProductionHandoff:true,noCuts:true,productionDrive:'NOT RUN'},region:'L0'},null,2));
}finally{await s.close()}
