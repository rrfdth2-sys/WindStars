// Replay the existing map choices and Adventure inputs from a new character.
// Test-only. No debug actor setters. CPU camera samples are not WebGL proof.
import assert from "node:assert/strict"
import {mkdirSync,writeFileSync,appendFileSync} from "node:fs"
import {join} from "node:path"
import {scenario,walk} from "./scenario.mjs"
import {bindTour} from "./journal.mjs"
import {json,digest} from "../../tools/m04-a/pins.mjs"

const [recovery,atlas,recipe,out,prior]=process.argv.slice(2)
assert(out,"RECOVERY RAIL_ATLAS WALK_BACK_RECIPE NEW_DIR [PREVIOUS_DIR]")
const spec=json(recipe)
assert(spec.schema==="windstars.forge.m04.walk-back.1"&&spec.world==="windstars"&&spec.mode==="tour"&&spec.units==="m")
mkdirSync(out,{mode:0o700})
const write=(file,data)=>writeFileSync(join(out,file),JSON.stringify(data,null,2)+"\n",{mode:0o600,flag:"wx"})
const record=event=>{
  appendFileSync(join(out,"route.ndjson"),JSON.stringify(event)+"\n",{mode:0o600})
  if(event.kind!=="way"||event.index%5===0)console.log(event.kind,event.road,event.index,event.tick,event.p,event.visited??event.stamp??"")
}
const surface=json("studio/examples/m04-a/meadow-pair.json").sites
const mine=json("studio/examples/m04b-lamina.json").sites
const previous=prior&&json(join(prior,"result.json"))
if(prior)assert(previous.status==="PASS"&&previous.recipe===digest(spec)&&previous.end?.ground)
await scenario(recovery,atlas,async s=>{
  const {mod,world,game,phys,canvas,book,r,pos,m,scene,T,lod}=s,p=game.p
  const {walks,watch}=await mod("preview/m04-tour/paths")
  const {copyPrefix}=await mod("core/u01-v2-copy"),{SLOT}=await mod("core/save")
  const events=[],stamps=[],returns=[],changes=[],visited=[],stats={checked:0,refused:0,air:0,longestAir:0,wall:0,climb:0,groundGapM:0,movingCapsuleOff:0,wet:0}
  const ui=await bindTour(s,e=>{if(e.message)events.push(e)})
  const {g}=ui
  const detail=()=>({...pos(),region:world.identify(p),stand:phys.canStand(p),visited:g.snapshot().visited})
  const idle=n=>{for(let k=0;k<n;k++)s.step()}
  const origin=detail()
  idle(20)
  const camp=()=>{
    const q=detail(),c=canvas.forgeColdReadOnly()
    assert(q.stand&&q.ground&&!r.busy()&&phys.capsule.isEnabled()&&!g.active())
    assert(q.layer===spec.origin.layer&&q.region===spec.origin.region&&q.min===100)
    assert(Math.hypot(p.x,p.z-115)<.45&&c.buffersEnabled&&c.retained===52211)
    assert.deepEqual(q.visited,visited)
    return {...q,buffers:c.buffersEnabled,retained:c.retained,active:c.activeForge}
  }
  const start=camp()
  record({kind:prior?"reload":"spawn",...start})
  if(prior){
    const errorM=p.distanceTo(new T.Vector3(...previous.end.p))
    assert(errorM<.25&&book.data.position&&start.visited.length===0)
    assert.equal(ui.select("01").leg,"meadow")
    assert.equal(ui.select("×").leg,undefined)
    assert.equal(ui.select("03").leg,"mines")
    assert.equal(ui.select("×").leg,undefined)
    const result={status:"PASS",scope:"Fresh native process, previous private V2, no restored tour counters",start,errorM,end:camp(),events}
    write("reload.json",result)
    return
  }
  assert(!book.data.position&&Math.hypot(origin.p[0],origin.p[2]-115)<.001)
  let air=0
  const go=s.step
  s.step=(...args)=>{
    const foot=go(...args)
    if(!phys.capsule.isEnabled())stats.movingCapsuleOff++
    if(phys.wall)stats.wall++
    if(game.climb&&stats.climb++===0)record({kind:"climb",...detail()})
    if(game.swim)stats.wet++
    if(!phys.grounded){stats.air++;stats.longestAir=Math.max(stats.longestAir,++air)}else air=0
    assert(!game.fly&&!game.swim&&!game.glide&&!r.busy()&&game.health===100&&phys.capsule.isEnabled())
    if(pos().tick%6===0||!phys.grounded){
      stats.checked++
      if(!phys.canStand(p)&&stats.refused++===0)record({kind:"refused",...detail()})
      const gap=Math.abs(p.y-phys.surface(p.x,p.y,p.z))
      stats.groundGapM=Math.max(stats.groundGapM,gap)
    }
    const last=changes.at(-1),layer=world.layer(p),region=world.identify(p)
    if(!last||last.layer!==layer||last.region!==region)changes.push({...pos(),region})
    return foot
  }
  // Report the real scene's tile/host and a CPU visibility sanity check, independently of the journal.
  function sight(item,v,yaw){
    const zone=m.zones.find(z=>z.id===item.tile),node=scene.getObjectByName(zone.tile)
    const source=surface.find(t=>t.site===item.tile)??mine.find(t=>t.prefix===item.tile)
    assert(source?.seed===item.seed&&zone.layer===v.layer&&node&&world.identify(p)===item.region)
    const cam=new T.PerspectiveCamera(53,16/9,.07,950),eye=p.clone()
    eye.y+=1.46
    cam.rotation.set(-.115,-yaw,0,"YXZ")
    const back=cam.getWorldDirection(new T.Vector3()).negate(),boom=(world.inside(p)?2.82:6.25)+.22
    const range=Math.max(.09,lod.clearance(eye,back,phys.ray(eye,back,boom))-.22)
    cam.position.copy(eye).addScaledVector(back,range)
    cam.lookAt(eye);cam.updateMatrixWorld(true)
    s.a.update(cam,2,zone.layer!=="L0")
    for(const t of s.b.tiles)t.lod.update(cam)
    node.updateWorldMatrix(true,true)
    const ndc=new T.Vector3(v.look[0],v.y+1.46,v.look[1]).project(cam).toArray()
    const frustum=new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse))
    const groups=[]
    node.traverseVisible(o=>{
      if(o.isMesh&&frustum.intersectsObject(o)&&(!o.isInstancedMesh||o.count>0))groups.push(o.name)
    })
    assert(groups.length&&ndc.every(n=>Math.abs(n)<1),"missing measured geometry "+item.tile)
    return {tile:zone.tile,seed:item.seed,groups,range,ndc}
  }
  function observe(road,index,item){
    const v=watch[road][index]
    const [x,z]=v.look,yaw=Math.atan2(x-p.x,p.z-z)+.11
    assert(v.stamp===item.stamp&&g.snapshot().index===index)
    ui.look(yaw+Math.PI);idle(28)
    const before=detail()
    assert(before.stand&&before.ground&&before.layer===v.layer)
    assert.deepEqual(before.visited,visited)
    const visible=sight(item,v,yaw)
    ui.look(yaw);idle(12)
    assert.deepEqual(g.snapshot().visited,visited)
    g.pause();idle(12)
    assert.deepEqual(g.snapshot().visited,visited)
    idle(17)
    visited.push(item.stamp)
    const now=detail()
    assert.deepEqual(now.visited,visited)
    assert(now.stand&&now.ground&&now.hp===100&&now.region===item.region)
    const row={kind:"observation",road,index,stamp:item.stamp,yaw,footErrorM:Math.hypot(p.x-walks[road][index][0],p.z-walks[road][index][1]),before:before.visited,afterSplitHold:before.visited.length,visible,...now}
    stamps.push(row);record(row)
  }
  function travel(road,first,last,sites){
    for(let i=first;i<=last;i++){
      const v=watch[road]?.[i],stop=v&&!visited.includes(v.stamp)
      walk(s,[walks[road][i]],{eps:stop ? .54 : .19})
      const row={kind:"way",road,index:i,...detail()}
      record(row)
      assert(row.stand&&row.min===100)
      if(stop){
        const site=sites.find(k=>k.stamp===v.stamp)
        assert(site,"unexpected stop "+v.stamp)
        observe(road,i,site)
      }
    }
  }
  for(const route of spec.routes){
    const {leg,sites,badge}=route,path=walks[leg],first=ui.select(badge)
    assert(first.leg===leg&&first.index===1)
    const last=route.return==="loop"?path.length-1:Number(Object.keys(watch[leg]).find(k=>watch[leg][k].stamp===sites.at(-1).stamp))
    assert(Number.isInteger(last)&&last>0)
    travel(leg,1,last,sites)
    if(route.return!=="loop"){
      const home=ui.select(route.return)
      assert.equal(home.leg,"return")
      assert.equal(home.index,path.length-1-last)
      travel("return",home.index,walks.return.length-1,sites)
    }
    idle(24)
    console.log("section",leg,stats,g.snapshot())
    const end=camp()
    assert(sites.every(v=>end.visited.includes(v.stamp)))
    returns.push(end);record({kind:"home",road:leg,...end})
  }
  const end=camp(),timing=s.timing()
  assert(!stats.climb&&!stats.refused&&!stats.movingCapsuleOff&&!stats.wet&&stats.groundGapM<.3&&timing.maxDelta<.22)
  assert(!r.yardTransferSaveTarget?.())
  book.data.position=world.locate(p,0);assert(book.persist())
  const stored=Object.fromEntries([...localStorage.data].filter(([key])=>key.startsWith(copyPrefix)))
  assert.deepEqual(JSON.parse(stored[copyPrefix+SLOT]),book.data)
  write("camp.slot.local.json",stored)
  const result={status:"PASS",world:spec.world,recipe:digest(spec),scope:"Single native session from spawn, ordinary Adventure + Rapier + WorldCore inputs, Node UI and CPU camera. No WebGL or Android.",start,stamps,returns,stats,changes,events,timing,end}
  write("result.json",result)
  console.log("PASS",end,stats)
},prior?(store=>{
  const seed=json(join(prior,"camp.slot.local.json"))
  for(const [k,v] of Object.entries(seed)){
    assert(k.startsWith("windstars.u01-g-m02-unified-copy-v2.")&&typeof v==="string")
    store.setItem(k,v)
  }
}):undefined)
