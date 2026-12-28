// Read archived traces only. This file does not launch a browser or import the game.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
const [checks,logs,source]=process.argv.slice(2)
assert(checks&&logs&&source,'node observer.mjs CHECKS RAW_ROOT K_COACH')
const str=(...p)=>readFileSync(join(...p),'utf8')
const sha=x=>createHash('sha256').update(x).digest('hex')
const C=join(checks,'p0-127-motion-20261228'),F=join(checks,'p0-128-forge-20261228')
const raw=str(F,'rejected.json'),archive=JSON.parse(raw)
assert.equal(sha(raw),'9e81603de296c9525aa79c59c5232f87324694c0f8000a0e4037012d88d1606c')
assert.equal(sha(str(C,'grid.py')),'b5a88c260d0f50a946ad6ad58d2bbace3ae649f936739a87f0dd2c71f0f0339c')
const main=str(source,'src/main.ts'),phys=str(source,'src/physics.ts'),land=str(source,'src/land.ts')
assert.equal(sha(main),'95f0230173cc990f558b3af24f7fdd143d7f13860d090be018577afee9b47d89')
assert.equal(sha(phys),'7beee52c5558f34252a57da25db0ddc16fcb5590850c75c1696ec313ec8fb89c')
assert.equal(sha(land),'f8a98615b28009610fc03a70e105aae80eb41cbf70577022dd59fc798ade3914')
for(const s of ['let acc = 0,','let dt = clamp((now - last) / 1000, 0, 0.1);',
  'acc += dt;','while (acc >= step) {','simulate(step);','acc -= step;'])assert(main.includes(s))
assert(land.includes('min(h, max(l, n))')&&phys.includes('export const step = 1 / 60;'))
const original=str(C,'web.mjs'),field=str(logs,'fieldA/field.mjs')
const before='a.now=t+100000',after='a.now=Math.round(t)+100000'
function variant(text,receipt){
  assert.equal(sha(text),receipt.observer)
  assert.equal(text.split(before).length,2)
  assert(text.includes('a.stamp+=100;')&&text.includes('a.stamp=a.now'))
  const grid=text.replace(before,after)
  assert.equal(sha(grid),receipt.arithmeticExample.roundedObserver)
  assert.equal(grid.replace(after,before),text)
  for(const s of ['if(row)assert.equal(q.n-row.n,6)','assert.equal(q.fixed,6);assert.equal(q.solves,6)',
    'throw Error(\'safety hold ','assert.equal(row.n,end)'])assert(grid.includes(s))
  return sha(grid)
}
const corrected=variant(original,archive),desktop=variant(field,archive.desktop)
function six(prev,r) {
  assert.equal(r.n-prev,6)
  assert.equal(r.fixed,6)
  assert.equal(r.solves,6)
}
// The first uncontrolled callback produced six steps in these receipts.
// The original fractional timestamp was not logged. Number examples only.
function model(rawT,integer,count) {
  let stamp=(integer?Math.round(rawT):rawT)+100000,acc=0,step=1/60,n=0
  const first=stamp
  for(let i=0;i<=count;i++){
    const last=stamp
    if(i)stamp+=100
    const ms=i?stamp-last:100
    if(integer)assert.equal(ms,100)
    acc+=Math.min(.1,Math.max(0,ms/1000))
    let ticks=0
    while(acc>=step){ticks++;acc-=step}
    n+=ticks
    if(ticks!==6)return {first,i,last,stamp,ms,ticks,n,residual:acc}
  }
  return {first,controlled:count,n}
}
const results=[]
for(const [name,entry,t,limit]of [['fullK',archive,19400,1813],['fullKF',archive.forge,20800,1813],['fieldA',archive.desktop,17900,181]]){
  const report=JSON.parse(str(logs,name,'report.json')),bytes=str(logs,name,'frames.jsonl')
  assert.equal(sha(bytes),entry.record)
  assert.equal(report.web,entry.web)
  assert.equal(report.observer,entry.observer)
  assert.equal(report.status,'HOLD')
  assert.equal(report.errors,0)
  assert(str(logs,name,report.mode+'.log').includes('5 !== 6'))
  const rows=bytes.trimEnd().split('\n').map(x=>JSON.parse(x))
  assert.equal(rows.length,report.count)
  assert.equal(rows.length,entry.rejectedFrame)
  let prev=6
  for(const [i,r]of rows.entries()){
    assert.equal(r.frame,i+1)
    assert(!r.lost&&!r.fallback&&!r.jade.firstFault&&r.hp===100)
    assert.deepEqual(r.buffers,[true,true])
    assert.deepEqual(r.fleet,[5,2])
    assert.equal(r.active,106)
    assert.equal(r.preserved,name==='fieldA'?0:8)
    if(i<rows.length-1){six(prev,r);prev=r.n}
    else{
      assert.equal(prev,entry.comparisonThrough??entry.validThrough)
      assert.equal(r.n,entry.n)
      assert.deepEqual([r.n-prev,r.fixed,r.solves],[5,5,5])
      assert.throws(()=>six(prev,r),assert.AssertionError)
    }
  }
  const example=model(t+.3,false,limit)
  assert.deepEqual([example.i,example.n,example.ticks],[rows.length,entry.n,5])
  assert.deepEqual([example.i,example.ms,example.ticks],entry.arithmeticExample.original)
  const badTenths=[]
  for(let i=0;i<10;i++)if(model(t+i/10,false,limit).ticks===5)badTenths.push(i)
  assert.deepEqual(badTenths,[3,8])
  for(const i of badTenths)assert.equal(model(t+i/10,true,limit).controlled,limit)
  const firsts=new Set()
  for(let i=0;i<1000;i++){
    const q=model(t+(i-500)*10+i/1000,true,limit)
    firsts.add(q.first)
    assert.equal(q.n,(limit+1)*6)
    assert.equal(q.controlled,limit)
  }
  assert.equal(firsts.size,1000)
  // A long wall-time never excuses a missing tick or a missing real solve.
  for(const [delta,fixed,solves]of [[5,6,6],[6,5,6],[6,6,5],[7,7,7]]){
    assert.throws(()=>six(prev,{n:prev+delta,fixed,solves,wall:9000}),assert.AssertionError)
  }
  results.push({name,trace:sha(bytes),status:entry.status,previous:prev,frame:rows.length,
    final:entry.n,fixed:rows.at(-1).fixed,solves:rows.at(-1).solves,illustration:example,
    unroundedBadTenths:badTenths,integerStartsTested:firsts.size,controlledPerStart:limit,
    integerArithmeticFaults:0,negativeControlsRejected:4})
}
const base=str(logs,'fullA/frames.jsonl')
assert.equal(sha(base),archive.baseline)
let prev=6
for(const r of base.trimEnd().split('\n').map(x=>JSON.parse(x))){six(prev,r);prev=r.n}
assert.equal(prev,10884)
console.log(JSON.stringify({case:'P0-127K',engine:process.version,receipt:sha(raw),baseline:sha(base),
  baselineLast:prev,observer:sha(original),gridObserver:corrected,desktopGrid:desktop,
  measuredInitialStamp:null,observedFaults:'REJECTED_NO_TIMING',result:'ARITHMETIC_ONLY',
  correctedBrowserReplay:'NOT RUN',naturalFPS:null,results},null,2))
