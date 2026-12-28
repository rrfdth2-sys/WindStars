// Independent cold high restore, then a real request and a visible emergency stop.
assert.equal(initial.layer,'L0')
let first73,latest73
snap121=()=>{
 const [n,solver]=common72(),s=car()[1],v=car()[2],t=tide(),z=points(),l=lift()
 if(n>=24)assert(role()&&!rail.busy()&&!rail.mounted()&&phys.grounded&&!game.air&&phys.capsule.isEnabled()&&
   game.p.distanceTo(new V(...high.platform.center))<.12&&world.layer(game.p)==='L0')
 if(role()){
   const r={n,s,v,solves:solver.steps,restored:solver.restored,call:available('call'),stop:available('stop-tide'),
    gear:t.direction,arm:t.arm,reason:t.reason,fault:t.fault,calling:t.calling,age:t.age,
    selected:z.selected,locked:z.real.locked,authorized:z.authorized,occupied:z.real.occupied,grant:l?.emptyGrant??null,
    frame:control('call').textContent,body:v3(shell72.translation()),point:game.p.toArray(),foot:floor72()}
   assert(!available('board')&&!available('exit')&&!available('lift')&&!z.pending&&!z.real.moving&&
    !z.real.occupied&&z.real.proved&&z.real.locked==='main'&&z.selected==='main'&&r.gear===1)
   assert(s>=shaft.home&&s<shaft.signal&&v>=0&&v<=1.15&&r.calling===rail.calling())
   if(n<=48){assert(s===shaft.home&&!v&&!r.calling&&!r.stop);if(r.call)first73??=n}
   else{
    assert(l&&!l.rider&&l.phase==='dock'&&!l.owner&&l.side==='low'&&!l.dy&&!l.ready&&l.ports.every(Boolean))
    assert(!r.call&&r.grant===(n<=80))
    if(n<=80)assert(r.calling&&r.stop&&r.age===n-48)
    else assert(!r.stop&&r.fault==='user-stop')
   }
   if(latest73){
     const ds=s-latest73.s
     assert(ds>=0&&ds<=1.15/60+1e-7&&new V(...latest73.body).distanceTo(shell72.translation())<=ds+.0001)
   }
   latest73=r
   append(local('ticks.local.jsonl'),JSON.stringify(r)+'\n')
 }
 pace72()
}
tick(48)
assert(available('call')&&!rail.calling()&&latest73.frame==='召唤潮汐矿车')
use('call');assert(rail.calling());mark('dispatch')
tick(32)
assert(available('stop-tide')&&car()[2]>0&&car()[1]<shaft.signal)
use('stop-tide');mark('stop')
until('braked',()=>!rail.calling()&&car()[2]===0,32);mark('braked')
const hold73=car()[1]
tick(12)
assert(hold73===car()[1]&&car()[2]===0&&tide().arm==='brake'&&!rail.calling()&&!available('call'))
mark('held')
trip.first=first73;trip.home=shaft.home;trip.signal=shaft.signal;trip.layer=initial.layer
finish72()
