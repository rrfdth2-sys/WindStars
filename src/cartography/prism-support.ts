import * as T from "three";
import type { Physics } from "../physics";
import type { Study } from "./geology";
type XYZ=[number,number,number];
const keys={siding:"loading-bay",frame:"entry-collar"} as const;
const points:{
  id:string; source:string; start:XYZ; direction:XYZ; range:[number,number]; size:number; roof?:true
}[]=[
  {id:"siding-wall",source:keys.siding,start:[-116.50,-7.26,-97.57],direction:[0,.42,-1],range:[1.88,2.02],size:.12},
  {id:"siding-hoist",source:keys.siding,start:[-111.1784,-5.715,-96.14],direction:[0,1,0],range:[5.1,5.45],size:.067,roof:true},
  {id:"collar-west",source:keys.frame,start:[-115.75,-7.22,-85.37],direction:[-.16,.36,1],range:[3.37,3.59],size:.12},
  {id:"collar-east",source:keys.frame,start:[-110.25,-7.22,-85.37],direction:[.16,.36,1],range:[3.31,3.54],size:.12},
];
// Attached trim only. The measured B19 shell, fixed loading line, fixture
// colliders and historic walkable envelopes stay exactly where they were.
export function mountPrismSupports(scene:T.Scene,shell:T.Mesh,phys:Physics,plan:Study,material:T.Material) {
  const active=new Set((plan.fittings??[]).filter(f=>f.support==="prism-anchors-v1").map(f=>f.id));
  if(!active.size)return;
  shell.updateWorldMatrix(true,false);
  phys.world.updateSceneQueries();
  const pos:number[]=[], col:number[]=[], idx:number[]=[], tag:number[]=[], bleed:number[]=[];
  const report:{id:string;source:string;start:number[];joint:number[];rock:number[];length:number;rayDelta:number;clearance:number;samples:number}[]=[];
  const V=(v:XYZ)=>new T.Vector3(...v);
  const box=(a:T.Vector3,b:T.Vector3,w:number,h:number,color:number,trait:number)=>{
    const n=b.clone().sub(a).normalize();
    const reference=Math.abs(n.y)>.9?new T.Vector3(1,0,0):new T.Vector3(0,1,0);
    const across=reference.cross(n).normalize().multiplyScalar(w), side=n.clone().cross(across).normalize().multiplyScalar(h);
    const start=pos.length/3;
    for(const which of [a,b])for(const [i,j] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
      pos.push(...which.clone().addScaledVector(across,i).addScaledVector(side,j).toArray());
      col.push(...new T.Color(color).toArray());
      tag.push(trait,.83);
      bleed.push(0,0,0);
    }
    for(const [i,j,k,l] of [[0,1,2,3],[4,7,6,5],[0,4,5,1],[1,5,6,2],[2,6,7,3],[3,7,4,0]])
      idx.push(start+i,start+j,start+k,start+i,start+k,start+l);
  };
  for(const link of points.filter(p=>active.has(p.source))){
    const from=V(link.start), dir=V(link.direction).normalize(), [lo,hi]=link.range;
    const r=new T.Raycaster(from,dir,lo,hi), hit=r.intersectObject(shell,false)[0];
    if(!hit?.face||Math.abs(hit.face.normal[link.roof?"y":"z"])<.6)throw Error("折光矿厅未命中测过的原岩接点 "+link.id);
    const stop=hit.point.clone(), inset=.22;
    const proof=stop.clone().addScaledVector(dir,-inset);
    const rayDelta=Math.abs(phys.ray(proof,dir,.26)-inset);
    if(rayDelta>.014)throw Error("可见岩面和原物理岩面不一致 "+link.id);
    let samples=0;
    // The first tenth is the existing beam lap; omit the drilled rock end.
    for(let i=2;i<=8;i++){
      const pt=from.clone().lerp(stop,i/10);
      if(phys.canStand(pt))throw Error("斜撑不可占据旧可站高点 "+link.id);
      samples++;
    }
    const start=from.clone().addScaledVector(dir,-.041), wall=stop.clone().addScaledVector(dir,.16);
    const clearance=Math.min(start.y,stop.y)-link.size-(-9.7);
    if(clearance<2.25)throw Error("新增支撑不能下伸进入旧通行带 "+link.id);
    // Wooden tensile brace (iron hoist on the wide-span coarse bay), mouth
    // collar and rock shoe overlap their surveyed bearing surfaces.
    box(start,wall,link.size,link.size*.75,link.roof?0x483843:0x9d603f,link.roof?6:5);
    box(start.clone().addScaledVector(dir,.035),start.clone().addScaledVector(dir,.19),link.size+.042,link.size*.75+.039,0x544056,6);
    box(stop.clone().addScaledVector(dir,-.185),wall,link.size+.058,link.size*.75+.055,0x534254,6);
    report.push({id:link.id,source:link.source,start:start.toArray(),joint:from.toArray(),rock:stop.toArray(),length:hit.distance,rayDelta,clearance,samples});
  }
  const g=new T.BufferGeometry();
  g.setAttribute("position",new T.Float32BufferAttribute(pos,3));
  g.setAttribute("color",new T.Float32BufferAttribute(col,3));
  g.setAttribute("stratum",new T.Float32BufferAttribute(tag,2));
  g.setAttribute("bleed",new T.Float32BufferAttribute(bleed,3));
  g.setIndex(idx);g.computeVertexNormals();
  const supports=new T.Mesh(g,material);
  supports.name="network/prism-anchored-fittings";
  supports.userData.dynamic=true;
  supports.userData.survey=report;
  scene.add(supports);
}
