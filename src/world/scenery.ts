import * as T from "three";
import { height } from "../land";
import { time } from "../sky";
import type { Physics } from "../physics";
import { ridgeY } from "./ferry";

// Display-only prefab registry. Coordinates and navigation remain owned by WorldCore.
export function scenery(scene:T.Scene, phys:Physics, collection:T.Object3D){
 const batches=new Map<string,{name:string,transforms:T.Matrix4[]}>();
 const item=new T.Object3D();
 const place=(name:string,x:number,z:number,scale:number,angle=0,y=height(x,z),slope=false)=>{
    const key=[name,Math.floor(x/48),Math.floor(z/48),Math.floor(y/48)].join("/");
    if(!batches.has(key))batches.set(key,{name,transforms:[]});
    item.position.set(x,y,z);item.scale.setScalar(scale);item.rotation.set(0,angle,0);
    if(slope){
       const up=new T.Vector3(height(x-.5,z)-height(x+.5,z),1,height(x,z-.5)-height(x,z+.5)).normalize();
       item.quaternion.premultiply(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),up));
    }
    item.updateMatrix();batches.get(key)!.transforms.push(item.matrix.clone());
 };
 // Orchard, gate sentinels, summit pines and the sacred tree on the high terrace.
 const trees:[string,number,number,number,number,number?][]=[
   ["CommonTree_1",53,112,1.2,1.9],["CommonTree_1",70,111,1.45,.63],
   ["Pine_2",68,103,1.25,.3],["Pine_2",52,101,1.47,.85],
   ["TwistedTree_1",-150,-19,.78,-.3],["CommonTree_1",-139,-21,1.47,.1],
   ["Pine_2",-137,-43,1.63,.8],["Pine_2",-150,-48,1.3,2.4],
   ["TwistedTree_1",-149,-91,.8,0],["Pine_2",-139,-88,1.59,1.23],
   ["Pine_2",153,-137,.92,1.3,ridgeY],["TwistedTree_1",175,-205,.65,2.54,112],
   ["CommonTree_1",124,-236,1.3,2.3,100],
 ];
 for(const [id,x,z,s,a,y=height(x,z)] of trees){
   place(id,x,z,s,a,y-.05);
   phys.disc(x,y+2*s,z,(id==="TwistedTree_1"?1.05:.34)*s,2.15*s);
 }
 for(const x of [56,66,75,80]){
    place("Prop_WoodenFence_Single",x,117.75,1,0,height(x,117.75)-.07,true);
    phys.box(x,height(x,117.75)+.31,117.75,2,.71,.12);
 }
 place("Prop_Wagon",66.2,113.45,.85,Math.PI/2);
 phys.box(65.37,6.94,113.45,3.15,1.15,1.46);
 for(const [x,y,z,s] of [[62.98,6.5,113.45,.79],[57.5,6.5,113.45,.92],[-145.86,-9.7,-77,.74],[-141.2,-9.7,-80,.84]]){
   place("Prop_Crate",x,z,s,.16,y);phys.box(x,y+s*.53,z,s,s*1.06,s,.16);
 }
 for(const [x,y,z] of [[56.1,12.8,112.6],[65,13.3,112.56],[-147,13.5,-23.1],[-141.4,13.5,-23.1],[-141.5,11.8,-38.5],[-146.5,11.8,-38.5]]){
    place("Prop_Vine1",x,z,1.2,0,y);
 }
 for(let i=0;i<14;i++){
   const x=53.5+i*2.14,z=116+.09*Math.sin(i);
   place("RockPath_Round_Wide",x,z,1.04,Math.PI*(i%2),height(x,z)+.016,true);
 }
 for(let i=0;i<8;i++)place("RockPath_Round_Wide",-144,-21.8-i*2.11,1.06,i%2*Math.PI,height(-144,-21.8-i*2.11)+.03,true);
 for(const s of [-1,1]){
   for(let i=0;i<8;i++){
     const x=-144+s*(3.6+.68*Math.sin(i*2.4)), z=-40-i*2.21;
     const size=.59+.34*Math.cos(i)**2;
     place(i%2?"Rock_Medium_1":"Rock_Medium_3",x,z,size,i*.7,8.02);
     phys.disc(x,8.6,z,size,.68);
     place("Fern_1",x,z,.23,i*.8,8.57);
   }
   for(let j=0;j<6;j++){
     const x=-144+s*(3.9+j*.76),z=-22+j*.8;
     place(j%2?"Bush_Common_Flowers":"Fern_1",x,z,j%2?.8:.24,j*1.7);
   }
   for(const x of [61,82]){
     for(let j=0;j<5;j++)place(j%2?"Flower_3_Group":"Bush_Common_Flowers",x+s*(2.85+j*.67),114.46+.21*Math.sin(j*2),j%2?.39:.54,j*2);
   }
   for(let i=0;i<9;i++){
     const a=s*(.5+i*.28);
     place(i%2?"Flower_3_Group":"Bush_Common_Flowers",171+6.6*Math.cos(a),-208+6.6*Math.sin(a),i%2?.48:.76,i*2,112);
     if(i>2)place("Fern_1",130+Math.sin(a)*8,-233+Math.cos(a)*8,.39,i,100);
   }
 }
 const swaying=new Set<T.Material>();
 for(const [key,{name,transforms}] of batches){
   const model=collection.getObjectByName(name);
   if(!model)throw Error("Missing asset "+name);
   model.traverse(part=>{
     if(!(part instanceof T.Mesh))return;
     const mat=part.material as T.MeshStandardMaterial;
     if(/Leaves|Flowers|Vine/.test(mat.name)&&!swaying.has(mat)){
        swaying.add(mat);
        mat.customProgramCacheKey=()=>"windstars-foliage";
        mat.onBeforeCompile=(shader)=>{
         shader.uniforms.windTick=time;
         shader.vertexShader="uniform float windTick;\n"+shader.vertexShader.replace("#include <begin_vertex>",`
           #include <begin_vertex>
           float sway=.018*max(position.y,0.)*sin(windTick*1.57+instanceMatrix[3].x*.66+position.z*.53);
           transformed.x+=sway;
           transformed.z+=sway*.31;
         `);
        };
     }
     const cluster=new T.InstancedMesh(part.geometry,mat,transforms.length);
     cluster.name="cc0/"+key;
     transforms.forEach((matrix,i)=>cluster.setMatrixAt(i,matrix));
     cluster.castShadow=cluster.receiveShadow=true;
     cluster.computeBoundingSphere();scene.add(cluster);
   });
 }
}
