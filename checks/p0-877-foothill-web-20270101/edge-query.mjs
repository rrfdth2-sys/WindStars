// Geometry check only. Read the unchanged Chromium landing as a query, not a gameplay write.
import {readFileSync as read} from 'node:fs'
import {join,resolve} from 'node:path'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const [installation,prior,report]=process.argv.slice(2).map(k=>resolve(k))
const src=join(installation,'source/coach'),web=join(installation,'production/runner/web/assets')
const parse=p=>JSON.parse(read(p)),hash=b=>createHash('sha256').update(b).digest('hex')
const verify=(f,h)=>{assert.equal(hash(read(f)),h);return f}
const pin=parse(join(prior,'pins-dock.json')).B
const record=read(verify(report,'9c4b37581bf46179f874497f4a5134328815f06035038ff491d8c50843d9b6db'),'utf8').trim().split('\n').map(l=>JSON.parse(l))
const samples=record.filter(x=>x.kind==='frame'&&[36,96,150,156,192].includes(x.n))
assert.equal(samples.length,5)
assert.equal(record[0].web,pin.observed)
const {P:R}=await import(verify(join(web,pin.rapFile),pin.rap))
await R.init()
const world=()=>new R.World({x:0,y:-9.81,z:0})
// Unmodified local rail and mechanism construction from the preceding contact fixture.
const source=src,json=parse,sha=p=>hash(read(p));
async function checked(name,pin){const f=join(source,'src/cartography/'+name+'.ts');assert.equal(sha(f),pin);return import(f)}
const {compileFixedRailLane}=await checked('rail-line','05d0301bf6f1ea6cabf6b0d8cf5db773172a7897fc60892552c9ea7a9a219e38');
const {railFrame,railSteels}=await checked('rail-volume','8b3fa6055690198327b3f0bc90c54f62239a7586bc92dd610aba3487b087d025');
const data=(name,id)=>{const f=join(source,'studio/examples/m02/creekwind-'+name+'.json');assert.equal(sha(f),id);return json(f)};
const raw=data('return-foothill-s43.candidate','5f5974e08638741a7b9c1f745c054587e8486c4185f60a56ebbd93663ac800af');
const stock=data('south.route','01af9ed62078c029e11bfd8a07ad72c369e1d1c43675b3fe5d9fff90faa91c0f');
const old=compileFixedRailLane("main",stock.map.runs[0].edges,.16,6,0),joinM=raw.candidate.start;
const branch=compileFixedRailLane("main",[{id:raw.stableDeviceCandidateId+".closed-test",points:raw.candidate.controls}],.16,6,0);
const T=await import(join(source,'node_modules/three/build/three.module.js')), V=T.Vector3,Q=T.Quaternion;
assert.equal(joinM,43);assert.equal(raw.authority.authorityGrant,false);assert.equal(raw.authority.routeConnections.length,0);
const vehicleId='m02.meadow-jade.loaded.cart',haltM=51.18;
const config={old,branch,startM:joinM,id:raw.stableDeviceCandidateId,prefix:'m02.s43.',vehicleId};
const oldEdge=old.edges.find(e=>e.id===raw.candidate.oldEdge);assert.ok(oldEdge);

const {c:mount}=await import(verify(join(web,pin.steelFile),pin.steel))

 const w=world(),scene=new T.Scene(),{at,put,beam,names,carriers}=mount({...config,world:w,scene});
 const fixed=new Map(),faces=[];
 for(const [name,r,a,b] of [['stock',0,oldEdge.s0-joinM,-.004],['main',0,5.004,oldEdge.s1-joinM],['west',1,5.004,9.0]]){
   const n=Math.ceil((b-a)/.10);
   for(const hand of [-1,1])for(const p of railSteels)for(let j=0;j<n;j++){
     const q=beam(at(r,a+(b-a)*j/n,p.y,hand),at(r,a+(b-a)*(j+1)/n,p.y,hand));
     const c=put(q,p.height,p.width,p.color,undefined,q.span,name+"."+hand+"."+p.y+"."+j).c;
     if(p.y===.19&&((name==='west'&&hand===-1)||(name==='main'&&hand===1))){fixed.set(c.handle,name);faces.push(c)}
   }
 }
 const mech=carriers().engage(),{rows,pin:lock}=mech,heads=new Set(rows.filter(v=>v.mesh.scale.y===.032).map(v=>v.c.handle));


w.updateSceneQueries()
const rot={x:0,y:0,z:0,w:1},shape=new R.Capsule(.56,.30),observations=[]
for(const frame of samples){
 const [x,y,z]=frame.p,p={x,y:y+.86,z}
 const near=[]
 w.forEachCollider(c=>{
  if(!c.isEnabled()||c.isSensor())return
  const q=c.contactShape(shape,p,rot,.06)
  if(q)near.push({label:names.get(c.handle),kinematic:!!c.parent()?.isKinematic(),gap:q.distance,up:q.normal1.y})
 })
 near.sort((a,b)=>a.gap-b.gap)
 const hit=w.castShape(p,rot,{x:0,y:-1,z:0},shape,0,.08,true)
 observations.push({n:frame.n,p:frame.p,ground:frame.ground,near,below:hit?{label:names.get(hit.collider.handle),drop:hit.time_of_impact}:null})
}
console.log(JSON.stringify({version:R.version(),web:pin.observed,rail:pin.steel,raw:hash(read(report)),moving:rows.length,heads:heads.size,items:w.colliders.len(),observations},null,1))
w.free()
