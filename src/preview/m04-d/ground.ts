import * as T from "three"
import type { Glyph, XZ } from "./plan"
import { Ink, P } from "./art"

export type Ground=(x:number,z:number)=>number
const tau=2*Math.PI

// Clip every inlay at the original terrain's unit grid and anti-diagonal.
// Every resulting triangle is co-planar with its one supporting terrain face.
function sections(vertices:XZ[]){
  let polygons=[vertices]
  for(const coord of [(p:XZ)=>p[0],(p:XZ)=>p[1],(p:XZ)=>p[0]+p[1]]){
    const list=vertices.map(coord)
    for(let n=Math.floor(Math.min(...list))+1;n<Math.max(...list)-1e-8;n++){
      const next:XZ[][]=[]
      for(const polygon of polygons){
        const lo:XZ[]=[],hi:XZ[]=[]
        for(let i=0;i<polygon.length;i++){
          const a=polygon[i],b=polygon[(i+1)%polygon.length]
          const da=coord(a)-n,db=coord(b)-n
          if(da<1e-8)lo.push(a)
          if(da> -1e-8)hi.push(a)
          if(da*db<0&&Math.min(Math.abs(da),Math.abs(db))>1e-8){
            const t=da/(da-db)
            const c:XZ=[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]
            lo.push(c);hi.push(c)
          }
        }
        if(lo.length>=3)next.push(lo)
        if(hi.length>=3)next.push(hi)
      }
      polygons=next
    }
  }
  return polygons
}

export function motif(a:Ink,x:number,z:number,angle:number,s:number,floor:Ground){
  const c=Math.cos(angle)*s,d=Math.sin(angle)*s
  const at=([u,v]:XZ):XZ=>[x+u*c-v*d,z+u*d+v*c]
  const drape=([x,z]:XZ,h:number)=>new T.Vector3(x,floor(x,z)+h,z)
  function plate(points:XZ[],h:number,paint:number,shine=0,edge=false){
    const path=points.map(at)
    for(const poly of sections(path)){
      const v=poly.map(p=>drape(p,h))
      for(let i=2;i<v.length;i++){
        const u=v[0],m=v[i-1],r=v[i]
        const area=(u.x-m.x)*(r.z-m.z)-(u.z-m.z)*(r.x-m.x)
        if(Math.abs(area)>1e-8)a.tri(u,m,r,paint,shine)
      }
    }
    if(edge){
      for(let i=0;i<path.length;i++){
        const p=path[i],q=path[(i+1)%path.length]
        const ts=[0,1]
        for(const [lo,hi] of [[p[0],q[0]],[p[1],q[1]],[p[0]+p[1],q[0]+q[1]]]){
          for(let n=Math.floor(Math.min(lo,hi))+1;n<Math.max(lo,hi);n++)ts.push((n-lo)/(hi-lo))
        }
        ts.sort((a,b)=>a-b)
        const point=(t:number):XZ=>[p[0]+t*(q[0]-p[0]),p[1]+t*(q[1]-p[1])]
        for(let k=1;k<ts.length;k++)if(ts[k]-ts[k-1]>1e-6){
          const u=point(ts[k-1]),v=point(ts[k])
          a.quad(drape(u,-.009),drape(v,-.009),drape(v,h),drape(u,h),P.iron)
        }
      }
    }
  }
  function petal(x:number,z:number,dx:number,dz:number,w:number,h:number,shade:number,lit=.23){
    const k=w/Math.hypot(dx,dz)
    plate([[x,z],[x+dx*.4+dz*k,z+dz*.4-dx*k],[x+dx,z+dz],
      [x+dx*.49-dz*k,z+dz*.49+dx*k]],h,shade,lit)
  }
  return {plate,petal}
}

export function etch(a:Ink,x:number,z:number,kind:Glyph,floor:Ground){
  const {plate,petal}=motif(a,x,z,kind==='eye'?.152:-.3,kind==='eye'?1.13:1,floor)
  const radial=(r:number,i:number):XZ=>[r*Math.cos(i*tau/12),r*Math.sin(i*tau/12)]
  const loop=(radius:number)=>Array.from({length:12},(_,i)=>radial(radius,i))
  plate(loop(.562),.018,P.stone,0,true)
  plate(loop(.49),.021,P.indigo)
  for(let i=0;i<12;i++){
    if(i%3===0)continue
    plate([radial(.42,i),radial(.451,i),radial(.451,i+1),radial(.42,i+1)],
      .027,i%2===0?P.brass:P.enamel,.31)
  }
  if(kind==='feather'){
    petal(-.18,-.27,.37,.58,.036,.03,P.gold,.5)
    for(let j=0;j<3;j++){
      petal(-.116+j*.074,-.18+j*.12,-.089,.17,.04,.026,P.ivory)
      petal(-.116+j*.074,-.18+j*.12,.183,.018,.05,.026,P.scarlet)
    }
  }else if(kind==='fan'){
    for(let j=-2;j<=2;j++)petal(j*.02,.2,.4*Math.sin(j*.61),-.49*Math.cos(j*.61),.056,.026,j%2===0?P.ivory:P.enamel)
    petal(-.134,.226,.268,0,.042,.03,P.brass)
  }else{
    for(const side of [-1,1]){
      petal(0,0,side*.36,-.163,.073,.027,P.mint)
      petal(0,.013,side*.312,.008,.048,.029,P.enamel)
      petal(0,.031,side*.124,.253,.034,.03,P.scarlet)
    }
    if(kind==='eye')petal(0,-.208,0,.292,.081,.034,P.ivory,.95)
    else petal(0,-.16,0,.224,.048,.033,P.gold)
  }
}

export function fleck(a:Ink,x:number,z:number,degrees:number,i:number,floor:Ground){
  const {plate,petal}=motif(a,x,z,degrees*Math.PI/180,.74+.16*((i*7)%4),floor)
  const color=i<5?P.gold:i<14?P.silk:P.mint
  plate([[-.158,-.037],[-.09,-.184],[.062,-.205],[.125,-.043],
    [.106,.131],[-.051,.189],[-.133,.119]],.013,i%2===0?P.stone:P.moss,0,true)
  petal(-.09,.077,.156,-.212,.048,.02,color,.5)
  petal(.046,.1,.025,-.091,.021,.02,P.ivory,.2)
  petal(-.249,-.12,-.127,.112,.051,.011,color,.24)
  if(i%3!==0)petal(-.206,-.156,-.067,-.165,.043,.011,P.pear)
}
