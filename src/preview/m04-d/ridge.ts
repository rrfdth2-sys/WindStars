import * as T from "three"
import type { Trail, XYZ, Glyph } from "./plan"
import { mountM04D } from "./index"
import { installTrail } from "./visual"
import { ridgeVisit } from "./ridge-tour"
import { scroll } from "./ridge-cloth"
import { terrainSurface } from "../../cartography/ravine-habitat"
import raw from "./ridge-dye.generated.json"

type Host=Parameters<typeof mountM04D>[0]
export function mountRidge(h:Host,mode:Parameters<typeof mountM04D>[1],view:Readonly<DOMStringMap>){
  const base=mountM04D(h,mode)
  const route:Trail={...raw,layer:"L0",plants:raw.plants as Trail["plants"],chips:raw.chips as XYZ[],
    stops:raw.stops.map(s=>({...s,at:s.at as XYZ,glyph:s.glyph as Glyph,region:"windstars.base.site.silver"})),
    wings:[],sight:raw.scroll.at as XYZ,reward:""}
  const floor=(x:number,z:number)=>terrainSurface(h.height,x,z)
  const visit=mode.discovery&&mode.visual?ridgeVisit(view,p=>h.world.layer(p),h.toast):undefined
  const visual=mode.visual?installTrail(h.scene,h.collection,route,floor):undefined
  if(visual){
    const [x,,z]=raw.scroll.at
    const mesh=new T.Mesh(scroll(floor).geometry(),visual.material)
    mesh.name="morning-dye"
    visual.add(mesh,"landmarks",Math.floor(x/route.tile)+"/"+Math.floor(z/route.tile))
  }
  return {base,visit,visual,
    step(p:T.Vector3,onFoot:boolean){base.step(p,onFoot);visit?.step(p,onFoot)},
    draw(camera:T.Camera,quality:number,underground:boolean,active:boolean,dt:number){
      base.draw(camera,quality,underground,active,dt)
      visual?.draw(camera,quality,underground,0,dt)
    },
    dispose(){visual?.dispose();base.dispose()}
  }
}
