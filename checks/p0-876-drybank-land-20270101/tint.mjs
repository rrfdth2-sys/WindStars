// Separate stock control for the lifetime check. Only build terrain, with no late scene setup.
import {gunzipSync} from 'node:zlib'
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

// Only replay the two colour operations from this signed-off delivery, in the detached visual scene.
assert.equal(sha(raw),'0bfea5e22adc5f3ae0429e7d987c87ab01e35a744fb36b76ba938ec8852dc639')
function part(first,last){
 const start=raw.indexOf(first),end=raw.indexOf(last)
 assert(start>0&&end>start&&raw.lastIndexOf(first)===start&&raw.lastIndexOf(last)===end)
 return raw.slice(start,end+last.length)
}
const blend=part('const[L,y,k,b]=M.bounds,z=new Map(M.washes','throw Error("M04-A terrain vertex or seam missing")')
const apply=part('const L=new Set;for(const y of s){const k=M?y.tint:y.was;','for(const y of L)y.needsUpdate=!0;g=M}').slice(0,-4)
const paint='export function afterTerrain(a,t){const s=[];for(const M of t){'+blend+'}const M=true;'+apply+'return s.length;}'
let s=raw
function hit(old,next){
 assert(s.indexOf(old)>0&&s.indexOf(old)===s.lastIndexOf(old),old)
 s=s.replace(old,()=>next)
}
hit('rw().catch(z6);','export {I7 as Scene,vs as terrain,hf as sky}; export const stats=()=>[E4,ne];'+paint)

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
const ref=JSON.parse(read(new URL('./memory.json',import.meta.url)))
const land=scene.children.slice(offset)
const first=terrainProof(land,open)
assert.equal(first.digest,ref.digest)
const observations=JSON.parse(gunzipSync(Buffer.from(read(new URL('./runs.gz.b64',import.meta.url),'utf8'),'base64')))
const ready=JSON.parse(observations['route/A1']).terrain
const delta=first.hashes.flatMap((k,j)=>JSON.stringify(k)===JSON.stringify(ready.hashes[j])?[]:[k.slice(0,k.length===2?1:2)])
const counts=({hashes,digest,...other})=>other
assert.deepEqual(counts(first),counts(ready))
const islands=[...raw.matchAll(/bounds:\[([-0-9.,]+)\],rocks:\[.*?\],crown:\{[^}]*\},washes:(\[\[[-0-9.,\[\]]+\]\])/g)].map(
 m=>({bounds:m[1].split(',').map(Number),washes:JSON.parse(m[2].replaceAll(',.',',0.'))}))
assert.deepEqual(islands.map(i=>i.washes.length),[160,219])
const updates=api.afterTerrain(land.filter(k=>k.isLOD).map(t=>t.levels[0].object),islands)
const composed=terrainProof(land,open)
assert.deepEqual(composed,ready)
const colour={changed:delta.length,operations:updates,differentPoints:new Set(islands.flatMap(t=>t.washes.map(q=>q.slice(0,2).join(',')))).size,applied:composed.digest,read:[sha(blend),sha(apply)]}
console.log(JSON.stringify({colour,original:sha(raw),endSeed,immediate:first.digest,candidateImmediate:ref.digest,fullReady:ready.digest,changedAfterAssembly:delta},null,1))
