// Same observer in all arms. Hashing starts after the last live callback.
const arm15=process.argv[3],candidateOn=arm15==='B',live={}
const meta15=JSON.parse(here('types.json'))
assert(['A1','B','A2'].includes(arm15))
let calls15=[0,0,0,0]
globalThis.__tr15={
 bind:(k,m)=>{assert(!live[k]);live[k]=m},
 called:(i,groups)=>{calls15[i]++;calls15[i+1]+=+!!groups}
}
function hook15(probe){
 const old=probe.transform
 probe.transform=function(src,id){
   const key=id.endsWith('/src/nature.ts')?'g':id.endsWith('/src/eco.ts')?'u':null
   if(!key)return old.call(this,src,id)
   assert.equal(sha(src),key==='g'?meta15.original['src/nature.ts']:'1d28d433fb2a6cb27328d5bee877c16f45e47a5f626b7cdd6fb379b482ab0c62')
   let s=src
   if(key==='g'&&candidateOn){s=here('src/nature.ts');assert.equal(sha(s),meta15.candidate['src/nature.ts'])}
   const add=(find,extra)=>{assert.equal(s.split(find).length,2);s=s.replace(find,()=>find+extra)}
   add('const tiles = new Map<string, T.Mesh>();',' globalThis.__tr15.bind("'+key+'",tiles);')
   if(key==='g'){
     let which=0
     const key='trial!.capture(a,b,pos,cols,sway):undefined;'
     s=s.replaceAll(key,()=>key+' globalThis.__tr15.called('+(which++*2)+',groups);')
     assert.equal(which,candidateOn?2:1)
   }
   return {code:s,map:null}
 }
}
const marks15=[],witness15=[],frames15=[]
let episode15,prior15={g:new Set(),u:new Set()}
function mark15(tag){
 const t=elapsed15(),thread=clock15(),c=process.cpuUsage(),r=process.resourceUsage(),m=process.memoryUsage()
 const s=episode15?.stats
 marks15.push({tag,t,thread,proc:c.user+c.system,rss:m.rss,heap:m.heapUsed,external:m.external,buffers:m.arrayBuffers,
   hwm:r.maxRSS*1024,vol:r.voluntaryContextSwitches,invol:r.involuntaryContextSwitches,major:r.majorPageFault,fsRead:r.fsRead,
   ready:s?.checks??0,held:s?.held??0,inflight:s?.inflight??0,read:load15.fsBytes,markUs:(elapsed15()-t)*1000})
}
function observe15(i,scene,camera){
 const s=elapsed15()
 mark15('end'+i)
 const row={i,counts:calls15}
 calls15=[0,0,0,0]
 const shot=i>=16?{i,pose:camera.clone()}:null
 for(const k of ['g','u']){
   const m=live[k],ids=new Set()
   let enter=0,leave=0
   if(shot)shot[k]=new Map()
   for(const [key,o]of m){
     const id=o.geometry.id
     ids.add(id);if(!prior15[k].has(id))enter++
     if(shot){
       assert.equal(o.parent,scene)
       assert(o.visible&&o.material.visible)
       shot[k].set(key,{g:o.geometry,range:{...o.geometry.drawRange},material:o.material,
         layers:{mask:o.layers.mask},renderOrder:o.renderOrder,matrixWorld:o.matrixWorld.clone()})
     }
   }
   for(const id of prior15[k])if(!ids.has(id))leave++
   row[k]={enter,leave,total:ids.size}
   prior15[k]=ids
 }
 if(shot)witness15.push(shot)
 row.observerUs=(elapsed15()-s)*1000;frames15.push(row)
}
function audit15(scene){
 const cells=JSON.parse(here('window.json')).cells
 const keys=JSON.parse(here('coords.json'))
 const retained=new Map(),result=[]
 const st=elapsed15()
 for(const shot of witness15){
   const now=new Set()
   const digests=[],base=[]
   for(const k of ['g','u']){
     live[k]=new Map()
     for(const [key,o]of shot[k]){
       const g=o.g,id=g.id
       const attrs=Object.values(g.attributes)
       retained.set(id,attrs.reduce((a,b)=>a+b.array.byteLength,0)+(g.index?.array.byteLength??0))
       now.add(id)
       // Geometry attributes are immutable. Preserve the draw range and transform AT the original tick.
       const geometry=Object.create(g,{drawRange:{value:o.range}})
       live[k].set(key,{...o,parent:scene,visible:true,geometry})
       if(k==='g'){
         const h=createHash('sha256')
         for(const name of ['position','tint','sway'])h.update(g.attributes[name].array)
         const digest=h.digest('hex'),idx=keys.indexOf(key)
         if(idx>=0)base.push(Number(cells[idx].data===digest))
         digests.push([key,digest,o.range.start,o.range.count])
       }
     }
   }
   const frustum=inspect(scene,shot.pose)
   const sorted=sha(JSON.stringify(digests.sort((x,y)=>x[0].localeCompare(y[0]))))
   const extra=[...retained].reduce((sum,[key,n])=>sum+(now.has(key)?0:n),0)
   result.push({i:shot.i,extra,ordered:sha(JSON.stringify([...shot.g.keys()])),sorted,overlap:base.length,
      matched:base.reduce((a,b)=>a+b,0),...frustum})
 }
 return {result,ms:elapsed15()-st}
}
async function finish15(scene,archive,pre,final){
 const held=!!archive?.current
 if(held)archive.cancel("end-of-test")
 if(episode15)await episode15.done // Only AFTER all measured callbacks. Never delay a click or a tick.
 mark15('drained')
 const detail=episode15?.stats??null
 const geometry=audit15(scene)
 const report={arm:arm15,adapter:load15,marks:marks15,frames:frames15,details:detail,geometry,held,
   before:pre,after:final,build:meta15.candidate}
 flush(arm15+'.observed.json',report)
 console.log('window',arm15,'hits/miss',detail?.hits??0,detail?.misses??0,'enters',frames15.slice(16).map(f=>f.g.enter),
   'E2E ms',marks15.find(m=>m.tag==='end17').t-marks15.find(m=>m.tag==='tab').t)
 assert(!load15.open&&!load15.readsLive)
 if(detail)assert(!detail.held&&!detail.inflight)
}
