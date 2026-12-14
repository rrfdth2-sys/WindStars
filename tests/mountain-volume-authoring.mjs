import assert from "node:assert/strict";
import {readFileSync,writeFileSync} from "node:fs";
import {loadForge} from "../tools/forge-loader.mjs";
import {withBrowser,manual,ready} from "./browser.mjs";
const read=p=>JSON.parse(readFileSync(p,"utf8"));
const original=read("studio/examples/mountain-volume-columns-lab.json");
const alternative=structuredClone(original);
for(const c of alternative.cells)for(const r of c.intervals){
 r.id=r.id.replace("p3-generated-","p3-generated-qa2-");r.floor--;r.ceiling--;
}
const policyPath="/studio/forge/volume-authoring.ts";
const {approveVolumeWorldTrial:approve,volumeAuthoringKey:key,volumeStoragePrefix:prefix}=await loadForge(policyPath);
const [normal,alternate]=await Promise.all([original,alternative].map(v=>approve(JSON.stringify(v))));
assert.notEqual(normal.stamp,alternate.stamp);
const reordered=structuredClone(original);reordered.cells.reverse().forEach(c=>c.intervals.reverse());
assert.equal((await approve(JSON.stringify(reordered))).stamp,normal.stamp);
await assert.rejects(approve(null),/P3_AUTHORED_MISSING/);
await assert.rejects(approve("{"),/P3_AUTHORED_JSON/);
await assert.rejects(approve(" ".repeat(14001)),/P3_AUTHORED_SIZE/);
await assert.rejects(approve("云".repeat(5000)),/P3_AUTHORED_SIZE/);
await assert.rejects(approve(JSON.stringify({...original,purpose:"production"})),/P3_AUTHORED_CONTRACT/);
await assert.rejects(approve(JSON.stringify({...original,unapproved:true})),/P3_AUTHORED_CONTRACT/);
const alter=(mutate)=>{const next=structuredClone(original);mutate(next);return JSON.stringify(next)};
await assert.rejects(approve(alter(v=>v.cells[0].x=80)),/P3_AUTHORED_WORLD_BOX/);
await assert.rejects(approve(alter(v=>v.cells[0].intervals[0].id="windstars-base-lodge")),/P3_AUTHORED_REGION/);
await assert.rejects(approve(alter(v=>{for(const c of v.cells)for(const r of c.intervals)if(r.layer==="L-2")r.id="p3-generated-other-lower"})),/P3_AUTHORED_ID_PAIR/);
await assert.rejects(approve(alter(v=>v.cells[0].intervals[0].floor=-10)),/P3_AUTHORED_HEIGHT/);
const {compiler,assertReady}=await loadForge();
const districts=assertReady(compiler()(read("studio/examples/mountain-volume-lab.json"))),d=districts[0];
const mountRows=[];
await withBrowser(async(page,context)=>{
 async function boot(tab,contract,hideExpected=false){
  await manual(tab);
  await tab.addInitScript(({districts,d,contract,key,hideExpected})=>{
   sessionStorage.setItem("windstars.studio.trial.2",JSON.stringify({districts,id:d.id,start:d.start,volumeWorldLab:"closed-column-world-v1",hour:12,weather:0}));
   if(contract!==null)sessionStorage.setItem(key,contract);
   // Forward only the exact expected bootstrap error to warn (browser.mjs
   // otherwise treats every error as unexpected). Capture DOM failure too.
   if(hideExpected){
    const error=console.error.bind(console);
    console.error=(...args)=>args.some(a=>String(a).includes("P3_AUTHORED_MISSING"))?console.warn(...args):error(...args);
   }
  },{districts,d,contract,key,hideExpected});
  await tab.goto("/?studio=2");
 }
 for(const [i,v] of [original,alternative].entries()){
   const tab=i===0?page:await context.newPage();
   await boot(tab,JSON.stringify(v));await ready(tab);
   const data=await tab.evaluate(async ({i,key,prefix})=>{
     const {game,world,phys,scene,p,simulate}=debug;
     const y=i===0?-5:-6,z=154.5,x=115.5;
     const sample=[];
     for(const floor of [y,y-12]){
       game.warp(x,floor,z,0);
       for(let k=0;k<32;k++)simulate(1/60);
       sample.push({location:world.locate(p,0),xyz:p.toArray(),ground:phys.grounded,support:phys.surface(x,floor,z)});
     }
     const shell=scene.getObjectByName("trial/p3-closed-column-shell");
     const dedicated=Object.keys(sessionStorage).filter(k=>k.startsWith(prefix)&&k.endsWith(":windstars.save.2"));
     const {prepareVolumeWorldLab}=await import("/studio/forge/volume-world-lab.ts");
     const original=sessionStorage.getItem(key);
     const preparing=prepareVolumeWorldLab(sessionStorage);
     sessionStorage.setItem(key,original+" ");
     let mutated=false;
     try{await preparing;}catch(e){mutated=String(e).includes("P3_AUTHORED_MUTATED");}
     sessionStorage.setItem(key,original);
     return {sample,triangleCount:(shell?.geometry?.index?.count??0)/3,dedicated,mutated};
   },{i,key,prefix});
   const expected=i===0?"p3-generated-":"p3-generated-qa2-";
   assert(data.sample.every((r,k)=>r.ground&&r.location.layer===(k===0?"L-1":"L-2")&&
      r.location.region.endsWith(expected+(k===0?"upper":"lower"))&&Math.abs(r.xyz[1]-(i===0?-5:-6)+k*12)<.04));
   assert.equal(data.triangleCount,296);
   assert.deepEqual(data.dedicated,[prefix+(i===0?normal.stamp:alternate.stamp)+":windstars.save.2"]);
   assert(data.mutated);
   mountRows.push(data);
   if(i)await tab.close();
 }
 const bad=await context.newPage();await boot(bad,null,true);
 await bad.waitForFunction(()=>document.querySelector("#loading")?.textContent?.includes("P3_AUTHORED_MISSING"));
 const failed=await bad.evaluate(({prefix})=>({mounted:!!window.debug,slots:Object.keys(sessionStorage).filter(k=>k.startsWith(prefix)&&k.endsWith(":windstars.save.2"))}),{prefix});
 assert.deepEqual(failed,{mounted:false,slots:[]});
 await bad.close();
 const evidence={scope:"development-only authored verified isolated windows; no official map or save",stamps:[normal.stamp,alternate.stamp],mountRows,missingRuntimeRejected:true};
 console.log(JSON.stringify(evidence,null,2));
 if(process.argv[2])writeFileSync(process.argv[2],JSON.stringify(evidence,null,2)+"\n");
},{viewport:{width:760,height:420},isMobile:false,hasTouch:false});
