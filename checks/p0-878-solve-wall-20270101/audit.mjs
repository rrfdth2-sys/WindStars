// Inspect the original W02 accumulation and the exact first two 878 module patches. No game launched.
import {readFileSync as read}from'node:fs'
import {join,resolve}from'node:path'
import {pathToFileURL}from'node:url'
import {createHash}from'node:crypto'
import assert from'node:assert/strict'
const sha=b=>createHash('sha256').update(b).digest('hex')
const [old,side,root]=process.argv.slice(2).map(x=>resolve(x))
const file=(dir,n)=>read(join(dir,n))
const meta=JSON.parse(read(new URL('identity.json',import.meta.url)))
assert.equal(sha(file(old,'trace.mjs')),meta.oldLoader)
assert.equal(sha(file(side,'trace.mjs')),meta.launcher)
const w=await import(pathToFileURL(join(old,'trace.mjs')))
const first=w.inventory()
const loaded=(a,key)=>a.body('/'+key).toString()
const raw=loaded(first,first.pins.traceEntry)
assert.equal(first.pins.output,meta.old.output)
assert.equal(sha(raw),'659fa5bbd926a55ae2dc02da766baad34b9442653aa4ac0fe1de3b72e640a40b')
function single(s,k){const i=s.indexOf(k);assert(i>=0&&i===s.lastIndexOf(k),k);return i}
const aggregate=single(raw,'I.solver+=performance.now()-F,I.solverCalls++')
const frameOutput=single(raw,'solverMs:U.solver')
const oldOwner=loaded(first,first.pins.target.find(f=>f.name.startsWith('assets/p0-owner53-')).name)
const mask='s(m[q],!1);E()}finally{for(;q>0;)s(m[--q],!0);c.restored++'
single(oldOwner,mask)
process.argv=[process.execPath,'binding-check.mjs','--verify',root]
const v=await import(pathToFileURL(join(side,'trace.mjs'))),present=v.inventory()
assert.equal(present.pins.output,meta.output)
const orig=read(join(root,'web',present.pins.owner),'utf8'),position=single(orig,mask)
const owner=loaded(present,present.pins.owner)
const main=loaded(present,present.pins.traceEntry)
const observed=single(owner,'s(m[q],!1);const __wsTimer=globalThis.__ws878.active,__wsT0=__wsTimer?performance.now():0;E();if(__wsTimer){const __wsT1=performance.now();globalThis.__ws878.put(__wsT0,__wsT1)}}finally{for(;q>0;)s(m[--q],!0);c.restored++')
assert.equal(observed,position)
const begin=single(main,'globalThis.__ws878.begin(O,xl.open),b.begin(O)')
const fixed=single(main,'b.fixed(),globalThis.__ws878.fixed(i1),_a(i1),globalThis.__ws878.done(),u0-=i1')
const end=single(main,'b.end(O),globalThis.__ws878.end(O,d,c,wl("adaptive").checked,s,Nl,R,x.grounded,Ll,yl,a)')
assert(begin<fixed&&fixed<end&&main.includes('const i1=1/60,')&&main.includes('requestAnimationFrame(C5)'))
const reversed=[]
for(const f of present.pins.target){
 let data=present.body('/'+f.name)
 if(meta.edits[f.name]){
  for(const [at,n]of meta.edits[f.name])data=Buffer.concat([data.subarray(0,at),data.subarray(at+n)])
  reversed.push(f.name)
 }
 assert(data.equals(file(join(root,'web'),f.name)))
}
assert.equal(reversed.length,2)
console.log(JSON.stringify({scope:'Static byte checks, not a frame trace',priorVersion:first.pins.version,launcher:meta.oldLoader,
 priorEntry:sha(raw),aggregateCharOffset:aggregate,outputCharOffset:frameOutput,priorOwnerUninstrumentedAtMask:true,
 currentVersion:present.pins.version,currentEntry:sha(main),owner:sha(owner),maskOffset:observed,
 frameCharOffsets:{begin,fixed,end},preAndPostMaskPreserved:true,filesReversed:reversed,
 stockWebRestored:present.pins.target.length},null,1))
