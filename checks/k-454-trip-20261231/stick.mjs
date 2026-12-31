// Further touch legs use measured frame lag to start slowing before a turn.
// No clock controls, API movement commands or game-side writes.
import assert from 'node:assert/strict'
import {setTimeout as poll} from 'node:timers/promises'
export default async function straight(a,legs){
 const {seen,mark,hold,end,send,next,point,snap}=a
 async function wait(after,steps){
  const now=Date.now()
  for(;;){
   const q=seen()
   assert(!q.busy&&!q.call&&!q.dialog&&q.high&&!q.unsafe&&q.sealed&&q.closed.every(Boolean)&&q.hp===100)
   if(q.n>=after+steps)return q
   assert(Date.now()-now<170000);await poll(34)
  }
 }
 const stick=await point('#stick')
 for(let [label,x,z,tolerance=.16,mode='free',limit=780] of legs){
  const k=seen().coach
  if(x==='aisle'){
   const f=k.foot,u=k.sill,stand=k.stand,dx=u[0]-f[0],dz=u[2]-f[2]
   const scale=((stand[0]-f[0])*dx+(stand[2]-f[2])*dz)/(dx*dx+dz*dz)
   x=f[0]+scale*dx;z=f[2]+scale*dz
  }else if(typeof x==='string'){
   assert(['foot','stand','sill'].includes(x));[x,z]=[k[x][0],k[x][2]]
  }
  assert(Number.isFinite(x)&&Number.isFinite(z)&&tolerance>0&&tolerance<=.6)
  const start=seen(),dist=r=>Math.hypot(x-r.p[0],z-r.p[2]),from=start.n
  const sprint=mode==='run'&&dist(start)>7?await point('#run'):null
  mark('goal',{label,x,z,tolerance,mode,from:start.p})
  for(let turn=0;turn<7;turn++){
   const r=seen(),d=dist(r)
   if(d<=tolerance||mode==='seat'&&d<.24&&a.enabled(r.yard,'sit'))break
   const fast=sprint&&d>=6
   const max=fast?1:mode==='steady'?.69:1
   const power=fast?1:d>=3.7?max:d>=1.65?Math.min(.70,max):Math.min(.62,.133+d*.365)
   const gain=Math.min(1,Math.max(0,(power-.12)/.88)),stride=gain*(.74+.26*gain)
   const speed=(fast?8.62:stride>=.84?4.62:stride<.56?2.8:3.1)*stride
   const stop=fast?3.55:Math.max(.054,.285*speed+.035)
   const id=next(),extra=fast?[{x:sprint.x,y:sprint.y,id:next()}]:[]
   const say=async(state,type)=>{
    const g=dist(state),pt={x:stick.x+stick.w*.355*power*(x-state.p[0])/g,y:stick.y+stick.h*.355*power*(z-state.p[2])/g,id}
    hold(id);await send(type,[pt,...extra])
    mark('move',{label,from:state.n,p:state.p,d:g,pt,fast:!!fast,stop})
   }
   let best=d,good=r.n,lastAim=r
   try{
    await say(r,'touchStart')
    for(;;){
     const q=seen(),g=dist(q)
     if(q.n-from>limit+140||q.n-good>165)throw Error('stalled '+JSON.stringify([label,q.n,q.p,g]))
     if(g<best-.025){best=g;good=q.n}
     if(g<stop||g>best+.05)break
     if(q.n-lastAim.n>40&&g>stop+1.3&&Math.abs((x-lastAim.p[0])*(z-q.p[2])-(z-lastAim.p[2])*(x-q.p[0]))/(dist(lastAim)*g)>.048){
      await say(q,'touchMove');lastAim=q
     }
     await wait(q.n,4)
    }
   }finally{await end()}
   await wait(seen().n,12)
   if(!seen().ground)await wait(seen().n,18)
  }
  const q=seen()
  mark('leg',{label,start:from,to:q.n,p:q.p,gap:dist(q),ground:q.ground,hint:q.hint})
  snap(label)
  assert(q.ground&&(dist(q)<=tolerance+.105||mode==='seat'&&dist(q)<.24&&a.enabled(q.yard,'sit')),'check '+label+' '+JSON.stringify(q.p))
 }
}
