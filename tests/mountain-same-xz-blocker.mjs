import assert from "node:assert/strict";
import {readFileSync,writeFileSync} from "node:fs";
import {loadForge} from "../tools/forge-loader.mjs";
import {withBrowser,manual,ready} from "./browser.mjs";
const source=JSON.parse(readFileSync("studio/examples/mountain-volume-lab.json","utf8"));
const {compiler,assertReady}=await loadForge(),result=compiler()(source);
const [baseline]=assertReady(result);
const layerCase={
 first:{id:"p3-overlap-upper",kind:"tunnel",title:"上下叠洞上层试样",points:[[112,-5,156,"L-1"],[132,-5,156,"L-1"]],width:6,height:5},
 second:{id:"p3-overlap-lower",kind:"tunnel",title:"上下叠洞下层试样",points:[[112,-17,156,"L-2"],[132,-17,156,"L-2"]],width:6,height:5}
};
const rows=[];
for(const order of [["first","second"],["second","first"]]){
 // Negative-only runtime contract probe. Bypass authoring connectivity, since
 // these separate galleries deliberately have no portal and must never ship.
 const d={...baseline,features:[...baseline.features,...order.map(k=>layerCase[k])]};
 await withBrowser(async page=>{
  await manual(page);
  await page.addInitScript(d=>sessionStorage.setItem("windstars.studio.trial.2",JSON.stringify({districts:[d],id:d.id,start:d.start,hour:12,weather:0})),d);
  await page.goto("/?studio=2");await ready(page);
  const checked=await page.evaluate(async()=>{
    const {underground}=await import("/src/cartography/cells.ts");
    const {V}=await import("/src/art.ts");
    const r=[];
    for(const y of [-5,-17])for(const x of [118.5,122.5,126.5]){
      const p={x,y:y+.01,z:156.5};
      const cell=underground(p);
      const measured=debug.phys.surface(p.x,y,p.z);
      r.push({y,x,z:p.z,cell:cell?.id??null,layer:cell?.layer??null,support:measured,stand:debug.phys.canStand(new V(x,y+.02,p.z)),floorAligned:Math.abs(y-measured)<.04});
    }
    return r;
  });
  const survive=layerCase[order[0]].id, absentY=layerCase[order[1]].points[0][1];
  assert(checked.filter(r=>r.y===absentY).every(r=>r.cell===null&&!r.floorAligned),JSON.stringify(checked));
  assert(checked.filter(r=>r.y!==absentY).every(r=>r.cell===survive&&r.floorAligned&&r.stand),JSON.stringify(checked));
  rows.push({order, surviving:survive,checked});
 },{viewport:{width:760,height:420},isMobile:false,hasTouch:false});
}
const evidence={scope:"isolated negative real runtime probe, no change to authoring compiler",outcome:"BLOCKED; first tunnel owns overlapping projected cells, second layer absent",rows};
console.log(JSON.stringify(evidence,null,2));
if(process.argv[2])writeFileSync(process.argv[2],JSON.stringify(evidence,null,2)+"\n");
