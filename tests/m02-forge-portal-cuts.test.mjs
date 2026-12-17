import assert from "node:assert/strict";
import test from "node:test";
import {createServer} from "vite";
import {dirname,join} from "node:path";
import {createRequire} from "node:module";
const es=join(dirname(createRequire(import.meta.url).resolve("@dimforge/rapier3d-compat")),"rapier.es.js");
test("portal quads cut only named original terrain triangles and never a protected source footprint",async()=>{
 const s=await createServer({configFile:false,logLevel:"error",appType:"custom",resolve:{alias:{"@dimforge/rapier3d-compat":es}},server:{middlewareMode:true,watch:null,hmr:false},optimizeDeps:{noDiscovery:true,include:[]}});
 try{
  const {makePortalCuts}=await s.ssrLoadModule("/studio/forge/m02-portal-cuts.ts");
  const {prepareReturnTerrainParts}=await s.ssrLoadModule("/src/cartography/m02-return-cut-contract.ts");
  const terrain=(x,z)=>4+.23*x+z*.42,free=()=>false;
  const left=[[0.20,-.35],[.72,-.36],[.75,1.4],[.17,1.4]];
  const right=[[.42,.90],[.94,1.10],[.82,2.0],[.22,1.92]];
  let q=makePortalCuts([left,right],terrain,free);
  assert(q.cuts.length>5&&q.probes===q.cuts.length*45);
  assert(q.removedM2>1.2&&q.removedM2<1.5);
  assert.deepEqual(q.cuts.map(x=>[...x.cell,x.triangleIndex]).length,
    new Set(q.cuts.map(x=>[...x.cell,x.triangleIndex].join())).size);
  const exact=prepareReturnTerrainParts([{owner:"m02.test.portal",cuts:q.cuts}],terrain);
  assert(exact.maxY<1e-12&&exact.replacementTriangles>15);
  assert.throws(()=>makePortalCuts([left,right],terrain,(x,z)=>Math.hypot(x-.50,z-.50)<.22),/protected terrain/);
  const symmetric=makePortalCuts([left,right.map(x=>x).reverse()],terrain,free);
  assert(Math.abs(q.removedM2-symmetric.removedM2)<1e-10);
  assert.throws(()=>makePortalCuts([[left[0],left[2],left[1],left[3]]],terrain,free),/Folded/);
  assert.throws(()=>makePortalCuts([[[0,0],[0,30],[2,30],[2,0]]],terrain,free),/bound/);
  assert.throws(()=>prepareReturnTerrainParts([{owner:"m02.test.duplicateA",cuts:q.cuts},{owner:"m02.test.duplicateB",cuts:q.cuts}],terrain),/cannot have two/);
 }finally{await s.close();}
});
