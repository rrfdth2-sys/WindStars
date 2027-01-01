// One clean-world diagnostic. Real application dispatch, stock map, synthetic keyboard and rAF.
import {readFileSync as read,readdirSync as ls}from 'node:fs'
import {registerHooks}from 'node:module'
import {fileURLToPath}from 'node:url'
import {basename,dirname,resolve}from 'node:path'
import assert from 'node:assert/strict'
import {open,stages,fields}from './meter.mjs'
import {mapSources,sha}from './sites.mjs'
const native=new URL('../p0-876-drybank-frame-cpu-20270101/native.mjs',import.meta.url)
let src=read(native,'utf8')
assert.equal(sha(src),'918a5690cd7ee40dd7ff9016459b7ffbfeeb0303cf22722d8e839f571fe5bbcc')
assert.equal(sha(read(new URL('./instrument.mjs',native))),'b017fba2549b7a3fb32da2c016264a57aa50a26fabc7bbf63d6809a94ad31315')
const detailed=process.argv[7]==='cost',root=resolve(process.argv[2],'web/assets')
assert(detailed||process.argv[7]==='coarse')
const {q,overhead}=open(resolve(process.argv[8]))
const {table,sites,patched}=mapSources(root,read,ls(root),detailed)
const entry='index-xSwoJ4VJ.js'
globalThis.__q876=q
globalThis.__qHost={boot:patched.get(entry),table,sites,stages,fields,loaded:[entry],overhead,
 hook(url,mod){
  if(!url.startsWith('file:'))return mod
  const p=fileURLToPath(url),f=basename(p)
  if(dirname(p)!==root||!patched.has(f)||f===entry)return mod
  assert.equal(sha(Buffer.from(mod.source)),table[f][0])
  globalThis.__qHost.loaded.push(f)
  return {...mod,source:patched.get(f)}
 }}
function edit(a,b){const i=src.indexOf(a);assert(i>0&&i===src.lastIndexOf(a),a);src=src.slice(0,i)+b+src.slice(i+a.length)}
edit('const marked=observe(source)','const q=globalThis.__q876,qa=globalThis.__qHost;const marked=observe(qa.boot)')
edit('return mod\n}})','return qa.hook(url,mod)\n}})')
edit('frames.push(f)',`
 const local=canvas.__p0LocalRead(),g56=canvas.__p0Query56()
 assert(g56&&local&&!g.fallbacks&&!g.reason&&s.retirement&&s.active<s.total)
 f.counts=[s.controllers,s.fullIndexes,local.reads,local.demand,local.explicit,local.stepBuilds,local.deferred,
  local.why.periodic||0,local.interior,g.plans,g.covered,g.checks,s.scans,s.changes,s.wokenHandles,s.retiredHandles,
  v.masked,v.scans,v.visits,g56.refused,g56.declined['player/castRayAndGetNormal']||0,local.age]
 f.fly=!!game.fly;f.glide=!!game.glide
 f.bars=[yard.receiver.closed,yard.receiver.bufferSolid,yard.routeGrant??null]
 f.tick=globalThis.__qSample??null
 frames.push(f)`)
edit(' env.raf(ts)\n const t=performance.now(),c=cpu()',' q.frame();env.raf(ts);globalThis.__qSample=q.stop()\n const t=performance.now(),c=cpu()')
const a=src.indexOf('async function route(prefix)'),b=src.indexOf('async function runGame(){')
assert(a>0&&b>a)
src=src.slice(0,a)+`
function tap(code){key(true,code);key(false,code)}
async function segment(label,stop){
 const before=frames.at(-1)
 assert((stop-before.steps)%6===0)
 for(let i=before.steps;i<stop;i+=6){
  const f=await frame(label,100)
  assert(f.steps===i+6&&f.tick.rows.length===7)
 }
 const f=frames.at(-1)
 console.log(label,f.steps,f.layer,f.anim,f.position.map(r),f.grounded,f.fly,f.glide,f.queries-before.queries,f.counts[2]-before.counts[2])
}
async function runRoute(){
 await segment('warm',36)
 await segment('stand',66)
 tap('Space');await segment('jump',150)
 await segment('ready',192)
 tap('KeyR');await segment('powered',240)
 tap('KeyR');await segment('fold',306)
 await segment('recover',336)
 key(true)
 try{await segment('walk',372)}
 finally{key(false)}
 await segment('stop',390)
 const {table,sites,stages,fields,loaded}=qa
 Object.assign(run,{table,sites,stages,fields,loaded,runner:qa.runner,overheadNs:qa.overhead()})
}
`+src.slice(b)
edit("await route('surface');await visit();await route('cave')","await runRoute()")
globalThis.__qHost.runner=sha(src)
const hook=registerHooks({load(url,ctx,next){
 if(url===native.href)return {format:'module',source:src,shortCircuit:true}
 return next(url,ctx)
}})
try{await import(native)}finally{hook.deregister()}
