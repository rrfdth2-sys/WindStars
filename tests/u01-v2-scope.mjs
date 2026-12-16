/** L1 only. Exercise the game SaveBook against isolated in-memory stores. */
import { build } from "esbuild";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

const mode=process.argv[2]??"";
assert(["","--g"].includes(mode)&&process.argv.length<=3);
const bundle = await build({ ...(mode?{define:{"import.meta.env.VITE_WS_U01_G":'"1"'}}:{}), entryPoints:["src/core/u01-v2-copy.ts"], bundle:true, write:false, platform:"node", format:"esm" });
const {prepareV2Copy:prepare,copyPrefix:prefix} = await import("data:text/javascript;base64,"+Buffer.from(bundle.outputFiles[0].contents).toString("base64"));
assert.equal(prefix,mode?"windstars.u01-g-copy-v2.":"windstars.u01-copy-v2.");
const url = "https://appassets.androidplatform.net/index.html";
const slot="windstars.save.2", old="wind-stars-v1", dest=prefix+slot;
const fixture = {
  worldId:"windstars",saveSchemaVersion:2,unlocked:["windstars.base.site.meadow","windstars.base.site.jade"],
  stars:["windstars.base.star.003"],quests:[],items:[],visits:[],enabled:[],
  clock:{hour:11,elapsed:75,seed:738,mode:0,wet:0,snow:0,flow:false},
  prefs:{quality:0,volume:0,fps:0,adaptive:false,shake:false,blur:false,flash:false},
  position:{region:"windstars.base.site.meadow",layer:"L0",xyz:[240,3.243,17],yaw:0}
};
const raw=JSON.stringify(fixture);
const sha=data=>createHash('sha256').update(data).digest('hex');
function store(init={},fail=null) {
  const data=new Map(Object.entries(init)), writes=[], reads=[];
  const io={
    get length(){return data.size;}, key:i=>Array.from(data.keys())[i]??null,
    getItem:k=>{reads.push(k);return data.get(k)??null;},
    setItem(k,v){assert(k.startsWith(prefix));if(fail===k)throw Error("quota");writes.push(k);data.set(k,v);},
    removeItem(){assert.fail();}, clear(){assert.fail();}
  };
  return {io,reads,writes,data};
}
const cases=[];
for (const [name,bad] of Object.entries({
  invalidJSON:"{", unsupportedWorld:{worldId:"other"},unsupportedVersion:{saveSchemaVersion:3},
  badLayer:{position:{...fixture.position,layer:"L9"}},
  hugeCoordinate:{position:{...fixture.position,xyz:[0,8192,0]}},
  nonFinite:raw.replace("3.243","1e99"),
  missingProgress:{items:undefined}, extraFields:{inventory2:[]}, duplicateIDs:{stars:[...fixture.stars,...fixture.stars]},
  unsupportedPack:{enabled:["custom.test@1.0.0"]}, oversize:"x".repeat(1024*1024+1),
  duplicateField:'{"worldId":"other",'+raw.slice(1)
})) {
  const value=typeof bad==="string"?bad:JSON.stringify({...fixture,...bad});
  const s=store({[slot]:value});
  assert.throws(()=>prepare(s.io,url), /存档保护/);
  assert.equal(s.data.get(slot),value);assert.equal(s.writes.length,0);cases.push(name);
}
for(const [name,state] of Object.entries({legacyOnly:{[old]:"{}"},backupOnly:{"windstars.backup.import":"{}"},
    damagedTarget:{[dest]:"{",[slot]:raw},orphanMirror:{[prefix+old]:"{}",[slot]:raw}})){
  const s=store(state);assert.throws(()=>prepare(s.io,url),/存档保护/);assert(!s.writes.length);
  assert.deepEqual(Object.fromEntries(s.data),state);cases.push(name);
}
for(const [name,edit] of Object.entries({
  freshSourceRace:(s)=>s.data.set(slot,"newer"),
  freshTargetRace:(s)=>s.data.set(dest,"newer"),
  notWritable:(_,args)=>args[0]=false, mountedForeignPacks:(_,args)=>args[1]=["a@1.0.0"],
  missingSpawn:(_,args)=>args[2]=null,
  fallbackLocation:(_,args)=>args[2]={...fixture.position,xyz:[0,2,5]},
  changedLayer:(_,args)=>args[2]={...fixture.position,layer:"L-1"},
  differentRegion:(_,args)=>args[2]={...fixture.position,region:"windstars.base.site.jade"},
  quota:()=>{}
})){
 const s=store({[slot]:raw},name==="quota"?dest:null), phase=prepare(s.io,url);
 assert(!s.writes.length);const args=[true,[],structuredClone(fixture.position)];edit(s,args);
 const before=Array.from(s.data);assert.throws(()=>phase.confirm(...args),/存档保护/);
 assert(!s.writes.length);assert.deepEqual(Array.from(s.data),before);cases.push(name);
}
{
 const s=store({[slot]:raw});assert.throws(()=>prepare(s.io,url+"?enable=1"),/存档保护/);
 assert(!s.reads.length&&!s.writes.length);cases.push("urlCannotEnable");
}
{
 const s=store();const phase=prepare(s.io,url);assert(!s.writes.length);
 phase.confirm(true,[],null);assert(phase.book.persist());
 assert(s.data.has(dest)&&s.data.has(prefix+old));assert(!s.data.has(slot)&&!s.data.has(old));cases.push("blankPrivateOnly");
}
{
 const s=store({[slot]:raw,[old]:"legacy"});const phase=prepare(s.io,url);
 assert(!s.writes.length);phase.confirm(true,[],fixture.position);assert.equal(s.data.get(dest),raw);
 assert.throws(()=>phase.confirm(true,[],fixture.position),/存档保护/);
 assert.deepEqual(phase.book.data,fixture);phase.book.data.prefs.volume=0.6;
 assert(phase.book.persist()); assert.equal(s.data.get(slot),raw);assert.equal(s.data.get(old),"legacy");
 s.reads.length=0;const resume=prepare(s.io,url);resume.confirm(true,[],fixture.position);
 assert.equal(resume.book.data.prefs.volume,0.6);assert(!s.reads.includes(slot));
 s.data.set(dest,"other writer");assert.equal(resume.book.persist(),false);assert.equal(s.data.get(dest),"other writer");
 cases.push("exactCopyAfterRestore","privateProgressWins","newerWriterWins");
}
console.log(JSON.stringify({scope:"L1 in-memory only",schema:1,status:"PASS",...(mode?{candidatePrefix:prefix}:{}),cases,inputs:Object.fromEntries(["src/core/u01-v2-copy.ts","src/core/save.ts","src/core/m02-save-scope.ts","src/core/protocol.ts","tests/u01-v2-scope.mjs"].map(path=>[path,sha(readFileSync(path))]))},null,2));
