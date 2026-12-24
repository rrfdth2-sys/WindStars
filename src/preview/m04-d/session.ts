import * as T from "three"
import type { Trail } from "./plan"
import type { Location } from "../../exploration/common"
import { newExploration, recordSite, decodeExploration, type Catalog,
  type ExplorationState } from "../../exploration/exploration"

type Memory=Pick<Storage,"getItem"|"setItem">
type Reader={identify:(p:T.Vector3)=>string;layer:(p:T.Vector3)=>string}
type Clearance=(eye:T.Vector3,dir:T.Vector3,distance:number)=>number
export function trailSession(route:Trail,world:Reader,toast:(msg:string)=>void,
                             clear:Clearance,memory?:Memory){
  const scope="windstars.m04d."+route.id
  const key="windstars.m04d.session."+route.id+".v1"
  const stops=route.stops.map(s=>({
    id:scope+"."+s.key,kind:s.glyph==="eye"?"viewpoint" as const:"landmark" as const,
    name:s.name,at:{region:s.region,layer:route.layer,xyz:s.at},radius:s.radius
  }))
  const pine=stops[stops.length-1]
  const star={...pine,id:scope+".star.001",kind:"collectible" as const,name:route.reward}
  const puzzle=route.wings.length===2
  const catalog:Catalog={id:scope,sites:puzzle?[...stops,star]:stops}
  let state=newExploration(catalog),store=memory
  try{
    const raw=store?.getItem(key)
    if(raw!=null){
      const save=decodeExploration(JSON.parse(raw),catalog)
      if(save.discovered.some(id=>!stops.some(s=>s.id===id))||
         save.collected.some(id=>!puzzle||id!==star.id||save.discovered.length!==stops.length)||
         save.revision!==save.discovered.length+save.collected.length)
        throw Error("Foreign session")
      state=save
    }
  }catch{
    // Leave an unreadable key untouched. No fallback to localStorage or SaveBook.
    store=undefined
  }
  const done=()=>puzzle&&state.collected.includes(star.id)
  function commit(next:ExplorationState){
    state=next
    try{store?.setItem(key,JSON.stringify(state))}catch{store=undefined}
  }
  const centers=stops.map(s=>new T.Vector3(...s.at.xyz))
  const wings=route.wings.map(w=>new T.Vector3(...w.center))
  const previous=new T.Vector3(),sight=new T.Vector3(...route.sight)
  const direction=new T.Vector3(),one=new T.Vector3(),two=new T.Vector3()
  let valid=false,continuity=0,active=-1,entered=false,hold=0,stationary=false
  let last:Location|undefined
  function step(p:T.Vector3,groundedWalk:boolean){
    const delta=p.distanceTo(previous)
    const good=groundedWalk&&[p.x,p.y,p.z].every(Number.isFinite)
    const continuous=valid&&good&&delta<=.33
    continuity=continuous?Math.min(2,continuity+delta):0
    stationary=continuous&&delta<.032
    previous.copy(p)
    valid=good
    if(!good||!continuous){entered=false;hold=0;last=undefined}
    const next=good?centers.findIndex((c,i)=>p.distanceToSquared(c)<=stops[i].radius**2):-1
    if(next!==active){
      active=next
      hold=0
      entered=next>=0&&continuous&&continuity>=.8
      last=undefined
      if(!entered)return
      const site=stops[active]
      if(world.layer(p)!==site.at.layer||world.identify(p)!==site.at.region){
        entered=false
        return
      }
      const at={region:site.at.region,layer:site.at.layer,xyz:p.toArray()} as Location
      const ack=recordSite(catalog,state,site.id,"discover",at)
      if(!ack.ok){entered=false;return}
      if(ack.value.changed)commit(ack.value.state)
      if(ack.value.changed||active===stops.length-1&&!done()){
        const missing=stops.find(s=>s!==pine&&!state.discovered.includes(s.id))
        toast(active===stops.length-1&&missing?"石印还缺一道纹路。回望来路，找找「"+missing.name+"」。":route.stops[active].hint)
      }
    }
    if(active===stops.length-1&&entered){
      const region=world.identify(p)
      last=world.layer(p)===pine.at.layer&&region===pine.at.region?
        {region,layer:pine.at.layer,xyz:p.toArray()}:undefined
    }else last=undefined
  }
  function sightline(eye:T.Vector3,dir:T.Vector3,target:T.Vector3){
    const len=target.distanceTo(eye)
    return len>1&&clear(eye,dir,len)>=len-.025
  }
  function expose(camera:T.Camera,dt:number,playing:boolean){
    if(!puzzle||done()||!playing||!stationary||!last||state.discovered.length!==stops.length||
      camera.position.distanceToSquared(sight)>2.25||!Number.isFinite(dt)||dt<=0){
      hold=0
      return done()?1:0
    }
    const eye=camera.position
    camera.getWorldDirection(direction)
    one.copy(wings[0]).sub(eye).normalize()
    two.copy(wings[1]).sub(eye).normalize()
    // Intersection in perspective, ahead of the player. Actual geometry must
    // be visible, and the hero has to remain still on the inlay.
    if(!(one.dot(two)>.99961&&direction.dot(one)>.94&&
      sightline(eye,one,wings[0])&&sightline(eye,two,wings[1]))){
      hold=0
      return 0
    }
    hold+=Math.min(.08,dt)
    if(hold>=.46){
      const ack=recordSite(catalog,state,star.id,"collect",last)
      if(ack.ok&&ack.value.changed){
        commit(ack.value.state)
        toast("两翼合拢，归燕衔星。获得「"+route.reward+"」 · 本次试游")
      }
    }
    return Math.min(1,hold/.46)
  }
  return {step,expose,key,catalog,snapshot:()=>structuredClone(state)}
}
