// Same observer in all arms. Hashing starts after the last live callback.
const arm13=process.argv[3],candidateOn=arm13==='B',live={}
const meta13=JSON.parse(here('types.json'))
assert(['A1','B','A2'].includes(arm13))
let calls13=[0,0,0,0]
globalThis.__tr13={
 bind:(k,m)=>{assert(!live[k]);live[k]=m},
 called:(i,groups)=>{calls13[i]++;calls13[i+1]+=+!!groups}
}
function hook13(probe){
 const old=probe.transform
 probe.transform=function(src,id){
   const key=id.endsWith('/src/nature.ts')?'g':id.endsWith('/src/eco.ts')?'u':null
   if(!key)return old.call(this,src,id)
   assert.equal(sha(src),key==='g'?meta13.original['src/nature.ts']:'1d28d433fb2a6cb27328d5bee877c16f45e47a5f626b7cdd6fb379b482ab0c62')
   let s=src
   if(key==='g'&&candidateOn){s=here('src/nature.ts');assert.equal(sha(s),meta13.candidate['src/nature.ts'])}
   const add=(find,extra)=>{assert.equal(s.split(find).length,2);s=s.replace(find,()=>find+extra)}
   add('const tiles = new Map<string, T.Mesh>();',' globalThis.__tr13.bind("'+key+'",tiles);')
   if(key==='g'){
     add('trial!.capture(a,b,pos,cols,sway):undefined;',' globalThis.__tr13.called(0,groups);')
     if(candidateOn)add('trial.capture(a,b,points,colors,weights);',' globalThis.__tr13.called(2,groups);')
   }
   return {code:s,map:null}
 }
}
const marks13=[],witness13=[],frames13=[]
let episode13,prior13={g:new Set(),u:new Set()}
function mark13(tag){
 const t=elapsed13(),thread=clock13(),c=process.cpuUsage(),r=process.resourceUsage(),m=process.memoryUsage()
 const s=episode13?.stats
 marks13.push({tag,t,thread,proc:c.user+c.system,rss:m.rss,heap:m.heapUsed,external:m.external,buffers:m.arrayBuffers,
   hwm:r.maxRSS*1024,vol:r.voluntaryContextSwitches,invol:r.involuntaryContextSwitches,major:r.majorPageFault,fsRead:r.fsRead,
   ready:s?.timeline.length??0,held:s?.held??0,inflight:s?.inflight??0,read:load13.fsBytes,markUs:(elapsed13()-t)*1000})
}
function observe13(i,scene,camera){
 const s=elapsed13()
 mark13('end'+i)
 const row={i,counts:calls13}
 calls13=[0,0,0,0]
 const shot=i>=16?{i,pose:camera.clone()}:null
 for(const k of ['g','u']){
   const m=live[k],ids=new Set()
   let enter=0,leave=0
   if(shot)shot[k]=new Map()
   for(const [key,o]of m){
     const id=o.geometry.id
     ids.add(id);if(!prior13[k].has(id))enter++
     if(shot){
       assert.equal(o.parent,scene)
       assert(o.visible&&o.material.visible)
       shot[k].set(key,{g:o.geometry,range:{...o.geometry.drawRange},material:o.material,
         layers:{mask:o.layers.mask},renderOrder:o.renderOrder,matrixWorld:o.matrixWorld.clone()})
     }
   }
   for(const id of prior13[k])if(!ids.has(id))leave++
   row[k]={enter,leave,total:ids.size}
   prior13[k]=ids
 }
 if(shot)witness13.push(shot)
 row.observerUs=(elapsed13()-s)*1000;frames13.push(row)
}
function audit13(scene){
 const cells=JSON.parse(here('window.json')).cells
 const keys=JSON.parse(here('coords.json'))
 const retained=new Map(),result=[]
 const st=elapsed13()
 for(const shot of witness13){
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
 return {result,ms:elapsed13()-st}
}
async function finish13(scene,archive,pre,final){
 const held=!!archive?.current
 if(episode13)await episode13.done // Only AFTER all measured callbacks. Never delay a click or a tick.
 mark13('drained')
 const detail=episode13?.stats??null
 const geometry=audit13(scene)
 const report={arm:arm13,adapter:load13,marks:marks13,frames:frames13,details:detail,geometry,held,
   before:pre,after:final,build:meta13.candidate}
 flush(arm13+'.observed.json',report)
 console.log('window',arm13,'hits/miss',detail?.hits??0,detail?.misses??0,'enters',frames13.slice(16).map(f=>f.g.enter),
   'E2E ms',marks13.find(m=>m.tag==='end17').t-marks13.find(m=>m.tag==='tab').t)
 assert(!held&&!load13.open&&!load13.readsLive)
 if(detail)assert(!detail.held&&!detail.inflight)
}
