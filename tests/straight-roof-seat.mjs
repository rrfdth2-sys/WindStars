import assert from "node:assert/strict";
import {splitWestSeat,insideWestSeat,westStraightSeat as s} from "../src/cartography/straight-roof-seat.ts";
const rx=s.a+s.rimX+.3,rz=s.h+s.rimZ+.3;
const src=[[-rx,-rz],[rx,-rz],[rx,rz],[-rx,rz]].map(([x,z])=>[s.x+x,-4.5+x*.08+z*.15,s.z+z]);
const tris=splitWestSeat(src);assert(tris.length>8);
const area=(a,b,c)=>((b[0]-a[0])*(c[2]-a[2])-(c[0]-a[0])*(b[2]-a[2]))*.5;
const D=tris.reduce((n,t)=>n+area(...t),0);
assert(Math.abs(D-rx*rz*4)<1e-8);
assert(tris.every(t=>area(...t)>1e-10));
const points=tris.flat(), core=points.filter(p=>insideWestSeat(p[0],p[2],1e-9));
assert(core.length>=12&&core.every(p=>Math.abs(p[1]-s.y)<1e-8));
for(const q of points.filter(p=>!insideWestSeat(p[0],p[2],Math.max(s.rimX,s.rimZ)))) {
 const [x,y,z]=q;assert(Math.abs(y-(-4.5+(x-s.x)*.08+(z-s.z)*.15))<1e-8);
}
assert.equal(splitWestSeat(src.map(p=>[p[0]+9,p[1],p[2]])),null);
console.log(JSON.stringify({area:D,triangles:tris.length,coreVertices:core.length,outsideUnaffected:true}));
