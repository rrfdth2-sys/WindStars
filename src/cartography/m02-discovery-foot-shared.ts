import * as T from "three";
import R from "@dimforge/rapier3d-compat";
import {pool} from "./water/map";
import type {Physics} from "../physics";
import assets from "../../studio/examples/m02/discovery-dry-pocket.sealed.json";
const L=-87.85,H=-86.15,B=-26,TOP=-23.65,Z=-156;
type Vtx={p:number[];attr:number[][]};
export function cropDiscoveryDoor(g:T.BufferGeometry){
 const idx=g.index, p=g.getAttribute("position");
 if(!idx||idx.count!==16810*3||!p)throw Error("discovery original wall mesh fingerprint rejected");
 const names=Object.keys(g.attributes).filter(n=>n!=="position"), attributes=names.map(n=>g.getAttribute(n));
 const out=Array.from(p.array),attr=attributes.map(a=>Array.from(a.array)),indices:number[]=[];
 function clip(poly:Vtx[],at:number,axis:number,above:boolean){
  const next:Vtx[]=[];for(let i=0;i<poly.length;i++){
   const a=poly[i],b=poly[(i+1)%poly.length],d=(a.p[axis]-at)*(above?1:-1),w=(b.p[axis]-at)*(above?1:-1);
   if(d>=0)next.push(a);
   if((d<0)!==(w<0)){const lerp=(x:number[],y:number[])=>x.map((v,k)=>v+(y[k]-v)*d/(d-w));
    next.push({p:lerp(a.p,b.p),attr:a.attr.map((v,k)=>lerp(v,b.attr[k]))});}
  }return next;
 }
 const area=(t:Vtx[])=>new T.Vector3(t[1].p[0],t[1].p[1],t[1].p[2]).sub(new T.Vector3(t[0].p[0],t[0].p[1],t[0].p[2])).cross(new T.Vector3(t[2].p[0],t[2].p[1],t[2].p[2]).sub(new T.Vector3(t[0].p[0],t[0].p[1],t[0].p[2]))).length()/2;
 let changed=0,removed=0;
 for(let i=0;i<idx.count;i+=3){
  const keys=[idx.getX(i),idx.getX(i+1),idx.getX(i+2)];
  const v=keys.map(k=>({p:[p.getX(k),p.getY(k),p.getZ(k)],attr:attributes.map(a=>Array.from(a.array.slice(k*a.itemSize,(k+1)*a.itemSize)))}));
  const xs=v.map(v=>v.p[0]),ys=v.map(v=>v.p[1]);
  if(!v.every(t=>Math.abs(t.p[2]-Z)<1e-6)||Math.min(...xs)>=H||Math.max(...xs)<=L||Math.min(...ys)>=TOP||Math.max(...ys)<=B){
   indices.push(...keys);continue;
  }
  const mid=clip(clip(v,L,0,true),H,0,false),pieces=[clip(v,L,0,false),clip(v,H,0,true),clip(mid,B,1,false),clip(mid,TOP,1,true)];
  let kept=0;
  for(const q of pieces)for(let j=1;j+1<q.length;j++){
   const tri=[q[0],q[j],q[j+1]],a=area(tri);if(a<1e-10)continue;
   kept+=a;
   for(const v of tri){indices.push(out.length/3);out.push(...v.p);v.attr.forEach((x,k)=>attr[k].push(...x));}
  }changed++;removed+=area(v)-kept;
 }
 if(changed!==4||Math.abs(removed-3.995)>1e-5)throw Error("discovery targeted door no longer matches exact four old faces");
 // Single Float32 position + index stream for renderer and Rapier. Never
 // splice the visible shell and collision shell through separate code.
 g.setAttribute("position",new T.Float32BufferAttribute(out,3));
 for(const [i,n] of names.entries())g.setAttribute(n,new T.Float32BufferAttribute(attr[i],attributes[i].itemSize));
 g.setIndex(indices);g.computeVertexNormals();
 return {vertices:Array.from(g.getAttribute("position").array),indices,changed,removed};
}
export const DISCOVERY_FOOT_ANCHOR=Object.freeze({
 version:1, region:"windstars.base.network.m02-discovery-foot-v1", layer:"L-2" as const,
 origin:Object.freeze([-88,-26,-157] as const), maxGroundGapM:.12,
});
const walkingGround=new WeakMap<Physics,Set<number>>();
// Both the region footprint and the visual floor come from the same tested
// parts. A downward ray must first hit a walkable part, not any nearby rock.
export function discoveryFootGround(phys:Physics,p:T.Vector3){
 const handles=walkingGround.get(phys);
 if(!handles||!Number.isFinite(p.x+p.y+p.z)||p.x< -88.5||p.x> -64.8||
    p.y< -26.5||p.y> -23.5||p.z< -161.2||p.z> -153.1||pool(p))return null;
 const head=p.y+.20;
 const hit=phys.world.castRay(new R.Ray({x:p.x,y:head,z:p.z},{x:0,y:-1,z:0}),.42,true,undefined,undefined,phys.capsule);
 if(!hit||!handles.has(hit.collider.handle))return null;
 const y=head-hit.timeOfImpact;
 return Math.abs(y-p.y)<=DISCOVERY_FOOT_ANCHOR.maxGroundGapM?y:null;
}
type Part={id:string;p:number[];q:number[];size:number[]};
export function mountDiscoveryFootPreview(scene:T.Scene,phys:Physics){
 const parts=assets.parts as Part[],root=new T.Group();root.name="m02.discovery.dry-foot.sealed";
 const material=new T.MeshLambertMaterial({color:0x565a61});
 const walk=import.meta.env.VITE_WS_M02_DISCOVERY_WALK_TEST==="1";
 // In the private walk-only QA build remove just the entrance pane;
 // car-edge cap, native rail buffers, and all remaining parts stay literal.
 if(walk&&parts.filter(p=>p.id==="rail-cap-no-boarding").length!==1)
   throw Error("Missing physical railway-side protection");
 const cube=new T.BoxGeometry(1,1,1),inst=new T.InstancedMesh(cube,material,parts.length+Number(!walk));
 const handles=new Set<number>();
 const stamp=(i:number,{id,p,q,size}:Part)=>{
  const a=new T.Vector3(p[0],p[1],p[2]),b=new T.Quaternion(q[0],q[1],q[2],q[3]),c=new T.Vector3(size[0],size[1],size[2]);
  inst.setMatrixAt(i,new T.Matrix4().compose(a,b,c));
  const collider=phys.world.createCollider(R.ColliderDesc.cuboid(c.x/2,c.y/2,c.z/2).setTranslation(a.x,a.y,a.z).setRotation(b));
  if(id==="pad"||id==="dry-tail-floor")handles.add(collider.handle);
 };
 for(const [i,p] of parts.entries())stamp(i,p);
 // Hold runtime access until the identity, cold start and all user controls
 // are proved in-browser. Real pane closes the exact visual hole in this phase.
 if(!walk)stamp(parts.length,{id:"original-portal-preview-closed",p:[(L+H)/2,(B+TOP)/2,Z],q:[0,0,0,1],size:[H-L+.03,TOP-B,.21]});
 inst.computeBoundingSphere();root.add(inst);scene.add(root);
 walkingGround.set(phys,handles);
 root.userData.portOpen=walk;root.userData.newSaveIdentity=DISCOVERY_FOOT_ANCHOR;
}
