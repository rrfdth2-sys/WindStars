// Approach the call radius on foot. Leave during a real cold call and verify
// that returning to the same floor cannot silently restart the train.
assert.equal(initial.layer,'L0')
let revoked73=0,firstOutside=0,return73=0,rolling73=0,halt73=0,floor73
const center73=new V(...high.platform.center)
snap121=()=>{
 const [n]=common72()
 const s=car()[1],v=car()[2],dist=game.p.distanceTo(center73)
 assert(!rail.busy()&&!rail.mounted()&&!available('board')&&!available('exit')&&!available('lift'))
 assert(s>=shaft.home&&s<shaft.signal&&v>=0&&v<=1.15)
 if(n>=24){
   const foot=floor72()
   floor73??=foot[0];assert(foot[0]===floor73&&phys.grounded&&!game.air&&world.layer(game.p)==='L0')
   if(n<=104){
     assert(!rail.calling()&&!v&&s===shaft.home)
     if(dist>1.36){assert(!available('call'));firstOutside||=n}
     if(firstOutside&&available('call'))return73||=n
   }
   if(v>0)rolling73||=n
   if(role()){
    if(tide().fault){
      assert(tide().fault==='platform'&&n>104)
      revoked73||=n
      assert(!lift()?.emptyGrant)
    }
    assert(tide().direction===1&&!points().real.occupied)
   }
   if(revoked73&&!v&&!rail.calling())halt73||=n
   if(halt73)assert(!v&&!rail.calling()&&!available('call'))
   append(local('ticks.local.jsonl'),JSON.stringify({n,s,v,solves:n,restored:n,dist,active:role(),call:available('call'),
    calling:rail.calling(),fault:role()?tide().fault:null,grant:role()?lift()?.emptyGrant??null:null})+'\n')
 }
 pace72()
}
const leg73=(a,b)=>{
 key72(a,true);key72(b,true);tick(28)
 key72(a,false);key72(b,false);tick(12)
}
tick(24);assert(available('call'));mark('at-center')
leg73('KeyA','KeyW');assert(!available('call'));mark('outside')
leg73('KeyD','KeyS');assert(available('call')&&firstOutside&&return73);mark('returned')
use('call');assert(rail.calling())
leg73('KeyA','KeyW');mark('departed')
leg73('KeyD','KeyS');mark('back')
assert(rolling73&&revoked73>rolling73&&halt73>=revoked73)
assert(role()&&tide().fault==='platform'&&!rail.calling()&&!available('call')&&!car()[2])
trip.entry={firstOutside,return73,rolling73,revoked73,halt73,last:car()[1],floor73,offset:game.p.distanceTo(center73)}
trip.home=shaft.home;trip.signal=shaft.signal;trip.layer=world.layer(game.p)
finish72()
