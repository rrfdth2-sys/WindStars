// Survey only. Appended to the pinned field adapter, with the original water and terrain functions.
import {writeFileSync as write} from 'node:fs'
const probe=null
await withHost(null,null,async({land,active,waters})=>{
 const d=active.districts.find(d=>d.id==="creekwind")
 const body=waters.ports.find(p=>p.body.id==="creekwind-brook").body
 assert(d&&body)
 const ways=d.ways.filter(k=>['cw-east','cw-brook-span'].includes(k.id))
 const records=[]
 const round=v=>Math.round(v*10000)/10000
 for(let x=333;x<=352;x+=.25)for(let z=64;z<=88;z+=.25){
  const h=land.height(x,z),w=waters.surface(x,z)
  records.push([x,round(h),z,w?round(w.surfaceY):null,w?round(w.depth):null,Number(land.reserved(x,z)),Number(active.withinWorld(x,z))])
 }
 write(join(process.argv[2],"bank.private.json"),JSON.stringify({title:body.title,id:body.id,ways,records}))
 console.log('site',body.id,records.length,ways.map(w=>[w.id,w.width,w.points[0],w.points.at(-1)]))
},"field")
