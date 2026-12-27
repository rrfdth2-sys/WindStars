// Use the existing 55 transfer and normal walking inputs. All distances are observations.
import assert from 'node:assert/strict'
export function explore({r,d,p,game,phys,world,frame,stats,tick,btn,custom,s,v,others,trains,put}){
 const from=stats.ticks,rail=s(),rev=+d.m02RideRevision,rows=[],call=custom('call'),trial=custom('trial')
 assert(r.mounted()&&rev===1&&!r.calling()&&call.hidden&&trial.hidden&&v()===0&&!btn('exit').hidden)
 const step=(direction)=>{
   const before=p.clone()
   if(direction)tick(1,direction);else tick()
   assert(p.distanceTo(before)<.14&&s()===rail&&v()===0&&!r.calling())
   assert.deepEqual(trains().slice(1),others)
   assert(phys.chunks.size===9&&!phys.railWindow&&game.health===100)
   const onFoot=!r.busy()
   if(onFoot)assert(phys.grounded&&!game.air&&phys.capsule.isEnabled()&&world.layer(p)==='L0'&&!world.inside(p))
   assert(trial.hidden&&call.hidden)
   rows.push([stats.ticks,s(),v(),d.m02RidePhase,+d.m02RideRevision,+phys.capsule.isEnabled(),+phys.grounded,+r.busy(),+r.mounted(),+(d.m02CanBoard==='true'),...p.toArray()])
 }
 for(let i=0;i<12;i++){step();assert(r.mounted()&&+d.m02RideRevision===rev)}
 call.onclick();assert(!r.calling()&&r.mounted())
 const leave=stats.ticks
 btn('exit').click()
 for(let i=1;i<=62;i++){
   step()
   if(i<62)assert(r.busy()&&!r.mounted()&&!phys.capsule.isEnabled())
 }
 assert(!r.busy()&&+d.m02RideRevision===rev+1&&phys.grounded&&phys.capsule.isEnabled())
 const landed=stats.ticks,landing=p.clone(),loc=world.locate(p,0)
 assert(loc.region==='windstars.base.site.mirror'&&loc.layer==='L0'&&world.restore(loc).distanceTo(p)<.045)
 for(let i=0;i<12;i++)step()
 const away=frame(rail).right.clone().negate().multiplyScalar(.6)
 const gap=()=>landing.clone().sub(p).setY(0).length()
 for(let i=0;gap()<2.95;i++){assert(i<170);step(away.clone())}
 for(let i=0;i<20;i++)step()
 const horizontal=gap(),far=stats.ticks,space=p.distanceTo(landing)
 assert(horizontal>=2.95&&!r.board()&&!r.busy()&&d.m02CanBoard!=='true')
 call.onclick();trial.onclick({isTrusted:true});assert(!r.calling()&&!r.busy())
 for(let i=0;i<210&&gap()>=.04;i++){
   const aim=landing.clone().sub(p).setY(0).normalize().multiplyScalar(Math.max(.14,Math.min(.62,gap()*.83)))
   step(aim)
 }
 for(let i=0;i<22;i++)step()
 const miss=p.distanceTo(landing),back=stats.ticks
 assert(miss<.18&&d.m02CanBoard==='true'&&!btn('board').hidden)
 btn('board').click()
 for(let i=1;i<=62;i++){
   step()
   if(i<62)assert(r.busy()&&!r.mounted()&&!phys.capsule.isEnabled())
 }
 assert(r.mounted()&&+d.m02RideRevision===rev+2&&!phys.capsule.isEnabled())
 const seated=stats.ticks
 for(let i=0;i<6;i++)step()
 assert(r.mounted()&&v()===0&&!r.calling())
 const summary={from,rail,leave,landed,layer:loc.layer,region:loc.region,horizontal,space,far,miss,back,seated,end:stats.ticks,
    walking:rows.filter(x=>x[5]).length,observations:rows.length,noAutoExit:leave-from,farDenied:true,stationary:true}
 put('explore.local.json',JSON.stringify(rows))
 put('walk.json',JSON.stringify(summary))
 console.log('explored',summary)
 return summary
}
