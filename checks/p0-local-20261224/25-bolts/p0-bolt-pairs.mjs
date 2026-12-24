// P0-25 diagnostics only. The production emitter, shapes, registry and queries stay intact.
import * as T from "three";
import assert from "node:assert/strict";
import {open,id,put,sealed,sha,V} from "./p0-100-lib.mjs";
export const bits=h=>new BigUint64Array(new Float64Array([h]).buffer)[0].toString(16);
const coords=p=>[p.x,p.y,p.z],rot=p=>[...coords(p),p.w],cell=c=>coords(c.translation()).map(x=>Math.floor(x/6)).join(",");
const attrs=c=>Object.fromEntries(("isSensor isEnabled shapeType friction restitution density frictionCombineRule "+
 "restitutionCombineRule solverGroups collisionGroups activeHooks activeEvents activeCollisionTypes contactSkin contactForceEventThreshold")
 .split(" ").map(k=>[k,c[k]()]));
export function pairRows(R,rows,all,stage){
 const list=[];
 for(const [i,r] of rows.entries()){
  if(r.role!=="bolt"||r.s<360||r.s>=460)continue;
  const j=rows[i-1].role==="plate"?i-1:i-2,t=rows[j],c=all[i],p=all[j];
  assert(t.role==="plate"&&r.id===t.id&&r.s===t.s&&r.kind==="tie"&&t.kind==="tie");
  for(const [x,part] of [[c,r],[p,t]]){
   assert(x.isValid()&&x.isEnabled()&&!x.isSensor()&&!x.parent()&&x.shapeType()===R.ShapeType.Cuboid);
   assert(!stage.steel.has(x.handle)&&!stage.roadbed.has(x.handle)&&!stage.footing.has(x.handle)&&!stage.buffers.includes(x.handle));
   assert.deepEqual(coords(x.translation()),part.position.toArray().map(Math.fround));
   assert.deepEqual(coords(x.halfExtents()),part.size.map(n=>Math.fround(n/2)));
  }
  assert.deepEqual(rot(c.rotation()),rot(p.rotation()));assert.deepEqual(attrs(c),attrs(p));
  assert.notEqual(c.handle,p.handle);
  list.push({i,j,s:r.s,c,p,same:cell(c)===cell(p)});
 }
 assert.equal(list.length,644);assert.equal(new Set(list.map(x=>x.j)).size,322);
 return list;
}
export const eligible=list=>list.filter(x=>x.same&&x.c.isEnabled()&&x.p.isEnabled());
export function atSolve(w,list,mask){
 // Only inside the synchronous native pipeline. No public mutation, deletion or renumbering.
 const pipe=w.physicsPipeline,original=pipe.step,set=w.colliders.raw.coSetEnabled.bind(w.colliders.raw);
 const stats=[];
 pipe.step=function(...args){
  const a=eligible(list),t=performance.now();
  let n=0,ms=0;
  try{
   if(mask)for(const {c} of a){set(c.handle,false);n++}
   const start=performance.now(),value=original.apply(this,args);ms=performance.now()-start;
   return value;
  }finally{
   for(let k=0;k<n;k++)set(a[k].c.handle,true);
   stats.push([a.length,n,ms,performance.now()-t]);
   for(const {c,p} of a)assert(c.isEnabled()&&p.isEnabled());
  }
 };
 return stats;
}
export async function proof(){
 process.env.NODE_ENV="production";
 globalThis.location=new URL("https://appassets.androidplatform.net/index.html");
 const {v,R,src,chain,track}=await open(false);
 try{
  const {Physics}=await v.ssrLoadModule("/src/physics.ts"),phys=new Physics(),w=phys.world;
  const offset=w.colliders.len(),stage=src.installUndergroundChain(id,sealed,phys,new T.Scene());
  const all=w.colliders.getAll().slice(offset);assert.equal(all.length,52211);
  const list=pairRows(R,track(chain.line),all,stage),pairs=[],ledger=[];
  let min=Infinity,real=Infinity,corners=0,both=0,first=0,outer=0,exclusive=0;
  for(const {i,j,s,c,p,same} of list){
   assert.equal(w.getCollider(c.handle),c);assert.equal(w.getCollider(p.handle),p);
   const q=new T.Quaternion().copy(c.rotation()).normalize(),inv=q.clone().invert();
   const bolt=new V().copy(c.translation()),plate=new V().copy(p.translation()),a=coords(c.halfExtents()),b=coords(p.halfExtents());
   const margin=x=>Math.min(...x.clone().sub(plate).applyQuaternion(inv).toArray().map((n,k)=>b[k]-Math.abs(n)));
   let best=Infinity;
   for(let k=0;k<8;k++){
    const raw=new V(...a.map((n,m)=>k&(1<<m)?n:-n)).applyQuaternion(q).add(bolt);
    const x=new V(...raw.toArray().map(Math.fround));assert(p.containsPoint(x));corners++;
    real=Math.min(real,margin(raw));best=Math.min(best,margin(x));
   }
   assert(best>0&&real>0);min=Math.min(min,best);
   const hits=[];w.intersectionsWithPoint(bolt,h=>{hits.push(h.handle);return true});
   assert(hits.includes(c.handle)&&hits.includes(p.handle));both++;
   const u=new V(0,1,0).applyQuaternion(q);
   const ray=new R.Ray(bolt.clone().addScaledVector(u,.03),u.negate());
   const hit=f=>w.castRayAndGetNormal(ray,.04,true,undefined,undefined,undefined,undefined,f);
   const pair=hit(x=>x.handle===c.handle||x.handle===p.handle),world=hit(undefined),own=hit(x=>x.handle===c.handle);
   if(pair?.collider.handle===p.handle)first++;
   if(world?.collider.handle===p.handle)outer++;
   if(own?.collider.handle===c.handle)exclusive++;
   pairs.push([i,j,s,+same,best]);ledger.push([bits(c.handle),bits(p.handle),hits.map(bits).sort(),bits(pair.collider.handle),bits(world.collider.handle),bits(own.collider.handle),pair.timeOfImpact,own.timeOfImpact]);
  }
  assert.equal(first,644);assert.equal(exclusive,644);
  const {c,p}=list[0],ip=w.integrationParameters;
  const out={engine:R.version(),dt:w.timestep,lengthUnit:w.lengthUnit,prediction:ip.normalizedPredictionDistance,allowedError:ip.normalizedAllowedLinearError,
   registered:all.length,cast:"30 mm above bolt centre along local -Y, 40 mm",attributes:attrs(c),
   massVolume:{bolt:[c.mass(),c.volume()],plate:[p.mass(),p.volume()]},sameCell:eligible(list).length,
   bolts:list.length,plates:new Set(list.map(x=>x.j)).size,corners,minExactM:real,minRoundedM:min,both,first,outer,exclusive,
   example:{indices:pairs[0],queries:ledger[0],bolt:coords(c.translation()),plate:coords(p.translation()),rotation:rot(c.rotation())},
   pairDigest:sha(JSON.stringify(pairs)),ledgerDigest:sha(JSON.stringify(ledger))};
  put("25-proof",out);put("25-private",{pairs,ledger});console.log(out);w.free();
 }finally{await v.close()}
}
if(process.argv[2]==="proof")await proof();
