// Use shorter finger movements on the normal stick. Wait for release and
// observe the actual on-foot stop before the next change of direction.
import assert from 'node:assert/strict'
export default async function walk(a,legs){
 const {seen,point,mark,send,next,end,advance,waitFor,snap}=a
 const legsByName={young:[-100.2,-160,.84],eaves:[-96.8,-160,.84],'fork-return':[-106,-160,1.18]}
 for(const [label] of legs){
   const [x,z,region]=legsByName[label]
   const first=seen(),s=await point('#stick')
   const dist=r=>Math.hypot(x-r.p[0],z-r.p[2])
   const inner=region*.7
   mark('goal',{label,x,z,region,mode:'one-stick-release',from:first.p})
   for(let i=0;i<5&&dist(seen())>inner;i++){
     const r=seen(),d=dist(r)
     assert(r.ground&&r.cap&&r.stick&&!r.dialog&&!r.busy&&!r.call)
     const dx=(x-r.p[0])/d,dz=(z-r.p[2])/d
     const reach=d>2?.51:d>1.1?.36:.24
     const pt={x:s.x+s.w*.355*reach*dx,y:s.y+s.h*.355*reach*dz,id:next()}
     const lead=reach>.45?.52:reach>.29?.36:.22
     mark('move',{label,from:r.n,p:r.p,d,pt,lead})
     try{
       await send('touchStart',[pt])
       await waitFor(q=>{
         if(q.busy||q.dialog||q.call||!q.cap)throw Error('not walking '+label)
         return (x-q.p[0])*dx+(z-q.p[2])*dz<lead
       },Math.round(100*d)+110,label,530000)
     }finally{await end()}
     await advance(18)
     await waitFor(q=>q.ground&&!q.axis,72,'released '+label)
     const stopped=seen()
     mark('rest',{label,n:stopped.n,p:stopped.p,gap:dist(stopped),guide:stopped.guide})
     if(dist(stopped)<region&&(
        label==='young'&&stopped.guide.includes('顺着菌群')||
        label==='eaves'&&stopped.guide.includes('回岔口')||
        label==='fork-return'&&stopped.guide.includes('已收录')
     ))break
   }
   const r=seen()
   mark('leg',{label,start:first.n,to:r.n,p:r.p,ground:r.ground,gap:dist(r),guide:r.guide})
   snap(label)
   assert(r.ground&&!r.axis&&dist(r)<region,'outside observation area '+label)
 }
}
