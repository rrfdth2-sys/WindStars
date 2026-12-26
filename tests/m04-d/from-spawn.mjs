// Native round trip from Adventure's own constructor. No fixture or restored pose.
// This never drives a live game. Inputs are bounded walking vectors, with no run or jump.
import * as T from 'three'
import assert from 'node:assert/strict'
import {writeFileSync as write} from 'node:fs'
import {boot,json,hash} from './world.mjs'
import {engine} from './fixture.mjs'
import {settlement} from './settlement.mjs'
import {atlas} from './survey.mjs'

const mode=process.argv[2]??'on',screen=process.argv.includes('--screen')
assert(['on','off'].includes(mode))
const cfg=json('tests/m04-d/from-spawn.json')
const recipe=json('studio/examples/m04-d/swallow-pass.json')
const model=json('src/preview/m04-d/swallow-pass.generated.json')
const trip=[...cfg.approach,...recipe.route,...cfg.approach.slice().reverse()]
const pivot=cfg.approach.length,photoIndex=pivot+18
assert.deepEqual(trip[0],[0,115])
assert.deepEqual(recipe.route[0],recipe.route.at(-1))
const key='windstars.m04d.session.swallow-pass.v1'
const h=await boot({withRail:!screen})
const {scene,mod,game,world,rail,phys,canvas}=h
const V=T.Vector3,up=new V(0,1,0),ray=new V(),p=game.p
const start=p.clone(),dir=new V(),prev=p.clone()
const camera=new T.PerspectiveCamera(53,16/9,.1,260)
const target=new V(),back=new V()
const sight=new V(...recipe.sight).sub(new V(...model.stops.at(-1).at).addScaledVector(up,1.46)).normalize()
const pitch=Math.asin(sight.y),yaw=Math.atan2(-sight.x,sight.z)
const survey=atlas(),messages=[],events=[],positions=[],waypoints=[]
const aim=(o,d,l)=>h.lod.clearance(o,d,phys.ray(o,d,l))
const bounds=new T.Box3(),original=JSON.stringify(h.book.data)
const count=()=>[phys.world.bodies.len(),phys.world.colliders.len()]
let mounted
try{
  assert.equal(p.x,0);assert.equal(p.z,115)
  game.warp=()=>{throw Error('reposition after default spawn')}
  world.restore=()=>{throw Error('restore forbidden during the default-start walk')}
  const before=count()
  if(mode==='on'){
    const {mountRidge}=await mod('preview/m04-d/ridge')
    mounted=mountRidge({scene,world,collection:h.scenery.scene,height:h.land.height,clearance:aim,
      toast:m=>messages.push({tick:clock.ticks,text:m})},{visual:true,discovery:true},canvas.dataset)
  }
  assert.deepEqual(count(),before)
  await settlement(h)
  const census=count()
  let trains=null,guard=null
  if(rail){
    const {armColdForge}=await mod('cartography/m02-forge-cold-cohort.local')
    armColdForge(phys,canvas)
    guard=JSON.parse(canvas.dataset.m02ForgeCold)
    assert(guard.armed&&guard.cold&&guard.activeForge===2&&guard.retained===52211)
    rail.updateUI()
    trains=JSON.parse(canvas.dataset.m02DualTrains)
    assert(trains.length===3&&trains.every(row=>row[2]===0))
  }
  const enemy=game.foes.find(f=>f.home.x===113&&f.home.z===34)
  assert(enemy&&enemy.metal)
  const closest={out:Infinity,back:Infinity}
  const viaduct={headMin:Infinity,footMax:0,gapMin:Infinity,through:0}
  const anomalies=[],damage=[],stopIndices=[0,pivot,photoIndex,trip.length-pivot-1,trip.length-1]
  let n=0,length=0,largest=0,minHealth=game.health,head=Infinity,minRail=Infinity,maxFoot=0
  let air=0,blocked=0,water=0,settle=0,early=0,rev=0,photo,previousHP=game.health
  const clock=engine(h,({ticks,transported})=>{
    assert(!transported&&!rail?.busy())
    const walk=phys.grounded&&!game.air&&!game.climb&&!game.fly&&!game.glide&&!game.swim
    const delta=p.distanceTo(prev)
    assert(delta<.33,'discontinuity '+delta)
    prev.copy(p);bounds.expandByPoint(p)
    mounted?.step(p,walk)
    positions.push([ticks,...p.toArray(),+walk,game.health,...enemy.root.position.toArray()])
    if(n===0&&!walk){settle++;return}
    assert.equal(world.layer(p),'L0')
    length+=delta;largest=Math.max(largest,delta)
    const wet=!!h.waters.sample(p,0,.02)
    const stand=phys.canStand(p)
    const ground=p.y-phys.surface(p.x,p.y,p.z)
    const room=.24+phys.ray(ray.copy(p).addScaledVector(up,.24),up,3.76)
    head=Math.min(head,room);maxFoot=Math.max(maxFoot,Math.abs(ground))
    const d=p.distanceTo(enemy.root.position)
    const approach=n<photoIndex?'out':'back'
    closest[approach]=Math.min(closest[approach],d)
    if(game.health<previousHP)damage.push({ticks,n,p:p.toArray(),d,hp:game.health})
    previousHP=game.health
    minHealth=Math.min(minHealth,game.health)
    if(!walk)air++
    if(!stand)blocked++
    if(wet)water++
    if((!walk||!stand||wet||room<2.10||Math.abs(ground)>.25)&&anomalies.length<10){
      const q={ticks,n,p:p.toArray(),walk,stand,wet,room,ground,wall:phys.wall,anim:game.anim}
      anomalies.push(q);console.log('inspect',JSON.stringify(q))
    }
    const beneath=p.x>=91&&p.x<=99&&p.z>34&&p.z<48
    if(beneath||ticks%5===0){
      const gap=survey.gap(p)
      minRail=Math.min(gap.distance,minRail)
      if(beneath){
        viaduct.headMin=Math.min(viaduct.headMin,room)
        viaduct.footMax=Math.max(viaduct.footMax,Math.abs(ground))
        viaduct.gapMin=Math.min(viaduct.gapMin,gap.distance)
        if(gap.at.id==='I02'&&gap.at.xyz[1]>p.y+2.15&&Math.abs(gap.at.xyz[0]-p.x)<.12)viaduct.through++
      }
    }
    if(n>pivot&&n<photoIndex-2&&mounted?.base.session.snapshot().collected.length)early++
    if(n>=photoIndex-1&&n<=photoIndex+1){
      target.copy(p).addScaledVector(up,1.46)
      camera.rotation.set(-pitch,-yaw,0,'YXZ')
      camera.getWorldDirection(back).negate()
      const range=Math.max(.09,aim(target,back,6.47)-.22)
      assert(range>2.15,'unexpected shoulder correction at pine')
      camera.position.copy(target).addScaledVector(back,range)
      camera.lookAt(target);camera.updateMatrixWorld(true)
      mounted?.draw(camera,0,false,true,1/60)
      if(n===photoIndex){
        const screenPositions=model.wings.map(w=>new V(...w.center).project(camera))
        const gap=screenPositions[0].clone().sub(screenPositions[1]);gap.z=0
        photo={eye:camera.position.toArray(),target:target.toArray(),range,pitch,yaw,gap:gap.length(),ndc:screenPositions.map(v=>v.toArray())}
      }
    }
    const current=mounted?.base.session.snapshot().revision
    if(current&&current!==rev){
      rev=current;events.push({tick:ticks,rev,p:p.toArray(),note:messages.at(-1)?.text})
    }
    if(rail&&ticks%30===0){
      rail.updateUI()
      assert.deepEqual(JSON.parse(canvas.dataset.m02DualTrains),trains)
    }
  })
  for(const [x,z] of trip){
    let best=Infinity,stall=0
    const dist=()=>Math.hypot(x-p.x,z-p.z)
    const loop=n>=pivot&&n<pivot+recipe.route.length
    const stop=loop||n===0||n===trip.length-1
    const radius=loop ? .145 : stop ? .14 : x>=92&&x<=96&&z<=40 ? .16 : .53
    while(dist()>radius){
      if(best-dist()>.013){best=dist();stall=0}
      if(++stall>98||clock.ticks>16000)throw Error('blocked '+JSON.stringify({n,x,z,p:p.toArray(),hp:game.health,wall:phys.wall,anim:game.anim}))
      const bridge=p.x>104&&p.x<110&&p.z>-3&&p.z<37
      const stride=bridge&&phys.wall ? .4 : p.x>91.5&&p.x<99&&p.z<40 ? .76 : 1
      dir.set(x-p.x,0,z-p.z).normalize().multiplyScalar(Math.min(stride,stop?dist()*1.6:1))
      clock.step(dir)
    }
    const rest=n===0?15:n===photoIndex?60:n===trip.length-1?20:0
    for(let i=0;i<rest;i++)clock.step()
    const point={n,tick:clock.ticks,p:p.toArray(),hp:game.health,region:world.identify(p)}
    waypoints.push(point)
    if(stopIndices.includes(n)||n%10===0)console.log('walk',n,clock.ticks,...point.p.map(v=>+v.toFixed(2)),minHealth,air,blocked)
    n++
  }
  const reward=mounted?.base.session.snapshot()??null
  const report={lane:'M04-D',world:h.receipt.source.world,build:h.receipt.result.sha256,mode,screen,
    inputHash:hash(JSON.stringify(trip)),spawn:start.toArray(),returns:p.toArray(),gap:start.distanceTo(p),
    posesRestored:0,relocations:0,trains,before,census,settle,ticks:clock.ticks,length,largest,
    bounds:[bounds.min.toArray(),bounds.max.toArray()],minHealth,damage,closest,blocked,air,water,head,maxFoot,
    minRail,viaduct,waypoints,anomalies,events,messages,photo,reward,early,trace:hash(JSON.stringify(positions))}
  if(process.env.M04D_AUDIT)write(process.env.M04D_AUDIT,JSON.stringify(report,null,2)+'\n')
  console.log('result',JSON.stringify({gap:report.gap,length,head,maxFoot,air,blocked,water,minHealth,closest,viaduct,damage,early,rev}))
  assert.deepEqual([...localStorage.data],[])
  assert.equal(JSON.stringify(h.book.data),original)
  assert.deepEqual([...sessionStorage.data.keys()],mode==='on'?[key]:[])
  assert(report.gap<.3&&settle<15&&clock.ticks>5000)
  assert(viaduct.through>=2&&viaduct.headMin>2.15&&head>=2.1&&maxFoot<.25)
  assert.equal(air+blocked+water+early,0)
  assert.equal(minHealth,100)
  assert.equal(damage.length,0)
  if(mode==='on'){
    assert.deepEqual(reward,JSON.parse(sessionStorage.getItem(key)))
    assert.equal(reward.revision,5)
    assert.deepEqual(reward.collected,['windstars.m04d.swallow-pass.star.001'])
    assert.equal(events.length,5)
  }
  if(process.env.M04D_COMPARE){
    const b=json(process.env.M04D_COMPARE)
    assert(!screen&&!b.screen&&mode!==b.mode)
    for(const key of ['world','build','inputHash','trace','waypoints','photo','trains','viaduct','closest','census'])assert.deepEqual(report[key],b[key])
  }
  console.log('PASS',mode,screen?'screen only':'native with M02',report.trace)
}finally{mounted?.dispose();await h.v.close()}
