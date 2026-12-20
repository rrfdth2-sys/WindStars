/**
 * Opt-in Forge earthworks for a 2-stop sloping surface approach, flat
 * underground side lead and straight loaded lift. All coordinates in metres.
 * This builds replacement triangles, NOT a collision mask. Consume the shared
 * mesh in a disposable candidate before a player or train is granted access.
 */
export function shaftCivil(pair,{height,shells,wallZ,rockFloor,closedToeM,prepareReturnTerrainParts}){
 const {g,plan,bottom,surface}=pair,{abs,hypot,min,max,ceil}=Math;
 const [cx,cy,cz]=g.center,[ux,,uz]=g.forward,h=cy+plan.riseM;
 const world=(s,y,t)=>[cx+ux*s-uz*t,y,cz+uz*s+ux*t];
 const from=(a,b,c,d)=>a.map((v,k)=>v+(b[k]-v)*(c/(c-d)));
 const check=(q,msg)=>{if(!q)throw Error("M02 shaft formation: "+msg)};
 const mesh=(id,color)=>({id:"m02.ridge-tide."+id,color,positions:[],indices:[]});
 const add=(m,a,b,c)=>{
  const [x,y,z]=b.map((v,k)=>v-a[k]),[u,v,w]=c.map((v,k)=>v-a[k]);
  if(hypot(y*w-z*v,z*u-x*w,x*v-y*u)<.000003)return;
  const n=m.positions.length/3;m.positions.push(...a,...b,...c);m.indices.push(n,n+1,n+2);
 };
 const quad=(m,a,b,c,d)=>{add(m,a,b,c);add(m,a,c,d)};
 // Split against a convex aperture, preserving only the disjoint outside.
 function subtract(tri,planes){
  let core=tri;const outside=[];
  for(const fn of planes){
   if(!core.length)break;
   const inner=[],outer=[];
   for(let i=0;i<core.length;i++){
    const p=core[i],q=core[(i+1)%core.length],a=fn(p),b=fn(q);
    (a>=0?inner:outer).push(p);
    if((a>=0)!==(b>=0)){
     const v=from(p,q,a,b);inner.push(v);outer.push(v);
    }
   }
   for(let j=1;j<outer.length-1;j++)outside.push([outer[0],outer[j],outer[j+1]]);
   core=inner;
  }
  return core.length>=3?outside:[tri];
 }
 const oldWall=mesh("original.south-wall-patch",0x445570),hall=mesh("hall-retained",0x445570);
 const run=bottom.lane;
 let p=0,q=run.lengthM;
 for(let i=0;i<40;i++){
  const s=(p+q)/2;
  if(run.at(s).position[2]<wallZ)p=s;else q=s;
 }
 const [x0,y0,z0]=run.at(q).position,w=2.04,crown=cy+3.90,reach=3.21,side=2.31;
 check(abs(z0-wallZ)<1e-5&&q>closedToeM+2&&q<run.lengthM-6&&abs(rockFloor-cy+.064)<1e-4,
    "missing physical gallery mouth");
 const cuts=[([x])=>x-x0+w,([x])=>x0+w-x,([,y])=>crown-y];
 const galleryPatch=[];
 let oldFaces=0,changedFaces=0;
 for(const [V,I] of shells){
  for(let i=0;i<I.length;i+=3){
   const t=[0,1,2].map(j=>V.slice(3*I[i+j],3*I[i+j]+3));
   // The original southern wall here is planar. Fail closed if the active
   // geology changes, instead of filtering a different building or column.
   if(t.every(([x,,z])=>abs(z-wallZ)<1e-5&&abs(x-x0)<w+1.01)){
    const rest=subtract(t,cuts);
    if(rest[0]!==t){galleryPatch.push({start:i,source:t,faces:rest});add(oldWall,...t);oldFaces++;changedFaces+=rest.length}
    for(const tri of rest)add(hall,...tri);
   }else if(t.some(([x,,z])=>abs(x-cx)<17&&abs(z-cz)<29))add(hall,...t);
  }
 }
 check(oldFaces>=6&&oldFaces<=14,"no bounded existing-rock edit");
 const lining=mesh("bored-adit",0x655f65),shaft=mesh("shaft-liner",0x474950);
 const row=(a,b,y=rockFloor)=>[a,b,[a[0],crown,a[2]],[b[0],crown,b[2]]];
 let prev=row([x0-w,rockFloor,wallZ],[x0+w,rockFloor,wallZ]);
 const bound=(s,r)=>{const {position:[x,,z],tangent:[dx,,dz]}=run.at(s);
  return row([x-dz*r,rockFloor,z+dx*r],[x+dz*r,rockFloor,z-dx*r])};
 const N=ceil((run.lengthM-q-.435)/.28);
 for(let i=1;i<=N;i++){
  const current=i===N?row(world(-reach,rockFloor,side),world(-reach,rockFloor,-side)):
    bound(q+(run.lengthM-q-.435)*i/N,w+(side-w)*i/N);
  const [a,b,c,d]=prev,[e,f,j,k]=current;
  quad(lining,a,e,f,b);quad(lining,c,d,k,j);
  quad(lining,a,c,j,e);quad(lining,b,f,k,d);prev=current;
 }
 const baseY=cy-.525;
 for(const r of [-side,side])quad(shaft,world(-reach,baseY,r),world(reach,baseY,r),world(reach,h+.38,r),world(-reach,h+.38,r));
 const end=(s,a,b)=>quad(shaft,world(s,a,-side),world(s,b,-side),world(s,b,side),world(s,a,side));
 end(-reach,baseY,rockFloor);end(-reach,crown,h+.38);end(reach,baseY,h-.12);
 // A narrow founded apron actually reaches the bottom shaft throat, not a
 // full-width lid across the moving cage.
 quad(shaft,world(-reach,rockFloor,-side),world(-2.825,rockFloor,-side),world(-2.825,rockFloor,side),world(-reach,rockFloor,side));
 // Earthwork, map and device use the same bearing. Height changes are local
 // metre-grid survey revisions, no new world coordinates, teleports or moves.
 const hill=mesh("ridge-relief",0x708253),uncut=mesh("surface-before-well",0x708253);
 const cuts2=[],up=surface.lane,rows=new Map();
 let maxCutM=0;
 for(let i=0;i<=ceil(up.lengthM/.08);i++){
   const [x,y,z]=up.at(min(up.lengthM,.08*i)).position;
   for(let a=Math.floor(x)-3;a<=Math.ceil(x)+3;a++)for(let b=Math.floor(z)-3;b<=Math.ceil(z)+3;b++){
    const d=hypot(x-a,z-b);
    if(d>2.9)continue;
    const key=a+","+b,old=height(a,b),blend=min(1,max(0,(2.9-d)/1.15));
    const Y=min(rows.get(key)??old,old-blend*max(0,old-y+.17));
    if(old-Y>.00001){rows.set(key,Y);maxCutM=max(maxCutM,old-Y)}
   }
 }
 check(maxCutM<1.25,"unbounded cut");
 const Y=(x,z)=>rows.get(x+","+z)??height(x,z);
 const bed=(x,z)=>{
  const a=Math.floor(x),b=Math.floor(z),u=x-a,v=z-b;
  return u+v<=1?(1-u-v)*Y(a,b)+u*Y(a+1,b)+v*Y(a,b+1):
    (u+v-1)*Y(a+1,b+1)+(1-u)*Y(a,b+1)+(1-v)*Y(a+1,b);
 };
 const bore=[1,-1].flatMap(t=>[([x,,z])=>reach+t*((x-cx)*ux+(z-cz)*uz),([x,,z])=>side+t*(-(x-cx)*uz+(z-cz)*ux)]);
 const pos=surface.run.edges.flatMap(e=>e.points),xs=[cx,...pos.map(t=>t[0])],zs=[cz,...pos.map(t=>t[2])];
 const xmin=Math.floor(min(...xs))-6,xmax=Math.ceil(max(...xs))+6,zmin=Math.floor(min(...zs))-6,zmax=Math.ceil(max(...zs))+6;
 check(xmax-xmin<64&&zmax-zmin<64,"oversized site");
 let removedM2=0;
 const area=([a,b,c])=>.5*abs((a[0]-b[0])*(a[2]-c[2])-(a[0]-c[0])*(a[2]-b[2]));
 for(let x=xmin;x<xmax;x++)for(let z=zmin;z<zmax;z++){
   const p=[[x,z],[x,z+1],[x+1,z],[x+1,z+1]].map(([X,Z])=>[X,height(X,Z),Z]);
   for(const [k,t] of [[0,[p[0],p[1],p[2]]],[1,[p[3],p[2],p[1]]]]){
    const rest=subtract(t,bore).filter(t=>area(t)>1e-8);
    if(rest[0]!==t){
     cuts2.push({cell:[x,z],triangleIndex:k,replaceWith:rest});
     add(uncut,...t);removedM2+=.5-rest.reduce((s,t)=>s+area(t),0);
    }
    const graded=t.map(([a,,b])=>[a,Y(a,b),b]);
    for(const face of subtract(graded,bore))add(hill,...face);
   }
 }
 const report=prepareReturnTerrainParts([{owner:mapId(pair),cuts:cuts2}],height);
 check(abs(removedM2-4*side*reach)<1e-6,"shaft aperture area changed");
 function slab(lead,fromM,stopM,half,ground){
  const n=ceil((stopM-fromM)/.14);
  const rows=Array.from({length:n+1},(_,i)=>{
    const {position:[x,y,z],tangent:[a,,b]}=lead.lane.at(fromM+(stopM-fromM)*i/n),d=hypot(a,b);
    const left=[x+half*b/d,y-.04,z-half*a/d],right=[x-half*b/d,y-.04,z+half*a/d];
    return {left,right,leftGroundY:ground(left[0],left[2]),rightGroundY:ground(right[0],right[2])};
  });
  return {id:lead.run.id+".formation",kind:"formation",rows};
 }
 const strips=[slab(bottom,closedToeM,run.lengthM-.08,1.38,()=>rockFloor),
               slab(surface,.08,up.lengthM,1.38,bed)];
 return {strips,galleryPatch,mounted:[hall,lining,shaft,hill],negative:[oldWall,uncut],cuts:cuts2,gradedNodes:[...rows.entries()],
   footing:{center:[cx,baseY-.305,cz],size:[reach*2,.61,side*2]},
   counts:{mouthS:q,mouthX:x0,sourceFacesCut:oldFaces,wallRemainderFaces:changedFaces,
    terrainHalvesCut:report.cells,surfaceApertureM2:removedM2,appliedGradeNodes:rows.size,maxCutM,
    tunnelM:run.lengthM-q-.435,oldPlaneErrorM:report.maxY,sourceCoverageErrorM2:abs(removedM2-4*side*reach)}};
}
function mapId(pair){return pair.map.id+".civil"}

/** Replace only recorded cut faces in the donor's original material. Source
 * attributes are interpolated, and the area's physical mesh uses the exact
 * same vertices. Keep a separate undo token for the disposable preview. */
export function fitShaftAdit(T,original,patch){
 if(!original||!original.isMesh||!original.geometry.index||!patch.length)throw Error("Missing original gallery face owner");
 const g=original.geometry,attrs=Object.entries(g.attributes),target=new T.BufferGeometry();
 const faces=new Map(patch.map(p=>[p.start,p])),nextIndex=[],extra=new Map(attrs.map(([k])=>[k,[]]));
 const source=g.index.array,P=g.attributes.position,vec=i=>new T.Vector3().fromBufferAttribute(P,source[i]);
 let count=P.count,hits=0;
 for(let i=0;i<source.length;i+=3){
   const c=faces.get(i);
   if(!c){nextIndex.push(source[i],source[i+1],source[i+2]);continue}
   const tri=[0,1,2].map(j=>vec(i+j));
   if(!tri.every((v,j)=>v.distanceTo(new T.Vector3(...c.source[j]))<.00005))
     throw Error("Gallery source has moved");
   hits++;
   const basis=new T.Triangle(...tri);
   for(const face of c.faces)for(const p of face){
     const w=basis.getBarycoord(new T.Vector3(...p),new T.Vector3());
     if(!w||Math.min(...w.toArray())<-.0001)throw Error("Patch left original face");
     for(const [key,attr] of attrs){
       if(key==="position"){extra.get(key).push(...p);continue}
       for(let a=0;a<attr.itemSize;a++)
         extra.get(key).push(w.toArray().reduce((sum,t,j)=>sum+t*attr.array[source[i+j]*attr.itemSize+a],0));
     }
     nextIndex.push(count++);
   }
 }
 if(hits!==patch.length)throw Error("Incomplete wall edit");
 for(const [key,attr] of attrs){
   if(!attr.isBufferAttribute)throw Error("Unknown vertex input");
   const array=new attr.array.constructor(count*attr.itemSize);array.set(attr.array);array.set(extra.get(key),attr.array.length);
   target.setAttribute(key,new T.BufferAttribute(array,attr.itemSize,attr.normalized));
 }
 target.setIndex(nextIndex);target.computeBoundingSphere();
 original.geometry=target;
 return {removed:hits,retainedTriangles:(source.length/3)-hits,appended:(count-P.count)/3,
    undo(){if(original.geometry!==target)throw Error("Unknown gallery owner");original.geometry=g;target.dispose()}};
}
