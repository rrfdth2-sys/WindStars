import assert from "node:assert/strict";
import {readFileSync, writeFileSync} from "node:fs";
import {withBrowser, manual, ready} from "./browser.mjs";
import {loadForge} from "../tools/forge-loader.mjs";
const read=p=>JSON.parse(readFileSync(p,"utf8"));
const original=read("studio/examples/mountain-volume-lab.json");
const candidate=read("studio/examples/mountain-cross-slope-lab.json");
const {compiler,assertReady}=await loadForge(),{edges}=await loadForge("/src/cartography/paths.ts");
const [before,after]=[original,candidate].map(d=>compiler()(d));
const warning=(r)=>r.findings.filter(f=>f.code==="CROSS_SLOPE"&&f.item==="vol-switchback");
assert.equal(warning(before).length,1);
assert.equal(warning(after).length,0);
assert.deepEqual(candidate.areas[0].features,original.areas[0].features);
assert.deepEqual(candidate.areas[0].ways,original.areas[0].ways);
const results=[];
const output=process.argv[2];
for(const [label,work] of [["original",before],["graded",after]]){
  const districts=assertReady(work),d=districts[0];
  const way=d.ways.find(w=>w.id==="vol-switchback");
  const spot=warning(before)[0].at;
  const sides=edges(way);
  const nearest=(p)=>Math.hypot(p[0]-spot[0],p[2]-spot[2]);
  const idx=sides.map(([left,right],i)=>[i,left,right]).reduce((acc,p)=>Math.min(nearest(p[1]),nearest(p[2]))<Math.min(nearest(acc[1]),nearest(acc[2]))?p:acc)[0];
  const picks=[idx,idx+1,idx+2,idx+3];
  const transects=picks.map(i=>{
    const [a,b]=sides[i],mid=way.points[i];
    return {wayIndex:i, points:[-1.25,-1,-.75,-.40,0,.40,.75,1,1.25].map(k=>[k,mid[0]+(b[0]-a[0])*.5*k,mid[2]+(b[2]-a[2])*.5*k,mid[1]])};
  });
  await withBrowser(async page=>{
    await manual(page);
    await page.addInitScript(({districts,id,start})=>{
      localStorage.setItem("windstars.save.2","cross-slope-original-slot-guard");
      sessionStorage.setItem("windstars.studio.trial.2",JSON.stringify({districts,id,start,hour:12,weather:0}));
    },{districts,id:d.id,start:d.start});
    await page.goto("/?studio=2"); await ready(page);
    const data=await page.evaluate(async transects=>{
      const {V}=await import("/src/art.ts");
      const {phys}=debug;
      return {oldSlot:localStorage.getItem("windstars.save.2"), transects:transects.map(({wayIndex,points})=>({wayIndex, samples:points.map(([fraction,x,z,y])=>{
        const start=new V(x,y+1.45,z), end=new V(0,-1,0);
        const depth=phys.ray(start,end,4.5);
        const support=start.y-depth;
        const stand=depth<4.499&&phys.canStand(new V(x,support+.015,z));
        return {fraction,x,z,nominalY:y,support,stand};
      })}))};
    },transects);
    const deltas=data.transects.flatMap(({samples:s})=>[Math.abs(s[0].support-s[4].support),Math.abs(s[8].support-s[4].support)]);
    const measure={label,warningCount:warning(work).length, samples:data.transects.flatMap(t=>t.samples).length, maxOuterDrop:Math.max(...deltas), allStand:data.transects.every(t=>t.samples.every(p=>p.stand)),oldSlotPreserved:data.oldSlot==="cross-slope-original-slot-guard",transects:data.transects};
    results.push(measure);
  },{viewport:{width:760,height:420},isMobile:false,hasTouch:false});
}
assert(results[0].maxOuterDrop>results[1].maxOuterDrop+.15,JSON.stringify(results.map(({maxOuterDrop})=>maxOuterDrop)));
assert(results[1].maxOuterDrop<.44);
assert(results[1].allStand);
assert(results.every(x=>x.oldSlotPreserved));
const receipt={scope:"real game isolated Rapier side transects; not keyboard side traverse, full route or Android",results};
console.log(JSON.stringify(receipt,null,2));
if(output)writeFileSync(output,JSON.stringify(receipt,null,2)+"\n");
