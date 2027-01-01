// Isolated branch, boundary and invalid-input challenges. Count mode never contributes timings.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {resolve,join} from 'node:path'
import {registerHooks} from 'node:module'
import {sha,apply,undo,code,original} from './overlay.mjs'
const here=f=>new URL(f,import.meta.url)
const src=read(join(resolve(process.argv[2]),'assets/index-xSwoJ4VJ.js'),'utf8')
const B=apply(src,true)
assert(B.enabled&&undo(B)===src&&sha(src)===original)
for(const x of [undefined,false,'true',1,null])assert.equal(apply(src,x).source,src)
const other=src.slice(0,-5)+'?' +src.slice(-4)
assert.equal(apply(other,true).source,other)
assert(!apply(other,true).enabled)
const tests=[]
let activations=0
const field=(x,z)=>{activations++;return x===18&&z===22?-0:x*1.000000000000007+z*.17500000000001}
const impl=new Function('xl','let bt=xl;'+code+';return {start:tileHeight,replace:f=>{xl=f;bt=f}}')(field)
const bank=new Float64Array(57*57)
const take=impl.start(bank,0,0)
function test(tag,x,z,reads){
 const wanted=field(x,z),before=activations
 const y=take(x,z),again=take(x,z)
 assert(Object.is(y,wanted)&&Object.is(again,wanted))
 assert.equal(activations-before,reads,tag)
 tests.push([tag,reads])
}
test('signed zero result',18,22,1)
test('minimum',-2,-2,1)
test('maximum',54,54,1)
test('fraction',3.5,2,2)
test('fraction south',3,2.25,2)
test('positive zero',0,0,1)
test('negative zero',-0,0,2)
test('negative zero z',0,-0,2)
test('outside left',-3,5,2)
test('outside right',55,4,2)
test('outside south',4,55,2)
test('outside north',4,-3,2)
test('NaN',NaN,2,2)
test('infinity',Infinity,1,2)
test('Float64',36,15,1)
assert(!Object.is(Math.fround(take(36,15)),take(36,15)))
let dynamicCalls=0
impl.replace(()=>++dynamicCalls)
assert.equal(take(36,15),1);assert.equal(take(36,15),2)
const next=impl.start(bank,52,0)
assert.equal(next(52,0),3);assert.equal(next(52,0),3)
let unready=0
impl.replace(()=>[NaN,-Infinity,7][unready++])
const third=impl.start(bank,0,0)
assert(Number.isNaN(third(0,0)));assert.equal(third(0,0),-Infinity);assert.equal(third(0,0),7);assert.equal(third(0,0),7)
const report={offValues:5,mismatchOff:true,stock:original,candidate:sha(B.source),undo:sha(undo(B)),singleBankBytes:bank.byteLength,
 tests,providerSwitch:dynamicCalls===3,reset:true,retryNonFinite:unready===3}
const hook=registerHooks({load(url,ctx,next){
 const got=next(url,ctx)
 if(url!==here('./survey.mjs').href)return got
 let s=Buffer.from(got.source).toString()
 const sub=(k,v)=>{assert(s.includes(k)&&s.indexOf(k)===s.lastIndexOf(k));s=s.replace(k,()=>v)}
 sub('let s=raw',"let s=globalThis.__countingCandidate")
 sub("hit('function ws(n,l,t,e){let u=ys(n,l,t,e);','function ws(n,l,t,e){globalThis.__bake(e);let u=ys(n,l,t,e);')",
     "hit('function ws(n,l,t,e,__at=xl){let u=ys(n,l,t,e);','function ws(n,l,t,e,__at=xl){globalThis.__bake(e);let u=ys(n,l,t,e);')")
 sub('assert.equal(g.calls,g.vertices*7)','assert.equal(g.calls,g===out.base?323300:g.vertices*7)')
 sub('console.log(JSON.stringify(out,null,1))','globalThis.__landCount=out')
 return {...got,source:s}
}})
globalThis.__countingCandidate=B.source
await import('./survey.mjs')
hook.deregister()
const record=globalThis.__landCount
const A=JSON.parse(read(here('survey.json')))
const normal=structuredClone(record)
for(const key of ['calls','rawCalls','duplicatesInside'])normal.base[key]=A.base[key]
assert.deepEqual(normal,A)
assert.equal(record.base.duplicatesInside,0)
assert.equal(record.base.unequal,0)
assert.equal(record.base.calls,A.base.localUnique)
console.log(JSON.stringify({guard:report,instrumented:record},null,1))
