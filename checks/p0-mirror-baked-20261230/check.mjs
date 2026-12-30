// Verification is separate from timing. Each mode reads the bake from disk in a new process.
const results12=JSON.parse(here('bake.json'))
const capHash=()=>createHash('sha256')
const coverage={pairs:0,rawBytes:0,prefixChecks:0,maskBytes:0,archivedGroups:0,randomWords:0,callbackEvents:0}
function entry(h,name,mode,slot=0){
 const k=ctx12.area[name],key=String(k);assert(!h.tiles.has(key))
 current.mode=mode
 const m=h.select(...k)
 h.tiles.set(key,m);h.apply(m.geometry,2,(slot%4),slot%3-1)
 return m
}
function compare(h,m,o,n){
 const g=m.geometry,k=n.geometry
 assert.equal(checkMesh(h,m),checkMesh(o,n))
 assert.equal(h.materialDigest,o.materialDigest)
 assert.deepEqual(g.drawRange,k.drawRange)
 assert.equal(h.trial.count(g),o.trial.count(k))
 for(const name of ['position','tint','sway']){
   const a=Buffer.from(g.attributes[name].array.buffer),b=Buffer.from(k.attributes[name].array.buffer)
   assert(a.equals(b));coverage.rawBytes+=a.length
 }
 // Check every position in all four original quality windows.
 for(let q=0;q<4;q++)for(let i=-q-1;i<=q+1;i++)for(let j=-q-1;j<=q+1;j++){
    h.apply(g,q,i,j);o.apply(k,q,i,j)
    assert.equal(g.drawRange.start,0);assert.deepEqual(g.drawRange,k.drawRange)
    assert(g.drawRange.count%3===0&&g.drawRange.count<=g.attributes.position.count)
    coverage.prefixChecks++
 }
 coverage.pairs++
}
function checkRecords(h,u){
 const out=[]
 for(const [index,name]of names12.entries()){
  const [a,b]=ctx12.area[name],{m,t}=generated(h,a,b)
  const row=results12.rows[index]
  assert.equal(name,row.name);assert.equal(checkMesh(h,m),row.geometry)
  assert.equal(t.randomHash,row.randomDigest);assert.equal(row.random,t.words.length)
  assert.equal(row.groups,t.accepted.length)
  const e=encode(a,b,m,t,'raw')
  // Rebuild independently and compare every raw packet byte, including root coordinates and sample indexes.
  assert(read(fileOf(name,'raw')).equals(e.file))
  for(const mode of methods){
   current.mode=mode
   const d=loadCell(a,b)
   assert(d&&d.n===t.accepted.length&&d.v===m.geometry.attributes.position.count)
   assert.equal(d.randomHash,t.randomHash);assert.equal(d.state,t.words.at(-1));assert.equal(d.draws,t.words.length)
   assert.equal(sha(d.bytes.subarray(0,d.n*stride)),row.rootDigest)
   for(let j=0;j<d.n;j++){
    const p=j*stride,[id,x,z,y,start]=t.accepted[j]
    assert.equal(id,d.bytes.readUInt16LE(p+30))
    assert.equal(start,d.bytes.readUInt32LE(p+24))
    assert.equal((t.accepted[j+1]?.[4]??d.v)-start,d.bytes.readUInt16LE(p+28))
    for(const [i,num]of [x,z,y].entries())assert(Object.is(num,d.bytes.readDoubleLE(p+8*i)))
   }
   coverage.archivedGroups+=d.n
   current.trace={words:[],accepted:[]}
   const n=u.select(a,b)
   assert.equal(current.trace.words.length+current.trace.accepted.length,0)
   current.trace=null
   h.apply(m.geometry,2,0,0);u.apply(n.geometry,2,0,0)
   compare(h,m,u,n)
   dispose(u,n)
  }
  coverage.randomWords+=t.words.length
  out.push({name,groups:t.accepted.length,rawPacketEqual:true,allModesExact:true,rolls:t.words.length,rootDigest:e.rootsHash,material:h.materialDigest})
  dispose(h,m)
 }
 assert.equal(current.misses,0)
 return out
}
function maskTests(nature,h,u,mode,bankMask,waters){
 const events=[],startMiss=current.misses,priorFallback=current.fallbacks
 const side=(layer,op)=>({layer,op,log:[],calls:[0,0,0,0],live:[],bomb:false,threw:0,dispose:0})
 const l=side(h,'original'),r=side(u,mode)
 const named=lst=>lst.map(({key,...rest})=>({name:keys12.get(key),...rest}))
 const broad=[-1000,-1000,1000,1000]
 const startState=(st)=>{st.calls.fill(0);st.log=[]}
 function mask(st,which,fn,bounds=broad){
  return {bounds,contains(x,z,y){st.log.push(which,x,z,y);st.calls[which]++;return fn(x,z,y)}}
 }
 function pair(id,action,fail=false){
  const runs=[]
  for(const st of [l,r]){
    const a=st.layer
    current.mode=st.op;startState(st)
    const old=new Map(a.tiles),done=[]
    const callbacks=[...old].map(([key,m])=>{const rec=()=>done.push(keys12.get(key));m.geometry.addEventListener('dispose',rec);return [m,rec]})
    if(fail){
      const before=st.live.map(m=>m.inspect())
      assert.throws(()=>action(st),/intentional-mask-fault/)
      assert.deepEqual(st.live.map(m=>m.inspect()),before)
      assert(done.length===0&&[...old].every(([k,m])=>a.tiles.get(k)===m&&m.parent===a.scene))
      st.threw++
    }else action(st)
    for(const [m,cb]of callbacks)m.geometry.removeEventListener('dispose',cb)
    for(const [key,m]of old)assert.equal(done.includes(keys12.get(key)),m!==a.tiles.get(key))
    st.dispose+=done.length
    const snapshot=[...a.tiles].map(([key,obj])=>[keys12.get(key),checkMesh(a,obj),obj.geometry.drawRange.count,a.trial.count(obj.geometry)])
    const refs=st.live.map(x=>named(x.inspect()))
    runs.push({calls:[...st.calls],snapshot,receipts:refs,disposed:done,threw:fail})
    assert.equal(a.scene.children.length,a.before+a.tiles.size)
  }
  assert.deepEqual(runs[0],runs[1])
  const left=Buffer.from(Float64Array.from(l.log).buffer),right=Buffer.from(Float64Array.from(r.log).buffer)
  assert(left.equals(right))
  coverage.maskBytes+=left.length;coverage.callbackEvents+=l.log.length/4
  for(const [i,[key,m]]of [...h.tiles].entries()){
    const n=u.tiles.get(key)
    compare(h,m,u,n)
    h.apply(m.geometry,2,i%4,i%3-1);u.apply(n.geometry,2,i%4,i%3-1)
  }
  const rec=runs[0]
  const ev={id,calls:rec.calls,callbackHash:sha(left),receiptHash:sha(JSON.stringify(rec.receipts)),stateHash:sha(JSON.stringify(rec.snapshot)),
     disposed:rec.disposed,threw:fail,vertexPrefixes:rec.snapshot.map(x=>x[2])}
  events.push(ev)
  return rec
 }
 const start=pair('enter',st=>names12.forEach((name,i)=>entry(st.layer,name,st.op,i)))
 function enterBank(st){
   st.bank=bankMask(waters,waters.ports[0])
   const src=st.bank.mask
   st.port=nature.reserveMeadow(st.layer.scene,mask(st,0,src.contains.bind(src),src.bounds))
   st.live.push(st.port)
 }
 const port=pair('bank.register',enterBank)
 const receipt=port.receipts[0]
 assert.equal(receipt.length,1)
 assert.equal(receipt[0].name,'bank')
 assert(receipt[0].removed>0&&receipt[0].kept>0&&receipt[0].before>receipt[0].after)
 assert.deepEqual(l.bank.stats(),r.bank.stats())
 const bankStats=r.bank.stats()
 const precision=pair('dynamic.register',st=>{
   st.dynamic=nature.reserveMeadow(st.layer.scene,mask(st,1,(x,z,y)=>{
     if(st.bomb&&st.calls[1]===1599)throw Error('intentional-mask-fault')
     return x>Math.fround(x)&&Math.sin(z*.13+y*.41)>-.33
   }))
   st.live.push(st.dynamic)
 })
 assert(precision.receipts[1].some(x=>x.removed&&x.kept))
 pair('bad.register',st=>{
   nature.reserveMeadow(st.layer.scene,mask(st,2,()=>{
    if(st.calls[2]===1600)throw Error('intentional-mask-fault')
    return false
   }))
 },true)
 pair('overlap.register',st=>{
  st.overlap=nature.reserveMeadow(st.layer.scene,mask(st,3,(x,z,y)=>Math.cos(x*.09+z*.1+y*.23)<.1))
  st.live.push(st.overlap)
 })
 l.bomb=r.bomb=true
 pair('bad.release',st=>st.overlap.release(),true)
 l.bomb=r.bomb=false
 const undo=pair('overlap.release',st=>st.overlap.release())
 assert.deepEqual(undo.snapshot,precision.snapshot)
 assert.deepEqual(undo.receipts[2],[])
 const undo2=pair('dynamic.release',st=>st.dynamic.release())
 assert.deepEqual(undo2.snapshot,port.snapshot)
 const released=pair('bank.release',st=>st.port.release())
 assert.deepEqual(released.snapshot,start.snapshot)
 pair('release.again',st=>{for(const x of st.live){x.release();assert.deepEqual(x.inspect(),[])}})
 pair('leave',st=>empty(st.layer))
 pair('register.before.build',st=>{st.live=[];enterBank(st);assert.deepEqual(st.port.inspect(),[])})
 const entered=pair('build.masked',st=>names12.forEach((name,i)=>entry(st.layer,name,st.op,i)))
 assert.deepEqual(entered.snapshot,port.snapshot);assert.deepEqual(entered.receipts,port.receipts)
 const restore=pair('release.after.build',st=>st.port.release())
 assert.deepEqual(restore.snapshot,start.snapshot)
 pair('evict',st=>empty(st.layer))
 assert.equal(current.misses,startMiss);assert.equal(current.fallbacks,priorFallback)
 assert.equal(l.dispose,r.dispose);assert.equal(l.threw,2)
 return {mode,events,realBank:receipt[0],bankStats,precision:precision.receipts[1],matchedOriginalDisposals:r.dispose,rollbackTests:l.threw}
}
function guards(nature,h,u){
 const expected=results12.rows.find(r=>r.name==='bend')
 const [a,b]=ctx12.area.bend,key=String([a,b]),raw=read(fileOf('bend','raw'))
 const good=current.files.bend.raw,original=current.files,old=current.misses
 const digest=raw.toString('hex',48,80)
 assert.equal(digest,profile.epoch)
 const cases=[]
 assert(!manifest('no index','bad'))
 assert(!manifest(here('manifest.json'),'0'.repeat(64)))
 const bad=JSON.parse(here('manifest.json'));bad.profile='0'.repeat(64)
 assert(!manifest(JSON.stringify(bad),sha(JSON.stringify(bad))))
 const fault=local('fault.fixture')
 function verify(id,reason,setup){
   current.files=structuredClone(original);current.mode='raw';current.version=profile.epoch;current.faultPath=null
   setup()
   const before=current.fallbacks,prior=current.loads
   const baseline=entry(h,'bend','original'),m=entry(u,'bend','raw')
   assert.equal(current.fallbacks,before+1);assert.equal(current.loads,prior)
   assert.equal(current.error,reason)
   assert.equal(checkMesh(u,m),expected.geometry);compare(h,baseline,u,m)
   empty(h);empty(u)
   cases.push({id,reason,byteEqual:true})
 }
 function change(name,err,edit,repack=false){
  verify(name,err,()=>{
    const temp=Buffer.from(raw);edit(temp)
    if(repack)temp.write(sha(temp.subarray(header)),80,'hex')
    write(fault,temp);current.faultPath=fault
    if(name!=='corrupt')current.files.bend.raw.sha=sha(temp)
  })
 }
 verify('no-index','lookup:missing',()=>{current.files=null})
 verify('not-covered','lookup:missing',()=>{delete current.files.bend})
 verify('no-file','read:ENOENT',()=>{current.faultPath=local('absent-file-for-test')})
 verify('older-map','decode:epoch',()=>{current.version='0'.repeat(64)})
 verify('truncated','read:length',()=>{write(fault,raw.subarray(0,-1));current.faultPath=fault})
 verify('over-limit','read:size',()=>{current.files.bend.raw.size=header+limit+1})
 verify('wrong-key','decode:cell',()=>{current.faultPath=fileOf('surface','raw');current.files.bend.raw={...current.files.surface.raw}})
 change('corrupt','decode:integrity',b=>b[b.length-1]^=1)
 change('new-format','decode:format',b=>b.writeUInt16LE(4,4))
 change('wrong-seed','decode:recipe',b=>b[16]^=2)
 change('vertex-layout','decode:layout',b=>b.writeUInt32LE(31,144))
 change('count-overflow','decode:counts',b=>b.writeUInt32LE(0xffffffff,20))
 change('body-checksum','decode:payload',b=>b[b.length-1]^=1)
 change('bad-span','decode:root-index',b=>b.writeUInt16LE(24,header+28),true)
 change('nan-root','decode:root-coordinate',b=>b.writeDoubleLE(NaN,header+16),true)
 assert.equal(current.misses-old,cases.length)
 current.files=original;current.mode='raw';current.faultPath=null;current.version=profile.epoch
 // A late table miss on refresh must fall back before the first predicate.
 const one=entry(h,'bend','original'),two=entry(u,'bend','raw')
 const run=(s,mode)=>{
  current.mode=mode
  const log=[]
  const reservation=nature.reserveMeadow(s.scene,{bounds:[a*10,b*10,a*10+9.999,b*10+9.999],contains(x,z,y){log.push(x,z,y);return y>Math.fround(y)}})
  return {log,reservation}
 }
 const s=run(h,'original')
 current.files=null
 const t=run(u,'raw')
 assert.deepEqual(s.log,t.log);assert.deepEqual(s.reservation.inspect(),t.reservation.inspect())
 assert(s.log.length>0&&s.reservation.inspect()[0].removed>0)
 assert(!one.parent&&!two.parent)
 compare(h,h.tiles.get(key),u,u.tiles.get(key))
 current.mode='original';s.reservation.release()
 current.files=original;current.mode='raw';t.reservation.release()
 compare(h,h.tiles.get(key),u,u.tiles.get(key))
 assert.equal(checkMesh(u,u.tiles.get(key)),expected.geometry)
 empty(h);empty(u)
 assert.equal(current.misses,old+cases.length+1)
 assert.equal(original.bend.raw.sha,good.sha)
 return {cases,indexRejections:3,maskOnMissingIndex:{calls:s.log.length/3,exact:true,recoveryAfterRelease:true}}
}
async function check({mod,waters}){
 const nature=await mod('nature'),{bankMask}=await mod('cartography/water/bank-roots')
 const h=newLayer(nature),u=newLayer(nature)
 loadIndex();assert(current.files)
 const records=checkRecords(h,u)
 const masks=methods.map(mode=>maskTests(nature,h,u,mode,bankMask,waters))
 for(const m of masks.slice(1))assert.deepEqual({...m,mode:'raw'},masks[0])
 const errors=guards(nature,h,u)
 assert.equal(current.misses,current.fallbacks)
 flush('check.json',{coverage,records,masks,errors,loads:current.loads,restores:current.used,fallbacks:current.fallbacks,attempts:current.misses})
 console.log('PASS',coverage,'water',masks[0].realBank,'faults',current.misses)
}
await withHost(null,null,check,'field')
