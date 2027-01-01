export default String.raw`// Parent grants one action at a time. Interprocess waits are outside all clock intervals.
const {once}=await import('node:events')
async function grant(name){
 const wait=once(process,'message')
 process.send(name)
 const [next]=await wait
 assert.equal(next,name)
}
async function sample(zone){
 const layer=zone==='surface'?'L0':'L-1'
 let start
 for(let i=0;i<24;i++){
  const act=i<8?'prime':i<13?'idle':i<18?'walk':i===18?'release':'stop'
  const tag=zone+'-'+act+'-'+String(i).padStart(2,'0')
  await grant(tag)
  if(i===13){start=frames.at(-1).p;globalThis.onkeydown(new KeyboardEvent('keydown',{code:'KeyW'}));actions.push([tag,'down'])}
  if(i===18){globalThis.onkeyup(new KeyboardEvent('keyup',{code:'KeyW'}));actions.push([tag,'up'])}
  const a=await frame(tag,zone)
  assert.equal(a.layer,layer)
  if(i===17)assert(Math.hypot(a.p[0]-start[0],a.p[2]-start[2])>.45)
 }
}
try{
 await sample('surface')
 await grant('menu-crystal')
 await visit('arrival','L-1','windstars.base.strata.crystal')
 await sample('underground')
}finally{globalThis.onkeyup(new KeyboardEvent('keyup',{code:'KeyW'}))}
assert(!env.errors.length&&!globalThis.failBoot&&checks===1)
run.webAfter=verifyFileSet()
run.steps=steps;run.solves=solves;run.callbacks=callbacks
run.routeMemory=process.memoryUsage();run.peakKiB=process.resourceUsage().maxRSS;run.loadAfter=loadavg()
assert.equal(solves.length,frames.at(-1).steps);assert.equal(steps.length,callbacks.length*6)
assert.equal(solves.length,steps.length+1)
assert.equal(callbacks.length,51)
write(join(out,'warm.json'),J(run)+'\n',{flag:'wx'})
process.send('finished',()=>process.exit(0))
}
launch().catch(err=>{console.error(String(err.stack||err).slice(0,1250));process.exit(1)})
`
