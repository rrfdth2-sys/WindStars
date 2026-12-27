// Start with an empty game slot on the exact production-matched 69. Only an ordinary walk and game save.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync as read,writeFileSync as write,mkdirSync,symlinkSync,existsSync} from 'node:fs'
import {resolve,join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {execFileSync} from 'node:child_process'
process.umask(0o077)
const [base,clean,legacy,out]=process.argv.slice(2).map(x=>resolve(x))
assert(out&&!existsSync(out))
const sha=b=>createHash('sha256').update(b).digest('hex')
const pin=(p,h)=>{const b=read(p);assert.equal(sha(b),h,p);return b}
const open=(root,p)=>JSON.parse(read(join(root,p)))
const src=join(clean,'coach'),web=join(clean,'runner/web')
const recipe=JSON.parse(pin(join(base,'recipe.json'),'ddb196216162d709f2f1c582aaf5440b42f73c7e8ad45ac09856a6d355d5d519'))
const source=JSON.parse(pin(join(base,'source.manifest.json'),'d774f45de7612caf63c8d24f0504d4f0f597d2fe883bd5d9c9a75b3f1866068b'))
const manifest=JSON.parse(pin(join(clean,'manifest.json'),'809381dba46ef1643a5ef86352706da4e96d5b29323122f6156e4eb4979e592a'))
assert.equal(Object.keys(source).length,849);assert.equal(manifest.length,100)
for(const [k,h] of Object.entries(source))pin(join(src,k),h)
for(const x of manifest)assert.equal(pin(join(web,x.name),x.sha256).length,x.bytes)
for(const x of Object.values(open(base,'resources.json')))pin(x.file?join(base,x.file):join(web,x.existingWeb),x.sha256)
const keys=Object.keys(recipe.flags)
assert(keys.length===34&&!keys.includes('WS_M02_UNIFIED_RIDER_SPEED'))
pin(join(clean,'runner/play.mjs'),'146eb26a0792e392f69900dc202acbcd9479891db1453f606d20ef9bfc30bdbf')
execFileSync(process.execPath,[join(clean,'runner/play.mjs'),'--verify'])
pin(legacy,'7eee9b1f85bed5551d2016d7afa984a60c7bbe344aae0c0ede03c31d1e0cd1d1')
const {legacyRestore}=await import(pathToFileURL(legacy))
mkdirSync(out)
symlinkSync(join(src,'node_modules'),join(out,'node_modules'),'dir')
const put=(k,v)=>write(join(out,k),v,{flag:'wx'})
// Reuse the unmodified scene setup from the archived Node adapter. Supply the verified 69 Web, never claim an old field/REC check.
put('pins.mjs',read(join(src,'tools/m04-a/pins.mjs')))
let host=read(join(src,'tools/m04-a/native-host.mjs'),'utf8')
function sub(a,b){assert.equal(host.split(a).length,2,a);host=host.replace(a,()=>b)}
sub('Object.entries(buildEnv)','Object.entries('+JSON.stringify(recipe.flags)+')')
sub('const base=verify(recovery,atlas),{web,disk,flora}=base;browserAdapter(web);',
 'const base={web:atlas,disk:join(recovery,"inputs/field-habitat-v1/districts.json"),flora:join(recovery,"inputs/flora.json")},{web,disk,flora}=base;browserAdapter(web);')
sub('cacheDir:resolve(".m04-a-cache")','envFile:false,cacheDir:'+JSON.stringify(join(out,'cache')))
sub('const canvas=new UI(),game=', 'const canvas=Object.assign(new UI(),{parentElement:document.body}),game=')
sub('hero,save(){},clearFootInput()', 'hero,save(){},coachLook:()=>0,clearFootInput()')
sub('(await mod("cartography/m02-forge-cold-cohort.local")).armColdForge(phys,canvas);','(await mod("world/sealed-cells")).armSealedCells(phys,canvas);')
put('host.mjs',host)
process.chdir(src)
const {withHost}=await import(pathToFileURL(join(out,'host.mjs')))
await withHost(base,web,async ({game,phys,handle:r,canvas,world,school,book,hero,T,mod})=>{
 const p=game.p,ds=canvas.dataset,w=phys.world
 assert(!book.data.position&&Math.hypot(p.x,p.z-115)<.001&&game.health===100)
 assert(!ds.m02ForgeCold&&canvas.__p0Query56&&canvas.__p0Dock55&&canvas.__p0Guard53)
 assert.equal(hero.actor.getObjectByName('Liora').skeleton.bones.length,65)
 assert.equal(hero.clips.size,28)
 assert.equal(JSON.parse(ds.m02Unified).authority,'native-services-only')
 assert.equal(JSON.parse(ds.m02Unified).owners.length,3)
 assert.equal(JSON.parse(ds.m02TideShaft).closedPort,'m02.ridge-link.run.end')
 assert.equal(JSON.parse(ds.m02RecoveredForge).routable,false)
 game.warp=()=>{throw Error('unexpected respawn')}
 let steps=0,solves=0,air=0,climb=0,length=0,lo=Infinity,hi=0,maxStep=0,wet=0
 const old=w.step,baseSteps=canvas.__p0SealedRead().steps,digest=createHash('sha256')
 w.step=function(...args){solves++;return old.apply(this,args)}
 const path=[],detours=[],dir=new T.Vector3()
 const legs=[20,[.25,118.5],[-5,117.8],[-15,114],[-28.75,104],[-29.55,87.5],[-29,81],[-55,57.5],[-81,32.6],[-90.39,32],[-94.34,24],[-94.33,16],[-92.48,8],[-91.43,0],[-92.48,-8],[-94.33,-16],[-94.34,-24],[-90.39,-32],[-86.47,-36],[-81.16,-40],[-74.91,-44],[-68.84,-48],[-63.79,-52],[-59.85,-56],[-61.12,-60],[-61.3,-65],[-61,-69.3],[-58.5,-71.5],[-53.5,-72.05],[-48.913,-71.50],[-46.2,-69.4],[-43.72,-67.32],[-43,-67.22],[-42.45,-67.56],[-41.52,-68.26],[-39.0175,-69.8208],26]
 function advance(q){
  const prev=p.clone()
  assert(!r.tick(1/60));game.tick(q,false,false,Math.atan2(q.x,-q.z));world.tick(p);school.tick(1/60,p,0)
  if(steps%6===0)r.updateUI()
  const d=prev.distanceTo(p);length+=d;maxStep=Math.max(maxStep,d)
  if(!phys.grounded)air++
  if(game.climb)climb++
  if(game.swim)wet++
  steps++
  const c=canvas.__p0SealedRead(),guard=canvas.__p0Guard53()
  assert(steps===solves&&steps===c.steps-baseSteps&&steps<7200)
  assert(d<=.42&&!game.fly&&!wet&&!r.busy()&&phys.capsule.isEnabled()&&game.health===100)
  assert(c.retirement&&c.total===7784&&c.buffers.length===2&&c.buffers.every(Boolean))
  assert(guard.owned===7784&&guard.vehicles===5&&guard.lifts===2&&!c.fallback&&!guard.fallbacks)
  assert.equal(w.bodies.len(),1414);assert(w.colliders.len()>20000&&w.colliders.len()<23000)
  lo=Math.min(lo,c.active);hi=Math.max(hi,c.active)
  digest.update(JSON.stringify([...q.toArray(),...p.toArray(),+phys.grounded])+'\n')
 }
 for(const [n,node] of legs.entries()){
  if(typeof node==='number')for(let i=0;i<node;i++)advance(dir.setScalar(0))
  else{
   const [x,z]=node,dist=()=>Math.hypot(p.x-x,p.z-z),v=n<legs.length-5?1:.68
   let min=Infinity,age=0,tries=0
   while(dist()>.15){
    if(min-dist()>.01){min=dist();age=0}
    if(++age>38){
     assert(++tries<=6&&n<legs.length-5,'blocked at '+n)
     const hand=tries%3===0?-1:1,a=Math.atan2(z-p.z,x-p.x)+hand*1.45,count=tries%3===0?85:40
     detours.push({n,steps,hand,count})
     for(let j=0;j<count;j++)advance(dir.set(Math.cos(a),0,Math.sin(a)))
     min=Infinity;age=0
    }
    advance(dir.set(x-p.x,0,z-p.z).normalize().multiplyScalar(Math.min(v,dist()*1.6)))
   }
  }
  r.updateUI();path.push([n,steps,+length.toFixed(3),phys.grounded])
  console.log('approach',n,steps,length.toFixed(2),ds.m02DualActive,ds.m02CanBoard)
 }
 assert(ds.m02Station==='m02.silver-foothills.foot'&&ds.m02DualActive==='m02.silver-foothills'&&ds.m02CanBoard==='true')
 assert(phys.canStand(p)&&phys.grounded&&!game.air&&!game.climb&&!r.yardTransferSaveTarget?.())
 const oldKeys=await legacyRestore({mod,phys,world,game})
 const {copyPrefix}=await mod('core/u01-v2-copy'),{SLOT}=await mod('core/save')
 book.data.position=world.locate(p,0)
 assert(book.persist())
 const data=Object.fromEntries(localStorage.data)
 assert(Object.keys(data).every(k=>k.startsWith(copyPrefix)))
 assert.deepEqual(JSON.parse(data[copyPrefix+SLOT]),book.data)
 put('checkpoint.local.json',JSON.stringify(data))
 put('position.local.json',JSON.stringify(p.toArray()))
 const result={status:'PASS',origin:'empty 69 slot, ordinary game input vectors',steps,solves,length,maxStep,air,climb,wet,
   detours,path,trace:digest.digest('hex'),bodies:w.bodies.len(),colliders:w.colliders.len(),lo,hi,buffers:2,vehicles:5,lifts:2,
   owner:ds.m02DualActive,station:ds.m02Station,ground:phys.grounded,hp:game.health,canBoard:ds.m02CanBoard==='true',
   legacy:oldKeys,candidateKeys:Object.keys(data).length,slot:sha(JSON.stringify(data))}
 put('walk.json',JSON.stringify(result,null,2)+'\n');console.log('PASS',steps,solves,length,oldKeys)
},'tour')
