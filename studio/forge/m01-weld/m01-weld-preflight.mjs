import {createHash} from "node:crypto";
export const stockPins=Object.freeze({
 wall:"a481fe99e3b0453fba0562ce6249d571fec0d4ff3d21fbebd3a788b2d141dd85",
 bypass:"dc9fdd1754565a1416816d9a7024a2a1fd0ef877d501d6be4ceecfe8750d506e",
 district:"2e20a3ca2722d9977140f4a545c9545a0dbba4fd75f335b3deba03537830df2d",
});
export const gate=Object.freeze({minRockMm:6500,maxGradePermille:220,maxFloorErrorMm:50});
const regions=["windstars.base.network.ore-line","windstars.base.selenite","windstars.base.site.silver"];
const reservationBounds={x0:-137000,x1:-131000,z0:-88000,z1:-70000};
const hash=s=>createHash("sha256").update(s).digest("hex");
const keys=(o,allowed)=>!!o&&typeof o==="object"&&!Array.isArray(o)&&Object.keys(o).sort().join(",")===[...allowed].sort().join(",");
const sha=s=>typeof s==="string"&&/^[a-f0-9]{64}$/.test(s)&&!/^(.)\1{63}$/.test(s);
const mm=x=>Number.isSafeInteger(x)&&Math.abs(x)<=250000;
function require(ok,code){if(!ok)throw Error("M01_WELD_"+code);}
export function inspectM01StockEvidence(wallRaw,bypassRaw){
 require(typeof wallRaw==="string"&&typeof bypassRaw==="string"&&
  wallRaw.length<=250000&&bypassRaw.length<=250000&&hash(wallRaw)===stockPins.wall&&hash(bypassRaw)===stockPins.bypass,"SOURCE_HASH");
 const wall=JSON.parse(wallRaw), bypass=JSON.parse(bypassRaw);
 const hits=wall.rays.filter(r=>r.hit);
 require(wall.districtSha===stockPins.district&&hits.length===12&&hits.every(r=>
  r.hit.owner?.length===1&&r.hit.owner[0].name==="network/geology"&&r.hit.owner[0].triangles===32046&&r.hit.owner[0].vertices===35789),"OWNER");
 const profile=wall.profile, centre=profile.filter(p=>p.x===-134&&p.z>=-88&&p.z<=-70);
 const stockIds=[...new Set(profile.map(p=>p.region))].sort();
 require(stockIds.join()===regions.join()&&profile.length===50&&bypass.samples.length===60,"SNAPSHOT");
 return {mode:"READ_ONLY",status:"HOLD",owner:{name:"network/geology",vertices:35789,triangles:32046},
  profilePoints:profile.length,nonStandable:profile.filter(p=>p.stand!==true).length,
  centreNoFloorOrRoof:centre.filter(p=>p.floor==null||p.roof==null).map(p=>p.z),
  comparedBypassSamples:bypass.samples.length,regions:stockIds,sourcePins:{...stockPins},
  gates:gate,reservation:"ABSENT",actualWeld:"NOT RUN",compileAllowed:false};
}
function touch(a,b,c,d){
 const cross=(p,q,r)=>(q[0]-p[0])*(r[1]-p[1])-(q[1]-p[1])*(r[0]-p[0]);
 const inBox=(p,q,r)=>r[0]>=Math.min(p[0],q[0])&&r[0]<=Math.max(p[0],q[0])&&r[1]>=Math.min(p[1],q[1])&&r[1]<=Math.max(p[1],q[1]);
 const x=cross(a,b,c),y=cross(a,b,d),z=cross(c,d,a),w=cross(c,d,b);
 return (x===0&&inBox(a,b,c))||(y===0&&inBox(a,b,d))||(z===0&&inBox(c,d,a))||(w===0&&inBox(c,d,b))||
  ((x>0)!==(y>0)&&(z>0)!==(w>0)&&x!==0&&y!==0&&z!==0&&w!==0);
}
function loop2(loop,ringZ,b){
 require(Array.isArray(loop)&&loop.length>=3&&loop.length<=256,"EDGE_LOOP");
 require(loop.every(p=>Array.isArray(p)&&p.length===3&&p.every(mm)&&p[2]===ringZ&&
  p[0]>=b.x0&&p[0]<=b.x1&&p[1]>=b.y0&&p[1]<=b.y1),"EDGE_BOX");
 require(new Set(loop.map(p=>p.join())).size===loop.length,"EDGE_REPEAT");
 const coords=loop.map(p=>p.slice(0,2)), n=coords.length;
 let area=0;
 for(let i=0;i<n;i++){
  const j=(i+1)%n;area+=coords[i][0]*coords[j][1]-coords[j][0]*coords[i][1];
  for(let k=i+1;k<n;k++){
   const l=(k+1)%n;if(i===k||j===k||l===i)continue;
   require(!touch(coords[i],coords[j],coords[k],coords[l]),"EDGE_SELF_INTERSECTION");
  }
 }
 require(area!==0,"EDGE_AREA");
 return loop.map(p=>p.join());
}
function boundary(r,b){
 require(keys(r,["atZ","outsideLoop","insertLoop"])&&mm(r.atZ)&&r.atZ>=b.z0&&r.atZ<=b.z1,"EDGE_PLANE");
 const a=loop2(r.outsideLoop,r.atZ,b),c=loop2(r.insertLoop,r.atZ,b);
 require(a.length===c.length,"WELD_EDGE_COUNT");
 const at=c.indexOf(a[0]);
 require(at>=0&&a.every((p,i)=>p===c[(at-i+c.length)%c.length]),"WELD_OPEN_OR_WINDING");
}
const proofPair=(o,before,after)=>sha(o[before])&&o[before]===o[after];
export function preflightDisposableWeld(doc){
 require(keys(doc,["schema","mode","source","scope","reservation","preserve","boundaries","profile"])&&
  doc.schema==="windstars.lab.b22-shared-geology-weld.1"&&doc.mode==="read-only-descriptor"&&doc.scope==="disposable-stock-copy","CONTRACT");
 const s=doc.source;
 require(keys(s,["district","wall","bypass","renderGeometry","collisionGeometry","objectId"])&&
  s.district===stockPins.district&&s.wall===stockPins.wall&&s.bypass===stockPins.bypass&&s.objectId==="network/geology"&&
  ((doc.reservation===null&&s.renderGeometry===null&&s.collisionGeometry===null)||
   (sha(s.renderGeometry)&&sha(s.collisionGeometry))),"SOURCE");
 const b=doc.reservation;
 if(b===null)return {status:"HOLD",reason:"NO_AUTHORED_RESERVATION",compileAllowed:false,actualWeld:"NOT RUN"};
 require(keys(b,["id","x0","x1","y0","y1","z0","z1"])&&typeof b.id==="string"&&/^m01-[a-z0-9-]{3,48}$/.test(b.id)&&
  Object.entries(b).filter(([k])=>k!=="id").every(([,v])=>mm(v))&&
  b.x0<b.x1&&b.y0<b.y1&&b.z0<b.z1&&b.x0>=reservationBounds.x0&&b.x1<=reservationBounds.x1&&
  b.z0>=reservationBounds.z0&&b.z1<=reservationBounds.z1,"RESERVATION");
 const p=doc.preserve;
 require(keys(p,["outsideBefore","outsideAfter","anchorsBefore","anchorsAfter","regionsBefore","regionsAfter"])&&
  proofPair(p,"outsideBefore","outsideAfter")&&Array.isArray(p.anchorsBefore)&&Array.isArray(p.anchorsAfter)&&
  p.anchorsBefore.length===4&&p.anchorsAfter.length===4&&
  p.anchorsBefore.every((a,i)=>typeof a?.id==="string"&&a.id.length>0&&Array.isArray(a.xyz)&&a.xyz.length===3&&a.xyz.every(mm)&&
   typeof p.anchorsAfter[i]?.id==="string"&&p.anchorsAfter[i].id===a.id&&Array.isArray(p.anchorsAfter[i].xyz)&&
   p.anchorsAfter[i].xyz.join()===a.xyz.join())&&new Set(p.anchorsBefore.map(a=>a.id)).size===4&&
  Array.isArray(p.regionsBefore)&&Array.isArray(p.regionsAfter)&&
  p.regionsBefore.join()===regions.join()&&p.regionsAfter.join()===p.regionsBefore.join(),"PRESERVATION");
 require(Array.isArray(doc.boundaries)&&doc.boundaries.length===2&&doc.boundaries[0]?.atZ===b.z0&&doc.boundaries[1]?.atZ===b.z1,"BOUNDARIES");
 doc.boundaries.forEach(x=>boundary(x,b));
 const q=doc.profile;
 require(Array.isArray(q)&&q.length>=2&&q.length<=400&&q[0]?.z===b.z0&&q.at(-1)?.z===b.z1,"PROFILE_EXTENT");
 for(let i=0;i<q.length;i++){
  const a=q[i];
  require(keys(a,["x","z","floor","observedFloor","roof","separator"])&&Object.values(a).every(mm)&&
   a.x>=b.x0&&a.x<=b.x1&&a.floor>=b.y0&&a.roof<=b.y1&&a.roof-a.floor>=3000,"PROFILE");
  require(a.separator>=gate.minRockMm&&Math.abs(a.floor-a.observedFloor)<=gate.maxFloorErrorMm,"PROFILE_SEPARATOR_OR_FLOOR");
  if(i){
   const old=q[i-1], dz=a.z-old.z;
   require(dz>0&&Math.hypot(dz,a.x-old.x)<=500,"PROFILE_COVERAGE");
   require(1000*Math.abs(a.floor-old.floor)<=gate.maxGradePermille*Math.hypot(dz,a.x-old.x),"PROFILE_GRADE");
  }
 }
 // Structural declarations cannot themselves authenticate mesh bytes, native
 // identity, untouched outside triangles, or measured physical support.
 return {status:"REVIEW_ONLY",reason:"REQUIRES_INDEPENDENT_HOST_CERTIFICATE",compileAllowed:false,actualWeld:"NOT RUN"};
}
