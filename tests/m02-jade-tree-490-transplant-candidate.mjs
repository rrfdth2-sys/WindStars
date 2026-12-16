import assert from "node:assert/strict";
import {readFileSync as read} from "node:fs";
import {createHash} from "node:crypto";
import {createServer} from "vite";
const [field,pre,bore,assetPath]=process.argv.slice(2),json=x=>JSON.parse(read(x)),sha=x=>createHash("sha256").update(read(x)).digest("hex");
const districts=json(field),pines=json(pre).geometry,b=json(bore).rail;
globalThis.location={search:"?studio=2"};
globalThis.sessionStorage={getItem:()=>JSON.stringify({districts,id:"creekwind",start:districts.find(p=>p.id==="creekwind").start})};
const v=await createServer({configFile:false,define:{__WS_PRIVATE_CREEK__:"false",__WS_PRIVATE_FACADES__:"false"},server:{middlewareMode:true,hmr:false,watch:null},optimizeDeps:{noDiscovery:true,include:[]}});
try{
const {compileFixedRailLane}=await v.ssrLoadModule("/src/cartography/rail-line.ts"),{railFrame}=await v.ssrLoadModule("/src/cartography/rail-volume.ts"),{height, reserved, path,riverPass}=await v.ssrLoadModule("/src/land.ts");
const {plotsClear}=await v.ssrLoadModule("/src/world/strata.ts"),{waters}=await v.ssrLoadModule("/src/cartography/water/map.ts"),{withinWorld}=await v.ssrLoadModule("/src/cartography/active.ts");
assert.equal(sha(pre),"d9a93d69e02f5e4486f609c398f7a63462aa12e8495cd06d00dd0f514d1d8de3");assert.equal(sha(bore),"f6eac3322525cb91828cd0abdabd5f82b02e2113177e1d1d63d555808a649b02");
const shapeData={halfL:1.70,halfW:1.145,bottom:.352,top:2.56,margin:.022};
const R=(await import("../node_modules/@dimforge/rapier3d-compat/rapier.es.js")).default;await R.init();
const vec=(x,y,z)=>({x,y,z});
const world=new R.World({x:0,y:0,z:0}),shape=new R.Cuboid(shapeData.halfL,(shapeData.top-shapeData.bottom)/2,shapeData.halfW),Y=(shapeData.top+shapeData.bottom)/2, ids=new Map();
const add=(id,x,z,r,lo,hi)=>{const c=world.createCollider(R.ColliderDesc.cylinder((hi-lo)/2,r).setTranslation(x,(hi+lo)/2,z));ids.set(c.handle,id);return c.handle};
const stock=json("src/world/plots.json");
for(const [i,[x,z,s]] of stock.plants.entries())if(x>117&&x<133&&z>209&&z<228){const y=height(x,z);add("plots.plants["+i+"]",x,z,.34*s,y,y+5*s);}
for(const f of districts.find(d=>d.id==="jade-valley").features)if(f.solid&&/Tree|Pine/.test(f.model??"")){
 const [x,y,z]=f.points[0];if(x>117&&x<133&&z>209&&z<228)add(f.id,x,z,.35*f.scale,y,y+.70*7.8847852*f.scale);
}
for(const [i,[x,z,s]] of stock.stones.entries())if(x>115&&x<134&&z>209&&z<230&&s>.9){const y=height(x,z);add("stone."+i,x,z,.8*s,y-1,y+.78*s);}

world.step();
const fullLane=compileFixedRailLane("main",[...pines.edges,...b.edges],.16,6,0);
const center=f=>f.p.clone().addScaledVector(f.u,Y);
const [x,z,scale,yaw,pink]=stock.plants[490],baseY=height(x,z),rad=.34*scale,half=2.5*scale;
const production=[124.8978500366211,11.655253410339355,216.80825805664062], original=[x,baseY+half,z];
assert(Math.hypot(...production.map((v,i)=>v-original[i]))<.00001);
const owner=[...ids.entries()].find(([,id])=>id==="plots.plants[490]")?.[0],tree=world.getCollider(owner);
assert(tree&&tree.isEnabled());
const freq=d=>railFrame(fullLane.at(d));
const terms=[];
for(let i=0,n=Math.ceil(fullLane.lengthM/.16);i<=n;i++)terms.push(freq(fullLane.lengthM*i/n));
function fullSweep(){
 let hits=0,stockHits=0,ownerCounts={}; 
 for(const dir of [-1,1])for(let i=0;i<terms.length-1;i++){
  const f=terms[dir===1?i:terms.length-1-i],g=terms[dir===1?i+1:terms.length-2-i],from=center(f),to=center(g);
  const hit=world.castShape(from,f.q,to.clone().sub(from),shape,shapeData.margin,1,true)?.collider??world.intersectionWithShape(to,g.q,shape);
  if(hit){const id=ids.get(hit.handle);ownerCounts[id]=(ownerCounts[id]??0)+1;hits++;if(hit.handle===owner)stockHits++;}
 }
 return {sweeps:2*(terms.length-1),hits,stockHits,ownerCounts};
}
const old=fullSweep();assert(old.stockHits>10);
const firmCells=json(bore).cut.triangles;
assert.equal(sha(assetPath),"b5de759d07ade14caf8d92b6ad65337afbaf355716fd659b2b14836ff75a6ed7");
const bin=read(assetPath),jsonSize=bin.readUInt32LE(12),g=JSON.parse(bin.subarray(20,20+jsonSize)),dataStart=28+jsonSize;
const model=g.nodes.find(o=>o.name==="CommonTree_1");
assert(model&&!("translation" in model)&&!("rotation" in model)&&!("scale" in model));
function readValues(i,arity,type){
 const a=g.accessors[i],v=g.bufferViews[a.bufferView],steps={5126:4,5125:4,5123:2},len=steps[type],stride=v.byteStride??arity*len;
 assert(type===a.componentType&&Number.isInteger(len));
 const read=(offset)=>type===5126?bin.readFloatLE(offset):type===5125?bin.readUInt32LE(offset):bin.readUInt16LE(offset);
 return Array.from({length:a.count*arity},(_,i)=>read(dataStart+(a.byteOffset??0)+(v.byteOffset??0)+Math.floor(i/arity)*stride+i%arity*len));
}
const art=new R.World({x:0,y:0,z:0}),artShapes=g.meshes[model.mesh].primitives.map(part=>{
 const xyz=Float32Array.from(readValues(part.attributes.POSITION,3,5126).map(v=>v*1.24*scale)),faces=Uint32Array.from(readValues(part.indices,1,g.accessors[part.indices].componentType));
 const col=art.createCollider(R.ColliderDesc.trimesh(xyz,faces).setRotation({x:0,y:Math.sin(yaw/2),z:0,w:Math.cos(yaw/2)}));
 return {col,material:g.materials[part.material].name,triangles:faces.length/3};
});
function artSweep(root){
 for(const p of artShapes)p.col.setTranslation({x:root[0],y:root[1]-.10,z:root[2]});
 art.updateSceneQueries();let hits=0,parts={}; 
 for(const dir of [-1,1])for(let i=0;i<terms.length-1;i++){
  const f=terms[dir===1?i:terms.length-1-i],g=terms[dir===1?i+1:terms.length-2-i],from=center(f),to=center(g);
  const hit=art.castShape(from,f.q,to.clone().sub(from),shape,.07,1,true)?.collider??art.intersectionWithShape(to,g.q,shape);
  if(hit){hits++;const name=artShapes.find(a=>a.col.handle===hit.handle).material;parts[name]=(parts[name]??0)+1;}
 }
 return {sweeps:2*(terms.length-1),hits,parts,marginM:.07};
}
const maxShift=4,nearTrees=[...stock.plants.map(([x,z,s],i)=>({x,z,r:.34*s,id:i})).filter(o=>o.id!==490),...districts.find(d=>d.id==="jade-valley").features.filter(f=>f.solid&&/Tree|Pine/.test(f.model??"")).map(f=>({x:f.points[0][0],z:f.points[0][2],r:.35*f.scale,id:f.id}))];
const nearbyRocks=stock.stones.map(([x,z,s],i)=>({x,z,r:.8*s,id:i})).filter(o=>Math.hypot(o.x-x,o.z-z)<8);
const probes=[];
for(let a=-20;a<=20;a++)for(let b=-20;b<=20;b++){const D=Math.hypot(a,b)*.2;if(D>.001&&D<=maxShift+.001)probes.push({x:x+.2*a,z:z+.2*b,shift:D});}
probes.sort((a,b)=>a.shift-b.shift);
const safe=[];
let feetTested=0,nativeChecked=0;
const denied={protection:0,slope:0,trees:0,railAndCrown:0,cut:0,native:0,artEnvelope:0};
for(const p of probes){
 const sy=height(p.x,p.z),root=[p.x,sy,p.z];
 if(sy>=23||pink!==0||!withinWorld(p.x,p.z)||plotsClear(p.x,p.z)||reserved(p.x,p.z,.3)||path(p.x,p.z)<2||waters.surface(p.x,p.z,10.35)||riverPass?.clear(p.x,p.z,2.4*scale)||riverPass?.cliff(p.x,p.z)){denied.protection++;continue;}
 const rootsTest=[];
 for(const a of [-.56,0,.56])for(const b of [-.56,0,.56]){
   const X=p.x+a,Z=p.z+b;
   rootsTest.push([X,height(X,Z),Z]);
 }
 feetTested++;
 const grade=Math.max(...rootsTest.filter(a=>a[0]!==p.x||a[2]!==p.z).map(a=>Math.abs(a[1]-sy)/Math.hypot(a[0]-p.x,a[2]-p.z)));
 if(grade>.43){denied.slope++;continue;}
 if(nearTrees.some(o=>Math.hypot(p.x-o.x,p.z-o.z)<Math.max(1.65,o.r+rad+.65))||nearbyRocks.some(o=>Math.hypot(p.x-o.x,p.z-o.z)<o.r+.77)){denied.trees++;continue;}
 if(firmCells.some(q=>Math.hypot(q.cell[0]+.5-p.x,q.cell[1]+.5-p.z)<1.45)){denied.cut++;continue;}
 let routeClear=Infinity;for(const f of terms)routeClear=Math.min(routeClear,Math.hypot(f.p.x-p.x,f.p.z-p.z));
 // Keep the original canopy away from the player corridor, not just the native trunk;
 // actual prefab foliage radius still requires production visual check.
 if(routeClear<2.35){denied.railAndCrown++;continue;}
 tree.setTranslation(vec(p.x,sy+half,p.z));world.updateSceneQueries();nativeChecked++;
 const sw=fullSweep();if(sw.hits){denied.native++;continue;}
 const visuals=artSweep(root);if(visuals.hits){denied.artEnvelope++;continue;}
 safe.push({...p,root,groundRadialSlope:grade,rootContactSamples:rootsTest,routePlanClearM:routeClear,collider:[p.x,sy+half,p.z],native:sw,visualArtSweep:visuals});
 if(safe.length===3)break;
}
tree.setTranslation(vec(...original));world.updateSceneQueries();assert.deepEqual(fullSweep(),old);
const target=safe[0];art.free();
const beforeCount=nearTrees.filter(o=>Math.hypot(x-o.x,z-o.z)<6).length+1,afterCount=target?nearTrees.filter(o=>Math.hypot(target.x-o.x,target.z-o.z)<6).length+1:null;
console.log(JSON.stringify({schema:"windstars.m02.return.pine-490-transplant.v1",authorization:"CANDIDATE ONLY; not in loaded scene, both old physical stops preserve until review, no route/regional authorization, no proof of animation or weather",source:{plotSHA:sha("src/world/plots.json"),field:sha(field),pine:sha(pre),bore:sha(bore),identity:"fixed seeded scenery world.plots.plants[490]",onlyProductionUse:"src/world/scenery.ts, generic seeded tree mesh and matching streamed native cylinder; no source landmark/spec/nav/save reference"},protectedAllowlist:"Only move this ordinary fixed scenery tree. Nothing else is omitted or moved. The input raw asset and stock map are not mutated.",sameAsset:{assetSHA:sha(assetPath),lodPrimitives:artShapes.map(({material,triangles})=>({material,triangles})),model:"CommonTree_1",rawScale:scale,renderScale:1.24*scale,yawRad:yaw,pink,colliderRadiusM:rad,colliderHalfHeightM:half,visualRootYOffset:-.1,legacyRecord:[x,z,scale,yaw,pink]},nativeArchivedOriginal:{center:original,negative:old,restoredExactlyAfterTest:true},selected:target??null,countWithinSixM:{before:beforeCount,after:afterCount},reservePolicy:{maxShiftM:maxShift,slopeGate:.43,routeCanopyConservativeM:2.35},statistics:{probes:probes.length,feetTested,nativeChecked,denied},knownLimitations:"same host stock trunk and ordinary scenery shell; actual production art canopy/walk/water/scenery re-instantiation and save NOT RUN"},null,2));
world.free();
}finally{await v.close()}
