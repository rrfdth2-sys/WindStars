import * as T from "three";
import type {Physics} from "../physics";
import {offsetAt,walkingBand,isWestRaisedHeaderRecord,isStraightDensityV1,type Fitting,type Study} from "./geology";
import {westStraightSeat,densitySeatAt} from "./straight-roof-seat";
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
 records.push(...(plan.fittings??[]).filter(isStraightDensityV1));
 const ground=scene.getObjectByName("network/rock");
 if(!ground)return;
 const stock=[ground,shell];stock.forEach(m=>m.updateWorldMatrix(true,false));
 phys.world.updateSceneQueries();
 const pos:number[]=[],indices:number[]=[],colors:number[]=[],traits:number[]=[],bleed:number[]=[];
 const bearing:{id:string;sides:{side:number;foot:XYZ;footDelta:number;wall:XYZ[];roof:XYZ[];roofDelta:number}[];profile?:{span:number;stations:number;maxFitM:number;minHeadroomM:number;depthM:[number,number]}}[]=[];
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
  const density=isStraightDensityV1(f),raised=density||isWestRaisedHeaderRecord(f),rockSeat=density?densitySeatAt(f.at,f.along):westStraightSeat;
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
      const ledge=density&&h>=2.29&&h<=2.30;
      const a=point(s,side*(lip-.14),Math.max(.14,h)),
       q=hit(a,wallDir,1.35,n=>ledge?n.y>=.74
        :shoulder?n.dot(wallDir)>.59&&n.y>=0&&n.y<.82
        :Math.abs(n.dot(wallDir))>.55&&Math.abs(n.y)<.46,
        ledge?"ledge-locate":shoulder?"upper-rock-shoulder":"wall-cheek");
      need(q.distance>.25&&q.distance<1.15,"wall-footprint");
      if(ledge){
       // A different joint type, not an exception to the vertical cheek
       // gate. Verify compressive seating by dropping independently onto
       // the upward-facing rock before shaping this short corbel.
       const [x,y,z]=q.at;
       const seat=hit([x,y+(f.id==="loop-straight-east-98"?.014:.035),z],wheelup.clone().negate(),.085,n=>n.y>=.74,"ledge-vertical-seat");
       need(Math.abs(seat.at[1]-y)<.014,"ledge-horizontal-vertical-agreement");
       wall.push(seat.at);
      }
      wall.push(q.at);
      const reveal=density&&!ledge?(h<=0?(f.along==="x"?.032:.018):f.at[0]===-92&&side===1?-.067:-.037):exposed;
      const front=V(q.at).addScaledVector(wallDir,-reveal),back=V(q.at).addScaledVector(wallDir,embed);
      front.y=back.y=base+h;
      return (i===0?[front,back]:[back,front]).map(p=>p.toArray() as XYZ);
     });
    }
    const toe=strip(-.024,.30,.19,.025);
    const footProbe=toe[0].map((x,i)=>i===1?base+(density?(f.along==="x"?.28:.40):.76):(x+toe[3][i])*.5) as XYZ;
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

    if(!raised){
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
    }else sides.push({side,foot:foot.at,footDelta:foot.delta,wall,roof:[] as XYZ[],roofDelta:0});
   }
   if(!raised){bearing.push({id:f.id,sides});continue;}
   // Fit the actual header near the roof rather than span a deep void with infill.
   const az=lip+.20, width=.218, crown=3.294, inset=.010, timberDepth=.356, headerOffset=density?0:.79;
   const count=Math.ceil(2*az/.075), columns=4, slice=2*width/columns, rows:XYZ[][]=[];
   let maxDelta=0,minDepth=Infinity,maxDepth=0,maxFit=0;
   const measure=(a:number,u:number)=>{
    const q=hit(point(u+headerOffset,a,density?3.05:3.54),wheelup,2.9,n=>n.y<-.25,"collar-roof");
    need(Math.abs(q.at[1]-rockSeat.y)<.007,density?`straight-seat-not-planar@a=${a.toFixed(3)},u=${u.toFixed(3)},y=${q.at[1].toFixed(4)}`:"straight-seat-not-planar");
    const d=rockSeat.y-base-crown;
    need(d>.32&&d<2.65,"collar-envelope");
    maxDelta=Math.max(maxDelta,q.delta);minDepth=Math.min(minDepth,d);maxDepth=Math.max(maxDepth,d);
    return [q.at[0],rockSeat.y,q.at[2]] as XYZ;
   };
   for(let i=0;i<=count;i++){
    const a=-az+2*az*i/count;
    rows.push(Array.from({length:columns+1},(_,j)=>measure(a,-width+j*slice)));
   }
   for(let i=0;i<count;i++)for(let j=0;j<columns;j++){
    const a=-az+2*az*(i+.5)/count,u=-width+(j+.5)*slice;
    // Sample both triangle centroids, not just vertices that generated the mesh.
    for (const [dx,dz,verts] of [
     [-1/6,1/6,[rows[i][j],rows[i][j+1],rows[i+1][j+1]]],
     [1/6,-1/6,[rows[i][j],rows[i+1][j+1],rows[i+1][j]]],
    ] as const) {
     const q=measure(a+dx*2*az/count,u+dz*slice);
     const err=Math.abs(q[1]-(verts[0][1]+verts[1][1]+verts[2][1])/3-inset);
     maxFit=Math.max(maxFit,err);
    }
   }
   need(maxFit<=.09,"collar-roof-fit");
   function patch(poly:XYZ[],tint:number,reverse:boolean){
    const start=pos.length/3, rgb=new T.Color(tint).toArray();
    for(const pt of poly){pos.push(...pt);colors.push(...rgb);traits.push(5.15,.83);bleed.push(0,0,0);}
    if(reverse)indices.push(start,start+2,start+1,start,start+3,start+2);
    else indices.push(start,start+1,start+2,start,start+2,start+3);
   }
   const xy=(q:XYZ,h:number)=>[q[0],h,q[2]] as XYZ;
   const roof=(q:XYZ)=>xy(q,q[1]+inset), soffit=(q:XYZ)=>xy(q,q[1]+inset-timberDepth);
   const board=[0xa3724f,0xa97551,0xb5835a];
   for(let i=0;i<count;i++){
    const p=rows[i], q=rows[i+1];
    for(let j=0;j<columns;j++){
     const quad=[p[j],p[j+1],q[j+1],q[j]];
     patch(quad.map(roof),board[2],true);
     patch(quad.map(soffit),board[0],false);
    }
    for(const j of [0,columns])for(let z=0;z<board.length;z++){
     const Y=(k:XYZ,l:number)=>xy(k,k[1]+inset-timberDepth+timberDepth*l/board.length);
     patch([Y(p[j],z),Y(q[j],z),Y(q[j],z+1),Y(p[j],z+1)],board[z],j===columns);
    }
   }
   for(const i of [0,count])for(const j of [0,1]){
    const a=rows[i][j],b=rows[i][j+1];
    patch([soffit(a),soffit(b),roof(b),roof(a)],board[0],i===0);
   }
   // Seated end jambs transfer the load to the previously certified
   // corbels and wall-backed foundations. The cheek goes under the heel
   // and stops before the central walking envelope.
   for(const side of [-1,1]){
    const seat=side*(lip+.071), jambWidth=.123;
    const corners=[[-.196,-jambWidth],[.196,-jambWidth],[.196,jambWidth],[-.196,jambWidth]];
    const lower=corners.map(([u,a])=>point(u,seat+a,2.495));
    const upper=corners.map(([u,a])=>{const q=measure(seat+a,u);return xy(q,q[1]+inset-timberDepth+.041);});
    add([...lower,...upper],0x956140,5.15);
    // Short upper knee, with both ends penetrating the other timber.
    const kneeHalf=.122, end=[seat-side*.02,seat-side*.68], y=[measure(seat,0)[1]-base-timberDepth-.62,measure(end[1],0)[1]-base-timberDepth+.025];
    const lowerKnee=[[-kneeHalf,0],[kneeHalf,0],[kneeHalf,1],[-kneeHalf,1]].map(([u,i])=>point(u+headerOffset*(.75+.25*i),end[i],y[i]-.10));
    const upperKnee=[[-kneeHalf,0],[kneeHalf,0],[kneeHalf,1],[-kneeHalf,1]].map(([u,i])=>point(u+headerOffset*(.75+.25*i),end[i],y[i]+.10));
    add([...lowerKnee,...upperKnee],0xa5704b,5.15);
   }

   for(const [i,side] of sides.entries()){
    const idx=i===0?[0,1]:[count-1,count];
    side.roof=idx.flatMap(k=>[rows[k][0],rows[k][columns]]);
    side.roofDelta=maxDelta;
   }
   bearing.push({id:f.id,sides,profile:{span:2*az,stations:count+1,maxFitM:maxFit,minHeadroomM:crown+minDepth+inset-timberDepth,depthM:[timberDepth,timberDepth]}});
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
