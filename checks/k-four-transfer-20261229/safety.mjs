// Tap turn, cover a finger held across re-enabling the same button when possible,
// then use a completely fresh press to call this original wagon and brake it.
import assert from 'node:assert/strict'
import {setTimeout as poll} from 'node:timers/promises'
export default async function safety(a,steps){
 const {seen,mark,snap,markStore,tap,rail,point,next,hold,send,end,enabled}=a
 const on=(q,k)=>enabled(q.rail,k)
 const atHome=q=>q.v===0&&Math.abs(q.s-1.8)<.001&&q.arm==='brake'
 const pedestrian=q=>q.phase==='walk'&&q.active&&q.doc===2&&q.cap&&!q.busy&&q.ground&&q.fixedHigh&&!q.dialog
 const aligned=q=>atHome(q)&&!q.call&&q.dir===1&&on(q,'call')&&q.railText==='召唤潮汐矿车'
 const start=seen(),id=start.railBody
 assert(id&&pedestrian(start))
 let brake=false
 const until=async(pred,budget=120)=>{
  const born=seen().n
  let n=born,t=Date.now()
  for(;;){
   const q=seen()
   if(q.n!==n){n=q.n;t=Date.now()}
   assert(q.railBody===id&&pedestrian(q)&&q.n-born<=budget&&Date.now()-t<165000)
   assert(!q.broken?.some(k=>k==='settings'?q.offline:!(brake&&k==='rail'&&q.fault==='user-stop')))
   if(pred(q))return q
   await poll(25)
  }
 }
 const wait=delta=>{const n=seen().n;return until(q=>q.n>=n+delta,delta+80)}
 for(const step of steps){
  mark('go',{step})
  const [op,key]=step
  const q=seen()
  if(op==='turn'){
   assert(atHome(q)&&q.dir===-1&&on(q,'call')&&q.railText==='原地换向')
   snap('turn-request')
   await tap(rail('call'))
   const r=await until(x=>x.section==='turn'||aligned(x),72)
   assert(atHome(r))
   if(r.section==='turn'){
    const b=await point(rail('call'),false)
    if(b.disabled&&seen().section==='turn'){
     const old=next()
     try{
      hold(old);await send('touchStart',[{x:b.x,y:b.y,id:old}]);snap('turn-touch-held')
      await until(aligned,100);snap('positive-before-release');await wait(12)
     }finally{await end()}
    }
   }
   await wait(24)
   assert(aligned(seen()))
   snap('positive-after-release')
  }else if(op==='call'){
   assert(aligned(q))
   await tap(rail('call'))
   await until(x=>x.call&&x.s>1.801&&x.v>0&&on(x,'stop-tide'))
   snap('positive-recall')
  }else if(op==='stop'){
   assert(q.call&&q.v>0&&on(q,'stop-tide'))
   brake=true
   await tap(rail('stop-tide'))
   await until(x=>!x.call&&x.v===0&&x.fault==='user-stop',320)
   await wait(36)
   snap('positive-stopped')
  }else if(op==='wait')await wait(key)
  else if(op==='store')await markStore(key)
  else if(op==='read')snap(key)
  else throw Error('unknown action')
  mark('ok',{step})
 }
}
