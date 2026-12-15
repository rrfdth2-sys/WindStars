import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {loadForge} from "../tools/forge-loader.mjs";
const a=JSON.parse(readFileSync("studio/examples/m01-network-batch.json"));
const {compileNetworkRecipe,networkRecipeReceipt}=await loadForge("/src/cartography/rail-network-recipe.ts");
const {rotaryBed}=await loadForge("/src/cartography/rail-rotary.ts");
const {createRailNetworkCart,routeTo}=await loadForge("/src/cartography/rail-network.ts");
const n=compileNetworkRecipe(a),same=compileNetworkRecipe(a),small=compileNetworkRecipe({...a,topology:"low-loop"});
assert.deepEqual(networkRecipeReceipt(n),networkRecipeReceipt(same));
assert.equal(networkRecipeReceipt(small).directed.length,5);
assert.equal(networkRecipeReceipt(n).directed.length,7);
assert.notDeepEqual(small.graph,n.graph);
assert.equal(routeTo(small,"outbound","ridge"),null);
assert.equal(n.hub.ports.length,4);
assert.deepEqual(routeTo(n,"outbound","ridge"),["outbound","fanout","toLift","ridge"]);
assert.deepEqual(routeTo(n,"outbound","arrival"),["outbound","return"]);
for(const mutant of [{...a,maxBankDeg:14},{...a,branch:{...a.branch,radiusM:4}},
  {...a,hub:{...a.hub,ports:a.hub.ports.map(p=>p.id==="east-loop"?{...p,outwardDeg:92}:p)}},
  {...a,branch:{...a.branch,liftRiseM:6.4}}]){
  assert.throws(()=>compileNetworkRecipe(mutant));
}
const bed=rotaryBed(n.hub,"west-in"),dt=1/60;
assert(!bed.begin("east-loop",{v:.1,m:0,contained:true}));
assert(!bed.begin("east-loop",{v:0,m:.21,contained:true}));
assert(!bed.begin("north-in",{v:0,m:.02,contained:true}));
assert(!bed.begin("west-return",null));
assert(bed.begin("east-loop",{v:0,m:-.02,contained:true}));
assert(!bed.release("east-loop"));assert(!bed.begin("west-return",{v:0,m:0,contained:true}));
while(!bed.view().locked){bed.step(dt);assert(bed.view().phase!=="fault");}
assert(!bed.release("west-return"));assert(bed.release("east-loop"));
assert(bed.begin("north-in",null));
while(!bed.view().locked)bed.step(dt);
assert(bed.lockedAt("north-in"));assert(!bed.lockedAt("west-return"));
let denied=0;
const block=(f,t,r)=>{
 if(r===n.paths.outbound&&t>12&&denied===0)return {freeM:Math.max(0,12-f),blockerId:"fixture-obstacle"};
 return {freeM:t-f,blockerId:null};
};
const bot=createRailNetworkCart(block,n);assert(bot.destination("ridge",true));
for(let i=0;i<900;i++){if(bot.updateAuto(true)==="drive")bot.input("power");else bot.input("brake");bot.step(dt);}
assert(bot.view().s<12&&bot.view().v===0&&bot.view().blockedBy==="fixture-obstacle");
denied+=1;assert(bot.cancel());assert.equal(bot.state().target,null);
assert(bot.destination("ridge",true));
const transitions=[];let old="";
let maxRelatedStep=0,last=bot.at(1).position;
function run(stop){
 for(let i=0;i<30000;i++){
  if(bot.updateAuto(true)==="drive")bot.input("power");else bot.input("brake");
  bot.step(dt);const state=bot.state(),at=bot.at(1);const label=state.phase+"/"+state.id;
  if(label!==old){transitions.push([label,state.hub.aligned,state.lift.phase,bot.view().s]);old=label;}
  const moved=Math.hypot(...at.position.map((x,j)=>x-last[j]));
  maxRelatedStep=Math.max(maxRelatedStep,moved);last=at.position;
  assert.notEqual(state.phase,"fault");
  if(stop(state))return state;
 }
 throw Error("did not reach named stop "+JSON.stringify(bot.state()));
}
const top=run(x=>x.arrived==="ridge");
assert(top.phase==="station"&&top.lift.phase==="low");
assert(bot.destination("arrival",true));
const returned=run(x=>x.arrived==="arrival");
assert(returned.cycles.ridge===1&&Math.abs(bot.at(1).position[2]+5.2)<.0001);
assert(maxRelatedStep<.09);
assert.deepEqual(n.graph.return,["closure"]);assert.deepEqual(n.graph.closure,["outbound"]);
assert(bot.operate("closure",true));
for(let i=0;i<20000&&bot.state().arrived!=="home";i++){bot.input("power");bot.step(dt);}
assert(bot.state().arrived==="home"&&bot.view().v===0);
assert(Math.hypot(...bot.at(1).position.map((x,i)=>x-n.paths.outbound.at(n.stops.home).position[i]))<.001);
assert(bot.operate("outbound",true)&&bot.state().id==="outbound");

console.log(JSON.stringify({schema:"windstars.rail.workshop-network.fixture.v1",geometry:networkRecipeReceipt(n),
  alternate:networkRecipeReceipt(small),authorityNegative:true,obstructionFixture:true,maxRelatedStep,transitions,
  scope:"Contract/controller fixture only; cannot substitute for exact signed production game or Android evidence"}));
