import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { withBrowser, manual,steps } from "./browser.mjs";
import { loadForge } from "../tools/forge-loader.mjs";
const [archive,dataFile,fixtureFile,profileFile]=process.argv.slice(2);
if(!profileFile)throw Error("args: ORIGINAL-ROOT DISTRICTS FROZEN-FIXTURE PHASE");
const read=f=>JSON.parse(readFileSync(f,"utf8"));
const dir=resolve(archive),here=process.cwd(),districts=read(dataFile),points=read(fixtureFile).points,phase=read(profileFile);
const {migrate,SLOT,STAR_IDS}=await loadForge("/src/core/save.ts");
const host=districts.filter(d=>!d.caveStudy),active=districts.find(d=>d.id===phase.area);
assert(active?.caveStudy);
const r=phase.probes.filter((_,i)=>phase.stage==="A"?[0,1,2,3,4,5,6].includes(i):phase.stage==="C"?[0,2,5,6,9].includes(i):i<9);
const lines=r.map(([x,y,z])=>{
  let best;
  for(const p of points) {
    if(!p[5]||(!["center","protected-route","wet-edge","water-column","layer-boundary","old-seam"].includes(p[0])))continue;
    const dist=Math.hypot(p[2][0]-x,p[2][1]-y,p[2][2]-z);
    if(!best||dist<best[0])best=[dist,p];
  }
  assert(best && best[0]<2.75,"fixture needs a real old waypoint at "+[x,y,z]);
  const [,row]=best;
  const progress=migrate({open:[0,1],found:[3,4,5]});
  progress.position=row[3];
  progress.stars.push(STAR_IDS[7]);
  progress.quests.push("windstars.base.fixture.regional.slot");
  progress.clock.hour=8.4;
  return {position:row[5], progress};
});
const guard="old slot reserved; never load on a trial";
async function run(where,enabled){
  process.chdir(where);
  const result=[];
  try{
    await withBrowser(async(page)=>{
      await manual(page);
      await page.addInitScript(({config,lines,SLOT,guard})=>{
        const index=Number(sessionStorage.getItem("regional-test-point")??"0");
        if(!sessionStorage.getItem("windstars.studio.trial.2")) {
          localStorage.setItem(SLOT,guard);
          sessionStorage.setItem("windstars.studio.trial.2",JSON.stringify(config));
        }
        if(sessionStorage.getItem("regional-test-point-used")!==String(index)){
          sessionStorage.setItem("regional-test-point-used",String(index));
          sessionStorage.setItem(SLOT,JSON.stringify(lines[index].progress));
        }
      },{config:{id:enabled?active.id:host[0].id,districts:enabled?districts:host,start:active.start},lines,SLOT,guard});
      await page.goto("/?studio=2");
      for(let i=0;i<lines.length;i++){
        await page.waitForFunction(()=>window.debug&&window.tick,null,{timeout:120000});
        await page.evaluate(()=>tick(0));
        await page.waitForFunction(()=>document.body.dataset.ready==="1");
        const see=()=>page.evaluate(key=>({xyz:debug.p.toArray(),area:debug.world.identify(debug.p),layer:debug.world.layer(debug.p),
          book:JSON.parse(sessionStorage.getItem(key)),legacy:localStorage.getItem(key)}),SLOT);
        const boot=await see();
        await steps(page,24);
        const lived=await see();
        assert.equal(boot.legacy,guard);
        assert.equal(lived.legacy,guard);
        assert.equal(boot.area,lines[i].progress.position.region);
        assert.equal(boot.layer,lines[i].progress.position.layer);
        result.push({boot,lived});
        console.log(enabled?"candidate":"original",i,boot.area,boot.layer,boot.xyz);
        if(i+1<lines.length){
          await page.evaluate(i=>sessionStorage.setItem("regional-test-point",String(i)),i+1);
          await page.reload();
        }
      }
    });
  }finally {process.chdir(here)}
  return result;
}
const previous=await run(dir,false), next=await run(here,true);
let delta=0;
for(const [i,row] of previous.entries())for(const when of ["boot","lived"]){
  const a=row[when],b=next[i][when];
  assert.deepEqual([a.legacy,a.area,a.layer],[b.legacy,b.area,b.layer]);
  const err=Math.hypot(...a.xyz.map((x,i)=>x-b.xyz[i]));
  console.log(when,a.area,a.layer,a.xyz,err);
  delta=Math.max(delta,err);
  assert(err<=.000025,"actual old startup XYZ drift "+i+" "+when+" "+err);
  assert.deepEqual(
    [a.book.stars,a.book.quests,a.book.position,a.book.settings],
    [b.book.stars,b.book.quests,b.book.position,b.book.settings],
  );
}
console.log("PASS",lines.length,"actual seeded old browser tabs and reloads; baseline/active same location, settings, progress; max XYZ delta (m)",delta);
