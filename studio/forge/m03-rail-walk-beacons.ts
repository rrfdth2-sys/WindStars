import * as T from "three";
type Point=readonly [number,number,number];
export type Beacon={at:number;side:1|-1;kind:"lamp"|"survey"|"work";yawOffset:number};
// No physics bodies or extra lights: the accepted walking path stays unchanged.
export function mountRailWalkBeacons(scene:T.Scene,path:readonly Point[],choices:readonly Beacon[]){
 const root=new T.Group();root.name="m03.rail-walk.beacons";
 const batches=new Map<string,{geometry:T.BufferGeometry;material:T.Material;matrix:T.Matrix4[]}>();
 const shade=new T.MeshLambertMaterial({color:0x3b3028}),iron=new T.MeshLambertMaterial({color:0x544d42}), amber=new T.MeshBasicMaterial({color:0xf8b65c}),ochre=new T.MeshLambertMaterial({color:0x8b795e});
 const cube=new T.BoxGeometry(1,1,1),stone=new T.DodecahedronGeometry(1,0);
 const ids=new Set<number>(),actual:{id:string;position:number[];kind:string}[]=[];
 const item=(k:string,p:T.Vector3,theta:number,scale:T.Vector3,g:T.BufferGeometry,m:T.Material)=>{
   const list=batches.get(k)??{geometry:g,material:m,matrix:[]};
   list.matrix.push(new T.Matrix4().compose(p,new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),theta),scale));
   batches.set(k,list);
 };
 for(const q of choices){
  if(!Number.isInteger(q.at)||q.at<5||q.at>=path.length-3||ids.has(q.at)||![-1,1].includes(q.side)||!Number.isFinite(q.yawOffset))throw Error("Invalid M03 beacon datum");
  ids.add(q.at);
  const [x,y,z]=path[q.at],a=path[q.at-1],b=path[q.at+1],dx=b[0]-a[0],dz=b[2]-a[2],m=Math.hypot(dx,dz);
  if(m<1e-6||![x,y,z].every(Number.isFinite))throw Error("Missing surveyed path marker datum");
  const off=.43*q.side,p=new T.Vector3(x-dz/m*off,y-.018,z+dx/m*off),theta=Math.atan2(-dz,dx)+q.yawOffset;
  const add=(k:string,h:number,s:number[],g:T.BufferGeometry,mat:T.Material)=>item(k,p.clone().add(new T.Vector3(0,h,0)),theta,new T.Vector3(...s),g,mat);
  if(q.kind==="lamp"){
   add("posts",.30,[.075,.6,.075],cube,shade);add("fixtures",.65,[.145,.135,.13],cube,amber);add("hats",.74,[.21,.044,.17],cube,iron);
  }else if(q.kind==="survey"){
   add("stone",.10,[.13,.11,.11],stone,ochre);add("chips",.22,[.075,.025,.07],cube,amber);
  }else if(q.kind==="work"){
   add("crates",.105,[.21,.21,.19],cube,shade);add("hats",.216,[.22,.027,.20],cube,iron);
  }else throw Error("Unknown M03 beacon variant");
  actual.push({id:"m03.blue-south."+q.at,position:p.toArray(),kind:q.kind});
 }
 for(const {geometry,material,matrix} of batches.values()){
  const inst=new T.InstancedMesh(geometry,material,matrix.length);
  matrix.forEach((m,i)=>inst.setMatrixAt(i,m));inst.computeBoundingSphere();root.add(inst);
 }
 scene.add(root);
 return {actual,drawGroups:batches.size,instances:[...batches.values()].reduce((n,x)=>n+x.matrix.length,0),colliders:0};
}
