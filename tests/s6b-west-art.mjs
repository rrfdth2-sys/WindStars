import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { withBrowser, manual, ready,steps } from "./browser.mjs";
const data=JSON.parse(readFileSync(process.argv[2]));
const d=data.find(d=>d.caveStudy?.westDress);
const part=d.caveStudy.westDress;
const manifest=JSON.parse(readFileSync("src/resources/e10b-approved.json"));
const deps=manifest.rows.find(m=>m.id===part.asset).dependencies.map(m=>m.path).sort();
const files=new Set();
await withBrowser(async page=>{
  page.on("request",(r)=>{const u=new URL(r.url());if(u.pathname.startsWith("/e10b-assets/objects/"))files.add(u.pathname.split("/").at(-1));});
  await manual(page);
  await page.addInitScript(({data,d})=>sessionStorage.setItem("windstars.studio.trial.2",JSON.stringify({
    id:d.id,districts:data,start:[-144,-15.45,-120,"L-1"],hour:8.5,weather:0
  })),{data,d});
  await page.goto("/?studio=2");
  await ready(page);
  await steps(page,60);
  const details=await page.evaluate((id)=>{
    const {scene,phys,p,world}=debug;
    const e=scene.getObjectByName("west/approved/"+id);
    if(!e)throw Error("approved accessory did not mount");
    const parent=e.parent;
    const P=e.getWorldPosition(p.clone());
    const ray=phys.ray(p.clone().set(-144,P.y,P.z),p.clone().set(1,0,0),6.0);
    const r=world.restore(world.locate(p,.28));
    return {part:e.userData.approved,world:P.toArray(),ray,visible:e.visible,prototype:e.children.length,
      originalStillStandable:phys.canStand(p)&&!!r,exactLocalClosure:parent.position.x===-144};
  },part.asset);
  assert.deepEqual([...files].sort(),deps);
  assert(details.visible&&details.prototype>0&&details.exactLocalClosure&&details.originalStillStandable);
  assert.equal(details.part.collision,false);
  assert(details.part.minLocalClearance>=3.05);
  assert(Math.abs((-144+details.ray)-details.world[0]-.012)<.000025,"measured real wall mounting offset");
  console.log("PASS approved exact E10 decorative closure, original real wall anchor without collider; original player can stand",JSON.stringify(details));
},{viewport:{width:900,height:540}});
