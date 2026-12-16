// Extracted phase-shared Forge geometry: triangulated half-space clipping,
// closed lining strips and an identical native-mesh adapter (bridge c61a01d).
// A sweep is a union of bounded cells; shape indices serve Three and Rapier.
export const face=[0,1,2,0,2,3,4,6,5,4,7,6,0,4,5,0,5,1,1,5,6,1,6,2,2,6,7,2,7,3,3,7,4,3,4,0];
export function trim(poly,f){
 const inside=[],outside=[];
 for(let i=0;i<poly.length;i++){
  const a=poly[i],b=poly[(i+1)%poly.length],u=f(a),v=f(b);
  (u>=0?inside:outside).push(a);
  if((u>=0)!==(v>=0)){const p=a.map((x,j)=>x+(b[j]-x)*u/(u-v));inside.push(p);outside.push(p);}
 }
 return [inside,outside];
}
const cross=(a,b,c)=>{const [x,y,z]=b.map((x,i)=>x-a[i]),[X,Y,Z]=c.map((x,i)=>x-a[i]);return Math.hypot(y*Z-z*Y,z*X-x*Z,x*Y-y*X);};
export const triangulate=p=>p.slice(1,-1).map((b,i)=>[p[0],b,p[i+2]]).filter(t=>cross(...t)>1e-8);
export function subtractCells(tri,cells,validate){
 let rest=[tri],changed=false;
 for(const cell of cells){
  const left=[];
  for(const piece of rest){
   let p=piece,constraintMiss=[];
   for(const f of cell){
    if(p.length<3)break;
    const [yes,no]=trim(p,f);p=yes;
    if(no.length>=3)constraintMiss.push(no);
   }
   if(triangulate(p).length){validate(p);changed=true;left.push(...constraintMiss);}
   else left.push(piece);
  }
  rest=left;
 }
 return changed?rest.flatMap(triangulate):null;
}
export function strip(loc,id,d0,d1,v0,v1,lo,hi,role){
 const vertices=[[d0,v0,lo],[d0,v1,lo],[d0,v1,hi],[d0,v0,hi],[d1,v0,lo],[d1,v1,lo],[d1,v1,hi],[d1,v0,hi]].map(p=>loc(...p));
 return {id,role,vertices,indices:face};
}
export function nativeVertices(R,tris){
 const all=tris.flat(2);
 return R.ColliderDesc.trimesh(Float32Array.from(all),Uint32Array.from({length:all.length/3},(_,i)=>i));
}
