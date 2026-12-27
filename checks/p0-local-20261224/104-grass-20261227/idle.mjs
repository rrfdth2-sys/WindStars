// Test the shipped TypeScript dispatcher, with two synthetic stationary vehicles.
// It runs in memory, independently of the browser. No game data is saved.
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createHash} from "node:crypto";
import {createRequire} from "node:module";
import {resolve} from "node:path";
const root=resolve(process.argv[2]),req=createRequire(resolve(root,"package.json"));
const entry=resolve(root,"src/cartography/m02-transfer-dispatch.ts");
const sha=createHash("sha256").update(readFileSync(entry)).digest("hex");
assert.equal(sha,"8ba6992f103d6e7d70b695f18932ea3cbca574ddf801a42c6f907093019a657d");
const {outputFiles}=req("esbuild").buildSync({entryPoints:[entry],bundle:true,platform:"node",format:"esm",write:false});
const {createTransferDispatcher:make,exchangeZones}=await import("data:text/javascript;base64,"+Buffer.from(outputFiles[0].contents).toString("base64"));
const berths=(role,zones)=>zones.map((zone,i)=>({id:"case."+role+"."+zone,runId:"case.run."+zone,sM:11+i,facing:1,zone}));
const spec={schema:"windstars.forge.rail-transfer.v1",scope:"isolated-candidate",units:"m",hub:"case.yard",topology:"a".repeat(64),
 cableShaftId:"case.shaft",vehicles:{mine:"case.mine",passenger:"case.passenger"},
 berths:{mine:berths("mine",["platform","shaft","mine-store"]),passenger:berths("passenger",["surface","platform","passenger-store"])}};
const seated={valid:true,moving:false,set:"through",pin:"through",blade:"through",runningHeadProved:true};
const vehicle=(id,zone)=>({id,vMps:0,brake:true,stopped:true,planted:true,body:[zone],berth:zone});
function snapshot(tick){
 const vehicles={mine:vehicle(spec.vehicles.mine,"mine-store"),passenger:vehicle(spec.vehicles.passenger,"surface")};
 return {tick,topology:spec.topology,vehicles,
  occupied:Object.fromEntries(exchangeZones.map(z=>[z,Object.values(vehicles).filter(v=>v.berth===z).map(v=>v.id)])),
  obstacle:Object.fromEntries(exchangeZones.map(z=>[z,false])),points:{west:{...seated},east:{...seated}},
  player:{safePlatform:false,on:null},shaft:{valid:false,landedUpper:false,aligned:false,pin:false,deckFree:false,authorisedVehicle:null}};
}
const cases={
 stale:x=>x.tick--,occupant:x=>x.occupied.platform.push("unknown"),missingObstacle:x=>delete x.obstacle.surface,
 missingCar:x=>delete x.vehicles.mine,pointFeedback:x=>delete x.points.east.pin,missingPlayer:x=>delete x.player.safePlatform,
 contradictoryOccupancy:x=>x.occupied.surface.length=0,shaft:x=>x.shaft.authorisedVehicle="case.unregistered"
};
const failures={};
for(const [name,edit] of Object.entries(cases)){
 const d=make(spec);
 assert.equal(d.step(snapshot(1),1).reason,"idle");
 const s=snapshot(2);edit(s);
 const stop=d.step(s,2);
 assert.equal(stop.kind,"brake-both");assert.equal(stop.reason,"missing-or-stale-witness");
 assert.equal(d.state().phase,"hold");assert.equal(d.startMineYard("mine-to-platform"),false);
 assert.equal(d.step(snapshot(3),3).kind,"brake-both");
 assert.equal(d.reset(snapshot(4),4),true);assert.equal(d.step(snapshot(5),5).reason,"idle");
 failures[name]=[stop.kind,stop.reason,"hold","call-denied","verified-reset"];
}
const clear=make(spec);assert.equal(clear.step(snapshot(1),1).reason,"idle");
assert.equal(clear.startMineYard("mine-to-platform"),true);
const s=snapshot(2);s.player.safePlatform=true;s.obstacle.platform=true;
const blocked=clear.step(s,2);assert.equal(blocked.kind,"brake-both");assert.equal(blocked.reason,"route-blocked-or-storage-full");
const normal=make(spec);
for(let j=1;j<=216;j++)assert.equal(normal.step(snapshot(j),j).reason,"idle");
assert.equal(normal.startMineYard("mine-to-platform"),true);
console.log(JSON.stringify({module:sha,scope:"dispatcher unit test, synthetic states only",healthyIdle:216,
 goodCall:true,faultCases:Object.keys(cases).length,failures,obstacleAfterRequest:blocked.reason},null,2));
