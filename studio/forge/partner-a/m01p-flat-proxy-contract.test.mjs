import assert from "node:assert/strict";
import test from "node:test";
import {readFileSync} from "node:fs";
import {validateFlatProxy} from "./m01p-flat-proxy-contract.mjs";
const fixture=JSON.parse(readFileSync(new URL("./m01p-flat-proxy-a.json",import.meta.url)));
test("P-pinned direction, datum and single fixed-step marker",()=>{
  assert.deepEqual(validateFlatProxy(fixture),{edgeId:"m01p-flat-proxy",targetS:7.5,holdTicks:12,axis:"world +X"});
});
for(const [name,reason,change] of [
 ["old-A ID alias","ARC",f=>{f.a.network.edges[0].id="e_depot";}],
 ["B legacy 40 m endpoint","ARC",f=>{f.a.network.nodes[1].pos.x=8;}],
 ["foundation not railhead","ARC",f=>{f.a.network.edges[0].points[0].y=142;}],
 ["reverse enabled","ARC",f=>{f.a.network.edges[0].traffic="both";}],
 ["unproven far marker","MARKERS",f=>{f.a.network.stations[1].s=25.45;f.evidence.candidateStopM=25.45;}],
 ["display threshold masquerading as rest","TUNING",f=>{f.evidence.stationSafety.maxAbsAxialMps=.04;}],
 ["unknown old→new remap","TOPOLOGY",f=>{f.a.network.remaps=[];}],
 ["automatic release added","ROUTE",f=>{f.a.programs[0].legs[0].depart="timer";}],
])test(name,()=>{
 const x=structuredClone(fixture);change(x);
 assert.throws(()=>validateFlatProxy(x),new RegExp("M01P_FIXTURE_"+reason));
});
