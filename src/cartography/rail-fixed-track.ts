import * as T from "three";
import {railFrame,railSteels} from "./rail-volume";
import type {RailLine,RailVec} from "./rail-line";
type Lane=RailLine["routes"]["main"];
type Merge={id:string;at:RailVec;pinchX:number;lowEdges:readonly string[];highEdges:readonly string[];sharedEdge:string};
export type RailPart={id:string;kind:"steel"|"bed"|"tie"|"support";color:number;size:RailVec;position:T.Vector3;rotation:T.Quaternion};
const V=T.Vector3,Q=T.Quaternion,up=new V(0,1,0),identity=new Q();
const colors={steel:0xb8ced5,dark:0x394c55,timber:0x71564a,stone:0x556470};
const sliceAtX=(edge:Lane["edges"][number],x:number)=>{
  let a=0,b=edge.lengthM;
  for(let i=0;i<28;i++){const m=(a+b)/2;if(edge.at(m).position[0]>x)a=m;else b=m;}
  return (a+b)*.5;
};
const gaugeOffset=(f:ReturnType<typeof railFrame>,side:number,gauge:number,height:number)=>
  f.p.clone().addScaledVector(f.right,side*gauge*.5).addScaledVector(f.u,height);
export function mountRailTrack(line:RailLine,extras:Lane[],omit:(edge:string)=>boolean,dimensional:boolean,merge:Merge|null,
  write:(part:RailPart)=>void,root:T.Group){
 const all=[...Object.values(line.routes),...extras],known=new Map(all.flatMap(r=>r.edges).map(e=>[e.id,e]));
 const painted=new Set<string>(), anchor=line.routes.main.at(0).position[1];
 let beds=0,bedTriangles=0;
 const mergeRows=merge&&(merge.lowEdges.every(e=>known.has(e))&&merge.highEdges.every(e=>known.has(e)))?merge:null;
 const low=(x:number)=>{
   if(!mergeRows)return null;
   const e=mergeRows.lowEdges.map(id=>known.get(id)!).find(e=>e.at(0).position[0]>=x-.001&&e.at(e.lengthM).position[0]<=x+.001);
   return e?railFrame(e.at(sliceAtX(e,x))):null;
 };
 const high=(x:number)=>{
   if(!mergeRows)return null;
   const e=known.get(mergeRows.highEdges[0])!;
   return railFrame(e.at(sliceAtX(e,x)));
 };
 const nearMerge=(id:string,x:number)=>!!(mergeRows&&x<mergeRows.pinchX&&
   (mergeRows.lowEdges.includes(id)||mergeRows.highEdges.includes(id)));
 const frame=(sample:Parameters<typeof railFrame>[0])=>railFrame(dimensional?sample:{...sample,bankRad:0});
 const emit=(id:string,kind:RailPart["kind"],color:number,size:RailVec,position:T.Vector3,rotation=identity)=>
   write({id,kind,color,size,position,rotation});
 function beam(id:string,kind:RailPart["kind"],color:number,a:T.Vector3,b:T.Vector3,h:number,w:number,normal=up){
  const d=b.clone().sub(a),len=d.length();if(len<.00001)return;
  const f=d.normalize(),right=f.clone().cross(normal).normalize();
  const q=new Q().setFromRotationMatrix(new T.Matrix4().makeBasis(f,right.clone().cross(f),right));
  emit(id,kind,color,[len+.006,h,w],a.clone().lerp(b,.5),q);
 }
 for(const route of all)for(const edge of route.edges){
  if(painted.has(edge.id)||omit(edge.id))continue;painted.add(edge.id);
  const cuts=[0,edge.lengthM];
  if(mergeRows&&(mergeRows.lowEdges.includes(edge.id)||mergeRows.highEdges.includes(edge.id))&&
    edge.at(0).position[0]>mergeRows.pinchX&&edge.at(edge.lengthM).position[0]<mergeRows.pinchX)
      cuts.splice(1,0,sliceAtX(edge,mergeRows.pinchX));
  for(let ci=1;ci<cuts.length;ci++){
   const s0=cuts[ci-1],s1=cuts[ci],pinch=nearMerge(edge.id,edge.at((s0+s1)/2).position[0]);
   const segs=Math.ceil((s1-s0)/(dimensional?(pinch?.19:.37):.49));
   for(let j=0;j<segs;j++){
    const a=frame(edge.at(s0+j*(s1-s0)/segs)),b=frame(edge.at(s0+(j+1)*(s1-s0)/segs));
    const u=dimensional?a.u.clone().add(b.u).normalize():up;
    for(const side of [-1,1]){
     // The same-side rail is already present inside the physical welding
     // tolerance. Keep a single running surface, not two coplanar faces.
     const welded=pinch&&mergeRows!.highEdges.includes(edge.id)&&[a,b].every(q=>{
      const f=low(q.p.x);return f&&gaugeOffset(f,side,line.gaugeM,.19).distanceTo(gaugeOffset(q,side,line.gaugeM,.19))<.038;
     });
     if(welded)continue;
     if(dimensional)for(const p of railSteels)beam(edge.id,"steel",p.color,
      gaugeOffset(a,side,line.gaugeM,p.y),gaugeOffset(b,side,line.gaugeM,p.y),p.height,p.width,u);
     else beam(edge.id,"steel",colors.steel,gaugeOffset(a,side,line.gaugeM,.166),gaugeOffset(b,side,line.gaugeM,.166),.074,.068);
    }
    if(!pinch){
     beam(edge.id,"bed",colors.stone,a.p.clone().addScaledVector(a.u,-.16),b.p.clone().addScaledVector(b.u,-.16),.31,1.83,u);
     if(dimensional)beam(edge.id,"bed",0x4c5552,a.p.clone().addScaledVector(a.u,-.28),b.p.clone().addScaledVector(b.u,-.28),.18,2.10,u);
    }
   }
  }
  for(let s=.22;s<edge.lengthM;s+=.62){
   const a=frame(edge.at(s)),pinch=nearMerge(edge.id,a.p.x);
   if(!pinch)emit(edge.id,"tie",dimensional&&Math.floor(s/.62)%2?0x7c6152:colors.timber,[.24,.102,1.72],
      a.p.clone().addScaledVector(a.u,.055),a.q);
   if(dimensional)for(const side of [-1,1]){
    const plate=gaugeOffset(a,side,line.gaugeM,.107);
    if(pinch&&mergeRows!.highEdges.includes(edge.id)){
      const other=low(a.p.x);
      if(other&&plate.distanceTo(gaugeOffset(other,side,line.gaugeM,.107))<.11)continue;
    }
    emit(edge.id,"tie",0x3e5155,[.17,.028,.22],plate.clone(),a.q);
    for(const x of [-.054,.054])emit(edge.id,"tie",0x948b70,[.036,.026,.036],plate.clone().addScaledVector(a.f,x).addScaledVector(a.right,side*.078),a.q);
   }
  }
  for(let s=1.3;s<edge.lengthM;s+=2.65){
   const a=frame(edge.at(s)),base=anchor-.39,top=a.p.y-.15,h=top-base;
   if(h<=.13||nearMerge(edge.id,a.p.x))continue;
   for(const side of [-1,1]){
    const point=a.p.clone().addScaledVector(a.right,side*.58);point.y=base+h/2;
    emit(edge.id,"support",colors.dark,[.32,h,.31],point);
    emit(edge.id,"support",colors.stone,[.49,.1,.49],point.clone().setY(base+.05));
   }
   emit(edge.id,"support",colors.timber,[.40,.14,1.62],a.p.clone().setY(top),a.q);
  }
 }
 if(mergeRows&&dimensional){
  // One visible backed structure spans the converging rails. Each x row
  // is interpolated from both real banked track frames and shared approach.
  const verts:number[]=[],faces:number[]=[],n=Math.ceil((mergeRows.pinchX-mergeRows.at[0])/.23);
  for(let i=0;i<=n;i++){
   const x=T.MathUtils.lerp(mergeRows.at[0],mergeRows.pinchX,i/n),l=low(x)!,h=high(x)!;
   const left=l.p.clone().addScaledVector(l.right,.96).addScaledVector(l.u,-.012);
   const right=h.p.clone().addScaledVector(h.right,-.96).addScaledVector(h.u,-.012);
   verts.push(...left.toArray(),...right.toArray(),...left.clone().addScaledVector(up,-.32).toArray(),...right.clone().addScaledVector(up,-.32).toArray());
   if(i){
    const a=(i-1)*4,b=i*4;
    faces.push(a,a+1,b,a+1,b+1,b,a,b,a+2,a+2,b,b+2,a+1,a+3,b+1,a+3,b+3,b+1,a+2,b+2,a+3,a+3,b+2,b+3);
   }
   if(i%3===1){
    // The switch ties are paired on the two real bodies while distinct,
    // then replace the old pair with one continuous extended tie.
    const dv=right.clone().sub(left), w=dv.length(),r=dv.normalize(),f=up.clone().cross(r).normalize(),u=r.clone().cross(f).normalize();
    const mid=left.clone().lerp(right,.5).addScaledVector(up,.055);
    emit(mergeRows.id,"tie",colors.timber,[.24,.10,w],mid,
      new Q().setFromRotationMatrix(new T.Matrix4().makeBasis(f,u,r)));
   }
   if(i%10===3){
    for(const p of [left,right]){
      const height=p.y-(anchor-.39)-.31;
      if(height>.035)emit(mergeRows.id,"support",colors.dark,[.31,height,.33],p.clone().setY(anchor-.39+height*.5));
    }
   }
  }
  faces.push(0,2,1,1,2,3,n*4,n*4+1,n*4+2,n*4+1,n*4+3,n*4+2);
  const geo=new T.BufferGeometry();geo.setAttribute("position",new T.Float32BufferAttribute(verts,3));geo.setIndex(faces);geo.computeVertexNormals();
  const m=new T.Mesh(geo,new T.MeshLambertMaterial({color:colors.stone,side:T.DoubleSide}));m.name=mergeRows.id;root.add(m);
  beds=1;bedTriangles=faces.length/3;
 }
 return {painted:[...painted],beds,bedTriangles};
}
