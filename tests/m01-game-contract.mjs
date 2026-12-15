import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { loadForge } from "../tools/forge-loader.mjs";

const raw=JSON.parse(readFileSync("studio/examples/m01-gameplay-line.json"));
const {compileRailLine,railLineReceipt}=await loadForge("/src/cartography/rail-line.ts");
const {createRailCart}=await loadForge("/src/cartography/rail-cart.ts");
const line=compileRailLine(raw), survey=railLineReceipt(line);
const dt=1/60;
assert.equal(railLineReceipt(compileRailLine(structuredClone(raw))).routes.main.lengthM,survey.routes.main.lengthM);
const rejects=[
  ["unknown schema",r=>r.schema="future"],
  ["duplicate edge identity",r=>r.branches.siding[0].id=r.common[0].id],
  ["bad gauge",r=>r.gaugeM=0],
  ["missing siding",r=>r.branches.siding=[]],
  ["opened port",r=>r.branches.main[0].points[0][0]+=.01],
  ["tangent kink",r=>r.branches.main[0].points[1][2]-=2],
  ["steep segment",r=>r.branches.main[0].points[1][1]+=4],
  ["minimum curve radius",r=>r.minRadiusM=8],
  ["invalid home",r=>r.homeM=0],
  ["nonfinite corner",r=>r.common[0].points[1][0]=Infinity],
  ["zero tangent at start",r=>r.common[0].points[1]=r.common[0].points[0]],
];
for(const [key,breakIt] of rejects){
  const bad=structuredClone(raw);breakIt(bad);assert.throws(()=>compileRailLine(bad),undefined,key);
}
const blank=(a,b)=>({freeM:Math.abs(a-b),blockerId:null});
let cart=createRailCart(line,blank);
const advance=(condition,n=8000)=>{
  while(n--){cart.step(dt);if(condition(cart.view()))return cart.view();}
  assert.fail(JSON.stringify(cart.view()));
};
cart.input("power");
assert.equal(cart.input("reverse"),false);
advance(v=>v.occupied);
assert.equal(cart.input("siding"),false);assert.equal(cart.view().denied,"SWITCH_OCCUPIED");
const far=advance(v=>v.station==="main"&&v.v===0);
assert(far.s<=line.routes.main.berthM&&far.s>=line.routes.main.berthM-.10);
assert.equal(cart.input("siding"),false);
cart.input("brake");cart.input("reverse");cart.input("power");
const home=advance(v=>v.station==="home"&&v.v===0);
assert(home.s>=line.homeM&&home.s<=line.homeM+.10);
cart.input("brake");cart.input("reverse");assert(cart.input("siding"));
cart.input("power");
const sid=advance(v=>v.station==="siding"&&v.v===0);assert.equal(sid.branch,"siding");
cart=createRailCart(line,()=>({freeM:0,blockerId:null}));cart.input("power");cart.step(dt);
assert.equal(cart.view().reason,"QUERY_FAULT");assert.equal(cart.view().s,line.homeM);assert.equal(cart.input("power"),false);
console.log(JSON.stringify({schema:"windstars.rail.contract-test.v1",staticRejects:rejects.length,farM:far.s,homeM:home.s,sidingM:sid.s}));
