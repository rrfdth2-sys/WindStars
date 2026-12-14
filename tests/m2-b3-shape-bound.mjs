// Actual shape-axis projection, independently of the manifold cache, GJK
// pair query and spatial broad phase. Positive lower bound => no steel can
// support this wheel at this instant. Non-positive is *inconclusive*.
// This observer cannot act on the world and never grants permission.
function unitY(q){
 const {x,y,z,w}=q,s=x*x+y*y+z*z+w*w;
 if(!Number.isFinite(s)||Math.abs(s-1)>.00001)throw Error("INVALID_COLLIDER_ROTATION");
 return [2*(x*y+z*w)/s,1-2*(x*x+z*z)/s,2*(y*z-x*w)/s];
}
function maxSteelY(R,b){
 const type=b.shapeType(),[x,y,z]=unitY(b.rotation());
 const o=b.translation().y;
 if(type===R.ShapeType.Cuboid){
   const h=b.halfExtents();
   return o+Math.abs(x*h.x)+Math.abs(y*h.y)+Math.abs(z*h.z);
 }
 if(type!==R.ShapeType.ConvexPolyhedron&&type!==R.ShapeType.TriMesh)
   throw Error("UNKNOWN_RUNNING_SECTION");
 const v=b.vertices();
 if(!v.length||v.length%3)throw Error("EMPTY_RUNNING_SECTION");
 let m=-Infinity;
 for(let i=0;i<v.length;i+=3)m=Math.max(m,x*v[i]+y*v[i+1]+z*v[i+2]);
 return o+m;
}
export function lowerBound(R,rig,rim){
 const kind=rim.shapeType(),rounded=kind===R.ShapeType.RoundCylinder;
 if(!rounded&&kind!==R.ShapeType.Cylinder)throw Error("UNKNOWN_TREAD");
 const edge=rounded?rim.roundRadius():0,r=rim.radius(),h=rim.halfHeight();
 if(Math.abs(r+edge-.16)>1e-6||Math.abs(h+edge-.06)>1e-6)throw Error("PROFILE_NOT_B2");
 const cos=Math.min(1,Math.abs(unitY(rim.rotation())[1]));
 const lowest=rim.translation().y-r*Math.sqrt(1-cos*cos)-h*cos-edge;
 let max=-Infinity;
 for(const [handle] of rig.steelNames){
   const c=rig.w.getCollider(handle);
   if(!c||!c.isValid()||!c.isEnabled()||c.isSensor())return null;
   max=Math.max(max,maxSteelY(R,c));
 }
 if(!Number.isFinite(max+lowest))throw Error("NO_FINITE_STEEL_BOUNDS");
 const mm=x=>Math.round(1e8*x)/1e8;
 return {axisAbsY:mm(cos),highestSteelY:mm(max-rig.origin.Y),
    lowestRimY:mm(lowest-rig.origin.Y),minSeparationM:mm(lowest-max)};
}
