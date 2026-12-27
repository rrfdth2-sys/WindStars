// Independent, measured lift with a synthetic centered shell and port inputs.
// No cached queries. All actual controller commands, feedback and native writes are retained.
import {R,T,pair,g,c,plan,railFrame,mountM02LoadedLiftDevice,loadedThroughRail,digest} from './kit.mjs'
import assert from 'node:assert/strict'
const dt=1/60,V=T.Vector3,near=(a,b)=>Math.abs(a-b)<1e-6,carId='m02.ridge-tide.loaded'
function trial(lane){
 const w=new R.World({x:0,y:-9.81,z:0});w.timestep=dt
 const m=mountM02LoadedLiftDevice(new T.Group(),w,c,g,plan)
 assert(m.labSupportSurvey().positive)
 const canvas={dataset:{}}
 const rail=loadedThroughRail({low:pair.bottom.lane,high:pair.surface.lane,center:g.center,deckLength:c.deckLengthM,world:w,lift:m,startM:1.8,finishM:pair.surface.lane.lengthM-1,commissionedUpperM:pair.surface.lane.lengthM-1,installed:()=>[true,true],canvas,axis:{forward:g.forward,cartId:carId,deckId:plan.id+'.deck'}})
 const at=()=>railFrame(rail.line.routes.main.at(rail.seam)),first=at(),shape=R.ColliderDesc.cuboid(1.2,.36,.65)
 const body=w.createCollider(shape.setTranslation(...first.p.clone().addScaledVector(first.u,.63).toArray()).setRotation(first.q))
 const point=new V(...g.center),up=new V(0,1,0),actor=point.clone().addScaledVector(up,90)
 const pieces={bar:[],pin:[],chock:[]}
 w.forEachCollider(col=>{
  if(col.shapeType()!==R.ShapeType.Cuboid)return
  const a=col.halfExtents()
  for(const [key,d] of Object.entries({pin:[.093,.1,.27],bar:[.11,.105,2.52],chock:[.074,.12,.105]})){
   if([a.x,a.y,a.z].every((v,i)=>near(v*2,d[i])))pieces[key].push(col)
  }
 })
 assert.deepEqual(Object.values(pieces).map(a=>a.length),[6,2,4])
 const part=h=>Object.keys(pieces).find(k=>pieces[k].some(x=>x.handle===h))||'platform'
 const raw=w.colliders.raw,mov=raw.coSetTranslation,upd=w.queryPipeline.update,stats={},tape=[],stages=[]
 let stage='',section='',current=null,scope='',decline=null,brake=0,moving=0,firstMotion,lastMotion,throws=0
 raw.coSetTranslation=function(h,x,y,z){
  if(scope==='lift'){
   const p=w.colliders.get(h).translation(),kind=part(h)
   current.total++
   if(p.x!==Math.fround(x)||p.y!==Math.fround(y)||p.z!==Math.fround(z)){
    current.change[kind]=(current.change[kind]??0)+1
   }
  }
  return mov.call(this,h,x,y,z)
 }
 w.queryPipeline.update=function(...a){const out=upd.apply(this,a);if(scope)current.index[scope]++;return out}
 for(const k of ['castRay','castShape','intersectionWithShape']){
  const f=w.queryPipeline[k]
  w.queryPipeline[k]=function(...a){if(scope==='lift')current.calls[k]=(current.calls[k]??0)+1;return f.apply(this,a)}
 }
 w.updateSceneQueries()
 for(let n=1;n<=3250;n++){
  const before=m.view(),f=at()
  current={n,total:0,change:{},calls:{},index:{lift:0,shell:0,solve:0}}
  if(lane==='missing-low-pin'&&n===1){
   const low=pieces.pin.sort((a,b)=>a.translation().y-b.translation().y)[0]
   const z=new V(0,0,1).applyAxisAngle(up,-Math.atan2(g.forward[2],g.forward[0]))
   low.setTranslation(new V().copy(low.translation()).addScaledVector(z,.15));w.updateSceneQueries()
   assert(!m.fixtures().berthLock[0])
  }
  if(!decline&&lane!=='through'&&before.phase==='transfer'&&before.v===1.2){
   decline={at:n,y:before.y,v:before.v}
   if(['bar','chock','pin'].includes(lane)){
    const obj=pieces[lane][0],p=new V().copy(obj.translation())
    const dir=lane==='pin'?new V(0,0,1).applyAxisAngle(up,-Math.atan2(g.forward[2],g.forward[0])):up
    obj.setTranslation(p.addScaledVector(dir,.13));w.updateSceneQueries()
    const r=m.fixtures()
    assert(lane==='pin'?!r.allBoltsClear:lane==='bar'?!r.gateClosed.every(Boolean):!r.chockLocked)
   }
  }
  const seated=lane==='identity'&&!!decline
  scope='lift'
  rail.step(dt,{s:rail.seam,v:0,arm:'brake',position:f.p,seat:f.p,actor:seated?f.p:actor,seated,body,emptyGrant:!(lane==='withdraw'&&decline),emptyStart:n===1})
  const p=JSON.parse(canvas.dataset.m02LiftRide),view=m.view(),now=at()
  if(now.p.y!==f.p.y){
   scope='shell';body.setTranslation(now.p.clone().addScaledVector(now.u,.63));body.setRotation(now.q);w.updateSceneQueries()
  }
  scope='solve';w.step();scope=''
  assert.equal(current.index.lift,1);assert.equal(current.index.solve,1)
  assert(Math.abs(body.translation().y-(m.datum()[1]+.63))<.00001)
  if(p.dy!==0){
   firstMotion??=n;lastMotion=n;moving++
   assert(p.owner===carId&&!p.rider&&p.empty&&p.closed.every(Boolean)&&p.boltsClear&&p.clamped&&!p.free&&!p.pins.some(Boolean)&&!p.gate.some(Boolean)&&!p.permit&&p.custody==='deck')
  }
  if(p.movingWithPin) throws++
  if(decline&&p.dy!==0)brake++
  if(p.phase==='landing'&&p.dy!==0)assert(!p.pins.some(Boolean))
  if(p.gate[1])assert(p.pins[1]&&p.align[1])
  const key=JSON.stringify([p.phase,p.gate,p.closed,p.pins,p.boltsClear,p.clamped,p.free,p.permit,!!p.dy])
  if(key!==stage){stage=key;stages.push([n,...JSON.parse(key)])}
  const tag=p.phase+'/'+(p.dy?'moving':'rest')
  const agg=stats[tag]??={steps:0,index:{},changed:{},writes:0,calls:{},zeroPose:0}
  agg.steps++;agg.writes+=current.total
  if(!Object.keys(current.change).length)agg.zeroPose++
  for(const [source,result] of [[current.index,agg.index],[current.change,agg.changed],[current.calls,agg.calls]])for(const [k,v] of Object.entries(source))result[k]=(result[k]??0)+v
  tape.push([n,p.phase,p.y,p.v,p.dy,p.pins,p.closed,p.gate,p.clamped,p.free,p.boltsClear,p.permit,current])
  if(lane==='missing-low-pin'&&n===1){assert(!p.permit&&view.owner===null&&view.phase==='dock');break}
  if(decline&&view.phase==='fault'){assert.equal(p.v,0);break}
  if(view.phase==='dock'&&view.side==='high'&&n>3170){assert(p.permit);break}
 }
 const final=m.view(),s={lane,steps:tape.length,moving,firstMotion,lastMotion,phase:final.phase,side:final.side,y:final.y,v:final.v,decline,brake,movingWithPin:throws,hash:digest(JSON.stringify(tape)),stats,stages}
 assert.equal(throws,0)
 if(lane==='through')assert(moving===3019&&final.side==='high'&&final.phase==='dock'&&near(final.y,c.measuredRiseM))
 else if(lane!=='missing-low-pin'){
  assert(final.phase==='fault')
  if(lane==='withdraw')assert(brake===69&&near(final.y-decline.y,.68575))
  else assert(brake===0&&final.y===decline.y)
 }
 w.free()
 return s
}
const lanes=['through','withdraw','bar','pin','chock','identity','missing-low-pin']
console.log(JSON.stringify({scope:'Component only. Measured native lift, synthetic cart at seam, two port inputs true. No rail dispatch or complete game world.',hz:60,rise:c.measuredRiseM,trials:lanes.map(trial)},null,2))

