// Isolated DEV rig. The single generalized coordinate is the actual length
// taken up at the drum. This is not a fluid, free-rope or load simulator.
import * as T from "three";
import R from "@dimforge/rapier3d-compat";
import {check} from "../../src/core/protocol";
import type {Physics} from "../../src/physics";
import type {Interaction} from "../../src/world/world";
import {readCandidate, type Model, type Instance} from "./rural-contact";

const V=T.Vector3, Q=T.Quaternion, up=new V(0,1,0), axis=new V(1,0,0), eye=new Q();
const near=(a:number,b:number)=>Math.abs(a-b)<1e-5;

// Keep all physical faces, including the open throat and concave bucket.
function actual(node:T.Object3D, exclude:T.Object3D[]=[]) {
  const pos:number[]=[], indices:number[]=[];
  const add=(o:T.Object3D)=>{
    if(exclude.includes(o))return;
    if(o!==node)check(o.position.length()===0&&o.quaternion.angleTo(eye)===0,"unexpected local rig");
    check(o.scale.equals(new V(1,1,1)),"unexpected scale");
    if(o instanceof T.Mesh){
      const xyz=o.geometry.getAttribute("position"), idx=o.geometry.index;
      const base=pos.length/3;
      check(idx&&idx.count%3===0,"missing topology");
      for(let i=0;i<xyz.count;i++)pos.push(xyz.getX(i),xyz.getY(i),xyz.getZ(i));
      for(let i=0;i<idx.count;i++)indices.push(base+idx.getX(i));
    }
    o.children.forEach(add);
  };
  add(node);
  check(pos.length>0 && pos.every(Number.isFinite)&&indices.every(i=>i>=0&&i<pos.length/3),"empty rig");
  const vertices=new Float32Array(pos);
  return {vertices,indices:new Uint32Array(indices),bounds:new T.Box3().setFromArray(vertices),
    local:(i:number)=>new V().fromArray(pos,i*3)};
}

export async function mountWindlass(scene:T.Scene,phys:Physics,model:Model,inst:Instance,
    files:Record<string,Uint8Array>,height:(x:number,z:number)=>number) {
  check(model.local.asset_type==="stone_well","well only");
  const {visual,proxy,fit,noClimb}=await readCandidate(scene,phys,model,inst,files,height);
  const {mechanical_pivots:pivots,interaction_anchors:controls}=model.local;
  const [pivot]=pivots,[handle]=controls;
  check(pivots.length===1&&controls.length===1&&new V(...pivot.axis).equals(axis),"windlass pivot");
  const get=(n:string)=>{
    const o=visual.getObjectByName(n);check(o,"missing rig member "+n);return o;
  };
  const drum=get("well_windlass"), bucket=get("well_bucket"), rope=get("well_rope");
  const {drop_m:drop,stroke_m:stroke,tangent_m:tangent,rope_radius_m:r,
    post_x_m:post,bore_half_m:bore}=pivot.metadata;
  const hub=new V(...pivot.pos),top=hub.clone().add(new V(0,0,tangent));
  check(new V(...drum.userData.rotation_axis).equals(axis)&&
    new V(...rope.userData.length_axis).equals(new V(0,-1,0))&&new V(...bucket.userData.travel_axis).equals(up),
    "axis mismatch");
  for(const k of ["drop_m","stroke_m","tangent_m","rope_radius_m"])
    check(near(drum.userData[k],pivot.metadata[k]),"inconsistent cable metadata");
  check(drop>stroke&&stroke>0&&drop-stroke>tangent+r&&r>0&&bore>.25&&post>bore&&
    drum.position.distanceTo(hub)<1e-6&&rope.position.distanceTo(top)<1e-6&&
    bucket.position.distanceTo(top.clone().addScaledVector(up,-drop))<1e-6,"detached rope");
  const rim=actual(visual,[drum,bucket,rope]), shaft=actual(drum), pail=actual(bucket), cord=actual(rope);
  check(near(cord.bounds.min.y,-drop)&&near(cord.bounds.max.y,0)&&near(cord.bounds.max.x,r)&&
    near(pail.bounds.max.y,0)&&pail.bounds.max.z+tangent<bore&&hub.y-drop+pail.bounds.min.y>.15,
    "pail/shaft clearance");
  const reach=post+.16;
  check(near(shaft.bounds.max.x,reach+.07)&&near(shaft.bounds.min.x,-post-.12),"crank gap");
  const yaw=inst.yawDeg*Math.PI/180, origin=new V(...inst.position), q0=new Q().setFromAxisAngle(up,yaw);
  const world=(q:T.Vector3)=>q.clone().applyQuaternion(q0).add(origin);
  const localOf=(p:T.Vector3)=>p.clone().sub(origin).applyAxisAngle(up,-yaw);
  // Use the actual high-detail triangles at all ratios; never register the
  // coarse box manifest a second time. The cable is a variable-height cylinder.
  function create(body:ReturnType<typeof actual>,p:T.Vector3){
    const c=phys.world.createCollider(R.ColliderDesc.trimesh(body.vertices,body.indices));
    c.setRotation(q0);c.setTranslation(world(p));return c;
  }
  const fixed=create(rim,new V()), roll=create(shaft,hub), load=create(pail,bucket.position);
  const centre=world(top).addScaledVector(up,-drop/2);
  const line=phys.disc(centre.x,centre.y,centre.z,r,drop/2);
  const own=new Set([fixed,roll,load,line]);
  own.forEach(c=>noClimb.add(c));
  visual.position.copy(origin);visual.quaternion.copy(q0);visual.name=inst.instanceId;
  scene.add(visual);phys.world.updateSceneQueries();
  let travel=0,dest=0,rate=0,blocked=false,refused=0,cycles=0;
  function occupied(p:T.Vector3,lift:number){
    const angle=-lift/tangent;
    const handleAt=world(new V(reach,-.20,0).applyAxisAngle(axis,angle).add(hub));
    const player=p.clone().addScaledVector(up,.89);
    const near=(v:T.Vector3,s:R.Shape)=>s.intersectsShape(v,q0,capsule,player,eye)||
      !!phys.world.intersectionWithShape(v,q0,s,undefined,undefined,phys.capsule,undefined,
        c=>!own.has(c)&&!c.isSensor());
    const tray=world(top).addScaledVector(up,-drop+lift-.175);
    const grip=world(new V(post+.10,-.10,0).applyAxisAngle(axis,angle).add(hub));
    return near(tray,bucketGuard)||near(handleAt,handleGuard)||near(grip,armGuard);
  }
  const capsule=new R.Capsule(.56,.33),bucketGuard=new R.Cuboid(.145,.176,.145);
  const handleGuard=new R.Cuboid(.071,.03,.03),armGuard=new R.Cuboid(.024,.125,.125);
  function interaction(p:T.Vector3):Interaction|undefined{
    const a=localOf(p);
    if(Math.abs(a.y)>.65||Math.hypot(a.x-handle.pos[0],a.z-handle.pos[2])>handle.radius)return;
    return {prompt:blocked?"重新试转":dest===stroke?"放下吊桶":"提起吊桶",action:()=>{
      if(blocked){blocked=false;return;}
      if(dest!==travel){refused++;return;}
      dest=dest===0?stroke:0;
    }};
  }
  function tick(p:T.Vector3,dt:number){
    check(dt>0&&dt<=1/30,"invalid windlass step");
    if(dest===travel||blocked)return;
    const remaining=Math.abs(dest-travel);
    const accel=1.4, maxSpeed=.45;
    rate=Math.min(maxSpeed,rate+accel*dt,Math.sqrt(2*accel*remaining));
    const next=rate*dt>=remaining?dest:travel+Math.sign(dest-travel)*rate*dt;
    const points=Math.ceil(Math.abs(next-travel)*.23/tangent/.008);
    for(let i=1;i<=points;i++) {
      if(occupied(p,T.MathUtils.lerp(travel,next,i/points))){
        blocked=true;rate=0;return;
      }
    }
    travel=next;
    if(dest===travel){rate=0;cycles++;}
    const length=drop-travel;
    drum.rotation.x=-travel/tangent;
    bucket.position.copy(top).addScaledVector(up,-length);
    rope.scale.y=length/drop;
    roll.setRotation(q0.clone().multiply(drum.quaternion));
    load.setTranslation(world(bucket.position));
    line.setHalfHeight(length/2);
    line.setTranslation(world(top).addScaledVector(up,-length/2));
    phys.world.updateSceneQueries();
  }
  function state(){
    const q=drum.getWorldQuaternion(new Q()), qHit=new Q().copy(roll.rotation()).normalize();
    const chainEnd=rope.localToWorld(new V(0,-drop,0));
    const joined=chainEnd.distanceTo(bucket.getWorldPosition(new V()));
    const c=new V().copy(line.translation()), topY=line.halfHeight();
    const error=Math.max(c.clone().addScaledVector(up,topY).distanceTo(world(top)),
      c.clone().addScaledVector(up,-topY).distanceTo(chainEnd),
      drum.getWorldPosition(new V()).distanceTo(roll.translation()),
      bucket.getWorldPosition(new V()).distanceTo(load.translation()));
    const angular=q.angleTo(qHit);
    return {travel,rate,dest,blocked,cycles,refused,joined,error,angular,
      paid:2*topY,rotation:drum.rotation.x,bucketUpright:bucket.quaternion.angleTo(eye),
      triangles:[rim,shaft,pail,cord].map(a=>a.indices.length/3)};
  }
  function release(){
    scene.remove(visual);
    own.forEach(c=>{noClimb.delete(c);phys.world.removeCollider(c,false);});
    phys.world.updateSceneQueries();
    for(const o of [visual,proxy])o.traverse(m=>{
      if(m instanceof T.Mesh){
        m.geometry.dispose();
        for(const mat of [m.material].flat()){mat.map?.dispose();mat.dispose();}
      }
    });
  }
  return {state,interaction,tick,release,fit,localOf,world};
}
