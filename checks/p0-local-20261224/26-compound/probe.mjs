// P0-26: bounded native capability + three fixture queries. No simulation or app changes.
// Run from a verified P0-23 private source root under Node 24. Read only.
import {createRequire,registerHooks,stripTypeScriptTypes} from "node:module";
import {resolve,join} from "node:path";
import {pathToFileURL,fileURLToPath} from "node:url";
import {readFileSync as read} from "node:fs";
import {createHash} from "node:crypto";
import assert from "node:assert/strict";
const req=createRequire(resolve("package.json")),sha=b=>createHash("sha256").update(b).digest("hex");
const json=p=>JSON.parse(read(p)),pin=(p,h)=>{assert.equal(sha(read(p)),h,p);return json(p)};
const pins={
 "src/cartography/rail-fixed-track.ts": "869da0038e74900a03f7063fa4ba4fba22f2fc269da37c56e3c233525ac644e9",
 "src/cartography/rail-volume.ts": "8b3fa6055690198327b3f0bc90c54f62239a7586bc92dd610aba3487b087d025",
 "src/cartography/rail-line.ts": "05d0301bf6f1ea6cabf6b0d8cf5db773172a7897fc60892552c9ea7a9a219e38",
 "src/physics.ts": "cde4c5373701f1b5cd08d533a27417f99981dc4f812c822c04c2cca16837cc27",
 "studio/examples/m02/bluedepth-west-trunk.candidate.json": "e6b205d140a00e1be0ffeb0a1b33586d1aeacea6386731e51eb11afc6cf2bbd4",
 "studio/examples/m02/bluedepth-northwest-arc.candidate.json": "0cfb5014c8e44af7772a49d1f2a21b6c12b49c39a65bf042893fccc8f9294dda",
 "studio/forge/m02-underground-batch.ts": "446fb042ba4997ddf094b13759fd56f10e0233fe913c90bde3ff49bee1f4f72b",
 "src/cartography/m02-forge-co-install-recovery.local.ts": "2fbea08ff01279b40c6622fd37d5527f9da92887d60c1df877ae4c74d12f56ef",
 "src/world/sealed-cells.ts": "6780bdc19a95f939ea46fb146b85d645c4cca4bc6fcf8a5b85fb5cc96c970fa7",
 "src/world/dock-sweep.ts": "2c70a9a649713242d225c8197df75fa9236c752b4e17513e2bbd8d7a21d98d52",
 "src/world/local-index.ts": "628b0f8eb7a7eb4df12f877c6b5ee796cc58d2df80f76151c3c5b522a1774517"
};
for(const [p,h] of Object.entries(pins))assert.equal(sha(read(p)),h,p);
const previous=process.argv[2];
// Coordinates are from the original SOLID side only. No P0-24/25 trial is imported.
const tie=pin(join(previous,"proof.json"),"3dba7ea3c8936a847f12069eba72f6e042e38503209e40be50656d160fdc7d99").example;
const box=pin(join(previous,"base-touch.json"),"7cc0e4b2390e244daa485048b37417f389bb4d3d307fc8f2ce85e21c7b069249").actors[3];
const drop=pin(join(previous,"base.json"),"5ca1dcf843df6909c9ea9cb4e778335f0acfb3aa1d52aa30962ab4fe8d8383c8").drop;
assert.equal(box.s,454.18607744181537);assert(box.mass===5&&box.ccd&&box.kind==="box");
assert.equal(drop.length,48);
const dir=req.resolve("@dimforge/rapier3d-compat/package.json").replace(/package\.json$/,"");
const es=pathToFileURL(join(dir,"rapier.es.js")).href;
const R=(await import(es)).default,T=await import(pathToFileURL(req.resolve("three")).href);
await R.init();assert.equal(R.version(),"0.17.3");
const constructors=o=>Object.getOwnPropertyNames(o).filter(k=>typeof o[k]==="function"&&!k.startsWith("_")).sort();
const raw=new R.Cuboid(.01,.01,.01).intoRaw(),wasm=read(join(dir,"rapier_wasm3d_bg.wasm"));
const names=WebAssembly.Module.exports(new WebAssembly.Module(wasm)).map(x=>x.name);
const api={version:R.version(),esSHA256:sha(read(fileURLToPath(es))),wasmSHA256:sha(wasm),
 rawEnum8:/\bCompound\s*=\s*8\b/.test(read(join(dir,"rapier_wasm3d.d.ts"),"utf8")),
 publicEnum8:R.ShapeType[8]??null,publicNames:Object.keys(R).filter(x=>/compound/i.test(x)),
 desc:constructors(R.ColliderDesc),raw:constructors(raw.constructor),
 wasmCount:names.length,wasmCompound:names.filter(k=>/compound/i.test(k)),wasmCuboid:names.includes("rawshape_cuboid")};
raw.free();
assert(api.rawEnum8&&api.wasmCuboid&&api.raw.includes("cuboid")&&api.desc.includes("cuboid"));
assert.equal(api.publicEnum8,null);
assert(![...api.publicNames,...api.desc,...api.raw,...api.wasmCompound].some(k=>/compound/i.test(k)));
// Load original TS in memory. Only the original build-time visual tiling constant is supplied.
const root=pathToFileURL(process.cwd()+"/").href;
const hooks=registerHooks({
 resolve(spec,ctx,next){
  if(spec==="@dimforge/rapier3d-compat")return {shortCircuit:true,url:es};
  if(spec.startsWith(".")&&ctx.parentURL?.startsWith(root)&&ctx.parentURL.endsWith(".ts")&&!spec.endsWith(".ts"))
    return next(spec+".ts",ctx);
  return next(spec,ctx);
 },
 load(url,ctx,next){
  if(!url.startsWith(root)||!url.endsWith(".ts"))return next(url,ctx);
  const path=fileURLToPath(url);assert(Object.hasOwn(pins,path.slice(process.cwd().length+1)));
  const ts=read(path,"utf8").replace("import.meta.env.VITE_WS_PRIVATE_FORGE_VISUAL_TILES",'"1"');
  return {shortCircuit:true,format:"module",source:stripTypeScriptTypes(ts)};
 }
});
const forge=await import(root+"studio/forge/m02-underground-batch.ts");
hooks.deregister();
const sources=["bluedepth-west-trunk","bluedepth-northwest-arc"].map(n=>json("studio/examples/m02/"+n+".candidate.json"));
const pt=([x,y,z])=>({x,y,z}),quat=([x,y,z,w])=>({x,y,z,w}),xyz=p=>[p.x,p.y,p.z],q4=q=>[...xyz(q),q.w];
const last=drop[31].slice(0,3),samples=[];
let emitted=0;
const sink={createCollider(d){
 const i=emitted++,p=d.translation,e=d.shape.halfExtents;
 const pair=i===tie.indices[0]||i===tie.indices[1];
 const boxPart=(i>=box.j-1&&i<=box.j+2);
 const delta=new T.Vector3().copy(pt(last)).sub(p);
 const nearDrop=delta.length()<4&&delta.applyQuaternion(new T.Quaternion().copy(d.rotation).normalize().invert())
  .toArray().map((x,j)=>Math.max(Math.abs(x)-xyz(e)[j],0)).reduce((s,x)=>s+x*x,0)<.24**2;
 if(pair||boxPart||nearDrop)samples.push({i,d,group:pair?"tie":boxPart?"box":"drop"});
 return {handle:i};
},updateSceneQueries(){}};
// Emit descriptors in source order. No full native world or graphics context is constructed.
const stage=forge.installUndergroundChain("m02.forge.recovered.closed-survey",sources,{world:sink},new T.Scene());
assert.equal(emitted,52211);assert.equal(stage.partCount,emitted);
assert(samples.length<32&&samples.some(x=>x.group==="drop"));
const seal=read("src/world/sealed-cells.ts","utf8");
assert(seal.includes("owned.length !== 52211")&&seal.includes("byHandle.has(h) || c.parent() || c.isSensor()")&&seal.includes("c.shapeType() !== R.ShapeType.Cuboid"));
const fields=["collisionGroups","solverGroups","isSensor","isEnabled","friction","frictionCombineRule","restitution","restitutionCombineRule","activeEvents","activeHooks","activeCollisionTypes","density","contactSkin","contactForceEventThreshold"];
function measure(attached){
 const w=new R.World({x:0,y:-9.81,z:0}),bodies=new Map(),labels=new Map(),rows=[];
 assert.equal(w.timestep,Math.fround(1/60));
 for(const {i,group,d} of samples){
  if(attached&&!bodies.has(group))bodies.set(group,w.createRigidBody(R.RigidBodyDesc.fixed()));
  const c=w.createCollider(d,bodies.get(group));
  assert.equal(c.shapeType(),R.ShapeType.Cuboid);
  assert.equal(!!c.parent(),attached);
  if(attached)assert(c.parent().isFixed());
  const arr=[i,group,...xyz(c.translation()),...q4(c.rotation()),...xyz(c.halfExtents()),...fields.map(k=>c[k]())];
  rows.push(arr);labels.set(c.handle,i);
  if(i===tie.indices[0])assert.deepEqual(xyz(c.translation()),tie.bolt);
  if(i===tie.indices[1])assert.deepEqual(xyz(c.translation()),tie.plate);
 }
 w.updateSceneQueries();
 const gate=c=>c.isValid()&&!c.parent()&&!c.isSensor()&&c.isEnabled()&&c.shapeType()===R.ShapeType.Cuboid;
 const query=predicate=>{
  const points=[],rays=[];
  w.intersectionsWithPoint(pt(tie.bolt),c=>{points.push(labels.get(c.handle));return true},undefined,undefined,undefined,undefined,predicate);
  const ray=new R.Ray(pt(tie.bolt),{x:0,y:-1,z:0});
  w.intersectionsWithRay(ray,.1,true,h=>{rays.push([labels.get(h.collider.handle),h.timeOfImpact]);return true},undefined,undefined,undefined,undefined,predicate);
  const test=(p,q,shape)=>{
   const hits=[];
   w.intersectionsWithShape(pt(p),quat(q),shape,c=>{hits.push(labels.get(c.handle));return true},undefined,undefined,undefined,undefined,predicate);
   return hits;
  };
  return {points,rays,
   boxInitial:test(box.origin,box.q,new R.Cuboid(.46,.46,.46)),
   boxAfterStep1:test(box.frames[0].p,box.frames[0].q,new R.Cuboid(.46,.46,.46)),
   dropAtStep32:test(last,[0,0,0,1],new R.Ball(.2))};
 };
 const out={colliders:w.colliders.len(),fixedParents:bodies.size,dt:w.timestep,eligible:w.colliders.getAll().filter(gate).length,
   localHandleLabels:rows.map(x=>x.slice(0,2)),poseShapeAttributesSHA256:sha(JSON.stringify(rows)),unfiltered:query(undefined),standaloneOnly:query(gate)};
 w.free();return out;
}
const base=measure(false),shared=measure(true);
assert.equal(base.poseShapeAttributesSHA256,shared.poseShapeAttributesSHA256);
assert.equal(base.colliders,shared.colliders);assert.equal(shared.fixedParents,3);
assert.equal(base.eligible,base.colliders);assert.equal(shared.eligible,0);
assert.deepEqual(base.unfiltered,base.standaloneOnly);
assert.deepEqual([...base.unfiltered.rays].sort(),[[tie.indices[1],0],[tie.indices[0],0]]);
assert.equal(base.unfiltered.boxInitial.length,0);assert(base.unfiltered.boxAfterStep1.includes(box.j));
assert(base.unfiltered.dropAtStep32.length>0);
assert.deepEqual(base.unfiltered,shared.unfiltered);
assert(Object.values(shared.standaloneOnly).every(xs=>!xs.length));
const out={status:"HOLD",source:"P0-23 73ddb3e32ed42cdfa07b80fe6457f70aa12cc854",api,
 scope:"Original descriptor samples only. Native overlap at recorded poses. No dynamic replay, scene benchmark, vehicle or device run.",
 anchors:{tieM:tie.indices[2],boxM:box.s,dropM:410,dropStep:32,boxCCD:box.ccd,boxKg:box.mass,ballRadius:.2},
 emitted,fields,base,shared};
console.log(JSON.stringify(out,null,2));
