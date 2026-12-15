import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {withBrowser} from "./browser.mjs";
import {loadForge} from "../tools/forge-loader.mjs";

const spec=JSON.parse(readFileSync("studio/examples/m01-gameplay-line.json"));
const {compileRailLine}=await loadForge("/src/cartography/rail-line.ts");
const {createRailCart}=await loadForge("/src/cartography/rail-cart.ts");
const {holdIntent,createHoldDriver,reversalDwellSeconds}=await loadForge("/src/cartography/rail-hold.ts");
const line=compileRailLine(spec),dt=1/60;
const signs=holdIntent();
signs.press("first",1);assert.equal(signs.sign(),1);
signs.press("second",-1);assert(signs.conflict());assert.equal(signs.sign(),0);
signs.release("first");assert.equal(signs.sign(),0,"do not act on the remaining finger after conflict");
signs.release("second");assert.equal(signs.sign(),0);
signs.press("fresh",-1);assert.equal(signs.sign(),-1);
signs.clear();assert.equal(signs.sign(),0);
const cart=createRailCart(line,(a,b)=>({freeM:Math.abs(a-b),blockerId:null}),{explicitChoice:true});
const driver=createHoldDriver(cart),step=s=>{driver.apply(s,dt);cart.step(dt);return cart.view();};
const until=(s,cond,limit=4500)=>{while(limit--){const v=step(s);if(cond(v))return v;}assert.fail(JSON.stringify(cart.view()));};
const moving=until(1,v=>v.v>1.45);
const coast=until(0,v=>v.s>moving.s+.25);
assert(coast.v>0&&coast.v<moving.v-.035);
const firstReverse=until(-1,v=>v.v===0);
assert.equal(firstReverse.direction,1);
let zeros=0;
for(let i=0;i<40;i++){const v=step(-1);if(v.direction===1&&v.v===0)zeros++;if(v.v<0)break;}
assert.equal(cart.view().direction,-1);assert(zeros>=Math.ceil(reversalDwellSeconds/dt)-1);
const stopped=until(1,v=>v.reason==="SWITCH_WAIT"&&v.v===0);
assert(stopped.s<stopped.choiceStopM);
assert(stopped.choiceStopM<line.switchM-3.5);
for(let i=0;i<120;i++)assert.equal(step(1).s,stopped.s);
assert(cart.input("main"),"selection while same forward hold remains");
const heldResume=until(1,v=>v.occupied);
assert(heldResume.v>0&&heldResume.branch==="main");
assert.equal(cart.input("siding"),false);assert.equal(cart.view().denied,"SWITCH_OCCUPIED");

let actualRapierFooting;
await withBrowser(async page=>{
  await page.goto("/__blank");
  actualRapierFooting=await page.evaluate(async spec=>{
    const {R,T}=await import("/tests/m01p-host-deps.ts");
    const {createServiceWalkway}=await import("/src/cartography/rail-walkway.ts");
    const {compileRailLine}=await import("/src/cartography/rail-line.ts");
    const line=compileRailLine(spec);
    await R.init();
    const world=new R.World({x:0,y:0,z:0}),solids=new Set();
    const walk=createServiceWalkway(line,new T.Group(),world,()=>{},c=>solids.has(c.handle));
    world.updateSceneQueries();
    let samples=0,both=0,minM=Infinity,maxM=-Infinity;
    for(const r of Object.values(line.routes)){
      for(let s=line.homeM;s<=r.berthM;s+=.16){
        const land=[-1,1].map(side=>walk.landing(r.branch,s,side)).filter(p=>p&&walk.clearPath(p));
        if(!land.length)throw Error("no safety landing at "+r.branch+" "+s+" "+r.at(s).edgeId);
        both+=Number(land.length===2);samples++;
        for(const f of land){minM=Math.min(minM,f.at.y);maxM=Math.max(maxM,f.at.y);}
      }
    }
    function block(side){
      const p=walk.target("main",28.25,side);
      const c=world.createCollider(R.ColliderDesc.cuboid(.50,.90,.42).setTranslation(p.x,p.y+.90,p.z));
      solids.add(c.handle);world.updateSceneQueries();
    }
    if(!walk.landing("main",28.25,1)||!walk.landing("main",28.25,-1))throw Error("test start");
    block(1);
    const check1=walk.landing("main",28.25,1)===null&&!!walk.landing("main",28.25,-1);
    block(-1);
    const check2=walk.landing("main",28.25,1)===null&&walk.landing("main",28.25,-1)===null;
    world.free();
    return {samples,both,minM,maxM,oneSideBlockedReject:check1,bothSidesBlockedReject:check2};
  },spec);
});
assert(actualRapierFooting.oneSideBlockedReject&&actualRapierFooting.bothSidesBlockedReject);
console.log(JSON.stringify({schema:"windstars.rail.qa2-component.v1",holdIntent:"PASS",
  coastV:moving.v-coast.v,reversalZeroTicks:zeros,unselectedStopM:stopped.s,selectedWhileHeld:true,occupiedReject:true,
  actualRapierFooting}));
