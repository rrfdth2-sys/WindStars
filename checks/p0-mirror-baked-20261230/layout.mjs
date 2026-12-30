// World outline and very small non-random stencils. No tile generation.
const probe={name:'unchanged-field'}
async function select({land,mod,active,waters}){
 const {LEGACY_EDGE:edge,RENDER_EDGE:render}=await mod('cartography/exterior')
 const {bankMask}=await mod('cartography/water/bank-roots')
 assert(edge===248&&render===260&&waters.ports.length===1&&active.exteriors.length===1)
 const ring=active.exteriors[0].ring
 assert(ring.length===19&&ring.flat().every(Number.isSafeInteger))
 const {eye,prior}=JSON.parse(here('inputs.json'))
 const at=(x,z)=>[Math.floor(x/10),Math.floor(z/10)]
 const {mask}=bankMask(waters,waters.ports[0])
 const audit=([a,b])=>{
  let count=0,wet=0,plots=0,path=0,crest=0
  for(let i=0;i<10;i++)for(let j=0;j<10;j++){
    const x=a*10+i+.5,z=b*10+j+.5
    if(land.reserved(x,z)){plots++;continue}
    if(land.riverPass?.cliff(x,z)){crest++;continue}
    if(land.path(x,z)<1.4){path++;continue}
    if(land.height(x,z)<.58||Math.hypot(x-38,z-76)<15||Math.hypot(x-130,z+142)<8)continue
    count++
    if(mask.contains(x,z,land.height(x,z)))wet++
  }
  return {count,wet,plots,path,crest}
 }
 const samples=[],seen=new Set()
 for(const [x,_,z]of waters.ports[0].body.points.slice(1,5)){
  const [a,b]=at(x,z)
  for(const [u,v]of [[0,0],[-1,0],[0,1],[1,0],[0,-1]]){
   const key=[a+u,b+v]
   if(seen.has(String(key)))continue
   seen.add(String(key))
   samples.push({key,stats:audit(key)})
  }
 }
 const bank=samples.sort((a,b)=>b.stats.wet-a.stats.wet||b.stats.count-a.stats.count)[0]
 const [,x,z]=land.sites[0],town=land.sites[5]
 const plots=[[0,0],[0,10],[10,0],[-10,0],[10,10],[-10,10]].map(([i,j])=>at(town[1]+i,town[2]+j)).map(key=>({key,stats:audit(key)}))
 plots.sort((a,b)=>Math.min(b.stats.plots,b.stats.count)-Math.min(a.stats.plots,a.stats.count))
 const area={cave:at(eye[0],eye[2]),bend:at(land.trail(z),z),surface:at(x-15,z+10),plots:plots[0].key,bank:bank.key}
 const checks=Object.fromEntries(Object.entries(area).map(([k,v])=>[k,audit(v)]))
 assert.equal(new Set(Object.values(area).map(String)).size,5)
 assert(checks.bend.path>0&&checks.plots.plots>0&&checks.plots.count>0)
 for(const pair of Object.keys(prior).map(k=>k.split(',').map(Number)))assert(active.withinWorld(...pair.map(n=>n*10+5)))
 flush('layout-private.json',{area,ring,edge,render,checks,bankCells:samples.length})
 console.log('stencils only',checks,'bank stencils',samples.length,'avoided geometry')
}
await withHost(null,null,select,'field')
