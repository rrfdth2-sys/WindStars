import * as T from "three";
import type {Physics} from "../physics";
import {offsetAt,walkingBand,type Fitting,type Study} from "./geology";
import {cellAt} from "./cells";

type XYZ=[number,number,number];
type FitPin={id:string;at:[number,number];along:"x"|"z";span:number};
const pins:FitPin[]=[
 {id:"west-brace",at:[-122,-104.7],along:"z",span:4.59},
 {id:"east-brace",at:[-92,-106.4],along:"z",span:4.46},
 {id:"crosscut-west",at:[-113,-113],along:"x",span:4.39},
 {id:"crosscut-east",at:[-102,-113],along:"x",span:4.55},
];
const atlas=[
 [0,1,2,3],[4,7,6,5],[0,4,5,1],[1,5,6,2],[2,6,7,3],[3,7,4,0],
] as const;
const V=(point:XYZ)=>new T.Vector3(...point);
// Existing fitted beam records stay byte-identical. This mounts measured
// bearings only; no topology, route, marker, shelf or old shell mutation.
export function mountMinersLoopShoring(scene:T.Scene,shell:T.Mesh,phys:Physics,plan:Study,material:T.Material){
 if(!plan.preserveLegacy)return;
 const records=pins.map(p=>plan.fittings?.find(f=>f.id===p.id&&f.kind==="brace"&&f.along===p.along&&
   f.span===p.span&&f.at[0]===p.at[0]&&f.at[1]===p.at[1]&&!f.support));
 if(records.some(o=>!o))return;
 const ground=scene.getObjectByName("network/rock");
 if(!ground)return;
 const stock=[ground,shell];stock.forEach(m=>m.updateWorldMatrix(true,false));
 phys.world.updateSceneQueries();
 const pos:number[]=[],indices:number[]=[],colors:number[]=[],traits:number[]=[],bleed:number[]=[];
 const bearing:{id:string;sides:{side:number;foot:XYZ;footDelta:number;wall:XYZ[];roof:XYZ[];roofDelta:number}[]}[]=[];
 const held:{id:string;reason:string}[]=[];
 const wheelup=new T.Vector3(0,1,0);
 const need=(b:boolean,c:string)=>{if(!b)throw Error(c);};
 function add(points:XYZ[],color:number,kind:number){
  const start=pos.length/3,tint=new T.Color(color).toArray();
  points.forEach(p=>{pos.push(...p);colors.push(...tint);traits.push(kind,.83);bleed.push(0,0,0);});
  // The two opposed wall strips enumerate front/back in mirror order.
  // Normalize the XZ winding before emitting either renderer or collider.
  const signedArea=points.slice(0,4).reduce((sum,p,i)=>{
   const q=points[(i+1)%4];return sum+p[0]*q[2]-q[0]*p[2];
  },0);
  need(Math.abs(signedArea)>.001,"degenerate-bearing-footprint");
  for(const [a,b,c,d] of atlas){
   if(signedArea>0)indices.push(start+a,start+b,start+c,start+a,start+c,start+d);
   else indices.push(start+a,start+c,start+b,start+a,start+d,start+c);
  }
 }
 for(const f of records as Fitting[]){
  const sizes=[pos.length,indices.length,colors.length,traits.length,bleed.length];
  try{
   const cell=cellAt(...f.at);
   if(cell?.id!=="miners-loop"||cell.layer!=="L-1")throw Error("wrong-old-cell");
   const base=cell.floor(...f.at),lip=f.span*.5;
   need(Math.abs(base+9.7)<.02&&walkingBand===2.23,"old-floor-datum");
   const point=(s:number,a:number,h:number):XYZ=>{const [x,z]=offsetAt(f,s,a);return [x,base+h,z];};
   const hit=(from:XYZ,dir:T.Vector3,max:number,normal:(n:T.Vector3)=>boolean,reason:string)=>{
    const start=V(from);
    const test=new T.Raycaster(start,dir,.004,max).intersectObjects(stock,false)[0];
    if(!test?.face||!normal(test.face.normal))throw Error(reason);
    const delta=Math.abs(phys.ray(start,dir,max)-test.distance);
    if(delta>.015)throw Error(reason+"-render-physics-disagreement");
    return {at:test.point.toArray() as XYZ,delta,distance:test.distance};
   };
   const sides=[];
   for(const side of [-1,1]){
    const wallDir=V(point(0,side,0)).sub(V(point(0,0,0))).normalize();
    const wall:XYZ[]=[];
    // The toe and below-head timber face sit mostly in the sampled rock
    // cheek; only a narrow face is exposed. Never duplicate collision in
    // the old walkable open strip to disguise a floating post.
    function strip(h:number,w:number,embed:number,exposed:number):XYZ[]{
     // Native west/east vault shoulders slope in above walkingBand.
     // Grounded posts keep the vertical-wall gate. Only their final
     // two bound faces may seat in a surveyed inward rock shoulder.
     const shoulder=f.along==="z"&&side===1&&h>=2.29&&h<=2.30;
     return [-w,w].flatMap((s,i)=>{
      const a=point(s,side*(lip-.14),Math.max(.14,h)),
       q=hit(a,wallDir,1.35,n=>shoulder
        ?n.dot(wallDir)>.59&&n.y>=0&&n.y<.82
        :Math.abs(n.dot(wallDir))>.55&&Math.abs(n.y)<.46,
        shoulder?"upper-rock-shoulder":"wall-cheek");
      need(q.distance>.25&&q.distance<1.15,"wall-footprint");
      wall.push(q.at);
      const front=V(q.at).addScaledVector(wallDir,-exposed),back=V(q.at).addScaledVector(wallDir,embed);
      front.y=back.y=base+h;
      return (i===0?[front,back]:[back,front]).map(p=>p.toArray() as XYZ);
     });
    }
    const toe=strip(-.024,.30,.19,.025);
    const footProbe=toe[0].map((x,i)=>i===1?base+.76:(x+toe[3][i])*.5) as XYZ;
    const foot=hit(footProbe,wheelup.clone().negate(),1.08,n=>n.y>.90,"floor-toe");
    need(Math.abs(foot.at[1]-base)<.02,"toe-height");
    add([...toe,...strip(.34,.30,.19,.026)],0x695d63,1.2);
    add([...strip(.27,.245,.18,.026),...strip(1.24,.245,.18,.026)],0x845136,5.15);
    add([...strip(1.24,.245,.18,.026),...strip(2.30,.245,.18,.026)],0x845136,5.15);

    // Stout timber over the free walking band transfers from each old jamb
    // plate to the outboard wall-backed upright. Establish overlaps at
    // BOTH ends; this is not a chain or an unsupported crossbar.
    const outer=strip(2.29,.23,.20,.034), outerUpper=outer.map(x=>[x[0],base+2.58,x[2]] as XYZ);
    const inner=(s:number,h:number)=>point(s,side*(lip-.215),h);
    const low=[inner(-.23,2.286),outer[1],outer[2],inner(.23,2.286)],
      upper=[inner(-.23,2.56),outerUpper[1],outerUpper[2],inner(.23,2.56)];
    need(Math.min(...low.map(p=>p[1]))>=base+walkingBand+.035,"corbel-height");
    add([...low,...upper],0x9a6446,5.2);

    // The replacement does not shift the old crosshead: a separate
    // fitted packer stands on that actual timber and meets the native roof
    // at all four corners, over the inward end (not outside at a void).
    const capA=side*(lip-.28);
    const bottom=[[-.16,-.14],[.16,-.14],[.16,.14],[-.16,.14]].map(([s,a])=>point(s,capA+a,3.334));
    const roofs=bottom.map(c=>hit([c[0],base+3.54,c[2]],wheelup,2.9,n=>n.y<-.31,"inward-roof"));
    need(roofs.every(q=>q.distance>=.12&&q.distance<2.6),"roof-envelope");
    const top=roofs.map(({at:[x,y,z]})=>[x,y+.032,z] as XYZ);
    add([...bottom,...top],0x9c6546,5.25);
    sides.push({side,foot:foot.at,footDelta:foot.delta,wall,roof:roofs.map(q=>q.at),roofDelta:Math.max(...roofs.map(q=>q.delta))});
   }
   bearing.push({id:f.id,sides});
  }catch(e){
   pos.length=sizes[0];indices.length=sizes[1];colors.length=sizes[2];traits.length=sizes[3];bleed.length=sizes[4];
   held.push({id:f.id,reason:e instanceof Error?e.message:"unknown-scope"});
  }
 }
 if(!bearing.length)return;
 const g=new T.BufferGeometry();
 g.setAttribute("position",new T.Float32BufferAttribute(pos,3));g.setAttribute("color",new T.Float32BufferAttribute(colors,3));
 g.setAttribute("stratum",new T.Float32BufferAttribute(traits,2));g.setAttribute("bleed",new T.Float32BufferAttribute(bleed,3));
 g.setIndex(indices);g.computeVertexNormals();
 const shoring=new T.Mesh(g,material);shoring.name="network/miners-loop-frames-shoring";shoring.userData.dynamic=true;
 shoring.userData.bearing=bearing;shoring.userData.held=held;
 scene.add(shoring);phys.shell(pos,indices,0);
}
