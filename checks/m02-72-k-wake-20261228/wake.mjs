// Same-process inspector. No debug port or source edits. Enumerate lexical
// bindings of the two published diagnostic functions, returning data by value.
// Never set a variable, synthesize a pose or invoke a gameplay method here.
assert.equal(initial.layer,'L0')
const {Session}=await import('node:inspector')
const sess=new Session();sess.connect()
const post=(method,params)=>{
 let data,err
 sess.post(method,params,(error,result)=>{data=result;err=error})
 if(err)throw err
 assert(data&&!data.exceptionDetails,method+' '+(data?.exceptionDetails?.exception?.description??''))
 return data
}
const props=objectId=>post('Runtime.getProperties',{objectId,ownProperties:true})
const refs72=(read,keys)=>{
 assert(!Object.hasOwn(globalThis,'__m72_observer'))
 globalThis.__m72_observer=read
 try{
  const id=post('Runtime.evaluate',{expression:'globalThis.__m72_observer',objectGroup:'m72'}).result.objectId
  const list=props(id).internalProperties.find(x=>x.name==='[[Scopes]]')
  const found={}
  for(const scope of props(list.value.objectId).result){
   if(!scope.value.description.startsWith('Closure'))continue
   for(const field of props(scope.value.objectId).result)if(keys.includes(field.name)&&!(field.name in found)){
    assert(field.value.objectId);found[field.name]=field.value.objectId
   }
   if(keys.every(k=>k in found))return found
  }
  assert.fail('missing observer scope '+keys.filter(k=>!(k in found)))
 }finally{delete globalThis.__m72_observer}
}
const ids72={...refs72(canvas.__p0SolverRead,['cold','tiles','handles','last']),
 ...refs72(canvas.__p0SealedRead,['radii','byHandle'])}
const take=(name,fn,...args)=>post('Runtime.callFunctionOn',{
 objectId:ids72[name],functionDeclaration:fn.toString(),returnByValue:true,arguments:args
}).result.value
const obj72=k=>({objectId:ids72[k]}),val72=value=>({value})
const cold72=()=>take('cold',function(){return [...this].map(([h,mesh])=>[h/Number.MIN_VALUE,mesh])})
const handles72=()=>take('handles',function(){return this.map(h=>h/Number.MIN_VALUE)})
const band72=b=>take('radii',function(id,last){
 const band=this.get(id*Number.MIN_VALUE);return {radius:band.radius,count:band.count,span:last.get(band)}
},val72(pack(b.handle)),obj72('last'))
const tiles72=span=>take('tiles',function([a,b,c,A,B,C]){
 const out=[]
 for(let x=a;x<=A;x++)for(let y=b;y<=B;y++)for(let z=c;z<=C;z++){
  const k=(x*4096+y)*4096+z
  if(this.has(k))out.push({tile:[x,y,z],k,group:this.get(k).map(h=>h/Number.MIN_VALUE)})
 }
 return out
},val72(span))
const owned72=h=>take('byHandle',function(id){return this.has(id*Number.MIN_VALUE)},val72(h))
assert.equal(cold72().length,canvas.__p0SolverRead().remaining)
assert.deepEqual(handles72(),[])
assert.equal(take('byHandle',function(){return this.size}),7784)
const d72=a=>sha(JSON.stringify(a))
const sprite72=(h,mesh)=>{
 const c=w.colliders.get(h*Number.MIN_VALUE)
 assert(c&&c.isValid()&&pack(c.handle)===h)
 const pos=v3(c.translation()),q=c.rotation(),rot=[q.x,q.y,q.z,q.w]
 const info={h,kind:mesh?'TriMesh':'shallowCuboid',sealed:owned72(h),parent:!!c.parent(),sensor:c.isSensor(),enabled:c.isEnabled(),
   shape:c.shapeType(),pos,rot,hooks:c.activeHooks(),events:c.activeEvents(),skin:c.contactSkin(),type:c.activeCollisionTypes(),
   collisionGroups:c.collisionGroups(),solverGroups:c.solverGroups()}
 let lo,hi
 if(mesh){
  assert.equal(c.shapeType(),rapier.ShapeType.TriMesh)
  const vertices=c.vertices(),idx=c.indices()
  info.vertices=vertices.length/3;info.triangles=idx.length/3
  info.geometry=d72([Array.from(vertices),Array.from(idx)])
  lo=[Infinity,Infinity,Infinity];hi=[-Infinity,-Infinity,-Infinity]
  for(let i=0;i<vertices.length;i++){const j=i%3,x=vertices[i]+pos[j];lo[j]=Math.min(lo[j],x);hi[j]=Math.max(hi[j],x)}
  info.bounds=[lo,hi]
  lo=lo.map(x=>x-.1);hi=hi.map(x=>x+.1)
 }else{
  assert.equal(c.shapeType(),rapier.ShapeType.Cuboid)
  const half=info.half=v3(c.halfExtents()),r=Math.hypot(...half)+.1
  lo=pos.map(x=>x-r);hi=pos.map(x=>x+r)
 }
 info.span=lo.concat(hi).map(x=>Math.floor(x/16))
 return info
}
const edges72=new Set([3528,3532,3533,3534,3535,3540,4332,4333,4334,4335,4338,4350])
let universe72=null, exposed72=[],target72=[],frame72=null,body72=null,prev72=null
const raw72=w.colliders.raw,one72=id=>raw72.coIsEnabled(id*Number.MIN_VALUE)
const bits72=(phase,inner)=>{
 const f=frame72
 if(!f)return
 const off=[],on=[]
 for(const h of universe72)(one72(h)?on:off).push(h)
 f.bits[phase]={enabled:on.length,disabled:off.length,disabledHash:d72(off),targets:target72.map(h=>[h,one72(h)])}
 assert.deepEqual(off,inner?f.mask:[])
 assert(one72(pack(shell72.handle)))
}
const foreach72=w.forEachRigidBody
w.forEachRigidBody=function(cb,...args){
 if((report.ticks!==24&&!edges72.has(report.ticks+1))||worldSteps!==report.ticks+1)return foreach72.call(this,cb,...args)
 return foreach72.call(this,b=>{
  if(b!==body72)return cb(b)
  assert(!frame72,'duplicate sweep')
  const n=report.ticks+1,dt=w.timestep,pre=canvas.__p0SolverRead(),p=v3(b.translation()),next=v3(b.nextTranslation()),vel=v3(b.linvel())
  const band=band72(b),speed=Math.hypot(...vel),r=band.radius+12+speed*(3+dt)
  const lo=p.map((x,i)=>Math.min(x,next[i])-r),hi=p.map((x,i)=>Math.max(x,next[i])+r)
  const span=lo.concat(hi).map(x=>Math.floor(x/16)),c0=cold72(),prev=new Map(c0)
  const groups=tiles72(span)
  if(n===3528){
   const forward=tiles72([span[0],1,span[2],span[3],2,span[5]])
   target72=[...new Set(forward.flatMap(g=>g.group))].filter(h=>prev.has(h))
   trip.forward=forward;trip.targets=target72
  }
  const result=cb(b)
  const after=canvas.__p0SolverRead(),end=band72(b),c1=cold72(),now=new Map(c1),left=tiles72(span)
  assert.deepEqual(end.span,span);assert.equal(left.length,0)
  const removed=c0.filter(([h])=>!now.has(h))
  const dropped=removed.map(([h,mesh])=>sprite72(h,mesh))
  // Use exactly the visit() order on the observed, unvisited groups. When
  // a collider spans multiple cells only the first successful delete counts.
  const causal=[]
  for(const t of groups)for(const h of t.group)if(prev.delete(h))causal.push([h,t.k])
  assert.deepEqual([...prev],c1)
  assert.equal(causal.length,removed.length)
  if(!universe72)universe72=c0.map(([h])=>h)
  exposed72.push(...removed.map(([h])=>h))
  const mask=c1.map(([h])=>h)
  const f=frame72={n,age:n-150,dt,p,next,vel,speed,band,span,upper:hi[1],r,groups,dropped,causal,
    before:[pre.remaining,pre.activated,pre.invalidated,pre.visits,pre.unvisited],
    after:[after.remaining,after.activated,after.invalidated,after.visits,after.unvisited],
    mask,maskHash:d72(mask),preHash:d72(c0.map(([h])=>h)),bits:{}}
  bits72('sweep',false)
  return result
 },...args)
}
const wrapped72=pp72.step
beforeInner72=()=>{
 if(!frame72)return
 frame72.handlesHash=d72(handles72())
 bits72('inside',true)
}
afterInner72=()=>bits72('solved',true)
pp72.step=function(...args){
 bits72('before',false)
 const result=wrapped72.apply(this,args)
 bits72('restored',false)
 return result
}
let loaded72=0, maxGap72=0, held72=0
const maskIntervals72=[]
snap121=()=>{
 const [n,s,a]=common72(),t=tide(),l=lift(),z=points(),v=car()
 assert(n===innerCount72)
 if(n>=24)assert(!rail.busy()&&!rail.mounted()&&phys.grounded&&phys.capsule.isEnabled()&&!game.air&&role())
 if(n>150){
  assert(rail.calling()&&t.calling&&t.age===n-150&&!available('board')&&!available('lift')&&!available('call'))
  assert(!l.rider&&t.direction===1&&v[2]>=0&&v[2]<=1.15&&l.movingWithPin===0)
  if(z.real.occupied){held72++;assert(z.selected==='west'&&z.authorized&&!z.pending&&!z.real.moving)}
  if(Math.abs(l.dy)>1e-9){
   loaded72++
   assert(l.owner===shaft.id&&l.empty&&l.deckFit&&l.brake==='brake'&&t.arm==='brake'&&
    l.closed.every(Boolean)&&l.boltsClear&&l.clamped&&!l.free&&!l.gate.some(Boolean)&&!l.pins.some(Boolean)&&
    !l.permit&&!l.ready&&!l.movingWithPin&&l.custody==='deck'&&v[2]===0&&v[1]===shaft.deck)
   const gap=Math.abs((t.position.y-prev72[0])-(l.y-prev72[1]))
   maxGap72=Math.max(gap,maxGap72);assert(gap<.00001)
  }
  prev72=[t.position.y,l.y]
 }
 if(n===24){
  body72=shell72.parent()
  const band=band72(body72)
  assert(band.count===1&&band.span.length===6)
  assert.equal(handles72().length,s.masked)
  trip.startBand=band;trip.bodyHalf=v3(shell72.halfExtents())
  trip.startFoot=floor72()
  assert.deepEqual(tiles72(band.span),[])
  assert.equal(owned72(pack(shell72.handle)),false)
 }
 if(n===25){
  assert(frame72&&frame72.n===25&&frame72.handlesHash===frame72.maskHash)
  bits72('tick',false)
  assert.equal(Object.keys(frame72.bits).length,6)
  trip.checked25=frame72.mask.length
  universe72=null;exposed72=[];frame72=null
 }
 if(edges72.has(n)){
  assert(frame72&&frame72.n===n&&l.phase==='transfer')
  const f=frame72
  f.masked=s.masked;f.restored=s.restored;f.motion=l.movingSteps;f.solvedPosition=v3(shell72.translation())
  f.foot=floor72()
  f.safe={empty:l.empty,closed:l.closed,clamped:l.clamped,clear:l.boltsClear,gate:l.gate,pins:l.pins,permit:l.permit,ready:l.ready,
    seated:rail.mounted(),stationary:v[2]===0,brake:t.arm,board:available('board'),support:phys.grounded,cap:phys.capsule.isEnabled(),liftY:l.y}
  assert.deepEqual(f.next,f.solvedPosition)
  assert.equal(f.handlesHash,f.maskHash)
  assert.equal(f.mask.length,s.masked)
  assert.equal(f.after[0],s.remaining)
  assert.equal(f.after[1],s.activated)
  bits72('tick',false)
  assert.equal(Object.keys(f.bits).length,6)
  delete f.mask
  append(local('frames.local.jsonl'),JSON.stringify(f)+'\n')
  console.log('sweep',n,f.upper,s.masked,f.causal,JSON.stringify(f.dropped.map(x=>x.kind)))
  frame72=null
 }
 const last=maskIntervals72.at(-1)
 if(!last||last[2]!==s.masked)maskIntervals72.push([n,n,s.masked,s.activated,s.invalidated])
 else last[1]=n
 const record=[n,s.masked,s.activated,s.invalidated,s.restored,s.bypass,s.remaining,innerCount72,t?.age??0,l?.movingSteps??0,t?.position?.y??null,a.active]
 append(local('steps.local.jsonl'),JSON.stringify(record)+'\n')
 if(n%300===0||n===24||n===150||n===151||n===3534||n===4334){
  console.log('running',n,s.masked,t?.block,l?.phase,l?.movingSteps)
  saveRaw()
 }
 pace72()
}
tick(150)
assert(role()&&available('call')&&!rail.calling()&&car()[1]===shaft.home&&car()[2]===0)
assert(game.p.distanceTo(new V(...high.platform.center))<.12)
assert.equal(shaft.id,tide().id)
trip.start=game.p.toArray()
use('call')
assert(rail.calling())
mark('dispatch')
tick(4200)
assert(rail.calling()&&lift().phase==='transfer')
trip.frames=[...edges72];trip.boundaryIds=exposed72;trip.intervals=maskIntervals72
trip.moving=loaded72;trip.maxStepGap=maxGap72;trip.occupiedWest=held72;trip.inner=innerCount72
trip.stop=[tide().age,lift().movingSteps,lift().phase,car()[1],tide().position.y]
post('Runtime.releaseObjectGroup',{objectGroup:'m72'})
sess.disconnect()
mark('second-boundary-tail')
finish72()
