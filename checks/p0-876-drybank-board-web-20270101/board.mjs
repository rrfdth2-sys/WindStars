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
 delta:'a520f31194cf2bab3d704835b53ab80ef7c6fda4fdfc04d66c1278da02dd1a7e',
 candidate:'e34639ab891192c0a9ebbb4b6a3b4c5bdb5e933b5281803bdf3acddd602103d7',
 wrapper:'4bf470145b44b079e54fc9435762c3d80c8a7dd61264afbc1e33163e99786086'
})
export const sha=s=>createHash('sha256').update(s).digest('hex')
const regular=p=>{assert(lstatSync(p).isFile());return read(p)}
export function apply(original,delta,enable=false){
 assert(Buffer.isBuffer(original)&&sha(original)===pins.original,'original entry mismatch')
 if(enable!==true)return original
 assert(Buffer.isBuffer(delta)&&delta.length===9553&&sha(delta)===pins.delta,'private delta mismatch')
 const p=JSON.parse(delta)
 assert(p.schema===1&&p.original===pins.original&&p.manifest===pins.manifest&&p.target===pins.target&&p.sha===pins.candidate)
 assert(p.encoding==='utf8'&&p.offsets==='UTF-16'&&p.insertDescending.length===2)
 let text=original.toString('utf8')
 for(const [at,v] of p.insertDescending)text=text.slice(0,at)+v+text.slice(at)
 const out=Buffer.from(text)
 assert(out.length===original.length+8846&&sha(out)===pins.candidate,'candidate mismatch')
 for(const [at,v] of [...p.insertDescending].reverse()){
  assert(text.startsWith(v,at))
  text=text.slice(0,at)+text.slice(at+v.length)
 }
 assert(Buffer.from(text).equals(original),'undo mismatch')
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
 const summary={mode:enable===true?'boards':'stock',launcher:sha(s),wrapper:sha(wrapper),manifest:mod.expected,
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
  const extra=new URL(url);extra.search='?private-board-qa='+ ++serial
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
  const directory=mkdtempSync(join(test?.directory||tmpdir(),'ws876-board-'))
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
 const [app,op,delta]=process.argv.slice(2)
 assert(app&&['--verify','--verify-boards','--stock','--boards'].includes(op||'--verify'),
  'node board.mjs APP [--verify | --stock | --verify-boards DELTA | --boards DELTA]')
 const on=op==='--boards'||op==='--verify-boards'
 assert(on?!!delta:!delta)
 const q=await prepare(app,delta,on)
 console.log(JSON.stringify(q.summary))
 if(!op||op.startsWith('--verify'))return
 const {ctx,page}=await q.launch()
 try{if(!page.isClosed())await page.waitForEvent('close',{timeout:0})}
 finally{await ctx.close().catch(()=>{})}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href)await main()
