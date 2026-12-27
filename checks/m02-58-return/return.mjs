// Node 24, existing M02-55 cold adapter and the matching, already-saved private fixture.
// Usage: node return.mjs W52 CANDIDATE OUT PRIOR_RUN COLDHOST
import assert from 'node:assert/strict'
import {readFileSync as read,writeFileSync as write,appendFileSync as append} from 'node:fs'
import {join,resolve,relative,dirname} from 'node:path'
import {createHash} from 'node:crypto'
const hash=b=>createHash('sha256').update(b).digest('hex')
const [old,candidate,out,prior,adapter]=process.argv.slice(2).map(f=>resolve(f))
const json=f=>JSON.parse(read(f))
const priorState=join(prior,'copy.local.json'),priorResult=join(prior,'result.json')
const seedHash=hash(read(priorState)),sourceReport=hash(read(priorResult))
const choices=[
 ['55','9feafeeef50a19194fadc791d3c9394e9c509f7ace2faadd3a4dfda609f0fe4b','caeab974b2aa7e66029ef8287494cf9fcbc4052dbdd0a970ea27adc4b5cbeb85','e455a0a25030079109ea056bdd078e02d4ab746ef02803a4d4d03cd22d8643a2',81.00395234690369],
 ['57','92fd917a6fa0c38e591c1559a797577a19dff46fd89afed8a15db35c8d19b6ec','2d7e2c9a993c363ed573ecf11a935eb676c6ccca8f8e994da669905690af4195','87a6a3c88099faba1e94bd92b8a95e6f308f421cde85fca5ec0f216e5c381bec',79.48771019572304]]
const [id,,,source,s]=choices.find(q=>q[1]===seedHash&&q[2]===sourceReport)??[]
assert(id,'Expected original synthetic dry-ground save and its native trip record')
const orig=json(priorResult),returned=orig.events.find(e=>e.name==='returned')
assert.equal(source,orig.stats.source);assert.equal(json(join(candidate,'result.json')).source,source)
assert(returned.s===s&&returned.phase==='walk'&&returned.v===0&&returned.collider&&returned.station==='')
assert.deepEqual(returned.pose,orig.back)
const initial=json(priorState),prefix='windstars.u01-g-m02-unified-copy-v2.',key=prefix+'windstars.save.2'
const legacy=Object.entries(initial).filter(([k])=>!k.startsWith(prefix))
assert.equal(legacy.length,6);assert.equal(Object.keys(initial).length,8)
const hostText=read(adapter,'utf8')
assert.equal(hash(hostText),'79dc585526306ad4061984e061abd87d95ddbeba577c6cb57bb45134a2bed41d')
// Keep the original restore, SaveBook, movement, guards and control wiring.
// Only record the six idle settling steps before the cold adapter hands over.
const needle='tick(6);assert(phys.grounded'
assert.equal(hostText.split(needle).length,2)
const observed=hostText.replace(needle,`stats.restored=p.toArray();stats.settle=[]
  for(let j=0;j<6;j++){
    tick()
    stats.settle.push([stats.ticks,...p.toArray(),+phys.grounded,+phys.capsule.isEnabled(),+game.air,+r.busy(),+!!d.m02DualActive,guard().active])
  }
  assert(phys.grounded`)
process.argv[5]=relative(dirname(out),prior)
const {host}=await import('data:text/javascript;base64,'+Buffer.from(observed).toString('base64'))
await host(async({world,mod,service,stats,frame,r,d,p,T,w,phys,R,guard,save,book,waters,game,tick,put,land,scene,nature})=>{
 assert.equal(stats.source,source);assert.equal(stats.files,850);assert.equal(stats.flags,36)
 assert.equal(globalThis.changed54.length,0)
 assert.deepEqual(book.data,JSON.parse(initial[key]));assert.equal(localStorage.getItem(key),initial[key])
 const V=T.Vector3,zero=new V(),down=new V(0,-1,0),Q=new T.Quaternion(),up=new V(0,1,0)
 const coldError=p.distanceTo(new V(...orig.back)),seed=book.data.position
 assert(coldError<.001&&world.identify(p)===seed.region&&seed.layer==='L0')
 const previous=world.locate(new V(...orig.back),seed.yaw)
 assert.deepEqual(previous,seed)
 const stock=()=>JSON.parse(d.m02DualTrains),trains=stock()
 const home='m02.silver-foothills',berth=home+'.foot'
 assert.deepEqual(trains,[[home,3.6,0,0],...orig.others])
 assert.equal(stats.owners[0],home)
 const stationSpec=k=>json('studio/examples/m02/'+k+'.route.json').construction
 const stops=service.berths.map(b=>{
   const part=stationSpec(b.id.split('.')[1]),spec=part.stop??part.stops.find(x=>x.id===b.id)
   assert.equal(spec.id,b.id)
   const marker=frame(b.sM).p
   return {id:b.id,title:b.title,s:b.sM,deck:spec.platform.center,rail:marker.toArray(),distance:p.distanceTo(new V(...spec.platform.center)),hasStock:Math.abs(trains[0][1]-b.sM)<.04}
 })
 const center=new V(...stops[0].deck)
 const platform=json('studio/examples/m02/silver-foothills.earthwork.json').strips
 const meshIDs=new Map(platform.filter(a=>a.stopId===berth).map(a=>[a.kind,hash(Buffer.from(new Float32Array(a.rows.flatMap(q=>[...q.left,...q.right])).buffer))]))
 const knownSurfaces=new Map()
 const origin=frame(3.6),seat=new V(-.18,.999,0).applyQuaternion(origin.q).add(origin.p)
 const shellAt=origin.p.clone().addScaledVector(origin.u,.63)
 const solid=c=>c.isEnabled()&&!c.isSensor()&&c.handle!==phys.capsule.handle
 const shell=w.intersectionWithShape(shellAt,Q,new R.Ball(.01),undefined,undefined,undefined,undefined,c=>solid(c)&&c.shapeType()===R.ShapeType.Cuboid&&shellAt.distanceTo(c.translation())<1e-5)
 assert(shell&&Math.abs(shell.halfExtents().x-1.20)<1e-5)
 const catalog=(await mod('map')).atlasData(world,[0],true)
 const atlas=await mod('cartography/atlas-directory')
 // Native DOM adapter's input starts empty like a browser HTMLInputElement.
 const create=document.createElement
 document.createElement=tag=>Object.assign(create(tag),tag==='input'?{value:''}:{})
 const target=catalog.items.find(i=>i.id.endsWith('/'+berth))
 assert(target.kind==='station'&&!target.travel&&target.layer==='L0')
 assert(Math.hypot(target.x-origin.p.x,target.z-origin.p.z)<1e-6)
 const find=(v,test)=>test(v)?v:v.children.map(c=>find(c,test)).find(Boolean)
 let followed=0
 const directory=atlas.makeDirectory(catalog,'L0',p.x,p.z,undefined,{
   center(){},paint(){},inspect(){assert.fail('travel')},follow(i){assert.equal(i.id,target.id);followed++}})
 const search=find(directory.panel,c=>c.id==='poiSearch')
 search.value=target.title;search.dispatchEvent(new Event('input'))
 const hits=find(directory.panel,c=>c.id==='poiList').children
 assert(hits.length===1&&hits[0].dataset.poi===target.id);hits[0].click()
 assert(!find(directory.panel,c=>c.id==='poiTravel'))
 const track=find(directory.panel,c=>c.id==='poiTrack');assert.equal(track.textContent,'追踪');track.click()
 assert.equal(followed,1)
 const bearing=()=>atlas.bearing(p.x,p.z,world.layer(p))
 const observation={id,seedHash,sourceReport,s,returned:returned.pose,returnedAt:returned.n,coldError,region:seed.region,layer:seed.layer,stock:trains,stops,
  marker:{id:target.id,title:target.title,x:target.x,z:target.z,layer:target.layer,travel:!!target.travel},north:catalog.north,
  mapStations:catalog.items.filter(i=>i.layer==='L0'&&i.kind==='station').map(i=>[i.title,i.x,i.z]),
  yard:JSON.parse(d.m02UnifiedYard).originalStation,seat:seat.toArray(),shell:shellAt.toArray(),platform:Object.fromEntries(meshIDs)}
 const panel=()=>document.body.children.find(c=>c.id==='m02-rail-controls'&&!c.hidden)
 const yardPanel=()=>document.body.children.find(c=>c.id==='m02-unified-yard-controls')
 const ctrl=k=>panel()?.querySelector('[data-m02="'+k+'"]')
 const visible=k=>!!ctrl(k)&&!ctrl(k).hidden&&!ctrl(k).disabled
 const rows=[],events=[],checkpoints=[],faults=[]
 const mark=(event)=>{
  const e={event,n:stats.ticks,xyz:p.toArray(),region:world.identify(p),bearing:bearing(),owner:d.m02DualActive||null,
   station:d.m02DualActive?d.m02Station:null,canBoard:visible('board'),canExit:visible('exit'),mounted:r.mounted(),
   notice:panel()?.querySelector('output').textContent??null,stock:stock()[0][1],speed:stock()[0][2],legacyChecks:legacy.length}
  events.push(e);console.log(JSON.stringify(e))
 }
 const wetAt=(x,z)=>!!waters.surface(x,z,game.time)
 const standing=new R.Capsule(.56,.30),offsets=Array.from({length:8},(_,j)=>[.30*Math.cos(j*Math.PI/4),.30*Math.sin(j*Math.PI/4)])
 const checked=new Map()
 const classify=(c)=>{
  assert(c.isValid()&&solid(c)&&!c.parent())
  if(c.shapeType()===R.ShapeType.HeightField){
    const match=[...phys.chunks].find(([,v])=>v[0]===c);assert(match,'unknown ground')
    const [chunk]=match
    if(!checked.has(chunk)){
      const [u,v]=chunk.split(',').map(i=>+i*32),heights=c.heightfieldHeights()
      assert.equal(heights.length,1089)
      for(let i=0;i<=32;i++)for(let j=0;j<=32;j++)assert.equal(heights[i*33+j],Math.fround(land.height(u+i,v+j)))
      checked.set(chunk,hash(Buffer.from(heights.buffer)))
    }
    return 'H'
  }
  assert.equal(c.shapeType(),R.ShapeType.TriMesh)
  if(!knownSurfaces.has(c.handle)){
   const digest=hash(Buffer.from(c.vertices().buffer))
   const label=[...meshIDs].find(([,h])=>h===digest)?.[0];assert(label,'not the existing ramp/deck')
   knownSurfaces.set(c.handle,label==='platform'?'D':'P')
  }
  return knownSurfaces.get(c.handle)
 }
 const mapRegion=()=>world.identify(p).split('.').at(-1)
 const terrainChunk=()=>Math.floor(p.x/32)+','+Math.floor(p.z/32)
 let walkLength=0,flatLength=0,entries=0,contactCount=0
 const flags=()=>[+phys.grounded,+game.air,+game.climb,+game.swim,+game.fly,+game.glide,+phys.wall,+phys.capsule.isEnabled(),+r.busy(),+r.mounted(),+visible('board'),+visible('exit')].join('')
 const sample=(leg,input=zero,op='-',foot=true)=>{
  const from=p.clone(),before=terrainChunk()
  tick(1,input.clone())
  const n=stats.ticks,c=guard(),yard=JSON.parse(d.m02UnifiedYard),gate=JSON.parse(d.m02JadeMirror)
  assert.deepEqual(stock(),trains)
  assert.equal(w.bodies.len(),1414)
  assert.equal(phys.chunks.size,9)
  assert.equal(phys.center,before)
  assert(shell.isValid()&&solid(shell)&&shellAt.distanceTo(shell.translation())<1e-5)
  assert(!yard.routeGrant&&!yard.occupiedAvatar&&!yard.mine.moving&&yard.receiver.closed&&yard.receiver.authority===false&&yard.receiver.bufferEnabled&&yard.receiver.bufferSolid)
  assert(!gate.authorized&&!gate.handed&&!gate.firstFault&&gate.held&&gate.device.phase==='closed')
  assert(yardPanel().hidden)
  assert(!JSON.parse(d.m02RecoveredForge).routable)
  assert.equal(world.layer(p),'L0');assert(!world.inside(p))
  assert(legacy.every(([k,v])=>localStorage.getItem(k)===v))
  assert(!game.climb&&!game.swim&&!game.fly&&!game.glide&&!game.air&&!phys.wall)
  assert(p.distanceTo(new V().copy(phys.body.translation()).addScaledVector(up,-.86))<.00002)
  assert(['meadow','mirror'].includes(mapRegion()))
  assert(!d.m02DualActive||d.m02DualActive===home)
  if(d.m02DualActive){
   assert.equal(d.m02Station,berth);assert(!d.m02Target&&!d.m02Blocker)
   assert(new V(...d.m02Cart.split(',').map(Number)).distanceTo(origin.p)<.00002)
  }
  let gap=null,normal=null,floor='-',overlap=null,hits=null,wet=null
  const length=from.distanceTo(p)
  if(foot||!r.busy()){
   assert(!r.busy()&&phys.capsule.isEnabled()&&phys.grounded)
   const ray=w.castRayAndGetNormal(new R.Ray(p.clone().addScaledVector(up,.4),down),.95,true,undefined,undefined,undefined,undefined,solid)
   assert(ray,'no support at step '+n)
   floor=classify(ray.collider);normal=ray.normal.y;gap=ray.timeOfImpact-.4
   overlap=+!!w.intersectionWithShape(new V().copy(phys.body.translation()),Q,standing,undefined,undefined,undefined,undefined,solid)
   wet=+(!!waters.sample(p,game.time)||wetAt(p.x,p.z)||offsets.some(([x,z])=>wetAt(p.x+x,p.z+z)))
   assert(!wet&&!overlap&&normal>.84&&gap>-.002&&gap<.10,'unsafe step '+[n,wet,overlap,normal,gap])
   if(foot){
    hits=phys.controller.numComputedCollisions()
    contactCount+=hits
    assert(length<.085)
   }
   if(leg>=0&&leg<=10&&foot){walkLength+=length;flatLength+=Math.hypot(p.x-from.x,p.z-from.z)}
   if(visible('board')){
    assert(floor==='D'&&d.m02DualActive===home&&center.distanceTo(p)<=1.36&&d.m02CanBoard==='true')
    if(!entries++)mark('first-offer')
   }else assert(!d.m02DualActive&&d.m02CanBoard!=='true')
  }else{
   assert(!phys.capsule.isEnabled()&&r.busy()&&d.m02DualActive===home&&length<.19)
   if(r.mounted())assert(p.distanceTo(seat)<.00005&&visible('exit'))
  }
  const row=[n,leg,op,input.x,input.z,...p.toArray(),mapRegion(),phys.center,terrainChunk(),floor,normal,gap,wet,overlap,hits,flags(),d.m02RidePhase,d.m02DualActive?1:0,
   stock()[0][1],stock()[0][2],c.active,w.colliders.len(),c.bufferCount,c.fallbacks,stats.solves,globalThis.changed54.length]
  rows.push(row)
  if(n%250===0)console.log('step',n,p.toArray(),c.active,floor)
 }
 const checkSave=label=>{
   const before=p.clone(),at=save()
   const restore=world.restore(at)
   assert(restore&&p.equals(before)&&restore.distanceTo(p)<.10)
   assert.deepEqual(JSON.parse(localStorage.getItem(key)).position,at)
   assert.equal(at.region,world.identify(p));assert.equal(at.layer,'L0')
   checkpoints.push({label,n:stats.ticks,region:at.region,restoredGap:restore.distanceTo(p),writes:globalThis.changed54.length})
 }
 const repeat=(count,leg,foot=true)=>{for(let j=0;j<count;j++)sample(leg,zero,'-',foot)}
 assert(!panel()&&!r.busy()&&!r.board()&&d.m02CanBoard!=='true')
 mark('cold')
 game.press('F');sample(-1,zero,'F');repeat(5,-1)
 assert(!panel()&&!r.busy()&&!r.mounted()&&!game.queue.length&&!globalThis.changed54.length)
 mark('off-site-F-refused')
 const path=[[14.5,-81.38],[11.5,-82.9],[-3,-79.35],[-23.5,-76.66],[-32,-74.76],[-37,-72.9],[-40.28,-70.65],[-42.47,-69],[-41.55,-68.25],[center.x,center.z]]
 const start=p.clone()
 for(const [leg,[x,z]] of path.entries()){
  const a=p.clone().setY(0),end=new V(x,0,z),u=end.clone().sub(a).normalize()
  for(let j=0;;j++){
   const here=p.clone().setY(0),dist=here.distanceTo(end)
   if(leg===9?visible('board'):dist<.085)break
   assert(j<900&&dist>.001,'blocked on leg '+leg+' at '+p.toArray())
   const look=a.clone().addScaledVector(u,Math.min(a.distanceTo(end),here.clone().sub(a).dot(u)+.65))
   const input=look.sub(here).normalize().multiplyScalar(Math.min(leg<6?.79:.62,dist*2))
   sample(leg,input)
  }
  mark('leg-'+leg)
  if([1,2,3,5,7].includes(leg))checkSave('leg-'+leg)
 }
 repeat(16,10)
 assert(visible('board')&&d.m02Station===berth&&d.m02DualActive===home)
 assert(panel().querySelector('output').textContent.includes('银月南麓站'))
 const atOffer=p.clone(),walkEnd=stats.ticks
 mark('berth')
 const beforeBoard=globalThis.changed54.length
 ctrl('board').click()
 assert(r.busy()&&!r.mounted()&&globalThis.changed54.length>beforeBoard)
 const savedBeforeRide=JSON.stringify(book.data.position)
 assert.deepEqual(book.data.position,world.locate(atOffer,0))
 for(let j=0;j<32;j++)sample(11,zero,j?'-':'board',false)
 assert(r.mounted());repeat(8,12,false);mark('aboard')
 assert.equal(JSON.stringify(book.data.position),savedBeforeRide)
 const keyF=pressed=>assert(r.keyEvent({code:'KeyF',repeat:false},pressed))
 keyF(true);keyF(false)
 const beforeExit=globalThis.changed54.length
 for(let j=0;j<32;j++)sample(13,zero,j?'-':'KeyF',false)
 assert(!r.busy()&&visible('board')&&globalThis.changed54.length>beforeExit)
 assert.deepEqual(book.data.position,world.locate(p,0))
 mark('alighted');repeat(16,14);checkSave('deck');mark('settled')
 assert(visible('board')&&p.distanceTo(center)<.03&&phys.grounded)
 assert.deepEqual(stock(),trains)
 assert.equal(hash(read(priorState)),seedHash)
 const header='step leg action inX inZ x y z region streamed chunk support normalY gap wet overlap contacts flags phase owner s v active colliders buffers fallbacks solves writes'.split(' ')
 for(const row of rows)assert.equal(row.length,header.length)
 const data=[header,...rows].map(r=>r.map(v=>typeof v==='number'?+v.toFixed(9):v??'').join('\t')).join('\n')+'\n'
 put('route.tsv',data)
 return {observation,start:start.toArray(),path,events,walkEnd,walkLength,flatLength,contactCount,checkpoints,terrain:Object.fromEntries(checked),
  trace:hash(data),steps:stats.ticks,platformFinal:p.toArray(),seatError:seat.distanceTo(new V(...events.find(e=>e.event==='aboard').xyz)),
  scope:'Node native / original modules and fixed-step game / simulated DOM + storage, dry weather',web:'NOT RUN',android:'NOT RUN',hardwareFPS:'NOT RUN'}
})

