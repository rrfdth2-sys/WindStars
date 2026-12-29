import assert from 'node:assert/strict'
import {lab,hash,R,v,roles} from './host.mjs'
// Independent enumeration from the live, fully mounted native triangle stream.
// No candidate compiler helpers or preselected probe coordinates.
export function auditGeometry(){
 const a=lab()
 const start=performance.now()
 a.seal()
 const t=a.book.table,edges=new Map(),protectedBoxes=[]
 assert(t&&t.names.length===554&&t.data.overflow===0)
 const stats={faces:0,obligations:0,acrossCells:0,overlapOwners:0,minimumSlack:Infinity,sharedEdges:0,incidences:0}
 const units=['x','y','z']
 for(const [id,c]of a.objects){
  const own=t.names.indexOf(id),p=c.translation(),vs=c.vertices(),it=c.indices()
  assert(own>=0)
  for(let i=0;i<it.length;i+=3){
   const tri=[it[i],it[i+1],it[i+2]].map(j=>units.map((u,k)=>p[u]+vs[j*3+k]))
   const lo=units.map((_,k)=>Math.min(...tri.map(v=>v[k]))-.005)
   const hi=units.map((_,k)=>Math.max(...tri.map(v=>v[k]))+.005)
   if(['running-head','closed-physical-engineering-stop'].includes(roles.get(id)))protectedBoxes.push({id,lo,hi})
   const corners=tri.map(v=>JSON.stringify(v.map(Math.fround)))
   for(let j=0;j<3;j++){
    const e=[corners[j],corners[(j+1)%3]].sort().join('|')
    if(!edges.has(e))edges.set(e,[])
    edges.get(e).push([own,stats.faces])
   }
   let cells=0,multiple=false
   for(let x=Math.floor(lo[0]);x<=hi[0];x++)
    for(let y=Math.floor(lo[1]);y<=hi[1];y++)
     for(let z=Math.floor(lo[2]);z<=hi[2];z++){
      const key=(x+2048)*2**24+(y+2048)*4096+z+2048
      const m=t.ranges.get(key)
      assert(m!==undefined)
      const begin=t.offsets[m],end=t.offsets[m+1]
      const k=t.members.indexOf(own,begin)
      assert(k>=begin&&k<end)
      for(let j=0;j<3;j++){
       const l=lo[j]-t.bounds[6*k+j],h=t.bounds[6*k+j+3]-hi[j]
       assert(l>=0&&h>=0)
       stats.minimumSlack=Math.min(stats.minimumSlack,l,h)
      }
      multiple||=end-begin>1;cells++
     }
   stats.obligations+=cells;stats.acrossCells+=+(cells>1);stats.overlapOwners+=+multiple;stats.faces++
  }
 }
 const canonical=arr=>JSON.stringify(arr.sort((a,b)=>a[0]-b[0]||a[1]-b[1]))
 const seamKeys=[...edges].filter(([,set])=>new Set(set.map(x=>x[0])).size>1).map(([k])=>k).sort()
 const want=[...edges.values()].filter(set=>new Set(set.map(x=>x[0])).size>1).map(canonical).sort()
 const found=[]
 for(let i=0;i<t.seams.length;){
  const size=t.seams[i++],set=[]
  assert(size>=2)
  for(let j=0;j<size;j++)set.push([t.seams[i++],t.seams[i++]])
  found.push(canonical(set));stats.incidences+=size
 }
 assert.deepEqual(found.sort(),want)
 stats.sharedEdges=want.length
 assert.equal(stats.faces,7624);assert.equal(stats.sharedEdges,t.data.sharedEdges)
 assert.equal(stats.incidences,t.data.sharedFaces)
 const totalMs=performance.now()-start
 // Uniformly sample the independent cross-owner edge inventory. Exhaustive
 // per-object reference casts here are test-only, outside the timed path.
 const samples=[]
 let probe=a
 for(let i=0;i<12;i++){
  if(probe.stats.guard){
   if(probe!==a)probe.close()
   probe=lab();probe.seal()
  }
  const rank=Math.floor((i+.5)*seamKeys.length/12)
  const [p,q]=seamKeys[rank].split('|').map(x=>JSON.parse(x))
  const origin=v(...p.map((x,j)=>(x+q[j])*.5));origin.y+=.16
  const ray=new R.Ray(origin,v(0,-1,0))
  const all=[]
  for(const [id,c]of a.objects){
   const h=c.castRayAndGetNormal(ray,.34,true)
   if(h)all.push({id,y:h.normal.y,d:h.timeOfImpact})
  }
  all.sort((x,y)=>x.d-y.d||(x.id<y.id?-1:1))
  const first=all[0]?.d??Infinity,barrier=all.find(x=>x.y<=.77)?.d??Infinity
  const ok=all.filter(x=>x.y>.77&&x.d<=barrier&&x.d<=first+.001)
  ok.sort((x,y)=>y.y-x.y||x.d-y.d||(x.id<y.id?-1:1))
  const before=probe.stats.native.castRayAndGetNormal??0
  const best=ok[0]??all[0],hit=probe.book.floor(ray,.34,probe.capsule)
  const reads=probe.stats.native.castRayAndGetNormal-before
  const near=origin.toArray();near[1]-=first
  // A per-cell owner envelope may conservatively bridge empty space
  // between two triangles. Rebuild those envelopes separately from raw faces.
  const relevant=protectedBoxes.filter(({lo,hi})=>near.every((s,k)=>Math.floor(lo[k]-.007001)<=Math.floor(s)&&Math.floor(hi[k]+.007001)>=Math.floor(s)))
  const directProtected=Number.isFinite(first)&&relevant.some(({lo,hi})=>near.every((s,k)=>s>=lo[k]-.007001&&s<=hi[k]+.007001))
  const protectedArea=Number.isFinite(first)&&[...new Set(relevant.map(x=>x.id))].some(id=>{
   const parts=relevant.filter(x=>x.id===id)
   return near.every((s,k)=>s>=Math.min(...parts.map(x=>x.lo[k]))-.007001&&s<=Math.max(...parts.map(x=>x.hi[k]))+.007001)
  })
  assert(!directProtected||protectedArea)
  if(protectedArea){
   assert(['first-or-range','unbounded-or-protected-neighbour'].includes(probe.stats.guard))
   assert(probe.owner.snapshot().stop&&probe.owner.snapshot().hot&&reads>1)
  }else{assert(!probe.stats.guard,'unexpected guard at '+rank+' '+probe.stats.guard);assert.equal(reads,1)}
  assert.equal(hit?.ticket.id,best?.id)
  assert.equal(hit?.distance,best?.d)
  assert.equal(!!hit?.supports,!!ok.length)
  samples.push({rank,reads,directProtected,protectedArea,fallback:probe.stats.guard??null,count:all.length,tied:all.filter(x=>x.d<=first+.001).length,
   selected:best?hash(best.id).slice(0,16):null,supported:!!hit?.supports,distance:hit?.distance??null})
 }
 if(probe!==a)probe.close()
 assert(samples.some(s=>s.protectedArea)&&samples.some(s=>!s.protectedArea&&s.tied>1))
 const report={samples,stats,totalMs,crossOwnerDigest:hash(JSON.stringify(found)),mark:a.mark('all'),compile:a.stats.compile}
 a.close();return report
}
