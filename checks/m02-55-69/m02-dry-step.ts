import * as T from "three";
import R from "@dimforge/rapier3d-compat";
import type {Adventure} from "../game";
import type {WorldCore} from "../world/world";
import type {Physics} from "../physics";
import type {railFrame} from "./rail-volume";
import {height} from "../land";
import {waters} from "./water/map";

const V=T.Vector3, up=new V(0,1,0), down=new V(0,-1,0), upright=new T.Quaternion(), zero=new V();
type Frame=ReturnType<typeof railFrame>;
type Vec=T.Vector3;
export type GroundWorld=Pick<WorldCore,"identify"|"inside"|"locate"|"restore"|"layer">;
type Inputs={phys:Physics;game:Adventure;core:GroundWorld;body:R.Collider;model:T.Group;cargo:R.Capsule;
 frame:(s:number)=>Frame;ready:(s:number)=>boolean;weather:()=>boolean};
export const prep=16, flight=36, settle=10, total=prep+flight+settle;
const region="windstars.base.site.mirror";
const measured=new V(36.34271389116726,3.495489304128208,-66.67440593043933);
export function inPatch(s:number){
 return Number.isFinite(s)&&s>=80.76&&s<=81.04;
}
// Same triangle/disk extremum as M02-54, evaluated on the current Rapier height buffer.
// Extrema of every 1 m triangle over a closed disk. Include tangent intersections.
function disk(x:number,z:number,vertex:(i:number,j:number)=>number,r=.30){
 let min=Infinity,max=-Infinity,normalY=1,tiles=0
 const inside=([u,v]:number[])=>(u-x)**2+(v-z)**2<=r*r+1e-10
 for(let i=Math.floor(x-r);i<=Math.floor(x+r);i++)for(let j=Math.floor(z-r);j<=Math.floor(z+r);j++){
  for(const k of [0,1]){
   const ix=i+k,iz=j+k,d=k?-1:1
   const h=vertex(ix,iz),dx=d*(vertex(ix+d,iz)-h),dz=d*(vertex(ix,iz+d)-h)
   const p=[[ix,iz],[ix+d,iz],[ix,iz+d]],s=p.filter(inside),len=Math.hypot(dx,dz)
   for(let n=0;n<3;n++){
    const [a,b]=p[n],[c,e]=p[(n+1)%3],u=c-a,v=e-b
    const A=u*u+v*v,B=(a-x)*u+(b-z)*v,C=(a-x)**2+(b-z)**2-r*r,D=B*B-A*C
    if(D< -1e-10)continue
    for(const sign of [-1,1]){
     const t=(-B+sign*Math.sqrt(Math.max(0,D)))/A
     if(t>=-1e-9&&t<=1+1e-9)s.push([a+u*t,b+v*t])
    }
   }
   for(const sign of [-1,0,1]){
    const a=x+sign*dx*r/(len||1),b=z+sign*dz*r/(len||1)
    if((a-ix)*d>=-1e-9&&(b-iz)*d>=-1e-9&&((a-ix)+(b-iz))*d<=1+1e-9)s.push([a,b])
   }
   if(s.length){
    tiles++;normalY=Math.min(normalY,1/Math.hypot(1,dx,dz))
    for(const [a,b] of s){
      const y=h+(a-ix)*dx+(b-iz)*dz;min=Math.min(min,y);max=Math.max(max,y)
    }
   }
  }
 }
 return {min,max,normalY,tiles}
}

// Clip the predicted trajectory of a moving solid against the transfer corridor.
// Rotation is enclosed by the circumscribed radius. No time samples or source collider edits.
export function entersCorridor(a:Vec,b:Vec,min:Vec,max:Vec,r:number){
 if(![...a.toArray(),...b.toArray(),r].every(Number.isFinite))return true;
 let lo=0,hi=1;
 for(const k of ["x","y","z"] as const){
   const u=min[k]-r-a[k],v=max[k]+r-a[k],delta=b[k]-a[k];
   if(delta===0){if(u>0||v<0)return false;continue;}
   lo=Math.max(lo,Math.min(u/delta,v/delta));
   hi=Math.min(hi,Math.max(u/delta,v/delta));
   if(lo>hi)return false;
 }
 return true;
}
export function point55(a:Vec,b:Vec,index:number){
 const t=T.MathUtils.clamp((index-prep)/flight,0,1);
 return a.clone().lerp(b,t).addScaledVector(up,.40*4*t*(1-t));
}
export type Step55={s:number;seat:Vec;foot:Vec;index:number;previous:number;board:boolean;returning:boolean;waiting:boolean};
export function dryStep({phys,game,core,body,model,cargo,frame,ready,weather}:Inputs){
 const w=phys.world,stand=new R.Capsule(.56,.30),occupied=new R.Cuboid(1.70,1.104,1.145);
 const rims=model.children.filter((m):m is T.Mesh<T.BoxGeometry,T.MeshLambertMaterial>=>
   m instanceof T.Mesh&&m.material?.color?.getHex()===0xcd9b59);
 const solid=(c:R.Collider)=>c.isEnabled()&&!c.isSensor()&&c.handle!==phys.capsule.handle;
 const other=(c:R.Collider)=>solid(c)&&c.handle!==body.handle;
 const stream=()=>{
   if(phys.center!=="1,-3"||phys.chunks.size!==9)return false;
   for(let i=0;i<3;i++)for(let j=-4;j<=-2;j++){
     const chunk=phys.chunks.get(i+","+j);
     if(!chunk?.length||!chunk[0].isValid()||!solid(chunk[0]))return false;
   }
   return true;
 };
 function dry(p:Vec){
   return core.layer(p)==="L0"&&core.identify(p)===region&&!core.inside(p)&&
     !waters.sample(p,game.time)&&!waters.surface(p.x,p.z,game.time);
 }
 function ground(where:Vec,rail:Frame,actual=false){
   if(!stream()||!where.toArray().every(Number.isFinite)||Math.abs(where.x-measured.x)>.50||Math.abs(where.z-measured.z)>.50)return null;
   const owner=phys.chunks.get("1,-3")![0];
   const origin=owner.translation(),rot=owner.rotation();
   if(owner.parent()||owner.shapeType()!==R.ShapeType.HeightField||origin.x!==48||origin.z!==-80||origin.y!==0||
      Math.abs(rot.w)!==1||owner.heightfieldNRows()!==32||owner.heightfieldNCols()!==32)return null;
   const ray=(p:Vec,h:number,len:number)=>w.castRayAndGetNormal(new R.Ray(p.clone().addScaledVector(up,h),down),
      len,true,undefined,undefined,undefined,undefined,solid);
   const h=actual?.30:1,hit=ray(where,h,actual?.48:5);
   if(!hit||hit.collider!==owner||hit.normal.y<.84||actual&&Math.abs(hit.timeOfImpact-.30)>.09)return null;
   const center=where.clone().addScaledVector(up,h-hit.timeOfImpact);
   const heights=owner.heightfieldHeights(),scale=owner.heightfieldScale();
   if(scale.x!==32||scale.y!==1||scale.z!==32)return null;
   if(heights.length!==1089)return null;
   const e=disk(center.x,center.z,(i,j)=>{
     const level=heights[33*(i-32)+j+96];
     return level===Math.fround(height(i,j))?level:NaN;
   });
   if(!(e.tiles>0&&e.normalY>=.84&&Math.max(e.max-center.y,center.y-e.min)<=.09))return null;
   for(let i=0;i<=32;i++){
     const k=i*Math.PI/16;
     const p=i===32?center.clone():center.clone().add(new V(.30*Math.cos(k),0,.30*Math.sin(k)));
     const q=ray(p,.30,.48);
     if(!q||q.collider!==owner||!(q.normal.y>=.84&&Math.abs(.30-q.timeOfImpact)<=.09)||
        !dry(p.addScaledVector(up,.30-q.timeOfImpact)))return null;
   }
   const foot=actual?where.clone():center.clone().addScaledVector(up,.015);
   const approach=rail.p.clone().addScaledVector(rail.right,-2.02).addScaledVector(rail.u,.50);
   if(!(approach.distanceTo(center)<=1.36&&approach.distanceTo(foot)<=1.36)||
     w.intersectionWithShape(foot.clone().addScaledVector(up,.86),upright,stand,undefined,undefined,undefined,undefined,solid))return null;
   const location=core.locate(foot,0);
   if(location.region!==region||location.layer!=="L0")return null;
   const restored=core.restore(location);
   if(!restored||restored.distanceTo(foot)>.045||!stream())return null;
   return foot;
 }
 function geometry(s:number){
   if(!inPatch(s)||!ready(s)||!stream()||!body.isValid()||!solid(body)||body.parent()||
      body.shapeType()!==R.ShapeType.Cuboid||rims.length!==2||!model.visible)return null;
   const f=frame(s),p=f.p.clone().addScaledVector(f.u,.63);
   const half=body.halfExtents();
   if(f.u.distanceTo(up)>.00001||p.distanceTo(body.translation())>.00005||
      new V(half.x,half.y,half.z).distanceTo(new V(1.2,.36,.65))>.00001||
      Math.abs(f.q.dot(new T.Quaternion().copy(body.rotation())))<.99999)return null;
   const center=f.p.clone().addScaledVector(f.u,1.456);
   if(w.intersectionWithShape(center,f.q,occupied,undefined,undefined,undefined,undefined,other))return null;
   for(const ds of [-.04,.04]){
     const end=frame(s+ds);
     if(w.castShape(center,f.q,end.p.clone().addScaledVector(end.u,1.456).sub(center),occupied,.022,1,true,
       undefined,undefined,undefined,undefined,other))return null;
   }
   const bars=[];
   for(const [i,m] of rims.entries()){
     const center=m.getWorldPosition(new V()),q=m.getWorldQuaternion(new T.Quaternion()),size=m.getWorldScale(new V());
     if(!m.visible||m.parent!==model||size.distanceTo(new V(2.36,.064,.10))>.00001||q.angleTo(f.q)>.00001||
        center.distanceTo(f.p.clone().addScaledVector(f.u,1.01).addScaledVector(f.right,i?.58:-.58))>.00005)return null;
     bars.push({center,q,shape:new R.Cuboid(size.x/2,size.y/2,size.z/2)});
   }
   return {f,bars};
 }
 // Conservative predictive refusal for loose bodies and carriers. The world query below
 // still sees every solid at its actual position, including static props and the real cart.
 function motionSafe(a:Vec,b:Vec,duration:number){
   const min=a.clone().min(b).add(new V(-.30,0,-.30));
   const max=a.clone().max(b).add(new V(.30,2.15,.30));
   let safe=true;
   w.forEachRigidBody(rb=>{
     if(!safe||rb===phys.body||rb.isFixed()||!rb.isEnabled()||rb.isSleeping())return;
     const vel=new V().copy(rb.linvel()),p=new V().copy(rb.translation()),next=rb.isKinematic()?new V().copy(rb.nextTranslation()):p;
     const end=p.clone().addScaledVector(vel,duration);
     if(rb.isKinematic()&&p.equals(next)&&p.equals(end)&&new V().copy(rb.angvel()).lengthSq()===0&&
        new T.Quaternion().copy(rb.rotation()).angleTo(new T.Quaternion().copy(rb.nextRotation()))<.00001)return;
     // Includes objects with pending position-based targets and free fall during the transfer.
     const variable=rb.isDynamic()?4.905*duration*duration:0;
     for(let i=0;i<rb.numColliders();i++){
       const c=rb.collider(i);
       if(!solid(c))continue;
       let r=Infinity;
       switch(c.shapeType()){
         case R.ShapeType.Cuboid:{const h=c.halfExtents();r=Math.hypot(h.x,h.y,h.z);break;}
         case R.ShapeType.Ball:r=c.radius();break;
         case R.ShapeType.Capsule:case R.ShapeType.Cylinder:case R.ShapeType.Cone:r=c.halfHeight()+c.radius();break;
       }
       r+=p.distanceTo(c.translation())+.010;
       if(entersCorridor(p,next,min,max,r)||entersCorridor(p,end,min,max.clone().addScaledVector(up,variable),r)){safe=false;break;}
     }
   });
   return safe;
 }
 function clear(a:Vec,b:Vec,g:NonNullable<ReturnType<typeof geometry>>){
   const o=a.clone().addScaledVector(up,.897),v=b.clone().sub(a);
   if(w.castShape(o,upright,v,cargo,.01,1,true,undefined,undefined,undefined,undefined,solid))return false;
   return g.bars.every(m=>!cargo.castShape(o,upright,v,m.shape,m.center,m.q,zero,.01,1,true));
 }
 const point=(q:Step55,i:number)=>point55(q.seat,q.foot,i);
 function sweep(q:Step55,g:NonNullable<ReturnType<typeof geometry>>,start:number,end:number){
   const sign=Math.sign(end-start);
   if(!motionSafe(point(q,start),point(q,end),Math.max(1,Math.abs(end-start))/60))return false;
   let a=point(q,start);
   for(let i=start;i!==end;i+=sign){
     const b=point(q,i+sign);
     if(a.distanceToSquared(b)>0&&(!clear(a,b,g)||!clear(b,a,g)))return false;
     a=b;
   }
   return true;
 }
 function plan(s:number,seat:Vec,board:boolean):Step55|null{
   if(!weather()||phys.support||!inPatch(s)||game.air||game.swim||game.fly||game.climb||game.health<=0)return null;
   if(board&&(!phys.grounded||!phys.capsule.isEnabled()||game.p.distanceTo(measured)>.50))return null;
   const g=geometry(s);
   if(!g)return null;
   const target=g.f.p.clone().addScaledVector(g.f.right,-3.15).addScaledVector(g.f.f,.02);
   const anchor=ground(target,g.f);
   if(!anchor||anchor.distanceTo(measured)>.30||board&&game.p.distanceTo(anchor)>.18)return null;
   const foot=board?ground(game.p,g.f,true):anchor;
   if(!foot)return null;
   const index=board?total:0;
   const q={s,seat,foot,index,previous:index,board,returning:false,waiting:false};
   return sweep(q,g,0,total)?q:null;
 }
 function advance(q:Step55){
   const g=geometry(q.s);
   q.previous=q.index;
   const goal=q.board?0:total,origin=total-goal;
   const safeTo=(end:number)=>{
     if(!g)return false;
     if(end===total){
       const foot=ground(q.foot,g.f,true);
       if(!foot||foot.distanceTo(q.foot)>.045)return false;
     }
     return sweep(q,g,q.index,end);
   };
   if(!q.returning&&(!weather()||!safeTo(goal)))q.returning=true;
   const dest=q.returning?origin:goal;
   q.waiting=q.returning&&!safeTo(dest);
   if(!q.waiting)q.index+=Math.sign(dest-q.index);
   const done=!q.waiting&&q.index===dest;
   return {p:point(q,q.index),seat:done&&dest===0,land:done&&dest===total};
 }
 return {plan,advance};
}
