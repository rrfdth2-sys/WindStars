import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { withBrowser } from "./browser.mjs";
import { transport } from "./network-stages.mjs";
import { loadForge } from "../tools/forge-loader.mjs";
const districts=JSON.parse(readFileSync(process.argv[2]));
const d=districts.find(d=>d.id==="windstars-underground-review");
assert(d?.caveStudy?.westBands?.length===4 && d.caveStudy?.regional);
const { ground }=await loadForge("/src/land.ts");
const marker="original-complete-world-slot";
await withBrowser(async page=>{
  await page.addInitScript(({districts,id,marker,y})=>{
    if(localStorage.getItem("windstars.save.2")===null)
      localStorage.setItem("windstars.save.2",marker);
    sessionStorage.setItem("windstars.studio.trial.2",JSON.stringify({districts,id,start:[0,y,115,"L0"],hour:10.5,weather:0}));
  },{districts,id:d.id,marker,y:ground(0,115)});
  await transport(page,"full",{url:"/?studio=2"});
  const exact=await page.evaluate(()=>{
    const {scene,world,phys,waters,cascades,p}=debug;
    debug.save();
    return {
      current:world.layer(p),
      old:localStorage.getItem("windstars.save.2"),
      trial:!!sessionStorage.getItem("windstars.save.2"),
      rock:!!scene.getObjectByName("network/rock")?.userData.regionalShell?.cells,
      west:!!scene.getObjectByName("network/west-study"),
      waterfall:cascades.gallery.enabled,
      falls:waters.falls.map(b=>b.id),
      carriers:phys.carriers.filter(c=>c.line).map(c=>c.line.id)
    };
  });
  assert(exact.rock && exact.west && exact.waterfall && exact.trial);
  assert.equal(exact.old,marker);
  assert.equal(exact.current,"L0");
  assert.deepEqual(exact.falls,["star-fall"]);
  for(const id of ["ore-lift","ridge-cable","azure-lift","constellation"])
    assert(exact.carriers.includes(id),JSON.stringify(exact));
  console.log("PASS combined runtime, shared water unchanged, guarded real slot untouched",JSON.stringify(exact));
});
