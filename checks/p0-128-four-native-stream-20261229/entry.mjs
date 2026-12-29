// Disposable binding lab. No patching, no game launch and no asset copies.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {createRequire} from 'node:module'
import {createHash} from 'node:crypto'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
const req=createRequire(resolve('package.json')), ts=req('typescript')
export const sha=x=>createHash('sha256').update(x).digest('hex')
export const inputs={}
function pin(file,expected,label=file){
 const buf=read(file)
 assert.equal(sha(buf),expected,label)
 inputs[label]=expected
 return buf.toString()
}
const rapier='node_modules/@dimforge/rapier3d-compat/rapier.es.js'
pin(rapier,'e0f7783dae9d3d175ec62c0cafdad84261d8c64c5f7da6ae5b24e858cf9ab759')
const lib=pathToFileURL(resolve(rapier)).href,three=pathToFileURL(resolve('node_modules/three/build/three.module.js')).href
export const {default:R}=await import(lib),T=await import(three)
await R.init()
assert.equal(R.version(),'0.17.3')
assert.equal(ts.version,'5.9.3')
assert.equal(T.REVISION,'180')
function compile(source){
 const js=ts.transpileModule(source,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}}).outputText
 return import('data:text/javascript;base64,'+Buffer.from(js).toString('base64'))
}
const mesh=pin('src/cartography/m02-return-shared-mesh.ts','9b48d6c53aa5f04910771e490c2c3e567be75f0d03fd4ac2b2fc4ddbcee1d4e8')
const builder=await compile(mesh.replace('"three"',JSON.stringify(three)).replace('"@dimforge/rapier3d-compat"',JSON.stringify(lib)))
const source=pin('src/cartography/m02-return-unified-closed.ts','308217a8ac2857623f5c7e6caf79caa2aac6cdd8d5c11a16ca046f5706832df8')
const cells=pin('src/world/sealed-cells.ts','95dcb6f92f88a86e00f3708e7f5439bb0253c1d11c46de6f819c2f8cb73987c5')
const q=cells.slice(cells.indexOf('type V='),cells.indexOf('export const useSealedCells'))
export const {queryBounds,overlaps,swept,vec}=await compile(q+'\nexport {queryBounds,overlaps,swept,vec}')
function method(path,hash,key,name){
 const ast=ts.createSourceFile(path,pin(path,hash),ts.ScriptTarget.ES2022,true)
 const k=ast.statements.find(n=>ts.isClassDeclaration(n)&&n.name?.text===key)
 return k.members.find(n=>ts.isMethodDeclaration(n)&&n.name.getText(ast)===name).getText(ast)
}
const floor=method('src/physics.ts','7beee52c5558f34252a57da25db0ddc16fcb5590850c75c1696ec313ec8fb89c','Physics','swordFloor')
const check=method('src/animation/swordAssist.ts','f9301e62708f76d71efafb3104ec5e66a6c2e8681a388aa5e01820e9a6e4c1af','SwordAssist','supported')
export const {Floor,Check}=await compile('import R from '+JSON.stringify(lib)+'; import {Vector3 as V} from '+JSON.stringify(three)+
 ';export class Floor{'+floor+'}\nexport class Check{eye=new V();normal=new V();'+check+'}')
pin('src/game.ts','ac84fd6d0e41acd43db457ca6394be0f934a5b9b1d683659b950ac512fa2b71c')
pin('src/world/solver-regions.ts','9ce5fc0ae30b6f565b2e2e32fcc190301419c47f73e2b0d8b185627d0653b376')
pin('src/world/local-index.ts','7b8f2f63b32c0f846f14e6a001a390c2e292717993facc1aefc9d9b6f4088ba4')
pin('src/cartography/m02-jade-mirror-entry.ts','cd9e86aa78e4c16ca84610ea5b716011cfd3ca7f455bbba8f98a2d6cf911bab3')
pin('src/cartography/m02-loaded-field-preview.ts','9e4056d279e37dda1fde4e44c101654281a22a0dd0964ec8cb135db60d2c0a8c')
const saved=JSON.parse(pin(process.argv[2],'33c3546382de0fc80de75d4b37e500555c8a88d14a4898dff21b6969fe6b0868','v01f/return-closed.json'))
const section=saved.sections.find(s=>s.id==='north-fern-bridge')
assert.equal(section.root,'9765043de15f37da43e58f863a11e9da717d59fc239ad172223574d54fdcb0f0')
const heads=new Set(['rail-head','running-head','run-head']),caps=new Set(saved.physicalCaps)
const refs=new Map(),all=saved.sections.flatMap(s=>s.partGroups.flat())
for(const g of [saved.sharedOrigins,saved.eastProfileSharedOrigin])for(const id of g.partIds)refs.set(id,g.origin)
assert(source.includes('const coherentFrame:RailVec=[192,16,192]'))
const rail=all.filter(p=>heads.has(p.role))
for(const p of rail)refs.set(p.id,[192,16,192])
assert.deepEqual([all.length,rail.length,caps.size],[6439,1546,22])
const chosen=new Set(['long-undisturbed-fern-belt-chord','visible-bearing-diagonal','cross-braced-load-path'])
export const parts=section.partGroups.flat(),roles=new Map(parts.map(p=>[p.id,p.role]))
export const ids=parts.filter(p=>chosen.has(p.role)).map(p=>p.id)
assert.deepEqual([roles.size,ids.length,new Set(ids).size],[554,200,200])
for(const id of ids)assert(!refs.has(id)&&!caps.has(id)&&!heads.has(roles.get(id)))
export const classification=Object.fromEntries([...new Set(roles.values())].map(role=>[role,parts.filter(p=>p.role===role).length]))
export function mount(){
 const w=new R.World({x:0,y:0,z:0}),scene=new T.Scene(),objects=new Map(),reverse=new Map(),recipes=new Map()
 for(const group of section.partGroups){
  const data=builder.prepareReturnMeshes(group)
  for(const {id,positions,indices}of data)if(chosen.has(roles.get(id))){
   const o=[0,0,0],index=indices.slice()
   for(let n=0;n<positions.length;n++)o[n%3]+=positions[n]/(positions.length/3)
   const local=positions.map((x,n)=>x-o[n%3])
   // Keep private bytes out of both engine buffers and visible attributes.
   recipes.set(id,()=>R.ColliderDesc.trimesh(local.slice(),index.slice(),R.TriMeshFlags.FIX_INTERNAL_EDGES).setTranslation(...o))
  }
  const out=builder.mountReturnMeshes(scene,w,data,true,refs,true)
  for(const [id,c]of out.colliders){objects.set(id,c);reverse.set(c.handle,id)}
 }
 assert.deepEqual([w.colliders.raw.len(),reverse.size,recipes.size],[554,554,200])
 return {w,scene,objects,reverse,recipes}
}
