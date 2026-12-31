// Run the actual compiled boot, input, fixed steps, terrain and scene updates. No display/GPU estimate.
import {readFileSync as read,readdirSync,lstatSync,writeFileSync} from 'node:fs'
import {resolve,join} from 'node:path'
import {createHash} from 'node:crypto'
import {createRequire} from 'node:module'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {loadavg} from 'node:os'
const [root,addon,output]=process.argv.slice(2).map(v=>resolve(v))
const cpu=()=>{const u=process.threadCpuUsage();return u.user+u.system},us=()=>performance.now()*1000
const hash=x=>createHash('sha256').update(x).digest('hex'),dig=x=>hash(JSON.stringify(x))
const m=JSON.parse(read(join(root,'trace-build.json')))
const web=join(root,'web')
const files=readdirSync(web,{recursive:true}).sort().flatMap(name=>{
 const f=join(web,name)
 assert(!lstatSync(f).isSymbolicLink())
 if(!lstatSync(f).isFile())return []
 const buf=read(f)
 return [{name,bytes:buf.length,sha256:hash(buf)}]
})
assert.equal(m.observed,dig(files));assert.equal(files.length,101)
const entry=files.filter(x=>x.name.startsWith('assets/index-')&&x.name.endsWith('.js'))
assert.equal(entry.length,1)
const runId=process.argv[5]
assert.equal(runId,'Z')
assert(m.mode.startsWith('census'))
import {frame,collect,done} from './tally.mjs'
assert.equal(m.source,'9040000a2119be6af4e44487781c897398890d60aab8d9d20800bdeac1a523b3')
assert.equal(m.raw,'df1be56ee50f45b8656c6f781482c472be0a85fb7af144b202ec68acb158e72e')
const prev=pathToFileURL(resolve(process.argv[6]))
const raw=read(prev,'utf8')
assert.equal(hash(raw),'c9c969f15770e06e2796fc2e3625630e3409960736014bae02dce0bb5d932086')
const {host}=await import(prev.href),env=host(root)
// Match the stock launcher's explicit HTTP 204 probe (no installed overlay).
const baseFetch=globalThis.fetch
let probes=0
globalThis.fetch=async(req,opts)=>{
 const url=new URL(typeof req==='string'?req:req.url??req,location.href)
 if(url.href==='https://appassets.androidplatform.net/__windstars_installed_build.json'){
  probes++
  return new Response(null,{status:204})
 }
 return baseFetch(req,opts)
}
const tick=()=>new Promise(setImmediate),rn=Math.round
const crystal='windstars.base.strata.crystal'
function key(code,down){const kind=down?'keydown':'keyup';globalThis['on'+kind](new KeyboardEvent(kind,{code}))}
async function run(){
 await import(pathToFileURL(join(web,entry[0].name)).href)
 await globalThis.__boot
 let ts=__snap().last
 env.raf(ts)
 for(let i=0;i<260&&document.body.dataset.ready!=='1';i++){await tick();if(globalThis.failBoot)throw globalThis.failBoot}
 assert.equal(document.body.dataset.ready,'1')
 const {game,canvas,rail,phys,camera}=__snap()
 const sealed=()=>canvas.__p0SealedRead(),guard=()=>canvas.__p0Guard53()
 env.id('settings').click()
 const high=env.id('quality'),adaptive=env.id('adaptive')
 if(high.selectedIndex!==2){high.selectedIndex=2;high.onchange(new Event('change'))}
 if(adaptive.checked)adaptive.click()
 env.id('close').click()

 ts=__snap().last
 assert.equal(__snap().step,1/60)
 assert.equal(sealed().steps,0)
 const a=loadavg(),initial=process.memoryUsage().rss
 const rows=[]
 let j
 console.log('ready',runId,__snap().quality,env.errors,guard().vehicles,guard().lifts)
 const relay=()=>{ts=Math.ceil(ts)+100;env.raf(ts)}
 for(let n=1;n<=44;n++){
  frame(n)
  if(n===12||n===32)key('KeyW',true)
  if(n===18||n===38)key('KeyW',false)
  if(n===22)env.id('map').click()
  if(n===24){
   assert(document.querySelector('dialog').open)
   const k=sealed().steps,t=cpu(),u=us()
   const tab=env.id('layerNav').children.find(v=>v.dataset.layer==='L-1')
   tab.click()
   assert(!env.id(crystal).disabled)
   env.id(crystal).click()
   assert(!document.querySelector('dialog').open)
   j={cpuUs:cpu()-t,wallUs:rn(us()-u),before:k,after:sealed().steps,xyz:game.p.toArray()}
   assert(game.p.y<0)
   console.log('landing',j.xyz,j.after-j.before)
  }
  const before=sealed(),t=cpu(),u=us()
  relay()
  const cpuUs=cpu()-t,wallUs=rn(us()-u),s=sealed(),v=__snap(),g=guard(),s0=canvas.__p0SolverRead()
  assert(v.quality===2&&v.resolution===1&&!adaptive.checked)
  assert(s.buffers.length===2&&s.buffers.every(Boolean)&&!s.fallback&&g.vehicles===5&&g.lifts===2&&!s0.bypass)
  assert.equal(s.steps-before.steps,n===22||n===23?0:6)
  collect(addon,phys.world,s,s0,g)
  rows.push([n,cpuUs,wallUs,s.steps,s.queries,s.fullIndexes,s.active,phys.world.colliders.len(),s.scans,g.plans,
   game.p.x,game.p.y,game.p.z,+phys.grounded,+phys.capsule.isEnabled(),game.anim,game.health,+rail.busy(),+rail.mounted(),+s0.bypass])
  await tick()
 }
 const data={run:runId,manifest:m.observed,driver:'Node CPU-only, controlled callback timestamps. Local empty profile. No raster or hardware.',
  load0:a,load1:loadavg(),startRss:initial,peakKiB:process.resourceUsage().maxRSS,probes,missing:env.errors,assetSet:dig([...env.loaded].sort()),
  state:dig(rows.map(([n,t,w,...state])=>[n,...state])),
  columns:'index cpuUs wallUs steps queries fullIndexes active colliders scans plans x y z grounded capsule anim hp railBusy mounted bypass',rows,
  jump:j}
 assert(!env.errors.length&&probes===1)
 Object.assign(data,done(addon))
 assert.equal(data.state,'4862e3b54cb67bd2795c894850836fae39695540c1e3f699f4665d23997d2068','44-callback stock path changed')
 assert.equal(data.assetSet,'f7d6a3160565214b0e309313484d080613e26ad8c04e368f2a85afeb6d59fdb1')
 writeFileSync(output,JSON.stringify(data)+'\n',{flag:'wx'})
 console.log('result',runId,data.state,rows.slice(6).reduce((v,r)=>v+r[1],0))
}
process.once('beforeExit',()=>{console.error('early exit',env.loaded.size,env.errors);process.exitCode=1})
run().then(()=>process.exit(0),e=>{console.error(String(e.stack??e).split('\n').map(x=>x.slice(0,180)).slice(0,12).join('\n'));process.exit(1)})
