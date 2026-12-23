import * as T from "three";
import R from "@dimforge/rapier3d-compat";
import type {Physics} from "../physics";

type LanternRow={x:number;y:number;z:number;scale:number;warm:boolean;yaw:number};
const box=new T.BoxGeometry(),round=new T.CylinderGeometry(1,1,1,8),shade=new T.CylinderGeometry(.66,1,1,8);
const iron=new T.MeshLambertMaterial({color:0x443a29}),glass=new T.MeshBasicMaterial({color:0xffffff});
const UP=new T.Vector3(0,1,0);
const parts=[
 {g:round,p:[0,-.14,0],s:[.145,.065,.145],lens:false},
 {g:round,p:[0,0,0],s:[.102,.23,.102],lens:true},
 {g:shade,p:[0,.16,0],s:[.158,.095,.158],lens:false},
 {g:box,p:[0,.204,0],s:[.070,.06,.070],lens:false},
 ...[[-1,-1],[-1,1],[1,-1],[1,1]].map(([x,z])=>({g:box,p:[x*.086,.001,z*.086],s:[.028,.27,.028],lens:false})),
] as const;
// The optional Creekwind hood reuses the cage and lens without modifying these geometries.
export { parts as minerLanternParts };

/** Decoration only: shared geometry without point lights or new collision. */
export type LanternContact={distance:number;normal:T.Vector3};
export type LanternProbe=(origin:T.Vector3,direction:T.Vector3,max:number)=>LanternContact|null;
export function solidLanternProbe(phys:Physics):LanternProbe{
 phys.world.updateSceneQueries();
 return (origin,dir,max)=>{
  const hit=phys.world.castRayAndGetNormal(new R.Ray(origin,dir),max,true,undefined,undefined,undefined,undefined,
    c=>c.isEnabled()&&!c.isSensor()&&c.handle!==phys.capsule.handle);
  return hit?{distance:hit.timeOfImpact,normal:new T.Vector3().copy(hit.normal)}:null;
 };
}
export function mineLanternBatch(){
 const buckets=new Map<string,LanternRow[]>();
 return {
   at(x:number,y:number,z:number,options:{scale?:number;warm?:boolean;yaw?:number}={}){
     const scale=options.scale??1,yaw=options.yaw??0;
     if(![x,y,z,scale,yaw].every(Number.isFinite)||scale<=0||scale>2.5)throw Error("Invalid mining lantern placement");
     const key=[x,y,z].map(v=>Math.floor(v/28)).join("/");
     (buckets.get(key)??(buckets.set(key,[]),buckets.get(key)!)).push({x,y,z,scale,warm:options.warm??true,yaw});
   },
   mount(parent:T.Object3D,probe:LanternProbe){
    let total=0,draws=0,wall=0,floor=0,skipped=0,maxWallGapM=0,maxStemM=0;
    const matrix=(p:T.Vector3,q:T.Quaternion,s:T.Vector3)=>new T.Matrix4().compose(p,q,s);
    for(const [key,rows] of buckets){
     const supports:T.Matrix4[]=[];
     const live=rows.filter(r=>{
      const lamp=new T.Vector3(r.x,r.y,r.z), joint=lamp.clone().addScaledVector(UP,.12*r.scale);
      let best:{direction:T.Vector3;hit:LanternContact}|null=null;
      for(let i=0;i<8;i++){
       const a=r.yaw+i*Math.PI/4, direction=new T.Vector3(Math.sin(a),0,Math.cos(a));
       const hit=probe(joint,direction,.93);
       if(hit&&hit.distance>=.14*r.scale&&hit.normal.dot(direction)<-.63&&(!best||hit.distance<best.hit.distance))
         best={direction,hit};
      }
      if(best){
       const {hit,direction}=best,wallPoint=joint.clone().addScaledVector(direction,hit.distance);
       const turn=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,0,1),direction);
       supports.push(matrix(joint.clone().lerp(wallPoint,.5),turn,new T.Vector3(.079,.075,hit.distance+.045)));
       supports.push(matrix(wallPoint.clone().addScaledVector(direction,-.009),turn,new T.Vector3(.21,.25,.045)));
       wall++;maxWallGapM=Math.max(maxWallGapM,hit.distance);
       return true;
      }
      const bottom=lamp.clone().addScaledVector(UP,-.15*r.scale),down=new T.Vector3(0,-1,0),ground=probe(bottom,down,2.65);
      if(ground&&ground.distance>=.055&&ground.normal.y>=.78){
       const foot=bottom.clone().addScaledVector(down,ground.distance);
       supports.push(matrix(bottom.clone().lerp(foot,.5),new T.Quaternion(),new T.Vector3(.077,.047+ground.distance,.077)));
       supports.push(matrix(foot.clone().addScaledVector(UP,.046),new T.Quaternion(),new T.Vector3(.24,.104,.24)));
       floor++;maxStemM=Math.max(maxStemM,ground.distance);
       return true;
      }
      skipped++;
      return false;
     });
     if(!live.length)continue;
     const root=new T.Group();root.name="mine-lanterns/"+key;parent.add(root);total+=live.length;
     for(const g of [box,round,shade])for(const emissive of [false,true]){
      const pp=parts.filter(p=>p.g===g&&p.lens===emissive);if(!pp.length)continue;
      const frame=g===box&&!emissive?supports:[];
      const mesh=new T.InstancedMesh(g,emissive?glass:iron,live.length*pp.length+frame.length);
      mesh.name=emissive?"glass-lens":"metal-cage";let i=0;
      for(const r of live){
       const q=new T.Quaternion().setFromAxisAngle(UP,r.yaw),base=new T.Vector3(r.x,r.y,r.z);
       for(const p of pp){
        const pos=new T.Vector3(...p.p).multiplyScalar(r.scale).applyQuaternion(q).add(base);
        mesh.setMatrixAt(i,matrix(pos,q,new T.Vector3(...p.s).multiplyScalar(r.scale)));
        if(emissive)mesh.setColorAt(i,new T.Color(r.warm?0xffc478:0xb2eddd));
        i++;
       }
      }
      for(const m of frame)mesh.setMatrixAt(i++,m);
      mesh.computeBoundingSphere();root.add(mesh);draws++;
     }
    }
    const proof={total,draws,wall,floor,skipped,maxWallGapM,maxStemM};
    parent.userData.m02LanternMounts=[...(parent.userData.m02LanternMounts??[]),proof];
    return proof;
   }
 };
}
