// Normal on-screen stick, neutral yaw after map selection and balanced drags. No avatar setters or clock manipulation.
import assert from 'node:assert/strict'
export default async function run(a,legs){
 const {seen,point,mark,send,next,hold,end,advance,waitFor,snap,enabled}=a
 for(const item of legs){
  let [label,x,z,tolerance=.10,mode='steady',limit=430]=item
  const first=seen(),k=first.coach
  assert(!first.busy&&!first.dialog&&!first.call)
  const xy=p=>[p[0],p[2]]
  if(x==='aisle'){
   const f=k.foot,u=k.sill,stand=k.stand,dx=u[0]-f[0],dz=u[2]-f[2]
   const scale=((stand[0]-f[0])*dx+(stand[2]-f[2])*dz)/(dx*dx+dz*dz)
   x=f[0]+scale*dx;z=f[2]+scale*dz
  }else if(typeof x==='string'){
   assert(['foot','edge','stand','sill'].includes(x));[x,z]=xy(k[x])
  }
  assert(Number.isFinite(x)&&Number.isFinite(z))
  const s=await point('#stick'),dist=p=>Math.hypot(p.p[0]-x,p.p[2]-z)
  let best=dist(first),good=first.n,attempt=0
  const criterion=p=>dist(p)<tolerance||(mode==='seat'&&enabled(p.yard,'sit')&&dist(p)<.25)
  mark('goal',{label,x,z,tolerance,mode,from:first.p})
  while(!criterion(seen())&&attempt++<4){
   const run=mode==='run'&&dist(seen())>5.4
   const extra=run?await point('#run'):null
   const id=next(),fast=run?[{x:extra.x,y:extra.y,id:next()}]:[]
   let prior=null
   try{
    for(;;){
     const r=seen(),d=dist(r)
     if(r.busy||r.dialog||r.call||r.n-first.n>=limit||r.n-good>100)throw Error('stalled '+label+' '+JSON.stringify([r.n,r.p,d,r.hint]))
     if(criterion(r)||run&&d<2.65)break
     if(d<best-.023){best=d;good=r.n}
     const radius=.355*Math.min(run?1:mode==='steady'||mode==='seat'?.69:1,.185+Math.max(0,.58*d))
     const pt={x:s.x+s.w*radius*(x-r.p[0])/d,y:s.y+s.h*radius*(z-r.p[2])/d,id}
     if(!prior||Math.hypot(pt.x-prior.x,pt.y-prior.y)>.32){
      const type=prior?'touchMove':'touchStart'
      hold(id);await send(type,[pt,...fast]);prior=pt
      mark('move',{label,from:r.n,p:r.p,d,pt,fast:run})
     }
     await waitFor(q=>q.n>=r.n+(d>8?12:4),72,label)
    }
   }finally{await end()}
   await advance(12)
   if(!seen().ground)await waitFor(q=>q.ground,42,'settle '+label)
   const p=seen()
   if(dist(p)<tolerance+.035&&p.ground)break
  }
  const r=seen()
  mark('leg',{label,start:first.n,to:r.n,p:r.p,ground:r.ground,gap:dist(r),hint:r.hint,run:mode==='run'})
  snap(label)
  assert(r.ground&&dist(r)<tolerance+.16,'imprecise landing '+label)
 }
}
