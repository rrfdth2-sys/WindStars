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
import {frame,collect} from './tally.mjs'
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
 for(let n=1;n<=7;n++){
  frame(n)
  const before=sealed()
  relay()
  const s=sealed(),v=__snap(),g=guard(),reg=canvas.__p0SolverRead()
  assert(v.quality===2&&v.resolution===1&&!adaptive.checked)
  assert(s.buffers.length===2&&s.buffers.every(Boolean)&&!s.fallback&&g.vehicles===5&&g.lifts===2&&!reg.bypass)
  assert.equal(s.steps-before.steps,6)
  collect(addon,phys.world,s,reg,g)
  rows.push([n,s.steps,s.queries,s.fullIndexes,s.active,phys.world.colliders.len(),s.scans,g.plans,
   game.p.x,game.p.y,game.p.z,+phys.grounded,+phys.capsule.isEnabled(),game.anim,game.health,+rail.busy(),+rail.mounted(),+reg.bypass])
  await tick()
 }
 const ref=JSON.parse(read(output))
 assert.equal(m.observed,ref.manifest)
 assert.deepEqual(rows,ref.rows.slice(0,7).map(([n,t,w,...v])=>[n,...v]))
 assert(!env.errors.length&&probes===1)
 assert.equal(dig([...env.loaded].sort()),ref.assetSet)
 const before=sealed()
 const {test}=await import('./shadow.mjs')
 test(phys,addon,resolve(output,'..'))
 const after=sealed()
 for(const k of ['steps','queries','changes','active','fullIndexes','fallback'])assert.equal(before[k],after[k],k)
 assert.deepEqual(after.buffers,[true,true])
 console.log('original untouched',after.steps,after.queries,after.active)
}
process.once('beforeExit',()=>{console.error('early exit',env.loaded.size,env.errors);process.exitCode=1})
run().then(()=>process.exit(0),e=>{console.error(String(e.stack??e).split('\n').map(x=>x.slice(0,180)).slice(0,12).join('\n'));process.exit(1)})
