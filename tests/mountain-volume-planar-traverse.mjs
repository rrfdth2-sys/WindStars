import assert from "node:assert/strict";
import {readFileSync,writeFileSync} from "node:fs";
import {loadForge} from "../tools/forge-loader.mjs";
import {withBrowser,manual,ready} from "./browser.mjs";
const entry="/studio/forge/volume-world-lab.ts";
const U="p3-generated-ramp-upper",D="p3-generated-ramp-lower";
const round=x=>Math.round(x*1000)/1000;
function inputs(sets=[{id:U,layer:"L-1",bottom:-5,top:0,rise:.16},{id:D,layer:"L-2",bottom:-17,top:-12,rise:.16}],width=6,depth=4) {
 const cells=[],corners=new Map();
 for(let x=112;x<112+width;x++)for(let z=153;z<153+depth;z++){
   const intervals=[];
   for(const {id,layer,bottom,top,rise,ceilingRise=rise} of sets) {
     intervals.push({id,layer,floor:round(bottom+(x-111.5)*rise),ceiling:round(top+(x-111.5)*ceilingRise)});
     for(const [u,v] of [[x,z],[x+1,z],[x+1,z+1],[x,z+1]])corners.set([id,u,v].join(":"),
       {id,x:u,z:v,floor:round(bottom+(u-112)*rise),ceiling:round(top+(u-112)*ceilingRise)});
   }
   cells.push({x,z,intervals});
 }
 return [{schema:"windstars.lab.cave-columns.1",purpose:"isolated-dry-lab",cells},
         {schema:"windstars.lab.cave-corners.1",purpose:"isolated-dry-lab",corners:[...corners.values()]}];
}
const [columns,profile]=inputs();
const envelope={schema:"windstars.lab.cave-world-planar.1",purpose:"isolated-dry-lab",columns,profile};
const key="windstars.trial.p3-closed-columns.v1:contract";
const prefix="windstars.trial.p3-closed-columns.v1:";
const {compiler,assertReady}=await loadForge();
const districts=assertReady(compiler()(JSON.parse(readFileSync("studio/examples/mountain-volume-lab.json","utf8"))));
await withBrowser(async page=>{
 await manual(page);
 await page.addInitScript(({districts,key,envelope})=>{
  if(sessionStorage.getItem("p3-planar-init"))return;
  sessionStorage.setItem("p3-planar-init","1");
  sessionStorage.setItem(key,JSON.stringify(envelope));
  sessionStorage.setItem("windstars.studio.trial.2",JSON.stringify({districts,id:"mountain-volume-lab",start:districts[0].start,hour:12,weather:0,volumeWorldLab:"closed-column-world-v1"}));
  localStorage.setItem("windstars.save.2","p3-ordinary-local-sentinel");
  sessionStorage.setItem("windstars.save.2","p3-ordinary-trial-sentinel");
 },{districts,key,envelope});
 await page.goto("/?studio=2");await ready(page);
 const slots=await page.evaluate(async({entry,envelope,prefix})=>{
   const {approveVolumeWorldGeometry}=await import(entry);
   const raw=JSON.stringify(envelope);
   const planar=await approveVolumeWorldGeometry(raw);
   const flat=structuredClone(envelope.columns);
   for(const c of flat.cells)for(const r of c.intervals){
     r.floor=r.layer==="L-1"?-5:-17;r.ceiling=r.layer==="L-1"?0:-12;
   }
   const neighbor=await approveVolumeWorldGeometry(JSON.stringify(flat));
   const own=prefix+planar.stamp+":windstars.save.2";
   const other=prefix+neighbor.stamp+":windstars.save.2";
   const before=sessionStorage.getItem(own);
   if(!before||other===own)throw Error("isolated slot not mounted");
   sessionStorage.setItem(other,before);
   return {own,other,before};
 },{entry,envelope,prefix});
 const settled=async()=>page.evaluate(()=>{
   for(let i=0;i<12;i++)debug.simulate(1/60);
   const {p,world,book}=debug;
   return {p:p.toArray(),record:book.data.position,layer:world.layer(p),id:world.locate(p,0).region};
 });
 const cold=async(id,layer,bottom)=>{
   const capture=await page.evaluate(key=>{
     debug.save();
     return {record:debug.book.data.position,raw:sessionStorage.getItem(key)};
   },slots.own);
   assert(capture.record.region.endsWith(id));assert.equal(capture.record.layer,layer);
   assert.equal(JSON.parse(capture.raw).position.region,capture.record.region);
   await page.reload();await ready(page);
   const fresh=await settled();
   assert.equal(fresh.layer,layer);assert(fresh.id.endsWith(id));
   assert.equal(fresh.record.region,capture.record.region);
   assert(Math.hypot(...fresh.p.map((v,i)=>v-capture.record.xyz[i]))<.09);
   assert(Math.abs(fresh.p[1]-(bottom+.16*(fresh.p[0]-112)))<.09);
   return {capture:capture.record,fresh};
 };
 const checkSlots=async()=>{
   const stored=await page.evaluate(other=>({
     neighbor:sessionStorage.getItem(other),local:localStorage.getItem("windstars.save.2"),trial:sessionStorage.getItem("windstars.save.2")
   }),slots.other);
   assert.deepEqual(stored,{neighbor:slots.before,local:"p3-ordinary-local-sentinel",trial:"p3-ordinary-trial-sentinel"});
 };
 const paths=[];
 let rejected;
 for(const [id,layer,bottom] of [[U,"L-1",-5],[D,"L-2",-17]]){
   await page.evaluate(bottom=>debug.game.warp(113.25,bottom+.2,154.5,0),bottom);
   await settled();
   const first=await cold(id,layer,bottom);
   await page.keyboard.down("KeyD");
   let march;
   try{
     march=await page.evaluate(({id,layer,bottom})=>{
       const {p,world,simulate,phys}=debug;
       const start=p.toArray();let ticks=0,minY=p.y,maxY=p.y,ungrounded=0;const crossed=[];
       while(p.x<116.45&&ticks<240){
         const prior=p.x;
         simulate(1/60);ticks++;
         if(world.layer(p)!==layer||!world.locate(p,0).region.endsWith(id))throw Error("Ramp left authored layer: "+p.toArray());
         if(Math.abs(p.y-(bottom+.16*(p.x-112)))>.10||Math.abs(p.z-start[2])>.08)throw Error("Ramp diverged: "+p.toArray());
         if(!phys.grounded)ungrounded++;
         for(const seam of [114,115,116])if(prior<seam&&p.x>=seam)crossed.push(seam);
         minY=Math.min(minY,p.y);maxY=Math.max(maxY,p.y);
       }
       return {start,end:p.toArray(),ticks,crossed,rise:maxY-minY,ungrounded};
     },{id,layer,bottom});
   }finally{await page.keyboard.up("KeyD");}
   assert.deepEqual(march.crossed,[114,115,116]);assert(march.end[0]-march.start[0]>3);
   assert(march.rise>.45&&march.ungrounded<5);
   const second=await cold(id,layer,bottom);
   assert(second.fresh.p[0]-first.fresh.p[0]>3);
   paths.push({id,layer,first,march,second});
   if(layer==="L-1"){
     const injected=await page.evaluate(slot=>{
       const {book,world,p}=debug;
       const at=p.clone().set(114.5,-9,154.5);
       const invalid={region:book.data.position.region,layer:"L-1",xyz:at.toArray(),yaw:0};
       const candidate=book.data;
       const before=sessionStorage.getItem(slot);
       const backupKey=slot.replace(/windstars\.save\.2$/,"windstars.backup.import");
       const bad={...candidate,position:invalid};
       if(world.isDryVolumeWorldLab(at)||world.restore(invalid)!==null)throw Error("spacer accepted while live");
       book.restore(bad); // persists schema-valid input and disables pagehide overwrite
       return {invalid,raw:sessionStorage.getItem(slot),protected:!book.writable,before,backupKey,backup:sessionStorage.getItem(backupKey)};
     },slots.own);
     assert(injected.protected);assert(injected.before);assert.equal(injected.backup,injected.before);assert.deepEqual(JSON.parse(injected.raw).position,injected.invalid);
     await page.reload();await ready(page);
     rejected=await page.evaluate(({slot,backupKey})=>{
       const {p,world,book}=debug;
       return {p:p.toArray(),layer:world.layer(p),dry:world.isDryVolumeWorldLab(p),
         raw:sessionStorage.getItem(slot),backup:sessionStorage.getItem(backupKey),record:book.data.position,safeRestored:world.restore(book.data.position)?.toArray()??null,toast:document.querySelector("#toast")?.textContent};
     },{slot:slots.own,backupKey:injected.backupKey});
     console.log(JSON.stringify({failureControl:{injected:injected.invalid,loaded:rejected.record,position:rejected.p,layer:rejected.layer,notice:rejected.toast,backupIntact:rejected.backup===injected.before}}));
     assert.equal(rejected.layer,"L0");assert(!rejected.dry);
     assert(Math.abs(rejected.p[0])<.1&&Math.abs(rejected.p[2]-115)<.1);
     // main.finish() autosaves the safe landing into this trial's own slot.
     // The import backup must still be the exact pre-injection witness.
     assert.notEqual(rejected.raw,injected.raw);assert.equal(rejected.backup,injected.before);
     const safe=JSON.parse(rejected.raw),bad=JSON.parse(injected.raw);
     assert.deepEqual(safe.position,rejected.record);
     assert.equal(safe.position.layer,"L0");assert.notEqual(safe.position.region,injected.invalid.region);
     assert(rejected.safeRestored&&Math.hypot(...rejected.safeRestored.map((v,i)=>v-rejected.p[i]))<.12);
     for(const field of ["unlocked","stars","quests","visits","items","enabled"])
       assert.deepEqual(safe[field],bad[field]);
     assert(rejected.toast?.includes("存档位置不可用"));
     await checkSlots();
   }
 }
 await checkSlots();
 const receipt={paths,rejected:{p:rejected.p,layer:rejected.layer,safeAutoSave:rejected.record,notice:rejected.toast,preImportBackupPreserved:true},neighborAndOrdinaryPreserved:true};
 if(process.argv[2])writeFileSync(process.argv[2],JSON.stringify(receipt,null,2)+"\n");
 console.log(JSON.stringify(receipt));
});
