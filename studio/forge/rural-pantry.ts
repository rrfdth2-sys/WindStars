// DEV-only furnishing overlay for already mounted B dwellings. No extra
// game loop or serialized state. Release before the containing homes.
import * as T from "three";
import R from "@dimforge/rapier3d-compat";
import {check} from "../../src/core/protocol";
import {step,type Physics} from "../../src/physics";
import type {WorldCore} from "../../src/world/world";
import {mountContact,releasePacketCache,type Instance,type PacketCache} from "./rural-contact";
import {cabinetProfile} from "./rural-frame";
import {planCabinet,type Case,type Plot,type Shell} from "./rural-room";
type Home={plot:Plot;probe:{
  anchors:Shell;root:T.Group;colliders:readonly R.Collider[];
  toWorld:(p:T.Vector3)=>T.Vector3;inside:(p:T.Vector3)=>boolean;
}};
type Batch={schema:string;district:string;state:string;models:Record<string,Case>;instances:Instance[]};
type Unit={home:Home;plan:ReturnType<typeof planCabinet>;rig:Awaited<ReturnType<typeof mountContact>>};
const live=new WeakSet<WorldCore>();
export async function mountPantries(scene:T.Scene,phys:Physics,world:WorldCore,player:T.Vector3,
    homes:readonly Home[],batch:Batch,files:Record<string,Uint8Array>){
  const shelves=batch.schema==="windstars.forge.rural-candidate.3";
  check(import.meta.env.DEV&&(shelves||batch.schema==="windstars.forge.rural-candidate.1")&&batch.state==="HOLD",
    "isolated pantry trial");
  check(!live.has(world),"duplicate furniture overlay");
  check(homes.length>0&&batch.instances.length===homes.length&&new Set(homes.map(h=>h.plot.id)).size===homes.length,
    "ambiguous homes");
  const units=new Map<string,Unit>(),cache:PacketCache=new Map();
  const old={tick:world.tick,interact:world.interact};
  function clear(){
    units.forEach(({rig})=>rig.release());units.clear();releasePacketCache(cache);live.delete(world);
  }
  live.add(world);
  try{
    for(const home of homes){
      const {plot,probe}=home;
      const instanceId=batch.district+"/"+plot.id+"-pantry";
      const instance=batch.instances.find(x=>x.instanceId===instanceId);
      check(instance && !("fallPct" in instance) && probe.root.parent===scene,"missing active home");
      const model=batch.models[instance.modelId];
      check(model&&model.id===instance.modelId&&model.approved===false&&shelves===(model.adaptation===cabinetProfile),"unreviewed pantry");
      const plan=planCabinet(batch.district,plot,probe.anchors,model);
      const centre=new T.Vector3(...instance.position);
      check(instance.yawDeg===plot.yaw&&probe.toWorld(new T.Vector3(...plan.local)).distanceTo(centre)<.00001,
        "expired furniture seat");
      const baseIndex=probe.anchors.collision_boxes.findIndex(b=>b.tag==="foundation_plinth");
      const base=probe.colliders[baseIndex];
      check(base && phys.world.getCollider(base.handle)===base,"detached floor");
      const floor=(x:number,z:number)=>{
        const start=centre.y+.3;
        const hit=phys.world.castRay(new R.Ray({x,y:start,z},{x:0,y:-1,z:0}),.6,true,
          undefined,undefined,phys.capsule);
        check(hit?.collider===base,"unsupported floor");
        return start-hit.timeOfImpact;
      };
      // Never displace a player who restored inside a newly proposed fixture.
      // Refuse before creating any overlapping contact.
      const {width,length,height}=model.params;
      const radial=phys.capsule.radius();
      const shell=new R.Cuboid(width/2,height/2,length/2);
      check(!shell.intersectsShape(centre.clone().add(new T.Vector3(0,height/2,0)),probe.root.quaternion,
        phys.capsule.shape,player.clone().add(new T.Vector3(0,radial+phys.capsule.halfHeight(),0)),
        new T.Quaternion()),"occupied save");
      const rig=await mountContact(scene,phys,model,instance,files,floor,cache,"floor");
      units.set(plot.id,{home,plan,rig});
      // Covers foreign props not represented in the source shell. Exclude the
      // exact bearing slab, never the other walls or furniture of this home.
      const occupied=[...rig.fixed,...rig.active];
      for(const c of occupied){
        check(!phys.world.intersectionWithShape(c.translation(),c.rotation(),c.shape,
          undefined,undefined,phys.capsule,undefined,x=>!x.isSensor()&&x!==base&&!occupied.includes(x)),
          "foreign prop overlap");
      }
    }
  }catch(e){clear();throw e;}
  world.tick=function(p){
    old.tick.call(this,p);
    for(const {rig} of units.values())rig.tick(p,step);
  };
  world.interact=function(p){
    const base=old.interact.call(this,p);if(base)return base;
    for(const {home,rig} of units.values())if(home.probe.inside(p)){
      const next=rig.interaction(p);if(next)return next;
    }
    return undefined;
  };
  const ours={tick:world.tick,interact:world.interact};
  let active=true;
  function release(){
    if(!active)return;
    check(world.tick===ours.tick&&world.interact===ours.interact,"release later overlays first");
    Object.assign(world,old);active=false;clear();
  }
  return {units,release,buffers:cache.size};
}
