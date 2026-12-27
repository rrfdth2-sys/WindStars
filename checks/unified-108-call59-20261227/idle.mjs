// No dispatch. Count index builds performed synchronously inside the station UI.
// Argument forwarding and return values are unchanged. Read after every actual solve.
import assert from 'node:assert/strict'
import {readFileSync as read,writeFileSync as write} from 'node:fs'
import {dirname,join,resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {createHash} from 'node:crypto'
const [old,gameDir,out]=process.argv.slice(2,5).map(x=>resolve(x))
const sha=b=>createHash('sha256').update(b).digest('hex'),root=dirname(out)
const candidate=JSON.parse(read(join(gameDir,'result.json'))).source==='99f6851d1dd8039ec1195d38cc0aa0ee2d74e915ee5400ea1a0ac55aa6d1d78f'
const raw=read(join(root,'drivers/cold.mjs'),'utf8')
assert.equal(sha(raw),'a2b5a89978246cb8584e14a135bcb8c518be91a6ef12a921c2edfbcbb76c22ca')
assert.equal(sha(read(join(root,'full/copy.local.json'))),'4ba5b1188f3b2ef0d5e13b6ca620c286f044c9719fb5a9f95e9e9c90baf78a30')
const adapter=join(root,'drivers',candidate?'idle59.mjs':'idle108.mjs')
write(adapter,candidate?raw.replace('&&!d.m02DualActive)','&&d.m02DualActive==="m02.silver-foothills")'):raw,{flag:'wx'})
process.argv[5]='full'
const {host}=await import(pathToFileURL(adapter))
await host(async({canvas,game,phys,r,d,p,tick,T,w,stats,put})=>{
  const V=T.Vector3,origin=p.clone(),trains=d.m02DualTrains
  const sealed=()=>canvas.__p0SealedRead(),count=()=>sealed().fullIndexes,local=()=>canvas.__p0LocalRead()
  const button=document.body.children.flatMap(u=>u.children).find(u=>u.dataset.m02==='call')
  assert.equal(!!button,candidate)
  let inUI=0,inStand=0,measured=null
  const calls=['canStand','intersectionsWithShape','castRayAndGetNormal','intersectionWithShape','castRay']
  function watch(obj,key){
    const f=obj[key]
    obj[key]=function(...args){
      if(key==='updateUI')inUI++
      if(key==='canStand')inStand++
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
  watch(r,'updateUI');watch(phys,calls[0]);for(const k of calls.slice(1))watch(w,k)
  const rows=[],periods=[]
  const step=(v=new V())=>{
    tick(1,v)
    assert.equal(trains,d.m02DualTrains)
    assert(!r.busy()&&!r.calling?.()&&!phys.railWindow&&phys.chunks.size===9&&phys.grounded&&!game.air&&!game.climb&&!phys.wall)
    rows.push([stats.ticks,v.x,v.z,...p.toArray(),...game.v.toArray(),phys.center,+phys.grounded])
  }
  function idle(name,n){
    const first=count(),before=local(),from=stats.ticks,start=p.clone()
    measured={}
    let offers=0
    for(let i=0;i<n;i++){
      step()
      if(button&&!button.disabled&&!button.hidden&&d.m02DualActive==='m02.silver-foothills')offers++
    }
    const last=count(),after=local()
    const why=Object.fromEntries(Object.entries(after.why).map(([k,v])=>[k,v-(before.why[k]??0)]).filter(a=>a[1]))
    const summary={name,from,to:stats.ticks,steps:n,center:phys.center,offers,drift:p.distanceTo(start),indexes:last-first,
      active:sealed().active,demand:after.demand-before.demand,explicit:after.explicit-before.explicit,stepsBuilt:after.stepBuilds-before.stepBuilds,why,inUI:measured}
    // A demand invokes qp.update and is already included under explicit.
    assert(last-first===summary.explicit+summary.stepsBuilt&&summary.demand<=summary.explicit)
    assert(offers===(candidate&&name!=='outside'?n:0))
    periods.push(summary);console.log(name,summary);measured=null
  }
  idle('center',240)
  const deck=new V(...JSON.parse(read(join(root,'drivers/before.json'))).platform),dir=new V(.785,0,.619).normalize()
  for(const along of [-2.65,0]){
    const goal=deck.clone().addScaledVector(dir,along)
    for(let i=0;i<240;i++){
      const u=goal.clone().sub(p).setY(0),l=u.length();if(l<.055)break
      step(u.normalize().multiplyScalar(Math.min(.62,l*1.9)))
    }
    for(let i=0;i<12;i++)step()
    assert(p.distanceTo(goal)<.1)
    idle(along?'outside':'return',120)
  }
  assert(p.distanceTo(origin)<.15)
  const path=JSON.stringify(rows);put('path.local.json',path)
  return {candidate,periods,trace:sha(path),samples:rows.length}
})

