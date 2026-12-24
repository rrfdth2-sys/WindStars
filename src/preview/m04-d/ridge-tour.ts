import * as T from "three"
import raw from "./ridge-dye.generated.json"
import type { XYZ } from "./plan"

// The rider controller is the only authority. This observer has no command,
// position, save, vehicle or interlock setters. A HUD change can only cancel
// the ephemeral visit. Every stage is discarded on reload.
type View=Readonly<DOMStringMap>
type Leg="idle"|"stopped"|"leaving"|"walking"|"back"|"boarding"|"returned"
const station=new T.Vector3(...raw.platform as XYZ)
const dry=new T.Vector3(...raw.landing as XYZ)
const marks=raw.stops.map(s=>new T.Vector3(...s.at as XYZ))
const expectedOwner=raw.train
export function ridgeVisit(d:View,layer:(p:T.Vector3)=>string,toast:(msg:string)=>void){
  let phase:Leg="idle",revision=0,at=0,index=0,car="",rawTrains="",parked=false
  let distance=0
  const prior=new T.Vector3()
  const checkpoints=[dry,...marks,dry,station]
  function cancel(){
    phase="idle"
    revision=index=distance=0
    rawTrains=""
    parked=false
  }
  function sameOwner(){
    if(!d.m02DualTrains)return false
    if(rawTrains!==d.m02DualTrains){
      rawTrains=d.m02DualTrains
      const trains:unknown=JSON.parse(rawTrains)
      if(!Array.isArray(trains))return false
      const owners=trains.filter(q=>Array.isArray(q)&&q[0]===expectedOwner)
      parked=owners.length===1&&Math.abs(owners[0][1]-at)<.0001&&owners[0][2]===0
    }
    return parked
  }
  function witness(p:T.Vector3,onFoot:boolean){
    if(Math.abs(p.x-station.x)>24||Math.abs(p.z-station.z)>30){
      if(phase!=="idle")cancel()
      return
    }
    const here=d.m02DualActive===expectedOwner&&d.m02Station===raw.station&&Number(d.m02Speed)===0
    const serial=Number(d.m02RideRevision)
    const ride=d.m02RidePhase
    if(phase==="returned"){
      if(!here||ride!=="ride")cancel()
      return
    }
    if(phase==="idle"){
      if(!here||ride!=="ride"||!d.m02Cart||!d.m02TideShaft||!Number.isSafeInteger(serial)||serial<1)return
      const service=JSON.parse(d.m02TideShaft)
      if(service.id!==raw.vehicle)return
      const stop=service.stop.find((s:[string,number])=>s[0]===raw.station)
      if(!stop||Math.abs(stop[1]-Number(d.m02RailS))>.0001)return
      at=stop[1];car=d.m02Cart;revision=serial
      if(!sameOwner())return cancel()
      phase="stopped"
      return
    }
    if(!sameOwner())return cancel()
    if(phase==="stopped"){
      if(here&&ride==="exit"&&serial===revision+1)phase="leaving"
      else if(!here||ride!=="ride"||serial!==revision)cancel()
      return
    }
    if(phase==="leaving"){
      if(!here||serial!==revision+1)return cancel()
      if(ride==="exit")return
      if(ride!=="walk"||!onFoot||d.m02CanBoard!=="true")return
      if(!d.m02ShaftDismount||p.distanceTo(station)>.95||layer(p)!=="L0")return cancel()
      const foot=JSON.parse(d.m02ShaftDismount)
      if(foot.id!==raw.station||!foot.capsuleEnabled||!Array.isArray(foot.xyz)||
        new T.Vector3().fromArray(foot.xyz).distanceTo(station)>.12)return cancel()
      prior.copy(p);phase="walking"
      toast("岩台北站 · 沿站台尽头的缓坡走，松下在晒染布。")
      return
    }
    if(phase==="walking"||phase==="back"){
      if(phase==="back"&&here&&ride==="board"&&serial===revision+2&&d.m02Cart===car){
        phase="boarding"
        return
      }
      const delta=prior.distanceTo(p)
      if(!Number.isFinite(delta)||delta>.33||layer(p)!=="L0")return cancel()
      prior.copy(p)
      if(!onFoot)return
      distance+=delta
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
