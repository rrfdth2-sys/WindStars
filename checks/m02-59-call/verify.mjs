// Offline proof checks. With a verified 57 coach directory, independently reconstruct
// the 192-segment arc tables, cubic positions, grade and unconstrained AUTO drive.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {createHash} from 'node:crypto'
const file=name=>readFileSync(new URL(name,import.meta.url),'utf8')
const json=name=>JSON.parse(file(name+'.json'))
const sha=bytes=>createHash('sha256').update(bytes).digest('hex')
const close=(a,b,tol=2e-9)=>assert(Math.abs(a-b)<=tol,[a,b,tol].join(' / '))
const dist=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]))
const xyz=r=>[r.x,r.y,r.z]
function table(input,hash,first,count){
  assert.equal(sha(input),hash)
  const [head,...rows]=input.trimEnd().split('\n').map(line=>line.split('\t'))
  assert.equal(rows.length,count)
  return rows.map((fields,i)=>{
    assert.equal(fields.length,head.length)
    const row=Object.fromEntries(fields.map((s,j)=>[head[j],s!==''&&Number.isFinite(+s)?+s:s]))
    assert.equal(row.step,first+i)
    return row
  })
}
const b=json('build'),original=json('rollback'),base=json('before'),n=json('native'),a=json('brake')
assert.equal(b.patch,sha(file('station.patch')))
assert.deepEqual([b.files,b.unchangedFiles,b.static,b.flags,Object.keys(b.changedSource).length],[100,86,70,36,4])
assert(b.stationPatch&&b.launcherVerified&&!original.stationPatch&&original.launcherVerified)
assert.equal(b.prior57,original.source)
assert.equal(original.unchangedFiles,100)
assert.equal(base.stats.source,original.source)
assert.equal(base.stats.web,original.web)
assert.equal(n.checkpoint,a.checkpoint)
for(const [run,num] of [[base,296],[n,2219],[a,621]]){
  const g=run.stats.guard
  assert.deepEqual([run.stats.files,run.stats.ticks,run.stats.solves,run.stats.legacy,run.stats.flags],[850,num,num,6,36])
  assert.deepEqual([g.bufferCount,g.vehicles,g.lifts,g.fallbacks],[2,5,2,0])
  assert.equal(run.id,'m02.mirror-lake.north-bank')
  if(run===base)continue
  assert.equal(run.seed,base.seed)
  assert.equal(run.stats.source,b.source)
  assert.equal(run.stats.web,b.web)
  assert.deepEqual(run.other,base.stock.slice(1))
  assert.deepEqual([run.owner,run.origin,0,0],base.stock[0])
  assert.deepEqual(run.approach.at,base.at)
  assert.equal(run.approach.length,base.length)
  assert.equal(run.end,base.sourceStop)
  assert.equal(run.startStep,286)
  assert(run.seamMisses>0&&run.maxShell<.00001&&run.maxModel<1e-8&&run.maxGap<.013)
  for(const k of ['wet-before-click','off-platform','occupied-destination','obstacle-beyond-lookahead',
    'missing-boundary-support','duplicate-before-first-step'])assert(run.refused.includes(k))
}
assert(!base.canBoard&&!base.use&&!base.panel&&!base.callPanel)
const walk=table(file('before.tsv'),base.trace,7,290)
let last=base.stats.origin,meters=0
for(const r of walk){
  assert(r.grounded===1&&r.air===0&&r.wet===0&&r.overlap===0&&r.busy===0&&r.panel===0&&r.callPanel===0)
  assert(r.gap>0&&r.gap<.022&&r.normalY>.97&&dist(last,xyz(r))<.062)
  if(r.step<=286)meters+=dist(last,xyz(r))
  if(r.step>=n.approach.firstOffer)assert(r.support==='platform'&&dist(xyz(r),base.platform)<=1.36)
  last=xyz(r)
}
close(meters,base.length,1e-7)
close(dist(last,base.platform),base.dist)
const parts=[1,2,3].map(i=>file('motion-'+i+'.tsv'))
const header=parts[0].split('\n')[0]+'\n'
assert(parts.every(p=>p.startsWith(header)&&p.trimEnd().split('\n').length===612))
const main=table(header+parts.map(p=>p.slice(header.length)).join(''),n.trace,287,1833)
const fail=table(file('brake.tsv'),a.trace,287,335)
for(const [run,rows] of [[n,main],[a,fail]]){
  let s=run.origin,v=0,prev=xyz(rows[0]),casts=0
  assert.equal(run.steps,rows.length)
  for(const r of rows){
    const delta=r.s-s
    assert(delta>=0&&delta<=3.1/60+2e-9&&r.v>=0&&r.v<=3.1&&Math.abs(r.v-v)<.11+1e-9)
    assert(r.chunks>=9&&r.chunks<=18&&r.casts>=casts)
    close(r.travel,r.s-run.origin)
    if(r.step!==2118)close(delta,r.v/60)
    else assert(delta<.001&&v>0&&r.v===0&&r.reason==='BERTH')
    assert(dist(prev,xyz(r))<=.052&&Math.abs(dist(prev,xyz(r))-delta)<.0002)
    assert.equal(r.board,+(r.step===2119))
    if(run===n){
      assert.equal(r.calling,+(r.step<2119))
      assert.equal(r.arm,r.step===287||r.step===2119?'brake':'power')
      assert.equal(r.legs,r.step<1106?3:r.step<1914?2:r.step<2117?1:0)
    }else{
      assert.equal(r.calling,+(r.step!==448&&r.step!==621))
      if((r.step>420&&r.step<448)||(r.step>=589&&r.step<621))assert(r.arm==='emergency'&&r.v<v)
    }
    s=r.s;v=r.v;prev=xyz(r);casts=r.casts
  }
  assert.equal(v,0)
  assert.equal(rows.at(-1).arm,'brake')
  assert.equal(rows.at(-1).chunks,9)
  close(s,run===n?n.end:a.stop)
}
assert.equal(main.find(r=>r.v>0).step,n.firstMotion)
assert.equal(main.find(r=>r.v===3.1).step,n.topAt)
assert.equal(n.crossings.length,2)
for(const [step,id,at,prev,next,speed] of n.crossings){
  const ix=step-287
  assert(id.endsWith('.join')&&prev<at&&next>at&&speed>2.8)
  close(main[ix-1].s,prev);close(main[ix].s,next);close(main[ix].v,speed)
}
assert.deepEqual(main.slice(0,134),fail.slice(0,134))
close(fail[448-287].s,a.restartAt);close(fail[449-287].s,a.restartAt)
assert(a.stop>a.restartAt&&a.stop<a.obstacleAt-5&&a.restartAt>6)
assert.equal(fail[588-287].reason,'OBSTACLE')
assert(n.duplicates>=25&&['boarding','occupied','already-here'].every(k=>n.refused.includes(k)))
const moves=table(file('transfer.tsv'),n.poses,2120,100)
last=n.approach.at
for(const r of moves){
  const t=r.step,phase=t<2132||t>=2203?'walk':t<2163?'board':t<2172?'ride':'exit'
  assert.equal(r.phase,phase)
  assert.equal(r.capsule,+(phase==='walk'))
  assert.equal(r.busy,+(phase!=='walk'))
  assert.equal(r.mounted,+(phase==='ride'))
  assert.equal(r.exit,r.mounted)
  assert.equal(r.board,r.capsule)
  if(r.mounted)assert(dist(xyz(r),n.seat)<1e-5)
  assert(dist(last,xyz(r))<.102)
  last=xyz(r)
}
assert(dist(last,base.platform)<.013)
const report={walkM:meters,walkSteps:280,dispatchSteps:main.length,travelM:main.at(-1).travel,
 seconds:main.length/60,peakMps:Math.max(...main.map(r=>r.v)),firstBoard:main.at(-1).step,
 transferSteps:moves.length,brakeSteps:fail.length,obstacleSeparationM:a.obstacleAt-a.stop}
if(process.argv[2]){
  // Read-only. No imports from the game, physics engine, or production adapter.
  const routes={
    'silver-foothills':'047e651407c8af895b4e5455e420009c4fd4ec476e25c18e95bf0c8e588fccc7',
    'north-ring':'5e08e8a45c119bc504e4bc6337ba77643cb8bb231f7d53931d77a137e4874095',
    'mirror-lake':'04539160a7ba680648ff5739af9801cdfe24e62e8e6c7c9f17ac0439ced94819'
  }
  const edges=[],ends=[]
  let length=0
  for(const [key,hash] of Object.entries(routes)){
    const raw=readFileSync(join(process.argv[2],'studio/examples/m02',key+'.route.json'))
    assert.equal(sha(raw),hash)
    for(const e of JSON.parse(raw).map.runs[0].edges){
      assert(!e.undulationM)
      const [A,B,C,D]=e.points
      const point=t=>A.map((x,i)=>x*(1-t)**3+3*t*(1-t)**2*B[i]+3*t*t*(1-t)*C[i]+t**3*D[i])
      const derivative=t=>A.map((x,i)=>(B[i]-x)*(1-t)**2+2*t*(1-t)*(C[i]-B[i])+t*t*(D[i]-C[i]))
      const lens=[0]
      for(let i=1;i<=192;i++)lens.push(lens[i-1]+dist(point((i-1)/192),point(i/192)))
      edges.push({point,derivative,lens,start:length,end:length+lens[192]})
      length+=lens[192]
    }
    ends.push(length)
  }
  assert.equal(edges.length,14)
  for(let i=0;i<2;i++)close(ends[i],n.crossings[i][2],1e-9)
  close(ends[1]+3.6,n.end)
  const locate=s=>{
    const e=edges.find(x=>s<=x.end)
    const d=s-e.start,j=e.lens.findIndex((z,i)=>i>0&&z>=d)
    assert(j>0)
    const t=(j-1+(d-e.lens[j-1])/(e.lens[j]-e.lens[j-1]))/192
    const tang=e.derivative(t)
    return {p:e.point(t),grade:tang[1]/Math.hypot(...tang)}
  }
  let s=3.6,v=0,bias=1,errS=0,errV=0,errP=0
  for(const r of main){
    const gap=n.end-s,grade=locate(s).grade
    const limit=Math.min(3.1,Math.sqrt(2*1.12*gap),Math.max(.15,1.3*gap))
    const power=r.step>287&&r.step<2119
    bias=power?Math.max(0,bias-1/(60*.23)):Math.min(1,bias+1/(60*.23))
    const braking=gap<=1e-7||v>limit+.065?2.35:0
    const force=power&&v<limit&&!braking?1.38:0
    const accel=force-2.9*grade-Math.max(2.35*bias,braking)-.19-.072*v
    v=Math.min(3.1,Math.max(0,v+accel/60))
    s+=Math.min(gap,v/60)
    if(n.end-s<1e-7)v=0
    errS=Math.max(errS,Math.abs(r.s-s))
    errV=Math.max(errV,Math.abs(r.v-v))
    errP=Math.max(errP,dist(xyz(r),locate(s).p))
  }
  const brakeErrP=Math.max(...fail.map(r=>dist(xyz(r),locate(r.s).p)))
  report.independent={edges:edges.length,ends,errS,errV,errP,brakeErrP}
  assert(Math.max(errS,errV,errP,brakeErrP)<1e-8,JSON.stringify(report.independent))
}
console.log(JSON.stringify({status:'PASS',...report},null,2))
