// This isolated pair loads the same terrain, vegetation, light, grade and
// local M04 exports. It never loads main.ts or creates a player session.
import * as T from "three"
import {Resources} from "./src/assets"
import {Physics,initPhysics} from "./src/physics"
import {terrain,beginLandmarks,height} from "./src/land"
import {Grade,paintWorld} from "./src/render"
import {peaks} from "./src/peaks"
import {walker,meadow,blockers} from "./src/nature"
import {undergrowth} from "./src/eco"
import {scenery} from "./src/world/scenery"
import {bloom} from "./src/world/bloom"
import {atmosphere} from "./src/sky"
import {installTrail} from "./src/preview/m04-d/visual"
import {mountRoost} from "./src/preview/m04-tour/roost-art"
import {terrainSurface} from "./src/cartography/ravine-habitat"

async function compare(){
 const canvas=document.querySelector('canvas')
 const renderer=new T.WebGLRenderer({canvas,antialias:true,preserveDrawingBuffer:true})
 renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.shadowMap.enabled=true
 renderer.setPixelRatio(1);renderer.setSize(992,600,false);renderer.info.autoReset=false
 const quality=2,scene=new T.Scene(),camera=new T.PerspectiveCamera(53,992/600,.07,950)
 camera.layers.enable(1)
 const p=new T.Vector3(...FOOT),target=p.clone()
 target.y+=1.46
 camera.position.copy(target).add(new T.Vector3(0,6.25*Math.sin(.115),6.25*Math.cos(.115)))
 camera.lookAt(target);camera.updateMatrixWorld()
 const res=new Resources()
 res.ktx.detectSupport(renderer)
 const [assets,paint]=await Promise.all([res.gltf.loadAsync('./scenery.glb'),res.ktx.loadAsync('./strokes.ktx2'),initPhysics()])
 paint.wrapS=paint.wrapT=T.RepeatWrapping;paint.colorSpace=T.NoColorSpace
 res.ktx.dispose()
 const phys=new Physics(),sky=atmosphere(scene),grade=new Grade()
 sky.quality(quality)
 terrain(scene)(quality);beginLandmarks()
 const range=peaks(scene),eco=undergrowth(scene),grass=meadow(scene)
 const lod=scenery(scene,phys,assets.scene)
 bloom(scene)
 paintWorld(scene,paint,assets.scene,quality)
 range.forEach((m,i)=>m.visible=i===0||quality>=i)
 lod(camera,quality,false)
 walker.value.copy(p)
 const t=12.5,hour=15.5
 sky.update(camera,p,hour,0,t,"outside","L0")
 eco(camera.position.x,camera.position.z,quality)
 grass(camera.position.x,camera.position.z,quality,camera.position.y,camera.zoom)
 const floor=(x,z)=>terrainSurface(height,x,z)
 const blank={id:"paired",tile:24,wings:[],stops:[],chips:[],plants:[]}
 const visual=installTrail(scene,assets.scene,blank,floor)
 const frame=()=>{
   renderer.info.reset()
   visual.draw(camera,quality,false,0,1/60)
   sky.reflect(renderer,camera,true)
   const reflected={...renderer.info.render}
   renderer.render(scene,camera)
   const all={...renderer.info.render}
   grade.apply(renderer,0)
   const totals={...renderer.info.render}
   const png=canvas.toDataURL('image/jpeg',.955)
   return {png,main:{calls:all.calls-reflected.calls,triangles:all.triangles-reflected.triangles},
    all:{calls:totals.calls,triangles:totals.triangles},colliders:phys.world.colliders.len(),bodies:phys.world.bodies.len(),blockers:blockers.length}
 }
 const before=frame()
 globalThis.pair={before}
 mountRoost(visual,assets.scene,floor)
 const after=frame()
 globalThis.pair={scope:"Isolated native WebGL comparison at a stock Rapier foot. No hero, HUD, distant packs, traffic or game-state changes. Same local renderer, original high shaders, meshes and lights. Not a production game capture.",
   foot:p.toArray(),camera:camera.position.toArray(),target:target.toArray(),pitch:.115,fov:53,weather:0,hour,time:t,
   viewport:[canvas.width,canvas.height],dpr:1,quality,shadow:sky.sun.shadow.mapSize.toArray(),before,after}
}
compare().catch(err=>{console.error(err.message);globalThis.pairError=err.name})
