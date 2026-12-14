import assert from "node:assert/strict";
import {readFileSync,writeFileSync} from "node:fs";
import {loadForge} from "../tools/forge-loader.mjs";
import {withBrowser,manual,ready} from "./browser.mjs";
const {compiler,assertReady}=await loadForge();
const districts=assertReady(compiler()(JSON.parse(readFileSync("studio/examples/mountain-volume-lab.json","utf8"))));
const base=districts[0],slot="windstars.save.2";
const {approveVolumeWorldTrial,volumeAuthoringKey,volumeStoragePrefix}=await loadForge("/studio/forge/volume-authoring.ts");
const contract=readFileSync("studio/examples/mountain-volume-columns-lab.json","utf8");
const {stamp}=await approveVolumeWorldTrial(contract);
const trialSlot=volumeStoragePrefix+stamp+":"+slot;
const validV1=JSON.stringify({open:[0,2],found:[1,3]});
const flag="closed-column-world-v1";
async function launch(page,{raw,enabled=true}={}){
 await manual(page);
 await page.addInitScript(({districts,base,raw,enabled,slot,trialSlot,validV1,flag,contract,volumeAuthoringKey})=>{
   sessionStorage.setItem("windstars.studio.trial.2",JSON.stringify({districts,id:base.id,start:base.start,hour:12,weather:0,
     ...(enabled?{volumeWorldLab:flag}:{})}));
   // Raw authored data is inert unless the exact development opt-in is set.
   sessionStorage.setItem(volumeAuthoringKey,contract);
   if(enabled)sessionStorage.setItem(slot,"unchanged ordinary studio slot");
   if(localStorage.getItem("wind-stars-v1")===null)localStorage.setItem("wind-stars-v1",validV1);
   if(localStorage.getItem(slot)===null)localStorage.setItem(slot,"unchanged ordinary production slot");
   if(raw!==undefined)sessionStorage.setItem(trialSlot,raw);
 },{districts,base,raw,enabled,slot,trialSlot,validV1,flag,contract,volumeAuthoringKey});
 await page.goto("/?studio=2");
 await ready(page);
}
await withBrowser(async(page,context)=>{
 await launch(page);
 const positions=[];
 for(const y of [-5,-17]){
   const result=await page.evaluate(async({y,slot,trialSlot})=>{
     const {V}=await import("/src/art.ts");
     const {decodeSave}=await import("/src/core/save.ts");
     const {world,phys,p,game,simulate,save,book,scene}=debug;
     game.warp(115.5,y,154.5,0);
     for(let i=0;i<32;i++)simulate(1/60);
     save();
     const raw=sessionStorage.getItem(trialSlot);
     const native=world.locate(p,0);
     const exported=await book.export();
     const decoded=await decodeSave(exported);
     const actual=JSON.parse(raw);
     const nominal={...native,xyz:[115.5,y,154.5]};
     const restored=world.restore(nominal)?.toArray()??null;
     const wrong=world.restore({...native,layer:y===-5?"L-2":"L-1"});
     const divider=world.restore({...native,xyz:[115.5,-8.5,154.5]});
     const support=phys.surface(115.5,y,154.5);
     return {native,actual:actual.position,decoded:decoded.position,version:actual.saveSchemaVersion,
       xyz:p.toArray(),restored,wrong:wrong===null,divider:divider===null,
       physicalGround:phys.grounded,support,visible:!!scene.getObjectByName("trial/p3-closed-column-shell"),
       localV2:localStorage.getItem(slot),normalTrialV2:sessionStorage.getItem(slot),
       localLegacy:localStorage.getItem("wind-stars-v1"),raw};
   },{y,slot,trialSlot});
   const expected=y===-5?{region:"windstars.base.network.p3-generated-upper",layer:"L-1"}:
     {region:"windstars.base.network.p3-generated-lower",layer:"L-2"};
   assert.deepEqual({region:result.native.region,layer:result.native.layer},expected);
   assert.equal(result.version,2);assert.deepEqual(result.actual,result.decoded);
   assert.equal(result.actual.region,expected.region);assert.equal(result.actual.layer,expected.layer);
   assert(result.physicalGround&&result.wrong&&result.divider&&result.visible,JSON.stringify(result));
   assert(Math.abs(result.xyz[1]-y)<.045&&Math.abs(result.restored[1]-y)<.006&&Math.abs(result.support-y)<.006);
   assert.equal(result.localV2,"unchanged ordinary production slot");
   assert.equal(result.normalTrialV2,"unchanged ordinary studio slot");assert.equal(result.localLegacy,validV1);
   // A newly booted game with exact serialized SaveBook bytes. No initial test
   // warp or manual region registration after launch.
   const cold=await context.newPage();
   const errors=[];cold.on("pageerror",e=>errors.push(e.message));
   try{
     await launch(cold,{raw:result.raw});
     const reloaded=await cold.evaluate(({slot,trialSlot})=>{
       const {game,p,phys,world,book,simulate}=debug;
       for(let i=0;i<32;i++)simulate(1/60);
       return {xyz:p.toArray(),location:world.locate(p,0),saved:book.data.position,
         grounded:phys.grounded,swim:game.swim,localV2:localStorage.getItem(slot),
         normalTrialV2:sessionStorage.getItem(slot),localLegacy:localStorage.getItem("wind-stars-v1"),hasLabSlot:!!sessionStorage.getItem(trialSlot)};
     },{slot,trialSlot});
     assert.equal(reloaded.location.region,expected.region);assert.equal(reloaded.location.layer,expected.layer);
     assert.equal(reloaded.saved.region,expected.region);assert.equal(reloaded.saved.layer,expected.layer);
     assert(reloaded.grounded&&!reloaded.swim&&reloaded.hasLabSlot);
     assert(reloaded.xyz.every((v,i)=>Math.abs(v-(i===0?115.5:i===1?y:154.5))<.045),JSON.stringify(reloaded));
     assert.equal(reloaded.localV2,result.localV2);assert.equal(reloaded.normalTrialV2,result.normalTrialV2);
     assert.equal(reloaded.localLegacy,validV1);assert.deepEqual(errors,[]);
     const {raw,...publicResult}=result;
     positions.push({y,...publicResult,cold:reloaded});
   }finally{await cold.close();}
 }
 const depthBeforeSafety=await page.evaluate(()=>{
   const {world,game,p,simulate,camera}=debug;
   tick(performance.now()+150);
   const lower={xyz:p.toArray(),cameraY:camera.position.y,allowed:world.isDryVolumeWorldLab(p)};
   const escaped=[];
   for(const [x,y,z] of [[111.5,-17,154.5],[115.5,-19,154.5]]){
     game.warp(x,y,z,0);
     const wasAllowed=world.isDryVolumeWorldLab(p);
     simulate(1/60);
     escaped.push({wasAllowed,xyz:p.toArray(),layer:world.layer(p)});
   }
   return {lower,escaped};
 });
 assert(depthBeforeSafety.lower.allowed&&depthBeforeSafety.lower.xyz[1]<-16.95&&depthBeforeSafety.lower.cameraY<0, JSON.stringify(depthBeforeSafety));
 assert(depthBeforeSafety.escaped.every(s=>!s.wasAllowed&&s.layer==="L0"&&Math.abs(s.xyz[0])<.02&&Math.abs(s.xyz[2]-115)<.02),JSON.stringify(depthBeforeSafety));
 const ordinary=await context.newPage();
 let off;
 try{
   await launch(ordinary,{enabled:false});
   off=await ordinary.evaluate(async({locations,trialSlot,base})=>{
     const {V}=await import("/src/art.ts");
     const start=new V(...base.start.slice(0,3)),p=new V(115.5,-17+.02,154.5),{world,scene}=debug;
     const legacy=world.locate(start,0);
     return {layer:world.layer(p),region:world.identify(p),
      shell:!!scene.getObjectByName("trial/p3-closed-column-shell"),
      restoreLab:locations.map(l=>world.restore(l)===null),legacyRestored:world.restore(legacy)?.toArray()??null,
      hasDedicatedSlot:!!sessionStorage.getItem(trialSlot)};
   },{locations:positions.map(p=>p.actual),trialSlot,base});
   assert.equal(off.layer,"L0");assert(!off.region.includes("p3-generated")&&!off.shell&&!off.hasDedicatedSlot);
   assert.deepEqual(off.restoreLab,[true,true]);assert(Array.isArray(off.legacyRestored));
 }finally{await ordinary.close();}
 const evidence={scope:"dev-only default-off native WorldCore and existing SaveBook; exact generated closed dry shells; separate namespaced trial storage; no network intercept",positions,depthBeforeSafety,off};
 console.log(JSON.stringify(evidence,null,2));
 if(process.argv[2])writeFileSync(process.argv[2],JSON.stringify(evidence,null,2)+"\n");
},{viewport:{width:760,height:420},isMobile:false,hasTouch:false});
