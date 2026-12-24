import type * as T from "three"
import type { Trail } from "./plan"
import { installTrail } from "./visual"
import { trailSession } from "./session"
import { terrainSurface } from "../../cartography/ravine-habitat"
import swallow from "./swallow-pass.generated.json"

type Host={
  scene:T.Scene
  collection:T.Object3D
  height:(x:number,z:number)=>number
  world:Parameters<typeof trailSession>[1]
  toast:(msg:string)=>void
  clearance:Parameters<typeof trailSession>[3]
}
type Mode={visual:boolean;discovery:boolean}

export function mountM04D(h:Host,mode:Mode){
  const floor=(x:number,z:number)=>terrainSurface(h.height,x,z)
  const route=swallow as Trail
  let memory:Storage|undefined
  if(mode.discovery)try{memory=sessionStorage}catch{/* Memory only. */}
  const visual=mode.visual?installTrail(h.scene,h.collection,route,floor):undefined
  const session=mode.discovery?trailSession(route,h.world,h.toast,h.clearance,memory):undefined
  return {visual,session,
    step(p:T.Vector3,onFoot:boolean){session?.step(p,onFoot)},
    draw(camera:T.Camera,quality:number,underground:boolean,active:boolean,dt:number){
      const energy=session?.expose(camera,dt,active&&!!visual&&!underground)??0
      visual?.draw(camera,quality,underground,energy,dt)
    },
    dispose(){visual?.dispose()}
  }
}
