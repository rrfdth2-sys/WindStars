import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { withBrowser } from "./browser.mjs";
import { pilot } from "./network-controls.mjs";
import { loadForge } from "../tools/forge-loader.mjs";
import { planApproved } from "../tools/e10b-build.mjs";

const [file,out]=process.argv.slice(2);
assert(file&&out,"review.json evidence-directory required");
mkdirSync(out,{recursive:true});
const api=await loadForge();
const project=JSON.parse(readFileSync(file));
const work=api.compile(project), districts=api.assertReady(work);
assert.deepEqual(api.assertReady(api.compile(structuredClone(project))),districts);
const [hall,bank]=districts;
const plan=planApproved(districts);
const boot={id:hall.id,start:hall.start,districts,hour:10.5,weather:0};
const models=plan.rows.map(r=>r.id);
assert.deepEqual([work.summary[0].models,work.summary[1].models],[17,9]);
assert.equal(models.length,21);
assert.equal(new Set(districts[1].features.filter(f=>f.id.startsWith("e10b-foreshore-scatter-")).map(f=>f.model)).size,2);
assert.throws(()=>{const bad=structuredClone(project);bad.areas[0].objects[0].model="kaykit:dungeon:wall_broken";api.compile(bad);},/素材|模型/);
assert.throws(()=>{const bad=structuredClone(project);const o=bad.areas[0].objects.find(o=>o.solid);o.solid=false;api.compile(bad);},/模型|碰撞/);
assert.throws(()=>{const bad=structuredClone(project);bad.areas[0].objects[0].scale=4.8;api.compile(bad);},/模型|碰撞/);
{
  const bad=structuredClone(project);
  const moved=bad.areas[0].objects.find(o=>o.model==="kaykit:dungeon:barrel_large");
  moved.at=[185,-6,160,"L-1"];
  const result=api.compile(bad);
  assert(result.findings.some(f=>f.level==="error"&&f.code==="CLEARANCE"&&f.item===moved.id));
}
console.log("PASS exact 21 unique / 26 hand+generated placements, closed model admission, bad scale/solid/protected-route rejected");
writeFileSync(join(out,"compiled.stage.json"),JSON.stringify(districts)+"\n");
const result={compiledSha256:createHash("sha256").update(JSON.stringify(districts)).digest("hex"),areas:plan.areas};
const filter=p=>p.startsWith("/e10b-assets/objects/");
await withBrowser(async (page) => {
  const net=[];
  page.on("request",r=>{const u=new URL(r.url());if(filter(u.pathname)) net.push(u.pathname.split("/").at(-1));});
  await page.addInitScript((data)=>sessionStorage.setItem("windstars.studio.trial.2",JSON.stringify(data)),boot);
  const run=await pilot(page,{url:"/?studio=2",start:[153,160]});
  const actual=await page.evaluate(()=>debug.e10b.stats());
  console.log("Scene mesh state",JSON.stringify(actual),"network",net.length);
  assert.equal(actual[0].status,"active");
  assert.equal(actual[1].status,"unused");
  assert.deepEqual([...new Set(net)].sort(),plan.areas[0].objects);
  assert.equal(net.length,plan.areas[0].objects.length,"same atlas downloaded more than once");
  for(const [x,z] of [[158,160],[176,160],[189,160],[207,160]]) await run.go(x,z,"L-1");
  await run.go(158,160,"L-1");
  const seekContact=async(p0)=>page.evaluate(p0=>{
    const {game,phys}=debug;
    game.warp(...p0,0);
    for(let i=0;i<120;i++){
      pilot.drive(1,["KeyW"]);
      for(let n=0;n<phys.controller.numComputedCollisions();n++){
        const c=phys.controller.computedCollision(n);
        if(c && phys.noAutoClimb.has(c.collider?.handle??-1)) {
          const result=pilot.state();
          pilot.drive(10);
          return {...result,physicalContact:true,climbing:game.climb};
        }
      }
    }
    return pilot.state();
  },p0);
  const barrel=await seekContact([158,-6,157.31]);
  assert.equal(barrel.layer,"L-1");
  assert(barrel.xyz[2]>155.65&&barrel.xyz[2]<156.05,"expected the actual capsule to stop at the barrel, got "+JSON.stringify(barrel));
  assert(barrel.physicalContact && !barrel.climbing);
  const clear=await run.go(158,160,"L-1");
  await run.go(183,160,"L-1");
  const contours=await page.evaluate((features)=>{
    const {phys,p}=debug;
    const v=p.clone();
    return features.map(f=>({
      id:f.model,wantsSolid:!!f.solid,stand:phys.canStand(v.set(...f.points[0].slice(0,3))),
    }));
  },hall.features.filter(f=>f.kind==="model"&&f.model!=="kaykit:dungeon:torch_mounted"));
  console.log("Model floor contacts",JSON.stringify(contours));
  console.log("Actual pooled textures",await page.evaluate(()=>debug.e10b.memory()));
  assert(contours.every(a=>a.stand!==a.wantsSolid),"visual solid/noncolliding actual contact mismatch");
  result.under={contacts:contours,barrel,clear,net:net.length,fixed:actual[0].fixed};
  await page.evaluate(()=>{debug.renderer.getContext().finish();tick(performance.now()+100);});
  await page.screenshot({path:join(out,"01-underground-tour.png"),timeout:90000});
  await page.evaluate((start)=>{
    const p=debug.p.clone().set(...start.slice(0,3));
    debug.game.warp(p.x,p.y,p.z,0);
    tick(performance.now()+100);
  },bank.start);
  await page.waitForFunction(()=>debug.e10b.stats()[1].status==="active",{timeout:60000});
  await page.evaluate(()=>tick(performance.now()+240));
  const surface=await page.evaluate(()=>debug.e10b.stats());
  assert.equal(surface[0].status,"unused","distant area did not release meshes/colliders");
  assert.equal(surface[1].status,"active");
  assert.deepEqual([...new Set(net)].sort(),plan.objects.map(o=>o.path).sort(),"runtime requested outside referenced closure");
  assert.equal(net.length,plan.objects.length,"network dependency not shared over adjacent transactions");
  result.surface={state:surface,requests:net.length,walk:await run.go(46.1,187.2,"L0")};
  await run.go(46,186.85,"L0");
  const rock=await seekContact([46,8,186.11]);
  assert(rock.physicalContact && !rock.climbing && rock.xyz[2]>184.85&&rock.xyz[2]<185.4,"dry-bank rock actual collision missing: "+JSON.stringify(rock));
  const shore=await page.evaluate(()=>debug.phys.canStand(debug.p.clone().set(45.2,8,185.8)));
  assert(shore,"dry bank decorative pebble must allow a capsule");
  result.surface.rock=rock;
  await page.evaluate(()=>tick(performance.now()+100));
  await page.screenshot({path:join(out,"02-dry-bank-tour.png"),timeout:90000});
  const ready=await page.evaluate(()=>!debug.renderer.getContext().isContextLost());
  assert(ready);
  console.log("PASS real WebGL2, keyboard capsule path, barrel and ground-rock blocking; installed proxies exactly match safety roles, distant unload");
},{isMobile:false,hasTouch:false,viewport:{width:1140,height:690}});
writeFileSync(join(out,"trial.stage.json"),JSON.stringify(result,null,2)+"\n");
console.log("RESULT",JSON.stringify(result));
