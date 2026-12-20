// Actual startup branch, not just unit calls to restore(). Synthetic earlier
// Build 11 v2 rows, including a formerly y-lifted point, live only in tabs.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { resolve } from "node:path";
import { withBrowser, manual, ready, steps } from "./browser.mjs";
import { loadForge } from "../tools/forge-loader.mjs";
const districts = JSON.parse(readFileSync(process.argv[2]));
const data = readFileSync(process.argv[3]);
assert.equal(createHash("sha256").update(data).digest("hex"),
  "1245e09c8ccb8d744b341c4cfa3d58733a9fbf3d6f20dff4592b67b05f95438e");
const frozen = JSON.parse(data);
const {migrate,SLOT,STAR_IDS} = await loadForge("/src/core/save.ts");
const d = districts.find(d=>d.caveStudy);
const find = (id, kind) => frozen.offsets.find(([, , loc, , c]) => loc.region.endsWith("." + id) && c === kind);
const cases = [
  frozen.center.find(([x,z])=>x===-115.5 && z===-97.5),
  find("ore-line","outer"),
  find("miners-loop","seam"),
  find("prism-atrium","outer")
];
assert(cases.every(Boolean));
const synthetic = cases.map(([, , loc, at])=>{
  const book=migrate({open:[0,1],found:[3,4,5]});
  book.position=loc;
  book.stars.push(STAR_IDS[7]);
  book.quests.push("windstars.base.test.compatibility");
  book.clock.hour=7.78;
  return {at,book};
});
const guard="{other-slot: intentionally never loaded in a trial}";
const here=process.cwd(), pinned=resolve(process.argv[4]);
async function run(cwd, active) {
  process.chdir(cwd);
  const observed=[];
  try {
  await withBrowser(async(page)=>{
  await manual(page);
  await page.addInitScript(({id,start,districts,synthetic,guard,SLOT})=>{
    const key="s6b.test.fixture.instance";
    const index=+(sessionStorage.getItem(key)||"0");
    if(!sessionStorage.getItem("windstars.studio.trial.2")) {
      localStorage.setItem(SLOT,guard);
      sessionStorage.setItem("windstars.studio.trial.2",JSON.stringify({id,start,districts}));
    }
    const choose = "s6b.test.fixture.index";
    if(+sessionStorage.getItem(choose)!==index || !sessionStorage.getItem(SLOT)) {
      sessionStorage.setItem(choose,String(index));
      sessionStorage.setItem(SLOT,JSON.stringify(synthetic[index].book));
    }
  },{id: active ? d.id : districts.find(x=>!x.caveStudy).id,start:d.start,
    districts: active ? districts : districts.filter(x=>!x.caveStudy),synthetic,guard,SLOT});
  await page.goto("/?studio=2");
  for(let i=0;i<synthetic.length;i++) {
    await page.waitForFunction(()=>window.debug && window.tick, null, {timeout:120000});
    // Freeze the first physical frame; wall-clock-dependent performance.now
    // can advance one side's host settle but not the other.
    await page.evaluate(()=>tick(0));
    await page.waitForFunction(()=>document.body.dataset.ready==="1");
    const expected=synthetic[i];
    const observe = () => page.evaluate((SLOT)=>({
      p:debug.p.toArray(),
      region:debug.world.identify(debug.p),
      layer:debug.world.layer(debug.p),
      saved:JSON.parse(sessionStorage.getItem(SLOT)),
      guard:localStorage.getItem(SLOT),
      title:document.querySelector("#name").textContent
    }),SLOT);
    const readout=await observe();
    assert.equal(readout.guard,guard);
    assert.equal(readout.region,expected.book.position.region);
    assert.equal(readout.layer,expected.book.position.layer);
    assert.equal(readout.saved.position.region,expected.book.position.region);
    assert.equal(readout.saved.position.layer,expected.book.position.layer);
    assert.equal(readout.saved.position.yaw,expected.book.position.yaw);
    assert.deepEqual(readout.saved.stars,expected.book.stars);
    assert.deepEqual(readout.saved.quests,expected.book.quests);
    // The original main/game boot combination lifts a dry body by 58 mm
    // for first physics contact before settling. Assert old behavior against
    // the pinned original app, rather than treating that as a new move.
    assert(Math.hypot(...readout.p.map((x,k)=>x-expected.at[k]))<0.060,
      "startup moved exact saved position " + JSON.stringify(readout));
    await steps(page,20);
    const lived=await observe();
    assert(Math.hypot(...lived.p.map((x,k)=>x-expected.at[k]))<0.075,
      "physical settling moved player out of original site");
    console.log(active?"candidate":"original","real tab boot/reload",i,readout.title,readout.region,readout.p,readout.layer);
    observed.push({readout,lived});
    if(i+1<synthetic.length) {
      await page.evaluate(i=>sessionStorage.setItem("s6b.test.fixture.instance",String(i)),i+1);
      await page.reload();
    }
  }
  });
  } finally {process.chdir(here);}
  return observed;
}
const old=await run(pinned,false);
const restored=await run(here,true);
for(let i=0;i<old.length;i++) {
  for(const k of ["readout","lived"]) {
    const a=old[i][k],b=restored[i][k];
    assert.deepEqual([a.region,a.layer,a.title,a.guard],[b.region,b.layer,b.title,b.guard]);
    const delta=Math.hypot(...a.p.map((x,j)=>x-b.p[j]));
    assert(delta<.000025,"boot moved saved XYZ, candidate correction "+delta);
    for(const goal of ["position","stars","quests","unlocked","enabled"]) {
      const [c,d]=[a.saved[goal],b.saved[goal]];
      if(goal!=="position")assert.deepEqual(c,d);
      else{
        assert.deepEqual([c.layer,c.region,c.yaw],[d.layer,d.region,d.yaw]);
        assert(Math.hypot(...c.xyz.map((x,j)=>x-d.xyz[j]))<.000025);
      }
    }
  }
}
console.log("PASS same boot and standing XYZ (25 μm), stable ID, layer, yaw and stored progress vs untouched prior app for",restored.length,"legacy points; no production slot touched.");
