import R from "@dimforge/rapier3d-compat";
import * as T from "three";
import {railFrame,railHeadTopM} from "./rail-volume";
import type {RailLine} from "./rail-line";
import type {EarthStrip} from "./m02-earthwork-mount";
type Course=EarthStrip&{footingFor?:{id:string;startRow:number}};
const need=(p:unknown,msg:string)=>{if(!p)throw Error("M02 spread check: "+msg);};
const live=(q:R.Collider)=>q&&q.isValid()&&q.isEnabled()&&!q.isSensor();
const down=new T.Vector3(0,-1,0);

/** Observe the real upper skirt vertices and ray-test only the matching
 * lower ledge, not another wall, terrain or some other train's mesh. */
export function readSpreadSupport(world:R.World,strips:readonly Course[],supports:ReadonlySet<R.Collider>){
 const bodies=[...supports];
 need(2*strips.length===bodies.length,"unmatched works");
 const evidence=[];
 for(const [i,base] of strips.entries()){
   const target=base.footingFor;
   if(!target)continue;
   const owner=strips.findIndex(s=>s.id===target.id),top=bodies[2*i],wall=bodies[owner*2+1],skirt=bodies[2*i+1];
   need(owner>=0&&live(top)&&live(wall)&&live(skirt),"physical bearing absent");
   const vertices=wall.vertices(),bottom=skirt.vertices();
   need(vertices.length===12*strips[owner].rows.length&&bottom.length===12*base.rows.length,"wall topology");
   // Rapier can reorder trimesh vertices when it fixes internal edges.
   // Match native X/Z, then read the lowest actual vertex at that station.
   const roots=(v:Float32Array)=>{
     const ids=new Map<string,T.Vector3>();
     const key=(x:number,z:number)=>Math.fround(x)+":"+Math.fround(z);
     for(let j=0;j<v.length;j+=3){
       const at=new T.Vector3().fromArray(v,j),k=key(at.x,at.z);
       if((ids.get(k)?.y??Infinity)>at.y)ids.set(k,at);
     }
     return (p:readonly number[])=>{
       const value=ids.get(key(p[0],p[2]));
       if(!value)throw Error("M02 actual bearing vertex absent");
       return value;
     };
   };
   const upper=roots(vertices),lower=roots(bottom);
   let checks=0,minEmbedM=Infinity,maxEmbedM=-Infinity;
   for(let j=1;j<base.rows.length;j++){
     for(const side of [0,1]){
       const seat=(row:number)=>{
         const label=side?"right":"left";
         const v=upper(strips[owner].rows[row+target.startRow][label]);
         const foot=lower(base.rows[row][label]);
         const size=base.rows[row][side?"rightGroundY":"leftGroundY"];
         need(Math.abs(foot.y-size+.024)<.0001,"lower wall not keyed into surveyed terrain");
         return v;
       };
       const a=seat(j-1),b=seat(j);
       for(const u of [.03,.5,.97]){
         const root=a.clone().lerp(b,u);
         const hit=world.castRayAndGetNormal(new R.Ray(root.clone().addScaledVector(down,-.12),down),
           .21,true,undefined,undefined,undefined,undefined,c=>c.handle===top.handle);
         if(!hit||hit.normal.y<.75)throw Error("M02 absent lower bearing: "+base.id+"/"+j);
         const embed=.12-hit.timeOfImpact;
         need(embed>=.017&&embed<=.031,"unseated wall "+embed);
         minEmbedM=Math.min(minEmbedM,embed);maxEmbedM=Math.max(maxEmbedM,embed);checks++;
       }
     }
   }
   evidence.push({id:base.id,checks,minEmbedM,maxEmbedM});
 }
 return evidence;
}

/** Crossbar physically seated on both steel heads outside the berth.
 * Uses the same box/collider mounting contract as the return sample. */
export function mountOuterLimit(scene:T.Scene,world:R.World,line:RailLine,id:string){
 const lane=line.routes.main,frame=railFrame(lane.at(lane.lengthM-.32)),bodies:R.Collider[]=[];
 const stemHeight=.68;
 const solid=(label:string,w:number,h:number,d:number,lat:number,y:number,color:number)=>{
   const center=frame.p.clone().addScaledVector(frame.right,lat).addScaledVector(frame.u,y);
   const part=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshLambertMaterial({color}));
   part.name=id+"."+label;part.position.copy(center);part.quaternion.copy(frame.q);scene.add(part);
   const c=world.createCollider(R.ColliderDesc.cuboid(w/2,h/2,d/2).setTranslation(center.x,center.y,center.z).setRotation(frame.q));
   need(live(c),"end barrier not collidable");bodies.push(c);
 };
 const contact=[];
 for(const side of [-1,1]){
   const lat=side*line.gaugeM/2;
   const a=frame.p.clone().addScaledVector(frame.right,lat).addScaledVector(frame.u,.42);
   const hit=world.castRayAndGetNormal(new R.Ray(a,down),.32,true);
   if(!hit||!live(hit.collider)||hit.normal.y<.99||Math.abs(.42-hit.timeOfImpact-railHeadTopM)>.001)
     throw Error("M02 closed port has no running head at "+id);
   contact.push(.42-hit.timeOfImpact);
   solid(side<0?"left":"right",.22,stemHeight,.17,lat,railHeadTopM+stemHeight/2,0x745037);
 }
 solid("crossbar",.28,.32,1.70,0,railHeadTopM+stemHeight+.16,0xb05b36);
 world.updateSceneQueries();
 const from=railFrame(lane.at(lane.lengthM-2.75));
 const probe=world.castShape(from.p.clone().addScaledVector(from.u,1.456),from.q,from.f.clone().multiplyScalar(1.03),
   new R.Cuboid(1.70,1.104,1.145),.022,1,true,undefined,undefined,undefined,undefined,c=>c.handle===bodies[2].handle);
 need(probe&&probe.time_of_impact>0&&probe.time_of_impact<1,"end barrier clear to an overrunning cart");
 return {bodies,evidence:{id,contact,hit:probe!.time_of_impact}};
}

import {spreadReturns} from "./m02-spread-bearing";
/** One indexed wall infill shared by rendering and Rapier. In-plane contact
 * to both adjacent edges, never a top surface or additional running head. */
export function mountSpreadReturns(scene:T.Scene,world:R.World,strips:readonly Course[]){
 const corners=spreadReturns(strips),points:number[]=[],faces:number[]=[];
 need(corners.length>=4,"missing abutment returns");
 for(const {a,b,toe,reverse} of corners){
   const k=points.length/3;points.push(...a,...b,...toe);
   faces.push(k,reverse?k+2:k+1,reverse?k+1:k+2);
 }
 const pos=new Float32Array(points),idx=new Uint32Array(faces);
 const geo=new T.BufferGeometry();geo.setAttribute("position",new T.BufferAttribute(pos,3));
 geo.setIndex(new T.BufferAttribute(idx,1));geo.computeVertexNormals();
 const shell=new T.Mesh(geo,new T.MeshLambertMaterial({color:0x675f55,side:T.DoubleSide}));
 shell.name="m02.formation.stepped-returns";scene.add(shell);
 const wall=world.createCollider(R.ColliderDesc.trimesh(pos,idx,R.TriMeshFlags.FIX_INTERNAL_EDGES));
 world.updateSceneQueries();
 const inspect=()=>{
   let rays=0,driftM=0;
   for(const {a,b,toe} of corners){
     const A=new T.Vector3(...a),B=new T.Vector3(...b),C=new T.Vector3(...toe);
     const normal=B.clone().sub(A).cross(C.clone().sub(A)).normalize();
     for(const u of [.15,.5,.92])for(const v of [.15,.75]){
       const test=A.clone().lerp(B.clone().lerp(C,v),u);
       const hit=world.castRayAndGetNormal(new R.Ray(test.clone().addScaledVector(normal,-.25),normal),.30,true,
         undefined,undefined,undefined,undefined,c=>c.handle===wall.handle);
       if(!hit||!live(hit.collider)||Math.abs(hit.timeOfImpact-.25)>.0003)throw Error("M02 open return at abutment");
       rays++;driftM=Math.max(driftM,Math.abs(hit.timeOfImpact-.25));
     }
   }
   return {faces:corners.length,rays,driftM};
 };
 return {wall,inspect,evidence:inspect()};
}
