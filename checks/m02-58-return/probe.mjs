import {resolve,dirname,relative,join} from 'node:path'
import {createHash} from 'node:crypto'
import {readFileSync as read} from 'node:fs'
import assert from 'node:assert/strict'
// Only accept the M02-55 synthetic stop and original adapter used for the diagnostic.
const digest=path=>createHash('sha256').update(read(path)).digest('hex')
const [candidateDir,outputDir,priorDir,adapter]=process.argv.slice(3,7).map(v=>resolve(v))
assert.equal(digest(join(priorDir,'copy.local.json')),'9feafeeef50a19194fadc791d3c9394e9c509f7ace2faadd3a4dfda609f0fe4b')
assert.equal(digest(adapter),'79dc585526306ad4061984e061abd87d95ddbeba577c6cb57bb45134a2bed41d')
assert.equal(JSON.parse(read(join(candidateDir,'result.json'))).source,'e455a0a25030079109ea056bdd078e02d4ab746ef02803a4d4d03cd22d8643a2')
process.argv[5]=relative(dirname(outputDir),priorDir)
const {host}=await import(adapter)
await host(async ({world,service,r,d,game,phys,tick,stats,p,put,frame,waters,T,w,R,mod,land,nature,scene})=>{
 const {atlasData}=await mod('map')
 const cat=atlasData(world,[0],true)
 const markers=cat.items.filter(t=>t.layer==="L0"&&(t.kind==="station"||t.x>-52&&t.x<45&&t.z<-43&&t.z>-107)).map(({id,title,x,z,kind,travel})=>[id,title,x,z,kind,!!travel])
 const active=()=>({stock:JSON.parse(d.m02DualTrains),chosen:d.m02DualActive,canBoard:d.m02CanBoard,station:d.m02Station})
 console.log('fresh',active(),d.m02Unified,d.m02JadeMirror,markers)
 const stops=service.berths.map(b=>{
 const part=JSON.parse(read('studio/examples/m02/'+b.id.split('.')[1]+'.route.json')).construction
 return {...b,...(part.stop??part.stops.find(s=>s.id===b.id)).platform,rail:frame(b.sM).p.toArray()}
 })
 console.log('platforms',stops)
 const V=T.Vector3,down=new V(0,-1,0),solid=c=>c.isEnabled()&&!c.isSensor()&&c.handle!==phys.capsule.handle
 const near=(x,z)=>{let q=new V(x,land.height(x,z),z)
 const g=w.castRayAndGetNormal(new R.Ray(q.clone().add(new V(0,1.2,0)),down),2,true,undefined,undefined,undefined,undefined,solid)
 return [q.y,+(!!waters.surface(x,z,0)),g?.collider.shapeType(),g?1.2-g.timeOfImpact:null,g?.normal.y]}
 const walls=nature.blockers.filter(([x,z])=>x>-47&&x<45&&z<-62&&z>-94)
 console.log('blockers',walls.length)
 const field=[]
 for(let z=-94;z<=-60;z+=.5){
 const row=[]
 for(let x=-47;x<=44;x+=.5)row.push(near(x,z))
 field.push(row)
 }
 put('field.local.json',JSON.stringify({field,walls}))
 const v=()=>document.body.children.filter(c=>!c.hidden&&(c.id==="m02-rail-controls"||c.innerHTML?.includes('data-yard'))).map(c=>c.id)
 const start={xyz:p.toArray(),...active(),panels:v(),board:r.board()}
 assert(!start.board&&!r.busy())
 const path=[]
 const dest=new V(...stops[2].center)
 for(let i=0;i<230;i++){
  const dir=dest.clone().sub(p).setY(0),gap=dir.length()
  if(gap<.11)break
  const input=dir.normalize().multiplyScalar(Math.min(.66,gap*1.5))
  tick(1,input.clone())
  const rec=[stats.ticks,...p.toArray(),input.x,input.z,+phys.grounded,+game.air,+game.climb,+!!waters.surface(p.x,p.z,game.time),phys.center,world.identify(p),world.layer(p),guardCheck()]
  function guardCheck(){return +r.busy()}
  path.push(rec)
  if(i%12===0||!phys.grounded) console.log('walk',i,rec.slice(1,10).join(' '))
 }
 tick(15)
 const end={xyz:p.toArray(),gap:p.distanceTo(dest),...active(),panels:v(),board:r.board(),grounded:phys.grounded,stationUse:!!world.interact(p)}
 console.log('near',end)
 return {start,end,stops,markers,path}
})
