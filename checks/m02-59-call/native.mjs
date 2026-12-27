// W52, isolated patched candidate, fresh result directory, original 57 synthetic trip, 55 cold adapter, [brake]
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {join,resolve,dirname,relative} from 'node:path'
import {createHash} from 'node:crypto'
const sha=b=>createHash('sha256').update(b).digest('hex'),json=f=>JSON.parse(read(f))
const [old,candidate,out,prior,adapter]=process.argv.slice(2,7).map(f=>resolve(f))
const brake=process.argv[7]==='brake',local=name=>new URL(name,import.meta.url)
const build=json(local('build.json')),before=json(local('before.json'))
assert.deepEqual(json(join(candidate,'result.json')),build)
assert.equal(build.patch,sha(read(local('station.patch'))))
assert.equal(build.prior57,before.stats.source)
assert.equal(sha(read(adapter)),'79dc585526306ad4061984e061abd87d95ddbeba577c6cb57bb45134a2bed41d')
const priorFile=join(prior,'copy.local.json'),seed=sha(read(priorFile))
assert.equal(seed,'92fd917a6fa0c38e591c1559a797577a19dff46fd89afed8a15db35c8d19b6ec')
assert.equal(sha(read(join(prior,'result.json'))),'2d7e2c9a993c363ed573ecf11a935eb676c6ccca8f8e994da669905690af4195')
assert.equal(sha(read(local('before.tsv'))),before.trace)
const priorRows=read(local('before.tsv'),'utf8').trim().split('\n').slice(1).map(x=>x.split('\t'))
process.argv[5]=relative(dirname(out),prior)
const {host}=await import(adapter)
await host(async({service,stats,p,d,w,r,world,phys,tick,game,T,R,waters,guard,put,save,book,scene,frame})=>{
 const V=T.Vector3,zero=new V(),down=new V(0,-1,0),Q=new T.Quaternion()
 assert(stats.source===build.source&&stats.files===850&&stats.flags===36)
 assert.deepEqual(stats.origin,before.stats.origin)
 const calls=()=>JSON.parse(d.m02DualTrains),stock=calls(),[owner,origin]=stock[0]
 assert.deepEqual(stock,before.stock)
 const id='m02.mirror-lake.north-bank',stop=service.berths.find(x=>x.id===id),end=stop.sM
 assert.equal(end,before.sourceStop)
 const deck=new V(...before.platform),rail=service.line.routes.main
 const root=scene.children.find(a=>a.name===owner),start=frame(origin)
 const model=root.children.find(a=>a.isGroup&&a.position.distanceTo(start.p)<.00001&&a.children.length>12)
 assert(model&&model.children.filter(x=>x.material?.color?.getHex()===0xcd9b59).length===2)
 const solid=c=>c.isEnabled()&&!c.isSensor()&&c.handle!==phys.capsule.handle
 const shellAt=f=>f.p.clone().addScaledVector(f.u,.63)
 const home=shellAt(start),body=w.intersectionWithShape(home,Q,new R.Ball(.01),undefined,undefined,undefined,undefined,
   c=>solid(c)&&c.shapeType()===R.ShapeType.Cuboid&&home.distanceTo(c.translation())<1e-5)
 assert(body&&Math.abs(body.halfExtents().x-1.20)<1e-5)
 const initialHandle=body.handle
 const panel=()=>document.body.children.find(a=>a.id==='m02-rail-controls'&&!a.hidden)
 const yard=()=>document.body.children.find(a=>a.id==='m02-unified-yard-controls')
 const btn=k=>panel()?.querySelector('[data-m02="'+k+'"]')
 const call=document.body.children.flatMap(a=>a.children).find(a=>a.dataset.m02==='call')
 const visible=k=>!!btn(k)&&!btn(k).disabled&&!btn(k).hidden
 const caption=()=>panel()?.querySelector('output').textContent
 const enabled=()=>!!panel()&&!call.disabled&&!call.hidden
 const motion=()=>JSON.parse(call.dataset.motion)
 const events=[],refused=[],travel=[],transfer=[]
 const mark=name=>{
   const e={name,n:stats.ticks,stock:calls()[0],pose:p.toArray(),caption:caption()??null,phase:d.m02RidePhase,
     canCall:enabled(),calling:r.calling(),canBoard:visible('board'),mounted:r.mounted(),canExit:visible('exit'),
     motion:call.dataset.motion?motion():null,active:d.m02DualActive,grounded:phys.grounded,collider:phys.capsule.isEnabled()}
   events.push(e);console.log(name,e.n,e.stock,e.caption)
 }
 const deckStrip=json('studio/examples/m02/mirror-lake.earthwork.json').strips.find(a=>a.stopId===id&&a.kind==='platform')
 const deckHash=sha(Buffer.from(new Float32Array(deckStrip.rows.flatMap(q=>[...q.left,...q.right])).buffer))
 const feet=()=>{
   const hit=w.castRayAndGetNormal(new R.Ray(p.clone().add(new V(0,.4,0)),down),.9,true,undefined,undefined,undefined,undefined,solid)
   assert(hit&&hit.normal.y>.84&&Math.abs(hit.timeOfImpact-.4)<.1&&!game.air&&phys.grounded&&phys.capsule.isEnabled()&&!r.busy())
   assert(!game.climb&&!phys.wall&&!waters.sample(p,game.time)&&world.layer(p)==='L0'&&!world.inside(p))
   for(let j=0;j<=8;j++){
     const a=j*Math.PI/4,rad=j===8?0:.30
     assert(!waters.surface(p.x+rad*Math.cos(a),p.z+rad*Math.sin(a),game.time))
   }
   assert(!w.intersectionWithShape(phys.body.translation(),Q,new R.Capsule(.56,.30),undefined,undefined,undefined,undefined,solid))
   return hit
 }
 let maxGap=0,maxShell=0,maxModel=0,maxStep=0,topSpeed=0
 const check=()=>{
   const snapshot=calls(),[,s,v]=snapshot[0],f=frame(s),g=guard()
   assert.equal(snapshot[0][0],owner);assert.deepEqual(snapshot.slice(1),stock.slice(1))
   assert.equal(body,w.getCollider(initialHandle));assert(body.isValid()&&solid(body)&&model.parent===root&&model.visible)
   const err=shellAt(f).distanceTo(body.translation()),m=f.p.distanceTo(model.position)
   assert(err<1e-5&&m<1e-8&&Math.abs(f.q.dot(model.quaternion))>.99999)
   maxShell=Math.max(maxShell,err);maxModel=Math.max(maxModel,m)
   assert(!d.m02Blocker||brake);assert(yard().hidden&&!g.fallbacks&&g.bufferCount===2&&g.vehicles===5&&g.lifts===2)
   assert.equal(JSON.parse(d.m02TideShaft).closedPort,'m02.ridge-link.run.end')
   const points=JSON.parse(d.m02JadeMirror)
   assert(!points.handed&&!points.authorized&&!points.public&&points.device.phase==='closed'&&points.device.readings.every(q=>q.locked&&q.seated&&!q.steel))
   return g
 }
 assert(!panel()&&!r.board()&&call)
 call.onclick();assert(!r.calling());refused.push('off-platform')
 mark('cold')
 let length=0,firstOffer=0
 for(const [leg,[x,z]] of before.path.entries()){
   const e=new V(x,0,z)
   for(let j=0;;j++){
     const u=e.clone().sub(p).setY(0),gap=u.length()
     if(gap<.075)break
     const pace=leg!==2?.65:gap<.92&&gap>.27?.84:.73
     u.normalize().multiplyScalar(Math.min(pace,gap*1.8))
     assert(j<600)
     const a=p.clone();tick(1,u);check();const h=feet()
     const old=priorRows[stats.ticks-7]
     assert.equal(+old[0],stats.ticks)
     assert.deepEqual([u.x,u.z,...p.toArray(),h.normal.y,h.timeOfImpact-.4].map(v=>+v.toFixed(9)),[...old.slice(2,7),old[8],old[9]].map(Number))
     length+=a.distanceTo(p)
     assert.deepEqual(calls(),stock);assert(!visible('board')&&!r.calling())
     if(enabled()){assert(deck.distanceTo(p)<=1.36&&old[7]==='platform');firstOffer||=stats.ticks}
   }
 }
 for(let j=0;j<16;j++){const a=p.clone();tick();check();feet();length+=a.distanceTo(p)}
 assert.deepEqual(p.toArray(),before.at);assert(enabled()&&firstOffer&&stats.ticks===286&&d.m02DualActive===owner)
 assert(!r.board()&&!game.localUse()&&!r.busy()&&!r.calling())
 mark('ready')
 const waitPos=p.clone(),position=save()
 assert.deepEqual(position,world.locate(waitPos,0))
 assert(world.restore(position).distanceTo(waitPos)<.1)
 const copy=JSON.stringify(Object.fromEntries(localStorage.data)),writers=globalThis.changed54.length
 put('copy.local.json',copy)
 const dry=()=>{assert.deepEqual(calls(),stock);assert(enabled()&&!r.calling()&&!r.busy()&&phys.chunks.size===9)}
 function denied(name,install){
   dry()
   const clear=install()
   try{call.click();assert(!r.calling(),name);assert.deepEqual(calls(),stock);assert(!r.busy())}
   finally{clear()}
   r.updateUI();dry();refused.push(name);console.log('reject',name)
 }
 // Only this test's transient, standalone obstruction is removed. No owned scenery, steel or point is changed.
 const box=s=>{
   const c=frame(s).p,obstacle=phys.box(c.x,c.y+1.0,c.z,1,1,1)
   w.updateSceneQueries()
   return ()=>{w.removeCollider(obstacle,false);w.updateSceneQueries()}
 }
 denied('wet-before-click',()=>{globalThis.weather54=false;return ()=>{globalThis.weather54=true}})
 denied('occupied-destination',()=>box(end))
 denied('obstacle-beyond-lookahead',()=>box(service.berths[1].sM))
 // Negative observation only. Suppress a seam support ray, never invent a positive observation.
 let miss=0
 denied('missing-boundary-support',()=>{
   const previous=w.castRayAndGetNormal
   w.castRayAndGetNormal=function(ray,max,...args){
     if(max===.37&&new V().copy(ray.origin).distanceTo(frame(stats.seam).p)<.6){miss++;return null}
     return previous.call(this,ray,max,...args)
   }
   return ()=>{w.castRayAndGetNormal=previous}
 })
 assert(miss>0)
 const deckCollider=feet().collider
 assert.equal(sha(Buffer.from(deckCollider.vertices().buffer)),deckHash)
 const startStep=stats.ticks
 const callOnce=()=>{
   assert(enabled()&&!r.calling())
   call.click();assert(r.calling()&&call.disabled&&!r.busy()&&!r.board())
   call.onclick();assert(r.calling()&&!r.board())
 }
 callOnce();assert.deepEqual(calls(),stock)
 refused.push('duplicate-before-first-step')
 const crossings=[],transitions=[]
 let last=origin,priorSpeed=0,firstMotion=0,topAt=0,duplicates=0,resume=null,wall=null
 let z=0
 while(r.calling()){
   tick();assert(stats.ticks-startStep<2400)
   const g=check(),hit=feet()
   assert.equal(hit.collider,deckCollider);assert.equal(d.m02DualActive,owner)
   assert(!r.mounted()&&!r.busy()&&game.p.distanceTo(waitPos)<.005&&globalThis.changed54.length===writers)
   const [tickId,odometer,arm,reason,interventions]=motion(),[,s,v,n]=calls()[0]
   const here=frame(s),delta=s-last
   assert(tickId===stats.ticks-startStep&&v>=0&&v<=3.1&&delta>=0&&delta<=3.1/60+1e-9)
   assert(Math.abs(s-origin-odometer)<1e-8&&interventions===0)
   if(!brake&&Math.abs(delta-v/60)>1e-8)assert(s===end&&v===0&&delta<=priorSpeed/60+.0004)
   if(delta&&!firstMotion)firstMotion=stats.ticks
   if(v>topSpeed){topSpeed=v;topAt=stats.ticks}
   maxStep=Math.max(maxStep,delta);maxGap=Math.max(maxGap,Math.abs(hit.timeOfImpact-.4))
   const key=pos=>[Math.floor(pos.x/32),Math.floor(pos.z/32)]
   const chunks=new Set()
   for(const [cx,cz] of [key(p),key(frame(last).p)])for(let x=cx-1;x<=cx+1;x++)for(let z=cz-1;z<=cz+1;z++)chunks.add(x+','+z)
   if(r.calling()&&!brake&&delta>0){
     assert.equal(chunks.size,phys.chunks.size)
     for(const k of chunks)assert(phys.chunks.get(k)?.[0].isEnabled())
   }
   if(r.calling()){
     assert(!enabled()&&!visible('board')&&!r.board()&&!visible('exit'))
     if(!brake){assert(d.m02StopMode==='AUTO'&&d.m02Target===id&&!d.m02Blocker)}
     if(tickId%75===30){call.onclick();assert(r.calling()&&!r.board()&&!r.busy());duplicates++}
   }
   for(const seam of service.seams)if(last<seam.railM&&s>=seam.railM)crossings.push([stats.ticks,seam.link.id,seam.railM,last,s,v])
   if(n!==transitions.at(-1)?.[1])transitions.push([stats.ticks,n,s])
   travel.push([stats.ticks,s,v,odometer,n,...model.position.toArray(),g.active,phys.chunks.size,+d.m02Queries,
     +r.calling(),+visible('board'),arm,reason])
   if(tickId%300===0)console.log('moving',tickId,s,v,n,g.active)
   last=s;priorSpeed=v
   if(brake){
     if(z===0&&s>6){z=1;globalThis.weather54=false;mark('dry-lost')}
     if(z===1&&!r.calling()){
       assert(s<8&&v===0&&arm==='brake'&&!visible('board'));mark('dry-stop')
       globalThis.weather54=true;r.updateUI();resume=s;callOnce();z=2
     }else if(z===2&&s>resume+3){
       z=3;wall={s:s+6,remove:box(s+6)};mark('obstacle-added')
     }
     if(z===3&&!r.calling()){
       assert(!v&&arm==='brake'&&s+2.2<wall.s&&!visible('board'));mark('obstacle-stop');wall.remove();z=4
     }
   }
 }
 const tsv=(filename,header,rows)=>{
   const data=header+'\n'+rows.map(r=>r.map(v=>typeof v==='number'?+v.toFixed(9):v).join('\t')).join('\n')+'\n'
   put(filename,data);return sha(data)
 }
 const trace=tsv('motion.tsv','step\ts\tv\ttravel\tlegs\tx\ty\tz\tactive\tchunks\tcasts\tcalling\tboard\tarm\treason',travel)
 const metrics={seed,checkpoint:sha(copy),approach:{length,firstOffer,steps:286-6,deckHash,at:waitPos.toArray()},
   owner,id,origin,end,startStep,firstMotion,topSpeed,topAt,maxGap,maxShell,maxModel,maxStep,duplicates,
   crossings,transitions,refused,events,trace,steps:travel.length,other:stock.slice(1),seamMisses:miss}
 if(brake){
   assert(z===4&&resume&&wall&&last>resume)
   return {...metrics,mode:'abort',restartAt:resume,obstacleAt:wall.s,stop:last}
 }
 assert(!r.calling()&&last===end&&visible('board')&&d.m02Station===id&&phys.chunks.size===9)
 assert(duplicates>0&&crossings.length===2&&motion()[2]==='brake'&&motion()[4]===0&&motion()[3]==='BERTH')
 mark('at-rest')
 const arrived=calls(),seat=new V(-.18,.999,0).applyQuaternion(frame(end).q).add(frame(end).p)
 const sample=(count,action)=>{
   for(let j=0;j<count;j++){
     tick();check();assert.deepEqual(calls(),arrived);assert(!r.calling()&&!enabled())
     if(!r.busy())assert.equal(feet().collider,deckCollider)
     if(r.mounted())assert(p.distanceTo(seat)<.00005)
     transfer.push([stats.ticks,action,d.m02RidePhase,...p.toArray(),+r.busy(),+r.mounted(),+phys.capsule.isEnabled(),+visible('board'),+visible('exit')])
   }
 }
 sample(12,'settle');assert(visible('board'))
 call.onclick();assert(!r.calling());refused.push('already-here')
 btn('board').click();assert(r.busy()&&!r.mounted())
 call.onclick();assert(!r.calling());refused.push('boarding')
 sample(32,'board');assert(r.mounted()&&visible('exit'));mark('seated')
 call.onclick();assert(!r.calling());refused.push('occupied')
 sample(8,'seated')
 assert(r.keyEvent({code:'KeyF',repeat:false},true));assert(r.keyEvent({code:'KeyF',repeat:false},false))
 sample(32,'exit');assert(!r.busy()&&visible('board'));mark('alighted')
 sample(16,'wait');assert(visible('board')&&p.distanceTo(deck)<.03)
 assert.deepEqual(book.data.position,world.locate(new V(...events.at(-1).pose),0))
 assert.equal(sha(read(priorFile)),seed)
 mark('settled')
 const poses=tsv('transfer.tsv','step\taction\tphase\tx\ty\tz\tbusy\tmounted\tcapsule\tboard\texit',transfer)
 return {...metrics,mode:'full',poses,seat:seat.toArray(),final:p.toArray()}
})
