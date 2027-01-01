// DryBank 876 CPU/DOM startup. The private QA renderer creates lists only.
import {readFileSync as read,writeFileSync as write,readdirSync,lstatSync} from 'node:fs'
import {resolve,join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {registerHooks} from 'node:module'
const [root,three,out]=process.argv.slice(2,5).map(k=>resolve(k))
const here=p=>new URL('../'+p,import.meta.url)
const environment=here('p0-mobile-present-20261230/env.mjs')
const lists=here('p0-render-870-20261231/lists.mjs')
const digest=b=>createHash('sha256').update(b).digest('hex'),J=JSON.stringify
const web=join(root,'web'),m=JSON.parse(read(join(root,'trace-build.json')))
assert.equal(m.mode,'stock');assert.equal(m.source,'34267cc88a3c14bd32276e876be7d350b503556814c215638df50d0540e6d145')
assert.equal(m.raw,'574e2a40605c3647f4a923c9104b78c85f83a2d3c0a764126ae6c4fca6fe28ee')
assert.equal(m.observed,'42fb21e8c92f15e023248c3151ecbd667f4f5478672e839b62752490dc49158b')
assert.equal(digest(read(join(root,'dom.json'))),'8eaa0f4a3757def19ce2765f142e0bc034b0d5a44de855d8df55ef3c0a7a141a')
assert.equal(digest(read(environment)),'c9c969f15770e06e2796fc2e3625630e3409960736014bae02dce0bb5d932086')
const files=readdirSync(web,{recursive:true}).sort().flatMap(name=>{
 const path=join(web,name),s=lstatSync(path)
 assert(!s.isSymbolicLink())
 return s.isFile()?[{name,bytes:s.size,sha256:digest(read(path))}]:[]
})
assert.equal(digest(J(files)),m.observed)
const launch=files.filter(f=>/^assets\/index-.*\.js$/.test(f.name))
assert.equal(files.length,101);assert.equal(launch.length,1)
const {host}=await import(environment.href),env=host(root),el=env.id
assert.equal(digest(read(lists)),'29f5ab38ec311f4edf8fab5fa978fd708e449c86d91b62ab7d849224379722bb')
assert.equal(digest(read(join(three,'src/Three.Core.js'))),'7058d79a1e5b06173401fbe79d331c4af4c73198c74add964771b5bd7f1afd1b')

Object.assign(globalThis,{innerWidth:1280,innerHeight:720,devicePixelRatio:1,matchMedia:q=>({media:q,matches:false,addEventListener(){}})})
const ui=globalThis.HTMLElement.prototype
if(!('firstChild'in ui))Object.defineProperty(ui,'firstChild',{get(){return this.children[0]}})
const originalFetch=globalThis.fetch
assert.equal(localStorage.length,0)
let probes=0
globalThis.fetch=async(r,o)=>{
 const url=new URL(typeof r==='string'?r:r.url??r,location.href)
 if(url.href==='https://appassets.androidplatform.net/__windstars_installed_build.json'){
  probes++;return new Response(null,{status:204})
 }
 return originalFetch(r,o)
}

const {setup}=await import(lists.href)
await setup(three,{begin(){throw Error('unexpected frame')},draw(){},end(){}})
const entry=pathToFileURL(join(web,launch[0].name))
const srcSha=JSON.parse(read(new URL('./offsets.json',import.meta.url)))['index-GP0WrtUG.js'].sha
const calls=[],rows=new Map()
let shells
const rnd=t=>+t.toFixed(3)
globalThis.__wallRay=(ray,targets,id)=>{
 if(!shells)shells=targets.map(o=>({name:o.name,triangles:(o.geometry.index??o.geometry.attributes.position).count/3}))
 assert.equal(ray.far,9)
 const t=performance.now()
 const hits=ray.intersectObjects(targets,false)
 const ms=performance.now()-t
 calls.push([rows.get(id).index,hits.length,rnd(ms)])
 return hits
}
globalThis.__guideRead=(physics,signs,make)=>{
 const graph=()=>[physics.world.bodies.len(),physics.world.colliders.len()]
 const before=graph()
 signs.forEach((s,index)=>rows.set(s.id,{index,layer:s.at.layer,placed:false}))
 const start=process.threadCpuUsage(),t=performance.now(),guide=make(),ms=performance.now()-t,cpu=process.threadCpuUsage(start)
 const after=graph()
 assert.deepEqual(before,after)
 assert(guide.available&&rows.size===6&&calls.length>0)
 for(const {data,mesh} of guide.boards){
  assert(!mesh.visible&&mesh.userData.wayfinding===data.id)
  Object.assign(rows.get(data.id),{placed:true,visible:mesh.visible,spawnXZ:rnd(Math.hypot(mesh.position.x,mesh.position.z-115))})
 }
 const record={web:m.raw,observer:m.observed,entry:srcSha,script:digest(read(new URL(import.meta.url))),
  before,after,shells,signs:[...rows.values()],wallMs:rnd(ms),cpuMs:(cpu.user+cpu.system)/1000,
  columns:['signIndex','intersections','rayWallMs'],calls}
 write(out,J(record)+'\n')
 console.log(J({...record,calls:calls.length,rayWall:rnd(calls.reduce((v,c)=>v+c[2],0))}))
 process.exit(0)
}
registerHooks({load(url,ctx,next){
 const got=next(url,ctx)
 if(url!==entry.href)return got
 let s=Buffer.from(got.source).toString()
 assert.equal(digest(s),srcSha)
 // Both spans refer only to the pinned CPU observation build. Preserve the complete constructor and all hits.
 const j=1147276,h=843842
 s=s.slice(0,j)+'globalThis.__guideRead(x,Hr,()=>'+s.slice(j,j+13)+')'+s.slice(j+13)
 s=s.slice(0,h)+'globalThis.__wallRay(s,o,c.id)'+s.slice(h+24)
 return {...got,source:s}
}})
try{
 await import(entry);await globalThis.__boot;throw Error('missed guide')
}catch(e){console.error(String(e?.stack||e).slice(-600));process.exit(1)}
