import assert from "node:assert/strict";
import {readFileSync as read} from "node:fs";
import {createHash} from "node:crypto";
import {createServer} from "vite";
const [path,output=".studio-build/tide-connection/survey.json"]=process.argv.slice(2);
const sha=b=>createHash("sha256").update(b).digest("hex");
const districts=read(path),D=JSON.parse(districts),d=D.find(x=>x.caveStudy);
globalThis.location={search:"?studio=2"};
globalThis.sessionStorage={getItem:()=>JSON.stringify({districts:D,id:d.id,start:d.start})};
const v=await createServer({configFile:false,logLevel:"error",appType:"custom",server:{middlewareMode:true,hmr:false,watch:null},
 optimizeDeps:{noDiscovery:true,include:[]},define:{__WS_PRIVATE_CREEK__:"false",__WS_PRIVATE_FACADES__:"false"}});
try{
 const {verifyUndergroundTransfer}=await v.ssrLoadModule("/studio/forge/m02-underground-transfer.ts");
 const {railRegistry,emptyRailRegions}=await v.ssrLoadModule("/src/cartography/rail-region.ts");
 const f=JSON.parse(read("studio/examples/m02/tide-west-transfer.json")),
  route=JSON.parse(read("studio/examples/m02/tide-ledge.route.json")).map,s=read(output),survey=JSON.parse(s);
 const registry=railRegistry(await emptyRailRegions("world"));
 const live=await registry.register(route,registry.read().fingerprint),w=verifyUndergroundTransfer(f,live);
 assert.equal(w.railSuccessors,0);
 assert.equal(w.walkMeters,45);
 assert(!live.links.length&&live.regions[0].stopAnchors.length===2&&live.regions[0].runs[0].lengthM===14);
 assert.equal(survey.candidateStatus,"HOLD");assert.equal(sha(districts),survey.terrainPin);
 assert(survey.roster.length===12&&!survey.roster.some(x=>x.path));
 assert(survey.permissive.find(x=>x.goal==="vault-link-west").pathLengthM===22.05);
 const bench=[];
 const bad=(name,edit,reason)=>{
  const c=structuredClone(f);edit(c);
  assert.throws(()=>verifyUndergroundTransfer(c,live),e=>{bench.push({name,error:e.message});return e.message.endsWith(reason)});
 };
 bad("stale route fingerprint",c=>c.source.fingerprint="0".repeat(64),"STALE_OR_CONNECTED_SOURCE_RAIL_PORT");
 bad("same route stale revision",c=>c.source.revision++,"STALE_OR_CONNECTED_SOURCE_RAIL_PORT");
 bad("closed endpoint declares movement",c=>c.rail.authorized=true,"NOT_RAIL_AUTHORITY");
 bad("closed endpoint declares fake graph edge",c=>c.rail.newEdges=["invented"],"NOT_RAIL_AUTHORITY");
 bad("old link skips necessary walking corridor",c=>c.walkNodes.splice(1,1),"OLD_WALK_SEGMENT_DISCONTINUITY");
 bad("substitute wet route",c=>c.walkNodes.splice(1,0,"drowned-river"),"UNVERIFIED_OLD_DRY_NODE");
 bad("weaken 50mm heritage requirement",c=>c.limits.maximumContactErrorM=.051,"LEGACY_LIMITS");
 bad("new fake vault ID",c=>c.destination.anchorId+=".new","UNVERIFIED_OLD_DRY_DESTINATION");
 console.log(JSON.stringify({schema:"windstars.m02.tide-walk-contract-receipt.v1",
  scope:"L1 Forge structure, actual data and no authority; L2 in the separate receipt",surveySha256:sha(s),
  dataSha256:sha(read("studio/examples/m02/tide-west-transfer.json")),checks:bench,
  accepted:{...w,originalTrackM:14,originalStops:2,newEdges:0}},null,2));
}finally{await v.close();}
