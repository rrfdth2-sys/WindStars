import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { withBrowser, manual, ready } from "./browser.mjs";
import { loadForge } from "../tools/forge-loader.mjs";

const project=JSON.parse(readFileSync("studio/examples/mountain-structure-lab.json"));
const {compiler,assertReady}=await loadForge();
const districts=assertReady(compiler()(project)), district=districts[0];
const broken=structuredClone(project); broken.areas[0].ways[0].nodes[1][1]=13;
assert.throws(()=>assertReady(compiler()(broken)),/过陡|GRADE/);

await withBrowser(async page=>{
 await manual(page);
 await page.addInitScript(({districts,id,start})=>{
   localStorage.setItem("windstars.save.2","lab-original-slot-guard");
   sessionStorage.setItem("windstars.studio.trial.2",JSON.stringify({districts,id,start,hour:12,weather:0}));
 },{districts,id:district.id,start:district.start});
 await page.goto("/?studio=2"); await ready(page);
 const result=await page.evaluate(async district=>{
  const {V}=await import("/src/art.ts");
  const {edges}=await import("/src/cartography/paths.ts");
  const {height}=await import("/src/land.ts");
  const {phys}=debug;
  const bridges=district.ways.filter(w=>["lab-timber","lab-stone"].includes(w.id)).map(w=>{
   const rows=edges(w), samples=[], piers=[];
   for(const [x,y,z] of w.points) for(const offset of [-1,0,1]){
     const actual=phys.surface(x,y,z+offset);
     samples.push({error:Math.abs(actual-y),stand:phys.canStand(new V(x,actual,z+offset))});
   }
   const middle=rows[Math.floor(rows.length/2)], rails=middle.map(([x,y,z])=>{
      const s=Math.sign(z-w.points[0][2]);
      return phys.ray(new V(x,y+.5,z-s*.7),new V(0,0,s),1.1);
   });
   const step=Math.round(w.support/.65);
   for(let i=step;i<w.points.length-1;i+=step){
     const [x,y,z]=w.points[i];
     for(const s of [-1,1]){
       const v=z+s*(rows[i][0][2]-rows[i][1][2])*.3, h=height(x,v);
       if(y-h>1.3)piers.push({drop:y-h,bed:phys.ray(new V(x-1,h+.42,v),new V(1,0,0),1.4),
        mid:phys.ray(new V(x-1,(h+y)/2,v),new V(1,0,0),1.4)});
     }
   }
   return {id:w.id,total:samples.length,stood:samples.filter(p=>p.stand).length,
     maxError:Math.max(...samples.map(p=>p.error)),rails,piers};
  });
  const [x,y,z]=district.structures[0].at;
  const pad=[-3,0,3].flatMap(dx=>[-3,0,3].map(dz=>Math.abs(height(x+dx,z+dz)-y)));
  return {bridges,pad,slot:localStorage.getItem("windstars.save.2")};
 },district);
 console.log(JSON.stringify(result,null,2));
 assert.equal(result.slot,"lab-original-slot-guard");
 assert.equal(result.bridges.length,2);
 assert(Math.max(...result.pad)<.15);
 for(const b of result.bridges){
  assert(b.total>=80);
  assert.equal(b.stood,b.total);
  assert(b.maxError<.035);
  assert(b.rails.every(d=>d>.4&&d<.82));
  assert(b.piers.length>=4&&b.piers.every(p=>p.bed<1.15&&p.mid<1.15));
 }
 console.log("PASS B17 isolated deck, rail, pier and terrain pad measurements");
});
