// Node-side reader for post-import controls. The browser reported navigator.onLine after
// restore. Keep this observation and its strict HOLD separately from the play checks.
import assert from 'node:assert/strict'
import {setTimeout as poll} from 'node:timers/promises'
import walk from './walk.mjs'
import stale from './stale.mjs'
export default async function route(a,steps){
 const {seen,enabled,mark,markStore,yard,rail,tap,snap,shot}=a
 const waitFor=async(pred,limit=96,label='wait')=>{
  const born=seen(),from=born.n
  let progress=from,at=Date.now()
  for(;;){
   const q=seen()
   if(q.n>progress){progress=q.n;at=Date.now()}
   if(Date.now()-at>160000||q.doc!==born.doc||q.n-from>limit||!q.fixedHigh||q.broken?.some(k=>k!=='settings'||q.offline))throw Error('guard '+label+' '+JSON.stringify([q.n,q.stage,q.p,q.seat,q.railText,q.broken]))
   if(pred(q))return q
   await poll(30)
  }
 }
 const advance=n=>{const to=seen().n+n;return waitFor(q=>q.n>=to,n+72)}
 const hold={...a,advance,waitFor}
 for(const step of steps){
  const [op,k,budget]=step
  mark('go',{step})
  if(op==='steps')await advance(k)
  else if(op==='yard'||op==='rail'){
   await tap(op==='yard'?yard(k):rail(k));await advance(6);snap(op+'-'+k)
  }else if(op==='until'){
    await waitFor(q=>enabled(q.yard,k),budget,'expect '+k);snap('enabled-'+k)
  }else if(op==='drive'&&k==='walk')await walk(hold,step.slice(2))
  else if(op==='drive'&&k==='stale')await stale(hold,step.slice(2))
  else if(op==='tap')await tap(k)
  else if(op==='store')await markStore(k)
  else if(op==='shot')await shot(k)
  else if(op==='read')snap(k)
  else throw Error('unrecognized action')
  mark('ok',{step})
 }
}
