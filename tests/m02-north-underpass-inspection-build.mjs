import {subtractCells,strip,nativeVertices} from "./m02-forge-portal-mesh.mjs";
import assert from "node:assert/strict";
import {readFileSync as read} from "node:fs";
import {createHash} from "node:crypto";
import {createServer} from "vite";
const sha=b=>createHash("sha256").update(b).digest("hex");
const json=p=>JSON.parse(read(p));
const [field,candidateFile]=process.argv.slice(2);
assert(field&&candidateFile,"usage: node tests/m02-return-two-options.mjs <pinned field districts.json> <s43 survey geometry.json> <c61a01d bridge-portal.json>");
assert.equal(sha(read(field)),"5f8dda3f718691496ee73b17378a9d4e8ba35e2ba39e227682b01fe52da21fd4");
const g="studio/examples/m02/jade-west-return.geometry.json";
assert.equal(sha(read(g)),"2245bee6f908f51fa99b16ec0e435e4ae42f91894bdec0753332222953e984e1");
const districts=json(field);
globalThis.location={search:"?studio=2"};
globalThis.sessionStorage={getItem:()=>JSON.stringify({districts,id:"creekwind",start:districts.find(p=>p.id==="creekwind").start})};
const s=await createServer({configFile:false,logLevel:"error",appType:"custom",server:{middlewareMode:true,watch:null,hmr:false},optimizeDeps:{noDiscovery:true,include:[]},define:{__WS_PRIVATE_CREEK__:"false",__WS_PRIVATE_FACADES__:"false"}});
try{
const {height,path,reserved}=await s.ssrLoadModule("/src/land.ts");
const {waters}=await s.ssrLoadModule("/src/cartography/water/map.ts");
const {withinWorld}=await s.ssrLoadModule("/src/cartography/active.ts");
const mesh=(x,z)=>{const a=Math.floor(x),b=Math.floor(z),i=x-a,j=z-b,y1=height(a+1,b),y2=height(a,b+1);return i+j<1?(1-i-j)*height(a,b)+i*y1+j*y2:(i+j-1)*height(a+1,b+1)+(1-i)*y2+(1-j)*y1};
const input=process.argv[4],artifact=json(input),pin=sha(read(input));
assert.equal(pin,"67bce9df85788f83d8b9683dc9ccfe59c17e25ef262c529c6c387c96fcd55795");
const {compileFixedRailLane}=await s.ssrLoadModule("/src/cartography/rail-line.ts");
const line=compileFixedRailLane("main",artifact.geometry.edges,.16,6,0), n=line.lengthM, base=16.55;
const {position:O,tangent:[dx,,dz]}=line.at(base),t=Math.hypot(dx,dz), A=[dx/t,dz/t],B=[-dz/t,dx/t];
const y0=O[1]+.50,loc=(a,b,y)=>[O[0]+A[0]*a+B[0]*b,y,O[2]+A[1]*a+B[1]*b];
const inv=p=>[(p[0]-O[0])*A[0]+(p[2]-O[2])*A[1],(p[0]-O[0])*B[0]+(p[2]-O[2])*B[1]];
const along=(d,w,h)=>{const {position:[x,y,z],tangent:[a,,b]}=line.at(d),q=Math.hypot(a,b);return [x-b*w/q,y+h,z+a*w/q];};
const state="m02.north.cw-main.inspection", id=state+".";
const oldRoad=districts.flatMap(d=>d.ways).find(p=>p.id==="cw-main"),ways=districts.flatMap(d=>d.ways);
const plots=json("src/world/plots.json"),{plotsClear}=await s.ssrLoadModule("/src/world/strata.ts");
const nearAssets=[...plots.plants.map(([x,z,k],i)=>[x,z,.45+.34*k,"tree."+i]),...plots.stones.map(([x,z,k],i)=>[x,z,.28+.8*k,"stone."+i])].filter(([x,z])=>Math.hypot(x-O[0],z-O[2])<14&&!plotsClear(x,z));
const nearest=(w,x,z)=>{let d=Infinity;for(let i=1;i<w.points.length;i++){const a=w.points[i-1],b=w.points[i],dx=b[0]-a[0],dz=b[2]-a[2],q=dx*dx+dz*dz;if(q<1e-8||a[3]!=="L0"||b[3]!=="L0")continue;const u=Math.min(1,Math.max(0,((x-a[0])*dx+(z-a[2])*dz)/q));d=Math.min(d,Math.hypot(x-a[0]-u*dx,z-a[2]-u*dz));}return d;};
const bounds={a0:-1.35,a1:1.35,b0:-7.30,b1:-2.70};
const guard=p=>{const [x,,z]=p,q=nearAssets.find(([X,Z,r])=>Math.hypot(x-X,z-Z)<r+.25), road=ways.find(w=>nearest(w,x,z)<w.width/2+.34);
 assert(withinWorld(x,z)&&!reserved(x,z,.30)&&!q&&!road&&!waters.surface(x,z,10.35),JSON.stringify({protectedCut:p,object:q?.[3],road:road?.id}));};
for(let i=0;i<=18;i++)for(let j=0;j<=30;j++)guard(loc(bounds.a0+2.70*i/18,bounds.b0+4.60*j/30,0));
const corners=[loc(bounds.a0,bounds.b0,0),loc(bounds.a0,bounds.b1,0),loc(bounds.a1,bounds.b0,0),loc(bounds.a1,bounds.b1,0)];
const X0=Math.floor(Math.min(...corners.map(p=>p[0])))-3,X1=Math.ceil(Math.max(...corners.map(p=>p[0])))+3,Z0=Math.floor(Math.min(...corners.map(p=>p[2])))-3,Z1=Math.ceil(Math.max(...corners.map(p=>p[2])))+6;
const tBefore=[],tAfter=[],cuts=[];
const outline=[p=>inv(p)[0]-bounds.a0,p=>bounds.a1-inv(p)[0],p=>inv(p)[1]-bounds.b0,p=>bounds.b1-inv(p)[1]];
for(let x=X0;x<X1;x++)for(let z=Z0;z<Z1;z++){
 const a=[x,height(x,z),z],b=[x,height(x,z+1),z+1],c=[x+1,height(x+1,z),z],d=[x+1,height(x+1,z+1),z+1];
 for(const [i,T] of [[0,[a,b,c]],[1,[b,d,c]]]){
  const cut=subtractCells(T,[outline],poly=>poly.forEach(guard));
  tBefore.push(T);tAfter.push(...(cut??[T]));if(cut)cuts.push({cell:[x,z],triangleIndex:i,replaceWith:cut});
 }
}
const parts=[],box=(label,role,a0,a1,b0,b1,lo,hi)=>parts.push(strip(loc,id+label,a0,a1,b0,b1,lo,hi,role));
const topProbe=loc(-.61,-2.68,0),topY=mesh(topProbe[0],topProbe[2]), rise=topY-y0;
const steps=32,h=rise/steps;
assert(h>.10&&h<.175);
const bottom=y0-1.00;
box("pit-foundation","continuous-inspection-bearing-raft",-1.35,1.35,-7.30,-2.68,bottom-.24,bottom+.10);
box("pit-west","embedded-retaining-wall",-1.35,1.35,-7.30,-7.19,bottom,Math.max(...corners.map(p=>mesh(p[0],p[2])))+.27);
box("pit-side-l","embedded-retaining-wall",-1.35,-1.24,-7.30,-2.70,bottom,topY+.27);
box("pit-side-r","embedded-retaining-wall",1.24,1.35,-7.30,-2.70,bottom,topY+.27);
box("bottom-bay","supported-inspection-bay",-1.35,1.35,-3.86,-1.40,y0-.34,y0);
box("bay-footing","bay-sidewall-and-floor-support",-1.35,1.35,-3.86,-1.78,bottom,y0-.26);
box("bay-east-side-support","bay-underfloor-support",-1.35,1.35,-1.80,-1.40,O[1]-1.15,y0-.29);
// Local short aperture in only one lining flank. Both old crown and sill remain.
const count=Math.ceil(n/.65),replace=[],op0=15.175,op1=17.925;
for(const key of ["left","back-left"])for(let i=0;i<count;i++){
 const a=i*n/count,b=(i+1)*n/count;
 if(b<=op0||a>=op1)continue;
 const stem="m02.north.cw-main.underpass."+key+"."+i;
 assert(artifact.geometry.parts.some(q=>q.id===stem));replace.push(stem);
 const [lo,hi]=key==="left"?[-1.86,-1.44]:[-1.94,-1.85],top=key==="left"?3.42:3.45, bottom=key==="left"?-.64:-1.13;
 for(const [u,v,w,x,j] of [[a,Math.min(b,op0),bottom,top,"fullA"],[Math.max(a,op1),b,bottom,top,"fullB"],[Math.max(a,op0),Math.min(b,op1),bottom,.46,"sill"],[Math.max(a,op0),Math.min(b,op1),2.98,top,"lintel"]]){
  if(v-u>.003)parts.push(strip(along,stem+"."+j,u,v,lo,hi,w,x,"port-preserving-structural-aperture"));
 }
}
for(const [j,a] of [[0,-1.42],[1,1.32]])box("portal-post."+j,"real-aperture-jamb",a,a+.1,-2,-1.43,O[1]-1.15,O[1]+3.24);
box("portal-header","bearing-crown-transfer",-1.40,1.42,-2.08,-1.43,O[1]+2.91,O[1]+3.25);
const flights=[],out=-6.14,inside=-3.82,W=.29;
for(let f=0;f<4;f++){
 const left=f%2===0 ? -.10:-1.24, right=f%2===0?1.24:.10, start=f%2===0?inside:out,dir=f%2===0?-1:1;
 const p=[];
 for(let j=0;j<8;j++){
  const b0=start+dir*j*W,b1=b0+dir*W, y=y0+h*(f*8+j+1);
  const nose=.20;
  // Contact surface and visible stone use the same beveled block;
  // 18mm remains a real discrete rise, the rest is climbing bevel.
  const stepProfile=(d,a,e)=>loc(a,b0+dir*d,y-h+.018+(h-.018)*d/nose+e);
  parts.push(strip(stepProfile,id+"tread."+f+"."+j+".bevel",0,nose,left,right,-.16,0,"solid-visible-stone-tread-bevel"));
  const bd=b0+dir*nose;
  box("tread."+f+"."+j+".flat","solid-visible-stone-tread-flat",left,right,Math.min(bd,b1),Math.max(bd,b1), y-.16,y);
  p.push({a:f%2===0?.60:-.60,b:b0+dir*.247,y});
 }
 // Flight stringers make contact to every tread and rise with the steps.
 const yLo=y0+h*(f*8+1), yHi=y0+h*(f*8+8);
 for(const a of [left+.09,right-.09]){
  const L=(d,w,e)=>loc(a+w,start+dir*d*(Math.abs(out-inside)),yLo+d*(yHi-yLo)+e);
  parts.push(strip(L,id+"stringer."+f+"."+a,0,1,-.06,.06,-.26,-.115,"continuous-stone-stair-stringer"));
 }
 const y=y0+h*((f+1)*8),Z=dir<0?[bounds.b0,out]:[inside,bounds.b1];
 if(f<3){
  box("landing."+f,"solid-switchback-landing",-1.24,1.24,...Z,y-.16,y);
  for(const a of [-1.20,1.1])box("landing-jamb."+f+"."+a,"landing-load-into-retaining-wall",a,a+.10,...Z,y-.27,y-.08);
 }else box("upper-inlet","supported-non-public-inspection-inlet",-1.24,.03,...Z,y-.18,y);
 flights.push({f,p,landingB:(Z[0]+Z[1])/2,exitY:y});
}
const {railFrame}=await s.ssrLoadModule("/src/cartography/rail-volume.ts");
const R=(await import("../node_modules/@dimforge/rapier3d-compat/rapier.es.js")).default;await R.init();
const V=([x,y,z])=>({x,y,z}),Q={x:0,y:0,z:0,w:1};
const oldForm=artifact.geometry.parts.filter(a=>!replace.includes(a.id));
const roadSamples=[];
for(let x=251.3;x<257;x+=.39)for(let z=131;z<133;z+=.23)if(nearest(oldRoad,x,z)<1.2)roadSamples.push([x,z]);
function run(mode){
 const w=new R.World({x:0,y:-9.81,z:0}),ids=new Map();
 const stock=w.createCollider(nativeVertices(R,mode==="uncut"?tBefore:tAfter));ids.set(stock.handle,"stock-terrain");
 for(const p of [...oldForm,...parts]){
  if(mode==="no-bearing"&&p.id===id+"bay-footing")continue;
  const a=p.vertices.reduce((s,q)=>s.map((x,i)=>x+q[i]/p.vertices.length),[0,0,0]);
  ids.set(w.createCollider(R.ColliderDesc.trimesh(Float32Array.from(p.vertices.flatMap(q=>q.map((x,i)=>x-a[i]))),Uint32Array.from(p.indices)).setTranslation(...a)).handle,p.id);
 }
 w.step();
 const c=new R.Capsule(.56,.30), seq=[]; // existing physical character capsule (0.60m wide,1.72m tall)
 const waypoint=(a,b,y)=>{seq.push([a,b,y]);};
 waypoint(.60,-1.89,y0);waypoint(.60,-3.55,y0);
 for(const f of flights){
  for(const p of f.p)waypoint(p.a,p.b,p.y);
  const a=f.f%2===0?.60:-.60;
  waypoint(a,f.landingB,f.exitY);
  if(f.f<3)waypoint(-a,f.landingB,f.exitY);
 }
 const ext=loc(-.60,-2.33,0),extY=mesh(ext[0],ext[2]);assert(Math.abs(extY-topY)<.32);
 waypoint(-.60,-2.33,extY);
 let tests=0,obs=[],roadMiss=0,roadErr=0;
 const journeys=[];
 for(const d of [1,-1]){
  const route=d===1?seq:[...seq].reverse(),start=route[0], startY=start[2]+.872;
  const body=w.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(...loc(start[0],start[1],startY)));
  const actor=w.createCollider(R.ColliderDesc.capsule(.56,.30),body), k=w.createCharacterController(.012);
  k.enableSnapToGround(.31);k.enableAutostep(.32,.22,false);k.setMaxSlopeClimbAngle(.88);k.setMinSlopeSlideAngle(.92);k.setCharacterMass(49);
  w.timestep=1/60;w.step();let reached=0,fallen=false,maxElevError=0,collisionOwners={};
  // Approximate walk input only: horizontal unit speed to each physical step
  // and integrating a gravity request; no Y target or force position writes.
  for(let j=1;j<route.length;j++){
   const p=route[j],next=loc(p[0],p[1],p[2]),D=.047;let arrived=false,velY=0;
   for(let i=0;i<180;i++){
    const xx=body.translation(),u=next[0]-xx.x,v=next[2]-xx.z,dist=Math.hypot(u,v);
    if(dist<.023&&Math.abs(xx.y-next[1]-.872)<.17){arrived=true;break;}
    velY=Math.max(velY-9.81/60,-5.5);const a=Math.min(D,dist)/Math.max(dist,1e-8);
    k.computeColliderMovement(actor,{x:u*a,y:velY/60,z:v*a});
    for(let h=0;h<k.numComputedCollisions();h++){
     const x=k.computedCollision(h),key=ids.get(x.collider?.handle)??"unclassified";collisionOwners[key]=(collisionOwners[key]??0)+1;
    }
    const q=k.computedMovement();if(k.computedGrounded())velY=0;
    body.setNextKinematicTranslation({x:xx.x+q.x,y:xx.y+q.y,z:xx.z+q.z});w.step();tests++;
    if(body.translation().y<bottom-1){fallen=true;break;}
   }
   if(!arrived){obs.push({d,j,target:p,centre:body.translation(),local:inv([body.translation().x,0,body.translation().z]),collisionOwners});break;}
   reached=j;maxElevError=Math.max(maxElevError,Math.abs(body.translation().y-.872-next[1]));
  }
  journeys.push({direction:d,reached,target:route.length-1,walkedWithoutJump:reached===route.length-1&&!fallen,maxElevError});
  w.removeCharacterController(k);w.removeRigidBody(body);w.step();
 }
 const floorRays=[];
 for(const p of seq){
  const X=loc(p[0],p[1],p[2]+.42),hit=w.castRay(new R.Ray(V(X),{x:0,y:-1,z:0}),.62,true);
  floorRays.push({p,owner:ids.get(hit?.collider.handle)??null,err:hit?hit.timeOfImpact-.42:null});
 }
 for(const [x,z] of roadSamples){
  const h=w.castRay(new R.Ray({x,y:64,z},{x:0,y:-1,z:0}),64,true);
  if(!h||ids.get(h.collider.handle)!=="stock-terrain")roadMiss++;else roadErr=Math.max(roadErr,Math.abs(64-h.timeOfImpact-mesh(x,z)));
 }
 const support=[];
 for(const [a,b] of [[-.60,-3.35],[0,-3.35],[.60,-3.35]]){
  const H=w.castRay(new R.Ray(V(loc(a,b,y0)),{x:0,y:-1,z:0}),.65,true,undefined,undefined,undefined,undefined,q=>ids.get(q.handle)===id+"bay-footing");
  support.push(!!H);
 }
 let carSweep=null, boardingHeadroomM=null;
 if(mode==="built"){
  const rShell=new R.Cuboid(1.70,(2.56-.352)/2,1.145);
  const cPos=q=>q.p.clone().addScaledVector(q.u,(2.56+.352)/2);let count=0,bad=[];
  for(const d of [1,-1])for(let j=0;j<106;j++){
   const lo=2.65,hi=n-2.65,s=d===1?lo+(hi-lo)*j/106:hi-(hi-lo)*j/106;
   const e=s+d*(hi-lo)/106,F=railFrame(line.at(s)),G=railFrame(line.at(e)),P=cPos(F),Q=cPos(G);
   const q=w.castShape(P,F.q,Q.clone().sub(P),rShell,.022,1,true);count++;
   if(q)bad.push(ids.get(q.collider?.handle));
  }
  assert(bad.length===0,JSON.stringify(bad));
  const gates=oldForm.filter(p=>p.id.includes(".sealed.")).map(p=>p.id);assert(gates.length===2);
  carSweep={count,blocked:bad.length,unchangedStopIds:gates};
  const Y=O[1]+.50,head=[];
  for(const a of [-.6,0,.6])for(const b of [-1.55,-1.75,-2.0]){
   const q=w.castRay(new R.Ray(V(loc(a,b,Y+.05)),{x:0,y:1,z:0}),3.5,true);
   head.push(q?q.timeOfImpact+.05:3.55);
  }
  boardingHeadroomM=Math.min(...head);assert(boardingHeadroomM>=2.37);
 }
 w.free();return {mode,tests,journeys,carSweep,boardingHeadroomM,collisions:obs.length,first:obs.slice(0,12),floorMissing:floorRays.filter(x=>x.err===null||Math.abs(x.err)>.032),roadMiss,roadErr,support,entry:loc(-.60,-2.33,extY),deckCenter:loc(0,-2.02,y0),lastWalk:loc(.60,-1.89,y0),flightStepHeight:h};
}
const pos=run("built"),raw=run("uncut"),missing=run("no-bearing");
console.error(JSON.stringify({pos,raw,missing}));
assert(pos.collisions===0&&pos.floorMissing.length===0&&pos.roadMiss===0&&pos.support.every(Boolean));
assert(raw.collisions>0&&missing.support.every(p=>!p));
console.log(JSON.stringify({status:"sealed non-public inspection bay and staircase candidate; production foot traversal and live rain NOT RUN",source:{base:pin,field:sha(read(field))},geometry:{parts,removePartIds:replace,terrainDiff:cuts,routeLinks:[],publicStation:false,railStopsRetained:2,berth:{id:state+".bay",sM:base,side:-1,center:pos.deckCenter,floorIds:[id+"bottom-bay"],surfaceApproach:pos.entry,noTeleport:true}},proof:{pos,raw,missing,groundSpan:{lowerY:y0,upperY:topY},roadSamples:roadSamples.length,traversalMethod:"Native Rapier kinematic stepping with existing player capsule and character controller settings, independent native replay; full browser game remains separate."}})); 
}finally{await s.close();}
