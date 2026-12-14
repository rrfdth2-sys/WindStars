import assert from "node:assert/strict";
import {lowerBound} from "./m2-b3-shape-bound.mjs";
const R={ShapeType:{Cuboid:1,ConvexPolyhedron:9,TriMesh:6,Cylinder:10,RoundCylinder:14}};
const q=(z,t=0)=>({x:0,y:0,z:Math.sin(z/2),w:Math.cos(z/2)+t});
const rim=(turn,round=true)=>({
    shapeType:()=>round?14:10,roundRadius:()=>.006,radius:()=>round?.154:.16,halfHeight:()=>round?.054:.06,
    translation:()=>({y:142.344}),rotation:()=>q(turn)});
const c={isValid:()=>true,isEnabled:()=>true,isSensor:()=>false,shapeType:()=>1,
   translation:()=>({y:142.15}),rotation:()=>q(0),halfExtents:()=>({x:.5,y:.03,z:.03})};
const make=parts=>({steelNames:new Map(parts.map((v,i)=>[i,"id."+i])),origin:{Y:142},w:{getCollider:i=>parts[i]}});
const test=(r,...parts)=>lowerBound(R,make(parts),r);
assert.equal(test(rim(Math.PI/2),c).minSeparationM,.004);
assert.equal(test(rim(0),c).minSeparationM,.104);
assert.equal(test(rim(0,false),c).minSeparationM,.104);
const theta=.14;
assert(Math.abs(test(rim(Math.PI/2-theta),c).minSeparationM-(.164-.154*Math.cos(theta)-.054*Math.sin(theta)-.006))<1e-8);
assert.equal(test(rim(Math.PI/2),c,{...c,rotation:()=>q(Math.PI/2)}).minSeparationM,-.466);
const hull={...c,shapeType:()=>9,rotation:()=>q(Math.PI/2),vertices:()=>[-.05,0,0,0,0,0,.035,0,0]};
assert.equal(test(rim(Math.PI/2),hull,c).minSeparationM,-.001);
assert.equal(test(rim(Math.PI/2),c,{...hull,isSensor:()=>true}),null);
assert.throws(()=>test(rim(0)),/NO_FINITE_STEEL_BOUNDS/);
assert.throws(()=>test(rim(0),{...c,shapeType:()=>0}),/UNKNOWN_RUNNING_SECTION/);
assert.throws(()=>test({...rim(0),radius:()=>.13},c),/PROFILE_NOT_B2/);
assert.throws(()=>test({...rim(0),rotation:()=>q(0,.1)},c),/INVALID_COLLIDER_ROTATION/);
console.log("Shape projection: 11 static checks, no physical approval.");
