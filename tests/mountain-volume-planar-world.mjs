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
 const gates=await page.evaluate(async({entry,key,envelope,columns})=>{
  const {approveVolumeWorldGeometry,prepareVolumeWorldLab}=await import(entry);
  const {approveVolumeWorldTrial}=await import("/studio/forge/volume-authoring.ts");
  const raw=JSON.stringify(envelope),reverse=structuredClone(envelope);
  reverse.columns.cells.reverse().forEach(c=>c.intervals.reverse());reverse.profile.corners.reverse();
  const planar=await approveVolumeWorldGeometry(raw);
  const flatCells=structuredClone(columns);
  for(const c of flatCells.cells)for(const r of c.intervals){
    r.floor=r.layer==="L-1"?-5:-17;r.ceiling=r.layer==="L-1"?0:-12;
  }
  const flatRaw=JSON.stringify(flatCells);
  const flat=await approveVolumeWorldGeometry(flatRaw),old=await approveVolumeWorldTrial(flatRaw);
  const rejects=[];
  const bad=[{...columns,profile:envelope.profile},{...envelope,profile:columns},{...envelope,profile:null},
   {...envelope,cells:columns.cells},{...envelope,profile:{...envelope.profile,corners:envelope.profile.corners.slice(0,-1)}}];
  for(const x of bad)try{await approveVolumeWorldGeometry(JSON.stringify(x));rejects.push("ACCEPTED");}catch(e){rejects.push(e.message);}
  let mutated;
  const storage=(await prepareVolumeWorldLab(sessionStorage)).storage;
  sessionStorage.setItem(key,JSON.stringify(reverse));
  try{storage.setItem("unexpected","bad");mutated=false;}catch(e){mutated=e.message;}
  finally{sessionStorage.setItem(key,raw);}
  return {stamp:planar.stamp,flatPreserved:flat.stamp===old.stamp,flatSeparate:flat.stamp!==planar.stamp,
   reverse:(await approveVolumeWorldGeometry(JSON.stringify(reverse))).stamp===planar.stamp,rejects,mutated};
 },{entry,key,envelope,columns});
 assert(gates.stamp.startsWith("planar-"));assert(gates.flatPreserved&&gates.flatSeparate&&gates.reverse);
 assert(gates.rejects.every(x=>x!=="ACCEPTED"));assert.equal(gates.mutated,"P3_AUTHORED_MUTATED");
 const layers=[];
 for(const [id,layer,bottom] of [[U,"L-1",-5],[D,"L-2",-17]]){
   const write=await page.evaluate(({bottom,prefix,stamp})=>{
     const {book,world,p,game,simulate,save}=debug;
     // Reload triggers the host pagehide save: move the actual avatar first,
     // not merely the temporary SaveBook record which pagehide replaces.
     game.warp(114.5,bottom+.4,154.5,-.21);
     for(let i=0;i<12;i++)simulate(1/60);
     const at=p.clone();
     save();
     const record=book.data.position;
     const persisted=book.writable&&record!==null;
     const key=[...Object.keys(sessionStorage)].find(k=>k.startsWith(prefix+stamp+":"))??null;
     return {persisted,record,layer:world.layer(at),key,liveRestore:world.restore(record)?.toArray()??null,stored:!!key&&sessionStorage.getItem(key)?.includes(record.region)};
   },{bottom,prefix,stamp:gates.stamp});
   assert.equal(write.persisted,true);assert.equal(write.layer,layer);assert(write.key);
   assert(JSON.stringify(write.record).includes(id));
   await page.reload();await ready(page);
   const fresh=await page.evaluate(({record,key})=>{
     const {p,world,book,scene,simulate,phys}=debug;
     const at=p.clone().set(...record.xyz);
     const before={p:p.toArray(),layer:world.layer(p),record:book.data.position,notice:book.notice,foundRecord:sessionStorage.getItem(key)?.includes(record.region),
       candidate:{dry:world.isDryVolumeWorldLab(at),layer:world.layer(at),identity:world.locate(at,0).region,stand:phys.canStand(at),surface:phys.surface(at.x,at.y,at.z),restored:world.restore(record)?.toArray()??null}};
     for(let i=0;i<12;i++)simulate(1/60);
     return {before,p:p.toArray(),layer:world.layer(p),record:book.data.position,
       located:world.locate(p,0),visible:!!scene.getObjectByName("trial/p3-closed-column-shell"),
       spacer:world.isDryVolumeWorldLab(p.clone().setY(-9))};
   },{record:write.record,key:write.key});
   if(fresh.layer!==layer)console.error(JSON.stringify({expected:layer,write,fresh}));
   assert.equal(fresh.layer,layer);assert(fresh.visible&&!fresh.spacer);
   assert(JSON.stringify(fresh.located).includes(id));assert.equal(fresh.record.region,write.record.region);assert.equal(fresh.record.layer,write.record.layer);
   assert(Math.hypot(...fresh.record.xyz.map((x,i)=>x-write.record.xyz[i]))<.025);
   assert(Math.abs(fresh.p[0]-114.5)<.02&&Math.abs(fresh.p[1]-(bottom+.4))<.09&&Math.abs(fresh.p[2]-154.5)<.02);
   layers.push({write,fresh});
 }
 const ordinary=await page.evaluate(()=>({local:localStorage.getItem("windstars.save.2"),trial:sessionStorage.getItem("windstars.save.2")}));
 assert.deepEqual(ordinary,{local:"p3-ordinary-local-sentinel",trial:"p3-ordinary-trial-sentinel"});
 await page.goto("/");await ready(page);
 const off=await page.evaluate(()=>!debug.scene.getObjectByName("trial/p3-closed-column-shell"));
 assert(off);
 const receipt={gates,layers,ordinary,off,source:"actual development boot without interception"};
 if(process.argv[2])writeFileSync(process.argv[2],JSON.stringify(receipt,null,2)+"\n");
 console.log(JSON.stringify(receipt));
});
