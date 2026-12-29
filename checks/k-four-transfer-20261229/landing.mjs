// Surface route via the existing ore hoist interaction. Require a settled
// landing before any further stick motion. Controls only, no world writes.
import assert from 'node:assert/strict'
import journey from './journey.mjs'
export default async function hoist(a){
 const {seen,mark,snap}=a
 const dry=q=>q.doc===2&&!q.busy&&q.ground&&q.cap&&!q.dialog&&q.fixedHigh&&q.v===0&&Math.abs(q.s-1.8)<.002
 const start=seen()
 assert(dry(start)&&Math.hypot(start.p[0]+86,start.p[2]+84)<.5)
 await journey(a,[['steps',16],['read','ore-on-lower'],['shot','ore-ready']])
 const lower=seen()
 assert(dry(lower)&&Math.abs(lower.p[1]-start.p[1])<.15)
 await journey(a,[['tap','#F'],['steps',320]])
 const top=seen(),rise=top.p[1]-lower.p[1]
 mark('ore-landing',{from:lower.n,to:top.n,rise,p:top.p})
 assert(dry(top)&&Math.abs(rise-18.9)<.20&&top.p[1]>8.80,'check upper landing')
 snap('ore-on-upper')
 await journey(a,[['store','ore-on-upper']])
}
