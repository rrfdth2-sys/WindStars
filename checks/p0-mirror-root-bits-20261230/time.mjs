// Exactly one six-callback replay per arm. No inner instrumentation of the generation loop.
const v814=require('node:v8')
assert(timing&&typeof globalThis.gc==='undefined')
assert.equal(sha(read(local('check.json'))),'0ff526fc090e1cba8398265344da56fc04cd27a9802307c6b5f65bf4a956224e')
const compact=stage[0]==='B',expected=JSON.parse(here('bake.json')),guard=JSON.parse(here('check.json'))
const us=v=>Math.round(1000*v)/1000
const wall14=()=>performance.now()*1000
function memory14(){
 const m=process.memoryUsage(),r=process.resourceUsage(),v=v814.getHeapStatistics()
 return {rss:m.rss,hwm:r.maxRSS*1024,heap:m.heapUsed,arrays:m.arrayBuffers,external:m.external,
   peakMalloc:v.peak_malloced_memory,switches:r.involuntaryContextSwitches,vol:r.voluntaryContextSwitches,
   major:r.majorPageFault,fsRead:r.fsRead}
}
const byKey=new Map(catalog14.map((p,i)=>[String(p),i])),tiles14=[],frames14=[],times14=[]
let tick=-1,pending
hook14.start=(a,b)=>{
 const id=byKey.get(a+','+b)
 assert.notEqual(id,undefined)
 pending=current.stamp={tick,id,b0:current.bytes,io0:current.io,w:wall14(),c:thread14()}
}
hook14.end=m=>{
 const c=thread14(),w=wall14(),q=pending
 const v=m.geometry.attributes.position.count
 const entry={tick:q.tick,id:q.id,vertices:v,bytes:current.bytes-q.b0,syscalls:current.io-q.io0,
   wall:us(w-q.w),cpu:us(c-q.c),ioWall:0,ioCpu:0,verifyWall:0,verifyCpu:0}
 if(compact){
   assert(Number.isFinite(q.checked))
   Object.assign(entry,{ioWall:us(q.read*1000-q.w),ioCpu:us(q.io-q.c),
     verifyWall:us((q.verified-q.read)*1000),verifyCpu:us(q.checked-q.io)})
 }
 entry.expandWall=us(entry.wall-entry.ioWall-entry.verifyWall)
 entry.expandCpu=us(entry.cpu-entry.ioCpu-entry.verifyCpu)
 const mem=process.memoryUsage()
 entry.heap=mem.heapUsed;entry.arrays=mem.arrayBuffers
 tiles14.push(entry);current.stamp=null;pending=null
}
function interval14(t,fn){
 tick=t
 const builds=tiles14.length,b0=current.bytes,io0=current.io
 const start=memory14(),load=os14.loadavg()[0]
 fs14.writeSync(1,'@@enter '+t+'\n')
 const w=wall14(),c=thread14()
 let openCpu=0,openWall=0
 if(t===16&&compact){
   // Charge even the pin read, index validation and explicit open to the first frame.
   current.pin=read(local('pin')).toString('hex');current.bytes+=32
   assert.equal(current.pin,expected.pin)
   assert(open14())
   openCpu=thread14()-c;openWall=wall14()-w
 }
 fn()
 const endCpu=thread14(),endWall=wall14()
 fs14.writeSync(1,'@@leave '+t+'\n')
 const end=memory14()
 const rows=tiles14.slice(builds)
 const frame={tick:t,cpu:us(endCpu-c),wall:us(endWall-w),openCpu:us(openCpu),openWall:us(openWall),
   bytes:current.bytes-b0,ranges:current.io-io0,made:rows.length,start,end,load}
 for(const field of ['ioCpu','ioWall','verifyCpu','verifyWall','expandCpu','expandWall']){
   frame[field]=us(rows.reduce((s,x)=>s+x[field],0))
 }
 frame.heapObserved=Math.max(start.heap,end.heap,...rows.map(x=>x.heap))
 frame.arraysObserved=Math.max(start.arrays,end.arrays,...rows.map(x=>x.arrays))
 frames14.push(frame);tick=-1
 return frame
}
function auditView14(h,j,frame){
 const view=ctx12.frames[j],entries=[]
 let triangles=0,bytes=0
 for(const [key,m]of h.tiles){
   const g=m.geometry,k=byKey.get(key),d=checkMesh(h,m)
   assert.equal(d,expected.rows[k].geometry)
   entries.push([key,d,g.drawRange.start,g.drawRange.count])
   triangles+=g.drawRange.count/3;bytes+=g.attributes.position.count*28
 }
 assert.equal(h.tiles.size,49);assert.equal(h.scene.children.length,h.before+49)
 const sorted=sha(JSON.stringify(entries.sort((p,q)=>p[0].localeCompare(q[0]))))
 assert.equal(sorted,view.sorted);assert.equal(sha(JSON.stringify([...h.tiles.keys()])),view.ordered)
 assert.equal(bytes,+view.gbytes);assert.equal(triangles,+view.gtriangles)
 Object.assign(frame,{sorted,bytesInScene:bytes,triangles})
}
async function time14({mod,waters}){
 const nature=await mod('nature'),{shieldBanks}=await mod('cartography/water/bank-roots')
 assert.deepEqual(proof14,expected.proof)
 const scene=new T.Scene(),update=nature.meadow(scene),h=controllers.get(scene)
 h.before=scene.children.length
 const release=shieldBanks(scene,waters)
 current.mode=compact?'compact':'original'
 const cal=[]
 for(let i=0;i<129;i++){
  const w=wall14(),c=thread14();cal.push([us(thread14()-c),us(wall14()-w)])
 }
 for(let i=0;i<6;i++){
   const [x,y,z]=ctx12.poses[i]
   const frame=interval14(16+i,()=>update(x,z,2,y,1))
   assert.equal(frame.made,[49,0,7,0,7,0][i])
   auditView14(h,i,frame)
 }
 assert.equal(tiles14.length,63)
 const endRoute=memory14()
 empty(h);release()
 const test=newLayer(nature),drop=shieldBanks(test.scene,waters)
 const sample=interval14(22,()=>{
   for(const name of names12){
     const loc=ctx12.area[name],m=test.select(...loc)
     test.tiles.set(String(loc),m);test.apply(m.geometry,2,0,0)
   }
 })
 const sent=[]
 for(const [k,m]of test.tiles){
   const ref=expected.rows[byKey.get(k)],d=checkMesh(test,m)
   const n=m.geometry.attributes.position.count
   assert.equal(test.trial.count(m.geometry),ref.vertices)
   if(ref.role==='bank')assert.equal(n,guard.masks.realBank.after)
   else assert.equal(d,ref.geometry)
   sent.push([ref.role,d,n,m.geometry.drawRange.count])
 }
 sample.sorted=sha(JSON.stringify(sent))
 sample.bytesInScene=sent.reduce((s,r)=>s+r[2]*28,0)
 sample.triangles=sent.reduce((s,r)=>s+r[3]/3,0)
 empty(test);drop()
 const c=thread14(),w=wall14()
 close14()
 const closeCpu=us(thread14()-c),closeWall=us(wall14()-w)
 assert(!current.misses&&!current.fallbacks&&!current.pack)
 assert.equal(current.hits,compact?68:0)
 assert.equal(current.openings,+compact)
 assert.deepEqual(watch,{installations:2,reads:0,writes:0})
 const end=memory14()
 const data={stage,compact,forcedGC:false,watch,proof:proof14,openings:current.openings,
   hits:current.hits,misses:current.misses,io:current.io,bytes:current.bytes,
   closeCpu,closeWall,tiles:tiles14,frames:frames14,cal,endRoute,end}
 write(local(stage+'.json'),JSON.stringify(data)+'\n',{flag:'wx'})
 console.log('ok',stage,'µs CPU',frames14.map(f=>f.cpu).join(','),'bytes',current.bytes,'route RSS',endRoute.hwm)
}
await withHost(null,null,time14,'field')
