// Isolated component rig. Never issues route grants or removes any stop.
// Args: root, pinned web, input directory, mode (A / B / off), private output file.
import {createRequire} from 'node:module';
import {dirname,join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {readFileSync as read,writeFileSync as write} from 'node:fs';
import assert from 'node:assert/strict';
const [root,web,inputs]=process.argv.slice(2,5).map(x=>resolve(x));
const [mode,out]=process.argv.slice(5,7);
const req=createRequire(join(root,'package.json'));
const sha=x=>createHash('sha256').update(x).digest('hex');
process.env.NODE_ENV='production';
globalThis.location=new URL('https://appassets.androidplatform.net/index.html');
const {createServer}=await import(pathToFileURL(join(dirname(req.resolve('vite/package.json')),'dist/node/index.js')).href);
const T=await import(pathToFileURL(join(dirname(req.resolve('three')),'three.module.js')).href);
const V=T.Vector3,es=join(dirname(req.resolve('@dimforge/rapier3d-compat')),'rapier.es.js');
const disk=join(inputs,'field-habitat-v1/districts.json'),flora=join(inputs,'flora.json');
assert.equal(sha(read(disk)),'5f8dda3f718691496ee73b17378a9d4e8ba35e2ba39e227682b01fe52da21fd4');
assert.equal(sha(read(flora)),'6dfcb5e33583a30bc7e730e3010c4a9a2188f3e94e620caf76ce272f26685b5c');
const data=read(join(web,'v01f/return-closed.json'));
assert.equal(sha(data),'33c3546382de0fc80de75d4b37e500555c8a88d14a4898dff21b6969fe6b0868');
const flags=JSON.parse(read(join(root,'../result.json'))).observed.effective;
if(mode==='off')delete flags.VITE_WS_PRIVATE_P0_RETURN_123;
assert.equal(flags.VITE_WS_PRIVATE_P0_RETURN_123,mode==='B'?'1':undefined);
const v=await createServer({root,envFile:false,configFile:false,mode:'production',logLevel:'error',cacheDir:resolve(dirname(out),'v'+mode),
 resolve:{alias:{'@dimforge/rapier3d-compat':es}},
 plugins:[{name:'pinned-63',enforce:'pre',resolveId(id,src){
  if(src?.endsWith('/cartography/active.ts'))return id==='./districts.json'?disk:id==='./surface-flora-compiled.json'?flora:null;
 }}],
 server:{middlewareMode:true,hmr:false,watch:null},optimizeDeps:{noDiscovery:true,include:[]},
 define:{__WS_PRIVATE_CREEK__:'true',__WS_PRIVATE_FACADES__:'true',...Object.fromEntries(Object.entries(flags).map(([k,val])=>['import.meta.env.'+k,JSON.stringify(val)]))}});
const mod=k=>v.ssrLoadModule('/src/'+k+'.ts');
const report={mode,sha:sha(data)};
let phys;
try{
 const R=(await v.ssrLoadModule(es)).default;await R.init();
 const {height,mountUnifiedReturnOpenings}=await mod('land'),{Physics}=await mod('physics');
 const {prepareUnifiedReturn,mountUnifiedReturnClosed}=await mod('cartography/m02-return-unified-closed');
 const {mountReturnMeshes}=await mod('cartography/m02-return-shared-mesh');
 const {compileFixedRailLane}=await mod('cartography/rail-line'),{railFrame}=await mod('cartography/rail-volume');
 const {createRailCart}=await mod('cartography/rail-cart');
 const buf=data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength);
 await assert.rejects(prepareUnifiedReturn(buf.slice(0,-1),height),/wrong isolated/);
 const src=await prepareUnifiedReturn(buf,height);
 assert.equal(!!src.bands,mode==='B');
 mountUnifiedReturnOpenings(src.cuts.groups.map(q=>q.cells));
 phys=new Physics();
 const w=phys.world,scene=new T.Scene(),res=mountUnifiedReturnClosed(scene,w,src);
 assert(res.heldFixtures.length===22&&res.seams.length===29&&res.seams.every(q=>q.proved&&q.negativeWhenMissingMate));
 assert(!res.authorized&&!res.installed&&!res.realWorldDriver);
 const all=new Map(),h=createHash('sha256'),f=createHash('sha256'),steels=createHash('sha256');
 const raw=JSON.parse(data),orig=new Map(raw.sections.flatMap(s=>s.partGroups.flat().map(p=>[p.id,p])));
 let tri=0,proxy=0,newTri=0,oldTri=0,draw=0,visualTri=0,heads=0;
 const headRoles=new Set(['rail-head','run-head','running-head']);
 const bandIDs=new Set();
 w.forEachCollider(c=>{
   const id=res.name(c);if(!id)return;
   assert(!all.has(id)&&!c.parent()&&c.isEnabled()&&!c.isSensor()&&c.shapeType()===R.ShapeType.TriMesh);
   all.set(id,c);const n=c.indices().length/3;tri+=n;
   const result=[id,c.translation(),sha(Buffer.from(c.vertices().buffer)),sha(Buffer.from(c.indices().buffer))];
   f.update(JSON.stringify(result));
   if(id.startsWith('p0.return.band.')){proxy++;bandIDs.add(id);newTri+=n}
   else{assert(orig.has(id));oldTri+=n;if(headRoles.has(orig.get(id).role)){heads++;steels.update(JSON.stringify(result))}}
 });
 scene.updateMatrixWorld(true);
 scene.traverse(x=>{
  if(!x.isMesh)return;
  const g=x.geometry;
  assert(orig.has(x.name));
  draw++;visualTri+=g.index.count/3;
  h.update(JSON.stringify([x.name,x.material.type,x.material.color.getHex(),x.material.side,x.receiveShadow,x.castShadow,x.matrixWorld.elements]));
  for(const a of [g.index,g.getAttribute('position'),g.getAttribute('normal')])h.update(Buffer.from(a.array.buffer));
 });
 assert.equal(heads,1546);assert.equal(draw,6439);assert.equal(visualTri,79908);
 assert.equal(all.size,res.physicalObjects);
 assert.equal(all.size,mode==='B'?3102+proxy:6439);
 const caps=new Set(res.heldFixtures);
 for(const name of caps)assert(all.has(name));
 report.stock={source:orig.size,actual:all.size,tri,proxy,newTri,oldTri,draw,visualTri,heads,caps:caps.size,visual:h.digest('hex'),steel:steels.digest('hex'),physics:f.digest('hex'),seams:res.seams.length,steelChecks:res.seams.reduce((t,q)=>t+q.checks,0),cut:src.cuts.cells,grant:res.authorized};
 console.log('stock',report.stock);
 const lane=compileFixedRailLane('main',src.compiled.flatMap(s=>s.run.edges),.16,6,0);
 const frame=m=>railFrame(lane.at(m)),down=new V(0,-1,0);
 let cum=0;const spans=report.spans=src.compiled.map(s=>{
  const a=cum,b=a+compileFixedRailLane('main',s.run.edges,.16,6,0).lengthM;cum=b;
  return [s.owner,a,b,s.groups.flat().filter(p=>src.bands?.has(p.id)).length]
 });
 const names=new Set('jade-buffer-bore subgap-closure deep-hollow supported-fold dry-approach stone.311-span west-valley center-dry-outlet center-ridge-retained-prefix north-first-batch-0 north-first-batch-1 north-first-batch-2 north-first-batch-3 north-pine-0 north-pine-1 north-s68-100-real-gap north-fern-bridge north-high-bridge north-rev3-trestle'.split(' '));
 const floorRoles=new Set(['founded-bed','founded-railway-bed','through-deck','continuous-deck','rail-deck','continuous-founded-rail-bed','carriage-deck']);
 const floors=new Set();
 for(const [id,p] of orig)if(floorRoles.has(p.role)){
    const b=src.bands?.get(id);if(b!==null)floors.add(b?.id??id);
 }
 const floorOnly=c=>floors.has(res.name(c));
 const ray=(o,d,dist,filter)=>w.castRayAndGetNormal(new R.Ray(o,d),dist,true,undefined,undefined,undefined,undefined,filter);
// Run on the same mounted B instance before exercise. Each old prism's outer
// witnesses are mapped to a specific live closed band, never to nearby scenery.
if(mode==='B'){
 const faces={direct:0,miss:[],paired:0,outerRays:0,closed:0,ringCount:0,maxOffset:0,ringWorstY:0,ringWorstXZ:0,edgeSamples:0,edgeEmpty:0,flanksEmpty:0,footMissing:0,footCasts:0,worstGap:0,rawFloorEmpty:0,roleTotal:{}};
 const starts=new Map(),ends=new Map(),deckNames=new Set();
 let band;
 for(const [id,b] of src.bands){
  if(b)band=b;
  const p=orig.get(id),v=Float32Array.from(p.positions);
  const key=offset=>p.role+'|'+v.slice(offset,offset+12).join(',');
  starts.set(key(0),band.id);ends.set(key(12),band.id);
  if(floorRoles.has(p.role))deckNames.add(band.id);
  faces.roleTotal[p.role]=(faces.roleTotal[p.role]||0)+1;
 }
 const originals=[],boundary=new Map();faces.maxExtension=0;
 function flush123(){
   if(!originals.length)return;
   const chain=originals.splice(0);
   const oldRings=[chain[0].slice(0,12),...chain.map(q=>q.slice(12))];
   const live=all.get(band.id);
   assert(live&&live.isValid()&&!live.isSensor()&&live.isEnabled());
   const ix=live.indices(),edgeCount=new Map();
   for(let k=0;k<ix.length;k+=3)for(let u=0;u<3;u++){
     const a=ix[k+u],b=ix[k+(u+1)%3],pair=[Math.min(a,b),Math.max(a,b)].join(',');
     const entry=edgeCount.get(pair)??[0,0];entry[0]++;entry[1]+=a<b?1:-1;edgeCount.set(pair,entry);
   }
   assert([...edgeCount.values()].every(([n,s])=>n===2&&s===0));
   faces.closed++;
   const rings=[];for(let j=0;j<band.positions.length;j+=12)rings.push(band.positions.slice(j,j+12));
   if(deckNames.has(band.id)){
     for(const [i,j] of [[0,0],[rings.length-1,oldRings.length-1]]){
       const r=rings[i],o=oldRings[j];
       const gap=Math.max(...[0,3,6,9].map(k=>Math.hypot(...[0,1,2].map(n=>r[k+n]-o[k+n]))));
       assert(gap>.0001&&gap<.0031);
       faces.maxExtension=Math.max(faces.maxExtension,gap);
       rings[i]=o;
     }
     boundary.set(band.id,[oldRings[0],oldRings.at(-1)]);
   }
   const match=rings.map(r=>oldRings.findIndex(o=>o.every((v,i)=>v===r[i])));
   assert(match[0]===0&&match.at(-1)===oldRings.length-1);
   const dist=[0];
   for(let i=1;i<oldRings.length;i++){
    const a=oldRings[i-1],b=oldRings[i];
    dist.push(dist[i-1]+Math.hypot(...[0,1,2].map(k=>(b[k]+b[k+3]-a[k]-a[k+3])/2)));
   }
   for(let u=1;u<match.length;u++){
    const i=match[u-1],j=match[u];assert(j>i);
    faces.ringCount++;
    for(let k=i+1;k<j;k++){
     const t=(dist[k]-dist[i])/(dist[j]-dist[i]);
     for(let n=0;n<12;n+=3){
      const d=p=>oldRings[k][p]-oldRings[i][p]*(1-t)-oldRings[j][p]*t;
      faces.ringWorstXZ=Math.max(faces.ringWorstXZ,Math.hypot(d(n),d(n+2)));
      faces.ringWorstY=Math.max(faces.ringWorstY,Math.abs(d(n+1)));
     }
    }
   }
 }
 for(const [id,b] of src.bands){
   if(b){flush123();band=b}
   const p=orig.get(id),v=Float32Array.from(p.positions);
   originals.push(v);
   const point=k=>new V(...p.positions.slice(k*3,k*3+3));
   const center=Array.from({length:8},(_,i)=>point(i)).reduce((a,b)=>a.add(b),new V()).multiplyScalar(1/8);
   const owner=c=>c===all.get(band.id);
   for(let k=0;k<4;k++){
    const next=(k+1)%4;
    const q=point(k).add(point(next)).add(point(k+4)).add(point(next+4)).multiplyScalar(.25);
    const unit=q.clone().sub(center).normalize(),start=q.clone().addScaledVector(unit,.08),dir=unit.negate();
    const hit=ray(start,dir,.165,owner);faces.outerRays++;
    if(hit){faces.direct++;faces.maxOffset=Math.max(faces.maxOffset,Math.abs(hit.timeOfImpact-.08));continue}
    const t=point(k+4).sub(point(k)).normalize();
    const flanks=[-.002,.002].map(s=>ray(start.clone().addScaledVector(t,s),dir,.165,owner)?.timeOfImpact??null);
    const ball=w.castShape(start,new T.Quaternion(),dir,new R.Ball(.008),0,.165,true,undefined,undefined,undefined,undefined,owner);
    const direct=all.get(band.id).castRay(new R.Ray(start,dir),.165,true);
    faces.miss.push({role:p.role,index:faces.outerRays,side:k,band:band.id,flanks,ball:ball?.time_of_impact??null,direct});
   }
 }
 flush123();
 const foot=new R.Capsule(.56,.3),Q=new T.Quaternion();
 // Probe centre/shoulder support at *every* end, including exact Float32 joins.
 for(const id of deckNames){
   const vv=boundary.get(id).flatMap(r=>Array.from(r)),o=new V();
   const at=i=>new V(...vv.slice(i,i+3)).add(o);
   for(const k of [0,vv.length-12]){
     const a=at(k+6),b=at(k+9),centre=a.clone().lerp(b,.5);
     const normal=a.clone().sub(b).normalize(),f=normal.clone().cross(down).normalize();
     for(const x of [-.89,-.53,0,.53,.89]){
       const p=centre.clone().addScaledVector(normal,x);
       const r0=p.clone().addScaledVector(down,-.4);
       for(const offset of [-.002,0,.002]){
        const s=r0.clone().addScaledVector(f,offset);
        const under=ray(s,down,.6,floorOnly);
        faces.edgeSamples++;
        if(!under){faces.edgeEmpty++;if(offset)faces.flanksEmpty++}
        else faces.worstGap=Math.max(faces.worstGap,Math.abs(under.timeOfImpact-.4));
       }
       const hit=w.castShape(p.clone().addScaledVector(down,-1.15),Q,down,foot,0,.55,true,undefined,undefined,undefined,undefined,floorOnly);
       faces.footCasts++;if(!hit||hit.normal1.y<.85)faces.footMissing++;
     }
   }
 }
 for(const [key,first] of starts)if(ends.has(key)&&ends.get(key)!==first)faces.paired++;
 report.faces=faces;console.log('faces',JSON.stringify(faces));
 write(out,JSON.stringify(report));
}
}finally{phys?.world.free();await v.close()}
