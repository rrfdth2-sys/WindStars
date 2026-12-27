// Independent negative control. The closest deck is empty after cold start.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {join,resolve,dirname,relative} from 'node:path'
import {createHash} from 'node:crypto'
const hash=b=>createHash('sha256').update(b).digest('hex')
const [old,candidate,out,prior,adapter]=process.argv.slice(2,7).map(f=>resolve(f))
const variant=process.argv[7]??'D'
assert(['A','B','C','D'].includes(variant))
assert.equal(hash(read(adapter)),'79dc585526306ad4061984e061abd87d95ddbeba577c6cb57bb45134a2bed41d')
const seed=hash(read(join(prior,'copy.local.json')))
assert.equal(seed,'9feafeeef50a19194fadc791d3c9394e9c509f7ace2faadd3a4dfda609f0fe4b')
process.argv[5]=relative(dirname(out),prior)
const {host}=await import(adapter)
await host(async({service,stats,p,d,w,r,world,phys,tick,game,T,R,waters,guard,put})=>{
 assert.equal(stats.source,'e455a0a25030079109ea056bdd078e02d4ab746ef02803a4d4d03cd22d8643a2')
 const q=()=>JSON.parse(d.m02DualTrains),stock=q(),V=T.Vector3,normal=new T.Quaternion()
 const id='m02.mirror-lake.north-bank',name='镜月北岸站'
 const earth=JSON.parse(read('studio/examples/m02/mirror-lake.earthwork.json')).strips
 const stop=JSON.parse(read('studio/examples/m02/mirror-lake.route.json')).construction.stops.find(t=>t.id===id)
 const deck=new V(...stop.platform.center),strip=earth.filter(a=>a.stopId===id)
 const mesh=Object.fromEntries(strip.map(a=>[hash(Buffer.from(new Float32Array(a.rows.flatMap(v=>[...v.left,...v.right])).buffer)),a.kind]))
 const control=()=>document.body.children.find(a=>a.id==='m02-rail-controls'&&!a.hidden)
 const yard=()=>document.body.children.find(a=>a.id==='m02-unified-yard-controls')
 const solid=c=>c.isEnabled()&&!c.isSensor()&&c.handle!==phys.capsule.handle
 const report=[],zero=new V(),down=new V(0,-1,0),capsule=new R.Capsule(.56,.30)
 let length=0
 const step=(leg,u=zero)=>{
  const a=p.clone();tick(1,u.clone())
  const c=guard()
  assert.deepEqual(q(),stock)
  const ray=w.castRayAndGetNormal(new R.Ray(p.clone().add(new V(0,.4,0)),down),.9,true,undefined,undefined,undefined,undefined,solid)
  const floor=ray?.collider.shapeType()===R.ShapeType.HeightField?'terrain':ray?.collider.shapeType()===R.ShapeType.TriMesh?mesh[hash(Buffer.from(ray.collider.vertices().buffer))]:'?'
  const wet=!!waters.surface(p.x,p.z,game.time)||!!waters.sample(p,game.time)
  const overlap=!!w.intersectionWithShape(phys.body.translation(),normal,capsule,undefined,undefined,undefined,undefined,solid)
  assert(!wet&&!overlap&&!game.climb&&!game.air&&phys.grounded&&world.layer(p)==='L0'&&phys.capsule.isEnabled(),'foot '+[stats.ticks,...p.toArray(),+phys.grounded,+game.air,+overlap])
  assert(floor&&floor!=='?'&&ray.normal.y>.84&&Math.abs(ray.timeOfImpact-.4)<.10)
  assert(!control()&&yard().hidden&&!r.busy()&&!d.m02DualActive&&d.m02CanBoard==='false')
  length+=a.distanceTo(p)
  report.push([stats.ticks,leg,u.x,u.z,...p.toArray(),floor,ray.normal.y,ray.timeOfImpact-.4,+phys.grounded,+game.air,+wet,+overlap,+r.busy(),+!!control(),+!yard().hidden,c.active,phys.center])
 }
 const path=[[34.08,-68.24],[33.63,-67.37],...(variant==='A'?[[37.52,-64.305]]:[]),[deck.x,deck.z]]
 for(const [leg,[x,z]] of path.entries()){
  const e=new V(x,0,z)
  for(let i=0;;i++){
   const dir=e.clone().sub(p).setY(0),gap=dir.length()
   if(gap<.075)break
   assert(i<460)
   const pace=leg!==2 ? .65 : variant==='B' ? .79 : variant==='C' ? .7965 :
     variant==='D' && gap<3.85 && gap>2.30 ? .33 : .65
   step(leg,dir.normalize().multiplyScalar(Math.min(pace,gap*1.8)))
  }
 }
 for(let j=0;j<16;j++)step(4)
 const at=p.toArray(),use=!!world.interact(p),canBoard=r.board()
 assert(!canBoard&&!use&&deck.distanceTo(p)<.15&&report.at(-1)[7]==='platform')
 const action=stats.ticks+1
 game.press('F');for(let j=0;j<10;j++)step(5)
 assert(!game.queue.length&&!r.busy()&&!r.mounted()&&!control()&&yard().hidden)
 const headings='step leg inX inZ x y z support normalY gap grounded air wet overlap busy panel callPanel active streamed'.split(' ')
 const data=[headings,...report].map(row=>row.map(v=>typeof v==='number'?+v.toFixed(9):v).join('\t')).join('\n')+'\n'
 put('near.tsv',data)
 return {seed,id,name,stock,platform:deck.toArray(),path,length,at,dist:deck.distanceTo(new V(...at)),canBoard,use,action,held:r.busy(),
  panel:!!control(),callPanel:!yard().hidden,trace:hash(data),sourceStop:service.berths.find(s=>s.id===id).sM}
})

