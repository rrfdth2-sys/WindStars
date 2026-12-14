import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {readFileSync,writeFileSync} from "node:fs";
import {manual,ready,withBrowser} from "./browser.mjs";
import {sectionExactTriangleSoup} from "../studio/forge/m01-weld/oriented-soup-section.mjs";

const [cooked,output]=process.argv.slice(2);
assert(cooked&&output,"usage: node tests/g07-m01-west-apron-stock-section.mjs exact-districts.json receipt.json");
const districts=JSON.parse(readFileSync(cooked));
const sha=createHash("sha256").update(JSON.stringify(districts)).digest("hex");
assert.equal(sha,"2e20a3ca2722d9977140f4a545c9545a0dbba4fd75f335b3deba03537830df2d");
const start=[-134,-9.7,-91,"L-1"];
// Exact authored shape in checks/g07-west/west-apron-reservation.json@26c38091,
// using wall datum/tangent in west-apron-gate.json pinned by that comparator.
// v points up, U is the surveyed tangent and N is measured outward sign.
const t=[.813731,-.581241],norm=Math.hypot(...t),u=[t[0]/norm,0,t[1]/norm];
const frame={origin:[-138.307207,-8.2,-75.92343],u,v:[0,1,0],normal:[-u[2],0,u[0]],
 halfWidth:3.05,halfHeight:1.5,depthMin:-.8,depthMax:2.05};

await withBrowser(async page=>{
 await manual(page);
 await page.addInitScript(({districts,start})=>sessionStorage.setItem("windstars.studio.trial.2",
  JSON.stringify({id:"windstars-underground-review",districts,start,hour:14,weather:0})),{districts,start});
 await page.goto("/?studio=2");await ready(page);
 // Raw arrays make only one short-lived hop from this browser into its Node test
 // parent. They are never delivered, written to disk or stored in the receipt.
 const mesh=await page.evaluate(()=>{
  const {scene,phys,p,world}=debug, name="network/geology", objects=[];
  const pos=()=>p.toArray(), key="windstars.studio.trial.2";
  const sizes=()=>({local:localStorage.length,trialPresent:sessionStorage.getItem(key)!==null,position:pos(),region:world.locate(p,0).region});
  const before=sizes();
  scene.traverse(o=>{if(o.name===name&&o.isMesh)objects.push(o);});
  if(objects.length!==1)return {error:"RENDER_OWNER_COUNT",objectCount:objects.length,before};
  const o=objects[0], pv=o.geometry?.attributes?.position?.array, ri=o.geometry?.index?.array;
  if(pv?.length!==35789*3||ri?.length!==32046*3)return {error:"RENDER_VERTEX_OR_INDEX_COUNT",before};
  const near=(x,y)=>Number.isFinite(x)&&Math.abs(x-y)<1e-12;
  if(!o.matrixWorld.elements.every((x,i)=>near(x,i%5===0?1:0)))return {error:"NONIDENTITY_RENDER_TRANSFORM",before};
  const matches=[];
  phys.world.forEachCollider(c=>{
   const v=c.shape?.vertices,i=c.shape?.indices;
   if(v?.length===pv.length&&i?.length===ri.length&&
      v.every((x,j)=>Object.is(x,pv[j]))&&i.every((x,j)=>x===ri[j]))matches.push(c);
  });
  if(matches.length!==1)return {error:"COLLIDER_ARRAY_PARITY_COUNT",matches:matches.length,before};
  const c=matches[0], loc=c.translation(), rot=c.rotation();
  if(![loc.x,loc.y,loc.z,rot.x,rot.y,rot.z].every(x=>near(x,0))||!near(Math.abs(rot.w),1))
   return {error:"NONIDENTITY_COLLIDER_TRANSFORM",before};
  return {before,after:sizes(),parity:{orderedGeometryValues:true,vertices:pv.length/3,triangles:ri.length/3,
   identityRenderAndColliderTransforms:true,matches:matches.length,name},
   positions:Array.from(pv),indices:Array.from(ri)};
 });
 let outcome,orderedGeometryDigest=null;
 if(mesh.error)outcome={status:"HOLD",preciseRejection:mesh.error};
 else {
  assert.deepEqual(mesh.before,mesh.after);assert.equal(mesh.before.local,0);assert.equal(mesh.before.trialPresent,true);
  const ordered=createHash("sha256"), scalar=Buffer.allocUnsafe(8);
  ordered.update("ordered-world-f64be+indices-u32be:");
  for(const v of mesh.positions){scalar.writeDoubleBE(v);ordered.update(scalar);}
  for(const i of mesh.indices){scalar.writeUInt32BE(i);ordered.update(scalar.subarray(0,4));}
  orderedGeometryDigest=ordered.digest("hex");
  try{
   const exact=sectionExactTriangleSoup({positions:mesh.positions,indices:mesh.indices},frame);
   outcome={status:"HOLD",section:"CLOSED_DIAGNOSTIC_ONLY",sectionUvMm:exact.sectionUvMm,
    area2Mm2:exact.area2Mm2,examined:exact.examined,outsideDigest:exact.outsideDigest,
    outsideTriangleCount:exact.outsideTriangleCount,sourceDigest:exact.sourceDigest};
  }catch(e){
   if(typeof e?.message!=="string"||!e.message.startsWith("M01_SECTION_"))throw e;
   outcome={status:"HOLD",section:"REJECTED",preciseRejection:e.message};
  }
  delete mesh.positions;delete mesh.indices;
 }
 const report={mode:"read-only exact B22 shared native geology probe; no rays or walks repeated",districtSha:sha,start,
  provenance:{wall:"a214d1e9a85746a7a7d53c95d69a20241ae3db33",apron:"c4d4a8904e3f18e27fb10992f0bd69a2afebe611",
   reservation:"26c38091",sourceData:"west-apron-gate + west-apron-reservation fixed frame"},
  frame,parity:mesh.parity??null,orderedGeometryDigest,storage:mesh.before,...outcome,
  archiveWholeMesh:false,compileAllowed:false,separator6p5:"NOT RUN",actualWeld:"NOT RUN",formalWorldChanged:false};
 writeFileSync(output,JSON.stringify(report,null,2)+"\n");
 console.log(JSON.stringify(report));
 if(mesh.error)throw Error(mesh.error);
},{viewport:{width:1024,height:512},deviceScaleFactor:1});
