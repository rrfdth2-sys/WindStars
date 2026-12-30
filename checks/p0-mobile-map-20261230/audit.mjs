// Count the observed dependency work in a separate process. Nothing is reused across draws.
export function audit(cpu,active){
 let services,masks,checks,total
 const diag=x=>JSON.stringify([x.atlas.id,x.atlas.revision,x.atlas.scope,x.dynamic])
 globalThis.radarArea=(e,m)=>{if(active())masks.push([e,m])}
 globalThis.radarSnapshot=(owner,val)=>{if(active())services.set(owner,[val.atlas,diag(val)])}
 globalThis.radarCheck=u=>{
  if(!active())return u.live()
  const start=cpu(),live=u.live()
  total+=cpu()-start
  checks.push([u.area,live,u.faces.length])
  return live
 }
 return {
  reset(){services=new Map();masks=[];checks=[];total=0},
  finish(info,atlases){
   const {ox,oz,zoom}=info.view,outside=new Set(),areaCount=masks.length
   let all=0,paths=0,allPaths=0,structures=0,allStructures=0
   for(const [e,m]of masks){
    if(!m)continue
    const [a,b,c,d]=m.bounds
    ++all;allPaths+=e.ways.length;allStructures+=e.structures.length
    if((c-ox)*zoom<-142||(a-ox)*zoom>142||(d-oz)*zoom<-142||(b-oz)*zoom>142){
     paths+=e.ways.length;structures+=e.structures.length;outside.add(e)
    }
   }
   const sameOwner=atlases.filter(([,,,w])=>services.has(w))
   const sameAtlas=sameOwner.filter(([k,,,w])=>services.get(w)[0]===k.atlas)
   const sameValue=sameAtlas.filter(([k,,,w])=>services.get(w)[1]===diag(k))
   return {areaCount,masked:all,off:outside.size,allPaths,paths,allStructures,structures,
    liveReads:checks.length,valid:checks.filter(([,v])=>v).length,checkCPU:Math.round(total),
    offReads:checks.filter(([e])=>outside.has(e)).length,faces:checks.reduce((s,[,v,n])=>s+(v?n:0),0),
    uiOwners:services.size,repeat:sameOwner.length,sameAtlas:sameAtlas.length,sameDynamic:sameValue.length}
  }
 }
}
