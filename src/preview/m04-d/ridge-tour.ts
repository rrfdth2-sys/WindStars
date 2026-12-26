import * as T from "three"
import raw from "./ridge-dye.generated.json"
import type { XYZ } from "./plan"

// The rider controller is the only authority. This observer has no command,
// position, save, vehicle or interlock setters. A HUD change can only cancel
// the ephemeral visit. Every stage is discarded on reload.
type View=Readonly<DOMStringMap>
type Leg="idle"|"stopped"|"leaving"|"walking"|"back"|"boarding"|"returned"
const station=new T.Vector3(...raw.platform as XYZ)
const seam=new T.Vector3(...raw.nose as XYZ)
const dry=new T.Vector3(...raw.landing as XYZ)
const marks=raw.stops.map(s=>new T.Vector3(...s.at as XYZ))
const expectedOwner=raw.train
export function ridgeVisit(d:View,layer:(p:T.Vector3)=>string,toast:(msg:string)=>void){
  let phase:Leg="idle",revision=0,at=0,index=0,car="",rawTrains="",parked=false
  let distance=0,missed=0
  const prior=new T.Vector3(),vehicle=new T.Vector3()
  const checkpoints=[dry,...marks,dry,station]
  function cancel(){
    phase="idle"
    revision=index=distance=missed=at=0
    car=rawTrains=""
    parked=false
  }
  function sameOwner(){
    if(!d.m02DualTrains)return false
    if(rawTrains!==d.m02DualTrains){
      rawTrains=d.m02DualTrains
      const trains:unknown=JSON.parse(rawTrains)
      if(!Array.isArray(trains))return false
      const owners=trains.filter(q=>Array.isArray(q)&&q[0]===expectedOwner)
      parked=owners.length===1&&Number.isFinite(owners[0][1])&&Math.abs(owners[0][1]-at)<.0001&&owners[0][2]===0
    }
    return parked
  }
  function witness(p:T.Vector3,onFoot:boolean){
    if(!Number.isFinite(p.x+p.y+p.z)||Math.abs(p.x-station.x)>24||Math.abs(p.z-station.z)>30){
      if(phase!=="idle")cancel()
      return
    }
    const selected=d.m02DualActive===expectedOwner
    const here=selected&&d.m02Station===raw.station&&!!d.m02Speed?.trim()&&Number(d.m02Speed)===0
    const railS=d.m02RailS?.trim()?Number(d.m02RailS):NaN
    const serial=Number(d.m02RideRevision)
    const ride=d.m02RidePhase
    if(phase==="idle"){
      if(!here||ride!=="ride"||!d.m02Cart||!d.m02TideShaft||!Number.isSafeInteger(serial)||serial<1)return
      if(onFoot||d.m02AvatarCollider!=="false"||!Number.isFinite(railS))return
      const xyz=d.m02Cart.split(",")
      if(xyz.length!==3||!xyz.every(n=>n.trim()&&Number.isFinite(Number(n))))return
      vehicle.fromArray(xyz.map(Number))
      if(vehicle.distanceToSquared(p)>2.25||vehicle.distanceToSquared(station)>9)return
      const service=JSON.parse(d.m02TideShaft)
      if(service.id!==raw.vehicle)return
      const stop=service.stop.find((s:[string,number])=>s[0]===raw.station)
      if(!stop||!Number.isFinite(stop[1])||Math.abs(stop[1]-railS)>.0001)return
      at=stop[1];car=d.m02Cart;revision=serial
      if(!sameOwner())return cancel()
      phase="stopped"
      return
    }
    // The real UI shows a different service's data with an empty active ID
    // outside boarding range. Use the parked owner row throughout that gap.
    if(!sameOwner()||d.m02DualActive&&!selected)return cancel()
    if(selected&&(!here||d.m02Cart!==car||!Number.isFinite(railS)||Math.abs(railS-at)>.0001))return cancel()
    if(phase==="returned"){
      if(!here||ride!=="ride"||serial!==revision+2)cancel()
      return
    }
    if(phase==="stopped"){
      if(here&&ride==="exit"&&serial===revision+1)phase="leaving"
      else if(!here||ride!=="ride"||serial!==revision)cancel()
      return
    }
    if(phase==="leaving"){
      if(!here||serial!==revision+1)return cancel()
      if(ride==="exit")return
      if(ride!=="walk")return cancel()
      if(!onFoot||d.m02CanBoard!=="true")return
      if(d.m02AvatarCollider!=="true"||d.m02Feet!=="true")return cancel()
      if(!d.m02ShaftDismount||p.distanceTo(station)>.95||layer(p)!=="L0")return cancel()
      const foot=JSON.parse(d.m02ShaftDismount)
      if(foot.id!==raw.station||foot.capsuleEnabled!==true||!Array.isArray(foot.xyz)||
        foot.xyz.length!==3||!foot.xyz.every(Number.isFinite)||
        new T.Vector3().fromArray(foot.xyz).distanceTo(station)>.12)return cancel()
      prior.copy(p);phase="walking"
      toast("岩台北站 · 沿站台中央走过坡口，再停下看松林里的染布。")
      return
    }
    if(phase==="walking"||phase==="back"){
      const delta=prior.distanceTo(p)
      if(!Number.isFinite(delta)||delta>.33||layer(p)!=="L0")return cancel()
      prior.copy(p)
      if(phase==="back"&&here&&ride==="board"&&serial===revision+2){
        if(onFoot||d.m02AvatarCollider!=="false"||p.distanceTo(station)>1.55)return cancel()
        phase="boarding"
        return
      }
      if(selected&&(ride!=="walk"||serial!==revision+1))return cancel()
      if(!onFoot){
        // Neither a transient contact loss nor the wait for an updated HUD
        // can satisfy a waypoint or add distance. Never override physics.
        missed++
        if(phase==="back"&&here&&p.distanceTo(station)<1.55&&missed<=10)return
        if(p.distanceTo(seam)<.85&&missed<=3)return
        return cancel()
      }
      if(missed===0)distance+=delta
      missed=0
      if(phase==="back"||p.distanceTo(checkpoints[index])>(index===checkpoints.length-1?1.18:1.3))return
      if(index>0&&index<=marks.length)toast(raw.stops[index-1].hint)
      index++
      if(index===checkpoints.length){
        if(distance<36)return cancel()
        phase="back"
      }
      return
    }
    if(phase==="boarding"){
      if(!here||serial!==revision+2||d.m02Cart!==car)return cancel()
      if(ride==="ride"){
        if(onFoot||d.m02AvatarCollider!=="false"||vehicle.distanceToSquared(p)>2.25)return cancel()
        phase="returned"
        toast("岩台晒染坡 · 已回到来时的车。")
      }else if(ride!=="board")cancel()
    }
  }
  return {
    step(p:T.Vector3,onFoot:boolean){
      try{witness(p,onFoot)}catch{cancel()}
    },
    snapshot:()=>({phase,index,revision,car,distance})
  }
}
