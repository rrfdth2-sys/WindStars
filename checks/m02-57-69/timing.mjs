// Sensitivity of the 55 and 57 prefilters to button timing on this level approach.
// Uses only already observed states and a free-running flat-track extrapolation.
// No gameplay controller is modified or invoked by this file.
import {readFileSync as read,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {join,resolve} from 'node:path'
import assert from 'node:assert/strict'
const file=f=>new URL(f,import.meta.url)
const readJSON=f=>JSON.parse(read(file(f)))
const old=readJSON('../m02-55-69/native.json'),fresh=readJSON('cue.json')
const hash=data=>createHash('sha256').update(data).digest('hex')
const signal=fresh.events.find(e=>e.name==='brake-cue')
const newPress=fresh.events.find(e=>e.name==='braking-north')
const oldPress=old.events.find(e=>e.name==='braking-north')
const name='brake.tsv'
if(process.argv[2]==='--export'){
 const data=process.argv.slice(3).map((path,i)=>{
    const raw=read(join(resolve(path),'trace.local.json'))
    assert.equal(hash(raw),i?fresh.trace:old.trace)
    return JSON.parse(raw)
 })
 assert(data.length===2)
 let through=0
 for(let i=0;i<Math.min(...data.map(t=>t.length));i++){
    if(JSON.stringify(data[0][i])!==JSON.stringify(data[1][i]))break
    through=data[0][i][0]
 }
 assert.equal(through,newPress.n-6)
 const text=['tick\ts55\tv55\ts57\tv57']
 for(let j=signal.n-1;j<=old.events.find(e=>e.name==='parked-north').n;j++){
   const pair=data.map(t=>t.find(v=>v[0]===j))
   assert(pair.every(q=>q[5]==='ride'&&q[4]===1))
   text.push([j,...pair.flatMap(q=>q.slice(1,3))].join('\t'))
 }
 writeFileSync(file(name),text.join('\n')+'\n',{flag:'wx'})
}
const samples=read(file(name),'utf8').trimEnd().split('\n').slice(1).map(v=>v.split('\t').map(Number))
const after=t=>samples[t-samples[0][0]]
const close=(x,y)=>assert(Math.abs(x-y)<1e-7,[x,y])
assert(oldPress.n===2121&&newPress.n===2093&&signal.n===2075)
assert(samples.length===136)
for(const [i,[n,x,u,y,v]] of samples.entries()){
  assert(n===2074+i)
  if(n<=2087)assert(x===y&&u===v)
  if(i){
    close(x-samples[i-1][1],u/60)
    close(y-samples[i-1][3],v/60)
  }
}
assert(after(2088)[2]!==after(2088)[4])
// Drag and ramp from the original unchanged railCartPreset. No grade on this edge.
function stop(n,coast,compare=0){
 const observation=after(n)
 let x=observation[1],v=observation[2],i=0
 for(;v>0;i++){
   assert(i<150)
   const applied=i<coast?0:Math.min(1,(i+1-coast)/60/.23)
   v=Math.max(0,v-(.19+.072*v+2.35*applied)/60)
   x+=v/60
   if(compare){
     const row=after(n+i+1)
     close(x,row[compare]);close(v,row[compare+1])
   }
 }
 return {s:x,tick:n+i}
}
const original=stop(oldPress.n,0,1),now=stop(newPress.n-6,6,3)
close(original.s,old.events.find(v=>v.name==='parked-north').s)
close(now.s,fresh.probe.s)
assert(now.tick===2168&&original.tick===2197)
assert(stop(signal.n-1,0).s<78.62&&stop(signal.n,0).s>=78.62)
// The archived 56 browser actually took 24-36 steps between release and brake click.
// Check the three second-journey braking segments against measured touch inputs and frames.
const history=readJSON('../m02-56-69/touch.json')
const first=readJSON('../m02-56-69/calibration.json')
assert(first.web===history.web&&first.status==='HOLD'&&history.status==='PASS')
const states=new Map()
for(const name of ['touch-2.tsv','touch-3.tsv','touch-4.tsv']){
 const raw=read(file('../m02-56-69/'+name))
 assert.equal(hash(raw),history.frames[name])
 const lines=raw.toString().trim().split('\n')
 const cols=lines.shift().split('\t')
 for(const row of lines){
   const cells=row.split('\t')
   const z=Object.fromEntries(cols.map((k,i)=>[k,cells[i]]))
   states.set(+z.step,z)
 }
}
const inputAt=(r,n,kind,control)=>r.inputs.some(([tick,event,key,trusted,source])=>
    n===tick&&event===kind&&key===control&&trusted&&source==='touch')
const classify=s=>({s,old:s>=80.76&&s<=81.04,expanded:s>=78.32&&s<=81.04})
const calibrations=first.stops.map(([index,n,s,v,release,press,park,actual])=>{
 assert(inputAt(first,release,'pointerup',v<0?'back':'forward')&&inputAt(first,press,'click','brake'))
 assert(release-n===12&&press<park)
 return {...classify(actual),index,delay:press-release}
})
assert(calibrations.length===7&&!calibrations.some(q=>q.old))
assert.deepEqual(calibrations.filter(q=>q.expanded).map(q=>q.index),[1,3,5])
const historical=[]
for(const [release,brake,end] of [[1808,1832,'staged'],[2174,2198,'stable0'],[3206,3236,'final-park']]){
 const event=history.events.find(e=>e.name===end)
 const state=states.get(release)
 let x=+state.s,v=Math.abs(+state.v),sign=Math.sign(+state.v),checked=0,error=0
 assert(inputAt(history,release,'pointerup',sign<0?'back':'forward')&&inputAt(history,brake,'click','brake'))
 for(let i=release+1;i<=event.step;i++){
   const factor=Math.min(1,Math.max(0,i-brake)/60/.23)
   v=Math.max(0,v-(.19+.072*v+2.35*factor)/60)
   x+=sign*v/60
   if(!states.has(i))continue
   const q=states.get(i)
   assert(q.phase==='ride'&&q.arm===(i<=brake?'coast':'brake'))
   error=Math.max(error,Math.abs(x-q.s),Math.abs(sign*v-q.v))
   checked++
 }
 assert(checked>5&&error<2e-9&&event.train[2]===0&&v===0)
 close(x,event.train[1])
 historical.push({...classify(event.train[1]),end,release,brake,checked,error})
}
assert(historical.every(q=>q.expanded)&&historical.filter(q=>q.old).length===1)
const rows=[]
for(const coast of [0,3,6,9,12,24,30,36]){
 const trials=Array.from({length:oldPress.n-signal.n+1},(_,i)=>stop(signal.n+i,coast).s)
 const inside=min=>trials.flatMap((s,i)=>s>=min&&s<=81.04?[i]:[])
 const previous=inside(80.76),expanded=inside(78.32)
 assert(previous.every(i=>expanded.includes(i)))
 assert(expanded.every((t,i)=>t===i))
 rows.push({coast,releaseTicks:trials.length,old:previous.length,expanded:expanded.length,
    lastPress:expanded.at(-1)+coast,hold12:trials[12],firstStop:trials[0],lastStop:trials.at(-1)})
}
const shifted=calibrations.map(q=>classify(rows.find(t=>t.coast===q.delay).hold12))
assert(shifted.every(q=>q.expanded&&!q.old))
assert.deepEqual(rows.map(q=>[q.old,q.expanded]),[[5,47],[6,45],[6,43],[5,40],[5,37],[5,28],[5,23],[5,18]])
console.log(JSON.stringify({original,now,calibrations,historical,rows},null,2))
