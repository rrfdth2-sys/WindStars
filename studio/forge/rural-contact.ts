// DEV: no asset registration, production map, physics loop or save writes.
// Only adapters for staged upstream meshes. Units: metres and radians internally.
import * as T from "three";
import R from "@dimforge/rapier3d-compat";
import { Resources } from "../../src/assets";
import { check, hash } from "../../src/core/protocol";
import type { Physics } from "../../src/physics";
import type { Interaction } from "../../src/world/world";

import {groundContact,fieldFrame,cabinetProfile,checkShelves,type Instance,type Model,type XYZ} from "./rural-frame";
export type {Model,Instance} from "./rural-frame";
type Body = {centre:T.Vector3; size:T.Vector3; rotation:T.Quaternion};
const vec = (p:XYZ)=>new T.Vector3(...p);
const up = new T.Vector3(0,1,0);
const ZERO = new T.Quaternion();
const rules:Record<string,[string,string,number,number]> = {
  farm_plot:["seated-furrows.1","",-1,0],
  wooden_fence:["open-rails.1","",4,0],
  stone_well:["windlass-tangent.1","",13,0],
  fence_gate:["gate-pivot.1","gate_leaf",2,6],
  cupboard:["front-clear.2","cupboard_door",1,2],
  sluice_gate:["sluice-travel.1","sluice_gate_leaf",7,2],
  irrigation_trough:["open-section.1","",7,0],
};

// V01-B box topology: recover the orientation as well as the size of each
// independent 12-triangle member, including the diagonal brace, never a slab.
export function boxes(node:T.Object3D,exclude?:T.Object3D) {
  const members:Body[]=[];
  node.traverse(o=>{
    if (!(o instanceof T.Mesh))return;
    if(exclude){
      for(let it:T.Object3D|null=o;it;it=it.parent)if(it===exclude)return;
    }
    const geom=o.geometry, pos=geom.getAttribute("position"), idx=geom.index;
    check(idx && idx.count%36===0 && pos.count===idx.count*2/3,"box topology");
    for(let i=0;i<idx.count;i+=36) {
      const pt=(n:number)=>new T.Vector3().fromBufferAttribute(pos,idx.getX(i+n));
      const p=pt(0),x=pt(1).sub(p),y=pt(5).sub(p),z=p.clone().sub(pt(7));
      const size=new T.Vector3(x.length(),y.length(),z.length());
      const centre=p.clone().addScaledVector(x,.5).addScaledVector(y,.5).addScaledVector(z,-.5);
      x.normalize(); y.normalize(); z.normalize();
      check(Math.min(...size.toArray())>0 && Math.abs(x.clone().cross(y).dot(z)-1)<1e-5,"box basis");
      const rotation=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,z)).normalize();
      const inv=rotation.clone().invert();
      for(let k=0;k<36;k++){
        const v=pt(k).sub(centre).applyQuaternion(inv);
        check(v.toArray().every((n,j)=>Math.abs(Math.abs(n)-size.getComponent(j)/2)<1e-5),"not a box");
      }
      members.push({centre,size,rotation});
    }
  });
  return members;
}

export function contactFit(model:Model,instance:Instance,height:(x:number,z:number)=>number){
  return groundContact(model,instance,height);
}

// Optional cache belongs to the mounted group. Independent clones share buffers.
export type PacketCache=Map<string,T.Group>;
// Share only verified image pixels; every material still receives its own
// sampler and colour-space state until shareTextures verifies equivalence.
// Ownership is local to a transient mount, never a process-wide Three cache.
type Pool={active:boolean;images:Map<string,Promise<ImageBitmap>>;
  refs:Map<string,string>;decoded:Set<ImageBitmap>;requests:number};
const pools=new WeakMap<PacketCache,Pool>();
export function createFieldCache(shared:boolean):PacketCache{
  const cache:PacketCache=new Map();
  if(shared&&typeof createImageBitmap==="function"&&!T.Cache.enabled){
    pools.set(cache,{active:true,images:new Map(),refs:new Map(),decoded:new Set(),requests:0});
  }
  return cache;
}

const atlasPath=/^\.\.\/textures\/([0-9a-f]{64})\.png$/;
class FieldBitmapLoader extends T.ImageBitmapLoader {
  constructor(manager:T.LoadingManager,private pool:Pool,private checkUri:(path:string)=>string){
    super(manager);
  }
  override load(url:string,onLoad?:(bitmap:ImageBitmap)=>void,progress?:(e:ProgressEvent)=>void,
      onError?:(err:unknown)=>void){
    const key=this.checkUri(url),pool=this.pool;
    check(pool.active,"released image pool");
    pool.requests++;
    let image=pool.images.get(key);
    if(!image){
      image=new Promise<ImageBitmap>((resolve,reject)=>{
        super.load(url,bitmap=>{
          if(!pool.active){bitmap.close();reject(Error("released image pool"));return;}
          pool.decoded.add(bitmap);resolve(bitmap);
        },progress,reject);
      });
      pool.images.set(key,image);
    }
    image.then(onLoad,onError);
  }
}

export function fieldDecodeStats(cache:PacketCache){
  const p=pools.get(cache);
  return p?{requests:p.requests,images:p.decoded.size}:null;
}

export async function readLayer(lod:Model["lods"]["lod0"],files:Record<string,Uint8Array>,cache?:PacketCache){
  check((import.meta.env.DEV || __WS_PRIVATE_CREEK__),"candidate data only");
  for(const key of [lod.sha256,...lod.textures]) {
    check(/^[a-f0-9]{64}$/.test(key) && files[key] && await hash(files[key])===key,"asset or texture hash");
  }
  const pool=cache&&pools.get(cache), fingerprint=JSON.stringify([...lod.textures].sort());
  const cached=cache?.get(lod.sha256);
  if(cached){
    check(!pool||pool.refs.get(lod.sha256)===fingerprint,"cache texture closure");
    return cached.clone();
  }
  const resources=new Resources(),urls=new Map<string,string>(),used=new Set<string>();
  const checkUri=(uri:string)=>{
    const parts=atlasPath.exec(uri);
    check(parts&&lod.textures.includes(parts[1]),"unlisted texture");
    used.add(parts[1]);
    return parts[1];
  };
  if(pool)resources.manager.addHandler(atlasPath,new FieldBitmapLoader(resources.manager,pool,checkUri));
  resources.manager.setURLModifier(uri=>{
    const key=checkUri(uri);
    if(!urls.has(key))urls.set(key,URL.createObjectURL(new Blob([new Uint8Array(files[key])],{type:"image/png"})));
    return urls.get(key)!;
  });
  const parse=async(key:string)=>(await resources.gltf.parseAsync(new Uint8Array(files[key]).buffer,"")).scene;
  const root=await parse(lod.sha256)
    .finally(()=>urls.forEach(url=>URL.revokeObjectURL(url)));
  check(used.size===lod.textures.length,"texture closure");
  if(pool){
    // The glTF parser can absorb texture errors. Never accept a silent fallback.
    check(pool.active&&pools.get(cache!)===pool,"released image pool");
    for(const key of used){
      const pending=pool.images.get(key);check(pending,"image decoder bypass");await pending;
    }
    pool.refs.set(lod.sha256,fingerprint);
  }
  cache?.set(lod.sha256,root);
  return cache?root.clone():root;
}

export async function readCandidate(scene:T.Scene, phys:Physics, model:Model, inst:Instance,
    files:Record<string,Uint8Array>, height:(x:number,z:number)=>number, cache?:PacketCache,
    bearing:"soil"|"floor"="soil") {
  check((import.meta.env.DEV || __WS_PRIVATE_CREEK__) && !model.approved && model.id===inst.modelId,"isolated model only");
  const kind=model.local.asset_type;
  const rule:typeof rules[string]=kind==="cupboard"&&model.adaptation===cabinetProfile?
    [cabinetProfile,"cupboard_door",checkShelves(model as Model & {params:{width:number;length:number;height:number}}),2]:rules[kind];
  check(rule && model.adaptation===rule[0],"unreviewed correction");
  // Reuse the tested V01-B classification. No silent fallback to climbable closed doors.
  const noClimb=(phys as Physics & {nonClimbableDoors?:WeakSet<R.Collider>}).nonClimbableDoors;
  check(noClimb,"requires V01-B contact classification");
  const fit=groundContact(model,inst,height,false,bearing);
  const visual=await readLayer(model.lods.lod0,files,cache);
  const proxy=await readLayer(model.lods.col,files,cache);
  return {visual,proxy,noClimb,fit,kind,rule};
}

export async function mountContact(scene:T.Scene, phys:Physics, model:Model, inst:Instance,
    files:Record<string,Uint8Array>, height:(x:number,z:number)=>number, cache?:PacketCache,
    bearing:"soil"|"floor"="soil") {
  check(model.local.asset_type!=="stone_well","use windlass loader");
  const {visual,proxy,noClimb,fit,kind,rule}=await readCandidate(scene,phys,model,inst,files,height,cache,bearing);
  const lod=model.lods.lod0;
  const local=model.local, stat=boxes(proxy), leaf=rule[1]?visual.getObjectByName(rule[1]):undefined;
  const moving=leaf?boxes(leaf):[];
  const ridges=local.collision_boxes.filter(b=>b.tag.startsWith("ridge-")).length;
  const count=kind==="farm_plot" && ridges>0 ? 5+ridges:rule[2];
  check(stat.length===count && moving.length===rule[3] && local.collision_boxes.length===stat.length,
        "motion/static count");
  stat.forEach(({centre,size,rotation},i)=>{
    const b=local.collision_boxes[i],min=vec(b.min),max=vec(b.max);
    check(rotation.angleTo(ZERO)<1e-5&&centre.distanceTo(min.clone().lerp(max,.5))<1e-4&&
      size.distanceTo(max.sub(min))<1e-4,"COL extents mismatch");
  });
  const staticVisual=!leaf||model.adaptation===cabinetProfile ? boxes(visual,leaf):[];
  if(!leaf||model.adaptation===cabinetProfile){
    check(staticVisual.length===stat.length && staticVisual.every((b,i)=>
      b.centre.distanceTo(stat[i].centre)<1e-5 && b.size.distanceTo(stat[i].size)<1e-5 &&
      b.rotation.angleTo(stat[i].rotation)<1e-5),"visible members do not match colliders");
  }
  const start=leaf?.position.clone()??new T.Vector3(), meta=leaf?.userData??{};
  const throwM=meta.max_lift_m??0, swing=(meta.swing_angle_deg??0)*Math.PI/180;
  const pivot=local.mechanical_pivots[0], control=local.interaction_anchors[0];
  if(leaf){
    check(local.mechanical_pivots.length===1 && control && vec(pivot.axis).equals(up)
      && Math.hypot(start.x-pivot.pos[0],start.z-pivot.pos[2])<1e-4 && (
        kind==="sluice_gate"?vec(meta.slide_axis).equals(up) && throwM>0 && throwM<=.45
        && Math.abs(start.y-pivot.pos[1])<1e-5 && pivot.metadata.max_lift_m===throwM:
        vec(meta.hinge_axis).equals(up)&& Math.abs(swing)===Math.PI/2 &&
        meta.swing_angle_deg===pivot.metadata.swing_angle_deg),"invalid motion datum");
  }
  const origin=vec(inst.position), q0=fieldFrame(inst,kind), inverse=q0.clone().invert();
  const world=(p:T.Vector3)=>p.clone().applyQuaternion(q0).add(origin);
  const localOf=(p:T.Vector3)=>p.clone().sub(origin).applyQuaternion(inverse);
  const pose=(b:Body,t:number,move:boolean)=>{
    const q=new T.Quaternion().setFromAxisAngle(up,move?swing*t:0);
    const c=b.centre.clone().applyQuaternion(q);
    if(move)c.add(start).addScaledVector(up,throwM*t);
    return {position:world(c),rotation:q0.clone().multiply(q).multiply(b.rotation)};
  };
  const create=(b:Body,move:boolean)=>{
    const {position,rotation}=pose(b,0,move);
    const c=phys.box(position.x,position.y,position.z,b.size.x,b.size.y,b.size.z);
    c.setRotation(rotation);
    noClimb.add(c);
    return c;
  };
  const fixed=stat.map(b=>create(b,false)), active=moving.map(b=>create(b,true));
  const all=[...fixed,...active], own=new Set(all);
  visual.name=inst.instanceId; visual.position.copy(origin);visual.quaternion.copy(q0);
  scene.add(visual);phys.world.updateSceneQueries();
  let phase=0,target=0,refused=0,reopened=0,toggles=0;
  const radius=Math.max(0,...moving.map(b=>b.centre.length()+b.size.length()/2));
  // Extra braking margin only on closure; opening must still let the character withdraw.
  const guard=new R.Capsule(.56,.33),closingGuard=new R.Capsule(.36,.53);
  // Bound the tip motion to 12 mm per swept sample. Include solid props and
  // live scenery (not just the player); no pushing the capsule out of the path.
  function occupied(p:T.Vector3,from:number,to:number) {
    const n=Math.max(1,Math.ceil(Math.abs(to-from)*(radius*Math.abs(swing)+throwM)/.012));
    const body=p.clone().addScaledVector(up,.89);
    for(let i=0;i<=n;i++)for(let j=0;j<moving.length;j++){
      const poseAt=pose(moving[j],T.MathUtils.lerp(from,to,i/n),true), shape=active[j].shape;
      const {position,rotation}=poseAt;
      if(shape.intersectsShape(position,rotation,from>to&&kind==="fence_gate"?closingGuard:guard,body,ZERO))return true;
      if(phys.world.intersectionWithShape(position,rotation,shape,undefined,undefined,phys.capsule,
          undefined,c=>!own.has(c)&&!c.isSensor()))return true;
    }
    return false;
  }
  function interaction(p:T.Vector3):Interaction|undefined{
    if(!leaf)return;
    const q=localOf(p), handle=vec(control.pos);
    if(Math.abs(q.y)>.65 || Math.hypot(q.x-handle.x,q.z-handle.z)>control.radius)return;
    return {prompt:target?"关闭":"开启",action:()=>{
      if(occupied(p,phase,target?0:1)){refused++;return;}
      toggles++;target=1-target;
    }};
  }
  const previous=new T.Vector3();let first=true;
  function tick(p:T.Vector3,dt:number) {
    if(!leaf)return;
    // A player approaching from outside can enter the closed doorway before
    // the leaf finishes moving. Reserve 0.155 s for reversal, never move the player.
    const approach=!first&&phase>target&&kind==="fence_gate"?
      p.clone().sub(previous).multiplyScalar(.155/dt).clampLength(0,.85).add(p):null;
    previous.copy(p);first=false;
    if(phase===target)return;
    check(Number.isFinite(dt)&&dt>0&&dt<=1/30,"invalid host step");
    const next=T.MathUtils.clamp(phase+(target?1:-1)*dt*2.55,0,1);
    if(occupied(p,phase,next)||(approach&&occupied(approach,0,0))){
      if(!target){reopened++;target=1;}
      else refused++;
      return;
    }
    phase=next;
    leaf.position.copy(start).addScaledVector(up,throwM*phase);
    leaf.rotation.y=swing*phase;
    active.forEach((c,i)=>{
      const {position,rotation}=pose(moving[i],phase,true);
      c.setRotation(rotation);c.setTranslation(position);
    });
    phys.world.updateSceneQueries();
  }
  function state(){
    let positionErrorM=0,angleErrorRad=0;
    staticVisual.forEach((b,i)=>{
      const c=fixed[i];
      const centre=visual.localToWorld(b.centre.clone());
      const q=visual.getWorldQuaternion(new T.Quaternion()).multiply(b.rotation);
      positionErrorM=Math.max(positionErrorM,centre.distanceTo(c.translation()));
      angleErrorRad=Math.max(angleErrorRad,q.angleTo(new T.Quaternion().copy(c.rotation()).normalize()));
    });
    if(leaf)active.forEach((c,i)=>{
      const b=moving[i], centre=leaf.localToWorld(b.centre.clone());
      const q=leaf.getWorldQuaternion(new T.Quaternion()).multiply(b.rotation);
      positionErrorM=Math.max(positionErrorM,centre.distanceTo(c.translation()));
      angleErrorRad=Math.max(angleErrorRad,q.angleTo(new T.Quaternion().copy(c.rotation()).normalize()));
    });
    return {phase,target,refused,reopened,toggles,positionErrorM,angleErrorRad,
      moving:active.length,stationary:fixed.length,loadedTextures:lod.textures.length,throwM,swing};
  }
  function release(){
    scene.remove(visual);
    all.forEach(c=>{noClimb!.delete(c);phys.world.removeCollider(c,false);});
    phys.world.updateSceneQueries();
    if(!cache)for(const o of [visual,proxy])o.traverse(m=>{
      if(m instanceof T.Mesh){
        m.geometry.dispose();
        for(const mat of [m.material].flat()){mat.map?.dispose();mat.dispose();}
      }
    });
  }
  return {interaction,tick,state,release,visual,active,fixed,fit,localOf,world};
}

export function releasePacketCache(cache:PacketCache){
  const maps=new Set<T.Texture>();
  for(const root of cache.values())root.traverse(o=>{
    if(!(o instanceof T.Mesh))return;
    o.geometry.dispose();
    for(const m of [o.material].flat()){
      if(m.map)maps.add(m.map);m.dispose();
    }
  });
  maps.forEach(t=>t.dispose());cache.clear();
  const pool=pools.get(cache);
  if(pool){
    pool.active=false;pool.decoded.forEach(bitmap=>bitmap.close());pools.delete(cache);
  }
}
