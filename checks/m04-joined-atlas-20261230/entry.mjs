// Run once per private, immutable tree from an empty work directory.
// This exercises the actual M04 pre-transform. It does not bundle or sign a game.
import {createRequire} from 'node:module'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {readFileSync as read,writeFileSync as write} from 'node:fs'
import {resolve,join} from 'node:path'
import {pathToFileURL} from 'node:url'
const [tree,inputs,web,out]=process.argv.slice(2).map(n=>resolve(n))
process.chdir(tree)
const file=n=>read(n,'utf8'),hash=b=>createHash('sha256').update(b).digest('hex')
const req=createRequire(join(tree,'package.json')),ts=req('typescript')
const {pairedPlugins}=await import(pathToFileURL(resolve('tools/m04-ab.mjs')))
const {pins}=await import(pathToFileURL(resolve('tools/m04-a/pins.mjs')))
const proof=JSON.parse(file('tools/m04-69.mjs').split('const proof=')[1].split('\nfunction attachRidge')[0])
const env={...proof.flags,WS_M04_69:"1",WS_M02_UNIFIED:"1",WS_M02_DISTRICT_SHA256:pins.field,
 WS_U01_FLORA_SHA256:pins.surface,WS_M02_SHAFT_PIN:pins.shaft,WS_M02_DISTRICTS:join(inputs,'field-habitat-v1/districts.json'),
 VITE_WS_PRIVATE_P0_RAIL_127:"1",VITE_WS_PRIVATE_P0_TIDE_127K:"1"}
assert.equal(hash(read(env.WS_M02_DISTRICTS)),pins.field)
assert.equal(hash(read(join(inputs,'flora.json'))),pins.surface)
assert.equal(hash(read(join(web,'scenery.glb'))),pins.scenery)
const [plugin]=pairedPlugins(env)
assert.equal(plugin.name,'private-m04-69')
const src=file('src/main.ts'),body=await plugin.transform(src,resolve('src/main.ts'))
plugin.buildEnd()
const hooks=['const m04tour=makeM04Tour(', 'm04tour.menu(', 'm04tour.step(', 'm04tour.observe(', 'm04tour.hint(']
for(const q of hooks)assert.equal(body.split(q).length,2,q)
const files=Object.fromEntries(Object.entries(proof.files).filter(([k])=>k.startsWith('src/preview/m04-tour/')))
const transpile=body=>{
 const code=ts.transpileModule(body,{reportDiagnostics:true,compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}})
 assert.equal(code.diagnostics?.length??0,0)
 return hash(code.outputText)
}
const answer={main:hash(src),plugin:plugin.name,transformed:hash(body),compiled:transpile(body),pins:Object.keys(proof.files).length,
 watched:files,hooks,scenery:pins.scenery,licence:hash(read(join(web,'licenses/Quaternius-Nature.txt'))),
 land:pins.field,flora:pins.surface,typescript:ts.version}
write(out,JSON.stringify(answer,null,1)+'\n',{flag:'wx'})
console.log(plugin.name,answer.pins,answer.transformed)
