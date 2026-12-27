// Verify against raw R8-94 per-solve ledgers and same-host retimed runs. Publish no coordinates or save bytes.
import assert from 'node:assert/strict'
import {readFileSync as read,readdirSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {execFileSync} from 'node:child_process'
import {join} from 'node:path'
const [base,work,mode='all']=process.argv.slice(2)
const sha=x=>createHash('sha256').update(x).digest('hex'), eq=assert.deepEqual
const json=f=>JSON.parse(read(f)),h=x=>sha(JSON.stringify(x)),round=x=>+x.toFixed(4)
const stage=json(join(work,'B/stage.json'))
assert.equal(sha(read(join(work,'B/stage.json'))),'d1566a066b6e718f3160cf8cbb54a2c2603b52308254c9335c2fff82cd481ca4')
const tool=join(base,'audit/extract.mjs')
assert.equal(sha(read(tool)),'c9afa4a4ab0430baa371d02bc5cc76811ce1710296f863dbdb2c1ea9992c0cf3')
const ledger=(path,expected)=>{
  const bytes=execFileSync(process.execPath,[tool,path])
  if(expected)assert.equal(sha(bytes),expected)
  const summary=JSON.parse(bytes)
  const raw=readdirSync(path).filter(f=>/^steps-\d+\.local\.jsonl$/.test(f)).sort().map(f=>read(join(path,f),'utf8')).join('')
  assert.equal(sha(raw),summary.audit.raw)
  const rows=raw.trimEnd().split('\n').map(s=>JSON.parse(s))
  return {rows,s:summary,report:json(join(path,'complete.local.json')),summarySHA:sha(bytes)}
}
const order=['ride-support','station','station-support']
const pins=['f17d489c063a281b429eb5c7d6355e13a23b205b7357b0f174793fc32f5eea16','67b4623951048d7c5b5a3f059f60a7cc2766cdc8dd59c628cdf5bcd4d85e4f07','2c6676c2db915298aedf3a8a02da7c4ced232910b4f852786e47d8778569652d']
const old=order.map((s,i)=>ledger(join(base,'private',s),pins[i]))
const ignored=['active','fallback','fullIndexes'],added=['perf','input','time','legacyCount']
const omit=(x,ks)=>Object.fromEntries(Object.entries(x).filter(([k])=>!ks.includes(k)))
const strip=x=>omit(x,[...ignored,...added])
const summary=(s)=>omit(s,['pins','integrity','audit'])
const count=(a,fn)=>a.filter(fn).length
function readRun(name,index){
  const candidate=name.startsWith("B"),path=join(work,name),run=ledger(path),a=old[index]
  const {s,rows,report}=run
  assert.equal(sha(read(join(path,'summary.json'))),run.summarySHA)
  assert.equal(s.pins.source,candidate?stage.candidate:stage.original)
  assert.equal(s.pins.base,a.s.pins.driver);assert.equal(s.pins.host,a.s.pins.host)
  assert.equal(s.pins.fixture,stage.fixture);assert.equal(s.inputs.seed,stage.seed)
  assert.equal(s.inputs.model,stage.model);assert.equal(s.inputs.manifest,stage.package.web)
  assert.equal(s.audit.steps,index?2864:5063)
  eq(summary(s),summary(a.s))
  eq(report.route,a.report.route);eq(report.bootstrap,a.report.bootstrap)
  eq(report.probe,{quality:2,rig:65,clips:28,motion:false,cabin:false})
  eq(s.tour.beforeRidge,[21792,1414]);assert.equal(s.tour.collisionDelta,0)
  assert.equal(s.walk.ground,1919);assert.equal(s.walk.computed,1919)
  const different={},probe=[],timeline=[],controls=[]
  let prev='',last
  for(const [i,row] of rows.entries()){
    const orig=a.rows[i]
    eq(strip(row),omit(orig,ignored),'gameplay mismatch at '+name+' #'+(i+1))
    for(const key of ignored)if(row[key]!==orig[key])different[key]=(different[key]||0)+1
    assert(row.legacyCount===8&&row.input.length===3&&row.time.length===3&&row.time.every(t=>Number.isFinite(t)&&t>=0))
    controls.push([row.n,...row.input])
    assert.equal(row.solves,row.n)
    assert.equal(row.steps,row.n)
    assert(row.buffers.length===2&&row.buffers.every(Boolean)&&row.vehicles===5&&row.lifts===2)
    if(candidate){
      assert.equal(row.active,106);assert.equal(row.fallback,'');assert.equal(row.guardFallbacks,0)
      const {motion:m,cabin:c}=row.perf
      assert(m&&c&&!m.reason&&!m.refused&&!m.revokes&&!m.revoked&&!c.failure)
      const live=!index&&row.n>=1589&&row.n<=3782
      assert.equal(c.live,live)
      assert.equal(c.members,live?16:row.coach?.door?15:1)
      assert.equal(c.sealed,+(!index&&row.n>=1589));assert.equal(c.released,+(!index&&row.n>=3783))
      assert.equal(m.leaves,m.run?(live?17:2):0)
      if(live)assert(row.coach.lock&&!row.coach.door&&row.coach.seat==='seated'&&!row.enabled)
      const q=[m.run,m.leaves,c.live,c.members,c.sealed,c.released]
      if(JSON.stringify(q)!==prev)timeline.push([row.n,...q])
      prev=JSON.stringify(q);last=row.perf
    }else{
      eq(row.perf,{motion:null,cabin:null})
      eq(omit(row,added),orig)
    }
    if(row.support6)probe.push([row.label,row.support6])
  }
  if(candidate){assert.equal(last.motion.starts,index?1:3);assert.equal(last.motion.ends,last.motion.starts);assert.equal(last.cabin.checks,index?0:2197)}
  else eq(s.integrity,a.s.integrity)
  const core=h(rows.map(strip)),input=h(controls)
  eq(core,h(a.rows.map(x=>omit(x,ignored))))
  if(index!==1){
    assert.equal(probe.length,26)
    for(const [key,first] of [['outside-ramp',466],['ramp-out',index?2513:4712]]){
      const skin=s.walk.near6[key].filter(x=>x.skin)
      eq(skin.map(x=>x.n),[first,first+1,first+2,first+3])
      assert(skin.every(x=>x.face&&x.edgeMargin>.009&&x.normalY>.946&&Math.abs(x.normalDot-1)<1e-5&&Math.abs(x.gap-.012)<.0005))
    }
  }
  const requests=controls.flatMap(([n,io,e])=>e.map(v=>[n-1,...v]))
  eq(requests.filter(x=>x[1]==='yard').map(([n,_,k])=>[n,k]),s.clicks)
  const runMeta=json(join(path,'run.json'))
  assert.equal(runMeta.exit,0)
  const info={name,route:order[index],pins:s.pins,raw:s.audit.raw,previousRaw:a.s.audit.raw,parts:s.audit.parts,summarySHA:run.summarySHA,
    previousSummary:a.summarySHA,controlSHA:input,controlSteps:rows.length,requests:requests.length,requestSHA:h(requests),comparableSHA:core,gameplayMismatches:0,
    player:s.path.trace,coach:s.path.coachTrace,identicalEvents:s.events.length,eventSHA:h(s.events),syntheticKeys:s.syntheticKeys,legacyEveryStep:s.legacy,
    writes:s.candidateWrites,walk:s.walk.ticks,ground:s.walk.ground,controller:s.walk.computed,sections:s.walk.sections.length,
    probes:probe.length,probeSHA:h(probe),different,integrity:s.integrity,perf:last,timeline,run:runMeta}
  return {...run,info}
}
const A=readRun('A1',0),B=readRun('B1',0)
for(const key of ['controlSHA','requestSHA','comparableSHA','player','coach','eventSHA','syntheticKeys','probeSHA'])eq(A.info[key],B.info[key])
eq(A.rows.map(x=>x.input),B.rows.map(x=>x.input))
eq(A.info.different,{})
eq(B.info.different,{fullIndexes:4386,active:3475,fallback:3475})
assert.equal(A.s.integrity.full,3475);assert.equal(B.s.integrity.full,0)
const range=(lo,hi)=>[lo,hi]
const phases={ingress:range(25,666),call:range(667,1358),boarding:range(1359,1588),outbound:range(1589,2685),inbound:range(2686,3782),
  locked:range(1589,3782),releaseAndChallenge:range(3783,3787),stand:range(3788,3813),afterStand:range(3814,3853),toPlate:range(3854,4056),
  clearPlate:range(4057,4141),reentry:range(4142,4536),exit:range(4537,4981),jump:range(4982,5063),all:range(1,5063)}
const stats=a=>{
  const u=a.toSorted((x,y)=>x-y),n=u.length,rank=q=>u[Math.ceil(q*n)-1]
  return {mean:round(u.reduce((p,x)=>p+x,0)/n),median:round((u[Math.floor((n-1)/2)]+u[Math.floor(n/2)])/2),p95:round(rank(.95)),p99:round(rank(.99)),max:round(u.at(-1))}
}
const times=Object.fromEntries(Object.entries(phases).map(([name,[first,last]])=>{
  const a=A.rows.slice(first-1,last),b=B.rows.slice(first-1,last)
  const group=rows=>Object.fromEntries(['fixedWallMs','fixedThreadMs','worldStepWallMs'].map((k,i)=>[k,stats(rows.map(x=>x.time[i]))]))
  const old=group(a),candidate=group(b)
  return [name,{first,last,n:a.length,A:old,B:candidate,lowerWallSteps:count(b,(x,i)=>x.time[0]<a[i].time[0]),
    wallMedianDeltaPct:round(100*(candidate.fixedWallMs.median/old.fixedWallMs.median-1))}]
}))
const samples=[1588,1589,2685,2686,3782,3783,3787,3813,3853,4056,4141,4536,4981,5063].map(n=>{
  const a=A.rows[n-1],b=B.rows[n-1]
  return {n,phase:b.coach.phase,seat:b.coach.seat,door:b.coach.door,lock:b.coach.lock,ground:b.ground,enabled:b.enabled,
    A:[a.active,a.fallback,a.fullIndexes],B:[b.active,b.fallback,b.fullIndexes],members:b.perf.cabin.members,live:b.perf.cabin.live}
})
const eventNames=['inside-refused','seated','east-end','back-same-train','stand-40','plate-refused','plate-clear','same-car-reentry','sealed-again','ordinary-reload','jump-landed']
const events=B.s.events.filter(e=>eventNames.includes(e.s))
assert.equal(events.length,eventNames.length)
const result={status:'PASS_NATIVE_PAIRED',stage:stage.candidate,reference:stage.base,
  scope:'Linux Node simulated DOM, fixed-step controls at quality 2. Fresh B1 then A1 on the same shared cloud host. Background load varied. Raw solver and input rows stay local.',
  method:{ignored,added,comparison:'Drop added measurements from the 94 comparison. All other non-management fields are identical on every solve. A1 and B1 also compare all new input samples and dispatched events.',
  clocks:'performance.now and process.threadCpuUsage from before io.simulate through school.tick inclusive. Nested world.step includes the existing host wrappers. Excludes pose display, click handlers outside the tick, sampling, rendering and GPU. Median averages two central ranks. p95 and p99 use ceiling ranks. No warmup discarded or outliers removed.',
  timingOrder:['B1','A1'],deviceFPS:'UNMEASURED'},runs:[A.info,B.info],flags:B.report.flags,tour:B.s.tour,station:B.s.station,trips:B.s.trips,
  walk:omit(B.s.walk,['sections','near6','tread']),topFace:Object.fromEntries(Object.entries(B.s.walk.near6).map(([k,v])=>[k,v.filter(x=>x.skin)])),
  finish:B.s.finish,events,clicks:B.s.clicks,samples,times}
if(mode==='all'){
  const S=readRun('B2',1),R=readRun('B3',2)
  const filtered=x=>omit(x,['support6','time'])
  eq(S.rows.map(filtered),R.rows.map(filtered))
  eq(B.rows.slice(0,1588).map(x=>omit(x,['time'])),R.rows.slice(0,1588).map(x=>omit(x,['time'])))
  eq(B.info.probeSHA,R.info.probeSHA)
  const walking=r=>r.rows.filter(x=>x.label).map(x=>omit(x,['support6','n','steps','solves','time','perf','fullIndexes','active','fallback','coach','input']))
  eq(walking(S),walking(B));eq(walking(R),walking(B))
  result.runs.push(S.info,R.info)
  result.repeats={candidateSolves:B.rows.length+S.rows.length+R.rows.length,stationExactExceptTimeAndSupport:R.rows.length,
    ridePrefixExceptTime:1588,alignedWalkPerRun:walking(B).length,walkingSHA:h(walking(B)),supportPairs:26}
}
console.log(JSON.stringify(result,null,2))
