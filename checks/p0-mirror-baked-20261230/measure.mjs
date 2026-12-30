// Two independent runs per method. No random observer, forced GC, process-wide cache or prefetch.
const [mode,seq]=process.argv.slice(3)
assert(['original',...methods].includes(mode)&&['1','2'].includes(seq))
assert.equal(typeof globalThis.gc,'undefined')
assert.equal(sha(read(local('check.json'))),'975a0c547d57d733c3dccd8df0c9907de72b39106db506e198e1bc85a1638865')
const reference=JSON.parse(here('bake.json')).rows,proof=JSON.parse(here('check.json'))
function snapshot(phase){
 const mem=process.memoryUsage(),usage=process.resourceUsage()
 return {phase,rss:mem.rss,heap:mem.heapUsed,external:mem.external,arrays:mem.arrayBuffers,hwm:usage.maxRSS*1024,
   switches:usage.involuntaryContextSwitches,major:usage.majorPageFault,minor:usage.minorPageFault}
}
const ns12=x=>Math.round(x*1e6),cpu12=x=>Math.round(x*1000)
async function measure({mod,waters}){
 const nature=await mod('nature'),{shieldBanks}=await mod('cartography/water/bank-roots')
 const clean=newLayer(nature),masked=newLayer(nature),remove=shieldBanks(masked.scene,waters)
 const rows=[],rounds=[],memory=[],gc=[]
 const {PerformanceObserver}=require('node:perf_hooks')
 const watcher=new PerformanceObserver(list=>{for(const e of list.getEntries())gc.push([e.startTime,e.duration,e.detail.kind])})
 watcher.observe({entryTypes:['gc']})
 const yieldNode=()=>new Promise(resolve=>setImmediate(resolve))
 current.mode=mode
 const latency=[]
 for(let j=0;j<101;j++){
   const a=threadUs(),s=performance.now(),c=threadUs(),u=performance.now()
   latency.push([cpu12(c-a),ns12(u-s)])
 }
 memory.push(snapshot('start'))
 let catalogCpu=0,catalogWall=0
 if(mode!=='original'){
   const a=performance.now(),u=threadUs()
   loadIndex()
   catalogCpu=cpu12(threadUs()-u);catalogWall=ns12(performance.now()-a)
   assert(current.files)
 }
 memory.push(snapshot('catalog'))
 const expectedMasks=proof.masks[0]
 const ids=seq==='1'?['plain','bank']:['bank','plain']
 for(let repeat=0;repeat<5;repeat++)for(const condition of ids){
   const h=condition==='plain'?clean:masked
   const turn=rounds.length
   const order=names12.slice(repeat).concat(names12.slice(0,repeat))
   if(seq==='2')order.reverse()
   const beforeRows=rows.length,tw=performance.now(),tc=threadUs()
   for(const name of order){
     const coords=ctx12.area[name],key=String(coords),ts={}
     current.timing=ts
     const w=performance.now(),c=threadUs()
     const m=h.select(...coords)
     h.tiles.set(key,m)
     // The original quality high, centre prefix. No further shortening after masks.
     h.apply(m.geometry,2,0,0)
     const f=threadUs(),e=performance.now()
     current.timing=null
     const row={turn,condition,repeat,name,wall:ns12(e-w),cpu:cpu12(f-c)}
     if(mode!=='original'){
       assert(ts.ioCpu&&ts.payloadCpu)
       Object.assign(row,{ioCpu:cpu12(ts.ioCpu-c),ioWall:ns12(ts.ioWall-w),
         decodeCpu:cpu12(ts.payloadCpu-ts.ioCpu),decodeWall:ns12(ts.payloadWall-ts.ioWall),
         attachCpu:cpu12(f-ts.payloadCpu),attachWall:ns12(e-ts.payloadWall)})
     }
     rows.push(row)
   }
   const cpu=cpu12(threadUs()-tc),until=performance.now()
   memory.push(snapshot('held-'+turn))
   assert.equal(h.tiles.size,5);assert.equal(h.scene.children.length,h.before+5)
   let bytes=0
   for(const row of rows.slice(beforeRows)){
     const name=row.name,m=h.tiles.get(String(ctx12.area[name]))
     const base=reference.find(z=>z.name===name)
     row.sha=checkMesh(h,m)
     const n=m.geometry.attributes.position.count
     assert.equal(m.geometry.drawRange.count,n)
     assert.equal(h.trial.count(m.geometry),base.vertices)
     if(condition==='bank'&&name==='bank')assert.equal(n,expectedMasks.realBank.after)
     else {assert.equal(n,base.vertices);assert.equal(row.sha,base.geometry)}
     bytes+=n*28;row.vertices=n
   }
   const s=performance.now(),d=threadUs()
   empty(h)
   const disposeCpu=cpu12(threadUs()-d),disposeWall=ns12(performance.now()-s)
   rounds.push({turn,condition,repeat,cpu,wall:ns12(until-tw),disposeCpu,disposeWall,bytes,start:tw,end:until})
   memory.push(snapshot('released-'+turn))
   await yieldNode()
 }
 remove()
 await yieldNode();await yieldNode();watcher.disconnect()
 for(const r of rounds){
  const overlap=gc.filter(([s,d])=>s<r.end&&s+d>r.start)
  r.gcEvents=overlap.length
  r.gcWall=ns12(overlap.reduce((n,[s,d])=>n+Math.max(0,Math.min(r.end,s+d)-Math.max(r.start,s)),0))
  delete r.start;delete r.end
 }
 assert.equal(current.misses,0);assert.equal(current.used,mode==='original'?0:50)
 const label=mode+'-'+seq
 const data={label,mode,run:+seq,forcedGC:false,node:process.version,catalogCpu,catalogWall,rows,rounds,memory,latency,
      hits:current.used,misses:current.misses,load:require('node:os').loadavg().map(n=>+n.toFixed(3))}
 write(local(label+'.json'),JSON.stringify(data)+'\n',{flag:'wx'})
 console.log(label,rows.length,'ms per 5',rounds.map(r=>(r.cpu/1e6).toFixed(1)).join(' '),
      'bank prefix',expectedMasks.realBank.after,'rss MiB',(Math.max(...memory.map(m=>m.rss))/1048576).toFixed(1))
}
await withHost(null,null,measure,'field')
