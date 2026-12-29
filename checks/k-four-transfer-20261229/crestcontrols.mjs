// Only ordinary touch controls; never assign a game value or alter the clock.
import assert from 'node:assert/strict'
export default async function controls(a,ops){
 const {seen,waitFor,mark,point,tap,send,end,hold,next,snap,advance}=a
 const healthy=q=>q.doc===2&&!q.busy&&q.cap&&!q.dialog&&q.fixedHigh&&q.v===0&&Math.abs(q.s-1.8)<.002&&q.hp===100&&!q.call
 for(const step of ops){
  const [op,power,stopAt]=step
  mark('begin-foot',{step})
  const r=seen()
  assert(healthy(r))
  if(op==='summon'||op==='descend'){
   await advance(18);const from=seen(),call=op==='summon'
   assert(from.ground&&Math.hypot(from.p[0]+86,from.p[2]+(call?87.55:84))<.45)
   const expected=call?'召回青铜矿梯':'青铜矿梯 → 矿脉下站'
   assert(from.context?.includes(expected),from.context)
   mark('prompt',{op,from:from.p,title:from.context})
   await tap('#F');await advance(330)
   const q=seen(),dy=from.p[1]-q.p[1]
   mark('dock',{op,from:from.n,after:q.p,dy,title:q.context})
   assert(healthy(q)&&q.ground&&Math.abs(dy-(call?0:18.90))<.16)
   if(call)assert(!q.context.includes('召回'))
  }else if(op==='rise'||op==='resume'){
   const up=op==='rise'
   assert(Math.abs(r.p[0]+106)<.65&&r.p[2]>-123&&r.p[2]<-119.60)
   if(up)assert(r.ground&&power>=.22&&power<=.72&&stopAt>=-120.4&&stopAt<=-119.99&&r.p[2]<stopAt-.45)
   const s=await point('#stick'),id=next()
   const t={x:s.x,y:s.y+s.h*.355*(up?power:1),id}
   const b=up?null:await point('#run')
   const extra=b?[{x:b.x,y:b.y,id:next()}]:[]
   mark('advance-foot',{op,t,extra,p:r.p,anim:r.anim,ground:r.ground})
   try{
    hold(id);await send('touchStart',[t,...extra])
    await waitFor(q=>q.p[2]>=(up?stopAt:-118),up?470:120,op)
   }finally{await end()}
   mark('released-foot',{op,p:seen().p,anim:seen().anim,ground:seen().ground})
   if(!up){
    await advance(36)
    assert(healthy(seen())&&seen().ground&&seen().p[2]>=-118&&seen().anim!=='hard')
    snap('continued')
   }
  }else if(op==='stand'){
   assert(power>=120&&power<=180)
   await advance(power)
   snap('settled-at-crest')
   mark('foot-pause',{p:seen().p,ground:seen().ground,anim:seen().anim,from:r.n})
   assert(healthy(seen()))
  }else throw Error("unrecognized control")
  assert(healthy(seen()))
  mark('done-foot',{step})
 }
}
