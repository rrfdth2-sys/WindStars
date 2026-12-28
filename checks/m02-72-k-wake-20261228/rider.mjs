assert.equal(initial.layer,'L-2')
let latest72=null
const rows72=[]
snap121=()=>{
 const [n,s]=common72(), l=lift(), p=game.p.toArray(), t=tide()
 assert(!rail.calling?.()&&car()[2]===0&&Math.abs(car()[1]-shaft.home)<1e-7)
 assert(!available('call')&&!available('lift'))
 if(l)assert(!l.owner&&!l.ready&&l.phase==='dock'&&l.side==='low'&&!l.movingWithPin&&!l.dy&&
    l.gate[0]&&!l.gate[1]&&l.pins[0]&&!l.pins[1]&&l.align[0]&&!l.align[1]&&!l.deckFit&&l.ports.every(Boolean))
 if(role())assert(t.arm==='brake'&&points().real.locked==='main'&&!points().real.occupied&&!points().real.moving)
 const seat=shell72?new V(-.18,.369,0).applyQuaternion(shell72.rotation()).add(shell72.translation()).distanceTo(game.p):null
 if(rail.mounted())assert(seat!==null&&seat<.0001&&rail.liveLayer()==='L-2')
 const onFoot=!rail.busy()&&phys.grounded&&!game.air
 const q={n,p,rawPhase:d.m02RidePhase,active:d.m02DualActive,mounted:rail.mounted(),busy:rail.busy(),ground:phys.grounded,
   air:game.air,cap:phys.capsule.isEnabled(),foot:onFoot?floor72():null,seat,station:role()?d.m02Station:null,
   revision:role()?+d.m02RideRevision:null,board:available('board'),exit:available('exit'),call:available('call'),lift:available('lift'),
   rider:l?.rider??null,ready:l?.ready??null,permit:l?.permit??null,owner:l?.owner??null,deck:l?.deckFit??null,
   published:liftWrites72.length,hash:l?sha(d.m02LiftRide):null,land:readout('m02ShaftDismount'),saves,
   input:lastInput[1],solves:s.steps,masked:s.masked}
 latest72=q;rows72.push(q)
 append(local('rider.local.jsonl'),JSON.stringify(q)+'\n')
 pace72()
}
const wait72=(tag,pred,limit=65)=>{until(tag,pred,limit);mark(tag)}
const checkHome72=()=>assert(role()&&d.m02Station===low.id&&available('board')&&!rail.busy()&&
 phys.capsule.isEnabled()&&phys.grounded&&phys.canStand(game.p))
const cycle72=tag=>{
 checkHome72();use('board');wait72(tag+'-ride',()=>rail.mounted())
 tick(8)
 assert(lift()?.rider&&available('exit')&&!available('board'))
 mark(tag+'-settled');use('exit')
 wait72(tag+'-landed',()=>!rail.busy()&&phys.grounded&&phys.capsule.isEnabled())
 assert(latest72.land.id===low.id&&latest72.land.capsuleEnabled)
 tick(12);checkHome72();mark(tag+'-ground')
}
tick(24);mark('start')
cycle72('first')
const from72=game.p.clone()
key72('KeyD',true);tick(8);key72('KeyD',false);tick(12)
mark('walked')
const dist72=game.p.distanceTo(from72)
assert(dist72>.06&&dist72<1.34&&phys.grounded&&phys.capsule.isEnabled())
key72('KeyA',true);tick(8);key72('KeyA',false);tick(12);mark('walked-back')
assert(game.p.distanceTo(from72)<dist72)
cycle72('second')
trip.writes=liftWrites72
trip.walkM=dist72
finish72()
