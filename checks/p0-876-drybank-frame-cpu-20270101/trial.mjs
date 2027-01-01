// Generate timing harness in memory from this directory's unchanged exploratory profiler.
// No release files are changed and no browser runs. Modes A and B differ only by install(true).
import {readFileSync as read} from 'node:fs'
import {registerHooks} from 'node:module'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const sha=b=>createHash('sha256').update(b).digest('hex')
const path=new URL('./native.mjs',import.meta.url)
let src=read(path,'utf8')
function replace(k,s){
 assert(src.indexOf(k)>0&&src.indexOf(k)===src.lastIndexOf(k),k)
 src=src.replace(k,()=>s)
}
replace("detailed=mode==='profile'","detailed=true\nassert(mode==='A'||mode==='B')\nlet owner;import {prepare} from './axis.mjs'\nimport {submit,finish,states} from './observe.mjs'")
replace("new Function('return true')()","run.runner=globalThis.__runner")
replace('const k=passes[pass]',"submit(pass,g,m,o,group,from,count,instances);const k=passes[pass]")
replace('frames.push(f)',`f.commands=finish(a.renderer.calls)
 frames.push(f)
 if(frames.length===1){
  owner=prepare(__snap().scene)
  run.install={scope:owner.snap(),enabled:owner.install(mode==='B')}
 }
 if([1,5,13,21,27,28,32,40,48,54].includes(frames.length)) f.sample=states(__snap().scene,owner)
 f.counts={...owner.counts}`)
replace('run.memory=process.memoryUsage()',`run.memory=process.memoryUsage()
 run.applied={...owner.counts};owner.off()
 run.withdraw=states(__snap().scene,owner)
 assert.deepEqual(run.withdraw,frames.at(-1).sample)`)
const hook=registerHooks({load(url,ctx,next){
 if(url===path.href)return {format:'module',source:src,shortCircuit:true}
 return next(url,ctx)
}})
globalThis.__runner=sha(src)
await import(path)
hook.deregister()
