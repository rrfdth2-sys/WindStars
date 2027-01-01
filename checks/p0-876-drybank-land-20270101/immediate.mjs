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

let s=raw
function hit(old,next){
 assert(s.indexOf(old)>0&&s.indexOf(old)===s.lastIndexOf(old),old)
 s=s.replace(old,()=>next)
}
hit('rw().catch(z6);','export {I7 as Scene,vs as terrain,hf as sky}; export const stats=()=>[E4,ne];')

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
console.log(JSON.stringify({original:sha(raw),endSeed,immediate:first.digest,candidateImmediate:ref.digest,fullReady:ready.digest,changedAfterAssembly:delta},null,1))
