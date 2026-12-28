// After the original low stop and walk. Only stock key, stick and enabled UI events.
assert.equal(report.ticks,452)
assert.equal(total75,totalWalk)
const stand75=()=>ground75()&&phys.capsule.isEnabled()&&!rail.busy()&&!rail.mounted()
const segments75=trip.segments=[],actions75=trip.actions=[]
const at75=(label,evt)=>{
 const n=report.ticks,p=game.p
 const hits=[]
 for(let i=0;i<phys.controller.numComputedCollisions();i++){
  const h=phys.controller.computedCollision(i)
  if(h&&h.collider)hits.push([pack(h.collider.handle),v3(h.normal1),v3(h.witness1)])
 }
 const s={n,label,evt,p:point75(),layer:world.layer(p),walk:total75,near:world.interact(p)?.prompt??null,nav:stand75()&&!ore75.moving?route73():[],hits,ground:ground75(),wall:phys.wall,call:available('call'),board:available('board'),role:role(),gap:lastRow75.gap}
 console.log('record',JSON.stringify(s))
 segments75.push(s);flush('at.local.json',s);saveRaw()
}
at75('access','arrival')
let stuck75=false
snap121=()=>{
 if(game.climb||game.swim||game.fly||game.glide||game.health!==100)flush('avatar-fault.local.json',{p:point75(),n:report.ticks,climb:game.climb,swim:game.swim,fly:game.fly,glide:game.glide,hp:game.health})
 const [n]=common72()
 sample75()
 assert(!rail.busy()&&!rail.mounted()&&phys.capsule.isEnabled()&&!available('lift'))
 if(!turn75)assert(!rail.calling())
 if(!dispatch75&&turn75)assert(rail.calling()===(n<turn75+23))
 if(lastRow75.ds>=.25){warnings75.push([n,'step>=0.25',lastRow75.ds]);stuck75=true}
 if(air75>=35||game.p.y< -27||lastRow75.water||lastRow75.overlap!==null)stuck75=true
 if(dispatch75){
  const s=car()[1],v=car()[2],z=points(),t=tide()
  assert(stand75()&&role()&&lastRow75.gap<=1.36&&world.layer(game.p)==='L0')
  assert(s>=shaft.home&&s<shaft.signal&&v>=0&&v<=1.15&&t.direction===1)
  assert(!z.pending&&!z.real.moving&&!z.real.occupied&&z.real.proved&&z.real.locked==='main'&&z.selected==='main')
 }
 pace72()
}
const stick75=(x,z,kind)=>{
 const u=io.read()
 assert(u.yaw===0&&u.heading===0)
 io.stick(x,-z,kind)
 append(local('stick.local.jsonl'),JSON.stringify([report.ticks,x,-z,kind,io.read().stickX,io.read().stickY])+'\n')
}
const walk75=(label,x,z,run=true,tol=.17,limit=800)=>{
 assert(!ore75.moving&&!turn75&&!rail.calling()&&Number.isFinite(x+z)&&tol>=.05&&limit<=1500)
 let count=0,sprint=false,dist=()=>Math.hypot(x-game.p.x,z-game.p.z),best=dist(),last=0,held=false
 const start=point75()
 let reason='arrival'
 while(dist()>tol){
  if(count>=limit||count-last>=26||stuck75){reason=stuck75?'safety':'blocked';break}
  const len=dist(),fast=!!run&&len>1.65
  if(fast!==sprint){key72('ShiftLeft',fast);sprint=fast}
  const amp=Math.min(phys.wall?.40:1,Math.max(.40,len*1.45))
  stick75((x-game.p.x)*amp/len,(z-game.p.z)*amp/len,held?'pointermove':'pointerdown')
  held=true;tick();count++
  // Release at the first wall before the stock auto-climb can engage.
  if(phys.wall){reason='wall';break}
  if(dist()<best-.06){best=dist();last=count}
 }
 if(held)stick75(0,0,'pointerup')
 if(sprint)key72('ShiftLeft',false)
 if(reason!=='arrival')at75(label,reason)
 tick(12)
 if(!stand75()||dist()>tol+.38||stuck75)reason='inspect'
 at75(label,reason)
 return reason==='arrival'
}
const highReady75=()=>stand75()&&world.layer(game.p)==='L0'&&role()&&lastRow75.gap<.50&&available('call')&&!rail.calling()
const perform75=(cmd)=>{
 const [op,label,...args]=cmd;phase75=label;actions75.push([report.ticks,cmd])
 if(op==='walk'&&stuck75&&stand75()&&!lastRow75.water&&lastRow75.overlap===null&&lastRow75.ds<.01&&game.p.y>=-27)stuck75=false
 if(op==='walk')return walk75(label,...args)
 if(op==='wait'){assert(Number.isInteger(args[0])&&args[0]>0&&args[0]<=360);tick(args[0]);at75(label,'wait');return true}
 if(op==='ore'){
  if(!stand75()||ore75.moving||!ore75.aboard(game.p)||ore75.station!==0||!world.interact(game.p)?.prompt.includes('→ 银松林站'))return false
  key72('KeyF',true);key72('KeyF',false);tick()
  at75(label,'F')
  if(!ore75.moving||ore75.destination!==1||!ore75.supported(game.p))return false
  const begin=report.ticks
  while(ore75.moving&&report.ticks-begin<340){
   assert(ore75.supported(game.p)&&ore75.aboard(game.p)&&phys.support===ore75)
   tick()
  }
  tick(12);at75(label,'dock')
  return ore75.station===1&&!ore75.moving&&stand75()&&ore75.aboard(game.p)
 }
 if(op==='turn'){
  if(!highReady75()||turn75||control('call').textContent!=='原地换向')return false
  trip.highFloor=floor72();turn75=report.ticks;use('call');assert(rail.calling())
  for(let i=1;i<=23;i++){
    tick();assert(stand75()&&role()&&lastRow75.gap<=1.36&&tide().arm==='brake'&&!lift()?.emptyGrant)
    assert(available('stop-tide')===(i<23)&&available('call')===(i===23))
  }
  at75(label,'aligned')
  tick(12);at75(label,'still')
  return highReady75()&&tide().direction===1&&control('call').textContent==='召唤潮汐矿车'
 }
 if(op==='dispatch'){
  if(!highReady75()||!turn75||report.ticks-turn75<35||tide().direction!==1||control('call').textContent!=='召唤潮汐矿车')return false
  dispatch75=report.ticks;use('call');assert(rail.calling());tick(32)
  at75(label,'moving')
  assert(available('stop-tide')&&car()[2]>0&&car()[1]<shaft.signal)
  use('stop-tide');userStop75=true;until('stop',()=>!rail.calling()&&car()[2]===0,32)
  at75(label,'stopped');const held=car()[1];tick(12)
  assert(held===car()[1]&&car()[2]===0&&!rail.calling()&&tide().arm==='brake'&&!available('call'))
  at75(label,'held');return true
 }
 if(op==='look'){
  const [radius,spacing]=args
  assert(stand75()&&!turn75&&radius<=6&&spacing>=.20)
  const obs=[],walls=[]
  for(let i=0;i<72;i++){
   const d=new V(Math.cos(i*Math.PI/36),0,Math.sin(i*Math.PI/36))
   const hits=[.38,.86,1.5].map(y=>{
    const hit=w.castRayAndGetNormal(new runtime72.Ray(game.p.clone().add(new V(0,y,0)),d),radius,true,undefined,undefined,phys.capsule,undefined,c=>c.isEnabled()&&!c.isSensor())
    return hit?[hit.timeOfImpact,pack(hit.collider.handle),v3(hit.normal)]:null
   })
   if(hits.some(Boolean))walls.push([i*5,...hits])
  }
  for(let x=-radius;x<=radius;x+=spacing)for(let z=-radius;z<=radius;z+=spacing){
    const p=game.p.clone().add(new V(x,0,z))
    const hit=w.castRayAndGetNormal(new runtime72.Ray(p.clone().add(new V(0,2.5,0)),new V(0,-1,0)),5,true,undefined,undefined,phys.capsule,undefined,c=>c.isEnabled()&&!c.isSensor())
    if(hit)obs.push([p.x,p.y+2.5-hit.timeOfImpact,p.z,hit.normal.y,pack(hit.collider.handle)])
  }
  append(local('terrain.local.jsonl'),JSON.stringify({n:report.ticks,label,p:point75(),obs,walls})+'\n')
  at75(label,'look');return true
 }
 if(op==='finish'){done75=true;return true}
 return false
}
let index75=0,done75=false
const startWall75=Date.now()
while(!done75&&Date.now()-startWall75<1480000){
 const lines=here('commands.jsonl').split('\n').slice(0,-1)
 if(index75===lines.length){Atomics.wait(delay72,0,0,180);continue}
 const batch=JSON.parse(lines[index75++])
 assert(Array.isArray(batch))
 for(const cmd of batch){
  if(!perform75(cmd)){at75(cmd[1],'pause');break}
  if(done75)break
 }
 console.log('batch',index75,'done at',report.ticks)
}
trip.turn=turn75;trip.dispatch=dispatch75;trip.messages=messages;trip.airOpen=air75;trip.total=total75;trip.maxStride=stride75
trip.home=shaft.home;trip.signal=shaft.signal;trip.layer=world.layer(game.p)
finish72()
