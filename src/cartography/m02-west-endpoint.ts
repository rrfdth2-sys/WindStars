import * as T from "three";
import type {Physics} from "../physics";
import {height} from "../land";
// Disposable upper endpoint only; no tower, route, elevator or lower structures.
export function mountUpperEndpoint(scene:T.Scene,phys:Physics){
 const vertices:number[]=[],indices:number[]=[];
 for(let i=0;i<=10;i++){
   const x=222+i/10,y=28.42946-.206*i/10;
   vertices.push(x,y,178.25,x,y,179.75);
   if(i){const a=2*(i-1),b=2*i;indices.push(a,a+1,b,b,a+1,b+1);}
 }
 const g=new T.BufferGeometry();
 g.setAttribute("position",new T.Float32BufferAttribute(vertices,3));
 g.setIndex(indices);g.computeVertexNormals();
 const board=new T.MeshStandardMaterial({color:0x80583c,side:T.DoubleSide});
 scene.add(new T.Mesh(g,board));phys.shell(vertices,indices,0);
 for(const x of [222.04,222.48])for(const z of [178.40,179.60]){
   const base=height(x,z),top=28.42946-.206*(x-222),d=top-base;
   if(d<=0)throw new Error("upper ramp lost footing");
   const p=new T.Mesh(new T.BoxGeometry(.14,d,.14),board);
   p.position.set(x,(base+top)/2,z);scene.add(p);phys.box(x,(base+top)/2,z,.14,d,.14);
 }
 for(const z of [178.24,179.76]){
   const p=new T.Mesh(new T.BoxGeometry(1,.12,.06),board);
   p.position.set(222.5,28.36,z);scene.add(p);phys.box(222.5,28.36,z,1,.12,.06);
 }
}
