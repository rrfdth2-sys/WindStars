// Existing Tide platform. No hidden clicks, save edits or injected train state.
assert.equal(initial.layer,'L-2')
assert.equal(shaft.signal,2.55)
const s73=()=>car()[1],speed73=()=>car()[2],gear73=()=>tide().direction
const at73=x=>s73()===x&&speed73()===0&&tide().arm==='brake'
const near73=()=>role()&&d.m02Station===low.id&&at73(shaft.home)
const wait73=(name,f,n=65)=>{until(name,f,n);mark(name)}
const press73=(code,down)=>{
 const key=btn(code==='KeyW'?'forward':'back')
 assert(rail.mounted()&&role()&&!widget().hidden&&key&&!key.hidden&&!key.disabled&&typeof key.onpointerdown==='function')
 key72(code,down)
}
let prev73,last73
snap121=()=>{
 const [n,solver]=common72(),s=s73(),v=speed73(),t=tide(),z=points(),l=lift()
 assert(!rail.calling()&&!available('call')&&!available('lift'))
 const r={n,s,v,solves:solver.steps,restored:solver.restored,visible:role()&&!widget().hidden,
   mounted:rail.mounted(),busy:rail.busy(),cap:phys.capsule.isEnabled(),ground:phys.grounded,board:available('board'),exit:available('exit')}
 assert(s>=shaft.home&&s<=shaft.signal&&Math.abs(v)<=1.15)
 if(role()){
  const b=control('call'),q=readout('m02TideProofs')
  assert(b?.hidden&&b.disabled)
  assert(z.real.proved&&z.real.locked==='main'&&z.real.seated==='main'&&!z.pending&&!z.real.moving&&!z.real.occupied)
  if(l)assert(l.phase==='dock'&&l.side==='low'&&!l.owner&&!l.ready&&!l.dy&&!l.deckFit&&l.gate[0]&&!l.gate[1]&&l.pins[0]&&!l.pins[1]&&l.ports.every(Boolean))
  const pos=shell72.translation(),seat=new V(-.18,.369,0).applyQuaternion(shell72.rotation()).add(pos).distanceTo(game.p)
  if(rail.mounted())assert(seat<.0001&&rail.liveLayer()==='L-2')
  if(!rail.busy()&&phys.grounded&&!game.air){assert(seat>2);floor72()}
  Object.assign(r,{phase:d.m02RidePhase,arm:t.arm,gear:t.direction,reason:t.reason,station:d.m02Station,
    lock:z.real.locked,authorized:z.authorized,occupied:z.real.occupied,heads:q.headRays,callHidden:b.hidden,callDisabled:b.disabled,
    seat,body:v3(pos),saves,mode:d.m02StopMode??null,permit:l?.permit??null,owner:l?.owner??null,layer:world.layer(game.p)})
  if(prev73?.body){
   const ds=Math.abs(s-prev73.s)
   assert(ds<=1.15/60+1e-7&&new V(...prev73.body).distanceTo(pos)<=ds+.0001)
   if(ds>1e-8)assert(q.headRays>prev73.heads)
  }
 }
 append(local('ticks.local.jsonl'),JSON.stringify(r)+'\n')
 prev73=last73=r
 pace72()
}
const board73=tag=>{
 assert(near73()&&available('board')&&!rail.busy()&&phys.grounded)
 use('board');wait73(tag+'-seated',()=>rail.mounted());tick(8)
 assert(available('exit')&&near73()&&lift()?.rider)
}
const exit73=tag=>{
 assert(near73()&&available('exit'))
 use('exit')
 wait73(tag+'-landed',()=>!rail.busy()&&phys.grounded&&phys.capsule.isEnabled())
 tick(12)
 assert(near73()&&available('board')&&readout('m02ShaftDismount').id===low.id)
 assert(copy.book.data.position.layer==='L-2')
 mark(tag+'-on-foot')
}
tick(24);mark('restored')
board73('first')
assert(gear73()===1)
press73('KeyW',true)
wait73('outbound',()=>s73()>shaft.home+.18,90)
press73('KeyW',false);press73('KeyS',true)
wait73('braked',()=>speed73()===0&&tide().arm==='brake')
assert(s73()>shaft.home+.18&&s73()<shaft.signal&&gear73()===1)
wait73('reversed',()=>gear73()===-1)
wait73('home',()=>s73()===shaft.home&&speed73()===0,210)
press73('KeyS',false);tick(12);mark('parked')
assert(near73()&&gear73()===-1)
exit73('back')
assert(gear73()===-1)
board73('again')
assert(gear73()===-1)
press73('KeyW',true);tick(8);mark('short-hold')
assert(gear73()===-1&&near73())
press73('KeyW',false);tick(6);mark('released')
assert(gear73()===-1&&near73())
press73('KeyW',true);tick(8);mark('full-minus-one')
assert(gear73()===-1&&near73())
tick();mark('ninth')
press73('KeyW',false)
assert(gear73()===1&&speed73()===0&&s73()===shaft.home)
tick(12);mark('reparked')
assert(gear73()===1&&near73())
exit73('forward')
assert(gear73()===1&&near73())
trip.home=shaft.home;trip.signal=shaft.signal;trip.layer=copy.book.data.position.layer
finish72()
