
// Shared observers. The arm differs only by the nature.ts source and the private compile-time flag.
const arm=/* ARM */,candidateOn=arm==='B',live={}
const expectedSource={g:'5ce21918696aca8422e0d498dc2676e6870dda8907fb4727cb5fea0c511c7e86',u:'1d28d433fb2a6cb27328d5bee877c16f45e47a5f626b7cdd6fb379b482ab0c62'}
const tileLog=new Int32Array(4*256)
let pointer=0,startPos=0
const seenTiles=globalThis.__rejectTiles={
 set:(k,v)=>{assert(!live[k]);live[k]=v},
 record:(a,b,m,d)=>{tileLog[pointer++]=a;tileLog[pointer++]=b;tileLog[pointer++]=+m;tileLog[pointer++]=+d}
}
function hook(p){
 const inner=p.transform
 p.transform=function(s,id){
  const k=id.endsWith('/src/nature.ts')?'g':id.endsWith('/src/eco.ts')?'u':null
  if(!k)return inner.call(this,s,id)
  assert.equal(sha(s),expectedSource[k])
  const once=(x,y)=>{assert.equal(s.split(x).length,2,x);s=s.replace(x,()=>y)}
  if(candidateOn&&k==='g'){
   s=here('src/nature.ts')
   assert.equal(sha(s),'dfb42e14a780fdbb886bcd495eb4ce221fc80f5bea73f15b77b0b22030b37bc7')
  }
  const m='const tiles = new Map<string, T.Mesh>();'
  once(m,m+' globalThis.__rejectTiles.set("'+k+'",tiles);')
  if(k==='g')once('    function point(','    globalThis.__rejectTiles.record(a,b,!!groups,'+(candidateOn?'defer':'false')+');function point(')
  return {code:s,map:null}
 }
}
const readings=[],crossings=[],{keys:sampleKeys,groups:samples,poses}=JSON.parse(here('private.json'))
const census=JSON.parse(here('census.json'))
const memory=()=>{const v=process.memoryUsage();return [v.rss,v.heapUsed,v.external,v.arrayBuffers,process.resourceUsage().maxRSS*1024]}
const counts=()=>{
 let masked=0,fast=0,skipH=0,skipP=0,eligibleH=0,eligibleP=0,bytes=0
 const ids=[]
 assert(pointer<=tileLog.length)
 for(let p=startPos;p<pointer;p+=4){
   const id=sampleKeys.indexOf(tileLog[p]+','+tileLog[p+1])
   assert(id>=0)
   const r=census.rows[id],m=tileLog[p+2],d=tileLog[p+3]
   assert.equal(d,Number(candidateOn&&!m))
   ids.push(id);masked+=m;fast+=d;bytes+=r.bytes
   if(!m){eligibleH+=r.skipHeight;eligibleP+=r.skipPath}
   if(d){skipH+=r.skipHeight;skipP+=r.skipPath}
 }
 startPos=pointer
 return {ids,masked,fast,skipH,skipP,eligibleH,eligibleP,bytes}
}
function entryKeyMap(){
 return [live.g,live.u].map(m=>Array.from(m,([k,v])=>[k,v.geometry,v.geometry.drawRange.start,v.geometry.drawRange.count]))
}
let inView,firstKeys,stable
function observeWorld(i,camera,mem0){
 const mem1=memory()
 const detail=counts()
 assert.equal(live.g.size,49);assert.equal(live.u.size,25)
 if(i===16){inView=camera.clone();firstKeys=entryKeyMap()}
 if(i===17){
   const now=entryKeyMap()
   stable=firstKeys.every((v,k)=>v.every((s,j)=>s.every((x,l)=>x===now[k][j][l])))
   firstKeys=null
 }
 readings.push({i,mem0,mem1,detail})
}
function runWindows(scene,camera,eco,grass,cpu,wall){
 // CPU adapter finished. Never move the actor or call simulate in this part.
 const landing=[inspect(scene,inView),inspect(scene,camera.clone())]
 const viz=new T.PerspectiveCamera(56,844/390,.07,950)
 for(const pose of poses){
   const [p,q,m]=pose.cam
   viz.position.fromArray(p);viz.quaternion.fromArray(q);viz.projectionMatrix.fromArray(m)
   const [x,y,z]=p
   const mem0=memory()
   const c0=cpu(),w0=wall()
   eco(x,z,2)
   const c1=cpu(),w1=wall()
   grass(x,z,2,y,1)
   const c2=cpu(),w2=wall()
   const mem1=memory()
   const detail=counts(),geo=inspect(scene,viz)
   const oldSame=JSON.stringify(geo)===JSON.stringify(pose.geo)
   crossings.push({i:pose.i,g:pose.g,u:pose.u,mem0,mem1,detail,geo,oldSame,
     grassWallUs:w2-w1,grassThreadUs:c2-c1,ecoWallUs:w1-w0,ecoThreadUs:c1-c0})
 }
 flush('audit.json',{arm,readings,stable,landing,crossings})
 assert(stable);assert.equal(crossings.length,14);assert.equal(readings.length,18)
 for(const t of crossings){
   assert.equal(t.g,t.detail.ids.length)
   assert.deepEqual(t.geo,poses.find(p=>p.i===t.i).geo)
 }
 for(const [k,i]of [['arrival',16],['settle',1],['cold',0]])
  assert.deepEqual(readings[i].detail.ids,samples[k].map(v=>sampleKeys.indexOf(v)))
 assert.equal(readings[17].detail.ids.length,0)
 for(const r of crossings)if(r.g&&r.i>=4){
   const k=(r.i<=14?'swing':'walk')+r.i
   assert.deepEqual(r.detail.ids,samples[k].map(v=>sampleKeys.indexOf(v)))
 }
 console.log(arm,'audited',crossings.length,'recorded transitions, first arrival',readings[16].detail.fast,'early,',readings[16].detail.masked,'masked')
}
