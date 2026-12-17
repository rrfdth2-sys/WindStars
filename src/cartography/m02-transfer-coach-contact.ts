import R from "@dimforge/rapier3d-compat";
import * as T from "three";

/** Private passenger-only contact geometry. The whole-car sweep remains
 * registered for vehicle/obstacle queries; only avatar queries may use this filter. */
export function mountTransferCoachContact(world:R.World,root:T.Object3D,sweep:ReadonlySet<number>){
 const coach=root.getObjectByName("coach");
 if(!coach||!sweep.size)throw Error("transfer: missing coach or movement envelope");
 const entries:{mesh:T.Mesh;collider:R.Collider}[]=[];
 const own=new Set<number>(),p=new T.Vector3(),q=new T.Quaternion(),size=new T.Vector3();
 const left=coach.getObjectByName("coach.left-door"),right=coach.getObjectByName("coach.right-door");
 if(!left||!right)throw Error("transfer: missing door meshes");
 // The original lintel blocks the game's full-height capsule even while open.
 // Lift the real visual lintel to just below the existing roof underside.
 coach.traverse(o=>{
   if(o.name==="coach.roof"){const top=o.position.y+o.scale.y/2;o.scale.y=.085;o.position.y=top-o.scale.y/2;}
   if(o.name==="coach.door-head"){o.position.y=.206+2.322;o.scale.y=.042;}
   if(o.name==="coach.door-leaf"){o.scale.y=1.74;o.position.y=.87;}
 });
 const copy=(mesh:T.Mesh)=>{mesh.matrixWorld.decompose(p,q,size);return {p:p.clone(),q:q.clone(),size:size.clone()};};
 root.updateMatrixWorld(true);
 coach.traverse(o=>{
   if(!(o instanceof T.Mesh)||!/^coach\.(floor|roof|end|sill|lintel|window|door-head|door-leaf)$/.test(o.name))return;
   const f=copy(o),c=world.createCollider(R.ColliderDesc.cuboid(f.size.x/2,f.size.y/2,f.size.z/2)
     .setTranslation(f.p.x,f.p.y,f.p.z).setRotation(f.q));
   own.add(c.handle);entries.push({mesh:o,collider:c});
 });
 if(entries.filter(x=>x.mesh.name==="coach.door-leaf").length!==2)throw Error("transfer: incomplete door contact");
 function sync(open:1|-1|0,stopped:boolean,docked:boolean){
   const side=stopped===true&&docked===true?open:0;
   left!.position.x=side===-1?.78:0;right!.position.x=side===1?.78:0;
   root.updateMatrixWorld(true);
   for(const {mesh,collider:c} of entries){
     const f=copy(mesh);c.setTranslation(f.p);c.setRotation(f.q);
   }
   world.updateSceneQueries();
   return side;
 }
 function closeWhenClear(actorHandles:ReadonlySet<number>){
   for(const {mesh,collider} of entries){
     if(mesh.name!=="coach.door-leaf"||!mesh.parent||Math.abs(mesh.parent.position.x)<.001)continue;
     const pose=copy(mesh), shift=new T.Vector3(-mesh.parent.position.x,0,0).applyQuaternion(pose.q);
     const hit=world.castShape(collider.translation(),pose.q,shift,new R.Cuboid(pose.size.x/2,pose.size.y/2,pose.size.z/2),
       0,1,true,undefined,undefined,undefined,undefined,c=>actorHandles.has(c.handle)&&c.isEnabled()&&!c.isSensor());
     if(hit)return false;
   }
   sync(0,true,true);return true;
 }
 return {sync,closeWhenClear,contact:own,
   avatarFilter:(c:R.Collider)=>!sweep.has(c.handle),
   dispose:()=>{for(const {collider:c} of entries)world.removeCollider(c,true);}};
}
