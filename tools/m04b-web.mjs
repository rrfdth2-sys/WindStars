// From a clean, isolated copy of R8 ON. Only generates private Web files.
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {readFileSync as read} from 'node:fs'
import {resolve,join} from 'node:path'
import {verify,inventory,r8,sha} from '../tests/m04b-host.mjs'
const [root,out,mode='off']=process.argv.slice(2)
assert(root&&out&&['off','atrium','paired','evidence'].includes(mode),'node tools/m04b-web.mjs RECOVERY FRESH_OUTPUT [off|atrium|paired|evidence]')
const base=verify(root)
const env=Object.fromEntries(Object.entries(process.env).filter(([k])=>!/^(?:VITE_)?WS_/.test(k)))
Object.assign(env,{GOMAXPROCS:'2',UV_THREADPOOL_SIZE:'2',WS_PRIVATE_C03_MODEL:resolve(root,'c03-donor/model/liora.glb')})
for(const k of ['RECOVERY_SEALED_FORGE','M02_UNIFIED_YARD_OPTIN','M02_UNIFIED_YARD_DOCK_OPTIN','M02_UNIFIED_YARD_BENCH_OPTIN',
  'M02_UNIFIED_YARD_SEAT_OPTIN','M02_YARD_SHAFT_CLOSED_RECEIVER_OPTIN','M02_YARD_SAFE_RELOAD_OPTIN'])env['WS_'+k]='1'
for(const k of ['FULL_PERF','FORGE_COLD_COHORT','FORGE_VISUAL_TILES','C03_OBSERVER','RENDER_OWNER_AUDIT',
  'YARD_TRACK_REGIONS','FORGE_GUARD_PROFILE','TURNOUT_INSTANCES','YARD_OCCUPANCY_BROAD'])env['VITE_WS_PRIVATE_'+k]='1'
if(mode!=='off')env.WS_M04_B=mode==='evidence'?'paired':mode
if(mode==='evidence')env.WS_M04_B_CAPTURE='1'
const args=['field-habitat-v1','return.json','shaft.json','flora.json'].map(p=>resolve(root,p))
const r=spawnSync(process.execPath,['tools/m02-unified-web.mjs',...args,resolve(out)],{env,stdio:'inherit'})
assert.equal(r.status,0,'private build failed')
const list=inventory(out),result=JSON.parse(read(out+'.receipt.json')).result
assert.equal(sha(JSON.stringify(list)),result.sha256)
const retained=l=>l.filter(i=>!i.name.startsWith('assets/')&&!['index.html','sw.js'].includes(i.name))
assert.deepEqual(retained(list),retained(inventory(base)))
const artist=list.filter(f=>f.name.endsWith('.js')&&read(join(out,f.name),'utf8').includes('windstars/m04b/dry-wall'))
assert.equal(artist.length,mode==='off'?0:1,'compiled dry-wall entry count')
if(artist.length){
 const code=read(join(out,artist[0].name),'utf8')
 assert(code.includes('mica-brow')&&(code.includes('copper-slit')===(mode==='paired'||mode==='evidence')))
}
const diagnostic=list.filter(f=>f.name.endsWith('.js')&&read(join(out,f.name),'utf8').includes('windstars.m04b.frame.1'))
assert.equal(diagnostic.length,mode==='evidence'?1:0,'instrumentation leaked or missing')
if(mode==='off')assert.equal(result.sha256,r8,'OFF must be byte-identical')
else assert.notEqual(result.sha256,r8,'candidate not compiled')
console.log(JSON.stringify({mode,...result,unchangedPublic:retained(list).length,android:'NOT RUN'}))
