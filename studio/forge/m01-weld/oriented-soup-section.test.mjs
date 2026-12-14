import test from "node:test";
import assert from "node:assert/strict";
import {sectionExactTriangleSoup as section} from "./oriented-soup-section.mjs";
const gate={origin:[0,0,0],u:[1,0,0],v:[0,1,0],normal:[0,0,1],halfWidth:2,halfHeight:2,halfDepth:.3};
const vertices=[
 [-1,-1,-1],[1,-1,-1],[1,1,-1],[-1,1,-1],
 [-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1],
];
const faces=[
 [0,2,1],[0,3,2],[4,5,6],[4,6,7],
 [0,1,5],[0,5,4],[1,2,6],[1,6,5],[2,3,7],[2,7,6],[3,0,4],[3,4,7],
];
const separate=()=>({positions:[...vertices.flat(),...vertices.map(([x,y,z])=>[x+10,y,z]).flat()],
 indices:[...faces.flat(),...faces.map(f=>f.map(i=>i+8)).flat()]});
const groups=xs=>Array.from({length:xs.length/3},(_,i)=>xs.slice(i*3,i*3+3));
test("closed exact grid section and an unaffected exact outside digest",()=>{
 const model=separate(), before=JSON.stringify(model);
 const a=section(model,gate);
 assert.equal(JSON.stringify(model),before);assert.equal(a.sectionUvMm.length,8);
 assert.equal(Math.abs(a.area2Mm2),8000000);
 assert.equal(a.outsideTriangleCount,16);
 assert.equal(a.status,"DIAGNOSTIC_ONLY");assert.equal(a.compileAllowed,false);assert.equal(a.actualWeld,"NOT RUN");
 const order=groups(model.indices).reverse().map(([x,y,z])=>[y,z,x]).flat();
 const b=section({...model,indices:order},gate);assert.deepEqual(a,b);
 const outside=separate();outside.positions[8*3]+=.000002;
 const c=section(outside,gate);assert.deepEqual(c.sectionUvMm,a.sectionUvMm);
 assert.notEqual(c.sourceDigest,a.sourceDigest);assert.notEqual(c.outsideDigest,a.outsideDigest);
});
test("arbitrary right-handed oriented plane, not old global cut box",()=>{
 const source=separate(), rotated={positions:groups(source.positions).map(([x,y,z])=>[z+4,y+5,-x+6]).flat(),indices:source.indices};
 const realFrame={...gate,origin:[4,5,6],u:[0,0,-1],v:[0,1,0],normal:[1,0,0]};
 const a=section(source,gate), b=section(rotated,realFrame);
 assert.deepEqual(a.sectionUvMm,b.sectionUvMm);assert.equal(a.area2Mm2,b.area2Mm2);
 assert.notEqual(a.sourceDigest,b.sourceDigest);
 assert.throws(()=>section(rotated,{...realFrame,normal:[-1,0,0]}),/SECTION_GATE/);
});
test("reject open, shared, locally inverted, and truncated seams",()=>{
 const m=separate(), open=groups(m.indices);open.splice(7,1);
 assert.throws(()=>section({...m,indices:open.flat()},gate),/OPEN_SECTION/);
 const shared=groups(m.indices);shared.push([...shared[7]]);
 assert.throws(()=>section({...m,indices:shared.flat()},gate),/SHARED_OR_WINDING/);
 const inverted=groups(m.indices);inverted[7].reverse();
 assert.throws(()=>section({...m,indices:inverted.flat()},gate),/SHARED_OR_WINDING/);
 assert.throws(()=>section(m,{...gate,halfWidth:.8}),/CLIPPED_SECTION/);
 const a=section(m,gate), expectedWinding=Math.sign(a.area2Mm2);
 const flipped=groups(m.indices).map(f=>f.reverse()).flat();
 assert.throws(()=>section({...m,indices:flipped},{...gate,expectedWinding}),/WRONG_WINDING/);
});
test("reject 2 loops, coincident face and a seam falsely unified by millimetre rounding",()=>{
 const pair=separate();for(let i=8*3;i<pair.positions.length;i+=3)pair.positions[i]-=6;
 assert.throws(()=>section(pair,{...gate,halfWidth:7}),/MULTIPLE_OR_SHARED_LOOPS/);
 assert.throws(()=>section(separate(),{...gate,origin:[0,0,-1]}),/COPLANAR/);
 const m=separate(), T=groups(m.indices), [ids,idx]=[T[7],m.positions.length/3], old=ids[2]*3;
 m.positions.push(m.positions[old]+.000005,m.positions[old+1],m.positions[old+2]);
 T[7][2]=idx;
 assert.throws(()=>section({...m,indices:T.flat()},gate),/QUANTIZATION_ALIAS/);
});

test("asymmetric reservation hashes actual depth ranges without widening",()=>{
 const m=separate(), {halfDepth,...frame}=gate;
 const a=section(m,gate), b=section(m,{...frame,depthMin:-.3,depthMax:2.05});
 assert.deepEqual(a.sectionUvMm,b.sectionUvMm);assert.equal(b.outsideTriangleCount,a.outsideTriangleCount-2);
 assert.notEqual(a.outsideDigest,b.outsideDigest);assert.equal(a.sourceDigest,b.sourceDigest);
 assert.throws(()=>section(m,{...gate,depthMin:-.3,depthMax:2.05}),/SECTION_GATE/);
});
