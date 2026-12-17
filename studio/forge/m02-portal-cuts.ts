/** Forge subtracts only the checked portal footprint from the original
 * triangle planes. These replacements are consumed by the existing exact
 * shared render/collider terrain contract, never a second terrain heightmap. */
type XZ=readonly [number,number];
export type Cut3=readonly [number,number,number];
export type ExactPortalCut={cell:[number,number];triangleIndex:0|1;replaceWith:Cut3[][]};
type Triangle=[XZ,XZ,XZ];
const cross=(a:XZ,b:XZ,c:XZ)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
const area=(v:readonly XZ[])=>{
 let k=0;for(let i=0;i<v.length;i++){const a=v[i],b=v[(i+1)%v.length];k+=a[0]*b[1]-b[0]*a[1];}
 return k/2;
};
const distance=(a:XZ,b:XZ)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const simplify=(v:XZ[])=>{
 const q=v.filter((p,i)=>!i||distance(p,v[i-1])>1e-7);
 if(q.length>2&&distance(q[0],q.at(-1)!)<1e-7)q.pop();
 for(let k=0;k<q.length&&q.length>=3;){
   if(Math.abs(cross(q[(k+q.length-1)%q.length],q[k],q[(k+1)%q.length]))<1e-9)q.splice(k,1);
   else k++;
 }
 return q;
};
const clip=(p:readonly XZ[],a:XZ,b:XZ,side:number)=>{
 const out:XZ[]=[];
 for(let i=0;i<p.length;i++){
   const u=p[i],v=p[(i+1)%p.length],x=side*cross(a,b,u),y=side*cross(a,b,v);
   if(x>=-1e-11)out.push(u);
   if((x>=-1e-11)!==(y>=-1e-11)){
     const w=x/(x-y);
     if(w>=-1e-8&&w<=1+1e-8)out.push([u[0]+(v[0]-u[0])*w,u[1]+(v[1]-u[1])*w]);
   }
 }
 return simplify(out);
};
function subtract(v:readonly XZ[],w:readonly XZ[]){
 let keep=[...v];const pieces:XZ[][]=[];
 for(let j=0;j<w.length;j++){
   const a=w[j],b=w[(j+1)%w.length],outside=clip(keep,a,b,-1);
   if(outside.length>=3&&Math.abs(area(outside))>1e-8)pieces.push(outside);
   keep=clip(keep,a,b,1);
   if(keep.length<3)return pieces;
 }
 return pieces;
}
export function makePortalCuts(footprints:readonly (readonly XZ[])[],sample:(x:number,z:number)=>number,
  protect:(x:number,z:number)=>boolean){
 if(!footprints.length||footprints.length>240)throw Error("Invalid controlled Forge portal size");
 const cells=new Map<string,{x:number;z:number;quads:XZ[][]}>();
 for(const v of footprints){
   if(v.length!==4||v.flat().some(n=>!Number.isFinite(n)))throw Error("Invalid cut section");
   const q=area(v)>0?[...v]:[...v].reverse();
   if(q.some((a,i)=>cross(a,q[(i+1)%4],q[(i+2)%4])<=1e-7))throw Error("Folded cut footprint");
   const a=Math.floor(Math.min(...q.map(p=>p[0]))),b=Math.floor(Math.max(...q.map(p=>p[0])));
   const c=Math.floor(Math.min(...q.map(p=>p[1]))),d=Math.floor(Math.max(...q.map(p=>p[1])));
   if(b-a>12||d-c>12)throw Error("A cut section exceeds its local geometric bound");
   for(let x=a;x<=b;x++)for(let z=c;z<=d;z++){
     const k=x+":"+z,row=cells.get(k)??{x,z,quads:[]};row.quads.push(q);cells.set(k,row);
   }
 }
 const cuts:ExactPortalCut[]=[];let removedM2=0,probes=0;
 for(const {x,z,quads} of cells.values()){
   const a:XZ=[x,z],b:XZ=[x,z+1],c:XZ=[x+1,z],d:XZ=[x+1,z+1];
   const Y=[a,b,c,d].map(p=>sample(...p));
   const triangles:[Triangle,Triangle]=[[a,b,c],[b,d,c]];
   for(const k of [0,1] as const){
     const base=triangles[k];
     let retained:XZ[][]=[[...base]];
     for(const q of quads)retained=retained.flatMap(p=>subtract(p,q));
     const removed=.50-retained.reduce((s,q)=>s+Math.abs(area(q)),0);
     if(removed<.000001)continue;
     if(removed>.500001)throw Error("Nonphysical cut area");
     // Conservatively reject an entire affected source triangle if it
     // intersects the standing protection footprint. Full power and
     // performance gates depend on this, not on a centerline guess.
     for(let i=0;i<=8;i++)for(let j=0;j<=8-i;j++){
       const [u,v,w]=base,s=i/8,t=j/8;
       const x=u[0]+(v[0]-u[0])*s+(w[0]-u[0])*t,z=u[1]+(v[1]-u[1])*s+(w[1]-u[1])*t;
       if(protect(x,z))throw Error("Portal would touch protected terrain "+[x,z]);
       probes++;
     }
     const lift=([p,q]:XZ):Cut3=>{
       const u=p-x,v=q-z,[a,b,c,d]=Y;
       return [p,k===0?a+(c-a)*u+(b-a)*v:d+(b-d)*(1-u)+(c-d)*(1-v),q];
     };
     const pieces=retained.flatMap(poly=>{
       const back=area(poly)<0?poly:[...poly].reverse();
       return back.slice(2).flatMap((q,i)=>
         cross(back[0],back[i+1],q)<-1e-9?[[lift(back[0]),lift(back[i+1]),lift(q)]]:[]);
     });
     if(pieces.length>48)throw Error("Too many portal remainders at one original triangle");
     cuts.push({cell:[x,z],triangleIndex:k,replaceWith:pieces});removedM2+=removed;
   }
 }
 return {cuts,removedM2,probes};
}
