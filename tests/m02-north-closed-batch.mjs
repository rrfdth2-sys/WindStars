/** L1 exact input + native staging mount; this does not test playable track. */
import assert from "node:assert/strict";
import {readFileSync as read} from "node:fs";
import {createHash} from "node:crypto";
import {resolve,dirname,join} from "node:path";
import {createRequire} from "node:module";
import {createServer} from "vite";
import {Scene,Vector3} from "three";
const sha=b=>createHash("sha256").update(b).digest("hex");
const source=read(resolve(process.argv[2]??"studio/examples/m02/jade-s43-return-north-first-batches.candidate.json"));
const pin="d2ccd83c79ebecd6df6f59ccd29c0961bd2102e0391c7f603a66bf2f463ea495";
assert.equal(sha(source),pin);
const raw=JSON.parse(source),prototype=JSON.parse(read("studio/examples/m02/jade-s43-return-north-cw-main-underpass.candidate.json")).geometry;
const rapier=join(dirname(createRequire(import.meta.url).resolve("@dimforge/rapier3d-compat")),"rapier.es.js");
const vite=await createServer({configFile:false,resolve:{alias:{"@dimforge/rapier3d-compat":rapier}},server:{middlewareMode:true,hmr:false},optimizeDeps:{noDiscovery:true,include:[]}});
try{
 const {applyNorthRidgeWeld,auditNorthExistingBoundary,compileNorthClosedBatch,compileNorthBatchCuts,mountNorthClosedBatch}
  =await vite.ssrLoadModule("/src/cartography/m02-north-batch.ts");
 const p=compileNorthClosedBatch(raw,pin);
 assert.equal(p.pieces.length,4);assert.equal(p.joins.length,2);assert.equal(p.entered,false);
 assert.equal(p.routeLinks,0);assert.equal(p.cuts.cells.length,0);assert(Math.abs(p.metres-36.11119084224)<.0001,p.metres);
 const ends=prototype.sockets.map((x,i)=>({...x,cap:prototype.parts.filter(e=>e.role==="visible-and-collidable-sealed-bore-stop")[i].id}));
 const prior=auditNorthExistingBoundary(p,ends);
 assert.equal(prior.length,2);assert(prior.every(x=>x.coincidentM<.00001&&!x.clearToEnter));
 const negative=(f,pattern)=>{const q=structuredClone(raw);f(q.geometry);assert.throws(()=>compileNorthClosedBatch(q,pin),pattern);};
 negative(g=>g.segments.splice(1,1),/required count/);
 negative(g=>g.segments.reverse(),/unordered/);
 negative(g=>g.networkLinks.push({from:"bad",to:"bad"}),/required count/);
 negative(g=>g.segments[0].ports[1].lockedClosed=false,/physical port or cap/);
 negative(g=>g.segments[0].parts=g.segments[0].parts.filter(x=>x.id!==g.segments[0].ports[1].cap),/physical port or cap/);
 negative(g=>g.segments[0].ports[1].position[0]+=.01,/detached/);
 negative(g=>g.segments[0].ports[1].id="disjoint.next",/stable socket/);
 negative(g=>g.segments[0].parts.push(g.segments[0].parts[0]),/duplicated owned/);
 negative(g=>g.segments[0].parts.push({...g.segments[0].parts[0],id:g.segments[0].id+".duplicated"}),/duplicated same-world/);
 assert.throws(()=>auditNorthExistingBoundary(p,[{...ends[0],lockedClosed:false},ends[1]]),/caps? witness/);
 const original=structuredClone(raw);
 const cut={cell:[220,128],triangleIndex:0,replaceWith:[[[220,18,128],[221,18,128],[220,18,129]]]};
 const dup=compileNorthBatchCuts([cut,structuredClone(cut)]);assert.equal(dup.cells.length,1);assert.equal(dup.mesh[0].indices.length,3);
 assert.throws(()=>compileNorthBatchCuts([cut,{...cut,replaceWith:[]}]),/conflicting/);
 assert.deepEqual(raw,original);
 const R=(await vite.ssrLoadModule(rapier)).default;await R.init();
 const world=new R.World({x:0,y:-9.81,z:0});const scene=new Scene();
 const q=mountNorthClosedBatch(scene,world,p);
 assert.equal(q.mounted,4);assert.equal(q.parts,690);assert.equal(q.caps.length,8);assert(q.caps.every(c=>c.clearToEnter===false));
 assert.equal(q.joins.length,2);assert(q.joins.every(j=>j.read.proved&&!j.clearToEnter));
 assert.equal(q.routeLinks,0);assert.equal(q.traffic,"HOLD"); assert.equal(q.entered,false);
 const coldCuts={...p,cuts:dup};assert.throws(()=>mountNorthClosedBatch(scene,world,coldCuts),/separately pinned/);
 assert.equal(scene.children.length,4);
 const {mounts,...snapshot}=q;assert.equal(mounts.length,4);
 console.log(JSON.stringify({result:"PASS attached exact 4 capped terrain-only batches in the isolated native scene; running authority HOLD",native:snapshot,protectedPrototypeSocketPins:prior,
   browser:"NOT RUN",trafficOpened:false},null,2));
 if(process.argv[3]&&process.argv[4]){
   const ridge=read(process.argv[3]),splice=read(process.argv[4]);
   assert.equal(sha(ridge),"6bddb54e1feefca8ebd6c7bc1d77f8cdcf2c82f8d8491fee76c01a95077cdc45");
   assert.equal(sha(splice),"5e70841957b272c2a191ffabfc5bca8f6ae98b054458065c30365a70b8138a93");
   const {compileNorthSplice,mountNorthOccupiedTest}=await vite.ssrLoadModule("/src/cartography/m02-north-assembled.ts");
   const {mountReturnMeshes,prepareReturnMeshes}=await vite.ssrLoadModule("/src/cartography/m02-return-shared-mesh.ts");
   const json=(id)=>JSON.parse(read("studio/examples/m02/jade-s43-return-north-cw-main-"+id+".candidate.json"));
   const shaft=json("inspection").geometry,wall=new Map(json("wall-relief").geometry.replacements.map(x=>[x.id,x])),
    bay=json("platform-clearance").geometry.replacements[0];
   const parts=[...prototype.parts.filter(x=>!shaft.removePartIds.includes(x.id)).map(x=>wall.get(x.id)??x),
    ...shaft.parts.map(x=>x.id===bay.id?bay:x)];
   const pads=prototype.parts.filter(x=>x.role==="visible-and-collidable-sealed-bore-stop").map(x=>x.id),center={
     id:prototype.id,edges:prototype.edges,caps:pads,steel:parts.filter(x=>x.role==="running-head").map(x=>x.id),sha:raw.sources.sample};
   const source=JSON.parse(splice),predecessor=JSON.parse(ridge);
   const weldBytes=process.argv[5]?read(process.argv[5]):null;
   if(weldBytes)assert.equal(sha(weldBytes),"97497b3e65de73a3797a95454e6a8037ae0c842bdd87454da9b9ae785a50e0dd");
   const weld=weldBytes?applyNorthRidgeWeld(p,JSON.parse(weldBytes)):null;
   const active=weld?.batch??p,assembly=compileNorthSplice(predecessor,source,active,center);
   assert.equal(assembly.joins.length,5);assert.equal(assembly.inner.length,9);assert.equal(assembly.cuts.length,22);
   const mutated=structuredClone(source);mutated.geometry.interiorFixtureCapOmissionsOnly[0]=assembly.outer[1];
   assert.throws(()=>compileNorthSplice(predecessor,mutated,p,center),/internal cap list/);
   const bWorld=new R.World({x:0,y:-9.81,z:0}),bScene=new Scene();
   const _s=mountNorthClosedBatch(bScene,bWorld,active,weld?.shared);
   const c=mountReturnMeshes(bScene,bWorld,prepareReturnMeshes(parts.map(p=>({id:p.id,positions:p.vertices.flat(),indices:p.indices.flat(),color:0x686157}))),true);
   const native=mountNorthOccupiedTest(bScene,bWorld,assembly,_s,c,weld?.shared);
   if(weld){
      for(const [id,origin] of weld.shared){
        const col=native.objects.get(id);assert(col?.isValid());
        const p=col.translation();assert.deepEqual([p.x,p.y,p.z],origin);
      }
      assert(weld.removed.every(x=>!native.objects.has(x)));
   }
   assert(native.outer.every(x=>x.live));assert.equal(native.withdrawnQaStops.length,9);
   assert(native.evidence.every(q=>q.proved&&q.checks===16));
   console.log(JSON.stringify({result:"PASS host native cap withdrawal and five steel-only head reads. Production terrain and vehicle NOT RUN here.",
      exactLengthM:assembly.total,caps:native.outer,withdrawnQaStops:native.withdrawnQaStops,evidence:native.evidence},null,2));
   if(process.env.WS_M02_NORTH_RAY_DIAG_B){
     const {railFrame,bogieOffsets}=await vite.ssrLoadModule("/src/cartography/rail-volume.ts");
     const exact=Number(process.env.WS_M02_NORTH_RAY_DIAG_B);assert(Number.isFinite(exact));
     const names=new Map([...native.objects].map(([name,c])=>[c.handle,name])),steel=new Set([...native.track].map(c=>c.handle));
     const d=new Vector3(0,-1,0),u=new Vector3(0,1,0), hits=[];
     for(const delta of [-.05,-.02,-.01,-.005,-.002,-.001,0,.001,.002,.005,.01,.02,.05])for(const axle of bogieOffsets)for(const side of [-.53,.53]){
       const railM=exact+delta+axle,node=assembly.lane.at(railM),f=railFrame(node);
       const origin=f.p.clone().addScaledVector(f.right,side).addScaledVector(u,.38);
       const q=bWorld.castRayAndGetNormal(new R.Ray(origin,d),.29,true,
          undefined,undefined,undefined,undefined,c=>steel.has(c.handle));
       hits.push({delta,axle,side,railM,edge:node.edgeId,origin:origin.toArray(),head:q?names.get(q.collider.handle):null,
         gap:q?.timeOfImpact??null,normalY:q?.normal.y??null,accepted:!!q&&q.normal.y>=.92&&Math.abs(q.timeOfImpact-.174)<=.024});
     }
     if(weld)assert(hits.every(x=>x.accepted),JSON.stringify(hits.filter(x=>!x.accepted)));
     console.log(JSON.stringify({exactForwardProbeM:exact,source:"detached replay of the exact failed production axle ray; no motion authority",
       weldedNativeOwners:weld?[...weld.shared.keys()]:[],hits}));
   }
   bWorld.free();
 }
 world.free();
}finally{await vite.close();}
