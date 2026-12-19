import * as T from "three";
import R from "@dimforge/rapier3d-compat";
import type {Adventure} from "../game";
import type {Physics} from "../physics";
import {waters} from "./water/map";
import {planGroundLookout} from "../../studio/forge/m03-ground-lookout";

type V3=[number,number,number];
type Site={xyz:V3;angle:number;parts:{size:V3;realWorldCenter:V3}[]};
const up=new T.Vector3(0,1,0),down=new T.Vector3(0,-1,0);
const colors={stone:0x655e55,deck:0x9d7952,post:0x68472f,rail:0x754c30};

/** Closed M03 scenery candidate: no changes to rail service, water, terrain or player. */
export function mountM03RiverLookout({phys,scene,canvas,game}:{phys:Physics;scene:T.Scene;canvas:HTMLCanvasElement;game:Adventure}){
 const raw=import.meta.env.VITE_WS_M03_RIVER_LOOKOUT;
 if(!raw||import.meta.env.VITE_WS_M02_UNIFIED!=="1"||import.meta.env.VITE_WS_RECOVERY_SEALED_FORGE!=="1")
  throw Error("M03 lookout requires the private unified host");
 const site=JSON.parse(raw) as Site;
 const p=new T.Vector3(...site.xyz),q=new T.Quaternion().setFromAxisAngle(up,site.angle),rot=new T.Quaternion();
 const world=phys.world,point=(x:number,z:number,y=0)=>new T.Vector3(x,y,z).applyQuaternion(q).add(p);
 const solid=(c:R.Collider)=>c.isEnabled()&&!c.isSensor()&&c.handle!==phys.capsule.handle;
 const foot=(at:T.Vector3,u:number,d:number)=>world.castRayAndGetNormal(
  new R.Ray(at.clone().addScaledVector(up,u),down),u+d,true,undefined,undefined,undefined,undefined,solid);
 const actor=phys.body.translation();let queries=0;
 try {
  phys.stream(p);world.updateSceneQueries();
  const origin=foot(p,.45,.50);
  if(!origin||Math.abs(origin.timeOfImpact-.45)>=.01)throw Error("M03 original lookout footing changed");
  const capsule=new R.Capsule(.72,.30);
  const recipe=planGroundLookout([0,p.y,0],(x,z)=>{
   queries++;
   const at=point(x,z),hit=foot(at,.36,.38);
   if(!hit||hit.normal.y<.96)return null;
   const y=at.y+.36-hit.timeOfImpact;
   const wet=[.035,.16,.50].some(dy=>!!waters.sample({x:at.x,y:y+dy,z:at.z},10.35,.04));
   const block=world.intersectionWithShape(new T.Vector3(at.x,y+1.11,at.z),rot,capsule,undefined,undefined,undefined,undefined,solid);
   return {y,wet,clearM:block?0:2.05};
  });
  if(recipe.length!==7||site.parts.length!==recipe.length)throw Error("M03 lookout inventory changed");
  const checked=recipe.map((part,i)=>{
   const at=point(part.center[0],part.center[2],part.center[1]-p.y),original=site.parts[i];
   if(part.size.some((n,j)=>n!==original.size[j])||at.distanceTo(new T.Vector3(...original.realWorldCenter))>=.00001)
    throw Error("M03 lookout recipe differs from measured placement");
   const half=part.size.map(n=>n*.5) as V3;
   if((part.kind==="post"||part.kind==="rail")&&
      world.intersectionWithShape(at,q,new R.Cuboid(...half),undefined,undefined,undefined,undefined,solid))
    throw Error("M03 lookout protection intersects original geometry");
   return {part,at,half};
  });
  // Only allocate scenery after all original bearing, water and clearance checks.
  const group=new T.Group(),colliders:R.Collider[]=[];
  group.name="m03.river-lookout.private";
  try{
   for(const {part,at,half} of checked){
    const mesh=new T.Mesh(new T.BoxGeometry(...part.size),new T.MeshLambertMaterial({color:colors[part.kind]}));
    mesh.position.copy(at);mesh.quaternion.copy(q);group.add(mesh);
    colliders.push(world.createCollider(R.ColliderDesc.cuboid(...half).setTranslation(at.x,at.y,at.z).setRotation(q)));
   }
   world.updateSceneQueries();
   const deck=checked[1],stand=deck.at.clone().addScaledVector(up,deck.half[1]+.012);
   if(!phys.canStand(stand)||foot(stand,.20,.10)?.collider.handle!==colliders[1].handle)
    throw Error("M03 measured timber deck is not walkable");
   if(import.meta.env.VITE_WS_M03_RIVER_LOOKOUT_TRACE==="1"){
    // Explicit private test build only; read actual player footing, never move it.
    canvas.addEventListener("m03-river-lookout-observe",event=>{
     const a=game.p,ground=foot(a,.24,.30),goal=(event as CustomEvent<number[]>).detail;
     const ray=Array.isArray(goal)&&goal.length===3&&goal.every(Number.isFinite)?
      new T.Vector3(goal[0]-a.x,0,goal[2]-a.z):null;
     const n=ray?.length()??0;
     const sweep=ray&&n>.005&&n<1.7?world.castShape(phys.body.translation(),rot,ray.normalize(),phys.capsule.shape,
      0,n,false,undefined,undefined,undefined,undefined,solid):null;
     canvas.dataset.m03RiverLookoutTrace=JSON.stringify({xyz:a.toArray(),
      physicalCapsule:phys.capsule.isEnabled(),grounded:phys.grounded,time:game.time,
      wall:phys.wall,climb:game.climb,ground:ground?{height:a.y+.24-ground.timeOfImpact,ny:ground.normal.y,handle:ground.collider.handle}:null,
      velocity:game.v.toArray(),swept:sweep?{timeOfImpact:sweep.time_of_impact,handle:sweep.collider.handle,shape:sweep.collider.shapeType()}:null,
      onDeck:ground?.collider.handle===colliders[1].handle,
      wet:!!waters.sample({x:a.x,y:a.y+.08,z:a.z},10.35,.04)});
    });
   }
   scene.add(group);
   canvas.dataset.m03RiverLookout=JSON.stringify({parts:7,supportSamples:queries,deckM2:1.94*1.44,traffic:false});
  }catch(e){
   for(const c of colliders)world.removeCollider(c,true);
   group.traverse(o=>{if(o instanceof T.Mesh){o.geometry.dispose();o.material.dispose();}});
   throw e;
  }
 }finally {phys.stream(new T.Vector3(actor.x,actor.y,actor.z));world.updateSceneQueries();}
}
