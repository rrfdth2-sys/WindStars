import assert from 'node:assert/strict'
import {host,sha} from './host.mjs'

import {appendFileSync} from 'node:fs'
import {join} from 'node:path'
await host(async({stats,service,r,game,p,d,book,save,tick,guard,w,R,T,phys,frame,world,waters,scene,out,land,put,hero,mod})=>{
 assert(!stats.original)
 const events=[],trace=[],details=[],V=T.Vector3,up=new V(0,1,0),down=new V(0,-1,0),zero=new V(),Q=new T.Quaternion()
 const q=()=>JSON.parse(d.m02DualTrains),others=q().slice(1)
 const panel=()=>document.body.children.find(x=>x.id==='m02-rail-controls'&&!x.hidden)
 const button=k=>panel().querySelector('[data-m02="'+k+'"]')
 const speed=()=>panel()?.children.find(x=>x.dataset?.m02SpeedPanel==='1')
 const snap=()=>({n:stats.ticks,s:q()[0][1],v:q()[0][2],pose:p.toArray(),phase:d.m02RidePhase,owner:d.m02DualActive,
   arm:speed()?.dataset.arm,command:speed()?.dataset.command,reason:speed()?.dataset.reason,rev:+d.m02RideRevision,
   station:d.m02Station,collider:phys.capsule.isEnabled(),block:d.m02Blocker??null,notice:panel()?.querySelector('output').textContent})
 const log=(name,obj={})=>{
   const row={name,...snap(),...obj};events.push(row)
   appendFileSync(join(out,'events.local.jsonl'),JSON.stringify(row)+'\n')
   console.log(name,row.n,row.s,row.v,row.notice,guard().active)
 }
 const key=(code,pressed=true)=>assert(r.keyEvent({code,repeat:false},pressed))
 const step=(n=1)=>{
   while(n--){
    tick();const state=q(),[id,s,v]=state[0]
    assert.equal(id,'m02.silver-foothills');assert.deepEqual(state.slice(1),others)
    assert(!d.m02Blocker&&r.busy()&&!phys.capsule.isEnabled())
    assert.equal(d.m02DualActive,id)
    const f=frame(s),seat=new V(-.18,.999,0).applyQuaternion(f.q).add(f.p)
    const err=r.mounted()?p.distanceTo(seat):null
    assert(err===null||err<.00005)
    if(trace.length)assert(Math.abs(trace.at(-1)[1]-s)<.052)
    trace.push([stats.ticks,s,v,err,+d.m02RideRevision,d.m02RidePhase,phys.center])
    if(stats.ticks%250===0)console.log('motion',stats.ticks,s,v,guard().active)
    assert(stats.ticks<5200)
   }
 }
 log('station')
 assert(game.localUse());step(38);assert(r.mounted())
 const validSave=JSON.stringify(save())
 log('boarded')
 key('KeyW')
 while(q()[0][1]<9.5)step()
 key('KeyW',false)
 const speedBefore=q()[0][2]
 key('KeyF');step();key('KeyF',false)
 assert(r.mounted()&&q()[0][2]>0&&speedBefore>0)
 log('refuse-moving',{speedBefore})
 const park=()=>{for(let i=0;i<145&&q()[0][2]!==0;i++)step();step(12);assert.equal(q()[0][2],0)}
 park()
 const at=q()[0][1]
 key('KeyW');key('KeyS');step(20);key('KeyS',false);step(15);key('KeyW',false);step(4)
 assert.equal(q()[0][1],at)
 log('conflict-held')
 const refuse=label=>{
  const ss=q()[0][1],rev=d.m02RideRevision
  assert(!d.m02Station&&speed().dataset.arm==='brake'&&q()[0][2]===0)
  key('KeyF');step(2);key('KeyF',false);step(34)
  assert(d.m02RideRevision===rev&&r.mounted()&&q()[0][1]===ss)
  assert.equal(JSON.stringify(save()),validSave)
  log('refused-'+label)
 }
 refuse('near')
 // Predict only when to press the standard manual brake. Never write physical state.
 const projected=()=>{
  let [,s,v]=q()[0]
  for(let i=1;i<=150&&v>0;i++){
   const drag=.19+.072*v+Math.min(1,i/60/.23)*2.35
   v=Math.max(0,v+(-2.9*frame(s).f.y-drag)/60)
   s+=v/60
  }
  return s
 }
 for(const [target,label] of [[39.31,'foothills'],[80.98,'north'],[91.55,'lake'],[114.5,'east']]){
   key('KeyW')
   for(let i=0;projected()<target;i++){assert(i<1500);step()}
   key('KeyW',false)
   const brake=panel().children.find(b=>b.dataset?.m02==='brake')
   assert(brake&&brake.onclick&&!brake.disabled&&!brake.hidden)
   log('braking-'+label,{prediction:projected()})
   brake.click();park()
   log('parked-'+label,{braking:projected()})
   if(label!=='north'){refuse(label);continue}
   break
 }
 const s=q()[0][1],f=frame(s)
 assert.equal(s,81.00395234690369)
 const {entersCorridor,inPatch}=await mod('cartography/m02-dry-step')
 const from=new V(1,0,-1),to=new V(5,3,3)
 const guards=[!inPatch(80.759999),!inPatch(81.04001),!inPatch(NaN),inPatch(s),
    entersCorridor(new V(-5,1,0),new V(8,1,0),from,to,.15),
    entersCorridor(new V(0,2,2),new V(.9,2,2),from,to,.15),
    !entersCorridor(new V(-5,4,0),new V(8,4,0),from,to,.15),
    entersCorridor(new V(NaN,1,1),to,from,to,.15)]
 assert(guards.every(Boolean))
 globalThis.weather54=false
 refuse('wet')
 globalThis.weather54=true
 const frames=[],walking=[],mesh=hero.actor.getObjectByName('Liora'),local=new T.Matrix4().makeRotationFromQuaternion(f.q).setPosition(f.p).invert()
 const bodyBones=['pelvis','chest','foot1','foot-1','calf1','calf-1','hand1','hand-1']
 const check=(name,index)=>{
    const old=frames.at(-1)
    const n=stats.ticks
    const pos=p.toArray(),seat=game.prev.distanceTo(p)
    const worldPos=b=>b.getWorldPosition(new V()).applyMatrix4(local)
    const pose=bodyBones.map(x=>worldPos(hero.bone(x)).toArray())
    const root=worldPos(hero.root)
    hero.root.updateMatrixWorld(true);mesh.skeleton.update()
    const matrix=local.clone().multiply(mesh.matrixWorld)
    const v=new V(),g=mesh.geometry,attr=g.attributes.position
    let count=0,touch=0,bottom=Infinity,dist=Infinity,lowBar=Infinity,deepest=0
    const important={}
    for(let i=0;i<attr.count;i++){
      mesh.getVertexPosition(i,v).applyMatrix4(matrix)
      bottom=Math.min(bottom,v.y)
      const dx=Math.abs(v.x)-1.18,dz=Math.abs(Math.abs(v.z)-.58)-.050,dy=Math.abs(v.y-1.01)-.032
      if(dx<=0&&dz<=0)lowBar=Math.min(lowBar,v.y)
      const gap=Math.hypot(Math.max(dx,0),Math.max(dy,0),Math.max(dz,0))
      dist=Math.min(dist,gap)
      if(gap===0){
        const part=mesh.skeleton.bones[g.attributes.skinIndex.getX(i)]?.name||'other'
        important[part]=(important[part]??0)+1
        count++;deepest=Math.max(deepest,-Math.max(dx,dz,dy))
      }
      if(Math.abs(v.x)<=1.145&&Math.abs(Math.abs(v.z)-.58)<=.04&&Math.abs(v.y-.80)<=.185)touch++
    }
    const row={name,n,index,pos,phase:d.m02RidePhase,owner:d.m02DualActive,serial:+d.m02RideRevision,
      busy:r.busy(),capsule:phys.capsule.isEnabled(),grounded:phys.grounded,seat,
      root:root.toArray(),bones:pose,bottom,lowBar:Number.isFinite(lowBar)?lowBar:null,count,touch,dist,deepest,important}
    frames.push(row)
    appendFileSync(join(out,'bones.local.jsonl'),JSON.stringify(row)+'\n')
    assert(seat<.13)
    if(old&&old.n===n-1)assert(new V(...old.pos).distanceTo(p)<.13)
    assert.equal(q()[0][1],s);assert.equal(q()[0][2],0);assert.deepEqual(q().slice(1),others)
 }
 function transfer(name,n=62,weatherAt=0){
    for(let j=1;j<=n;j++){
       if(weatherAt&&j===weatherAt)globalThis.weather54=false
       tick();check(name,j)
       if(j===1||j%15===0||j===n)console.log(name,j,snap().phase,p.toArray(),snap().notice)
       if(j===1)assert(r.busy()&&!r.mounted())
       if(j<n)assert(!r.mounted()&&r.busy()&&!phys.capsule.isEnabled())
    }
    globalThis.weather54=true
    log(name+'-end')
 }
 // Interrupt once after actual departure. Reverse only on the checked segments.
 button('exit').click()
 transfer('withdraw',48,25)
 assert(r.mounted()&&q()[0][1]===s&&JSON.stringify(save())===validSave)
 step(5)
 key('KeyF');key('KeyF',false)
 transfer('exit')
 assert(!r.busy()&&phys.grounded&&phys.capsule.isEnabled()&&!d.m02Station)
 const landing=p.clone(),landingAnchor=JSON.stringify(save())
 assert(landing.distanceTo(new V(36.342713891,3.510489304,-66.67440593))<.0001)
 const recover=(label)=>{
   const loc=save(),restored=world.restore(loc)
   assert(loc.layer==='L0'&&loc.region==='windstars.base.site.mirror'&&restored&&restored.distanceTo(p)<.045)
   return {label,region:loc.region,layer:loc.layer,deviation:restored.distanceTo(p)}
 }
 const recovery=[recover('landed')]
 const walk=(dir=zero)=>{
   tick(1,dir.clone())
   const row=[stats.ticks,...p.toArray(),p.distanceTo(landing),+phys.grounded,+phys.capsule.isEnabled(),+r.busy(),+(d.m02CanBoard==='true'),+game.air]
   walking.push(row)
   appendFileSync(join(out,'walk.local.jsonl'),JSON.stringify(row)+'\n')
   assert(!r.busy()&&phys.capsule.isEnabled()&&phys.grounded&&!game.air&&game.health===100)
   assert.equal(q()[0][1],s);assert.equal(q()[0][2],0);assert.deepEqual(q().slice(1),others)
 }
 for(let i=0;i<12;i++)walk()
 console.log('settled',p.toArray(),d.m02CanBoard)
 const dir=f.right.clone().negate()
 for(let i=0;p.distanceTo(landing)<2.94;i++){assert(i<170);walk(dir.clone().multiplyScalar(.6))}
 for(let i=0;i<20;i++)walk()
 const far=p.distanceTo(landing)
 assert(far>2.94&&!r.board()&&d.m02CanBoard!=='true')
 log('explore-refuse-far',{far})
 recovery.push(recover('exploring'))
 for(let i=0;i<210;i++){
    const aim=landing.clone().sub(p).setY(0)
    if(aim.length()<.040)break
    walk(aim.normalize().multiplyScalar(Math.max(.14,Math.min(.62,p.distanceTo(landing)*.83))))
 }
 for(let i=0;i<22;i++)walk()
 log('returned',{miss:p.distanceTo(landing),canBoard:d.m02CanBoard})
 assert(p.distanceTo(landing)<.18&&d.m02CanBoard==='true'&&phys.grounded)
 recovery.push(recover('return'))
 const back=p.toArray()
 const lastFoot=JSON.stringify(save())
 assert(game.localUse());transfer('board')
 assert(r.mounted()&&JSON.stringify(save())===lastFoot&&lastFoot!==validSave)
 step(6)
 key('KeyS')
 for(let i=0;q()[0][1]>80.54;i++){assert(i<155);step()}
 key('KeyS',false)
 log('departed')
 assert(q()[0][2]<-.1)
 panel().children.find(b=>b.dataset?.m02==='brake').click();park()
 assert(q()[0][1]<80.76)
 const beforeAdjacent=d.m02RideRevision
 key('KeyF');step(2);key('KeyF',false);step(32)
 assert(r.mounted()&&beforeAdjacent===d.m02RideRevision)
 log('refuse-adjacent')
 assert.equal(JSON.stringify(save()),lastFoot)
 put('trace.local.json',JSON.stringify(trace))
 put('copy.local.json',JSON.stringify(Object.fromEntries(localStorage.data)))
 return {status:'NATIVE_COMPLETED',steps:stats.ticks,guards,events,landing:landing.toArray(),far,back,recovery,others,
    vertices:mesh.geometry.attributes.position.count,bones:mesh.skeleton.bones.length,order:bodyBones,
    walking,frames,trace:sha(JSON.stringify(trace)),peak:Math.max(...trace.map(x=>Math.abs(x[2])))}
})
