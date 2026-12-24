// Isolated fallback. Keep the P0-25 scene, solver order, CCD and first six steps.
// Append only one target object's trajectory. Do not alter any earlier receipt.
import assert from "node:assert/strict";
import {readFileSync as read} from "node:fs";
import {createHash} from "node:crypto";
import {spawnSync} from "node:child_process";
const sha=x=>createHash("sha256").update(x).digest("hex");
const file="tests/p0-bolt-contact.mjs",prior=read(file,"utf8");
assert.equal(sha(prior),"31f5e334535f807d51f0bae6f6ccad37ddeb049b85021cd9f82ae95861640f0c");
assert.equal(sha(read("tests/p0-bolt-pairs.mjs")),"7502bd4c1b506500fdfe05fcd0cdc56831961bbd41df0dc0d2aa16312419a28a");
const part=prior.slice(0,prior.indexOf("  const out={mode")).replaceAll('from "./p0-','from "./tests/p0-');
const child='import {readFileSync} from "node:fs";\n'+part+`
  const history=JSON.parse(readFileSync(process.argv[3]));
  const {body,obj,entry}=probes[3];assert.equal(entry.s,454.18607744181537);
  assert.deepEqual(history.actors[3],entry);
  const seq=entry.frames.map(f=>[f.step,...f.p,...f.q,...f.v,...f.a,null,null,null,null]);
  const mag=a=>Math.hypot(...a),dt=w.timestep;
  for(let k=7;k<=360;k++){
   w.step();
   const st=canvas.__p0SealedRead();assert(!st.fallback&&st.steps===k&&st.buffers.every(Boolean));
   let low=null,normalY=0,impulse=0;
   w.narrowPhase.contactPairsWith(obj.handle,h=>{
    const other=w.colliders.get(h);
    if(other.parent()||other.isSensor()||!other.isEnabled())return;
    w.narrowPhase.contactPair(obj.handle,h,m=>{
     for(let i=0;i<m.numContacts();i++){
      const d=m.contactDist(i);
      low=low===null?d:Math.min(low,d);
      if(d<=prediction){normalY=Math.max(normalY,Math.abs(m.normal().y));impulse+=m.contactImpulse(i)}
     }
    });
   });
   const p=xyz(body.translation()),q=q4(body.rotation()),vlin=xyz(body.linvel()),spin=xyz(body.angvel());
   seq.push([k,...p,...q,...vlin,...spin,+body.isSleeping(),low,normalY,impulse]);
   assert([...p,...q,...vlin,...spin].every(Number.isFinite));
   if(p[1]<entry.origin[1]-2||mag(vlin)>10)break;
  }
  const st=canvas.__p0SealedRead(),maskCounts=[...new Set(stats.map(r=>r[1]))];
  const target=body.translation(),floor=w.castRayAndGetNormal(new R.Ray(target,{x:0,y:-1,z:0}),2,true,undefined,undefined,obj,undefined,c=>c.isEnabled()&&!c.isSensor()&&!c.parent());
  const output={mode,s:entry.s,dt,mass:entry.mass,ccd:entry.ccd,source6:sha(JSON.stringify(entry)),stock:all.length,
   maskCounts,publicActive:st.active,fallback:st.fallback,buffers:st.buffers,solver:canvas.__p0SolverRead(),
   floor:floor?{belowM:floor.timeOfImpact,normal:xyz(floor.normal),kind:label(floor.collider.handle)}:null,
   columns:"step,xyz,quat xyzw,linear xyz,angular xyz,sleep,min contact distance,max abs normal.y,normal impulse",seq};
  put("27-crate-"+mode,output);
  console.log(mode,seq.length,maskCounts,seq.at(-1),output.floor);
  w.free();
 }finally{await v.close()}
}
await focus(process.argv[2]);`;
for(const mode of ["base","mask"]){
 const path=process.argv[2]+"/"+mode+"-touch.json";
 assert.equal(sha(read(path)),mode==="base"?"7cc0e4b2390e244daa485048b37417f389bb4d3d307fc8f2ce85e21c7b069249":"4d86a4eba5449c3bc49ce4d7834a8018ccb68633274e37fda2366444c9b3b0df");
 const run=spawnSync(process.execPath,["--input-type=module","-",mode,path],{input:child,stdio:["pipe","inherit","inherit"]});
 if(run.error)throw run.error;
 assert.equal(run.status,0);
 const rows=JSON.parse(read("checks/p0/27-crate-"+mode+".json")).seq;
 if(rows.length<360)break;
}
