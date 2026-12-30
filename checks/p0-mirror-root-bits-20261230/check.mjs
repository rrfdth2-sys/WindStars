// Distinct process. Match every local random word, ordinal, double root, attribute and original prefix.
function inspect14(left,right){
 const h=left.m.geometry,u=right.m.geometry
 assert.equal(h.attributes.position.count,u.attributes.position.count)
 assert.deepEqual(left.meta,right.meta)
 assert.deepEqual(left.t.code,right.t.code)
 assert(Buffer.from(new Uint32Array(left.t.words).buffer).equals(Buffer.from(new Uint32Array(right.t.words).buffer)))
 assert.deepEqual(left.t.accepted,right.t.accepted)
}
function faults14(nature,h,u){
 const row=ctx12.area.bend,key=String(row),id=catalog14.findIndex(k=>String(k)===key),cases=[]
 const pin=current.pin
 const test=(label,expected,setup)=>{
   close14();current.fault=null;current.pin=pin;current.mode='compact'
   const start=current.misses,prior=current.hits
   const why=setup()
   const left=trace14(h,id,'original'),right=trace14(u,id,'compact')
   const reason=why??current.reason
   assert.equal(reason,expected,label)
   assert.equal(current.misses-start,1);assert.equal(current.hits,prior)
   inspect14(left,right)
   compare(h,left.m,u,right.m)
   dispose(h,left.m);dispose(u,right.m)
   cases.push({label,reason,originalOnce:true})
 }
 test('unavailable','unavailable',()=>{})
 test('missing','ENOENT',()=>{assert(!open14(epoch14,'missing.pack'));return current.reason})
 test('wrong-engine-or-terrain','version',()=>{assert(!open14('0'.repeat(64)));return current.reason})
 test('wrong-pin','index-hash',()=>{current.pin='0'.repeat(64);assert(!open14());return current.reason})
 test('uncovered','uncovered',()=>{assert(open14());current.pack.files.delete(key)})
 test('past-eof','truncated',()=>{assert(open14());current.pack.files.get(key).from=fs14.fstatSync(current.pack.fd).size})
 test('neighbor-body','digest',()=>{assert(open14());const entry=current.pack.files.get(key);entry.from=base14})
 const edit=(label,why,change,recompute=true)=>test(label,why,()=>{
   assert(open14())
   current.fault=(buf,r)=>{
     const w=change(buf)??buf
     return decode14(w,{...r,pin:recompute?sha(w):r.pin})
   }
 })
 edit('bit-flip','digest',b=>{b[9]^=1},false)
 edit('short','size',b=>b.subarray(0,-8))
 edit('padded','size',b=>Buffer.concat([b,Buffer.alloc(8)]))
 edit('bad-count','count',b=>{b.writeUInt16LE(nt+1,0)})
 edit('bad-state','reserved-state',b=>{b[2]|=3})
 edit('missing-accept','popcount',b=>{
   for(let i=0;i<nt;i++){
    const j=2+(i>>2),s=(i&3)*2
    if(((b[j]>>s)&3)===2){b[j]&=~(3<<s);break}
   }
 })
 edit('nan','height',b=>{b.writeDoubleLE(NaN,block)})
 edit('below-threshold','height',b=>{b.writeDoubleLE(.579999,block)})
 current.pin=pin;current.fault=null;assert(open14())
 const heads=range14(current.pack.fd,0,base14),length=fs14.fstatSync(current.pack.fd).size
 let badHeaders=0
 for(const [offset,expected]of [[4,'schema'],[8,'header'],[32,'version'],[head,'key'],[head+8,'range'],[head+12,'range']]){
   const b=Buffer.from(heads);b[offset]^=1
   assert.throws(()=>parseHeader14(b,sha(b),length,epoch14),new RegExp(expected));badHeaders++
 }
 // On corrupt input, the live dynamic callback must still run only once.
 const call=[[],[]],perform=(layer,side)=>{
   const token=nature.reserveMeadow(layer.scene,{bounds:[-1000,-1000,1000,1000],contains(x,z,y){
     call[side].push(x,z,y);return y+Math.sin(x)>.7&&Math.sin(z)>.1
   }})
   current.mode=side?'compact':'original'
   current.fault=side?(b,r)=>{b[7]^=1;return decode14(b,r)}:null
   const m=layer.select(...row);layer.tiles.set(key,m);layer.apply(m.geometry,2,0,0)
   return {m,token}
 }
 const l=perform(h,0),r=perform(u,1)
 assert.deepEqual(call[0],call[1]);assert.equal(call[0].length,ctx12.basis[id].accepted*3)
 assert.deepEqual(l.token.inspect(),r.token.inspect());compare(h,l.m,u,r.m)
 current.fault=null;current.mode='original';l.token.release();current.mode='compact';r.token.release()
 compare(h,h.tiles.get(key),u,u.tiles.get(key));empty(h);empty(u)
 return {cases,badHeaders,maskedCalls:call[0].length/3,noDuplicate:true}
}
async function check14({land,mod,active,waters}){
 const info=JSON.parse(here('bake.json'))
 assert(!active.trial&&active.districts.length===3&&active.exteriors.length===1)
 const nature=await mod('nature'),{bankMask}=await mod('cartography/water/bank-roots')
 assert.deepEqual(info.proof,proof14)
 const h=newLayer(nature),u=newLayer(nature)
 const baseline=()=>{land.beginLandmarks();return Array.from({length:4},()=>land.rand())}
 const sample=baseline();land.beginLandmarks()
 assert.equal(land.rand(),sample[0])
 current.pin=read(local('pin')).toString('hex')
 assert.equal(current.pin,info.pin);assert.equal(current.mode,'original')
 assert(!open14()&&!current.openings)
 current.mode='compact';assert(open14())
 const ledger=createHash('sha256')
 for(let id=0;id<N;id++){
   const left=trace14(h,id,'original'),right=trace14(u,id,'compact')
   inspect14(left,right)
   const saved=info.rows[id],bytes=encode14(left.t)
   assert.deepEqual({...left.meta,digest:sha(bytes)},saved)
   const row=current.pack.files.get(String(catalog14[id]))
   assert(bytes.equals(range14(current.pack.fd,row.from,row.bytes)))
   const d=decode14(bytes,row)
   for(let i=0;i<left.t.accepted.length;i++)assert(Object.is(d.y[i],left.t.accepted[i][3]))
   coverage.randomWords+=left.t.words.length
   coverage.archivedGroups+=left.t.accepted.length
   ledger.update(new Uint32Array(left.t.words));ledger.update(left.t.code);ledger.update(bytes)
   h.apply(left.m.geometry,2,0,0);u.apply(right.m.geometry,2,0,0)
   compare(h,left.m,u,right.m)
   dispose(h,left.m);dispose(u,right.m)
 }
 assert.equal(land.rand(),sample[1]);assert.equal(current.hits,N);assert.equal(current.misses,0)
 const bare={...coverage}
 const masks=maskTests(nature,h,u,'compact',bankMask,waters)
 assert.equal(land.rand(),sample[2])
 const faults=faults14(nature,h,u)
 assert.equal(land.rand(),sample[3]);close14()
 assert.deepEqual(watch,{installations:2,reads:0,writes:0})
 assert.equal(current.fallbacks,faults.cases.length+1)
 assert.equal(h.scene.children.length,h.before);assert.equal(u.scene.children.length,u.before)
 assert.equal(coverage.prefixChecks,coverage.pairs*(9+25+49+81))
 const result={bare,coverage,trace:ledger.digest('hex'),masks,faults,watch,landmarkDraws:4,disabledNoOpen:true,
   exactRecords:N,priorDigests:info.oldGeometry,misses:current.misses,fallbacks:current.fallbacks,hits:current.hits,
   offByDefault:true,vertexAndMeshSuffix:proof14.vertexAndMeshSuffix}
 flush('check.json',result)
 console.log('Verified',N,'records. Prefixes',coverage.prefixChecks,'dynamic calls',coverage.callbackEvents,
   'rollbacks',masks.rollbackTests,'S4 removed',masks.realBank.removed,'natural fallbacks',current.fallbacks)
}
await withHost(null,null,check14,'field')
