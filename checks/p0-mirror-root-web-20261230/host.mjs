// Limited fallback only. Keep the exact archived Node file/Response adapter, with clocks at its boundaries.
import {readFileSync as read,writeFileSync as write}from'node:fs'
import {join}from'node:path'
import {createHash}from'node:crypto'
import assert from'node:assert/strict'
const [src,w]=process.argv.slice(2)
const old=read(join(src,'io.mjs'),'utf8')
const sha=x=>createHash('sha256').update(x).digest('hex')
assert.equal(sha(old),'a1339f857a4669cf07d9c39314eef688b83c2105c65379ac5eed8de6cf95a57c')
const change=(s,from,to)=>{assert.equal(s.split(from).length,2);return s.replace(from,()=>to)}
let adapter=change(old,"clock15=require('./clock.node'),","")
for(const [k,v] of [
 ['const file=await os15.open','tick("openStart");const file=await os15.open'],
 ['s.opened++;','tick("opened");s.opened++;'],
 ['const stream=new ReadableStream','tick("stat");const stream=new ReadableStream'],
 ['return new Response(stream,','tick("stream");const response=new Response(stream,'],
 ["String(size)}})","String(size)}});tick('response');return response"],
 ['const chunk=new Uint8Array(65536)','tick("pull");const chunk=new Uint8Array(65536)'],
 ['s.reads++;','tick("pulled",count);s.reads++;']
])adapter=change(adapter,k,v)
const compiled=read(join(w,'probe.mjs'),'utf8')
assert.equal(sha(compiled),JSON.parse(read(join(w,'build.json'))).main)
const base=change(compiled,'function note16(label, n) {','function note16(label, n) { globalThis.tick16(label,n);')
const test=read(new URL('./diagnose.mjs',import.meta.url),'utf8')
write(join(w,'node-probe.mjs'),base,{flag:'wx'})
write(join(w,'local.mjs'),change(test,'/* existing adapter */',adapter),{flag:'wx'})
const worker=`const {parentPort}=require('node:worker_threads')
globalThis.postMessage=(msg,transfers)=>parentPort.postMessage(msg,transfers)
require('./check.js')
parentPort.on('message',data=>globalThis.onmessage({data}))
`
write(join(w,'broker.cjs'),worker,{flag:'wx'})
