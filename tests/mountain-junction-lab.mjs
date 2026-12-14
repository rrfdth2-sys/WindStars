import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { withBrowser, manual, ready } from "./browser.mjs";
import { loadForge } from "../tools/forge-loader.mjs";

const project=JSON.parse(readFileSync("studio/examples/mountain-junction-lab.json"));
const {compiler,assertReady}=await loadForge();
const validated=compiler()(project);
const districts=assertReady(validated), d=districts[0];
assert.equal(d.ways.length,3);
assert.equal(d.features.length,0);
assert.equal(d.structures.length,0);
const timber=d.ways.find(w=>w.id==="junction-timber");
const slope=d.ways.find(w=>w.id==="junction-slope");
const maxGrade=way=>Math.max(...way.points.slice(1).map(([x,y,z],i)=>{
  const [px,py,pz]=way.points[i];
  return Math.abs(py-y)/Math.hypot(px-x,pz-z);
}));
assert(maxGrade(timber)<=.15&&maxGrade(slope)<=.22);
const a=timber.points.at(-1), b=slope.points[0];
assert(a[0]===b[0]&&a[2]===b[2]&&Math.abs(a[1]-b[1])<.04);
const bad=structuredClone(project);
bad.areas[0].ways.find(w=>w.id==="junction-timber").nodes[3][1]+=3;
assert.throws(()=>assertReady(compiler()(bad)),/过陡|GRADE/);
await withBrowser(async page=>{
 await manual(page);
 await page.addInitScript(({districts,id,start})=>{
   localStorage.setItem("windstars.save.2","junction-original-slot-guard");
   sessionStorage.setItem("windstars.studio.trial.2",JSON.stringify({districts,id,start,hour:12,weather:0}));
 },{districts,id:d.id,start:d.start});
 await page.goto("/?studio=2"); await ready(page);
 const result=await page.evaluate(async ({timber,slope})=>{
  const {V}=await import("/src/art.ts");
  const {phys}=debug;
  const approach=[...timber.points.slice(-5),...slope.points.slice(0,6)];
  const samples=approach.flatMap(([x,y,z])=>[-.9,-.55,0,.55,.9].map(dx=>{
    const at=[x+dx,z];
    const actual=phys.surface(at[0],y,at[1]);
    return {x:at[0],z:at[1],error:Math.abs(actual-y),stand:phys.canStand(new V(at[0],actual,at[1]))};
  }));
  const seam=timber.points.at(-1);
  const seamSample=[-1.2,-.6,0,.6,1.2].map(dx=>{
    const y1=phys.surface(seam[0]+dx,seam[1],seam[2]+.12);
    const y2=phys.surface(seam[0]+dx,seam[1],seam[2]-.12);
    return {dx,y1,y2,delta:Math.abs(y1-y2)};
  });
  return {samples, seamSample, slot:localStorage.getItem("windstars.save.2")};
 },{timber,slope});
 const metrics={timberMaxGrade:maxGrade(timber),trailMaxGrade:maxGrade(slope),staticSeamHeightDelta:Math.abs(a[1]-b[1]),physicalSeamHeightMax:Math.max(...result.seamSample.map(p=>p.delta)),physicalSurfaceMaxError:Math.max(...result.samples.map(p=>p.error)),sampleCount:result.samples.length,supportCount:result.samples.filter(p=>p.stand).length,oldSlotPreserved:result.slot==="junction-original-slot-guard",seamSample:result.seamSample,negative:"steep wooden joint rejected"};
 console.log(JSON.stringify(metrics,null,2));
 assert.equal(metrics.sampleCount,55);
 assert.equal(metrics.supportCount,55);
 assert(metrics.physicalSurfaceMaxError<.23);
 assert(metrics.physicalSeamHeightMax<.10);
 assert(metrics.oldSlotPreserved);
 console.log("PASS supported timber-to-slope junction and steep variant rejection");
});
