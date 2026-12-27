// Fresh 286 checkpoint, native UI click() handler. Insert only negative observations or transient test boxes.
// Never move the player, override a successful clearance, change a switch or modify an owned collider.
import assert from 'node:assert/strict'
import {readFileSync as read,writeFileSync as write} from 'node:fs'
import {dirname,join,resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {createHash} from 'node:crypto'
const [old,gameDir,out]=process.argv.slice(2,5).map(x=>resolve(x))
const sha=b=>createHash('sha256').update(b).digest('hex'),root=dirname(out)
const raw=read(join(root,'drivers/cold.mjs'),'utf8')
assert.equal(sha(raw),'a5995aac1d96c3e32af638d8c828892b3746f0617e25e589cd239d272e84958b')
assert.equal(sha(read(join(root,'full/copy.local.json'))),'4ba5b1188f3b2ef0d5e13b6ca620c286f044c9719fb5a9f95e9e9c90baf78a30')
const adapter=join(root,'drivers/deny-host.mjs')
write(adapter,raw.replace('&&!d.m02DualActive)','&&d.m02DualActive==="m02.silver-foothills")'),{flag:'wx'})
process.argv[5]='full'
const {host}=await import(pathToFileURL(adapter))
await host(async({canvas,game,phys,r,d,p,tick,T,w,stats,waters})=>{
  const V=T.Vector3,deck=new V(...JSON.parse(read(join(root,'drivers/before.json'))).platform)
  const trains=d.m02DualTrains,events=[],counts={stand:0,shape:0,remote:0,release:0,blocked:0}
  const button=document.body.children.flatMap(u=>u.children).find(u=>u.dataset.m02==='call')
  const panel=()=>document.body.children.find(u=>u.id==='m02-rail-controls'&&!u.hidden)
  const offered=()=>!!panel()&&!button.hidden&&!button.disabled&&d.m02DualActive==='m02.silver-foothills'
  const label=()=>panel()?.querySelector('output').textContent??null
  const still=()=>assert(!r.calling()&&!r.busy()&&!phys.railWindow&&phys.chunks.size===9&&d.m02DualTrains===trains)
  const ready=()=>{still();assert(offered()&&label().endsWith('点按请求召车 · 将核验站位与线路'))}
  const stand=phys.canStand,shape=w.intersectionsWithShape,stream=phys.stream
  phys.canStand=function(...a){counts.stand++;const val=stand.apply(this,a);if(!val)counts.blocked++;return val}
  w.intersectionsWithShape=function(...a){counts.shape++;return shape.apply(this,a)}
  phys.stream=function(...a){if(a[1])counts.remote++;else if(a[1]===null)counts.release++;return stream.apply(this,a)}
  const diff=a=>Object.fromEntries(Object.keys(a).map(k=>[k,counts[k]-a[k]]))
  function negative(name,install,state){
    ready()
    const undo=install(),before={...counts}
    try{
      assert(offered())
      button.click();still()
      const delta=diff(before),after={...counts}
      r.updateUI();still()
      assert.deepEqual(after,counts)
      assert.equal(offered(),state==='prompt')
      if(state==='hidden')assert(!panel())
      if(state==='disabled')assert(button.disabled&&label().includes('请等'))
      if(state==='prompt')ready()
      if(name==='capsule-only')assert(delta.blocked===1&&delta.shape===1&&!delta.remote)
      if(name==='weather-after-scan')assert(delta.stand===2&&delta.remote===21&&delta.release===1)
      else assert(!delta.remote)
      events.push({name,step:stats.ticks,display:state,...delta,calling:r.calling()})
      console.log(name,state,delta)
    }finally{undo()}
    r.updateUI();ready()
  }
  tick(24);ready()
  assert.deepEqual(Object.values(counts),[0,0,0,0,0])
  const box=(q,x,y,z)=>{
    const collider=phys.box(...q.toArray(),x,y,z)
    w.updateSceneQueries()
    return ()=>{w.removeCollider(collider,false);w.updateSceneQueries()}
  }
  // Reach canStand while missing the independent stand-at-centre capsule by >1 cm.
  const v=p.clone().sub(deck).setY(0).normalize()
  const edge=p.clone().addScaledVector(v,.277);edge.y+=.93
  negative('capsule-only',()=>box(edge,.030,.10,.030),'prompt')
  negative('overlapping-floor',()=>box(p.clone().add(new V(0,.020,0)),.26,.020,.26),'hidden')
  negative('missing-contact',()=>{
    const f=w.castRayAndGetNormal
    w.castRayAndGetNormal=function(ray,max,...args){return max===.48?null:f.call(this,ray,max,...args)}
    return ()=>{w.castRayAndGetNormal=f}
  },'hidden')
  negative('water-signal',()=>{
    const f=waters.surface
    waters.surface=()=>({level:p.y+.05})
    return ()=>{waters.surface=f}
  },'hidden')
  negative('air-state',()=>{assert(!game.air);const value=game.air;game.air=true;return ()=>{game.air=value}},'hidden')
  negative('weather-before-scan',()=>{globalThis.weather54=false;return ()=>{globalThis.weather54=true}},'disabled')
  negative('weather-after-scan',()=>{
    const f=phys.stream
    phys.stream=function(...args){
      const ret=f.apply(this,args)
      if(args[1]===null)globalThis.weather54=false
      return ret
    }
    return ()=>{phys.stream=f;globalThis.weather54=true}
  },'disabled')
  // A natural walk across 1.36 m. Run a final stale click just before publishing the next UI state.
  const oldUI=r.updateUI
  let edgeClick=null
  r.updateUI=function(...args){
    if(!edgeClick&&offered()&&p.distanceTo(deck)>1.36){
      const before={...counts}
      button.click();still()
      edgeClick={step:stats.ticks+1,distance:p.distanceTo(deck),...diff(before)}
      assert(!edgeClick.remote)
    }
    return oldUI.apply(this,args)
  }
  const direction=new V(.785,0,.619).normalize()
  function walk(along){
    const goal=deck.clone().addScaledVector(direction,along)
    for(let k=0;k<200;k++){
      const q=goal.clone().sub(p).setY(0),l=q.length()
      if(l<.055)break
      tick(1,q.normalize().multiplyScalar(Math.min(.62,l*1.9)));still()
    }
    tick(12);still()
    assert(p.distanceTo(goal)<.1)
  }
  walk(-2.65)
  assert(edgeClick&&!offered()&&!panel()&&phys.center==='1,-3')
  button.onclick();still()
  walk(0);ready()
  assert.equal(counts.remote,21)
  return {events,edgeClick,counts,restored:true,noAutoRestart:!r.calling(),trainsUnchanged:trains===d.m02DualTrains}
})

