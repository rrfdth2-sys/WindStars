import {measure} from './measure.mjs'
import {host} from './env.mjs'
import {registerHooks,createRequire} from 'node:module'
import {join,resolve} from 'node:path'
import {pathToFileURL,fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync,writeFileSync} from 'node:fs'
const [priv,job,mode]=process.argv.slice(2)
const dir=resolve(priv,'original'),root=join(dir,'web'),entry=join(root,'assets','index-hryKSARD.js')
const sha=v=>createHash('sha256').update(v).digest('hex')
const mf=readFileSync(join(dir,'manifest.json'))
assert.equal(sha(mf),'9c8b28240bb5d6fd607b879f7bce1aa63c57dcf2f8ad8165c42999d607e255ff')
for(const {name,sha256}of JSON.parse(mf))assert.equal(sha(readFileSync(join(root,name))),sha256)
const cpu=createRequire(import.meta.url)(resolve(priv,'thread.node'))
const pause=()=>new Promise(setImmediate)
const env=host(dir)
function replace(src,tag,value){
 assert.equal(src.split(tag).length,2,tag.slice(0,65));return src.replace(tag,()=>value)
}
import {insert,names,subset} from './taps.mjs'
import {fine,railParts,railFile} from './fine.mjs'
globalThis.fineMark=globalThis.timerMark=()=>{}
const railPath=join(root,railFile),useFine=mode==='detail'||mode==='writes'
const f=pathToFileURL(entry).href
const entryTap=(src)=>{
 src=replace(src,'a=new Ui({canvas:i,','a=new globalThis.CPUOnly({canvas:i,')
 src=replace(src,'async function Q5(n){','async function Q5(n){globalThis.failBoot=n;')
 src=replace(src,'requestAnimationFrame(h3)}_p().catch(Q5);',`globalThis.auditRead=()=>({canvas:i,game:P,quality:h,pos:F,hero:O,phys:k,world:A,rail:E,zone:C,scene:d,t:bt,dt:m1,elapsed:Al,acc:a8});requestAnimationFrame(h3)}globalThis.actualBoot=_p();`)
 return insert(useFine?fine(src,replace):src,replace)
}
registerHooks({load(url,context,next){
 if(useFine&&url===pathToFileURL(railPath).href)return {source:railParts(readFileSync(railPath,'utf8'),replace),format:'module',shortCircuit:true}
 if(url===f)return {source:entryTap(readFileSync(entry,'utf8')),format:'module',shortCircuit:true}
 return next(url,context)
}})
async function run(){
 await import(f)
 await globalThis.actualBoot
 const read=globalThis.auditRead
 let ts=read().t
 env.raf(ts)
 for(let n=0;n<200&&document.body.dataset.ready!=='1';n++){await pause();if(globalThis.failBoot)throw globalThis.failBoot}
 assert.equal(document.body.dataset.ready,'1')
 const {phys,rail,game,hero,zone,world,canvas,quality,dt}=read()
 assert.equal(quality,2);assert.equal(dt,1/60)
 console.log('boot',env.loaded.size,env.errors,game.p.toArray(),phys.world.colliders.len(),canvas.__p0SealedRead().steps,canvas.__p0SealedRead().active,canvas.__p0SealedRead().buffers)
 if(mode==='startup'){
  env.raf(ts+=100)
  console.log('start',game.p.toArray(),phys.world.colliders.len(),canvas.__p0SealedRead().steps,env.id('name')?.textContent)
  return
 }
 await measure(read,env,ts,cpu,job,mode)
}
process.once('beforeExit',()=>{console.error('premature',env.loaded.size,[...env.loaded].slice(-6),env.errors,env.items.length,env.id('loading')?.textContent,!!globalThis.actualBoot,!!globalThis.auditRead);process.exitCode=1})
await run().then(()=>process.exit(0),e=>{console.error(String(e.stack??e).split('\n').map(s=>s.slice(0,206)).slice(0,11).join('\n'));process.exit(1)})
