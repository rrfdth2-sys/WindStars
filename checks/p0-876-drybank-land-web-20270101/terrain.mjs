// Isolated, default-off DryBank QA. No writes to the installation. One fresh profile per invocation.
import {readFileSync as read,lstatSync,mkdtempSync} from 'node:fs'
import {resolve,join} from 'node:path'
import {tmpdir} from 'node:os'
import {pathToFileURL} from 'node:url'
import {registerHooks} from 'node:module'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
export const pins=Object.freeze({
 launcher:'24ac29280b68077f01d4e621daecaa17e1d00527f40514b65349ecbab313cb50',
 manifest:'574e2a40605c3647f4a923c9104b78c85f83a2d3c0a764126ae6c4fca6fe28ee',
 original:'0bfea5e22adc5f3ae0429e7d987c87ab01e35a744fb36b76ba938ec8852dc639',
 target:'assets/index-xSwoJ4VJ.js',
 delta:'3dd828ad2a86f81e35a348ceebae6d60aac37774643da459bdb9bcd42e0ca2c6',
 candidate:'22b367c08375d2a8bb64314a882f3deaa8c5e3ee909371c7a7b993a4c4463385',
 wrapper:'4bf470145b44b079e54fc9435762c3d80c8a7dd61264afbc1e33163e99786086'
})
export const sha=s=>createHash('sha256').update(s).digest('hex')
const regular=p=>{assert(lstatSync(p).isFile());return read(p)}
export function apply(original,delta,enable=false){
 assert(Buffer.isBuffer(original)&&sha(original)===pins.original,'original entry mismatch')
 if(enable!==true)return original
 assert(Buffer.isBuffer(delta)&&delta.length===4901&&sha(delta)===pins.delta,'private delta mismatch')
 const p=JSON.parse(delta)
 assert(p.schema===1&&p.original===pins.original&&p.manifest===pins.manifest&&p.target===pins.target&&p.candidate===pins.candidate)
 assert(p.unit==='byte'&&p.offset===485423)
 const before=Buffer.from(p.before),after=Buffer.from(p.after)
 assert(before.length===1869&&after.length===2649)
 const replace=(src,from,to)=>{
  assert(src.subarray(p.offset,p.offset+from.length).equals(from))
  return Buffer.concat([src.subarray(0,p.offset),to,src.subarray(p.offset+from.length)])
 }
 const out=replace(original,before,after)
 assert(out.length===1254226&&sha(out)===pins.candidate,'candidate mismatch')
 assert(replace(out,after,before).equals(original),'undo mismatch')
 return out
}
// The original hash check and route allowlist remain mandatory. Only after that check
// may the host serve the attested in-memory entry. The game module gets no QA probes.
export function wrap(s){
 assert.equal(sha(s),pins.launcher)
 const once=(k,v)=>{
  assert(s.indexOf(k)>=0&&s.indexOf(k)===s.lastIndexOf(k))
  s=s.replace(k,()=>v)
 }
 once("const profile=test?join(test.directory,'Profile'):profileDir();","const profile=join(qa.directory,'Profile');")
 once('page.setDefaultTimeout(240000);','page.setDefaultTimeout(240000);await qa.observe?.(ctx,page);')
 once('status:200,body,contentType:', 'status:200,body:qa.serve(f,body),contentType:')
 assert(s.indexOf('assert.equal(hash(body),f.sha256,f.name)')<s.indexOf('body:qa.serve(f,body)'))
 return "const qa=globalThis[Symbol.for('drybank.876.private.qa')];\n"+s
}
let serial=0
export async function prepare(app,delta,enable=false){
 const base=resolve(app),url=pathToFileURL(join(base,'play.mjs'))
 const s=regular(url).toString('utf8'),wrapper=wrap(s)
 assert.equal(sha(wrapper),pins.wrapper)
 const mod=await import(url.href)
 const catalog=mod.validate()
 assert(mod.expected===pins.manifest&&catalog.length===101&&sha(JSON.stringify(catalog))===pins.manifest)
 const entry=regular(join(base,'web',pins.target))
 const body=apply(entry,enable===true?regular(resolve(delta)):null,enable)
 const target=enable===true?pins.candidate:pins.original
 const summary={mode:enable===true?'terrain':'stock',launcher:sha(s),wrapper:sha(wrapper),manifest:mod.expected,
  original:sha(entry),served:sha(body),bytes:body.length,verifiedFiles:catalog.length,servedEntries:0}
 const serve=(f,bytes)=>{
  assert.equal(sha(bytes),f.sha256,'source changed after validation')
  if(f.name!==pins.target)return bytes
  assert.equal(f.sha256,pins.original)
  assert.equal(sha(body),target)
  summary.servedEntries++
  return body
 }
 const importHost=async (directory,observe)=>{
  const key=Symbol.for('drybank.876.private.qa')
  assert(!(key in globalThis))
  const extra=new URL(url);extra.search='?private-terrain-qa='+ ++serial
  let count=0
  const hook=registerHooks({load(id,ctx,next){
   const original=next(id,ctx)
   if(id!==extra.href)return original
   count++
   const src=Buffer.from(original.source).toString('utf8')
   assert.equal(sha(src),pins.launcher)
   const w=wrap(src)
   assert.equal(sha(w),pins.wrapper)
   return {...original,source:w}
  }})
  globalThis[key]=Object.freeze({directory,serve,observe})
  let wired
  try{wired=await import(extra.href)}finally{hook.deregister();delete globalThis[key]}
  assert(count===1&&wired.expected===pins.manifest&&wired.root===mod.root)
  return wired
 }
 const preflight=await importHost(null,null)
 assert.deepEqual(preflight.validate(),catalog)
 let used=false
 const launch=async (test=null,observe=null)=>{
  assert(!used,'one private session only');used=true
  const directory=mkdtempSync(join(test?.directory||tmpdir(),'ws876-terrain-'))
  const wired=await importHost(directory,observe)
  const game=await wired.openWorld({high:true,test})
  try{
   assert(game.fresh&&game.seen.has(pins.target)&&summary.servedEntries===1)
   return game
  }catch(e){await game.ctx.close();throw e}
 }
 return {launch,serve,summary,catalog,entry:mod.entry,body}
}
async function main(){
 const [app,op,delta,...rest]=process.argv.slice(2)
 assert.equal(rest.length,0)
 assert(app&&['--verify','--verify-terrain','--stock','--terrain'].includes(op||'--verify'),
  'node terrain.mjs APP [--verify | --stock | --verify-terrain DELTA | --terrain DELTA]')
 const on=op==='--terrain'||op==='--verify-terrain'
 assert(on?!!delta:!delta)
 const q=await prepare(app,delta,on)
 console.log(JSON.stringify(q.summary))
 if(!op||op.startsWith('--verify'))return
 const {ctx,page}=await q.launch()
 console.log('Verified local entry',q.summary.mode,q.summary.served,q.summary.servedEntries)
 try{if(!page.isClosed())await page.waitForEvent('close',{timeout:0})}
 finally{await ctx.close().catch(()=>{})}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href)await main()
