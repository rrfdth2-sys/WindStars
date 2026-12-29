// Keep the original disabled pointer on the dispatch control as a second finger walks.
import {setTimeout as poll} from 'node:timers/promises'
import assert from 'node:assert/strict'
export default async function run(a,[label]){
 const {rail,point,seen,mark,hold,next,send,end,snap,enabled}=a
 const waitFor=async(pred,n,label)=>{
  const start=seen().n,at=Date.now()
  for(;;){
   const q=seen()
   if(!q.fixedHigh||q.doc!==2||!q.active||q.n-start>n||Date.now()-at>120000||q.broken?.some(k=>k!=='settings'||q.offline))throw Error('check '+label)
   if(pred(q))return q
   await poll(27)
  }
 }
 const advance=n=>{const start=seen().n;return waitFor(q=>q.n-start>=n,n+52,'paced touch')}
 const r=seen()
 assert(r.dir===-1&&r.active&&r.ground&&!r.call&&!r.busy&&r.railText==='等候站稳'&&r.guide.includes('站台中部'))
 assert(!enabled(r.rail,'call')&&r.v===0)
 const p=await point(rail('call'),false),s=await point('#stick')
 assert(p.disabled&&p.hit&&s.hit)
 const stale={x:p.x,y:p.y,id:next()},joystick=next()
 const target=[-94.56,-194.12],gap=q=>Math.hypot(q.p[0]-target[0],q.p[2]-target[1])
 try{
  hold(stale.id)
  await send('touchStart',[stale]);await advance(6);snap(label+'-held')
  let prior
  for(;;){
   const q=seen(),d=gap(q)
   assert(q.n-r.n<192&&!q.busy&&!q.call&&q.v===0&&q.s===r.s)
   if(d<.19)break
   const radius=.355*Math.min(.62,.215+.55*d)
   const finger={x:s.x+s.w*radius*(target[0]-q.p[0])/d,y:s.y+s.h*radius*(target[1]-q.p[2])/d,id:joystick}
   await send(prior?'touchMove':'touchStart',[stale,finger])
   prior=finger;mark('move',{label,pt:finger,from:q.n,stale})
   await waitFor(o=>o.n>q.n,42,'two fingers')
  }
  // Center the stick under the still-held finger, then lift both.
  await send('touchMove',[stale,{x:s.x,y:s.y,id:joystick}])
  await advance(24);snap(label+'-centered')
  assert(!seen().call&&!enabled(seen().rail,'call')&&!seen().guide.includes('站台中部')&&seen().railText==='等候站稳')
 }finally{await end()}
 await waitFor(q=>q.railText==='原地换向'&&enabled(q.rail,'call'),70,'show turnaround');await advance(12);snap(label+'-released')
 const q=seen()
 assert(q.dir===r.dir&&q.v===0&&q.s===r.s&&!q.call&&enabled(q.rail,'call')&&q.ground&&!q.busy)
}
