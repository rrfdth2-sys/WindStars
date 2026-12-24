// Test the exact emitted save-copy implementation. DOM and storage are local
// test adapters only. Avoid WebGL initialization, real user data and networking.
import fs from "node:fs";
import assert from "node:assert/strict";
import {registerHooks} from "node:module";
import {resolve} from "node:path";
import {pathToFileURL} from "node:url";
import {createHash} from "node:crypto";
const d="checks/m02/local-m02-train-ux-20261224/",build=JSON.parse(fs.readFileSync(d+"25-build.json"));
const main=pathToFileURL(resolve("Unified-Core-7ee4e10-M02/evidence/web-core",build.artifacts[0])).href;
const sha=x=>createHash("sha256").update(x).digest("hex");
let omitted=0,chunk;
const hook=registerHooks({load(url,ctx,next){
 const r=next(url,ctx);if(url!==main)return r;
 const s=Buffer.from(r.source).toString("utf8");chunk=sha(s);
 const marker=s.indexOf("仅允许离线候选入口");
 const match=s.slice(0,marker).match(/function ([\w$]+)\([\w$]+,[\w$]+\)\{[\w$]+\([\w$]+==="https:\/\/appassets.androidplatform.net\/index.html","$/);
 const boot=/\b[\w$]+\(\)\.catch\([\w$]+\);(?=export\{)/g;
 assert(marker>0&&match&&s.match(boot)?.length===1);
 omitted++;return {...r,source:s.replace(boot,"")+"\nexport {"+match[1]+" as fromV2};"};
}});
class Node extends EventTarget{
 relList={supports:k=>k==="modulepreload"};style={};dataset={};classList={add(){}};
 getContext(){return {fillRect(){},createRadialGradient:()=>({addColorStop(){}})}}
}
const href="https://appassets.androidplatform.net/index.html",slot="windstars.save.2",prefix="windstars.u01-g-m02-unified-copy-v2.",dest=prefix+slot;
const memory=(m,fail=false)=>({get length(){return m.size},key:i=>[...m.keys()][i]??null,getItem:k=>m.get(k)??null,
 setItem(k,v){assert(k.startsWith(prefix));if(fail)throw Error("synthetic quota");m.set(k,String(v))},
 removeItem(k){assert(k.startsWith(prefix));m.delete(k);},clear(){throw Error("Unexpected clear")}});
globalThis.window=new EventTarget();globalThis.location=new URL(href);
globalThis.document=Object.assign(new Node(),{body:new Node(),head:new Node(),baseURI:href,createElement:()=>new Node(),getElementById:()=>new Node(),getElementsByTagName:()=>[]});
globalThis.sessionStorage=memory(new Map());globalThis.localStorage=memory(new Map());
globalThis.fetch=()=>{throw Error("no network")};
globalThis.Path2D=class{moveTo(){}lineTo(){}closePath(){}};
const {fromV2}=await import(main);hook.deregister();assert.equal(omitted,1);
const seed=new Map();const empty=fromV2(memory(seed),href);assert.equal(seed.size,0);
empty.confirm(true,[],null);assert.deepEqual([...seed.keys()],[dest]);
const payload=JSON.parse(seed.get(dest)),at={region:"windstars.base.meadow",layer:"L0",xyz:[8,4,3],yaw:.2};
payload.position=at;
const raw=JSON.stringify(payload),original=new Map([["wind-stars-v1","legacy"],[slot,raw],["windstars.backup.pre2","pre2"],
 ["windstars.backup.import","import"],["windstars.u01-g-copy-v2."+slot,"G"],["windstars.u01-g-ridge-link-copy-v2."+slot,"ridge"],
 ["windstars.u01-g-ridge-tide-shaft-copy-v2."+slot,"shaft"],["windstars.m02-unified-yard.park.v1","yard"]]);
const disk=new Map(original),store=memory(disk),first=fromV2(store,href);
assert.deepEqual(disk,original);
first.confirm(true,[],{...at,xyz:[8.25,4,3]});assert.equal(disk.get(dest),raw);
first.book.data.clock.hour=first.book.data.clock.hour===9?10:9;assert(first.book.persist());const saved=disk.get(dest);assert.notEqual(saved,raw);
const restored=fromV2(store,href);assert.equal(restored.book.data.clock.hour,first.book.data.clock.hour);
restored.confirm(true,[],at);assert.equal(disk.get(dest),saved);const mirror=prefix+"wind-stars-v1";
assert.deepEqual([...disk.keys()].filter(k=>!original.has(k)),[dest,mirror]);
assert(Array.isArray(JSON.parse(disk.get(mirror)).open));
assert.deepEqual(new Map([...disk].filter(([k])=>k!==dest&&k!==mirror)),original);
const refusals=[];
function deny(id,reason,fn){
 const fresh=new Map(original);let expected=new Map(fresh);
 assert.throws(()=>fn(fresh,()=>expected=new Map(fresh)),reason);assert.deepEqual(fresh,expected,id);refusals.push(id);
}
deny("bad origin",/仅允许离线候选入口/,m=>fromV2(memory(m),"about:blank"));
deny("position moved 0.251 m",/落脚点与旧进度不一致/,m=>fromV2(memory(m),href).confirm(true,[],{...at,xyz:[8.251,4,3]}));
deny("layer",/落脚点与旧进度不一致/,m=>fromV2(memory(m),href).confirm(true,[],{...at,layer:"L-1"}));
deny("read only",/候选存储不可写/,m=>fromV2(memory(m),href).confirm(false,[],at));
deny("storage failure",/体验副本不能保存/,m=>fromV2(memory(m,true),href).confirm(true,[],at));
deny("source changed",/加载期间进度已变更/,(m,reset)=>{const t=fromV2(memory(m),href);m.set(slot,raw+" ");reset();t.confirm(true,[],at)});
deny("partial destination",/候选槽记录不完整/,(m,reset)=>{m.set(prefix+"fragment","1");reset();fromV2(memory(m),href)});
deny("legacy alone",/只有旧版或备份记录/,(m,reset)=>{m.delete(slot);reset();fromV2(memory(m),href)});
deny("malformed v2",/v2 格式或内容无效/,(m,reset)=>{m.set(slot,"{");reset();fromV2(memory(m),href)});
deny("unknown property",/v2 数据不能无损读取/,(m,reset)=>{m.set(slot,JSON.stringify({...payload,unknown:true}));reset();fromV2(memory(m),href)});
const data={status:"PASS",node:process.version,candidate:build.inventory,entry:build.artifacts[0],entrySHA256:chunk,omittedWebGLBoot:omitted,
 syntheticSourceKeys:original.size,unchangedSourceKeys:true,noEarlyWrite:true,copyOnly:true,copyReload:true,isolatedLegacyMirror:true,allowedPositionDeltaM:.25,refusals,
 scope:"Original compiled prepareV2Copy + SaveBook, memory-only fixtures. No real user saves or browser."};
const receipt=d+"26-save.json";
if(!fs.existsSync(receipt))fs.writeFileSync(receipt,JSON.stringify(data,null,2)+"\n",{flag:"wx"});
else assert.deepEqual(JSON.parse(fs.readFileSync(receipt)),data);
console.log(data.status,data.refusals.length,data.unchangedSourceKeys);