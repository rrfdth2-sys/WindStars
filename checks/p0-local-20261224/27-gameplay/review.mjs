// Offline functional acceptance. Historical 24/25/26 grades stay untouched.
import {readFileSync as read,writeFileSync as write} from "node:fs";
import {createHash} from "node:crypto";
import {isDeepStrictEqual as eq} from "node:util";
import assert from "node:assert/strict";
import {dirname,join} from "node:path";
import {fileURLToPath} from "node:url";
const dir=dirname(fileURLToPath(import.meta.url)),old=process.env.P0_ARCHIVE??join(dir,"../24-forge100");
const sha=x=>createHash("sha256").update(x).digest("hex"),get=(name,where=dir)=>JSON.parse(read(join(where,name+".json")));
const pins=get("manifest");
for(const [file,h] of Object.entries(pins.files))assert.equal(sha(read(join(dir,file))),h,file);
for(const [file,h] of Object.entries(pins.previous))assert.equal(sha(read(join(old,file))),h,file);
const ref=read(process.env.P0_PROBES??join(dir,"../22-dock/a21-probes.json"));
assert.equal(sha(ref),"61a32fc40e7f699b23aa0d832b34ccaf4b5528748c615cec5bf3bc4b2fd21f82");
const a=get("solid"),b=get("bend"),x=get("crate-base"),y=get("crate-mask");
const [s,t]=get("entry",old).rows,probes=get("probes",old),receipt=get("entry-review",old);
const grade=ok=>ok?"PASS":"HOLD";
const restore=row=>{const data=JSON.parse(ref).map(r=>r.hit);
 for(const {i,hit} of row.probeDiff)data[i]=hit;
 const src=JSON.parse(ref);src.forEach((r,i)=>r.hit=data[i]);assert.equal(sha(JSON.stringify(src)),row.probeHash);
 return data;};
const p=restore(s),q=restore(t),actual=h=>h?[h.owner,h.toi,h.normal]:null;
const delta=(r,u)=>Math.hypot(...r.map((v,k)=>v-u[k]));
const walk=(z,i)=>{const rows=z.rows,base=a.walk[i].rows;
 const stats={s:z.s,offset:z.x,steps:rows.length,grounded:rows.filter(r=>r[0]).length,wall:rows.filter(r=>r[1]).length,
  overlaps:rows.filter(r=>r[4]).length,forwardM:rows.at(-1)[2],canStand:z.canStand,
  maxDifferenceM:Math.max(...rows.map((r,j)=>delta(r.slice(5),base[j].slice(5))))};
 return {...stats,pass:stats.grounded===40&&stats.steps===40&&!stats.wall&&!stats.overlaps&&stats.forwardM>1&&stats.canStand&&z.state.buffers.every(Boolean)&&!z.state.fallback}};
const cart=d=>({s:d.s,mark:d.mark,order:d.order,brakeS:d.braking?.[1],stoppedAt:d.final[1],peak:d.peak,
 pass:!!d.braking&&d.braking[2]>0&&d.deny&&d.final[2]===0&&d.final[3]===d.order.toUpperCase()&&d.final[4]===null&&d.final[1]>=d.mark&&!d.interventions});
const verdict=z=>({walk:z.walk.map(walk),cart:z.drives.map(cart),support:z.stats,activeEnd:z.finish.active,steps:z.finish.steps});
const A=verdict(a),B=verdict(b);
const gates={
 shell:grade(b.shell.boxes===1948&&b.shell.meshes===47&&b.shell.triangles===23376&&!b.shell.openEdges&&!b.shell.inverted),
 walking:grade([A,B].every(u=>u.walk.length===3&&u.walk.every(w=>w.pass)&&u.steps===120)),
 bogiesAndClearance:grade([A,B].every(u=>!u.support.failures.length&&u.support.wheel>0&&u.support.sweeps>0&&u.support.sweeps===u.support.overlaps&&u.support.maxError<=.024&&u.support.minNormal>=.92)),
 brakes:grade([A,B].every(u=>u.cart.length===3&&u.cart.every(c=>c.pass))),
 buffers:grade([a,b].every(u=>u.finish.buffers.every(Boolean)&&!u.finish.fallback&&u.dt===Math.fround(1/60))),
 priorEntry:grade(receipt.rows.every(r=>["entry","full","physics","oldKeys","control"].every(k=>r.gates[k]==="PASS"))&&receipt.gates.motionWithoutHandles==="PASS"&&receipt.gates.edges==="PASS"),
 rayFunction:grade(p.length===81&&p.every((r,i)=>eq(actual(r),actual(q[i])))),
 oldFloors:grade(probes.floors.n===4044&&!probes.floors.missing.some(Boolean)&&probes.wheel&&probes.civil),
 appearance:grade(receipt.gates.assets==="PASS"&&a.visualParts===52211&&b.visualParts===52211&&get("base",old).visualHash===get("trial",old).visualHash)};
const normalize=v=>v.map(n=>n/Math.hypot(...v));
const dot=(l,r)=>l.reduce((n,d,i)=>n+d*r[i],0);
function corner(row,i){
 const [x,y,z,w]=normalize(row.slice(4,8)),v=[1,2,4].map(n=>(n&i)?.46:-.46),u=[x,y,z];
 const cross=[y*v[2]-z*v[1],z*v[0]-x*v[2],x*v[1]-y*v[0]];
 return v.map((n,j)=>row[1+j]+2*dot(u,v)*u[j]+(2*w*w-1)*n+2*w*cross[j]);
}
const trace=x.seq.map((r,i)=>{
 const l=y.seq[i];return [r[0],delta(r.slice(1,4),l.slice(1,4)),
  360/Math.PI*Math.acos(Math.min(1,Math.abs(dot(normalize(r.slice(4,8)),normalize(l.slice(4,8)))))),
  Math.max(...Array.from({length:8},(_,j)=>delta(corner(r,j),corner(l,j))))];
});
const peak=k=>trace.reduce((r,s)=>r[k]>s[k]?r:s);
function settle(data){
 const rows=data.seq,tail=rows.slice(-60);
 const category={firstSleepStep:rows.find(r=>r[14])?.[0]??null,asleepLast60:tail.every(r=>r[14]===1),
  stillLast60:tail.every(r=>r.slice(8,14).every(n=>n===0)),driftM:delta(tail[0].slice(1,4),tail.at(-1).slice(1,4)),
  peakSpeed:Math.max(...rows.map(r=>Math.hypot(...r.slice(8,11)))),minSignedContactAfter6:Math.min(...rows.slice(6).map(r=>r[15]??0)),
  supportedLast60:tail.every(r=>r[15]!==null&&r[16]>.92&&r[17]>0),endSignedContact:tail.at(-1)[15],endFloor:data.floor,
  stock:data.stock,temporaryMask:data.maskCounts,active:data.publicActive};
 return {...category,pass:category.asleepLast60&&category.stillLast60&&category.supportedLast60&&category.driftM===0&&data.floor?.normal[1]>.92&&data.stock===52211&&data.buffers.every(Boolean)&&!data.fallback&&data.ccd&&data.mass===5&&data.seq.length===360};
}
const base=settle(x),mask=settle(y);
const result={scope:"New isolated gameplay observations. No changes to historical grades or public service.",gates,
 sample:grade(Object.values(gates).every(k=>k==="PASS")),stock:[a.stock,b.stock],segment:[get("base",old).segment,get("trial",old).segment],
 mesh:b.shell,solid:A,bend:B,oldEntry:{samples:p.length,hit:p.filter(Boolean).length,changedHandles:p.filter((r,i)=>r?.id!==q[i]?.id).length,changedQueryOutputs:p.filter((r,i)=>!eq(actual(r),actual(q[i]))).length,internalMiss:probes.center.changed,missingFloors:probes.floors.missing,floorMaxDifferenceM:probes.floors.max.value},
 crate:{settled:grade(base.pass&&mask.pass),base,mask,columns:"step, centre metres, rotation degrees, largest corner metres",step6:trace[5],peakPosition:peak(1),peakAngle:peak(2),peakCorner:peak(3),end:trace.at(-1)},
 liveRide:"NOT RUN",platformAndBoarding:"NOT RUN",switchAndLift:"NOT RUN",deviceFPS:"NOT RUN",release:"HOLD"};
if(process.argv[2]==="--capture")write(join(dir,"report.json"),JSON.stringify(result,null,2)+"\n",{flag:"wx"});
else assert.deepEqual(get("report"),result);
console.log(result.sample,result.gates,result.crate.settled,result.crate.peakPosition,result.crate.end);
