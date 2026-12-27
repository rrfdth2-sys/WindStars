// Replay 60's idle.mjs input sequence. Count nested calls separately from timing trials.
import assert from 'node:assert/strict'
import {readFileSync as read,writeFileSync as write} from 'node:fs'
import {dirname,join,resolve,basename} from 'node:path'
import {pathToFileURL} from 'node:url'
import {createHash} from 'node:crypto'
const [old,gameDir,out]=process.argv.slice(2,5).map(x=>resolve(x))
const sha=b=>createHash('sha256').update(b).digest('hex'),root=dirname(out)
const src=JSON.parse(read(join(gameDir,'result.json'))).source
const rev=['7e69463e4a0c7ab71e27ba3a51b743bebb2dbf6c3589ef5ef1ba20689d10aa3c',
 '99f6851d1dd8039ec1195d38cc0aa0ee2d74e915ee5400ea1a0ac55aa6d1d78f',
 '1039fa1e1825adff7ad44ea817e3c03f993ff712fce70c8131929a51191792cc'].indexOf(src)
assert(rev>=0)
const mode=basename(out),instrument=mode.startsWith('idle-')
assert.equal(mode.split('-')[1],['108','60','fix'][rev])
const raw=read(join(root,'drivers/cold.mjs'),'utf8')
assert.equal(sha(raw),'a5995aac1d96c3e32af638d8c828892b3746f0617e25e589cd239d272e84958b')
assert.equal(sha(read(join(root,'full/copy.local.json'))),'4ba5b1188f3b2ef0d5e13b6ca620c286f044c9719fb5a9f95e9e9c90baf78a30')
const adapter=join(root,'drivers',mode+'.mjs')
write(adapter,rev?raw.replace('&&!d.m02DualActive)','&&d.m02DualActive==="m02.silver-foothills")'):raw,{flag:'wx'})
process.argv[5]='full'
const {host}=await import(pathToFileURL(adapter))
await host(async({canvas,game,phys,r,d,p,tick,T,w,stats,put})=>{
  const V=T.Vector3,origin=p.clone(),trains=d.m02DualTrains
  const sealed=()=>canvas.__p0SealedRead(),count=()=>sealed().fullIndexes,local=()=>canvas.__p0LocalRead()
  const button=document.body.children.flatMap(u=>u.children).find(u=>u.dataset.m02==='call')
  assert.equal(!!button,!!rev)
  const stacks=[],rows=[],periods=[],perStep=[]
  let inUI=0,inStand=0,measured=null,uiMs=0,offers=0
  function watch(obj,key){
    const f=obj[key]
    obj[key]=function(...args){
      if(key==='updateUI')inUI++
      if(key==='canStand'){
        inStand++
        if(inUI&&stacks.length<3)stacks.push(new Error().stack.split('\n').slice(2,7)
          .map(x=>x.trim().split(' ')[1]).filter(k=>/^[\w.]+$/.test(k)))
      }
      const a=count(),ui=inUI>0,stand=inStand>0
      try{return f.apply(this,args)}finally{
        const b=count()
        if(measured&&ui){
          const m=measured[key]??={calls:0,rebuilds:0,withinStand:0}
          m.calls++;m.rebuilds+=b-a;if(stand)m.withinStand+=b-a
        }
        if(key==='canStand')inStand--
        if(key==='updateUI')inUI--
      }
    }
  }
  if(instrument){
    watch(r,'updateUI');watch(phys,'canStand')
    for(const k of ['intersectionsWithShape','castRayAndGetNormal','intersectionWithShape','castRay'])watch(w,k)
  }else{
    // No wrappers around queries in the timing run.
    const f=r.updateUI
    r.updateUI=function(...args){
      const t=performance.now()
      try{return f.apply(this,args)}finally{uiMs+=performance.now()-t}
    }
  }
  const step=(v=new V())=>{
    const index=count(),ui=uiMs,t=performance.now()
    tick(1,v)
    const elapsed=performance.now()-t
    assert.equal(trains,d.m02DualTrains)
    assert(!r.busy()&&!r.calling?.()&&!phys.railWindow&&phys.chunks.size===9&&phys.grounded&&!game.air&&!game.climb&&!phys.wall)
    const offer=!!button&&!button.disabled&&!button.hidden&&d.m02DualActive==='m02.silver-foothills'
    if(offer)offers++
    if(rev===2&&offer){
      const panel=document.body.children.find(e=>e.id==='m02-rail-controls'&&!e.hidden)
      assert(panel?.querySelector('output').textContent.endsWith('点按请求召车 · 将核验站位与线路'))
    }
    rows.push([stats.ticks,v.x,v.z,...p.toArray(),...game.v.toArray(),phys.center,+phys.grounded])
    perStep.push([stats.ticks,count()-index,+offer,sealed().active,elapsed,uiMs-ui])
  }
  function span(name,fn,n){
    const first=count(),before=local(),from=stats.ticks,start=p.clone()
    measured={};uiMs=offers=0
    const c0=process.threadCpuUsage()
    fn()
    const c=process.threadCpuUsage(c0)
    const last=count(),after=local(),steps=stats.ticks-from
    const why=Object.fromEntries(Object.entries(after.why).map(([k,v])=>[k,v-(before.why[k]??0)]).filter(a=>a[1]))
    const summary={name,from,to:stats.ticks,steps,center:phys.center,offers,drift:p.distanceTo(start),indexes:last-first,
      active:sealed().active,demand:after.demand-before.demand,explicit:after.explicit-before.explicit,stepsBuilt:after.stepBuilds-before.stepBuilds,why}
    if(instrument)summary.inUI=measured
    else{
      const subset=perStep.slice(-steps),stat=key=>{
        const vals=subset.map(a=>a[key]).sort((a,b)=>a-b),q=t=>vals[Math.ceil(vals.length*t)-1]
        return {sum:vals.reduce((s,v)=>s+v,0),median:q(.5),p95:q(.95),p99:q(.99)}
      }
      summary.ms={tick:stat(4),ui:stat(5),threadCpu:(c.user+c.system)/1000}
    }
    assert(last-first===summary.explicit+summary.stepsBuilt&&summary.demand<=summary.explicit)
    if(n){assert.equal(steps,n);assert.equal(offers,rev&&name!=='outside'?n:0)}
    if(instrument&&rev!==1)assert(!measured.canStand&&!measured.intersectionsWithShape)
    periods.push(summary);console.log(mode,name,steps,offers,summary.indexes,summary.ms?.tick.median);measured=null
  }
  const idle=(name,n)=>span(name,()=>{for(let i=0;i<n;i++)step()},n)
  idle('center',240)
  const deck=new V(...JSON.parse(read(join(root,'drivers/before.json'))).platform),dir=new V(.785,0,.619).normalize()
  for(const along of [-2.65,0]){
    const goal=deck.clone().addScaledVector(dir,along)
    span(along?'walkOut':'walkBack',()=>{
      for(let i=0;i<240;i++){
        const u=goal.clone().sub(p).setY(0),l=u.length();if(l<.055)break
        step(u.normalize().multiplyScalar(Math.min(.62,l*1.9)))
      }
      for(let i=0;i<12;i++)step()
    })
    assert(p.distanceTo(goal)<.1)
    idle(along?'outside':'return',120)
  }
  assert(p.distanceTo(origin)<.15&&stats.ticks===689&&stats.solves===689)
  const path=JSON.stringify(rows);put('path.local.json',path)
  const digest=k=>sha(JSON.stringify(perStep.map(x=>x[k])))
  put('times.local.json',JSON.stringify(perStep))
  return {mode,instrument,periods,stacks,trace:sha(path),samples:rows.length,byStep:{indexes:digest(1),offers:digest(2),active:digest(3)}}
})

