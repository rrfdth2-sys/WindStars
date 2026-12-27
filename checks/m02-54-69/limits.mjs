// Fast necessary conditions on the exact loaded 1 m terrain. Does not issue a permit.
import {readFileSync as read,writeFileSync as write} from 'node:fs'
import {resolve,join} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
const [old,game,screen,out]=process.argv.slice(2).map(x=>resolve(x))
const hostFile=join(screen,'host.mjs')
const sha=p=>createHash('sha256').update(read(p)).digest('hex')
assert.equal(sha(join(game,'manifest.json')),'70b745f2b2eba2585522f627b307183d5fc98a9eb9adb89a76a8b76af300f5d4')
const {withHost}=await import(pathToFileURL(hostFile))
const json=p=>JSON.parse(read(p))
process.chdir(join(game,'coach'))
await withHost(join(old,'base'),join(game,'runner/web'),async({mod,land,T})=>{
 const specs=['mirror-lake','north-ring','silver-foothills'].map(l=>json('studio/examples/m02/'+l+'.route.json').map)
 const {compileM02ThroughService}=await mod('cartography/m02-through-service')
 const service=await compileM02ThroughService(specs,specs.map(x=>x.id).reverse())
 const {railFrame}=await mod('cartography/rail-volume')
 const lane=service.line.routes.main
 const V=T.Vector3
 const cache=new Map()
 function vertex(i,j){
  const k=i*1024+j
  if(!cache.has(k))cache.set(k,Math.fround(land.height(i,j)))
  return cache.get(k)
 }
 function y(x,z){
  const i=Math.floor(x),j=Math.floor(z),a=x-i,b=z-j
  return a+b<=1?(1-a-b)*vertex(i,j)+a*vertex(i+1,j)+b*vertex(i,j+1):
    (a+b-1)*vertex(i+1,j+1)+(1-b)*vertex(i+1,j)+(1-a)*vertex(i,j+1)
 }

 // Conservative interval exclusion on the unmodified triangular terrain.
 const raw=specs.slice().reverse().flatMap(r=>r.runs[0].edges)
 const edges=lane.edges
 assert.equal(raw.length,edges.length)
 const dirs=Array.from({length:16},(_,i)=>[.30*Math.cos(i*Math.PI/8),.30*Math.sin(i*Math.PI/8)])
 const errors={witness:2e-5,position:1e-5}
 const testPlane=.643, required=.010, diagnosticUpper=.0065
 const summary=[]
 for(const clearance of [required,diagnosticUpper]){
 const vertical=1.042+Math.sqrt((.287+clearance)**2-(testPlane-.63)**2)
 const datumNeeded=L=>{
  const t=testPlane/L,k=Math.floor(t*8),a=t*8-k
  return .984+(vertical-.999-.352-.20*((1-a)*Math.sin(k*Math.PI/8)+a*Math.sin((k+1)*Math.PI/8)))/t
 }
 const cacheCell=new Map()
 const maxRadius=Math.hypot(.5,2.02)+1.36
 const cell=(x,z,d)=>{
   const key=[x,z,d].join(',')
   let item=cacheCell.get(key)
   if(item)return item
   assert(x-d> -58&&x+d<86&&z-d> -94&&z+d< -23)
   const h=y(x,z),r=Math.SQRT2*d
   let gl=Infinity,gh=-Infinity,vl=Infinity,vh=-Infinity,G=0
   // Bound every 1 m triangle intersecting this cell and its shifted copies.
   for(let i=Math.floor(x-d-.301);i<=Math.floor(x+d+.301);i++)
    for(let j=Math.floor(z-d-.301);j<=Math.floor(z+d+.301);j++){
     const a=vertex(i,j),b=vertex(i+1,j),c=vertex(i,j+1),e=vertex(i+1,j+1)
     gl=Math.min(gl,b-a,e-c);gh=Math.max(gh,b-a,e-c)
     vl=Math.min(vl,c-a,e-b);vh=Math.max(vh,c-a,e-b)
     G=Math.max(G,Math.hypot(b-a,c-a),Math.hypot(e-c,e-b))
    }
   // The gradient of a finite height difference lies in the difference
   // of these gradient ranges. Use only a strict failure, never a permit.
   const target=.09+r*Math.hypot(gh-gl,vh-vl)+errors.witness
   const denied=dirs.some(([a,b])=>Math.abs(y(x+a,z+b)-h)>target)
   item={h,r,e:r*Math.hypot(G,1),denied,x,z,d}
   if(cacheCell.size<200000)cacheCell.set(key,item)
   return item
 }
 const endpoint=service.berths.at(-1).sM
 const cases=[]
 for(const [index,edge] of edges.entries()){
   const e=raw[index]
   assert(!e.bankDeg&&!e.undulationM&&e.id===edge.id)
   const control=e.points.map(a=>new V(...a))
   const ds=control.slice(1).map((b,i)=>b.clone().sub(control[i]).multiplyScalar(3))
   const speedMin=Math.min(...ds.map(a=>a.x)),speedMax=Math.max(...ds.map(a=>a.length()))
   assert(speedMin>0)
   // Because all derivative control vectors point towards +X, |f.y| < .228.
   // At the lip the full axis remains between the ends of its 2.36 m box.
   const slopeBound=Math.max(...ds.map(v=>Math.abs(v.y/v.x)))
   assert(slopeBound<.228)
   const tMax=testPlane/1.35
   assert(.18*(1-tMax)+1.36*tMax+.228*(.897+.545+.20+.015)<1.18)
   assert(.999*(1-tMax)-.86*tMax+Math.sqrt(1-.228**2)*(.897+.545)>1.042)
   const second=2*Math.max(ds[0].distanceTo(ds[1]),ds[1].distanceTo(ds[2]))
   const P=speedMax/speedMin+1e-7,F=second/(speedMin*speedMin)+1e-7
   const R=F*P,U=F+R
   const bounds={speedMin,speedMax,second,slopeBound,P,F,R,U}
   const local=service.order.find(m=>m.s0<edge.s1-1e-5&&m.s1>edge.s0+1e-5)
   const lo=Math.max(edge.s0,local.s0+3.6+4.65)
   const hi=Math.min(edge.s1,local.s1-1.70,endpoint-4.65)
   if(lo>=hi)continue
   const row={index,lo,hi,bounds,checks:0,excluded:{reach:0,rise:0,lip:0,bed:0},leaves:0,first:[],maxDepth:0}
   cases.push(row)
   const pose=(s,ds)=>{
     const f=railFrame(edge.at(s-edge.s0))
     assert(f.bankRad===0)
     return {s,ds,...f,span:(P+2.02*R+.5*U)*ds,lat:(P+maxRadius*R)*ds,
       vert:(P+maxRadius*U)*ds,minush:null,plush:null}
   }
   // Domain in s by ground (x,z). Bounds get tighter under subdivision.
   function search(m,g,depth){
     row.checks++
     row.maxDepth=Math.max(row.maxDepth,depth)
     if(g.denied){row.excluded.rise++;return}
     const x=g.x-m.p.x,z=g.z-m.p.z,h=g.h-m.p.y
     const lat=x*m.right.x+z*m.right.z
     const upper=Math.min(3.38,Math.abs(lat)+m.lat+g.r+errors.position)
     if(upper<1.35){row.excluded.bed++;return}
     const u=x*m.u.x+h*m.u.y+z*m.u.z
     if(u+m.vert+g.e+errors.witness<datumNeeded(upper)){row.excluded.lip++;return}
     const side=lat<0?-2.02:2.02
     const dist=Math.hypot(x-side*m.right.x-.5*m.u.x,h-.5*m.u.y,z-side*m.right.z-.5*m.u.z)
     if(dist>1.36+g.e+m.span+errors.position){row.excluded.reach++;return}
     if(g.d<=1/8192&&m.ds<.000125){
       row.leaves++
       if(row.first.length<2)row.first.push([m.s,g.x,g.h,g.z,m.ds,g.d,u,dist,upper])
       return
     }
     if(m.vert>g.e&&m.ds>=.000125||g.d<=1/8192){
       const hd=m.ds/2
       m.minush??=pose(m.s-hd,hd)
       m.plush??=pose(m.s+hd,hd)
       search(m.minush,g,depth+1)
       search(m.plush,g,depth+1)
     }else{
       const d=g.d/2
       for(const a of [-d,d])for(const b of [-d,d])search(m,cell(g.x+a,g.z+b,d),depth+1)
     }
   }
   const n=Math.ceil((hi-lo)/.50),ds2=(hi-lo)/n/2
   for(let i=0;i<n;i++){
     const m=pose(lo+(2*i+1)*ds2,ds2)
     const width=maxRadius+P*ds2+errors.position
     for(let x=Math.floor(m.p.x-width);x<=Math.floor(m.p.x+width);x++)
       for(let z=Math.floor(m.p.z-width);z<=Math.floor(m.p.z+width);z++)
        search(m,cell(x+.5,z+.5,.5),0)
   }
   console.log(index,lo,hi,row.checks,row.leaves,row.excluded,row.first)
   if(row.leaves>20000)throw Error('unresolved region')
 }
 const all={testPlane,clearance,vertical,errors,minimumDatum:datumNeeded(3.38),centerDatum:datumNeeded(2.23),maxRadius,cases}
 console.log('Done',cacheCell.size,cases.reduce((n,r)=>n+r.leaves,0))
 summary.push(all)
 }
 write(out+'.json',JSON.stringify(summary,null,2)+'\n',{flag:'wx'})
},'field')
