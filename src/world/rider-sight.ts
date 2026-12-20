import * as T from "three";

/** Camera-only, never a physical constraint. Test live visible batches from
 * the original camera to the seated actor, not to the walking aim point.
 * Only opaque bark / foliage mesh triangles are eligible; broad-phase
 * boxes alone do not move the camera. Leave the player's yaw and pitch,
 * world geometry, foliage tint, draw calls and collision body intact. */
export class RiderSight {
  private trees:T.InstancedMesh[]=[];
  private ray=new T.Raycaster();
  private hits:T.Intersection[]=[];
  private camera=new T.Vector3();
  private anchor=new T.Vector3();
  private toBody=new T.Vector3();
  private amount=1;
  readonly view={hits:0,candidates:0,baseM:0,rangeM:0,material:"",blocked:false};

  add(mesh:T.InstancedMesh){this.trees.push(mesh);}
  reset(){
    this.amount=1;
    this.view.hits=this.view.candidates=0;
    this.view.material="";this.view.blocked=false;
    this.view.baseM=this.view.rangeM=0;
  }

  // The host passes the actual seated pelvis (not the previous animation's
  // skeleton) and mutates only the local look-at point on a clear pull-in.
  resolve(seat:T.Vector3,target:T.Vector3,back:T.Vector3,range:number,dt:number,
    free:(origin:T.Vector3,direction:T.Vector3,length:number)=>number){
    const state=this.view;
    state.hits=state.candidates=0;state.material="";state.blocked=false;
    state.baseM=state.rangeM=range;
    if(range<=1.28){this.amount=1;return range;}
    const camera=this.camera.copy(target).addScaledVector(back,range);
    const anchor=this.anchor.copy(seat);anchor.y+=.58;
    const dir=this.toBody.subVectors(anchor,camera);
    const depth=dir.length();
    if(!(depth>.2))return range;
    dir.multiplyScalar(1/depth);
    const ray=this.ray,hits=this.hits;
    ray.set(camera,dir);ray.far=depth-.10;
    let nearest=depth;
    for(const mesh of this.trees){
      if(!mesh.visible)continue;
      // Static world-root batches in scenery.ts. Skip distant cells before
      // testing individual instances. No mesh rebuild or per-frame atlas.
      const sphere=mesh.boundingSphere;
      if(sphere&&sphere.distanceToPoint(anchor)>depth+.15)continue;
      if(sphere&&!ray.ray.intersectsSphere(sphere))continue;
      state.candidates++;
      hits.length=0;
      mesh.raycast(ray,hits);
      for(const hit of hits){
        const gap=depth-hit.distance;
        if(!(gap>.095&&gap<depth))continue;
        state.hits++;
        if(gap<nearest){
          nearest=gap;
          state.material=Array.isArray(mesh.material)?"tree":mesh.material.name;
        }
      }
    }
    hits.length=0;
    const scale=state.hits?Math.max(1.28/range,(nearest-.19)/depth):1;
    // Immediate clearance on entry, damped return, exact original position
    // after the obstruction clears. No smoothing across a dismount.
    this.amount=scale<this.amount?scale:T.MathUtils.damp(this.amount,scale,9,dt);
    if(1-this.amount<.002){this.amount=1;return range;}
    const limit=depth*this.amount+.18;
    if(free(anchor,dir.negate(),limit)<limit-.001){
      state.blocked=true;this.amount=1;return range;
    }
    // Scale the aim offset by the same amount to keep the rider inside
    // frame without steering the camera or hiding the body layer.
    target.lerp(anchor,1-this.amount);
    return state.rangeM=range*this.amount;
  }
}
