// Run against the installed package that the real M04-A host aliases to rapier.es.js.
import {createRequire} from 'node:module'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {dirname,resolve,join} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const root=resolve(process.argv[2]),dir=dirname(createRequire(join(root,'package.json')).resolve('@dimforge/rapier3d-compat'))
const bytes=file=>readFileSync(join(dir,file))
const es='rapier.es.js',wasm='rapier_wasm3d_bg.wasm'
const sha=file=>createHash('sha256').update(bytes(file)).digest('hex')
assert.equal(sha(es),'e0f7783dae9d3d175ec62c0cafdad84261d8c64c5f7da6ae5b24e858cf9ab759')
const R=(await import(pathToFileURL(join(dir,es)))).default
await R.init()
assert.equal(R.version(),'0.17.3')
const w=new R.World({x:0,y:-9.81,z:0})
const methods=obj=>Object.getOwnPropertyNames(Object.getPrototypeOf(obj))
const available={query:methods(w.queryPipeline),rawQuery:methods(w.queryPipeline.raw),broad:methods(w.broadPhase),rawBroad:methods(w.broadPhase.raw)}
const bin=bytes(wasm),encoded=bin.toString('base64')
assert(bytes(es).toString().includes(encoded))
const exports=WebAssembly.Module.exports(new WebAssembly.Module(bin)).map(o=>o.name)
const spatial=exports.filter(k=>/querypipeline|broadphase|qbvh|refit|incremental/i.test(k))
assert.deepEqual(spatial.filter(k=>/incremental|refit|update|insert|replace|rebuild/i.test(k)),['rawquerypipeline_update'])
assert.equal(w.queryPipeline.raw.update.length,1)
assert.equal(w.queryPipeline.update.length,1)
const sources=JSON.parse(bytes(es+'.map'))
const frames=[['pipeline/world.ts',289,'this.queryPipeline.update(this.colliders);'],['pipeline/world.ts',311,'this.propagateModifiedBodyPositionsToColliders();'],
 ['pipeline/world.ts',312,'this.queryPipeline.update(this.colliders);'],['pipeline/query_pipeline.ts',87,'this.raw.update(colliders.raw);'],
 ['rapier_wasm3d.js',3736,'wasm.rawquerypipeline_update(this.__wbg_ptr, colliders.__wbg_ptr);']]
for(const [file,pos,expected]of frames){
 const idx=sources.sources.findIndex(k=>k.endsWith(file));assert(idx>=0)
 assert.equal(sources.sourcesContent[idx].split('\n')[pos-1].trim(),expected)
}
const b=w.createCollider(R.ColliderDesc.cuboid(.3,.3,.3).setTranslation(23,5,0))
const q=new R.QueryPipeline(),ray=new R.Ray({x:0,y:2,z:0},{x:0,y:-1,z:0})
const cast=()=>q.castRay(w.bodies,w.colliders,ray,4,true)?.collider===b
q.update(w.colliders)
const first=cast()
b.setTranslation({x:0,y:0,z:0})
const direct=b.castRay(ray,4,true),stale=cast()
q.update(w.colliders)
const fresh=cast()
assert(!first&&!stale&&fresh&&direct>0&&direct<4)
q.free();w.free()
console.log(JSON.stringify({version:R.version(),esModule:es,embeddedBytes:bin.length,embeddedEqualsStandalone:true,
 sha256:Object.fromEntries([es,es+'.map',wasm,'rapier_wasm3d.d.ts','pipeline/query_pipeline.d.ts'].map(f=>[f,sha(f)])),
 available,spatial,frames:frames.map(([file,line])=>[file,line]),reposition:{first,direct,stale,fresh}},null,2))
