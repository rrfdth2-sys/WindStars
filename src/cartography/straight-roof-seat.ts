// One bounded, experimental ceiling dressing. Split only intersecting
// ceiling facets; both consumers later use the same compiled triangle array.
export const westStraightSeat={x:-122,z:-103.91,y:-4.89,a:2.506,h:.243,rimX:.074,rimZ:.55} as const;
type Point=number[];
type Seat={x:number;z:number;y:number;a:number;h:number;rimX:number;rimZ:number};
export const densityStraightSeat:Seat={...westStraightSeat,z:-108,y:-4.99};
export function densitySeatAt(at:[number,number]):Seat {
 return {...densityStraightSeat,x:at[0],z:at[1],a:at[0]===-92?2.376:densityStraightSeat.a};
}
export function insideWestSeat(x:number,z:number,pad=0,s:Seat=westStraightSeat){
 return Math.abs(x-s.x)<=s.a+pad&&Math.abs(z-s.z)<=s.h+pad;
}
export function splitWestSeat(pts:Point[],s:Seat=westStraightSeat):Point[][]|null{
 const X=[s.x-s.a-s.rimX,s.x-s.a,s.x+s.a,s.x+s.a+s.rimX],
  Z=[s.z-s.h-s.rimZ,s.z-s.h,s.z+s.h,s.z+s.h+s.rimZ];
 const k=(i:number)=>pts.map(p=>p[i]), test=(axis:number,vals:number[])=>Math.min(...k(axis))<vals[3]&&Math.max(...k(axis))>vals[0];
 if(!test(0,X)||!test(2,Z))return null;
 function clip(poly:Point[],axis:number,line:number,sign:number){
  const out:Point[]=[];
  for(let j=0;j<poly.length;j++){
   const a=poly[j],b=poly[(j+1)%poly.length],av=(a[axis]-line)*sign,bv=(b[axis]-line)*sign;
   if(av>=0)out.push(a);
   if((av<0&&bv>0)||(av>0&&bv<0)){
    const t=av/(av-bv),q=a.map((v,i)=>v+(b[i]-v)*t);q[axis]=line;out.push(q);
   }
  }
  return out;
 }
 const weight=(q:number,center:number,core:number,rim:number)=>Math.max(0,Math.min(1,(core+rim-Math.abs(q-center))/rim));
 const zones=(a:number[])=>[-Infinity,...a,Infinity];
 const xx=zones(X),zz=zones(Z),out:Point[][]=[];
 for(const ids of [[0,1,2],[0,2,3]])for(let i=0;i<5;i++)for(let j=0;j<5;j++){
  let poly=ids.map(k=>pts[k]);
  if(i>0)poly=clip(poly,0,xx[i],1);
  if(i<4)poly=clip(poly,0,xx[i+1],-1);
  if(j>0)poly=clip(poly,2,zz[j],1);
  if(j<4)poly=clip(poly,2,zz[j+1],-1);
  if(poly.length<3)continue;
  poly=poly.map(([x,y,z])=>{
   const w=weight(x,s.x,s.a,s.rimX)*weight(z,s.z,s.h,s.rimZ);
   return [x,w===1?s.y:y+(s.y-y)*w,z];
  });
  for(let n=1;n+1<poly.length;n++){
   const [a,b,c]=[poly[0],poly[n],poly[n+1]];
   if(Math.abs((b[0]-a[0])*(c[2]-a[2])-(c[0]-a[0])*(b[2]-a[2]))>1e-9)out.push([a,b,c]);
  }
 }
 return out;
}
