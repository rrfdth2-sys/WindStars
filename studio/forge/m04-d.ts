// Offline recipe for Forge. Use the mounted world's original height function.
// No strokes, solids, new model imports, routes or writes to the live layout.
import { blank, type Area, type Finding } from "./spec"
import { sculpt } from "./terrain"
import { distribute } from "./scatter"
import { requireApproved, auditSelection } from "../../src/resources/registry"
import type { Plant, XZ, XYZ } from "../../src/preview/m04-d/plan"

export type TrailRecipe = {
  schema: "windstars.forge.m04d.trail/1"
  id: string
  title: string
  bounds: Area["bounds"]
  route: XZ[]
  layer: "L0"
  seed: number
  maxE09Triangles: number
  plants: {
    key:string
    model:Plant["model"]
    scale:[number,number]
    tint:string
    anchors:XZ[]
  }[]
}

export function plantPass(r:TrailRecipe, height:(x:number,z:number)=>number,
                          floor:(x:number,z:number)=>number){
  if(r.schema!=="windstars.forge.m04d.trail/1" || r.layer!=="L0") throw Error("Invalid route")
  const [x,z]=r.route[0]
  const a=blank(r.id,r.title,r.bounds,[x,floor(x,z),z,"L0"])
  a.seed=r.seed
  a.budget=r.maxE09Triangles
  const terrain=sculpt(a,height)
  for(const g of r.plants){
    const asset=requireApproved(g.model)
    if(!["Flower_3_Group","Fern_1"].includes(asset.name)||asset.collision!=="none")
      throw Error("M04-D only reuses the two mounted E09 ground decorations")
    const [cx,cz]=g.anchors[0]
    a.templates.push({id:r.id+"-"+g.key,at:[cx,terrain.y(cx,cz),cz,"L0"],kind:"flowers",
      radius:Math.max(2,...g.anchors.map(([x,z])=>1+Math.hypot(x-cx,z-cz))),
      count:g.anchors.length,anchors:g.anchors,models:[g.model],scale:g.scale,
      grade:.75,margin:.4,spacing:.43,tint:parseInt(g.tint.slice(1),16)})
  }
  const findings:Finding[]=[]
  const {selected,triangles}=distribute(a,terrain,[],findings)
  const audit=auditSelection(selected.map(o=>o.model),["Flower_3_Group","Fern_1"])
  if(triangles>a.budget||audit.sourceDeltaBytes||audit.triangles!==triangles)
    throw Error("M04-D ground cover exceeded allocated E09 budget")
  const plants:Plant[]=selected.map(o=>{
    const [x,y,z,layer]=o.at
    const realY=floor(x,z)
    if(o.solid||layer!=="L0"||Math.abs(y-realY)>.002) throw Error("Unverified E09 footing "+o.id+" "+[x,y,z,realY])
    return {model:o.model as Plant["model"],xyz:[x,realY,z] as XYZ,yaw:o.yaw*Math.PI/180,
      scale:o.scale,tint:o.tint??0xffffff}
  })
  return {area:a,plants,findings,triangles,records:audit.records,delta:audit.sourceDeltaBytes}
}
