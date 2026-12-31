 const coach876=()=>j('m02Coach')
 const panel876=()=>nodes.findLast(b=>b.id==='m02-unified-yard-controls'&&!b.hidden&&!b.inert)
 const yard876=k=>{
  const panel=panel876()
  if(!panel)return
  return nodes.findLast(b=>b.dataset?.yard===k&&(b.parent===panel||b.parent?.parent===panel)&&!b.hidden)
 }
 const yLive876=k=>{const b=yard876(k);return !!(b&&!b.disabled&&typeof b.onclick==='function')}
 const options876=()=>['passenger','deploy','sit','depart','return','stand','retract','stop'].filter(yLive876)
 const static876=()=>sha(JSON.stringify(trains().slice(0,2)))
 const compact876=k=>k?{phase:k.phase,berth:k.berth,seat:k.seat.phase,revision:k.seat.revision,cap:k.seat.capsule,
  id:k.id,handles:k.handles.map(pack),same:k.same,v:k.v,s:k.s,brake:k.brake,total:k.travel.totalM,body:v3(k.body),
  deck:k.deck,floor:k.coachFloor,door:k.door,fixed:k.fixed,lock:k.lock,legs:k.legs,
  hold:k.hold,blocked:k.blocked,permitted:k.permitted,point:k.point,donor:k.donor,receiver:k.receiver,
  mine:v3(k.mine),shaft:k.shaft,queued:k.queued,charge:k.charge,peakGap:k.peakGap,
  ...(k.door?{edge:k.edge,sill:k.sill,stand:k.stand,foot:k.foot}:{})}:null
 let tracked876,parked876
 const proof876=(r,a)=>{
   const k=coach876(),source=j('m02TideShaft')
   assert(source.noPublicRouting&&source.closedPort==='m02.ridge-link.run.end'&&source.externalCap?.id==='m02.ridge-link.saddle.limit')
   const peers=static876();firstPeer??=peers
   assert(firstPeer===peers&&a.buffers.every(Boolean))
   if(r){
    assert(!tracked876&&!k&&r.receiver.closed&&r.receiver.bufferEnabled&&r.receiver.bufferSolid&&!r.receiver.authority&&!r.routeGrant&&!r.receiver.donorMounted)
    return
   }
   assert(k&&k.same&&!k.donor&&!k.shaft&&!k.hold&&!k.blocked)
   assert(k.phase!=='hold'&&k.id==='m02.ridge-tide.exchange.car.passenger')
   tracked876??=JSON.stringify(k.handles)
   assert(k.handles.length===5&&JSON.stringify(k.handles)===tracked876)
   parked876??=new V(...v3(k.mine))
   assert(parked876.distanceTo(new V(...v3(k.mine)))<.01)
   if(!k.receiver)assert(k.phase==='docked'&&k.legs===3&&!k.door&&k.seat.phase==='walk'&&(rail.busy()||rail.calling()||role()))
   if(k.phase==='calling')assert(k.receiver&&!k.door&&k.deck&&k.seat.phase==='walk')
   if(k.phase==='docked'||k.phase==='east')assert(k.v===0&&k.brake==='brake')
   if(['outbound','east','inbound'].includes(k.phase))assert(k.receiver&&!k.door&&k.lock&&k.point==='through'&&k.seat.phase==='seated'&&!phys.capsule.isEnabled())
   if(k.seat.phase!=='walk')assert(!rail.calling()&&rail.mounted()&&rail.busy()&&!k.seat.capsule)
 }
