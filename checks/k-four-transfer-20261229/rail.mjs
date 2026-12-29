// Observe a single production game page. Press visible controls with Chromium touch input only.
import assert from 'node:assert/strict'
import {setTimeout as poll} from 'node:timers/promises'
export default async function tide(a,steps){
 const {seen,mark,snap,shot,markStore,tap,rail,point,next,hold,send,end,enabled}=a
 const low='m02.tide-ledge.b', high='m02.silver-ridge.a'
 const has=(q,k)=>enabled(q.rail,k)
 function matches(q,name){
  const stop=x=>q.v===0&&Math.abs(q.s-x)<.002
  const lock=x=>q.points?.proved&&q.points.locked===x&&q.points.seated===x&&!q.points.moving
  const ride=q.phase==='ride'&&q.busy&&!q.cap&&q.rider
  const walking=q.phase==='walk'&&!q.busy&&q.cap&&q.ground
  switch(name){
   case 'rise':return q.dy>0&&q.call&&!q.rider&&q.grant
   case 'high':return walking&&!q.call&&stop(131.100346)&&q.side==='high'&&lock('west')&&has(q,'board')&&q.station===high
   case 'seated':return ride&&q.station===high&&has(q,'back')
   case 'deck':return ride&&stop(36.083308)
   case 'ready':return ride&&q.side==='high'&&q.fit&&has(q,'lift')&&stop(36.083308)
   case 'down':return ride&&q.dy<0&&q.lift==='transfer'
   case 'dock':return ride&&q.lift==='dock'&&q.side==='low'&&q.permit&&q.pins[0]&&q.gate[0]&&q.aligned[0]&&stop(36.083308)
   case 'signal':return ride&&stop(2.55)&&!q.points?.occupied
   case 'main':return ride&&stop(2.55)&&lock('main')
   case 'low':return ride&&stop(1.8)&&lock('main')&&q.station===low&&q.dir===-1&&q.arm==='brake'
   case 'out':return walking&&q.station===low&&has(q,'board')&&stop(1.8)
   case 'turn':return walking&&has(q,'call')&&!q.call&&q.dir===-1&&q.railText==='原地换向'
   case 'aligned':return walking&&has(q,'call')&&!q.call&&q.dir===1&&q.railText==='召唤潮汐矿车'
   case 'called':return walking&&q.call&&q.s>1.801&&q.v>0&&has(q,'stop-tide')
   case 'stopped':return walking&&q.fault==='user-stop'&&q.v===0&&!q.call
   default:throw Error('unknown stop '+name)
  }
 }
 let intentional=false
 const through=async(goal,budget=144)=>{
  const start=seen().n
  let last=start,time=Date.now()
  for(;;){
   const q=seen()
   if(q.n>last){last=q.n;time=Date.now()}
   const safe=k=>k==='settings'&&!q.offline||k==='rail'&&intentional&&q.fault==='user-stop'
   if(q.doc!==2||!q.active||q.dialog||!q.fixedHigh||q.broken?.some(k=>!safe(k))||Date.now()-time>150000||q.n-start>budget)throw Error('stop before '+goal+' '+JSON.stringify([q.n,q.s,q.v,q.phase,q.lift,q.broken]))
   if(typeof goal==='number'?q.n>=start+goal:matches(q,goal)){
    mark('tide-arrive',{goal,start,at:q.n,station:q.station,phase:q.phase,s:q.s,v:q.v,dir:q.dir,lift:q.lift,rail:q.rail,points:q.points})
    break
   }
   await poll(60)
  }
 }
 const sub=k=>k==='main'?'#m02-rail-controls [data-m02-shaft="main"]':k==='low'?'#m02-rail-controls [data-m02-destination="m02.tide-ledge.b"]':rail(k)
 for(const step of steps){
  const [op,key,budget]=step
  mark('go',{step})
  if(op==='wait')await through(key,budget)
  else if(op==='press'){
   if(key==='stop-tide')intentional=true
   await tap(sub(key));await through(6)
  }else if(op==='ride'){
   const p=await point(rail('back'))
   const finger={x:p.x,y:p.y,id:next()}
   assert(seen().phase==='ride'&&seen().busy&&!seen().cap&&seen().rider&&!seen().v&&!seen().dy)
   try{
    hold(finger.id);await send('touchStart',[finger])
    mark('reverse-down',{target:key,finger})
    await through(key,budget)
   }finally{await end();mark('reverse-up',{target:key})}
   await through(12)
  }else if(op==='store')await markStore(key)
  else if(op==='shot')await shot(key)
  else if(op==='read')snap(key)
  else throw Error('unknown operation')
  mark('ok',{step})
 }
}
