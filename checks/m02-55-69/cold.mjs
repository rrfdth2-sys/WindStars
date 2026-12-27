import assert from 'node:assert/strict'
import {host} from './coldhost.mjs'
import {readFileSync as read} from 'node:fs'
import {resolve} from 'node:path'
await host(async({stats,world,r,d,p,game,phys,tick,T,out,book})=>{
 const prior=JSON.parse(read(resolve(out,'../'+process.argv[5]+'/result.json')))
 assert.equal(prior.stats.source,stats.source)
 const site=world.identify(p),layer=world.layer(p)
 const distance=p.distanceTo(new T.Vector3(...prior.back))
 assert(distance<.045&&site==='windstars.base.site.mirror'&&layer==='L0')
 const initial=p.clone()
 const q=()=>JSON.parse(d.m02DualTrains)
 const start=q()
 for(let n=0;n<30;n++){
   tick(1,new T.Vector3(.24,0,-.32))
   assert(phys.grounded&&!r.busy()&&!game.air&&phys.capsule.isEnabled())
 }
 assert.deepEqual(q(),start)
 assert(!r.board()&&initial.distanceTo(p)>.2)
 return {site,layer,distance,initial:initial.toArray(),walk:initial.distanceTo(p),active:!!d.m02DualActive,stockAt:start[0][1],origin:prior.events[0].s}
})
