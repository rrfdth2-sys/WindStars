// Observe the existing call. Time only the original Rapier solve, never the inventory or queries.
// Replay keys use creation ordinals. The handle lookup must still return the same object.
const selected=new Set([293,8406,8407,9760,9761,9762,9763,9764,9765,9766,9767,9768,9769,9835,9836])
const members=new Map(),seenMeta=new Map(),trace=[],records=[]
const signatures=[],frozen=new Map(),rowIDs=new Map()
let prev=new Set(),stats,startClock,startCPU,solveWall,solveCPU,generation=0
const clock=()=>process.hrtime.bigint()
const us=(begin,end)=>Number(end-begin)/1000
function info(w,x,d){
 if(!seenMeta.has(x)){
  assert(w.colliders.get(x.handle)===x)
  const b=x.parent(),state=!b?'fixed':b.isDynamic()?'dynamic':b.isKinematic()?'kinematic':'attached-fixed'
  assert.equal(x.activeCollisionTypes(),R.ActiveCollisionTypes.DEFAULT)
  assert(!x.isSensor())
  seenMeta.set(x,{state,body:b,id:d.id,c:x})
 }
 return seenMeta.get(x)
}
function pin(w){
 assert.equal(members.size,15)
 const check=[]
 for(const [i,x]of members){
  assert(w.colliders.get(x.handle)===x&&x.isEnabled()&&!x.parent()&&!x.isSensor()&&x.shapeType()===R.ShapeType.TriMesh)
  assert.equal(x.activeCollisionTypes(),R.ActiveCollisionTypes.DEFAULT)
  const q=x.rotation(),pos=J([...p3(x.translation()),q.x,q.y,q.z,q.w])
  if(frozen.has(i))assert.equal(pos,frozen.get(i));else frozen.set(i,pos)
  if(stats.step===1||stats.step===97){
   const hash=createHash('sha256').update(x.vertices()).update(x.indices()).digest('hex')
   check.push([i,hash])
  }
 }
 if(check.length)signatures.push(sha(J(check.sort((a,b)=>a[0]-b[0]))))
}
g.__tree878=()=>{inv++}
export function next(label,inspect=false){site=label;n=0;take=inspect}
g.__masked878=(w,a,step)=>{
 n++
 assert(w===world&&!inFlight&&step===trace.length+1)
 stats={site,step,masked:a.length}
 inFlight=true
 startCPU=process.threadCpuUsage()
 startClock=clock()
}
g.__pairs878=w=>{
 const stop=clock(),cpu=process.threadCpuUsage(startCPU)
 solveCPU=cpu.user+cpu.system;solveWall=us(startClock,stop)
 assert(w===world&&inFlight)
 pin(w)
 const pairs=new Set(),touching=new Map(),turn=new Set()
 for(const [i,x]of members){
  w.narrowPhase.contactPairsWith(x.handle,h=>{
   const end=rowIDs.get(h);assert(end)
   const [z,d]=end
   if(selected.has(d.id)&&d.id<i)return
   assert(i!==d.id&&i<65536&&d.id<65536)
   const index=Math.min(i,d.id)*65536+Math.max(i,d.id)
   assert(!pairs.has(index));pairs.add(index)
   touching.set(d.id,end)
  })
 }
 const stateById=new Map()
 for(const [j,[z,d]]of touching){
  const m=info(w,z,d)
  assert(w.colliders.get(z.handle)===z&&z.isEnabled())
  stateById.set(j,m)
 }
 let plus=0,minus=0,fixed=0,kinematic=0,dynamic=0,manifolds=0,points=0,solver=0
 const eligible=[]
 for(const k of pairs){
  if(!prev.has(k))plus++
  const a=Math.floor(k/65536),b=k%65536
  const cell=selected.has(a)?a:b,peer=a===cell?b:a,j=stateById.get(peer)
  if(j.state==='fixed')fixed++
  else if(j.state==='kinematic')kinematic++
  else{
   assert(j.state==='dynamic')
   dynamic++;eligible.push([cell,peer])
   w.narrowPhase.contactPair(members.get(cell).handle,j.c.handle,m=>{
    manifolds++;points+=m.numContacts();solver+=m.numSolverContacts()
   })
  }
 }
 for(const k of prev)if(!pairs.has(k))minus++
 assert.equal(pairs.size,fixed+kinematic+dynamic)
 assert.equal(pairs.size,prev.size+plus-minus)
 if(!prev.size||plus||minus||take&&n===6){
  const raw=[...pairs].sort((a,b)=>a-b)
  records.push({step:stats.step,digest:sha(J(raw)),eligibleDigest:sha(J(eligible.sort((a,b)=>a[0]-b[0]||a[1]-b[1]))),
   born:prev.size?[...pairs].filter(k=>!prev.has(k)).sort((a,b)=>a-b):[],gone:[...prev].filter(k=>!pairs.has(k)).sort((a,b)=>a-b)})
 }
 const sampled=take&&n===6
 if(sampled){
  const c=live(w),on=c.filter(([z])=>z.isEnabled())
  snapshots.push({...stats,registered:c.length,forgeActive:on.filter(([z])=>forge.has(z.handle)).length,on:on.length})
 }
 prev=pairs
 trace.push({...stats,solveWallUs:+solveWall.toFixed(3),solveThreadUs:solveCPU,edges:pairs.size,plus:stats.step===1?null:plus,minus:stats.step===1?null:minus,
  fixed,kinematic,dynamic,manifolds,points,solver,sampled,observeWallUs:+us(stop,clock()).toFixed(3)})
}
g.__back878=w=>{assert(w===world&&inFlight);inFlight=false}
export function report(){
 assert(!inFlight&&trace.length===97);assert.equal(signatures.length,2);assert.equal(signatures[0],signatures[1])
 put('raw-steps.json',{signatures,trace,records})
 return {mods,created:all.size,inv,indexReads,snapshots}
}
