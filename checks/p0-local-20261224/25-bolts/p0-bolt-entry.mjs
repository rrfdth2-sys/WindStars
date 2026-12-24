// One read-only control from the real P0-23 entry. No bolt mask, no mesh pilot.
// Reuse the SHA-pinned 72-step diagnostic WITHOUT a second game or scene warp.
import fs from "node:fs";
import {createHash} from "node:crypto";
import assert from "node:assert/strict";
import {spawnSync} from "node:child_process";
const read=f=>fs.readFileSync(f,"utf8"),hash=s=>createHash("sha256").update(s).digest("hex");
const replace=(s,a,b)=>{assert.equal(s.split(a).length,2,a);return s.replace(a,()=>b)};
let s=read("tests/p0-100-entry.mjs");
assert.equal(hash(s),"1bfdf4318a7920750c0c212dc8342ed8f17577810b08a02f25507e52fd8e3abc");
const {pairs}=JSON.parse(read("checks/p0/25-private.json"));
assert.equal(hash(JSON.stringify(pairs)),"fa20d3164c71eb9dafb1b60c65dcf6305654c95b81424ceb7f25b7e049abd51f");
function observe(w,owned,rows){
 const source=c=>globalThis.__p21Owners.get(c)??"unattributed";
 const list=rows.map(([i,j,same])=>[w.colliders.get(owned[i]),w.colliders.get(owned[j]),same]);
 const sizes=(c,x,y,z)=>{const h=c.halfExtents();return h.x===Math.fround(x)&&h.y===Math.fround(y)&&h.z===Math.fround(z)};
 const check=([c,p])=>c?.isValid()&&p?.isValid()&&c!==p&&!c.parent()&&!p.parent()&&!c.isSensor()&&!p.isSensor()&&
   sizes(c,.018,.013,.018)&&sizes(p,.085,.014,.11)&&source(c)===source(p)&&c.collisionGroups()===p.collisionGroups()&&c.solverGroups()===p.solverGroups();
 globalThis.__p25Read=()=>({owned:owned.length,unique:new Set(owned).size,
   bolt:new Set(list.map(([c])=>c.handle)).size,plate:new Set(list.map(([,p])=>p.handle)).size,
   sources:[...new Set(list.flatMap(([c,p])=>[source(c),source(p)]))],verified:list.filter(check).length,
   activeBolts:list.filter(([c])=>c.isEnabled()).length,
   activePlates:new Set(list.filter(([,p])=>p.isEnabled()).map(([,p])=>p.handle)).size,
   maskable:list.filter(([c,p,same])=>same&&c.isEnabled()&&p.isEnabled()).length});
}
const anchor="registerSealedCells(phys.world,owned,[...s.buffers]);";
const instrument=anchor+"("+observe.toString()+")(phys.world,owned,"+JSON.stringify(pairs.map(([i,j,s,same])=>[i,j,same]))+");";
const inject='    if(file==="src/cartography/m02-forge-co-install-recovery.local.ts")s=edit(s,'+JSON.stringify(anchor)+','+JSON.stringify(instrument)+');\n';
s=replace(s,"let build=load",[
 'audit=edit(audit,\'    if(file==="src/physics.ts"){\','+JSON.stringify(inject)+'+\'    if(file==="src/physics.ts"){\');',
 'audit=edit(audit,"data.end={sealed:","data.end={bolts:globalThis.__p25Read(),sealed:");',
 "let build=load"].join("\n"));
s=s.replaceAll("north24-paired","bolt25-observer").replaceAll("north24-","bolt25-").replaceAll("24-forge-build.json","25-build.json")
 .replace('[["a23",false],["b24",true]]','[["a23",false]]').replace('["a23","b24"]','["a23"]');
s=replace(s,"let web=load",'build=edit(build,"assert.equal(reports[0].assets,reports[1].assets);","assert.equal(reports.length,1);");\nlet web=load');
const run=spawnSync(process.execPath,["--input-type=module","-",process.argv[2]],{input:s,stdio:["pipe","inherit","inherit"]});
if(run.error)throw run.error;
process.exitCode=run.status??1;
