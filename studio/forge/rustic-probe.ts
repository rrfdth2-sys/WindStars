// V01-B DEV only: an unregistered fixture, never exported in a content pack.
import * as T from "three";
import { Resources } from "../../src/assets";
import { check, hash } from "../../src/core/protocol";
import type { Physics } from "../../src/physics";
import type { Interaction } from "../../src/world/world";
import { finishEaves } from "./rustic-finish";
import { mm } from "./terrain";
import index from "./rustic-probe.json";

type XYZ = [number, number, number];
type Hull = { tag:string; min:XYZ; max:XYZ };
type Entry = {
  id:string; wall:string; hinge_pos:XYZ; hinge_axis:XYZ; opening_bounds_min:XYZ;
  opening_bounds_max:XYZ; handle_pos:XYZ; interaction_radius:number; swing_angle_deg:number;
};
type Anchors = {
  asset_id:string; template:string; collision_boxes:Hull[]; door_anchors:Entry[];
  floor_y:number; footprint_area_m2:number;
  walkable_zones:{level:string;min_xyz:XYZ;max_xyz:XYZ}[];
};
const vec = (p:XYZ) => new T.Vector3(...p);
const up = new T.Vector3(0,1,0);
const finite = (p:XYZ) => Array.isArray(p) && p.length===3 && p.every(Number.isFinite);
export const dwellings = index.rows;
export function validatePortal(a:Anchors) {
  const d = a.door_anchors[0];
  check(a.door_anchors.length===1 && d.wall==="front", "one front entry required");
  const [lo,hi,h] = [d.opening_bounds_min,d.opening_bounds_max,d.hinge_pos];
  check([lo,hi,h,d.handle_pos,d.hinge_axis].every(finite)
    && vec(d.hinge_axis).equals(up) && d.swing_angle_deg===90, "invalid pivot");
  check(Math.abs(h[0]-lo[0])<.001 && Math.abs(h[2]-(hi[2]+lo[2])/2)<.001
    && hi[0]-lo[0]>=.85 && hi[1]-lo[1]>=1.85
    && Math.abs(lo[1]-a.floor_y)<.001, "clearance or hinge");
  for(const b of a.collision_boxes) {
    check(finite(b.min)&&finite(b.max)&&b.min.every((n,k)=>b.max[k]>n), "degenerate hull");
    check(!b.min.every((n,k)=>Math.min(hi[k],b.max[k])-Math.max(lo[k],n)>.001), "obstructed entry");
  }
  return d;
}

// Footprint and entry against the caller's true sampled surface. No earthwork or coordinate edits.
export function fitDwelling(a:Anchors, origin:T.Vector3, yaw:number, sample:(x:number,z:number)=>number) {
  const base=a.collision_boxes.find(b=>b.tag==="foundation_plinth");
  const step=a.collision_boxes.find(b=>b.tag==="entry_step_0");
  check(base && step && Number.isFinite(yaw) && origin.toArray().every(Number.isFinite), "invalid placement");
  const query = (x:number,z:number) => {
    const p=new T.Vector3(x,0,z).applyAxisAngle(up,yaw).add(origin);
    return sample(p.x,p.z)-origin.y;
  };
  let minEmbed=Infinity, minFreeboard=Infinity, samples=0;
  for(const b of [base,step]) {
    const nx=Math.ceil((b.max[0]-b.min[0])/.25), nz=Math.ceil((b.max[2]-b.min[2])/.25);
    for(let iz=0;iz<=nz;iz++) for(let ix=0;ix<=nx;ix++) {
      const y=query(T.MathUtils.lerp(b.min[0],b.max[0],ix/nx),T.MathUtils.lerp(b.min[2],b.max[2],iz/nz));
      minEmbed=Math.min(minEmbed,y-b.min[1]);
      minFreeboard=Math.min(minFreeboard,b.max[1]-y);
      samples++;
    }
  }
  const frontRise=step.max[1]-query((step.max[0]+step.min[0])/2,step.max[2]+.15);
  check(minEmbed>=.02 && minFreeboard>=.01, "foundation unsupported or buried");
  check(frontRise>=0 && frontRise<=.32 && a.floor_y-step.max[1]<=.32, "step beyond B24 autostep");
  return {samples, minEmbed:mm(minEmbed),minFreeboard:mm(minFreeboard),frontRise:mm(frontRise)};
}

export async function mountDwelling(
  scene:T.Scene, phys:Physics, id:string, origin:T.Vector3, yaw:number,
  lod:Uint8Array, col:Uint8Array, sample:(x:number,z:number)=>number,
) {
  check((import.meta.env.DEV || __WS_PRIVATE_CREEK__),"DEV only");
  const row=index.rows.find(r=>r.id===id);
  check(row && !row.approved && await hash(lod)===row.lod0Sha && await hash(col)===row.colSha,
    "unreviewed V01-B asset");
  const resources=new Resources();
  const pixels=__WS_U01_DWELLING_PIXELS__
    ? (await import("./rustic-pixels")).leaseRusticPixels(scene,resources.gltf) : undefined;
  // Private inline PNGs and fresh GLTF parses only (see provenance.json).
  // Capture only our own parts, not whatever a caller parents to the house later.
  const owned=new Set<T.BufferGeometry|T.Material|T.Texture>();
  const images=new Set<ImageBitmap>();
  const capture=(tree:T.Object3D)=>tree.traverse(o=>{
    if(!(o instanceof T.Mesh))return;
    owned.add(o.geometry);
    for(const m of [o.material].flat()){
      owned.add(m);
      for(const value of Object.values(m)){
        if(!(value instanceof T.Texture))continue;
        owned.add(value);
        if(typeof ImageBitmap!=="undefined"&&value.source.data instanceof ImageBitmap)
          images.add(value.source.data);
      }
    }
  });
  const root=new T.Group();
  const colliders:ReturnType<Physics["box"]>[]=[];
  let closed=false;
  function release(){
    if(closed)return;
    closed=true;
    root.removeFromParent();
    for(const c of colliders){
      phys.nonClimbableDoors.delete(c);
      phys.world.removeCollider(c,false);
    }
    if(colliders.length)phys.world.updateSceneQueries();
    for(const item of owned)item.dispose();
    for(const image of images)if(!__WS_U01_DWELLING_PIXELS__ || !pixels!.owns(image))image.close();
    if(__WS_U01_DWELLING_PIXELS__)pixels!.release();
    owned.clear();images.clear();
  }
  try {
    // Wait for both parses, even if one fails: a late sibling must also be released.
    const [v,h]=await Promise.allSettled([lod,col].map(async bytes=>{
      const model=await resources.gltf.parseAsync(new Uint8Array(bytes).buffer,"");
      for(const scene of model.scenes)capture(scene);
      return model.scene;
    }));
    if(v.status==="rejected")throw v.reason;
    if(h.status==="rejected")throw h.reason;
    return install(v.value,h.value,row.template);
  } catch(error) {
    release();
    throw error;
  }

  function install(visible:T.Group,hull:T.Group,template:string){
    const a:Anchors=visible.userData.windstars_v01b;
    check(a.asset_id===id && a.template===template &&
      JSON.stringify(a)===JSON.stringify(hull.userData.windstars_v01b),"anchor mismatch");
    const d=validatePortal(a), fit=fitDwelling(a,origin,yaw,sample);
    const lo=vec(d.opening_bounds_min),hi=vec(d.opening_bounds_max);
    const finish=finishEaves(visible,a.collision_boxes);
    const toLocal=(v:T.Vector3)=>v.clone().sub(origin).applyAxisAngle(up,-yaw);
    const toWorld=(v:T.Vector3)=>v.clone().applyAxisAngle(up,yaw).add(origin);
    const baseRotation=new T.Quaternion().setFromAxisAngle(up,yaw);
    root.position.copy(origin);root.quaternion.copy(baseRotation);root.name="probe."+id;
    root.add(visible);
    const meshes:T.Mesh[]=[];
    hull.traverse(o=>{if(o instanceof T.Mesh)meshes.push(o);});
    check(meshes.length===1,"COL mesh count");
    const shape=meshes[0].geometry, pos=shape.getAttribute("position"), idx=shape.index;
    check(idx && idx.count===36*(2+a.collision_boxes.length),"COL geometry");
    // Decode each COL proxy box (including the two actual pitched roof slabs) in its own frame.
    const plans=[];
    for(let i=0;i<idx.count;i+=36) {
      const corner=(j:number)=>new T.Vector3().fromBufferAttribute(pos,idx.getX(i+j));
      const p=corner(0),x=corner(1).sub(p),y=corner(5).sub(p),z=p.clone().sub(corner(7));
      const size=new T.Vector3(x.length(),y.length(),z.length());
      const c=p.clone().addScaledVector(x,.5).addScaledVector(y,.5).addScaledVector(z,-.5);
      x.normalize(); y.normalize(); z.normalize();
      check(size.toArray().every(n=>n>0)&&Math.abs(x.clone().cross(y).dot(z)-1)<.0001,
        "proxy is not a right-handed box");
      const q=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,z));
      plans.push({center:toWorld(c),size,q:baseRotation.clone().multiply(q)});
    }
    for(const {center,size,q} of plans){
      const c=phys.box(center.x,center.y,center.z,size.x,size.y,size.z);
      colliders.push(c);c.setRotation(q);
    }
    const hinge=vec(d.hinge_pos), leaf=new T.Group();
    leaf.position.copy(hinge);root.add(leaf);
    const width=hi.x-lo.x-.012, height=hi.y-hinge.y-.008, thick=.05;
    const offset=new T.Vector3(width*.5,height*.5,thick*.5);
    const timber=new T.MeshStandardMaterial({color:0x855635,roughness:.91});
    const iron=new T.MeshStandardMaterial({color:0x3d4652,metalness:.3,roughness:.75});
    const panel=new T.Mesh(new T.BoxGeometry(width,height,thick),timber);
    panel.position.copy(offset);leaf.add(panel);
    const handle=new T.Mesh(new T.BoxGeometry(.064,.10,.082),iron);
    handle.position.copy(vec(d.handle_pos).sub(hinge));leaf.add(handle);
    capture(leaf);
    const doorCenter=toWorld(hinge.clone().add(offset));
    const moving=phys.box(doorCenter.x,doorCenter.y,doorCenter.z,width,height,thick,yaw);
    colliders.push(moving);scene.add(root);phys.world.updateSceneQueries();
    phys.nonClimbableDoors.add(moving);
    a.collision_boxes.forEach((b,i)=>{
      if(b.tag==="door_lintel"||b.tag==="door_jamb")phys.nonClimbableDoors.add(colliders[i]);
    });
    let phase=0, goal=0, openingBlocked=0, closedGuard=0, toggles=0;
    const swing=Math.PI/2, clearance=.3+.012+.018;
    function swept(p:T.Vector3,from:number,to:number) {
      if(p.y+1.72<lo.y || p.y>hi.y) return false;
      const dx=p.x-hinge.x,dz=p.z-hinge.z;
      const n=Math.max(1,Math.ceil(Math.abs(to-from)*swing*width/.012));
      for(let i=0;i<=n;i++){
        const a=T.MathUtils.lerp(from,to,i/n)*swing, c=Math.cos(a), s=Math.sin(a);
        const x=c*dx-s*dz,z=s*dx+c*dz;
        if(Math.hypot(x-T.MathUtils.clamp(x,0,width),z-T.MathUtils.clamp(z,0,thick))<clearance)
          return true;
      }
      return false;
    }
    const doorway=(p:T.Vector3)=>p.y<hi.y&&p.y+1.72>lo.y&&p.x>lo.x-.3&&p.x<hi.x+.3&&
      p.z>lo.z-.35&&p.z<hi.z+.35;
    function tick(player:T.Vector3,dt:number){
      if(phase===goal)return;
      const p=toLocal(player);
      if(!goal && (doorway(p)||swept(p,phase,0))){closedGuard++;goal=1;}
      const next=T.MathUtils.clamp(phase+(goal?1:-1)*dt*2.55,0,1);
      if(swept(p,phase,next)){openingBlocked++;return;}
      phase=next;leaf.rotation.y=swing*phase;
      moving.setRotation(baseRotation.clone().multiply(leaf.quaternion));
      moving.setTranslation(toWorld(offset.clone().applyQuaternion(leaf.quaternion).add(hinge)));
      phys.world.updateSceneQueries();
    }
    const interaction=(player:T.Vector3):Interaction|undefined=>{
      const p=toLocal(player);
      const handlePos=handle.position.clone().applyQuaternion(leaf.quaternion).add(hinge);
      if(Math.abs(p.y-a.floor_y)>.65 ||
        Math.min(Math.hypot(p.x-(lo.x+hi.x)/2,p.z-T.MathUtils.clamp(p.z,lo.z,hi.z)),Math.hypot(p.x-handlePos.x,p.z-handlePos.z))>d.interaction_radius)
        return;
      return {prompt:goal?"关门":swept(p,phase,1)?"退后开门":"开门",action:()=>{
        const here=toLocal(player);
        if(goal && (doorway(here)||swept(here,phase,0))){closedGuard++;return;}
        if(!goal && swept(here,phase,1)){openingBlocked++;return;}
        goal=1-goal;toggles++;
      }};
    };
    const inside=(player:T.Vector3)=>{
      const point=toLocal(player);
      return a.walkable_zones.some(z=>new T.Box3(vec(z.min_xyz),vec(z.max_xyz)).containsPoint(point));
    };
    return {id,root,tick,interaction,inside,toLocal,toWorld,release,fit,anchors:a,
      finish,leafCollider:moving,colliders:Object.freeze([...colliders]),
      entry:new T.Vector3((lo.x+hi.x)/2,a.floor_y,hinge.z),
      state:()=>({
        phase,goal,toggles,openingBlocked,closedGuard,colliders:colliders.length,
        posErrorM:panel.getWorldPosition(new T.Vector3()).distanceTo(moving.translation()),
        rotErrorRad:panel.getWorldQuaternion(new T.Quaternion()).angleTo(
          new T.Quaternion().copy(moving.rotation()).normalize()),
      })};
  }
}
