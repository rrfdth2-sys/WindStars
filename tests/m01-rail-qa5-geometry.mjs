import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {readFileSync,writeFileSync} from "node:fs";
import {withBrowser} from "./browser.mjs";

const baseline=JSON.parse(readFileSync("checks/m01game/rail-qa4.json"));
assert.equal(createHash("sha256").update(readFileSync(process.env.QA4_APK)).digest("hex"),baseline.APK.sha256);
const recipe=JSON.parse(readFileSync("studio/examples/m01-gameplay-line.json"));
let raw;
await withBrowser(async page=>{
 await page.goto("/__blank");
 raw=await page.evaluate(async recipe=>{
  const {R,T}=await import("/tests/m01p-host-deps.ts");
  const {createServiceWalkway}=await import("/src/cartography/rail-walkway.ts");
  const {compileRailLine}=await import("/src/cartography/rail-line.ts");
  const {railFrame}=await import("/src/cartography/rail-volume.ts");
  await R.init();
  const line=compileRailLine(recipe),V=T.Vector3;
  const measure=(newer)=>{
   const world=new R.World({x:0,y:0,z:0}), solids=new Set();
   const walk=createServiceWalkway(line,new T.Group(),world,()=>{},c=>solids.has(c.handle),true,newer);
   world.updateSceneQueries();
   // This volume conservatively contains the shell, deck, chassis and fixed
   // buffers; wheel flange is validated with the independent QA4 checks.
   const shell=new R.Cuboid(1.205,.36,.673);
   const see=(branch,s)=>{
     const p=railFrame(line.routes[branch].at(s));
     const centre=p.p.clone().addScaledVector(p.u,.725);
     const hit=[];
     world.intersectionsWithShape(centre,p.q,shell,c=>{hit.push(c.handle);return true;},
       undefined,undefined,undefined,undefined,c=>walk.surfaces.has(c));
     return hit.length;
   };
   const exact=see("siding",27.87);
   let poses=0,collision=0,max=0;const points=[];
   for(let s=26.67;s<=29.070001;s+=.025){
     const n=see("siding",s);poses++;if(n){collision++;points.push(+s.toFixed(3));}
     max=Math.max(max,n);
   }
   let samples=0,both=0,one=0,unwalkable=0;const failed=[];
   function legal(branch,s,d){const p=walk.landing(branch,s,d);return !!p&&walk.clearPath(p);}
   for(const r of Object.values(line.routes)){
     for(let s=line.homeM;s<=r.berthM;s+=.16){
       const n=Number(legal(r.branch,s,-1))+Number(legal(r.branch,s,1));
       if(n===2)both++;else if(n===1)one++;else{unwalkable++;failed.push([r.branch,+s.toFixed(3)]);}
       samples++;
     }
   }
   function block(side){
    const p=walk.target("main",13.72,side);
    const c=world.createCollider(R.ColliderDesc.cuboid(.51,.96,.39).setTranslation(p.x,p.y+.96,p.z));
    solids.add(c.handle);world.updateSceneQueries();return c;
   }
   const right=block(1),leftEscape=!legal("main",13.72,1)&&legal("main",13.72,-1);
   solids.delete(right.handle);world.removeCollider(right,false);world.updateSceneQueries();
   block(-1);const rightEscape=!legal("main",13.72,-1)&&legal("main",13.72,1);
   block(1);const bothDeny=!legal("main",13.72,-1)&&!legal("main",13.72,1);
   const skipped=walk.skippedCrossings;world.free();
   return {exact,poses,collision,max,points,samples,both,one,unwalkable,failed,skipped,leftEscape,rightEscape,bothDeny};
  };
  return {old:measure(false),patch:measure(true)};
 },recipe);
});
const report={schema:"windstars.m01.rail-qa5.siding-geometry.v1",qa4APK:baseline.APK.sha256,
  current:raw,scope:"Rapier triangle/shaped clearance on actual walkway collider mesh in exact pose and sweep, not a phone test"};
const summary=JSON.stringify(report)+"\n";console.log(summary);
assert(raw.old.exact>0&&raw.old.collision>0,"must reproduce actual QA4 report geometry before attributing");
assert(raw.patch.exact===0&&raw.patch.collision===0);
assert(raw.patch.unwalkable===0&&raw.patch.leftEscape&&raw.patch.rightEscape&&raw.patch.bothDeny);
if(process.env.M01_RAIL_QA_GEOMETRY)writeFileSync(process.env.M01_RAIL_QA_GEOMETRY,summary,{flag:"wx"});
