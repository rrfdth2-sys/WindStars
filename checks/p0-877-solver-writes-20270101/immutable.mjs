// Read-only differential attribution on disposable, unqueried copies. This
// is NOT a product patch. No avatar, dispatch, query or controller replay.
import {readFileSync as read,writeFileSync as write} from 'node:fs'
import {resolve,join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {createHash} from 'node:crypto'
import {inflateRawSync} from 'node:zlib'
import assert from 'node:assert/strict'
const [lib,dir,out]=process.argv.slice(2).map(x=>resolve(x))
const sha=b=>createHash('sha256').update(b).digest('hex')
const get=n=>JSON.parse(read(join(dir,n)))
const {result:{replays,snapshots}}=get('route.json')
assert.equal(sha(read(lib)),'e0f7783dae9d3d175ec62c0cafdad84261d8c64c5f7da6ae5b24e858cf9ab759')
const R=(await import(pathToFileURL(lib))).default
await R.init();assert.equal(R.version(),'0.17.3')
const now=()=>[process.threadCpuUsage(),performance.now()]
const delta=([cpu,wall])=>{const ms=performance.now()-wall,v=process.threadCpuUsage(cpu);return [+ms.toFixed(4),(v.user+v.system)/1000]}
const runs=[]
for(const record of replays){
 const data=inflateRawSync(read(join(dir,record.name)))
 assert.equal(sha(data),record.hash)
 const snap=snapshots.find(d=>d.stage===record.stage)
 const {members,masked}=get(record.stage+'.handles.json'),h=new Map(members)
 const {pairs,on}=get('snapshot-'+snap.n+'.json')
 const expected=sha(JSON.stringify([...on].sort((a,b)=>a-b)))
 const mask=masked.map(i=>h.get(i))
 assert(mask.length===snap.masked&&mask.every(Number.isFinite))
 const rows=[]
 for(const name of ['pulse','resident']){
  const w=R.World.restoreSnapshot(data)
  assert(w.bodies.len()===627&&w.colliders.len()===members.length)
  const membership=()=>sha(JSON.stringify(members.filter(([i,r])=>w.colliders.get(r).isEnabled()).map(([i])=>i).sort((a,b)=>a-b)))
  assert.equal(membership(),expected)
  const byHandle=new Map(members.map(([i,j])=>[j,i]))
  const solve=()=>w.physicsPipeline.step(w.gravity,w.integrationParameters,w.islands,w.broadPhase,w.narrowPhase,w.bodies,w.colliders,w.impulseJoints,w.multibodyJoints,w.ccdSolver)
  const set=w.colliders.raw.coSetEnabled.bind(w.colliders.raw)
  const pulse=name==='pulse'
  const tick=()=>{
   if(pulse){
    for(let i=mask.length;i>0;)set(mask[--i],true)
    for(let i=0;i<mask.length;i++)set(mask[i],false)
   }
   const t=now();solve();return delta(t)
  }
  const graph=()=>{
   const list=[]
   for(const [i,r]of members)if(w.colliders.get(r).isEnabled())w.narrowPhase.contactPairsWith(r,s=>{
    const j=byHandle.get(s)
    if(i<j)list.push([i,j])
   })
   for(const p of list){
    let m=0,c=0,b=0,a=0
    w.narrowPhase.contactPair(h.get(p[0]),h.get(p[1]),x=>{
     m++;c+=x.numContacts();b+=x.numSolverContacts()
     for(let i=0;i<x.numContacts();i++)a+=Math.abs(x.contactImpulse(i))
    })
    p.push(m,c,b,a)
   }
   return list.sort((x,y)=>x[0]-y[0]||x[1]-y[1])
  }
  const digest=x=>sha(JSON.stringify(x))
  const dynamics=()=>{
   const body=[]
   w.bodies.forEach(b=>body.push([b.handle,b.translation(),b.rotation(),b.linvel(),b.angvel(),b.isSleeping()]))
   return digest(body)
  }
  solve()
  const first=graph(),firstHash=digest(first)
  assert.equal(firstHash,digest(pairs.sort((x,y)=>x[0]-y[0]||x[1]-y[1])),'source replay contact graph')
  if(!pulse)for(let i=mask.length;i>0;)set(mask[--i],true)
  const extra=now();tick();const firstExtra=delta(extra)
  for(let i=0;i<3;i++)tick()
  const t0=now(),inner=[]
  for(let i=0;i<10;i++)inner.push(tick())
  const elapsed=delta(t0)
  if(pulse)assert.equal(membership(),expected)
  const final=graph(),working=final.filter(p=>p[2]||p[3]||p[4]||p[5])
  const row={name,firstExtra,working:working.length,workHash:digest(working),extra:w.colliders.len(),wasmRSS:process.memoryUsage().rss,n:inner.length,eachPulse:pulse?mask.length*2:0,firstPairs:first.length,firstHash,body:dynamics(),graph:digest(final),lastPairs:final.length,elapsed,inner}
  rows.push(row)
  console.log(record.stage,name,first.length,final.length,elapsed,row.body.slice(0,10),row.workHash.slice(0,10),working.length)
  w.free()
 }
 const matching=rows.every(x=>x.body===rows[0].body&&x.workHash===rows[0].workHash)
 runs.push({stage:record.stage,stamp:record.hash,registered:members.length,solver:on.length,masked:mask.length,expected,matching,rows})
}
write(out,JSON.stringify(runs)+'\n',{flag:'wx'})
