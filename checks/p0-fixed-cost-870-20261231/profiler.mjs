// One statistical pass over the verified 454818c original entry. No app or dependency edits.
import {registerHooks} from 'node:module'
import {readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {Session} from 'node:inspector/promises'
import assert from 'node:assert/strict'
const runner=new URL('../p0-rail-870-20261231/route.mjs',import.meta.url)
const sha=x=>createHash('sha256').update(x).digest('hex')
const script=readFileSync(runner,'utf8')
assert.equal(sha(script),'9580ceb1374640db16177a653eb3de130655cbd9ffb308a13124092aefd4c86b')
assert.equal(process.argv[5],'A1')
const session=new Session()
function mono(){return Number(process.hrtime.bigint()/1000n)}
let lo,hi,interval=350
globalThis.__openFixed=async()=>{
 session.connect()
 await session.post('Profiler.enable')
 await session.post('Profiler.setSamplingInterval',{interval})
 lo=mono()
 await session.post('Profiler.start')
 hi=mono()
}
globalThis.__closeFixed=async(m,seg,tsWall,tsCPU,phase)=>{
 const close=mono()
 const {profile}=await session.post('Profiler.stop')
 const final=mono()
 session.disconnect()
 const bias=mono()-performance.now()*1000
 assert.equal(m.observed,'5055e74ea78f129e946b54dcc93e9797da2fb3b73e19ca0e2a70e1e6beb8afca')
 for(const v of profile.nodes){
  v.callFrame.url=v.callFrame.url.split('/').at(-1)
  if(v.callFrame.url.includes('wasm:'))v.callFrame.url='WASM'
  delete v.positionTicks
 }
 const data={m,seg,interval,lo,hi,close,final,bias,tsWall:Array.from(tsWall,v=>Math.round(v+bias)),tsCPU:Array.from(tsCPU,Math.round),phase:Array.from({length:37},(_,i)=>phase(i+1)),profile}
 console.log('PROFILE',profile.samples.length,hi-lo,profile.startTime-lo,profile.endTime-close,final-close)
 writeFileSync(process.argv[4]+'.v8',JSON.stringify(data)+'\n',{flag:'wx'})
}
registerHooks({load(url,context,next){
 if(url!==runner.href)return next(url,context)
 const source=script.replace(' const allStart=[cpu(),us()]',' await __openFixed()\n const allStart=[cpu(),us()]')
 .replace(' const load1=loadavg()',' await __closeFixed(m,seg,tsWall,tsCPU,phase)\n const load1=loadavg()')
 assert(source.includes('await __closeFixed(')&&source.includes('await __openFixed('))
 return {format:'module',source,shortCircuit:true}
}})
await import(runner.href)
