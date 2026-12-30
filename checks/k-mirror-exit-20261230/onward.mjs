 // The only placement is an L0 selection in the stock diagnostic map.
 const d=canvas.dataset,station="m02.mirror-lake.north-bank"
 const widget=()=>nodes.find(b=>b.id==="m02-rail-controls"&&!b.hidden)
 const ctl=k=>widget()&&nodes.find(b=>b.parent===widget()&&b.dataset?.m02===k)
 const ready=k=>!!(ctl(k)&&!ctl(k).disabled&&!ctl(k).hidden)
 const rows=()=>JSON.parse(d.m02DualTrains),car=()=>rows()[0]
 const aim=[39.83602114307482,-62.48054025437974]
 const peer=()=>{const y=JSON.parse(d.m02UnifiedYard);return [rows().slice(1),y.mine,y.passenger]}
 const peerPin=sha(JSON.stringify(peer()))
 const original=car()[0],v3=p=>[p.x,p.y,p.z],n=()=>canvas.__p0SealedRead().steps
 const note=(...a)=>append(local("inputs.jsonl"),JSON.stringify([n(),...a])+"\n")
 const click=k=>{assert(ready(k)&&typeof ctl(k).onclick==="function",k);note("click",k);ctl(k).click()}
 let pointer=3
 const hold=down=>{
  assert(ready("back"))
  const b=ctl("back")
  if(down)pointer++
  note(down?"down":"up","back",pointer)
  b[down?"onpointerdown":"onpointerup"]({button:0,pointerId:pointer,pointerType:"touch",isPrimary:true,preventDefault(){}})
  if(!down)b.releasePointerCapture(pointer)
 }
 const inspectShell=()=>{
   const found=[],p=d.m02Cart.split(",").map(Number)
   phys.world.intersectionsWithPoint({x:p[0],y:p[1]+.63,z:p[2]},q=>{
    if(!q.isValid()||!q.isEnabled()||q.isSensor()||q.parent()||q.shapeType()!==1)return true
    const h=q.halfExtents(),c=q.translation()
    if(Math.abs(h.x-1.2)+Math.abs(h.y-.36)+Math.abs(h.z-.65)>.0001)return true
    if(Math.hypot(c.x-p[0],c.y-p[1]-.63,c.z-p[2])<.20)found.push(q)
    return true
   })
   assert.equal(found.length,1);return found[0]
 }
 let shell=null,leg="start"
 const sample=()=>{
  const a=canvas.__p0SealedRead(),g=canvas.__p0Guard53(),sol=canvas.__p0SolverRead(),y=JSON.parse(d.m02UnifiedYard)
  const owner=d.m02DualActive===original,meta=owner?JSON.parse(ctl("call")?.dataset.motion??"null"):null
  const m=owner?nodes.find(b=>b.parent===widget()&&b.dataset?.m02SpeedPanel==="1"&&!b.hidden)?.dataset:null
  const r={n:a.steps,leg,p:game.p.toArray(),layer:world.layer(game.p),g:phys.grounded,cap:phys.capsule.isEnabled(),air:game.air,wet:game.swim,wall:!!phys.wall,hp:game.health,
   actor:[rail.calling(),rail.busy(),rail.mounted()],phase:owner?d.m02RidePhase:null,station:owner?d.m02Station:null,active:d.m02DualActive,
   car:car(),motion:meta,gear:m?+m.gear:null,cmd:m?.command??null,rev:owner?+d.m02RideRevision:null,
   rail:owner?d.m02Cart.split(",").map(Number):null,body:shell?[shell.handle/Number.MIN_VALUE,...v3(shell.translation())]:null,
   buttons:["call","board","back","brake","exit"].filter(ready),output:widget()?.querySelector("output").textContent??"",
   blocker:owner?d.m02Blocker??"":"",target:owner?d.m02Target??"":"",stick:[io.read().stickX,io.read().stickY],
   peer:sha(JSON.stringify(peer())).slice(0,16),guard:[g.owned,g.vehicles,g.lifts,g.fallbacks,a.active,...a.buffers],
   closed:[y.receiver.closed,y.receiver.bufferEnabled,y.receiver.bufferSolid,!y.receiver.authority,!y.routeGrant,!y.receiver.donorMounted],
   solve:[sol.steps,sol.restored,sol.bypass]}
  assert(!a.fallback&&!g.fallbacks&&g.owned===7784&&g.vehicles===5&&g.lifts===2&&a.buffers.length===2&&a.buffers.every(Boolean))
  assert(r.closed.every(Boolean)&&!sol.bypass&&sol.steps===a.steps&&sol.restored===sol.steps)
  assert(sha(JSON.stringify(peer()))===peerPin&&car()[0]===original&&r.hp===100&&!r.blocker)
  if(shell)assert(shell.isValid()&&shell.isEnabled()&&!shell.isSensor()&&phys.world.getCollider(shell.handle)===shell)
  return r
 }
 const step=(k=1)=>{for(let i=0;i<k;i++){tick();append(local("steps.jsonl"),JSON.stringify(sample())+"\n")}}
 const stage=id=>{
  const r=sample();leg=id
  const x={...r,id,block:runState().block,canStand:r.cap&&phys.canStand(game.p),footDry:!waters.sample(game.p,game.time,.04)}
  append(local("events.jsonl"),JSON.stringify(x)+"\n")
  console.log(id,r.n,JSON.stringify([r.car.slice(1,3),r.p,r.output,r.buttons,r.phase,r.motion]))
 }
 const until=(f,limit)=>{for(let i=0;i<limit&&!f();i++)step();if(!f())stage("bound-"+leg);assert(f(),leg)}
 const foot=()=>!game.air&&!game.swim&&phys.grounded&&phys.capsule.isEnabled()&&!rail.busy()&&!rail.mounted()&&!runState().block&&phys.canStand(game.p)
 const approach=(x,z,max=200)=>{
  assert(foot())
  const dist=()=>Math.hypot(x-game.p.x,z-game.p.z)
  let held=false
  for(let i=0;i<max&&dist()>.095;i++){
   const a=Math.min(1,Math.max(.4,dist()*1.45))/dist(),u=(x-game.p.x)*a,v=(game.p.z-z)*a,type=held?"pointermove":"pointerdown"
   note(type,"stick",u,v);io.stick(u,v,type);held=true;step()
   if(phys.wall)break
  }
  if(held){note("pointerup","stick",0,0);io.stick(0,0,"pointerup")}
  step(14)
 }
 flush("start.json",{start,open,bodySha:sha(body),aim,station,trains:rows(),peer:peer(),peerPin})
 stage("spawn")
 el("map").click()
 assert(dialog.open&&el("title").textContent.startsWith("自由传送"))
 el("layerNav").children.find(b=>b.dataset.layer==="L0").click()
 const panel=el("journey").children.find(p=>p.id==="mapPanel")
 const chart=el("journey").children.find(p=>p.id==="atlas")
 const go=panel.children.find(p=>p.id==="destinations").children.find(b=>b.id==="ws-land")
 assert(go.disabled)
 note("map","L0",...aim);chart.selectPoint(...aim)
 assert(!go.disabled&&go.textContent.startsWith("传送至 L0"))
 go.click()
 assert(!dialog.open&&n()===start.steps+1)
 stage("land");step(32);stage("approach")
 if(!ready("call")){approach(...aim);stage("closer")}
 assert(ready("call")&&ctl("call").textContent==="召唤矿车"&&foot())
 shell=inspectShell()
 stage("call");click("call");step()
 assert(rail.calling()&&!rail.mounted())
 until(()=>ready("board")&&!rail.calling(),2160)
 stage("board")
 assert(d.m02Station===station&&car()[2]===0&&foot())
 click("board");until(()=>rail.mounted(),55);step(5);stage("reverse")
 hold(true);until(()=>car()[2]<-1.15,190);hold(false);step(3);stage("moving-exit")
 assert(rail.mounted()&&car()[2]<-1&&ready("exit"))
 click("exit");step(6);stage("refusal")
 assert(rail.mounted()&&car()[2]<0&&!phys.capsule.isEnabled()&&widget().querySelector("output").textContent.includes("停稳再下车"))
 until(()=>car()[2]===0,120);step(9);stage("restart")
 assert(rail.mounted()&&!phys.capsule.isEnabled()&&car()[1]>83)
 const {railCartPreset:c}=await mod("cartography/rail-cart")
 const stop=()=>{
  let [,s,v]=car();v=Math.abs(v)
  for(let i=1;i<=150&&v>0;i++){
   const drag=c.dragBaseMps2+c.dragSpeedFactor*v
   v=Math.max(0,v-(drag+c.brakeMps2*Math.min(1,i/60/c.brakeRampS))/60)
   s-=v/60
  }
  return s
 }
 hold(true);until(()=>stop()<=80.075,400);hold(false);step()
 stage("brake");assert(car()[2]<-1);click("brake")
 until(()=>car()[2]===0,120);step(15);stage("safe-request")
 assert(ready("exit")&&rail.mounted()&&car()[1]>=78.32&&car()[1]<=81.04)
 click("exit");step(2);stage("exit")
 until(()=>!rail.busy(),88);step(20);stage("walk")
 assert(foot()&&ready("board")&&!d.m02Station)
 const [x,,z]=game.p.toArray()
 approach(x+2.99,z-.354);stage("return")
 assert(foot()&&!ready("board")&&Math.hypot(x-game.p.x,z-game.p.z)>2.4)
 approach(x,z);stage("reboard")
 assert(foot()&&ready("board"))
 click("board");until(()=>rail.mounted(),86);step(10);stage("reboarded")
 assert(car()[2]===0&&rail.mounted()&&ready("exit"))
 click("exit");until(()=>!rail.busy(),86);step(24);stage("free")
 assert(foot()&&ready("board"))
}
await withHost(null,null,run,'tour')
