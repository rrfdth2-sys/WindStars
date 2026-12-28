// Read the actual lexical environment of the parked production animation loop.
// Reacquire the scope chain for every sample. A CDP scope object is a snapshot.
// Do not pause the renderer, set variables, replace time APIs or alter game code.
const origin=await page.evaluate(()=>{
 const a=window.audit127
 return {raw:a.rawLoop,stamp:a.stamp,n:document.querySelector('#world').__p0SealedRead().steps}
})
async function readClock(){
 const objectGroup='clock71'
 const props=objectId=>cdp.send('Runtime.getProperties',{objectId,ownProperties:true,generatePreview:false})
 try{
  const h=await cdp.send('Runtime.evaluate',{expression:'window.audit127.loop',objectGroup,throwOnSideEffect:true})
  assert.equal(h.result.type,'function')
  const fn=await props(h.result.objectId)
  const scopes=await props(fn.internalProperties.find(x=>x.name==='[[Scopes]]').value.objectId)
  for(const ref of scopes.result){
   if(!ref.value?.objectId||!ref.value.description?.startsWith('Closure'))continue
   const entries=(await props(ref.value.objectId)).result
   const read=k=>entries.find(x=>x.name===k)?.value?.value
   const [acc,stamp,delta]=['D2','G0','Y5'].map(read)
   if([acc,stamp,delta].every(Number.isFinite))return {acc,stamp,delta}
  }
  throw Error('No clock scope for pinned K')
 }finally{await cdp.send('Runtime.releaseObjectGroup',{objectGroup})}
}
const initialClock=await readClock()
report.startup={...origin,clock:initialClock}
save()
assert.equal(initialClock.stamp,origin.stamp)
assert.equal(origin.n,6)
assert.equal(origin.stamp,mode==='probe'?130700+Math.round(origin.raw)%100:Math.round(origin.raw)+100000)
assert(initialClock.delta>=100)
assert(initialClock.acc>=0&&initialClock.acc<1/60)
let previous=initialClock
const controlledStart=performance.now()
const stopAt=Number(process.env.WS_UTC_STOP)
assert(Number.isFinite(stopAt)&&Date.now()<stopAt)
report.controlledStart=new Date().toISOString()
console.log('CLOCK READY',report.startup)
function acceptClock(q){
 const c=q.clock
 assert.equal(q.frame,count)
 assert.equal(q.n-origin.n,6*count)
 assert.equal(c.stamp,origin.stamp+100*count)
 assert.equal(c.stamp-previous.stamp,100)
 assert.equal(c.delta,100)
 assert.equal(c.input,c.stamp)
 assert(Number.isFinite(c.raw))
 let residual=previous.acc+0.1
 for(let i=0;i<6;i++)residual-=1/60
 assert.equal(c.acc,residual)
 if(previous.stamp<131072&&c.stamp>=131072){
  report.boundary={frame:count,n:q.n,from:previous.stamp,to:c.stamp,delta:c.delta,solves:q.solves,fixed:q.fixed,acc:c.acc}
  console.log('BOUNDARY',report.boundary);save()
 }
 previous=c
 assert.equal(q.total,7784)
 assert.deepEqual(q.buffers,[true,true])
 assert(q.tide.live&&!q.jade.public&&!q.jade.authorized)
 if(q.lift){
  assert(!q.lift.movingWithPin)
  if(Math.abs(q.lift.dy)>1e-9)assert(![...q.lift.pins,...q.lift.gate].some(Boolean))
 }
 if(q.tide.calling)assert(!q.controls.board&&!q.busy&&q.capsule)
 if(q.phase==='ride')assert(q.busy&&!q.capsule)
 if(Date.now()>=stopAt)throw Error('wall budget reached, retain partial HOLD')
}
