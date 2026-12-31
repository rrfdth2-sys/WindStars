// Only joystick input. Keep one direction per gesture to avoid stale move commands in the software compositor.
// Stop on the game's aisle floor, seat offer and safe platform. Release and check after coasting.
import assert from 'node:assert/strict'
export default async function walk(api,legs){
 const {seen,point,mark,send,next,end,advance,waitFor,snap,enabled}=api
 for(const [label,where] of legs){
  const first=seen(),k=first.coach
  assert(k.door&&k.same&&k.fixed&&!first.busy&&k.v===0&&k.brake==='brake')
  assert(['aisle','stand','foot'].includes(where))
  const f=k.foot,u=k.sill,p=k.stand,dx=u[0]-f[0],dz=u[2]-f[2]
  const ratio=((p[0]-f[0])*dx+(p[2]-f[2])*dz)/(dx*dx+dz*dz)
  const [x,z]=where==='aisle'?[f[0]+ratio*dx,f[2]+ratio*dz]:[k[where][0],k[where][2]]
  const gap=q=>Math.hypot(q.p[0]-x,q.p[2]-z)
  const permitted=q=>q.cap&&q.ground&&!q.busy&&q.coach.door&&q.coach.fixed&&q.coach.v===0&&(
   where==='stand'?q.coach.floor&&enabled(q.yard,'sit'):
   where==='foot'?q.coach.deck&&!q.coach.floor&&gap(q)<.35&&enabled(q.yard,'retract'):
     q.coach.floor&&gap(q)<.26)
  const s=await point('#stick')
  mark('goal',{label,where,x,z,from:first.p,n:first.n})
  for(let turn=0;!permitted(seen())&&turn<5;turn++){
   const from=seen(),d=gap(from)
   assert(d>.001&&from.cap&&from.ground&&!from.dialog&&!from.busy&&from.coach.door)
   const radius=.355*Math.min(.46,.185+d*.27)
   const pt={x:s.x+s.w*radius*(x-from.p[0])/d,y:s.y+s.h*radius*(z-from.p[2])/d,id:next()}
   const until=where==='stand'?.25:where==='foot'?.235:.155
   mark('push',{label,turn,n:from.n,d,pt,until})
   try{
    await send('touchStart',[pt])
    await waitFor(q=>{
     assert(q.cap&&!q.busy&&q.coach.door&&q.coach.v===0)
     const dot=(x-q.p[0])*(x-from.p[0])+(z-q.p[2])*(z-from.p[2])
     return q.n>from.n&&(gap(q)<=until||dot<=0||q.n-from.n>Math.max(58,Math.ceil(128*d)))
    },460,label,215000)
   }finally{await end()}
   await advance(18)
   const r=seen()
   mark('released',{label,turn,n:r.n,p:r.p,aimErrorM:gap(r),enabled:permitted(r),ground:r.ground,axis:r.axis})
   assert(!r.axis&&r.ground)
  }
  const r=seen()
  mark('leg',{label,start:first.n,to:r.n,p:r.p,ground:r.ground,gap:gap(r),hint:r.hint,permitted:permitted(r)})
  snap(label)
  assert(permitted(r),'walking permission unavailable: '+label)
 }
}
