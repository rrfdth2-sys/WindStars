// Component test only. Synthetic straight line and changing limits, no gameplay timing.
import {createRequire} from 'node:module'
import {readFileSync as read} from 'node:fs'
import {resolve} from 'node:path'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const [stock,candidate]=process.argv.slice(2).map(x=>resolve(x,'coach'))
const ts=createRequire(resolve(stock,'package.json'))('typescript')
assert.equal(ts.version,'5.9.3')
const file='src/cartography/rail-cart.ts'
const hashes=JSON.parse(read(new URL('./signal-source.json',import.meta.url))).edits[file]
const digest=x=>createHash('sha256').update(x).digest('hex')
function load(path,i){
 const src=read(resolve(path,file),'utf8')
 assert.equal(digest(src),hashes[i])
 const {outputText}=ts.transpileModule(src,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}})
 return import('data:text/javascript;base64,'+Buffer.from(outputText).toString('base64'))
}
const rail={berthM:82,at:s=>({position:[s,0,0],tangent:[1,0,0],edgeId:'test-only'})}
const line={homeM:2,switchM:18,routes:{main:rail,siding:rail}}
const [base,test]=await Promise.all([load(stock,0),load(candidate,1)])
const keys=['s','prev','v','travelM','tick','direction','arm','reason','blockedBy']
function exercise(lib,feed,enabled){
 let hi=35,lo=0,highReads=0,lowReads=0,reads=0,probes=0,condition='safe'
 const cart=lib.createRailCart(line,(a,b)=>{
  probes++
  if(condition==='broken')throw Error('diagnostic probe revoked')
  if(condition==='blocked'&&Math.abs(b-a)<.10)return {freeM:0,blockerId:'sweep-stop'}
  return {freeM:Math.abs(b-a),blockerId:null}
 },{fixedLane:'main',startM:2,localReverse:{minimum:()=>{lowReads++;return lo},maxMps:1.15},
   singleStopRead:true,motionFeed:feed,scopedStop:()=>{highReads++;return hi}})
 assert.equal(typeof cart.motionState==='function',enabled)
 const log=[]
 const check=()=>{
  const count=highReads
  const q=cart.view()
  assert.equal(highReads,count+1)
  assert.equal(q.limitM,hi)
  if(enabled){
   const before=[highReads,lowReads,probes]
   const motion=cart.motionState()
   assert.deepEqual(Object.keys(motion),keys)
   const wanted=Object.fromEntries(keys.map(k=>[k,q[k]]))
   assert.deepEqual(motion,wanted)
   motion.v=999
   assert.deepEqual(cart.motionState(),wanted)
   assert.deepEqual([highReads,lowReads,probes],before)
   reads+=2
  }
  log.push(q)
  return q
 }
 const drive=n=>{
  for(let i=0;i<n;i++){
   const prior=highReads+lowReads
   cart.step(1/60)
   assert.equal(highReads+lowReads,prior+1)
   check()
  }
 }
 check();hi=21;check();hi=48;check()
 assert(cart.input('power'));drive(60);assert(check().v>0)
 assert(!cart.input('reverse'));assert.equal(check().denied,'BRAKE_BEFORE_REVERSE')
 assert(cart.input('emergency'));assert(!cart.input('power'));drive(45);assert(check().v===0)
 assert(cart.input('brake'));lo=check().s
 assert(!cart.input('reverse'));assert.equal(check().denied,'REVERSE_NOT_CLEAR')
 lo=0;assert(cart.input('reverse'));assert(cart.input('power'));drive(40);assert(check().v<0)
 assert(cart.input('brake'));drive(50);assert(check().v===0)
 assert(cart.input('reverse'));assert(cart.input('power'));drive(42)
 condition='blocked';drive(1);const blocked=check()
 assert.equal(blocked.blockedBy,'sweep-stop');assert.equal(blocked.v,0);assert.equal(blocked.safetyInterventions,1)
 condition='broken';drive(1);assert.equal(check().reason,'QUERY_FAULT');assert(!cart.input('power'))
 return {trace:digest(JSON.stringify(log)),samples:log.length,highReads,lowReads,probes,reads}
}
const a=exercise(base,false,false),off=exercise(test,false,false),e=exercise(test,true,true)
assert.deepEqual(a,off);assert.deepEqual(a,{...e,reads:0})
const single=test.createRailCart(line,()=>{throw Error()},{fixedLane:'main',motionFeed:true})
assert(!('motionState'in single))
console.log(JSON.stringify({type:'component only',hashes,a,off,e},null,2))
