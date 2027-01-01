// One lifetime check in a separate process. Explicit GC is never part of the timed starts.
import {apply,undo,original} from './overlay.mjs'
import {terrainProof} from './physical.mjs'
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {registerHooks} from 'node:module'
import {join,resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
const root=resolve(process.argv[2]),previous=resolve(process.argv[3])
const {localDOM,sha}=await import(pathToFileURL(join(previous,'native.mjs')))
const stock=JSON.parse(read(join(previous,'stock.json')))
assert.equal(stock.source,'34267cc88a3c14bd32276e876be7d350b503556814c215638df50d0540e6d145')
localDOM()
const allowed=new Map()
for(const [k,[n,key]]of Object.entries(stock.staged)){
 const bytes=read(join(root,k))
 assert.equal(bytes.length,n);assert.equal(sha(bytes),key)
 if(k.endsWith('.js'))allowed.set(pathToFileURL(join(root,k)).href,bytes.toString())
}
const main=pathToFileURL(join(root,'assets/index-xSwoJ4VJ.js')).href
const raw=allowed.get(main)

assert.equal(typeof global.gc,'function')
const tick=()=>new Promise(resolve=>setImmediate(resolve))
const samples={}
function record(k){
 const {rss,heapUsed,arrayBuffers,external}=process.memoryUsage()
 samples[k]=[rss,heapUsed,arrayBuffers,external]
}
function assemble(mode){
 const before=performance.now()
 const built=apply(raw,mode)
 assert.equal(undo(built),raw)
 const checksum=sha(built.source)
 const elapsed=performance.now()-before
 return {checksum,elapsed}
}
await tick()
global.gc()
record('beforeControl')
const control=assemble(false)
record('afterControl')
await tick()
global.gc()
record('beforeAssembly')
const candidate=assemble(true)
record('afterAssembly')
await tick()
global.gc()
record('afterAssemblyGC')
assert.equal(control.checksum,original)
let s=apply(raw,true).source
assert.equal(sha(s),candidate.checksum)
let target,count=0
globalThis.__scratch=v=>{
 assert(v instanceof Float64Array&&v.byteLength===25992)
 target=new WeakRef(v);count++
}
function hit(old,next){
 assert(s.indexOf(old)>0&&s.indexOf(old)===s.lastIndexOf(old),old)
 s=s.replace(old,()=>next)
}
hit('rw().catch(z6);','export {I7 as Scene,vs as terrain,hf as sky}; export const stats=()=>[E4,ne];')

hit('const __grid=new Float64Array(57*57);','const __grid=new Float64Array(57*57);globalThis.__scratch(__grid);')
allowed.set(main,s)
const hook=registerHooks({load(url,ctx,next){
 if(!allowed.has(url))return next(url,ctx)
 return {shortCircuit:true,format:'module',source:allowed.get(url)}
}})
const css=Object.keys(stock.staged).filter(k=>k.endsWith('.css'))
document.getElementsByTagName=tag=>tag==='link'?[{rel:'stylesheet',href:pathToFileURL(join(root,css[0])).href}]:[]
globalThis.fetch=async(url,options)=>{
 assert(['./v01f/ridge-tide-site.json','./v01f/return-closed.json'].includes(url)&&options.mode==='same-origin')
 return new Response(read(join(root,url)))
}
const api=await import(main)
await (await import(new URL('./m02-dual-entry-BlaxTn9f.js',main))).n.mountM02Landscape()
hook.deregister()
const scene=new api.Scene()
api.sky(scene).quality(2)

const offset=scene.children.length
const adjust=api.terrain(scene)
adjust(2)
const [endSeed,open]=api.stats()
assert.equal(count,1)
assert.equal(target.deref().byteLength,25992)
const terrain=scene.children.slice(offset)
const before=terrainProof(terrain,open)
record('afterTerrainAudit')
let turns=0,retired=false
while(!retired&&turns<4){
 await tick()
 global.gc()
 turns++
 retired=target.deref()===undefined
}
record('afterTerrainGC')
adjust(2)
const again=terrainProof(scene.children.slice(offset),open)
assert.deepEqual(before,again)
console.log(JSON.stringify({scope:'separate lifecycle challenge, explicit collection, no boot measurement',
  memoryColumns:['rss','heapUsed','arrayBuffers','external'],samples,control,candidate,count,turns,retired,
  keptSceneAndSelector:scene.children.length===offset+123,digest:again.digest,endSeed},null,1))
