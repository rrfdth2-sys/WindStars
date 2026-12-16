/** Only launch/storage bindings for the existing U01 village journey.
 * No actor or rail controls, no test launch URL or modifications to game bytes.
 */
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { readFileSync as read } from "node:fs";
import { join } from "node:path";
import { readBadging } from "../android/r01/policy.mjs";

const digest=b=>createHash("sha256").update(b).digest("hex");
const root="windstars.save.2", mirror="wind-stars-v1", before="windstars.backup.pre2",
      backup="windstars.backup.import", guide="windstars.wayfinding.1", prefix="windstars.u01-copy-v2.";
export const persistentSlot=prefix+root;
export const observerPath="fixture-observer.html";
const origin="https://appassets.androidplatform.net", entry=origin+"/index.html";
const witness=async p=>p.evaluate(()=>Object.fromEntries(Object.entries(localStorage)));
const hashSlots=rows=>Object.fromEntries(Object.entries(rows).map(([k,v])=>[k,digest(v)]));
const official=(rows,slotPrefix=prefix)=>Object.fromEntries(Object.entries(rows).filter(([k])=>!k.startsWith(slotPrefix)));

export function readJourneyArchives(oldFile,newFile,{lakeShort=false}={}){
  const audit=read("checks/u01/android-v2-archive-web.json");
  assert.equal(digest(audit),"a6d6f42a57df9ecb239fa820f7918fbe10eabe32259b9f87883e24abd8f6d96e");
  const receipt=JSON.parse(audit).postPackageWeb;
  assert.equal(receipt.entry??receipt.settings.entry,entry);
  assert(receipt.release==="HOLD"&&receipt.android==="NOT RUN");
  const manifest=read("checks/u01/android-v2-local-unsigned.json");
  assert.equal(digest(manifest),receipt.postPackage.receiptSha256);
  const inspection=JSON.parse(manifest);
  assert(inspection.release==="HOLD"&&!inspection.readyForUser&&inspection.package.signature.startsWith("ABSENT"));
  const aapt=join(process.env.BUILD_TOOLS_DIR,"aapt2");
  assert.equal(digest(read(aapt)),inspection.sdk.tools.aapt2);
  const unpack=(f,hash,web,versionCode)=>{
    assert.equal(digest(read(f)),hash);
    const args={maxBuffer:32*1024*1024};
    const names=execFileSync("unzip",["-Z1",f],args).toString().trim().split("\n").filter(k=>k.startsWith("assets/")).sort();
    const files=new Map(), inventory=[];
    const badge=readBadging(execFileSync(aapt,["dump","badging",f],{encoding:"utf8"}));
    assert.deepEqual(badge,{...inspection.manifest,versionCode});
    for(const name of names){
      assert(/^assets\/[a-zA-Z0-9._/-]+$/.test(name)&&!name.includes(".."));
      const bytes=execFileSync("unzip",["-p",f,name],args), path=name.slice(7);
      assert(!files.has(path));
      files.set(path,bytes);inventory.push({name:path,bytes:bytes.length,sha256:digest(bytes)});
    }
    assert.deepEqual({files:files.size,bytes:inventory.reduce((s,k)=>s+k.bytes,0),sha256:digest(JSON.stringify(inventory))},web);
    return {files,inventory,web,metadata:{versionName:badge.versionName,versionCode}};
  };
  const from=unpack(oldFile,receipt.packages[0],receipt.web.b25,25);
  const actual=lakeShort?read("checks/u01/g-lake-android-unsigned-inspection.json"):null;
  if(actual)assert.equal(digest(actual),"58e6b39337fc9105d99e384600081fd583808eb09e85dbd6cbc51f7b9207cdf7");
  const lake=actual?JSON.parse(actual):null;
  if(lake){
    assert.equal(lake.source,"30ebb373ca775147a649e6ec15d2fa75a543a5d5");
    assert.equal(lake.parents.B25,receipt.packages[0]);
    assert.equal(lake.release,"HOLD");assert.equal(lake.android,"NOT RUN");
    assert(!lake.readyForUser&&lake.package.signing.startsWith("ABSENT"));
    assert.deepEqual(lake.manifest,inspection.manifest);
    assert.equal(lake.sdk.tools.aapt2,inspection.sdk.tools.aapt2);
  }
  const newHash=lake?.package.sha256??receipt.postPackage.archive.sha256;
  const to=unpack(newFile,newHash,lake?.containedWeb??receipt.web.trial,26);
  const copyPrefix=lake?"windstars.u01-g-copy-v2.":prefix;
  return {from,to,origin,entry,copyPrefix,persistentSlot:copyPrefix+root,proof:{source:digest(read(new URL(import.meta.url))),
    earlierProfile:digest(audit),...(actual?{currentPackageInspection:digest(actual)}:{}),packages:[receipt.packages[0],newHash],web:[from.web,to.web],
    method:"B25 signed payload saves a synthetic native slot, entire process closes, independent unsigned B26 archive opens at unchanged WebView origin. Version metadata simulated from actual aapt2 badging. No OS installation."}};
}

export async function savedOnB25(archives,profile,seed,nativeSession,deviceScaleFactor,ready){
  const old=await nativeSession(profile,archives.from.files,archives.from.metadata,{deviceScaleFactor});
  try{
    const p=old.p;
    await p.goto(origin+"/"+observerPath);
    assert.deepEqual(await witness(p),{});
    const data={
      worldId:"windstars",saveSchemaVersion:2,unlocked:["windstars.base.site.meadow","windstars.base.site.mirror","windstars.base.site.jade"],
      stars:["windstars.base.star.006","windstars.base.star.021"],quests:[],items:[],visits:[],enabled:[],
      clock:{hour:10.5,elapsed:109,seed:73491,mode:0,wet:0,snow:0,flow:false},
      prefs:{quality:0,volume:0,fps:0,adaptive:false,shake:true,blur:false,flash:false},position:seed
    };
    const slots={[root]:JSON.stringify(data),[mirror]:JSON.stringify({open:[0,1,6],found:[5,20]}),
      [before]:JSON.stringify({open:[0],found:[]}),[backup]:JSON.stringify({...data,stars:[]}),[guide]:JSON.stringify({target:null,signs:true})};
    await p.evaluate(s=>{for(const [k,v] of Object.entries(s))localStorage.setItem(k,v);},slots);
    const audit=await old.ctx.newPage();await audit.goto(origin+"/"+observerPath);await p.bringToFront();
    await p.goto(entry,{waitUntil:"domcontentloaded"});await ready(p);
    await p.tap("#settings");
    await p.waitForFunction(()=>document.querySelector("#installed-build")?.textContent==="版本 0.4.0 · B25");
    assert(await p.locator("#shake").isChecked());await p.tap("#shake");
    await p.tap("#close");await p.waitForFunction(()=>!document.querySelector("dialog").open);
    await p.waitForFunction(k=>JSON.parse(localStorage.getItem(k)).prefs.shake===false,root);
    await p.close();
    const state=await witness(audit),slot=JSON.parse(state[root]);
    assert.notEqual(state[root],slots[root]);
    assert.equal(slot.position.region,seed.region);
    assert(Math.hypot(...seed.xyz.map((n,i)=>slot.position.xyz[i]-n))<.05);
    assert.equal(slot.prefs.shake,false);assert.deepEqual(slot.stars,data.stars);
    assert(!state[archives.persistentSlot]&&old.metadataReads()>0);
    assert.deepEqual(old.faults,[]);
    return {state,slot};
  }finally{await old.ctx.close();}
}

export async function watchCopy(session,old,phase,copyPrefix=prefix){
 const {p,ctx}=session;
 const copySlot=copyPrefix+root;
 const audit=await ctx.newPage();
 await audit.goto(origin+"/"+observerPath);await p.bringToFront();
 assert.deepEqual(await witness(audit),old.state);
 phase.originWitness=hashSlots(old.state);
 await audit.evaluate(k=>{
   window.observed={keys:[],first:null};
   window.addEventListener("storage",e=>{
     if(e.storageArea!==localStorage)return;
     const a=window.observed;a.keys.push(e.key);
     if(e.key===k&&a.first===null)a.first=e.newValue;
   });
 },copySlot);
 let visits=0;p.on("framenavigated",f=>{if(f===p.mainFrame())visits++;});
 return async()=>{
    await p.close(); // include the real pagehide save
    const state=await witness(audit),a=await audit.evaluate(()=>window.observed);
    assert.deepEqual(official(state,copyPrefix),old.state);
    assert.equal(a.first,old.state[root]);assert.equal(visits,1);
    assert(a.keys.length>0&&a.keys.every(k=>[copySlot,copyPrefix+mirror,copyPrefix+"wayfinding.1"].includes(k)));
    assert.equal(state[copyPrefix+backup],undefined,"unexpected in-session import");
    const final=JSON.parse(state[copySlot]);assert.deepEqual(final.stars,old.slot.stars);
    assert.equal(final.position.region,old.slot.position.region);
    const shift=Math.hypot(...phase.end.xyz.map((n,i)=>n-final.position.xyz[i]));
    assert(shift<.05);
    return {firstCopyExact:true,navigations:visits,enteredViaSaveImport:false,observedIncludingPagehide:true,
      approvedWrites:Array.from(new Set(a.keys)),writeCount:a.keys.length,
      originalSlotHashes:hashSlots(official(state,copyPrefix)),finalPrivateSHA:digest(state[copySlot]),lastSaveOffsetM:shift};
 };
}
