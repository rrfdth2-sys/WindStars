// Static API inspection with the delivered production module. No scene is created.
import fs from 'node:fs'
import {resolve,join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const [app,root]=process.argv.slice(2).map(x=>resolve(x))
const file=join(app,'web/assets/rapier-wasm-DtoftTa9.js')
const hash=x=>createHash('sha256').update(x).digest('hex')
const text=fs.readFileSync(file,'utf8')
assert.equal(hash(text),'39ad97eeb000b7faed71a38e1f9e9f793a2c112277493626d251349c126cd9e5')
const body=Buffer.from(text.match(/AGFzbQ[A-Za-z0-9+/=]{100000,}/)[0],'base64')
assert.equal(hash(body),'ed77ae07ee0177f8128a4c2e3b4321b31ac8f424e7d894bbec2e7acc1d546447')
assert(body.equals(fs.readFileSync(join(root,'rapier_wasm3d_bg.wasm'))))
const mod=new WebAssembly.Module(body)
const exports=WebAssembly.Module.exports(mod).map(q=>q.name),imports=WebAssembly.Module.imports(mod).map(q=>q.name)
const {P:R}=await import(pathToFileURL(file).href)
await R.init()
assert.equal(R.version(),'0.17.3')
const proto=k=>Object.getOwnPropertyNames(R[k].prototype).sort()
const timing=/[Tt]iming|timer|counter|profil|clock|performance|elapsed|timestamp|time.*(?:solver|step|broad|narrow|ccd|island|integration|collision)|now_/i
const cls=Object.fromEntries(['PhysicsPipeline','BroadPhase','NarrowPhase'].map(k=>[k,proto(k)]))
const bindings=Object.fromEntries(['pipeline/physics_pipeline.d.ts','pipeline/world.d.ts','geometry/broad_phase.d.ts','geometry/narrow_phase.d.ts','geometry/collider.d.ts','rapier_wasm3d_bg.wasm.d.ts'].map(k=>[k,hash(fs.readFileSync(join(root,k)))]))
const api={node:process.version,version:R.version(),publishedJS:hash(text),wasm:hash(body),bytes:body.length,sameAsPinned:true,bindings,
 phases:cls,worldKeys:proto('World').length,worldKeywordMatches:proto('World').filter(q=>timing.test(q)),worldMethods:proto('World'),wasmExports:exports.length,wasmImports:imports.length,
 wasmTimingImports:imports.filter(q=>timing.test(q)),wasmTimingExports:exports.filter(q=>timing.test(q)),nameSections:WebAssembly.Module.customSections(mod,'name').length,
 wasmPipeline:exports.filter(q=>/raw(physicsPipeline|broadphase|narrowphase)_/i.test(q)).sort(),
 collisionFlags:Object.fromEntries(Object.entries(R.ActiveCollisionTypes).filter(([k,v])=>typeof v==='number'))}
const dt=Object.getOwnPropertyDescriptor(R.World.prototype,"timestep")
api.timestepReadWrite=!!dt?.get&&!!dt?.set
assert.equal(api.collisionFlags.DEFAULT,15)
console.log(JSON.stringify(api,null,1))
