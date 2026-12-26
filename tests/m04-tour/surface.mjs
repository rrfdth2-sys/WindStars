import assert from "node:assert/strict"
import {scenario,walk} from "./scenario.mjs"
import {bindTour} from "./journal.mjs"
import {json,digest} from "../../tools/m04-a/pins.mjs"
import {writeFileSync} from "node:fs"
async function walkSurface(s,ui,out,notify=()=>{}){
  const prior=s.guide.snapshot(),start=s.pos()
  assert(!prior.leg&&start.ground&&start.hp===100)
  const {T,game,phys,world,lod,mod,pos,d,canvas,r}=s,p=game.p
  assert(Math.hypot(p.x,p.z-115)<.28&&phys.canStand(p))
  const {meadow,pass,watch,bridge,swallow}=await mod("preview/m04-tour/paths")
  assert.equal(digest(pass),s.m.routeD)
  const observations=[],waypoints=[],events=[],samples=[]
  let maxDelta=0,wet=0,air=0,minHp=game.health
  const empty=new T.Vector3()
  const cfg=json("src/preview/m04-d/swallow-pass.generated.json")
  const up=new T.Vector3(0,1,0),eye=new T.Vector3(...cfg.stops.at(-1).at).addScaledVector(up,1.46)
  const face=new T.Vector3(...cfg.sight).sub(eye).normalize()
  const cam=new T.PerspectiveCamera(53,16/9,.1,260)
  const crossing=()=>({ticks:0,wet:0,air:0,minFootY:1e3,maxFootY:-1e3,minX:1e3,maxX:-1e3,minHp:100,minEnemyM:1e3})
  const crossings=[crossing(),crossing()]
  const underpass={samples:0,minHead:1e3,standFailures:0,wet:0}
  let leg="camp",i=-1,lastRev=0,near=1e3,aim
  const hold=n=>{for(let k=0;k<n;k++)advance()}
  function advance(input){
    const from=p.clone(),before=performance.now()
    s.step(input??empty)
    samples.push(performance.now()-before)
    maxDelta=Math.max(maxDelta,p.distanceTo(from))
    minHp=Math.min(minHp,game.health)
    if(game.swim)wet++
    if(!phys.grounded)air++
    assert(!r.busy()&&phys.capsule.isEnabled()&&world.layer(p)==="L0")
    if(leg!=="pass")return
    const foe=game.foes.find(f=>f.metal&&Math.abs(f.home.x-113)<.01)
    assert(foe&&foe.hp>0)
    const dist=p.distanceTo(foe.root.position)
    near=Math.min(near,dist)
    if(p.x>=91&&p.x<=99&&p.z>34&&p.z<48){
      underpass.samples++
      const head=.24+phys.ray(p.clone().addScaledVector(up,.24),up,3.76)
      underpass.minHead=Math.min(underpass.minHead,head)
      if(!phys.canStand(p))underpass.standFailures++
      if(game.swim)underpass.wet++
    }
    if(p.x>=103&&p.x<=110&&p.z>=.97&&p.z<=33.01){
      const v=crossings[+(i>bridge.length+swallow.length-2)]
      v.ticks++;if(!phys.grounded)v.air++
      if(game.swim)v.wet++
      v.minFootY=Math.min(v.minFootY,p.y);v.maxFootY=Math.max(v.maxFootY,p.y)
      v.minX=Math.min(v.minX,p.x);v.maxX=Math.max(v.maxX,p.x)
      v.minEnemyM=Math.min(v.minEnemyM,dist);v.minHp=Math.min(v.minHp,game.health)
    }
    if(i===bridge.length-1+18){
      // Ordinary third-person boom and the real clearance query. CPU camera, no WebGL.
      const target=p.clone().addScaledVector(up,1.46)
      const range=Math.max(.09,lod.clearance(target,face,phys.ray(target,face,6.47))-.22)
      assert(range>2.15);cam.position.copy(target).addScaledVector(face,range)
      cam.lookAt(target);cam.updateMatrixWorld(true)
      d.draw(cam,0,false,true,1/60)
      const ndc=cfg.wings.map(w=>new T.Vector3(...w.center).project(cam).toArray())
      aim={eye:cam.position.toArray(),target:target.toArray(),range,ndc}
    }
    if(Math.abs(p.x-140)<28&&p.z<0){
      const snap=d.base.session.snapshot()
      if(snap.revision!==lastRev){
        lastRev=snap.revision
        events.push({tick:pos().tick,p:pos().p,discovered:snap.discovered.length,collected:snap.collected.length})
      }
    }
  }
  // M04-D 683f1c6 tests/m04-d/from-spawn.mjs. Reuse its through turns and stride.
  // No campaign controller accepts waypoints. Inputs are native replay only.
  function follow(n,[x,z]){
    const pivot=bridge.length-1,loop=n>=pivot&&n<pivot+swallow.length
    const stop=loop||n===0||n===pass.length-1
    const radius=loop ? .145 : stop ? .14 : x>=92&&x<=96&&z<=40 ? .16 : .53
    const dir=new T.Vector3(),dist=()=>Math.hypot(x-p.x,z-p.z)
    let best=Infinity,stall=0
    while(dist()>radius){
      if(best-dist()>.013){best=dist();stall=0}
      assert(++stall<=98&&samples.length<16000,"blocked "+[n,x,z,...p.toArray()])
      const span=p.x>104&&p.x<110&&p.z>-3&&p.z<37
      const stride=span&&phys.wall ? .4 : p.x>91.5&&p.x<99&&p.z<40 ? .76 : 1
      dir.set(x-p.x,0,z-p.z).normalize().multiplyScalar(Math.min(stride,stop?dist()*1.6:1))
      advance(dir)
    }
    if(n===0)hold(15)
    if(n===pivot+18)hold(60)
  }
  function route(name,path){
    leg=name
    for(const [n,point] of path.entries()){
      i=n
      if(name==="pass")follow(n,point)
      else walk(s,[point],{advance})
      const v=watch[name]?.[i]
      if(v){
        ui.look(Math.atan2(v.look[0]-p.x,p.z-v.look[1]))
        hold(46)
        observations.push({...pos(),stamp:v.stamp,credited:s.guide.snapshot().visited.includes(v.stamp),stand:phys.canStand(p)})
      }
      if(n===path.length-1)hold(20)
      const row={name,i,...pos(),near,hpMin:minHp,wet,air,visited:s.guide.snapshot().visited}
      waypoints.push(row)
      notify(row)
      if(n%8===0)console.log(name,n,pos().p,pos().hp,s.guide.snapshot())
    }
    const at=pos()
    assert(at.ground&&phys.canStand(p)&&Math.hypot(p.x,p.z-115)<.28)
    return at
  }
  hold(20)
  assert.equal(ui.select("01").leg,"meadow")
  const field=route("meadow",meadow)
  assert.equal(ui.select("02").leg,"pass")
  const end=route("pass",pass)
  const cold=canvas.forgeColdReadOnly()
  samples.sort((a,b)=>a-b)
  const timing={steps:samples.length,p50Ms:samples[Math.ceil(samples.length*.5)-1],p95Ms:samples[Math.ceil(samples.length*.95)-1],
    scope:"native step with HUD observer, excludes camera and renderer",air,maxDelta}
  const result={world:"windstars",lane:"M04-A+B+D",scope:"one continuous native surface walk starting at the meadow",
    start,prior,field,end,observations,events,aim,crossings,near,underpass,routeD:digest(pass),waypoints,tour:s.guide.snapshot(),timing,minHp,wet,cold:{retained:cold.retained,active:cold.activeForge,reason:cold.hotReason,buffers:cold.buffersEnabled}}
  writeFileSync(out,JSON.stringify(result,null,2)+"\n",{flag:"wx"})
  assert(observations.every(e=>e.stand&&e.ground&&e.credited))
  assert(underpass.samples>0&&underpass.minHead>=2.1&&!underpass.standFailures&&!underpass.wet)
  assert(crossings.every(c=>c.ticks>=100&&!c.wet&&c.minFootY>=4&&c.minHp===100))
  assert.equal(end.min,100);assert.equal(result.wet,0)
  assert(near>1.78&&events.at(-1)?.discovered===4&&events.at(-1)?.collected===1)
  assert.deepEqual(result.tour.visited,[...prior.visited,"风梳双岩","霞荫花湾","归燕隘"])
  assert.equal(s.guide.active(),false);assert(cold.buffersEnabled)
  console.log("PASS",field,end,near,result.timing)
  return result
}

const [root,atlas,out,trainReport]=process.argv.slice(2)
assert(root&&atlas&&out&&trainReport,"RECOVERY RAIL_DATA NEW_RESULT TRAIN_RESULT")
const prior=json(trainReport).home.end,copy=json(trainReport+".home.local.json")
assert(prior.min===100&&prior.ground&&prior.layer==="L0")
await scenario(root,atlas,async s=>{
  assert(s.book.data.position)
  const init=s.pos()
  for(let n=0;n<20;n++)s.step()
  const settled=s.pos()
  const error=Math.hypot(...prior.p.map((v,i)=>v-settled.p[i]))
  assert(error<=.25&&settled.ground&&s.phys.canStand(s.game.p))
  console.log("Camp reload",prior,init,settled,error)
  const ui=await bindTour(s,()=>{})
  await walkSurface(s,ui,out)
},storage=>{
  for(const [k,v] of Object.entries(copy)){
    assert(k.startsWith("windstars.u01-g-m02-unified-copy-v2."))
    storage.setItem(k,v)
  }
})
