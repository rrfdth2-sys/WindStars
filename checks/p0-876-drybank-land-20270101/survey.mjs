// Read only the stock delivery. No measured timing from this count pass is used.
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
hit('rw().catch(z6);','export {I7 as Scene,vs as terrain,hf as sky}; export const stats=()=>[E4,ne.length,r8.length,bt,vt];')
hit('function xl(n,l,t=!1){return t?rs(n,l,!0):bt(n,l)}','function xl(n,l,t=!1){const value=t?rs(n,l,!0):bt(n,l);globalThis.__sample?.(n,l,value,t);return value}')
hit('function is(n,l){const t=fe(n,l)','function is(n,l){globalThis.__raw?.();const t=fe(n,l)')
hit('const o=new Q1(52,52,52,52)','globalThis.__group("base",e*52,u*52);const o=new Q1(52,52,52,52)')
hit('u.add(f);const p=[],g=[],w=[],m=new Map;','u.add(f);globalThis.__group("outer",r,h);const p=[],g=[],w=[],m=new Map;')
hit('function bs(n,l){if(!l||!e1)','function bs(n,l){globalThis.__stone();if(!l||!e1)')
hit('function ws(n,l,t,e){let u=ys(n,l,t,e);','function ws(n,l,t,e){globalThis.__bake(e);let u=ys(n,l,t,e);')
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
const before=api.stats()
const all=new Map()
let group,chunk,stats,stone=false
const item=()=>({chunks:0,vertices:0,seeded:0,externalJitter:0,calls:0,rawCalls:0,stoneCalls:0,stoneRaw:0,localUnique:0,unique:0,duplicatesInside:0,extraAcross:0,unequal:0,signedZero:0,nonInteger:0,outside:0})
const out={original:sha(raw),seedBefore:before[0],openings:before[1],districts:before[2],base:item(),outer:item()}
const maps={base:new Set(),outer:new Set()}
globalThis.__group=(name,x,z)=>{group=name;stats=out[group];stats.chunks++;chunk={x,z,side:name==='base'?52:32,seen:new Set()};stone=false}
globalThis.__stone=()=>{stone=true}
globalThis.__bake=noise=>{stats.vertices++;if(noise===undefined)stats.seeded++;else stats.externalJitter++}
globalThis.__raw=()=>{if(stone)stats.stoneRaw++;else stats.rawCalls++}
globalThis.__sample=(x,z,y,legacy)=>{
 if(stone){stats.stoneCalls++;return}
 stats.calls++
 assert(!legacy&&Number.isFinite(y))
 if(Object.is(x,-0)||Object.is(z,-0))stats.signedZero++
 if(!Number.isSafeInteger(x)||!Number.isSafeInteger(z)){stats.nonInteger++;return}
 if(x<chunk.x-2||x>chunk.x+chunk.side+2||z<chunk.z-2||z>chunk.z+chunk.side+2)stats.outside++
 assert(Math.abs(x)<4096&&Math.abs(z)<4096)
 const key=(x+4096)*8192+z+4096
 if(chunk.seen.has(key))stats.duplicatesInside++
 else {chunk.seen.add(key);stats.localUnique++}
 if(!maps[group].has(key)){maps[group].add(key);stats.unique++}
 if(!all.has(key))all.set(key,y)
 else if(!Object.is(all.get(key),y))stats.unequal++
}
const boundary=scene.children.length
const setLevel=api.terrain(scene)
setLevel(2)
const after=api.stats()
assert.equal(before[3],after[3]);assert.equal(before[4],after[4])
out.seedAfter=after[0]
out.sharedProvider=true
out.uniqueAll=all.size
for(const g of [out.base,out.outer]){
 assert.equal(g.calls,g.vertices*7)
 g.extraAcross=g.localUnique-g.unique
}
const tiles=scene.children.slice(boundary)
out.lod=tiles.filter(t=>t.isLOD).length
out.exterior=tiles.length-out.lod
out.shared=0;out.cuts=0;out.rock=0
for(const tile of tiles.filter(t=>t.isLOD)){
 const [a,b]=tile.levels.map(l=>l.object.geometry)
 assert.equal(tile.levels[1].distance,142)
 if(a.getAttribute('ravineLithology'))out.rock++
 for(const name of ['position','normal','color','ravineLithology'])assert.equal(a.getAttribute(name),b.getAttribute(name))
 if(a.index===b.index)out.cuts++
 out.shared++
}
console.log(JSON.stringify(out,null,1))
