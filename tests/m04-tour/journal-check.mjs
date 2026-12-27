// Synthetic unit tests of the route reader and map widget, NOT traversal evidence.
import assert from "node:assert/strict"
import {withHost} from "../../tools/m04-a/native-host.mjs"
import {digest,json} from "../../tools/m04-a/pins.mjs"
import {pairedPlugins} from "../../tools/m04-ab.mjs"
import {choose} from "./journal.mjs"
const [root,atlas]=process.argv.slice(2)
assert(root&&atlas,"RECOVERY RAIL_DATA")
assert.throws(()=>pairedPlugins({WS_M04_TOUR:"1"}),/requires/)
await withHost(root,atlas,async ({mod,land,T})=>{
  const {makeTour}=await mod("preview/m04-tour/guide")
  const {mines,watch,meadow,pass,mineStops}=await mod("preview/m04-tour/paths")
  const {terrainSurface}=await mod("cartography/ravine-habitat")
  for(const [i,v] of Object.entries(watch.meadow))
    assert(Math.abs(terrainSurface(land.height,...meadow[i])-v.y)<.002)
  const p={x:0,y:18.3,z:115},view={},messages=[],seen=[]
  let layer="L0"
  const d={star:()=>false,ridge:()=>"idle"}
  const g=makeTour(()=>layer,view,d,m=>messages.push(m))
  const step=(yaw=0,ground=true)=>g.step(p,ground,yaw,false)
  const cam=new T.PerspectiveCamera(53,16/9,.07,950)
  const target=new T.Vector3(),back=new T.Vector3()
  const frame=(angle,pitch=.115,dt=1/60,playing=true)=>{
    target.set(p.x,p.y+1.46,p.z)
    cam.rotation.set(-pitch,-angle,0,"YXZ")
    cam.getWorldDirection(back).negate()
    // A short in-game boom puts even the nearby copper wall well outside a vertical view.
    cam.position.copy(target).addScaledVector(back,2.82)
    cam.lookAt(target)
    cam.updateMatrixWorld(true)
    g.observe(cam,dt,playing)
  }
  assert.equal(g.hint(p,0),"")
  const check=(id,predicate)=>{assert(predicate,id);seen.push(id)}
  const manifest=json("checks/m04-ab/manifest.json")
  check("D round trip and return order",digest(pass)===manifest.routeD)
  check("D source revision",manifest.refs.d==="683f1c690c483c527c76e582a3dc45e1e5fa5dec")
  const pick=label=>choose(g,p,label).leg
  check("camp entry",pick("03")==="mines")
  check("forward arrow follows yaw",g.hint(p,0).startsWith("↓")&&g.hint(p,Math.PI/2).startsWith("→")&&g.hint(p,Math.PI).startsWith("↑"))
  const move=(x,y,z)=>{
    const a={...p},n=Math.ceil(Math.hypot(x-a.x,y-a.y,z-a.z)/.17)||1
    for(let k=1;k<=n;k++){
      p.x=a.x+(x-a.x)*k/n;p.y=a.y+(y-a.y)*k/n;p.z=a.z+(z-a.z)*k/n
      step()
    }
  }
  for(let i=1;i<mines.length;i++){
    const [x,z]=mines[i]
    layer=i>=mineStops.deep?"L-2":i>=mineStops.gate?"L-1":"L0"
    if(i===mines.length-1)Object.assign(view,{m02DualActive:"m02.ridge-tide",m02Station:"m02.tide-ledge.b",m02CanBoard:"true"})
    const y=i<mineStops.gate?terrainSurface(land.height,x,z):i>=mineStops.deep?-25.57:-9.7
    move(x,y,z)
    const v=watch.mines[i]
    if(!v)continue
    const yaw=Math.atan2(v.look[0]-x,z-v.look[1])
    const still=(a=yaw,foot=true,pitch=.115,n=22,dt=1/60,play=true)=>{
      for(let j=0;j<n;j++){step(a,foot);frame(a,pitch,dt,play)}
    }
    const none=()=>!g.snapshot().visited.includes(v.stamp)
    layer="L0";still();check(v.stamp+" layer",none())
    layer="L-1";still(yaw,false);check(v.stamp+" grounded",none())
    move(x,y-2,z);still();check(v.stamp+" height",none())
    move(x,y,z);still(yaw+Math.PI);check(v.stamp+" heading",none())
    // A map, physics ticks, hidden frames and off-screen camera angles must not grant stamps.
    for(let n=0;n<120;n++)step(yaw)
    check(v.stamp+" no rendered frames",none())
    const panel=document.createElement("div")
    g.menu(panel,p,()=>{})
    check(v.stamp+" map alone",none())
    still(yaw,true,-1.30);check(v.stamp+" over sky",none()&&g.hint(p,yaw).includes("向下看"))
    still(yaw,true,1.37);check(v.stamp+" down at feet",none()&&g.hint(p,yaw).includes("向上看"))
    still(yaw,true,.115,35,.1,false);check(v.stamp+" paused",none())
    still(yaw,true,.115,25,NaN);check(v.stamp+" invalid dt",none())
    still(yaw,true,.115,5,2)
    g.pause()
    still(yaw,true,.115,5,2);check(v.stamp+" split by atlas",none())
    still(yaw,true,1.38,1)
    still(yaw,true,.115,5,2);check(v.stamp+" out of frame resets",none())
    still(yaw,false,.115,1)
    for(let n=0;n<31;n++){p.x+=.005;step(yaw);frame(yaw)}
    check(v.stamp+" slow drift",none())
    p.x=x;step(yaw)
    for(let n=0;n<6;n++){
      for(let j=0;j<6;j++)step(yaw)
      frame(yaw,.115,1.5)
    }
    check(v.stamp+" six dropped frames",none())
    step(yaw);frame(yaw,.115,.1)
    check(v.stamp+" seventh stable frame",!none())
    still();check(v.stamp+" hold",g.snapshot().visited.filter(s=>s===v.stamp).length===1)
  }
  check("boarding hint",g.snapshot().leg==="up"&&g.hint(p,0).includes("上车"))
  g.clear()
  check("clear retains session",!g.active()&&g.snapshot().visited.length===2)
  check("return available",pick("↩")==="return")
  check("cold join at berth",pick("04")==="up")
  const id="m02.ridge-tide.loaded"
  Object.assign(view,{m02RidePhase:"ride",m02TideShaft:JSON.stringify({id,signal:2.55,deck:36.08331,highPort:39}),
    m02LiftRide:JSON.stringify({id,side:"low",phase:"dock",permit:true,ready:true}),
    m02TideSwitch:JSON.stringify({selected:"main",real:{moving:false}}),m02Speed:"0",m02RailS:"2.55"})
  check("points advice",g.hint(p,0).includes("银岭"))
  view.m02RailS="36.08331"
  check("lift advice",g.hint(p,0)==="启动升降机")
  view.m02Blocker="m02.track.unsupported-seam"
  check("yield to original interlock",g.hint(p,0)==="")
  delete view.m02Blocker
  view.m02LiftRide="invalid"
  check("malformed status ignored",g.hint(p,0)==="")
  step();p.x+=5;step()
  check("relocation cancels",!g.active())
  assert.throws(()=>pick("04"),/missing nearby/)
  check("no remote station join",!g.active())
  const reset=makeTour(()=>layer,view,d,()=>{})
  check("reload has no invented stamps",!reset.snapshot().visited.length&&!reset.active())
  console.log(JSON.stringify({status:"PASS",scope:"guide only, synthetic positions",checks:seen}))
},"field")
