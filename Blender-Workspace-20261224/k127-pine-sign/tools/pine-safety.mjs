import assert from 'node:assert/strict';
import {T,V,checkedText} from './pine-context.mjs';

export function corridors(ctx){
 const {lane,pair,yard,transfer,sign}=ctx;
 const inv=sign.matrixWorld.clone().invert();
 const cast=(p)=>new V(...p).applyMatrix4(inv);
 const paths=[
  [lane,transfer.vehicles.mine,'cart'],[pair.surface.lane,transfer.vehicles.mine,'receiver'],
  ...Object.values(yard.lanes).map(q=>[q.lane,transfer.vehicles.passenger,'exchange'])];
 const segments=[],switches=[yard.toe,yard.junctions.west,yard.junctions.east].map(q=>cast(q.position));
 for(const [road,body,kind] of paths){
   const n=Math.ceil(road.lengthM/.025);
   for(let i=0;i<=n;i++){
     const p=road.at(i*road.lengthM/n),pos=cast(p.position);
     const dir=new V(...p.tangent).transformDirection(inv);dir.y=0;dir.normalize();
     segments.push({x:pos.x,z:pos.z,fx:dir.x,fz:dir.z,L:body.halfLengthM,W:body.halfWidthM,kind});
   }
 }
 assert(segments.length>1000);
 const pose=ctx.plate.frame;
 const destination=ctx.plate.pad.clone().applyMatrix4(inv);
 const seat=new V(-.18,.999,0).applyQuaternion(pose.q).add(pose.p).applyMatrix4(inv);
 assert(checkedText('src/game.ts').includes('standingSpawnClearanceM=.058'));
 const src=checkedText('src/cartography/m02-world-ride.ts');
 for(const part of ['new R.Capsule(.545,.287)','1.36','new V(-.18,.999,0)','j<=8','up,.897+.20*Math.sin(Math.PI*f)'])assert(src.includes(part));
 destination.y+=.058;
 const aisle=Array.from({length:9},(_,i)=>{
   const t=i/8,q=destination.clone().lerp(seat,t);q.y+=.897+.20*Math.sin(Math.PI*t);return q;
 });
 const apron=new T.Box3().setFromBufferAttribute(ctx.approach.geometry.attributes.position);
 apron.makeEmpty();
 const attr=ctx.approach.geometry.attributes.position;
 for(let i=0;i<attr.count;i++)apron.expandByPoint(new V().fromBufferAttribute(attr,i).applyMatrix4(inv));
 return {segments,switches,destination,seat,aisle,inv,apron};
}
const hc=(p,box)=>Math.hypot(Math.max(0,box.min.x-p.x,p.x-box.max.x),Math.max(0,box.min.z-p.z,p.z-box.max.z));
const round=n=>Number(n.toFixed(6));

// AABB per editable piece in the orthonormal sign frame. A true separation
// on any one of the four planar SAT axes suffices. Ignore height when
// comparing rolling stock so that the assessment remains conservative.
export function inspectPlacement(ctx,paths,root){
 const {segments,switches,destination,seat,aisle,apron}=paths;
 assert(!root.parent&&root.position.lengthSq()===0,'Validate only in stock sign space');
 const min={cart:Infinity,receiver:Infinity,exchange:Infinity};
 let toe=Infinity,headroom=Infinity,boarding=Infinity,capsule=Infinity,walk=Infinity;
 const aggregate=new T.Box3(),boxes=[];
 root.updateMatrixWorld(true);
 for(const m of root.children){
   assert(m.isMesh&&!m.isLight&&!m.isSkinnedMesh);
   const b=new T.Box3().setFromObject(m,true);
   assert(!b.isEmpty()&&[...b.min.toArray(),...b.max.toArray()].every(Number.isFinite));
   const x=Math.max(Math.abs(b.min.x),Math.abs(b.max.x)),z=Math.max(Math.abs(b.min.z),Math.abs(b.max.z));
   if(b.min.y<2.23){
     // Low hardware must stay inside the original 120 x 100 mm post plan.
     assert(m.name.startsWith('mast.')&&x<=.060001&&z<=.050001,'Low projection '+m.name);
     assert(b.min.y>=1.325||b.min.z>-.035,'Do not cover original text');
     boarding=Math.min(boarding,hc(destination,b)-1.36);
   }else headroom=Math.min(headroom,b.min.y);
   const apronGap=Math.hypot(Math.max(0,b.min.x-apron.max.x,apron.min.x-b.max.x),
      Math.max(0,b.min.z-apron.max.z,apron.min.z-b.max.z));
   walk=Math.min(walk,apronGap);
   for(let i=1;i<aisle.length;i++){
     // Overestimate each of the original eight swept capsule sub-steps
     // by the bounding box of its end axes, then subtract the radius.
     const s=new T.Box3().setFromPoints([aisle[i-1],aisle[i]]);s.min.y-=.545;s.max.y+=.545;
     const gaps=['x','y','z'].map(k=>Math.max(0,b.min[k]-s.max[k],s.min[k]-b.max[k]));
     capsule=Math.min(capsule,Math.hypot(...gaps)-.287-.01);
   }
   aggregate.union(b);boxes.push(b);
 }
 assert(hasClearance(boarding,.12)&&hasClearance(headroom,2.23)&&hasClearance(walk,.2)&&hasClearance(capsule,.1),
   'Interference with landing '+JSON.stringify({boarding,headroom,walk,capsule}));
 for(const p of switches)toe=Math.min(toe,hc(p,aggregate));
 const center=aggregate.getCenter(new V()),half=aggregate.getSize(new V()).multiplyScalar(.5);
 for(const {x,z,fx,fz,L,W,kind} of segments){
   const X=center.x-x,Z=center.z-z,a=Math.abs(fx),b=Math.abs(fz);
   const gap=Math.max(Math.abs(X)-half.x-L*a-W*b,Math.abs(Z)-half.z-L*b-W*a,
    Math.abs(X*fx+Z*fz)-L-half.x*a-half.z*b,Math.abs(Z*fx-X*fz)-W-half.x*b-half.z*a);
   min[kind]=Math.min(min[kind],gap);
 }
 for(const n of Object.values(min))assert(hasClearance(n,.25),'Vehicle sweep too close: '+n);
 assert(hasClearance(toe,6),'Switch window not free');
 assert(ctx.sign.matrixWorld.determinant()>.999999);
 return {lowProjectionWithinOriginalPost:true,overheadM:round(headroom),boardingDiscMarginM:round(boarding),
   transferCapsuleMarginM:round(capsule),approachMarginM:round(walk),turnoutPlanMarginM:round(toe),
   railProbeCount:segments.length,railSampleMaxStepM:.025,cartPlanMarginM:round(min.cart),
   upperLeadPlanMarginM:round(min.receiver),exchangePlanMarginM:round(min.exchange)};
}
function hasClearance(value,limit){return Number.isFinite(value)&&value>=limit;}
