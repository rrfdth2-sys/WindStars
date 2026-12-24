import * as T from "three"
import {readFileSync} from "node:fs"
import {join} from "node:path"
import {GLTFLoader} from "three/addons/loaders/GLTFLoader.js"
import {MeshoptDecoder} from "three/addons/libs/meshopt_decoder.module.js"
import {initPhysics,Physics} from "../src/physics"
import {WorldCore} from "../src/world/world"
import {scenery} from "../src/world/scenery"
import {migrate} from "../src/core/save"
import {studies,districts} from "../src/cartography/active"
import {mountM02Landscape,openM02WorldRail} from "../src/cartography/m02-dual-entry"
import {atmosphere} from "../src/sky"
import {beginLandmarks} from "../src/land"
import {meadow} from "../src/nature"
import {monuments} from "../src/art"
import {valley} from "../src/valley"
import {waters} from "../src/cartography/water/map"
import {shieldBanks} from "../src/cartography/water/bank-roots"
import {starCourt} from "../src/world/starCourt"
import {falls} from "../src/water/falls"
import {expedition} from "../src/water/expedition"
import {batch} from "../src/batch"

export async function host(web:string) {
  await initPhysics()
  await mountM02Landscape()
  const gltf=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
  async function asset(name:string){
    const b=readFileSync(join(web,name))
    return (await gltf.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),"")).scene
  }
  const scene=new T.Scene(),phys=new Physics(),save=migrate({open:[],found:[]})
  const hall=await asset("pavilion.glb"),models=await asset("scenery.glb")
  const sky=atmosphere(scene)
  sky.quality(0)
  beginLandmarks()
  meadow(scene)
  monuments(scene)
  if(waters.ports.length)shieldBanks(scene,waters)
  valley(scene,phys,hall,await asset("pavilion-far.glb"),models)
  const world=new WorldCore(scene,phys,hall,models,[],save,()=>{},()=>{throw Error("no writes in this fixture")})
  starCourt(scene,phys)
  const updateScenery=scenery(scene,phys,models)
  falls(scene,phys,models)
  expedition(scene,phys,models)
  await world.cavern.artsReady
  batch(scene)
  scene.updateMatrixWorld(true)
  const canvas=document.createElement("canvas")
  const game={p:new T.Vector3(-113,-9.7,-91),prev:new T.Vector3(),v:new T.Vector3(),queue:[],time:0}
  const bones=new Map<string,T.Object3D>()
  const hero={root:new T.Group(),bone:(n:string)=>{if(!bones.has(n))bones.set(n,new T.Object3D());return bones.get(n)!}}
  const rail=await openM02WorldRail({scene,phys,canvas,game,hero,save(){},clearFootInput(){},
    seatedPhysics:(p:T.Vector3,t:number)=>phys.tickSeatedRail(p,t),releasePhysics:(p:T.Vector3)=>phys.finishSeatedRail(p),
    uiAvailable:()=>true,dryRail:()=>true,toast(){}} as Parameters<typeof openM02WorldRail>[0])
  phys.world.updateSceneQueries()
  const rock=scene.getObjectByName("network/geology") as T.Mesh
  if(!rock?.geometry||studies.length!==1||districts.length!==3)throw Error("wrong host")
  return {scene,phys,world,save,updateScenery,rail,game,canvas,sky,rock,plan:studies[0].caveStudy!,models}
}
