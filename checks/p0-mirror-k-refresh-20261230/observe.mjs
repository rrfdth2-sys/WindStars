// Read-only accounting at API boundaries in the existing process-local host.
// Each observed call is forwarded once, synchronously, with the same receiver and arguments.
function observeK(w,canvas) {
  Error.stackTraceLimit=48
  const q=w.queryPipeline, raw=q.raw, co=w.colliders.raw, rb=w.bodies.raw
  const sites=[], rows=[], tapes=[]
  let r, before, inWorld=0
  const site=()=>{
    const s=new Error().stack.split('\n').filter(l=>l.includes('/coach/src/'))
     .map(l=>l.trim().replace(/^at /,'').replace(/(?:file:)?[^(\s]*\/coach\/src\//,'')
      .replace(/\?[^:]+:/,':').replace(/:\d+:\d+\)?$/,m=>m.endsWith(')')?')':'')).join(' > ')
    assert(!s.includes('/workspace/')&&!s.includes('/home/'))
    if(!sites.includes(s))sites.push(s)
    return sites.indexOf(s)
  }
  function wrap(o,k,f) {
    const orig=o[k]
    assert.equal(typeof orig,'function',k)
    o[k]=function(...a){if(!r)return orig.apply(this,a);return f(a,()=>orig.apply(this,a))}
  }
  function add(k,id=-1,n=1){
    const prev=r.seq.at(-1)
    if(prev&&prev[0]===k&&prev[1]===id)prev[2]+=n
    else r.seq.push([k,id,n])
  }
  function bump(obj,k){obj[k]=(obj[k]||0)+1}
  const local=()=>canvas.__p0LocalRead()
  const full=()=>canvas.__p0SealedRead().fullIndexes
  const start=n=>{
    if(typeof n==='number'&&n<47)return
    before={l:local(),f:full()}
    r={n,seq:[],queries:[],requests:[],full:0,inside:0,solve:0,ageIn:before.l.age,coWrites:0,coMoves:0,bodyNow:0,bodyNext:0,worldExplicit:0}
  }
  function stop(){
    if(!r)return
    const l=local(),b=before.l
    for(const key of ['deferred','demand','explicit','stepBuilds','steps'])r[key]=l[key]-b[key]
    r.why=Object.fromEntries(Object.entries(l.why).map(([k,v])=>[k,v-(b.why[k]||0)]).filter(([k,v])=>v))
    r.ageOut=l.age
    assert.equal(full()-before.f,r.full)
    assert.equal(r.explicit+r.stepBuilds,r.full)
    assert.equal(r.solve,r.steps)
    assert.equal(r.solve,typeof r.n==='number'?1:0)
    const tape=JSON.stringify(r.seq)
    if(!tapes.includes(tape))tapes.push(tape)
    r.tape=tapes.indexOf(tape);delete r.seq
    rows.push(r);r=null
  }
  wrap(w,'step',(a,f)=>{inWorld++;add('step.start');try{return f()}finally{inWorld--;add('step.end')}})
  wrap(w.physicsPipeline,'step',(a,f)=>{add('solve');r.solve++;return f()})
  wrap(w,'updateSceneQueries',(a,f)=>{r.worldExplicit++;add('scene',site());return f()})
  wrap(w,'propagateModifiedBodyPositionsToColliders',(a,f)=>{add('propagate',site());return f()})
  wrap(q,'update',(a,f)=>{
    const pre=r.full,age=local().age,s=inWorld?'afterSolve':'outside'
    add('request.'+s,site())
    const v=f()
    r.requests.push([s,age,r.full-pre,local().age])
    return v
  })
  wrap(raw,'update',(a,f)=>{
    const id=site(),v=f()
    add('full',id);r.full++;r.inside+=+(inWorld>0);return v
  })
  for(const k of ['castRay','castRayAndGetNormal','intersectionWithShape','castShape','intersectionsWithRay','intersectionsWithPoint','intersectionsWithShape','projectPoint','projectPointAndGetFeature','collidersWithAabbIntersectingAabb']){
    wrap(raw,k,(a,f)=>{
      const z=r.queries[r.full]??={}
      bump(z,k)
      if(r.n===52)add(k,site())
      else add('read')
      return f()
    })
  }
  // Only the same read-only raw coordinates as the local guard, bypassing handle lookup and wake.
  for(const k of ['coSetTranslation','coSetRotation']){
    wrap(co,k,(a,f)=>{
      const id=site(),key=k==='coSetTranslation'?'coTranslation':'coRotation'
      const unpack=()=>{
        const p=co[key](a[0])
        try{return [p.x,p.y,p.z,...(key==='coRotation'?[p.w]:[])]}finally{p.free()}
      }
      const p=unpack(),v=f(),after=unpack(),moved=p.some((x,i)=>x!==after[i])
      r.coWrites++;r.coMoves+=+moved;add(k+(moved?'.changed':'.same'),id);return v
    })
  }
  for(const k of ['rbSetTranslation','rbSetRotation','rbSetNextKinematicTranslation','rbSetNextKinematicRotation']){
    wrap(rb,k,(a,f)=>{r[k.includes('Next')?'bodyNext':'bodyNow']++;add(k,site());return f()})
  }
  return {start,stop,read:()=>({sites,tapes:tapes.map(x=>JSON.parse(x)),rows})}
}
