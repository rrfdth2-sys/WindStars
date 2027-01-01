// Exercise the V8 observation locations on the real CPU host before consuming a browser lease.
// Only substitute the equal-width renderer alias after the guide definition. Stop after construction.
import {Session} from 'node:inspector/promises'
import {readFileSync as read,writeFileSync as write} from 'node:fs'
import {registerHooks} from 'node:module'
import assert from 'node:assert/strict'
import {prepare,pins,sha} from './board.mjs'
import {arm,redact,prefix} from './probe.mjs'
const q=await prepare(process.argv[7],process.argv[8],true)
const fixture=new URL('../p0-876-drybank-board-mounts-20270101/scene.mjs',import.meta.url)
const record={scope:'V8 location test only, CPU renderer, no browser',sha:sha(q.body),events:[]}
const out=process.argv[4]
const empty=process.argv[9]==='--empty-copy'
const log=e=>record.events.push(e)
let changed
const session=new Session()
session.connect()
const adapter={send:(k,a)=>session.post(k,a),on:(k,f)=>session.on(k,msg=>f(msg.params))}
globalThis.verifyPositions=async (url,body)=>{
 assert.equal(sha(body),pins.candidate)
 globalThis.Q$=globalThis.CPUOnly
 const modified=body.replace('new Ka({canvas:s,','new Q$({canvas:s,').replace('F="windstars.base.moon.open";','F="windstars.base.moon.open";globalThis.collectMarks('+(empty?'Ip,d,A,x':'')+');')
 assert(!body.includes('Q$')&&modified.length>body.length)
 changed=sha(modified);record.instrumented=changed
 const code=registerHooks({load(id,ctx,next){
  const got=next(id,ctx)
  if(id!==url)return got
  assert.equal(sha(Buffer.from(got.source)),pins.original)
  return {...got,source:modified}
 }})
 await arm(adapter,{...q,entry:new URL('../index.html',url).href},log)
 await import(url)
 code.deregister()
}
globalThis.collectMarks=(ctor,scene,world,phys)=>{
 if(empty){
  const clone=new scene.constructor()
  for(const name of ['network/rock','network/geology']){
   const mesh=scene.getObjectByName(name).clone(false)
   mesh.geometry=mesh.geometry.clone()
   mesh.geometry.setDrawRange(0,0)
   clone.add(mesh)
  }
  performance.clearMarks(prefix)
  const separate=new ctor(clone,world,phys)
  record.noLiveMutation=true
  record.copyCount=separate.boards.length
  assert.equal(record.copyCount,0)
 }
 const checks=performance.getEntriesByName(prefix).map(o=>redact(JSON.parse(o.detail)))
 const tags=Object.fromEntries([...new Set(checks.map(k=>k.tag))].map(k=>[k,checks.filter(x=>x.tag===k).length]))
 Object.assign(record,{checks,tags})
 write(out,JSON.stringify(record)+'\n')
 console.log('CPU observer check',tags,checks.filter(k=>k.error).map(k=>k.error).slice(0,2))
 if(empty)process.exit(tags.ray===216&&tags.choice===6&&!tags.get&&!tags.panel&&checks.every(x=>!x.error)?0:1)
 process.exit(tags.choice===6&&tags.panel===5&&tags.stamp===1&&!tags.ray&&tags.finish===1&&checks.every(x=>!x.error)?0:1)
}
registerHooks({load(id,ctx,next){
 const got=next(id,ctx)
 if(id!==fixture.href)return got
 const s=Buffer.from(got.source).toString()
 assert.equal(sha(s),'c1aaba16202028c87d8387ca83fdab154d23fec5e9d2831437a72175bda6e24c')
 const end=s.indexOf('globalThis.__takeMount=')
 assert(end>0)
 return {...got,source:s.slice(0,end)+'await globalThis.verifyPositions(entry.href,patch.source);\n'}
}})
await import(fixture.href)
