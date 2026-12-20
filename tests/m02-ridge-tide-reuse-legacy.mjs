/** Private closed endpoint preflight. Actual game installers and Rapier
 * colliders coexist. No operator, public line, loading, lift trip or lap. */
import assert from "node:assert/strict";
import {readFileSync as read} from "node:fs";
import {createHash} from "node:crypto";
import {dirname,join} from "node:path";
import {createRequire} from "node:module";
import {createServer} from "vite";
import * as T from "three";
const es=join(dirname(createRequire(import.meta.url).resolve("@dimforge/rapier3d-compat")),"rapier.es.js");
const e=Object.fromEntries(Object.entries({
 WS_U01_JADE_BANK_NEXT:"1",WS_U01_JADE_BANK_WITHHOLD:"1",
 WS_U01_G_S43:"1",WS_U01_S43_NEXT:"1",WS_U01_S43_NEXT_WITHHOLD:"1",WS_U01_S43_FRONT:"bridge3",
}).map(([k,v])=>["import.meta.env.VITE_"+k,JSON.stringify(v)]));
e.__WS_PRIVATE_CREEK__="false";e.__WS_PRIVATE_FACADES__="false";
const field=read(process.argv[3]);
assert.equal(createHash("sha256").update(field).digest("hex"),"5f8dda3f718691496ee73b17378a9d4e8ba35e2ba39e227682b01fe52da21fd4");
const districts=JSON.parse(field);
globalThis.location={search:"?studio=2"};
globalThis.sessionStorage={getItem:()=>JSON.stringify({districts,id:"creekwind",start:districts.find(p=>p.id==="creekwind").start})};
const vite=await createServer({configFile:false,server:{middlewareMode:true,hmr:false,watch:null},resolve:{alias:{"@dimforge/rapier3d-compat":es}},
 optimizeDeps:{noDiscovery:true,include:[]},define:e});
const J=name=>JSON.parse(read(new URL("../studio/examples/m02/"+name+".json",import.meta.url)));
const bytes=read(process.argv[2]),checksum=createHash("sha256").update(bytes).digest("hex");
assert.equal(checksum,"33c3546382de0fc80de75d4b37e500555c8a88d14a4898dff21b6969fe6b0868");
const j=JSON.parse(bytes);
assert.equal(j.topologySHA,"9a028c43ff9e5bbb08255b1dd4fb92ec993ae460af4f61c3a0695b6c4822c550");
try{
 const R=(await vite.ssrLoadModule(es)).default;await R.init();
 const {compileFixedRailLane}=await vite.ssrLoadModule("/src/cartography/rail-line.ts"),
 {mountS43InG}=await vite.ssrLoadModule("/src/cartography/m02-s43-install.ts"),
 {railFrame}=await vite.ssrLoadModule("/src/cartography/rail-volume.ts");
 const scene=new T.Scene(),world=new R.World({x:0,y:-9.81,z:0}),canvas={dataset:{}};
 const oldMeadow=compileFixedRailLane("main",J("creekwind-south.route").map.runs[0].edges,.16,6,0);
 const east=mountS43InG({world,scene,stock:oldMeadow,old:oldMeadow,offsetM:0,vehicleId:"m02.commission.cart",canvas});
 assert.equal(east.extended,false);
 const stockStop=world.getCollider(east.endBuffer);
 assert(stockStop.isValid()&&stockStop.isEnabled()&&!stockStop.isSensor());
 assert.equal(east.obstacleName(stockStop),"m02.s43.old-closed-stop");
 const f=railFrame(oldMeadow.at(east.joinM-3.4));
 // This is an inert component witness for the occupied safety envelope, not
 // a driver pose or a simulated route continuation.
 const inert=world.createCollider(R.ColliderDesc.cuboid(.1,.3,.1).setTranslation(f.p.x,f.p.y+.45,f.p.z));
 world.updateSceneQueries();east.update(1/60,{s:east.joinM-3.4,v:0,arm:"brake",body:inert});
 const north=JSON.parse(canvas.dataset.m02S43Next),selector=JSON.parse(canvas.dataset.m02S43);
 assert.equal(north.admitted,false);assert.equal(north.oldStopRetained,true);
 assert(north.proof.every(x=>x.proved&&x.checks===16),"actual dry steel must be seen across original receiver before any issue of authority");
 assert.equal(selector.read.locked,"main");assert.equal(selector.read.railProved,true);
 const expectedS43=J("jade-s43-return-foothill-next.candidate").geometry.sockets[0];
 assert.deepEqual(expectedS43.position,j.endpoints.east);
 assert.equal(selector.steel,192);
 console.log(JSON.stringify({originalS43:"PASS: old main, withheld extension",weld:checksum,
   oldHeadChecks:north.proof,originalStop:east.obstacleName(stockStop),feedback:selector.read,steels:selector.steel},null,2));
 world.free();
}finally{await vite.close();}
