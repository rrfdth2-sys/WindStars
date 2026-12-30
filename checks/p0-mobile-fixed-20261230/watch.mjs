// Timing boundaries only, no solver/query replacement. Main thread CPU in microseconds.
const tickCPU=()=>{const t=process.threadCpuUsage();return t.user+t.system}
let account=null, membership, actorCounts
const ticks=[], marks=[], routeState=[]
function tap(o,k,key){
 const f=o[k]
 assert.equal(typeof f,"function",key)
 o[k]=function(...a){
  if(!account)return f.apply(this,a)
  const p=account, c=tickCPU(),begin=performance.now()
  try{return f.apply(this,a)}finally{
   p[key]=(p[key]??0)+tickCPU()-c
   const wall=key+'Wall'
   p[wall]=(p[wall]??0)+Math.round((performance.now()-begin)*1000)
   const n=key+'N';p[n]=(p[n]??0)+1
  }
 }
}
function p0Begin(phys,canvas) {
 const w=phys.world
 membership=w.colliders.getAll()
 actorCounts={dynamic:0,fixed:0,kinematic:0,sleeping:0,carriers:phys.carriers.length,props:phys.props.length}
 w.forEachRigidBody(b=>{actorCounts[b.isDynamic()?'dynamic':b.isFixed()?'fixed':'kinematic']++
  if(b.isSleeping())actorCounts.sleeping++})
 tap(w,'step','inner')
 tap(w.physicsPipeline,'step','solve')
 tap(w.queryPipeline,'update','index')
}
function p0Track(phys,canvas,rail,world,game,school) {
 const w=phys.world,d=canvas.dataset
 const sealed=()=>canvas.__p0SealedRead(), regions=()=>canvas.__p0SolverRead()
 assert.equal(typeof canvas.__p0Guard53,'function')
 assert.equal(typeof canvas.__p0LocalRead,'function')
 tap(w,'step','outer')
 tap(w.physicsPipeline,'step','includingMask')
 tap(w.queryPipeline,'update','qrequest')
 tap(phys,'beforeStepping','props')
 for(const c of phys.carriers)tap(c,'advance','traffic')
 tap(game,'tick','game')
 tap(rail,'tick','rail')
 tap(world,'tick','world')
 tap(school,'tick','school')
 const railTick=rail.tick
 rail.tick=function(...a){
  if(!account)return railTick.apply(this,a)
  const q=sealed().queries
  try{return railTick.apply(this,a)}finally{account.railQueries=sealed().queries-q}
 }
 const status=()=>{const h=sealed(),r=regions(),g=canvas.__p0Guard53()
  return {n:h.steps,all:w.colliders.len(),bodies:w.bodies.len(),forge:h.active,forgeAll:h.total,
   full:h.fullIndexes,queries:h.queries,mask:r.masked,activated:r.activated,invalidated:r.invalidated,
   remaining:r.remaining,scans:r.scans,visits:r.visits,preflight:h.scans,changes:h.changes,
   deferred:canvas.__p0LocalRead().deferred,plans:g.plans,vehicles:g.vehicles,lifts:g.lifts,
   protected:h.buffers,fallback:h.fallback,bypass:r.bypass,restored:r.restored}}
 function mark(tag){
  const a=status()
  let seen=0,enabled=0
  for(const c of membership)if(c.isValid()){seen++;enabled+=+c.isEnabled()}
  assert.deepEqual(status(),a)
  assert(a.vehicles===5&&a.lifts===2&&a.protected.length===2&&a.protected.every(Boolean)&&!a.fallback)
  const props=phys.props.map(t=>[t.body.isSleeping(),t.body.translation()])
  const pose=game.p.toArray()
  marks.push({...a,tag,pose,registered:seen,knownEnabled:enabled,addedOrUnknown:a.all-seen,
   awakeProps:props.filter(t=>!t[0]).length,awakeFar:props.filter(([s,v])=>!s&&game.p.distanceTo(v)>27).length,
   visibleProps:phys.props.filter(t=>t.mesh.visible).length,sceneObjects:(()=>{let n=0;gameScene.traverse(()=>n++);return n})(),
   service:JSON.parse(d.m02DualTrains??'null'),ground:phys.grounded,health:game.health})
 }
 const sample=(phase,fn,action=false)=>{
  const pre=status(),p={phase,action,newKeys:0,reuseKeys:0,buildLists:0,hits:0,lookups:0,planWall:0}
  const wall=performance.now(),start=tickCPU()
  account=p
  try{fn()}finally{account=null}
  p.cpu=tickCPU()-start;p.wall=Math.round(1000*(performance.now()-wall))
  const a=status()
  p.n=a.n;p.steps=a.n-pre.n
  for(const k of ['queries','full','activated','invalidated','scans','visits','preflight','changes','plans','deferred','restored','bypass'])
   p[k]=a[k]-pre[k]
  p.mask=a.mask;p.forge=a.forge;p.all=a.all
  p.ground=+phys.grounded;p.hp=game.health
  assert(p.steps===p.solveN&&(action||p.steps===1))
  assert(p.indexN===p.full||!p.indexN&&!p.full)
  assert(!a.fallback&&a.protected.every(Boolean)&&a.vehicles===5&&a.lifts===2)
  p.guard=(p.outer??0)-(p.inner??0)
  p.guardWall=p.outerWall-p.innerWall;p.maskWall=p.includingMaskWall-p.solveWall
  p.maskCPU=(p.includingMask??0)-(p.solve??0)
  p.xyz=game.p.toArray()
  const trains=JSON.parse(d.m02DualTrains??'null')
  routeState.push([p.n,p.phase,p.xyz,p.ground,p.hp,game.anim,trains,d.m02TideCall,d.m02TideSwitch,game.swim,phys.capsule.isEnabled(),a.protected])
  ticks.push(p)
 }
 function visual(fn){const wall=performance.now(),c=tickCPU(),count=sealed().queries
  fn()
  const p=ticks.at(-1)
  p.present=tickCPU()-c;p.presentWall=Math.round(1000*(performance.now()-wall));p.presentReads=sealed().queries-count
 }
 function finish(){
  const now=performance.now(),cpu=tickCPU()
  const data={...dumpFrames(),routeHash:sha(JSON.stringify(routeState)),actorCounts,marks,ticks,
   routeMs:now-startWall,routeCPU:cpu-startCPU,maxRSSKiB:process.resourceUsage().maxRSS,
   beforeFirstStepMs:startWall,step:1/60,version:process.version}
  flush('profile.json',data)
  console.log('route',ticks.length,data.routeHash,data.routeMs)
 }
 const startWall=performance.now(),startCPU=tickCPU()
 return {mark,sample,visual,finish}
}
let gameScene

// Count the actual address generation loop and full current registry visits.
// Capture frame inputs only for offline comparison. Release files remain unchanged.
const covers=[]
let privateRegistry
globalThis.p0Metric={
 newKeys(n){if(account){account.newKeys+=n;account.buildLists++}},
 reuseKeys(n){if(account){account.reuseKeys+=n;account.hits++}},
 checked(n){if(account)account.lookups+=n},
 plan(ms,f,p,bounded,registry,owned,domain){
   privateRegistry??={registry,owned,domain}
   assert(privateRegistry.registry===registry)
   if(account)account.planWall+=Math.round(1000*ms)
   covers.push({n:ticks.length,frame:{...f,actors:f.actors.slice()},p,bounded})
 }
}
function dumpFrames(){
 assert(privateRegistry&&covers.length>0)
 const {registry:r,owned,domain}=privateRegistry
 const capture={domain,owned,pins:r.pins,pinHalos:r.pinHalos,cellM:r.cellM,cells:[...r.cells],byHandle:[...r.byHandle],covers}
 flush('private-input.json',capture)
 return {coverageHash:sha(JSON.stringify(covers)),plans:covers.length,cells:r.cells.size,registered:r.byHandle.size}
}

