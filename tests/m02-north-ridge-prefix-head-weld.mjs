import assert from "node:assert/strict";
import {readFileSync as read} from "node:fs";
import {createHash} from "node:crypto";
import {createServer} from "vite";
const H=p=>createHash("sha256").update(read(p)).digest("hex"),json=p=>JSON.parse(read(p));
const [oldFile,phaseFile,spliceFile,production]=process.argv.slice(2);
const old=json(oldFile),phase=json(phaseFile),splice=json(spliceFile),fixture=json(production);
assert.deepEqual([oldFile,phaseFile,spliceFile].map(H),[
 "6bddb54e1feefca8ebd6c7bc1d77f8cdcf2c82f8d8491fee76c01a95077cdc45","d2ccd83c79ebecd6df6f59ccd29c0961bd2102e0391c7f603a66bf2f463ea495","5e70841957b272c2a191ffabfc5bca8f6ae98b054458065c30365a70b8138a93"]);
const exact=20.368853283804443,originalRailS=exact-.78;
const row=fixture.witness??fixture;
const a=phase.geometry.segments[0],b=phase.geometry.segments[1];assert(a.id.endsWith("ridge-prefix"));
const id=a.id,parts=a.parts.filter(p=>p.role==="running-head"),newHeads=[],replace=[];
for(const side of [-.53,.53]){
 const list=parts.filter(p=>p.id.endsWith("."+side)).sort((a,b)=>Number(a.id.split(".head.")[1].split(".")[0])-Number(b.id.split(".head.")[1].split(".")[0]));
 const vertices=list[0].vertices.slice(0,4),indices=[],caps=[0,1,2,0,2,3,4,6,5,4,7,6],rest=list[0].indices.slice(12);
 assert.deepEqual(list[0].indices.slice(0,12),caps);
 for(const [j,g] of list.entries()){
  assert.equal(g.vertices.length,8);
  for(const i of [0,1,2,3])assert.deepEqual(vertices.at(-4+i),g.vertices[i]);
  vertices.push(...g.vertices.slice(4));
  indices.push(...rest.map(x=>x+j*4));replace.push(g.id);
 }
 indices.push(...caps.slice(0,6),...caps.slice(6).map(x=>x+(list.length-1)*4));
 const closed=new Map();
 for(let i=0;i<indices.length;i+=3)for(const [a,b] of [[indices[i],indices[i+1]],[indices[i+1],indices[i+2]],[indices[i+2],indices[i]]]){
  const k=a<b?a+":"+b:b+":"+a,l=closed.get(k)??[0,0];l[0]++;l[1]+=Math.sign(b-a);closed.set(k,l);
 }
 assert([...closed.values()].every(([n,d])=>n===2&&d===0));
 newHeads.push({id:id+".head.welded."+(side<0?"left":"right"),role:"running-head",vertices,indices,originalVisibleCrossSections:list.length+1,manifoldEdges:closed.size});
}
const {predecessorReplacement:crop}=splice.geometry,keep=new Map(crop.parts.map(e=>[e.id,e.replacement??null]));
const tail=old.geometry.parts.filter(p=>p.role==="rail-head").flatMap(p=>keep.has(p.id)?(keep.get(p.id)?[keep.get(p.id)]:[]):[p]).slice(-14);
const neighbors=[...tail,...b.parts.filter(p=>p.role==="running-head").slice(0,12)];
const jointIds=tail.slice(-2).map(q=>q.id),sameOrigin=[238,17,147];
for(const [n,side] of [-.53,.53].entries()){
 const oldEnd=tail.findLast(q=>q.id.endsWith("."+side)),fresh=newHeads[n],ring=oldEnd.vertices.slice(4);
 assert(jointIds.includes(oldEnd.id)&&ring.length===4);
 for(let i=0;i<4;i++){
  assert(Math.hypot(...fresh.vertices[i].map((w,j)=>w-ring[i][j]))<.004);
  fresh.vertices[i]=ring[i];
 }
}
const rebased=[...jointIds,...newHeads.map(q=>q.id)];

const v=await createServer({configFile:false,server:{middlewareMode:true,hmr:false,watch:null},optimizeDeps:{noDiscovery:true,include:[]},define:{__WS_PRIVATE_CREEK__:"false",__WS_PRIVATE_FACADES__:"false"}});
try{
const {compileFixedRailLane}=await v.ssrLoadModule("/src/cartography/rail-line.ts");
const {railFrame}=await v.ssrLoadModule("/src/cartography/rail-volume.ts");
const line=compileFixedRailLane("main",[crop.edge,...a.edges,...b.edges],.16,6,0);
const R=(await import("../node_modules/@dimforge/rapier3d-compat/rapier.es.js")).default;await R.init();
const start=line.edges[1].s0,end=start+a.lengthM;
function test(shape, mode){
 const W=new R.World({x:0,y:0,z:0}),map=new Map();
 for(const p of [...neighbors,...shape]){
  // Production prepareReturnMeshes first quantizes the world stream for
  // both rendering and the collision pipeline; rebasing before Float32
  // would miss the real 10 µm gap.
  const coords=Float32Array.from(p.vertices.flat()),c=[0,0,0];
  for(let n=0;n<coords.length;n++)c[n%3]+=coords[n]/(coords.length/3);
  if(mode==="shared closed strip"&&rebased.includes(p.id))c.splice(0,3,...sameOrigin);
  const local=coords.map((x,n)=>x-c[n%3]);
  const g=W.createCollider(R.ColliderDesc.trimesh(local,Uint32Array.from(p.indices),R.TriMeshFlags.FIX_INTERNAL_EDGES).setTranslation(...c));
  map.set(g.handle,p.id);
 }
 W.step();
 function cast(railM,side){
  const f=railFrame(line.at(railM)),q=f.p.clone().addScaledVector(f.right,side);q.y+=.38;
  const h=W.castRayAndGetNormal(new R.Ray(q,{x:0,y:-1,z:0}),.29,true);
  const ok=!!h&&Math.abs(h.timeOfImpact-.174)<=.024&&h.normal.y>=.92;
  return {railM,side,xyz:q.toArray(),at:h?map.get(h.collider.handle):null,distance:h?.timeOfImpact??null,normalY:h?.normal.y??null,ok};
 }
 const target=[-.001,0,.001].map(d=>cast(originalRailS+d,-.53));
 // Match the actual ship route using rigid axle offsets and the same true
 // height/normal/margin thresholds. No helper plate or lengthened ray.
 let calls=0,minNormal=1,maxHeightError=0,miss=[],maxMiss=0;
 const take=(s,side)=>{const q=cast(s,side);calls++;if(!q.ok){maxMiss++;if(miss.length<14)miss.push(q);}else{minNormal=Math.min(minNormal,q.normalY);maxHeightError=Math.max(maxHeightError,Math.abs(q.distance-.174));}};
 for(let s=start-.15;s<=end+.15;s+=.00095)for(const side of [-.53,.53])take(s,side);
 for(let j=0,n=parts.length/2;j<=n;j++)for(let d=-.002;d<=.002001;d+=.00001)for(const side of [-.53,.53])take(start+j*a.lengthM/n+d,side);
 for(const sign of [-1,1])for(let k=0,lim=Math.ceil((end-start)/.009);k<=lim;k++){
  const p=sign===1?start+k*(end-start)/lim:end-k*(end-start)/lim;
  for(const axle of [-.78,.78])for(const side of [-.53,.53])take(p+axle,side);
 }
 W.free();return {mode,target,calls,minNormal,maxHeightError,missCount:maxMiss,miss};
}
const before=test(parts,"original mesh list"),after=test(newHeads,"shared closed strip");
const known=[242.7244282288,18.0149017482,146.1417543778];
assert(Math.hypot(...before.target[1].xyz.map((x,i)=>x-known[i]))<.00001);
assert(before.target[0].ok&&!before.target[1].ok&&before.target[2].ok,JSON.stringify(before.target));
assert(after.target.every(q=>q.ok)&&after.missCount===0,JSON.stringify(after));
const refs=H(production);
console.log(JSON.stringify({schema:"windstars.m02.north.ridge-prefix-head-weld.v1",sources:{base: H(phaseFile),splice:H(spliceFile),predecessor:H(oldFile),productionWitness:refs},geometry:{segmentId:id,omitSourcePartIds:replace,addParts:newHeads,terrainDiff:[],gaugeM:1.06,outerMaterialIndicesAndTopProfilesRetained:true,unchangedRailLane:gather(a.edges),closedStopsRemain:true,sharedRebase:{origin:sameOrigin,partIds:rebased,policy:"Only listed true owners use identical origin; typed world coordinates stay the real geometry. Distinct old and new mesh owners preserved."},boundaryProfile:{oldTrackWidthM:.074,newTrackWidthM:.078,shapeTransitionM:a.lengthM/(parts.length/2),realWorldTopYUnchanged:true}},proof:{before,after,denseOriginalThresholds:{axle:[-.78,.78],side:[-.53,.53],rayLengthM:.29,normalizedSteelM:.174,maxNormDeltaM:.024,minNormalY:.92},notes:"Original failed shared plane exact, repaired via welded surface with identical ring sections and no added steel cap. No level or input changes. Real forward/backwards production retest separate."}}));
function gather(x){return x.map(e=>e.id);}
}finally{await v.close();}
