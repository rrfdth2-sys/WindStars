// Only after timing. Capture compiled private owner data in-memory without
// altering membership. All fault cases use an isolated disposable world.
import {writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const digest=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex')
const near=(c,[x,y,z,X,Y,Z,rr])=>{
 const a=Math.max(c.min[0]-X,x-c.max[0],0),b=Math.max(c.min[1]-Y,y-c.max[1],0),d=Math.max(c.min[2]-Z,z-c.max[2],0)
 return a*a+b*b+d*d<=rr
}
const overlaps=(a,b)=>a.min.every((x,i)=>x<=b.max[i]&&a.max[i]>=b.min[i])
export async function exercise({out,study,make,cap,snapshots,draws,frame,env}){
 const {cells,registry,tree,build,unsafe}=study
 const {canvas,phys,Rap:R}=cap,w=phys.world
 const status=()=>canvas.__p0SealedRead(),guard=()=>canvas.__p0Guard53()
 const evidence={runs:[],fail:[],total:registry.byHandle.size,cells:cells.length,history:status()}
 const log=()=>writeFileSync(join(out,'boundaries.json'),JSON.stringify(evidence,null,1)+'\n')
 const mark=(k,t)=>{evidence.runs.push(k);evidence[k]=t;log()}
 const test=async(k,check)=>{try{mark(k,await check())}catch(e){
  evidence.fail.push([k,String(e.message).slice(0,170)]);log();console.error(k,String(e.message).slice(0,200))}}
 const fence=()=>{
   const m=JSON.parse(canvas.dataset.m02UnifiedYard)
   return !m.routeGrant&&m.receiver.closed&&m.receiver.bufferSolid&&m.receiver.bufferEnabled&&
    !m.receiver.donorMounted&&!m.receiver.authority&&status().buffers.every(Boolean)
 }
 assert(tree&&cells.length===527&&registry.byHandle.size===7784&&fence()&&!status().fallback)
 const idx=new Map(cells.map((c,i)=>[c,i])),ids=a=>a.map(c=>idx.get(c))
 await test('requests',()=>{
   const bins={},signatures=[]
   for(const [stage,args,output]of draws){
    // Exact post-filter in source order. Covers the swept radius path as well
    // as the larger exit-grace boxes and individual planning gathers.
    const keep=stage==='scan'?c=>near(c,args):c=>overlaps({min:args.slice(0,3),max:args.slice(3,6)},c)
    const exact=cells.filter(keep),actual=output.filter(keep)
    assert.deepEqual(ids(actual),ids(exact))
    const a=bins[stage]??=[0,0,0,0]
    a[0]++;a[1]+=cells.length;a[2]+=output.length;a[3]+=actual.length
    signatures.push([stage,args,ids(actual)])
   }
   assert(bins.scan&&bins.lookup&&bins.protect)
   return {counts:bins,requests:draws.length,rechecked:digest(signatures)}
 })
 await test('planner',()=>{
   const runs=[],halo=[]
   for(const q of snapshots){
    const plan=make(q.bounded).planFrame(q),fast=make(q.bounded,tree.collect).planFrame(q)
    assert.deepEqual(plan,q.plan);assert.deepEqual(plan,fast)
    runs.push([q.bounded,q.actors.length,q.plan.handles.length,digest(plan)])
   }
   assert.equal(runs.length,46)
   const reference=make(false),candidate=make(false,tree.collect)
   const both=f=>{
    const a=reference.planFrame(f),b=candidate.planFrame(f)
    assert.deepEqual(b,a);return b
   }
   const base=snapshots[0],seen=new Set()
   for(const c of cells){
    const test={...base,actors:base.actors.map(a=>a.role==='player'?{...a,at:[...c.min],next:[...c.max]}:a)}
    const p=both(test);assert(!p.fallback)
    for(const h of p.handles)seen.add(h)
    p.halos.forEach((v,i)=>{if(v)halo[i]=(halo[i]??0)+1})
   }
   assert(halo.length===2&&halo.every(n=>n>0));assert.equal(seen.size,7784)
   const fail=q=>{const p=both(q);assert(p.fallback&&p.handles.length===7784);return p.reason}
   const motion=body=>({...base,actors:base.actors.map(a=>a.role==='player'?{...a,...body}:a)})
   const faults=[fail({...base,complete:false}),fail({...base,geometryEpoch:base.geometryEpoch+1}),
    fail({...base,actors:base.actors.slice(1)}),fail(motion({at:[0,NaN,0]})),
    fail(motion({at:[0,0,0],next:[0,0,0],radiusM:90})),fail(motion({at:[1e9,0,0]}))]
   const itinerary=both(motion({at:[0,0,0],next:[1,0,0],itinerary:[{from:[3,1,-3],to:[8,2,1],radiusM:2}]}))
   assert(!itinerary.fallback)
   return {recorded:runs.length,sha:digest(runs),replay:runs.map(t=>t.slice(0,3)),crossings:cells.length,halo,seen:seen.size,faults,itinerary:digest(itinerary)}
 })
 await test('geometry',()=>{
   let points=0,faces=0,links=0,negative=0
   const all=[...registry.byHandle.values()]
   for(const c of cells){
     for(const h of c.handles){
       const rect=registry.byHandle.get(h)
       for(const point of [rect.min,rect.max]){
         const got=new Set()
         assert(tree.collect({min:point,max:point},got)&&got.has(h))
         if(point.some(x=>x<0))negative++
         points++
       }
     }
     const selected=new Set()
     assert(tree.collect(c,selected))
     const expected=all.filter(b=>overlaps(c,b))
     assert(selected.size===expected.length&&expected.every(b=>selected.has(b.handle)))
     links+=selected.size
     for(let i=0;i<3;i++){
       const p=[...c.max];p[i]+=1
       assert(tree.gather(...p,...p,1).includes(c));faces++
     }
   }
   const bad=[[],[...cells,cells[0]],cells.slice(1),[{...cells[0],min:[NaN,0,0]},...cells.slice(1)]]
   for(const variant of bad)assert.equal(build(variant,registry),undefined)
   assert.equal(build(cells,{...registry,cellM:7}),undefined)
   return {points,negative,faces,links,invalid:bad.length+1}
 })
 const cold=cells.filter(c=>!c.live).flatMap(c=>c.handles.map(h=>[c,unsafe(h)])).filter(([c,a])=>{
   if(a.shapeType()!==R.ShapeType.Cuboid||a.isEnabled()||a.isSensor()||a.parent())return false
   const b=a.halfExtents();return Math.hypot(b.x,b.y,b.z)<.7
 })
 assert(cold.length>0)
 const [cell,a]=cold[0],p=a.translation(),ray=new R.Ray({x:p.x,y:p.y+1.6,z:p.z},{x:0,y:-1,z:0})
 const cast=who=>w.castRayAndGetNormal(ray,2,true,undefined,undefined,undefined,undefined,who)
 const only=c=>c===a&&!c.isSensor()&&c.isEnabled()
 await test('cold',()=>{
   const from=status();assert(!cell.live&&!a.isEnabled())
   const x=cast(only),to=status();assert(x?.collider===a&&cell.live&&a.isEnabled()&&to.active>from.active)
   const hits=[];w.intersectionsWithPoint(p,c=>{hits.push(c);return true})
   assert(hits.includes(a)&&fence()&&!to.fallback)
   return {cell:idx.get(cell),p,toi:x.timeOfImpact,active:[from.active,to.active],pointHits:hits.length,step:[from.steps,to.steps]}
 })
 await test('late',()=>{
   const late=w.createCollider(R.ColliderDesc.cuboid(.2,.06,.2).setTranslation(p.x,p.y+.8,p.z))
   const hits=[],who=c=>(c===a||c===late)&&c.isEnabled()&&!c.isSensor()
   const see=want=>{const hit=cast(who);hits.push([hit?.collider===a?'support':hit?.collider===late?'late':'miss',hit?.timeOfImpact]);assert.equal(hit?.collider?.handle,want.handle)}
   const t=status().steps
   let sensor=false
   try{
     see(late);late.setSensor(true);see(a)
     sensor=w.intersectionWithShape(late.translation(),{x:0,y:0,z:0,w:1},new R.Ball(.03),undefined,undefined,undefined,undefined,c=>c===late&&c.isSensor())===late
     assert(sensor)
     late.setSensor(false);see(late);late.setTranslation({x:p.x+1,y:p.y+.8,z:p.z});see(a)
     late.setTranslation({x:p.x,y:p.y+.8,z:p.z});see(late)
     late.setEnabled(false);see(a);late.setEnabled(true);see(late)
   }finally{w.removeCollider(late,true)}
   see(a);assert(hits[0][1]<hits[1][1]&&fence()&&status().steps===t&&!status().fallback)
   return {step:t,hits,sensor,index:status().fullIndexes}
 })
 await test('leave',async()=>{
   const before=status(),live=[]
   for(let i=0;i<20&&cell.live;i++){
    await frame('guard-idle-'+i,'post');const s=status()
    live.push([s.steps,s.active,s.retiredHandles,cell.live])
   }
   assert(!cell.live&&!a.isEnabled()&&status().retiredHandles>before.retiredHandles)
   const re=w.getCollider(a.handle)
   assert(re===a&&cell.live&&a.isEnabled()&&cast(only)?.collider===a&&fence()&&!status().fallback)
   return {before:before.steps,live,after:status().active,returned:true}
 })
 await test('epoch',()=>{
   assert(!status().fallback&&status().active<7784)
   const old=guard(),pre=status()
   // Same-value raw write on a known fixed cell must invalidate the epoch
   // before any further spatial use. No legitimate movement is injected.
   a.setTranslation(a.translation())
   const next=guard(),post=status()
   assert(post.fallback==='geometry-epoch'&&next.epoch===old.epoch+1&&post.active===7784&&post.live===527)
   const enabled=[...registry.byHandle.keys()].filter(h=>unsafe(h).isEnabled()).length
   assert(enabled===7784&&fence())
   return {before:pre.active,after:post.active,enabled,step:[pre.steps,post.steps],reason:post.fallback,epoch:[old.epoch,next.epoch]}
 })
 evidence.interlock=fence();evidence.errors=env.errors.length;evidence.complete=evidence.fail.length===0&&evidence.interlock&&!evidence.errors;log()
 console.log('safety',evidence.runs,evidence.fail)
 assert(evidence.complete)
}
