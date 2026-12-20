// Isolated preflight, not a terrain sample nor a game run.
import {readFileSync} from "node:fs";
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {join,dirname} from "node:path";
import {createServer} from "vite";
const rapier=join(dirname(createRequire(import.meta.url).resolve("@dimforge/rapier3d-compat")),"rapier.es.js");
const v=await createServer({ssr:{external:[rapier]},resolve:{alias:{"@dimforge/rapier3d-compat":rapier}},configFile:false,server:{middlewareMode:true,hmr:false},optimizeDeps:{noDiscovery:true,include:[]}});
try {
 const {prepareReturnMeshes,mountReturnMeshes}=await v.ssrLoadModule("/src/cartography/m02-return-shared-mesh.ts");
 const T=await import("three"),R=(await v.ssrLoadModule(rapier)).default;
 await R.init();
 const world=new R.World({x:0,y:-9.81,z:0}),scene=new T.Scene();
 const ground={id:"fixture.floor",positions:[0,0,0,0,0,5,5,0,0],indices:[0,1,2],color:0x333333};
 for(const bad of [
  [], [ground,ground], [{...ground,indices:[0,1,3]}],
  [{...ground,positions:[NaN,...ground.positions.slice(1)]}],
  [{...ground,indices:[0,1,1]}],
 ]) assert.throws(()=>prepareReturnMeshes(bad));
 const plan=prepareReturnMeshes([ground]),g=mountReturnMeshes(scene,world,plan);
 assert.equal(scene.children.length,1);
 const mesh=g.root.children[0],ray=new R.Ray({x:.5,y:2,z:.5},{x:0,y:-1,z:0});
 assert.equal(mesh.geometry.attributes.position.array,plan[0].positions);
 assert.equal(mesh.geometry.index.array,plan[0].indices);
 assert.equal(world.castRay(ray,3,true).collider.handle,g.colliders.get("fixture.floor").handle);
 assert.equal(world.castRay(ray,3,true).timeOfImpact,2);
 const raw=JSON.parse(readFileSync(new URL("../studio/examples/m02/jade-s43-return-bridge-portal.candidate.json",import.meta.url)));
 const native=new R.World({x:0,y:-9.81,z:0});
 const p=raw.cut.triangles.flatMap(r=>r.replaceWith.flat(2));
 const structures=prepareReturnMeshes([...raw.parts.map(g=>({id:g.id,positions:g.vertices.flat(),indices:g.indices.flat(),color:0x4e433d})),
  {id:"edited-terrain",positions:p,indices:Array.from({length:p.length/3},(_,i)=>i),color:0x4e433d}]);
 const actual=mountReturnMeshes(new T.Scene(),native,structures);
 const {railFrame}=await v.ssrLoadModule("/src/cartography/rail-volume.ts"), {compileFixedRailLane}=await v.ssrLoadModule("/src/cartography/rail-line.ts");
 const lane=compileFixedRailLane("main",[{id:"return-sample",points:raw.rail.controls}],.16,6,0),down=new T.Vector3(0,-1,0);
 const support=new Set(["left-rail","right-rail"].map(k=>actual.colliders.get(k).handle));
 let checks=0,maxError=0;
 for(let s=.21;s<lane.lengthM-.21;s+=.089){
   const f=railFrame(lane.at(s));
   for(const side of [-.53,.53]){
    const o=f.p.clone().addScaledVector(f.right,side);o.y+=.38;
    const hit=native.castRayAndGetNormal(new R.Ray(o,down),.29,true,undefined,undefined,undefined,undefined,c=>support.has(c.handle));
    assert(hit&&hit.normal.y>.92,"Real Forge running head missing at "+s);
    maxError=Math.max(maxError,Math.abs(hit.timeOfImpact-.174));checks++;
   }
 }
 assert(maxError<.024);
 native.free();
 console.log("Pinned 61 half-cells, "+actual.colliders.size+" real structural colliders, "+checks+" running heads, max error "+maxError+"m; not production traversal.");
 const {createHoldDriver}=await v.ssrLoadModule("/src/cartography/rail-hold.ts");
 for(const [probe,sign,expected] of [
  [undefined,-1,false],[()=>false,-1,false],[()=>true,1,false],[()=>true,-1,true]
 ]){
  let dir=1,reversed=0;
  const driver=createHoldDriver({view:()=>({direction:dir,v:0,blockedBy:"fixture",reason:"OBSTACLE"}),
    input(cmd){if(cmd==="reverse"){dir=-1;reversed++;}return true;}},probe);
  for(let i=0;i<15;i++)driver.apply(sign,1/60);
  assert.equal(reversed===1,expected);
 }
 world.free();
 console.log("PASS: shared structural mesh vertex/index identity, Rapier contact, 5 invalid batches; dummy geometry only.");
} finally { await v.close(); }
