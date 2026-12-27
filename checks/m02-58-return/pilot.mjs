import {resolve,dirname,relative,join} from 'node:path'
import {createHash} from 'node:crypto'
import {readFileSync as read,appendFileSync as append} from 'node:fs'
import assert from 'node:assert/strict'
// Only accept the M02-55 synthetic stop and original adapter used for the diagnostic.
const digest=path=>createHash('sha256').update(read(path)).digest('hex')
const [candidateDir,outputDir,priorDir,adapter]=process.argv.slice(3,7).map(v=>resolve(v))
assert.equal(digest(join(priorDir,'copy.local.json')),'9feafeeef50a19194fadc791d3c9394e9c509f7ace2faadd3a4dfda609f0fe4b')
assert.equal(digest(adapter),'79dc585526306ad4061984e061abd87d95ddbeba577c6cb57bb45134a2bed41d')
assert.equal(JSON.parse(read(join(candidateDir,'result.json'))).source,'e455a0a25030079109ea056bdd078e02d4ab746ef02803a4d4d03cd22d8643a2')
process.argv[5]=relative(dirname(outputDir),priorDir)
const {host}=await import(adapter)
await host(async ({world,service,r,d,game,phys,tick,stats,p,put,frame,waters,T,w,R,mod,land,nature,scene,guard,out})=>{
 const {atlasData}=await mod('map'),cat=atlasData(world,[0],true)
 const atlas=await mod('cartography/atlas-directory')
 const make=document.createElement;document.createElement=(tag)=>Object.assign(make(tag),tag==='input'?{value:''}:{})
 const goal=cat.items.find(c=>c.id.endsWith('/m02.silver-foothills.foot'))
 const directory=atlas.makeDirectory(cat,'L0',p.x,p.z,undefined,{center(){},paint(){},inspect(){assert.fail()},follow(q){assert.equal(q.id,goal.id)}})
 const find=(v,match)=>match(v)?v:v.children.map(c=>find(c,match)).find(Boolean)
 find(directory.panel,c=>c.dataset.poi===goal.id).click();find(directory.panel,c=>c.id==='poiTrack').click()
 console.log('map',atlas.bearing(p.x,p.z,'L0'))
 const V=T.Vector3,down=new V(0,-1,0),solid=c=>c.isEnabled()&&!c.isSensor()&&c.handle!==phys.capsule.handle
 const pads=JSON.parse(read('studio/examples/m02/silver-foothills.route.json')).construction.stop.platform
 const go=JSON.parse(process.env.PILOT_PATH??'[[14.5,-81.38],[11.5,-82.9],[-3,-79.35],[-23.5,-76.66],[-32,-74.76],[-37,-72.9],[-40.28,-70.65],[-40.02,-69.37],[-39.02,-69.82]]')
 const events=[],rows=[],zero=new V(),gaps=[],q=()=>JSON.parse(d.m02DualTrains)
 const old=q()
 const panel=()=>document.body.children.find(c=>!c.hidden&&c.id==='m02-rail-controls')
 const mark=(label)=>{const e={label,n:stats.ticks,p:p.toArray(),site:world.identify(p),chunk:phys.center,board:d.m02CanBoard,active:d.m02DualActive,notice:panel()?.querySelector('output').textContent,bearing:atlas.bearing(p.x,p.z,'L0')};events.push(e);console.log(JSON.stringify(e))}
 const step=(i,t=zero)=>{
  const from=p.clone();tick(1,t.clone());const c=guard()
  const ray=w.castRayAndGetNormal(new R.Ray(p.clone().add(new V(0,.4,0)),down),.95,true,undefined,undefined,undefined,undefined,solid)
  const row=[stats.ticks,i,...p.toArray(),t.x,t.z,+phys.grounded,+game.air,+game.climb,+!!waters.surface(p.x,p.z,game.time),+phys.wall,ray?.collider.shapeType(),ray?.normal.y,ray?.timeOfImpact-.4,phys.center,c.active,world.identify(p),p.distanceTo(from),+!!w.intersectionWithShape(new V().copy(phys.body.translation()),new T.Quaternion(),new R.Capsule(.56,.30),undefined,undefined,undefined,undefined,solid),+!!r.busy()]
  if(!phys.grounded||game.air||game.climb||!ray||row.at(-2)||row[10]||phys.wall||row[14]>.12){gaps.push(row);if(gaps.length<9||gaps.length%40===0)console.log('gap',JSON.stringify(row))}
  assert.deepEqual(q(),old);rows.push(row)
  append(join(out,'trace.local.jsonl'),JSON.stringify(row)+'\n')
 }
 mark('start');game.press('F');for(let j=0;j<6;j++)step(-1);assert(!r.busy())
 for(let i=0;i<go.length;i++){
  const [x,z]=go[i],a=p.clone().setY(0),end=new V(x,0,z),u=end.clone().sub(a).normalize()
  let stuck=0,min=1e4
  for(let j=0;j<1400;j++){
    const here=p.clone().setY(0),dist=here.distanceTo(end)
    if(dist<.085)break
    if(dist<min-.02){stuck=0;min=dist}
    if(++stuck>54){mark('blocked');break}
    const target=a.clone().addScaledVector(u,Math.min(a.distanceTo(end),here.clone().sub(a).dot(u)+.65))
    const input=target.sub(here).normalize().multiplyScalar(Math.min(i<6?.79:.62,dist*2))
    step(i,input)
    if(stats.ticks%250===0)mark('progress')
  }
  mark('leg '+i)
  if(stuck>54)break
 }
 for(let j=0;j<16;j++)step(9)
 mark('done')
 const b=panel()?.querySelector('[data-m02="board"]')
 if(b&&!b.hidden){
   b.click();tick(37);mark('board');panel().querySelector('[data-m02="exit"]').click();tick(42);mark('exit')
 }
 return {go,events,gaps,rows,old}
})
