import {createHash} from 'node:crypto'
import {writeFileSync as write} from 'node:fs'
const [out,which,input,extra]=process.argv.slice(2)
const baseKey='windstars.save.2',data=JSON.parse(read(input))
if(which==='rider')data.position={region:'windstars.base.network.tide-hall',layer:'L-2',xyz:[15.98,.474,.76],yaw:0}
if(['tide','trip'].includes(which))data.position={region:'windstars.base.site.silver',layer:'L0',xyz:[49.5,19.589317319238802,-182.057755],yaw:0}
const val=JSON.stringify(data),reserve=JSON.stringify(JSON.parse(read(extra)))
const old=[[baseKey,val],['wind-stars-v1','{"open":[0,1],"found":[5,20]}'],['windstars.backup.pre2','{"open":[0],"found":[5]}'],['windstars.backup.import',val],
 ['windstars.u01-g-copy-v2.'+baseKey,val],['windstars.u01-g-ridge-link-copy-v2.'+baseKey,val],
 ['windstars.m02-coach47.windstars.u01-g-m02-unified-copy-v2.'+baseKey,reserve],['windstars.u01-g-jade-mirror-copy-v2.'+baseKey,reserve]]
const cpu=()=>{const t=process.threadCpuUsage();return t.user+t.system}
function measureNative(w){
 const perf={solve:0,index:0,ns:0,ni:0,sw:0,iw:0,step:0,nstep:0,ww:0}
 for(const [obj,key,n,c,t] of [[w,'step','nstep','step','ww'],[w.physicsPipeline,'step','ns','solve','sw'],[w.queryPipeline,'update','ni','index','iw']]){
   const actual=obj[key]
   obj[key]=function(...a){const x=cpu(),t0=performance.now();try{return actual.apply(this,a)}finally{perf[t]+=performance.now()-t0;perf[c]+=cpu()-x;perf[n]++}}
 }
 return perf
}
const j=x=>JSON.parse(x??'null')
const course=async({mod,membership,game,scene,canvas,axes,m04d,m04tour,handle,phys,world,hero,school,zone,perf,copy,book})=>{
 const d=canvas.dataset,w=phys.world,step=1/60,p=game.p
 const state=()=>[...p.toArray(),phys.grounded,handle.busy(),handle.mounted(),d.m02RidePhase,d.m02DualActive,d.m02Station,d.m02AvatarCollider,j(d.m02DualTrains)?.[2]]
 function tick(n){
   const dir=new T.Vector3(axes.x,0,axes.z)
   const riding=handle.tick(step)
   if(!riding)game.tick(dir,false,false,0)
   world.tick(p)
   const safe=!riding&&!handle.busy()&&phys.grounded&&!game.air&&!game.climb&&!game.glide&&!game.fly&&!game.swim
   m04d.step(p,safe)
   if(m04tour.active())m04tour.step(p,safe,0,!!handle.busy())
   school.tick(step,p,2)
   hero.root.position.copy(p);hero.root.rotation.y=game.yaw;phys.draw(0)
   handle.restoreHero()
   hero.update(step,n*step,game.anim,Math.hypot(game.v.x,game.v.z),phys,!game.air,game.traversalAnim,game.motion,0)
   handle.draw(0);handle.updateUI();zone.tick(n*step,step)
 }
 assert.equal(typeof canvas.__p0Guard53,'function')
 const h=()=>canvas.__p0SealedRead(),regions=()=>canvas.__p0SolverRead()
 const digest=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex')
 const reads=()=>[h().queries,h().fullIndexes]
 const measurements=[],actions=[],marks=[],feed=createHash('sha256')
 const t0=performance.now(),beginCpu=cpu()
 let phase='settle',n=0
 function advance(count){
   for(let i=0;i<count;i++){
     const prev={...perf},[q,b]=reads()
     const cc=cpu(),start=performance.now()
     tick(++n)
     const wall=performance.now()-start,total=cpu()-cc,now=h(),r=regions()
     assert.equal(perf.ns-prev.ns,1,'Every tick must solve')
     assert.equal(perf.nstep-prev.nstep,1,'One authoritative step')
     assert(!now.fallback&&now.buffers.length===2&&now.buffers.every(Boolean),JSON.stringify([n,now.fallback,now.buffers,now.active,canvas.__p0Guard53().fallbacks,state()]))
     assert.equal(now.steps,n)
     const row=[n,phase,total,wall,perf.solve-prev.solve,perf.sw-prev.sw,perf.index-prev.index,perf.iw-prev.iw,
       perf.step-prev.step,perf.ww-prev.ww,perf.ni-prev.ni,now.queries-q,now.fullIndexes-b,w.colliders.len(),now.active,r.masked]
     measurements.push(row)
     const v=[state(),d.m02Cart,d.m02Blocker,d.m02RailMotion,d.m02RideRevision,now.buffers]
     feed.update(JSON.stringify(v)+'\n')
   }
 }
 function mark(label){
   const g=canvas.__p0Guard53(),s=h(),u=canvas.__p0Motion83(),b=canvas.__p0Cabin85(),z=regions()
   const r=j(d.m02JadeMirror),y=j(d.m02RecoveredForge),f=j(d.m02TideShaft)
   assert(g.vehicles===5&&g.lifts===2&&g.owned===7784&&!g.fallbacks&&!s.fallback)
   assert(!u.revokes&&!u.refused&&!u.revoked&&!b.failure)
   assert(!y.routable&&f.noPublicRouting&&r.asset==='33c3546382de0fc80de75d4b37e500555c8a88d14a4898dff21b6969fe6b0868'&&!r.firstFault&&r.held&&!r.retired&&!r.authorized&&!r.public)
   for(const [key,val]of old)assert.equal(localStorage.getItem(key),val)
   let enabled=0,triangles=0,meshes=0,survivors=0
   // Read the pre-arm membership only. Explicitly count any later unknown
   // colliders. No live global enumeration and no query to force a wake.
   const baseline=h()
   membership.forEach(c=>{if(!c.isValid())return;survivors++;enabled+=+c.isEnabled();if(c.shapeType()===6){meshes++;triangles+=(c.indices()?.length??0)/3}})
   assert.deepEqual(h(),baseline,'observation changed the sealed roster')
   const pos=state(),call=j(d.m02TideCall),sw=j(d.m02TideSwitch)
   const stamp={n,label,pos,enabled,unobserved:w.colliders.len()-survivors,bodies:w.bodies.len(),total:w.colliders.len(),meshes,triangles,masked:z.masked,
    remaining:z.remaining,activated:z.activated,full:s.fullIndexes,queries:s.queries,local:canvas.__p0LocalRead().stepBuilds,
    owned:g.owned,active:s.active,buffers:s.buffers,vehicles:g.vehicles,lifts:g.lifts,
    call:call&&[call.calling,call.fault],lock:sw?.real?.locked,held:r.held,retired:r.retired,asset:r.asset,
    resident:process.memoryUsage().rss,oldKeys:old.length}
   marks.push(stamp);console.log('mark',n,label,JSON.stringify(pos),stamp.call,stamp.lock,enabled,z.masked,s.fullIndexes)
   if(!stamp.held||stamp.retired!==0)throw Error('Unexpected release')
 }
 function button(k){
    const ui=nodes.find(x=>x.id==='m02-rail-controls'&&!x.hidden)
    assert(ui,'No active rail controls')
    const candidate=nodes.filter(x=>x.dataset.m02===k&&x.parent===ui&&!x.hidden&&!x.disabled&&typeof x.onclick==='function')
    if(candidate.length!==1)console.log('controls',k,nodes.filter(x=>x.parent===ui&&x.dataset?.m02).map(b=>[b.dataset.m02,!!b.hidden,!!b.disabled,typeof b.onclick]))
    assert.equal(candidate.length,1,k)
    return candidate[0]
 }
 function press(k){
    const b=button(k),e={isPrimary:true,button:0,pointerId:1,detail:1,target:b,preventDefault(){},stopPropagation(){}}
    actions.push([n,k]);b.onpointerdown?.(e);b.onpointerup?.(e);b.onclick(e)
 }
 function walk(x,z,count){
    actions.push([n,'axes',x,z]);axes.x=x;axes.z=z;advance(count)
 }
 advance(48);mark('ready')
 assert(phys.grounded&&!handle.busy()&&phys.capsule.isEnabled())
 if(which==='walk'||which==='probe'){
   const origin=p.clone()
   phase='walk';walk(0,1,72);mark('forward');assert(origin.distanceTo(p)>.5)
   phase='coast';walk(0,0,24);mark('released')
   assert(!handle.busy()&&phys.grounded&&phys.capsule.isEnabled())
 }else if(which==='rider'){
   const cycle=tag=>{
    assert.equal(d.m02Station,'m02.tide-ledge.b');assert(phys.canStand(p))
    phase='boarding';press('board');advance(54);mark(tag+'-ride')
    assert(handle.mounted()&&handle.busy()&&!phys.capsule.isEnabled())
    phase='seated';advance(24);mark(tag+'-seat')
    phase='exit';press('exit');advance(54);mark(tag+'-walk')
    assert(phys.grounded&&!handle.busy()&&phys.capsule.isEnabled()&&phys.canStand(p))
    assert(j(d.m02ShaftDismount)?.capsuleEnabled);button('board')
   }
   cycle('first')
   const a=p.clone()
   phase='walk';walk(1,0,8);walk(0,0,12);mark('out')
   const dx=a.distanceTo(p);assert(dx>.06&&dx<1.34&&phys.grounded)
   walk(-1,0,8);walk(0,0,12);mark('back');assert(a.distanceTo(p)<dx)
   cycle('second')
 }else{
   phase='call';press('call');advance(24);mark('called')
   assert(j(d.m02TideCall).calling&&j(d.m02DualTrains)[2][2]>0&&!handle.busy())
   phase='approach';advance(240);mark('approach')
   phase='west';advance(96);mark('west')
   assert(j(d.m02TideSwitch).real.locked==='west'&&!handle.mounted()&&phys.grounded)
   if(which==='tide'){
     phase='braking';press('stop-tide');advance(84);mark('stopped')
     assert.equal(j(d.m02TideCall).fault,'user-stop')
     assert.equal(j(d.m02DualTrains)[2][2],0)
     const stopped=j(d.m02DualTrains)[2]
     phase='hold';advance(84);mark('held');assert.deepEqual(j(d.m02DualTrains)[2],stopped)
   }
 }
 const result={which,marks,actions,n,elapsed:performance.now()-t0,cpu:cpu()-beginCpu,
    highWaterKiB:process.resourceUsage().maxRSS,simSeconds:n/60,course:feed.digest('hex'),
    fields:['n','phase','tickCpuUs','tickMs','solveCpuUs','solveMs','indexCpuUs','indexMs','stepCpuUs','stepMs','updates','queries','rebuilds','total','activeForge','masked'],
    measurements}
 write(join(out,'samples.json'),JSON.stringify(result),{flag:'wx'})
 console.log('complete',n,result.course)
}
await withHost(null,null,course,'tour',ls=>{for(const [k,v]of old)ls.setItem(k,v)})
