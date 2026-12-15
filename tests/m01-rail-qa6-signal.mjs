import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {loadForge} from "../tools/forge-loader.mjs";

const spec=JSON.parse(readFileSync("studio/examples/m01-gameplay-line.json"));
const {compileRailLine}=await loadForge("/src/cartography/rail-line.ts");
const {junctionIndications,junctionActuation}=await loadForge("/src/cartography/rail-signal.ts");
const line=compileRailLine(spec);
const routes=junctionIndications(line).routes;
assert.equal(routes.main.direction,"STRAIGHT");
assert.equal(routes.siding.direction,"LEFT");
const mirror=(x)=>x.map(e=>({...e,points:e.points.map(([x,y,z])=>[x,y,-z])}));
const mirrored=junctionIndications(compileRailLine({...spec,common:mirror(spec.common),branches:{
   main:mirror(spec.branches.main),siding:mirror(spec.branches.siding)}})).routes;
assert.equal(mirrored.main.direction,"STRAIGHT");
assert.equal(mirrored.siding.direction,"RIGHT");
assert(Math.abs(routes.siding.bearing+mirrored.siding.bearing)<1e-6);
// Fixed-step actuator: no displayed arrow during motion in either direction,
// one accepted port at a time, and unselected resets to no arrow.
const a=junctionActuation(), dt=1/60;
assert.equal(a.step(null,dt),false);assert.equal(a.view().settled,null);
const moving=[];
for(const branch of ["main","siding"]){
 let ticks=0;
 while(a.step(branch,dt)){
   assert.equal(a.view().settled,null);
   assert(a.view().position>=-.490001&&a.view().position<=.490001);
   assert(++ticks<=30);
 }
 moving.push([branch,ticks]);
 assert.equal(a.view().settled,branch);assert.equal(a.view().position,branch==="main"?-.49:.49);
}
assert(a.step(null,dt)===false&&a.view().settled===null);
console.log(JSON.stringify({schema:"windstars.m01.qa6.signal.v1",routes,mirrored,transitionTicksWithoutArrow:moving,dt}));
