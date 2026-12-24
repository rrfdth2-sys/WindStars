// Static contact check at the three recorded poses. No additional world steps.
import {open,V} from "./p0-100-lib.mjs";
import {readFileSync as read} from "node:fs";
import assert from "node:assert/strict";
process.env.NODE_ENV="production";globalThis.location=new URL("https://appassets.androidplatform.net/index.html");
const {v,R,chain,track}=await open(true,true);
try{
 const [a,b]=["bend","west"].map(m=>JSON.parse(read("checks/p0/28-"+m+".json")).walk[0].rows.slice(0,3));
 const parts=track(chain.line).filter(r=>r.s>=457&&r.s<=462),cuboid=new R.Capsule(.56,.3),identity={x:0,y:0,z:0,w:1};
 const proof=b.map((q,j)=>{
  assert.deepEqual(q.slice(5),a[j].slice(5));
  const eye=new V(q[5],q[6]+.86,q[7]),near=[];
  for(const part of parts){
   if(!["sleeper","head"].includes(part.role))continue;
   const other=new R.Cuboid(...part.size.map(x=>x/2));
   const x=cuboid.contactShape(eye,identity,other,part.position,part.rotation,.10);
   if(x)near.push({s:part.s,role:part.role,gap:x.distance});
  }
  return {step:j+1,overlap:q[4],nearestUnmodified:near.sort((p,q)=>p.gap-q.gap).at(0)};
 });
 console.log(JSON.stringify(proof));
}finally{await v.close()}
