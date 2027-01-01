// Untrusted DOM callback challenge in a fresh process. No claim of actual keyboard/pointer reachability.
import {writeFileSync as write,readFileSync as read} from 'node:fs'
import assert from 'node:assert/strict'
import {hash} from './candidate.mjs'
const [, , , ,file,mode]=process.argv
assert(file&&['A','B'].includes(mode))
const selector='ws-full-perf-run',events=[]
let bound=0,receiver
const reg=EventTarget.prototype.addEventListener
EventTarget.prototype.addEventListener=function(name,fn,...rest){
 if(name==='click'&&this.id===selector){
  bound++
  receiver=this
  return reg.call(this,name,function(event){
   const state={type:event.type,trusted:event.isTrusted}
   events.push(state)
   try{return fn.call(this,event)}
   catch(err){
    if(!(err instanceof ReferenceError)||!/before initialization/.test(err.message))throw err
    state.name=err.name
    state.message=err.message
   }
  },...rest)
 }
 return reg.call(this,name,fn,...rest)
}
const log=[]
function send(){
 const button=document.getElementById(selector)
 assert(button&&button===receiver&&button.isConnected&&bound===1)
 const data={mode,sourceProbe:hash(read(new URL('probe.mjs',import.meta.url))),last:log.at(-1),
  loading:document.getElementById('loading')?.isConnected===true,ready:document.body.dataset.ready==='1',
  hasKeyHandler:typeof globalThis.onkeydown==='function',worldStarted:log.includes('world'),
  playerStarted:log.includes('player'),disabled:!!button.disabled,hidden:!!button.hidden,
  how:'isolated DOM .click() without hit-test, at the first timer after terrain begins',events}
 assert(!data.ready&&data.loading&&!data.playerStarted)
 assert.equal(data.worldStarted,mode==='A')
 button.click()
 assert(events.length<=1&&events.every(e=>!e.trusted))
 write(file,JSON.stringify(data)+'\n')
 console.log(mode,data.last,events)
 process.exit(0)
}
Object.defineProperty(globalThis,'__obs',{configurable:true,set(fn){
 Object.defineProperty(globalThis,'__obs',{value(k){
  fn(k);log.push(k);if(k==='terrain')setTimeout(send,0)
 }})
}})
process.argv.push('--counterexample')
await import('./probe.mjs')
