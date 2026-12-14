import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {readFileSync,writeFileSync} from "node:fs";
import {manual,ready,withBrowser} from "./browser.mjs";

const [cooked,output]=process.argv.slice(2);
assert(cooked&&output,"usage: node tests/g07-m01-west-apron-hit-owner.mjs exact-districts.json receipt.json");
const districts=JSON.parse(readFileSync(cooked)), sha=createHash("sha256").update(JSON.stringify(districts)).digest("hex");
assert.equal(sha,"2e20a3ca2722d9977140f4a545c9545a0dbba4fd75f335b3deba03537830df2d");
const start=[-134,-9.7,-91,"L-1"];
// The single unchanged centreline ray from c4d4a89: row .75, offset 0,
// height 1.7. Recompute unrounded point from the published proposal.
const rim=[-138.307207,-9.7,-75.92343],inward=[-.581241,0,-.813731];
const origin=[rim[0]+.75*inward[0],rim[1]+1.7,rim[2]+.75*inward[2]];
const direction=inward.map(v=>-v||0), maxToi=4;

await withBrowser(async page=>{
 await manual(page);
 await page.addInitScript(({districts,start})=>sessionStorage.setItem("windstars.studio.trial.2",JSON.stringify({
  id:"windstars-underground-review",districts,start,hour:14,weather:0})),{districts,start});
 await page.goto("/?studio=2");await ready(page);
 const witness=await page.evaluate(async({origin,direction,maxToi,rim})=>{
  const R=(await import("/tests/g07-m01-rapier-ref.fixture.ts")).default;
  const {phys,scene,p}=debug,V=p.constructor,key="windstars.studio.trial.2";
  const capture=()=>({position:p.toArray(),localKeys:localStorage.length,trial:sessionStorage.getItem(key)});
  const a=capture();
  const hit=phys.world.castRayAndGetNormal(new R.Ray(new V(...origin),new V(...direction)),maxToi,true,undefined,undefined,phys.capsule);
  if(!hit)return {rayMiss:true,storeUnchanged:JSON.stringify(a)===JSON.stringify(capture())};
  const c=hit.collider,v=c.shape.vertices,idx=c.shape.indices;
  const matches=[];
  scene.traverse(o=>{
   const r=o.geometry?.attributes?.position?.array, index=o.geometry?.index?.array;
   if(v&&idx&&r?.length===v.length&&index?.length===idx.length&&
      v.every((x,i)=>Object.is(x,r[i]))&&idx.every((x,i)=>x===index[i])){
    matches.push({name:o.name,verts:r.length/3,triangles:index.length/3,
      identityRenderTransform:o.matrixWorld.elements.every((x,i)=>Math.abs(x-(i%5===0?1:0))<1e-12)});
   }
  });
  const loc=c.translation(),rot=c.rotation(),
   identityColliderTransform=[loc.x,loc.y,loc.z,rot.x,rot.y,rot.z].every(x=>Math.abs(x)<1e-12)&&Math.abs(Math.abs(rot.w)-1)<1e-12;
  const normal=[hit.normal.x,hit.normal.y,hit.normal.z], hitPoint=origin.map((x,i)=>x+hit.timeOfImpact*direction[i]);
  const sub=(a,b)=>a.map((x,i)=>x-b[i]), dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),
   cv=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],
   norm=a=>Math.hypot(...a), unit=a=>a.map(x=>x/norm(a)), frameN=unit(direction);
  const agreeingFaces=[];
  // Do not treat opaque Rapier feature IDs as an index; independently resolve
  // exact numeric triangles containing this hit, only on untransformed arrays.
  if(identityColliderTransform&&matches.length===1&&matches[0].identityRenderTransform&&v&&idx)
   for(let i=0;i<idx.length;i+=3){
    const tri=[0,1,2].map(j=>Array.from(v.slice(idx[i+j]*3,idx[i+j]*3+3)));
    if(hitPoint.some((x,j)=>x<Math.min(...tri.map(a=>a[j]))-2e-5||x>Math.max(...tri.map(a=>a[j]))+2e-5))continue;
    const e=sub(tri[1],tri[0]), f=sub(tri[2],tri[0]), w=sub(hitPoint,tri[0]), n=cv(e,f);
    if(norm(n)<1e-10)continue;
    const fn=unit(n),error=dot(w,fn);
    if(Math.abs(error)>2e-5||Math.abs(dot(fn,normal))<.99999)continue;
    const ee=dot(e,e), ef=dot(e,f),ff=dot(f,f),ew=dot(e,w),fw=dot(f,w),den=ee*ff-ef*ef;
    if(den<=1e-15)continue;
    const b=(ff*ew-ef*fw)/den, m=(ee*fw-ef*ew)/den;
    if(b<-.00002||m<-.00002||b+m>1.00002)continue;
    if(agreeingFaces.length>=8)break;
    agreeingFaces.push({triangleOrdinal:i/3,vertexIds:[idx[i],idx[i+1],idx[i+2]],normal:fn,
      normalAbsCos:Math.abs(dot(fn,normal)),observedHitPlaneErrorM:error,
      signedToFixedSectionM:tri.map(p=>dot(sub(p,rim),frameN)),
      maxHeightM:Math.max(...tri.map(v=>v[1])),minHeightM:Math.min(...tri.map(v=>v[1]))});
   }
  return {shape:c.shape.type,toi:hit.timeOfImpact,normal,hitPoint,feature:hit.featureId??null,
   matchedRenderOwners:matches,identityColliderTransform,agreeingFaces,
   storedFixtureOnly:a.localKeys===0&&a.trial!==null,storeUnchanged:JSON.stringify(a)===JSON.stringify(capture())};
 },{origin,direction,maxToi,rim});
 const reached=!witness.rayMiss&&witness.shape===6&&Math.abs(witness.toi-.75)<=3e-5&&
  Math.hypot(witness.normal[0]+.58124,witness.normal[1],witness.normal[2]+.81373)<.00005;
 const exactOwner=reached&&witness.matchedRenderOwners.length===1?witness.matchedRenderOwners[0].name:null;
 const report={mode:"one previously surveyed B22 west apron rim ray, read-only",districtSha:sha,start,
  exactPrior:{source:"c4d4a8904e3f18e27fb10992f0bd69a2afebe611",rowInboardM:.75,offsetM:0,heightAboveFloorM:1.7},
  origin,direction,maxToi,witness,reproducedPrior:reached,exactOwner,status:"HOLD",
  prescribedNext:!reached?"PRIOR_RAY_NOT_REPRODUCED":!exactOwner?"OWNER_INDETERMINATE":
   exactOwner!=="network/geology"?"PREVIOUS_SECTION_OWNER_FILTER_IS_NOT_THIS_SIDE_WALL":
   !witness.agreeingFaces.length?"HIT_FACE_INDEPENDENT_MATCH_MISSING":"SAME_OWNER_REVIEW_SIGNED_FACE_DISTANCES_ONLY",
  actualWeld:"NOT RUN",separator6p5:"NOT RUN",repeatedBroadSurvey:false,changedGeometry:false};
 writeFileSync(output,JSON.stringify(report,null,2)+"\n");
 console.log(JSON.stringify(report));
 assert(witness.storeUnchanged);
 if(!reached)throw Error("PINNED_RAY_NOT_REPRODUCED");
 assert(witness.storedFixtureOnly);
},{viewport:{width:1024,height:512},deviceScaleFactor:1});
