// Evaluate the exact distance-loop bodies with observed inputs. No planner, IO,
// fixture setup or diagnostics are timed inside these arithmetic-only batches.
import {readFileSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const [root,input]=process.argv.slice(2).map(p=>resolve(p))
const hash=s=>createHash('sha256').update(s).digest('hex')
const name='src/world/sealed-cells.ts'
const A=readFileSync(join(root,name),'utf8')
const B=JSON.parse(execFileSync('python3',['-B',fileURLToPath(new URL('partial.py',import.meta.url)),root,'json']))[name]
function loop(source,partialSweep){
 const begin=source.indexOf('      for (const cell of cells) {',source.indexOf('const rr=r*r+1e-7;'))
 const end=source.indexOf('      if(import.meta.env.',begin)
 assert(begin>0&&end>begin)
 const body=source.slice(begin,end)
 assert(body.includes('activate(cell,"swept-body")'))
 return new Function('cells','state','activate','x','y','z','X','Y','Z','rr','speed','"use strict";const partialSweep='+partialSweep+';\n'+body)
}
const a=loop(A,false),b=loop(B,true),off=loop(B,false)
const tape=readFileSync(join(input,'replay/private-sweeps.json'))
const z=JSON.parse(tape),d=JSON.parse(readFileSync(join(input,'detail/profile.json'))).ticks
assert.equal(z.boxes.length,527);assert.equal(z.frames.length,203)
const make=(box,i,live=false)=>({min:box.slice(0,3),max:box.slice(3),live,id:i})
const states=new Map()
const cellSet=live=>{
 if(!states.has(live))states.set(live,z.boxes.map((q,i)=>make(q,i,live[i]==='1')))
 return states.get(live)
}
const witness=(fn,cells,q)=>{
 const s={predicted:0,nearby:0},hits=[]
 fn(cells,s,c=>hits.push(c.id),...q)
 return {...s,hits}
}
let tested=0,comparisons=0
function check(c,q){
 const v=witness(a,c,q)
 assert.deepEqual(witness(b,c,q),v);assert.deepEqual(witness(off,c,q),v)
 comparisons+=c.length;tested++
 return v
}
const rows=[]
for(const frame of z.frames){
 const {n,live,samples}=frame,c=cellSet(live),row=d[n-1].detail
 assert.equal(row.ranges,samples.length)
 assert.equal(row.vis,c.length*samples.length)
 assert.equal(row.dist,c.filter(t=>!t.live).length*samples.length)
 assert.equal(row.activations,0)
 for(const q of samples){
  assert(q.every(Number.isFinite));assert.equal(check(c,q).hits.length,0)
  if(n>30&&n!==115)rows.push([c,...q])
 }
}
const natural={tests:tested,pairs:comparisons,measuredRanges:rows.length,livePatterns:states.size}
assert.equal(rows.length,3015)
let positive=0
// Cases include genuine contact, equality, padding, negative coordinates,
// near misses and both sides of cell boundaries. No set of winners is reused.
for(const [i,raw] of z.boxes.entries()){
 const c=make(raw,i)
 for(const axis of [0,1,2])for(const delta of [-1e-7,0,1e-7]){
  const point=c.min.slice();point[axis]-=1+delta
  const h=check([c],[...point,...point,1+1e-7,2])
  if(delta<=0)assert.equal(h.predicted,1)
  else assert.equal(h.predicted,0)
  positive+=h.predicted
 }
}
for(const d of [0,-0,Number.MIN_VALUE,1,25,1e-15,1e10,1e200]){
 const c=make([3*d,4*d,0,3*d,4*d,0],9)
 const q=[0,0,0,0,0,0,25*d*d,0]
 check([c],q)
 if(d===1)assert.equal(check([c],q).nearby,1)
}
const near=make([0,0,0,2,2,2],1),late=make([50,0,0,51,1,1],2)
const q=[-1,0,0,0,0,0,1,0]
assert.deepEqual(check([near,late],q).hits,[1])
late.min[0]=1
assert.deepEqual(check([near,late],q).hits,[1,2])
near.live=true;late.live=true;assert.deepEqual(check([near,late],q).hits,[])
near.live=false;late.live=false
function reenter(fn){
 const order=[],c1=make([0,0,0,2,2,2],1),c2=make([0,0,0,2,2,2],2,true)
 const state={nearby:0,predicted:0}
 fn([c1,c2],state,c=>{
  order.push(c.id)
  if(c===c1){
   fn([late],state,h=>order.push(h.id+10),...q)
   c2.live=false
  }
 },...q)
 return order
}
for(const f of [a,b,off])assert.deepEqual(reenter(f),[1,12,2])
function measure(fn){
 let hits=0
 const state={predicted:0,nearby:0},add=()=>hits++
 for(const [cells,x,y,z,X,Y,Z,rr,speed]of rows)fn(cells,state,add,x,y,z,X,Y,Z,rr,speed)
 assert.equal(hits,0)
}
const cpu=()=>{const q=process.threadCpuUsage();return q.user+q.system}
for(let i=0;i<3;i++){measure(a);measure(b)}
const blocks=[]
for(const tag of ['A1','B1','B2','A2']){
 const f=tag[0]==='A'?a:b
 const times=[],start=cpu()
 for(let j=0;j<5;j++){
  const t=performance.now()
  measure(f)
  times.push(Math.round((performance.now()-t)*1000))
 }
 const thread=cpu()-start
 blocks.push({tag,thread,times,meanThreadUs:thread/(times.length*172)})
}
console.log(JSON.stringify({source:hash(A),target:hash(B),tapeHash:hash(tape),natural,extraChecks:tested-natural.tests,positive,reentrant:[1,12,2],blocks},null,1))
