// Readback only. A partial run never upgrades its own status.
import {readFileSync as read} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const raw=f=>read(new URL(f,import.meta.url),'utf8')
const json=f=>JSON.parse(raw(f))
const hash=f=>createHash('sha256').update(raw(f)).digest('hex')
const w=json('web.json'),b=json('build.json').on
const p=json('pose-fix.json'),v=raw('poses.tsv').trim().split('\n').slice(1,49).map(q=>q.split('\t'))
assert(p.after===b.source&&p.before!==p.after&&p.rows.length===48)
assert.deepEqual(p.rows.filter(r=>r[5]||r[6]).map(r=>r[0]),[40,41,42,43])
for(const [j,row] of p.rows.entries()){
 const a=v[j]
 assert(a[0]==='withdraw'&&row[0]===j+1&&row[1]===Number(a[1]))
 assert(row.slice(2,5).every((x,i)=>Math.abs(x-Number(a[i+8]))<1e-7))
 assert(!row[9]&&!row[10]&&row[11]>0&&Math.abs(row[11]-Number(a[20]))<1e-7)
}
const m=w.summary
assert(w.web===b.web&&w.launcher===b.launcher&&w.fresh&&w.environment.offline)
assert(w.viewport.width===844&&w.viewport.height===390&&w.environment.coarse)
assert(w.before.preserved===6&&w.environment.authority==='native-services-only')
assert(w.environment.closed==='m02.ridge-link.run.end'&&!w.environment.routable&&w.environment.noPublic)
assert(w.environment.rig===65&&w.environment.clips===28&&w.environment.sliderCount===1)
const rows=[]
for(const file of w.frames){
 assert.equal(hash(file),w.records.frameFiles[file])
 const [header,...body]=raw(file).trim().split('\n').map(s=>s.split('\t'))
 for(const line of body){
   assert(line.length===header.length)
   rows.push(Object.fromEntries(header.map((key,j)=>[key,['phase','arm'].includes(key)?line[j]:Number(line[j])])))
 }
}
assert(rows.length===m.samples&&rows[0].serial===m.first&&rows.at(-1).serial===m.last)
let fixed=0,solves=0,max=0
const counts={}
for(let i=0;i<rows.length;i++){
 const q=rows[i],prev=rows[i-1]
 if(i)assert(q.serial===prev.serial+1&&q.step===prev.step+q.fixed)
 assert(q.fixed===q.solves&&q.fixed===q.steps)
 fixed+=q.fixed;solves+=q.solves
 assert(q.owned===7784&&q.vehicles===5&&q.lifts===2&&q.bothBuffers&&!q.fallback&&!q.lost&&q.hp===100)
 if(q.phase==='ride'){assert(q.busy&&!q.capsule&&q.seatError<.00004);max=Math.max(max,q.seatError)}
 counts[q.phase]=(counts[q.phase]||0)+1
}
assert.deepEqual(counts,m.states)
assert(fixed===m.fixed&&solves===m.solves&&m.otherStopped&&m.safe&&m.singleSolve&&m.contiguous)
assert(Math.abs(m.seatMax-max)<1e-7)
const e=Object.fromEntries(w.events.map(x=>[x.name,x]))
assert(e.platform.station==='m02.silver-foothills.foot'&&e.platform.phase==='walk'&&e.platform.board)
assert(e.seated.phase==='ride'&&e.seated.revision===1)
assert(e.leaving.v>0&&e.leaving.command==='DRIVE')
for(const name of ['moving-exit-denied','near-refused']){
 const q=e[name];assert(!q.station&&q.phase==='ride'&&q.revision===1&&q.text.includes('停稳再下车'))
}
assert(e['moving-exit-denied'].v>0&&e['near-refused'].v===0&&e['near-refused'].arm==='brake')
assert(w.inputs.every(x=>x[3]&&!['auto','ws-full-perf-run'].includes(x[2])))
const downs=w.inputs.filter(x=>x[1]==='pointerdown'&&x[4]==='touch').map(x=>x[2])
assert.deepEqual(downs,m.touchDown)
assert.deepEqual(downs.slice(0,4),['board','forward','exit','exit'])
assert(!w.errors.length&&m.trusted)
if(w.closedLog.status==='PASS'){
 const q=w.closedLog
 assert(q.originals===6&&q.legacyOverwrites===0&&q.deletions===0&&q.candidateKeys===2)
 assert.deepEqual(q.unchanged,w.before.hashes)
}
if(e.staged)assert(!e.staged.station&&e.staged.v===0&&e.staged.command==='PARK')
if(e.exiting)assert(e.exiting.phase==='exit'&&e.exiting.revision===2&&e.exiting.s>=80.76&&e.exiting.s<=81.04)
if(e.ground)assert(!e.ground.station&&e.ground.board&&e.ground.collider&&!e.ground.busy)
if(w.status==='PASS'){
 assert(m.closed&&w.closedLog.status==='PASS')
 assert(w.distance>2.44&&w.returnError<.18&&w.groundSave==='windstars.base.site.mirror')
 assert(e['back-in-seat'].phase==='ride'&&e['back-in-seat'].revision===3)
 assert(e['drive-again'].v<-.15&&e['adjacent-refused'].s<80.76)
 assert.deepEqual(w.before,w.after);assert.deepEqual(w.cold,w.finalSettings)
}else assert.equal(w.status,'HOLD')
console.log('Recorded observation checks passed. Web round trip:',w.status, 'through',m.lastSavedEvent, 'frames',m.samples,'fixed',fixed,'solves',solves,'touch downs',downs.length,'closed log',w.closedLog.status)
