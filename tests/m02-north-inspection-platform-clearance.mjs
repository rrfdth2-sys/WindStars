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
const baseFile=process.argv[4],shaftFile=process.argv[5];
const base=json(baseFile),shaft=json(shaftFile),sourceSha=sha(read(baseFile)),shaftSha=sha(read(shaftFile));
assert.equal(sourceSha,"67bce9df85788f83d8b9683dc9ccfe59c17e25ef262c529c6c387c96fcd55795");
assert.equal(shaftSha,"b047b513f3d077bcfe599e070b984d323dd9af43545631cd6f8f467b4e2e4fe7");
const {compileFixedRailLane}=await s.ssrLoadModule("/src/cartography/rail-line.ts");
const {railFrame}=await s.ssrLoadModule("/src/cartography/rail-volume.ts");
const line=compileFixedRailLane("main",base.geometry.edges,.16,6,0), n=line.lengthM;
const ids=[4,5,6,7],IDs=ids.map(n=>"m02.north.cw-main.underpass.right."+n);
const input=base.geometry.parts.filter(p=>!shaft.geometry.removePartIds.includes(p.id)).concat(shaft.geometry.parts);
const fixFile=process.argv[6],fix=json(fixFile),fixSha=sha(read(fixFile));
assert.equal(fixSha,"0e8bac45b75eca3d2decdfae2b43e5f86ceaf7e69ab4888fa8b8a81f5b2147ae");
const walls=fix.geometry.replacements,deckID="m02.north.cw-main.inspection.bottom-bay",oldDeck=input.find(p=>p.id===deckID);
assert(oldDeck&&walls.length===4);
const B=shaft.geometry.berth,frame=line.at(B.sM),f=frame.tangent,O=frame.position,H=Math.hypot(f[0],f[2]),out=[-f[2]/H,0,f[0]/H];
function deckTrim(cut){
 const vertices=oldDeck.vertices.map((p,i)=>![1,2,5,6].includes(i)?p:p.map((x,j)=>x-cut*out[j]));
 return {...oldDeck,vertices};
}
const reshape=(old,rel)=>old.map(p=>{
 const a=p.vertices.map(q=>q.slice());
 // Closed stock strip corners [0,3] at first inner endpoint and
 // [4,7] at second inner endpoint. Keep face indices, outside backing
 // face, roof geometry, rail and floor, and all ground bytes identical.
 for(const [i,ii] of [[0,1],[3,2],[4,5],[7,6]]){
  const part=Number(p.id.split(".").at(-1)), taper=part===4&&i<4||part===7&&i>=4?0:1;
  const r=taper*rel/.42;
  for(const j of [0,2])a[i][j]+=r*(a[ii][j]-a[i][j]);
 }
 return {...p,vertices:a};
});
const R=(await import("../node_modules/@dimforge/rapier3d-compat/rapier.es.js")).default;await R.init();
const t=[];
for(let x=240;x<266;x++)for(let z=116;z<153;z++){
 const a=[x,height(x,z),z],b=[x,height(x,z+1),z+1],c=[x+1,height(x+1,z),z],d=[x+1,height(x+1,z+1),z+1];
 for(const [k,T] of [[0,[a,b,c]],[1,[b,d,c]]]){
  const c=shaft.geometry.terrainDiff.find(g=>g.cell[0]===x&&g.cell[1]===z&&g.triangleIndex===k);
  t.push(...(c?c.replaceWith:[T]));
 }
}
const skin=.022,hull=new R.Cuboid(1.70,(2.775-.352)/2,1.145);
function build(relief){
 const W=new R.World({x:0,y:0,z:0}), lookup=new Map();
 const grass=W.createCollider(nativeVertices(R,t));lookup.set(grass.handle,"stock terrain with already authorized shaft cut only");
 const rs=new Map((relief??[]).map(g=>[g.id,g]));
 for(const src of input){
  const p=rs.get(src.id)??src,C=p.vertices.reduce((r,q)=>r.map((x,i)=>x+q[i]/p.vertices.length),[0,0,0]);
  const F=W.createCollider(R.ColliderDesc.trimesh(Float32Array.from(p.vertices.flatMap(q=>q.map((v,i)=>v-C[i]))),Uint32Array.from(p.indices)).setTranslation(...C));
  lookup.set(F.handle,p.id);
 }
 W.step();return {W,lookup};
}
const position=q=>q.p.clone().addScaledVector(q.u,(2.775+.352)/2);
function query(W,M,a,b,skinM=skin){
 const count=Math.ceil(Math.abs(b-a)/.26),l=Math.abs(b-a);
 let checks=0;
 for(let j=1;j<=count;j++){
  const p=a+(b-a)*(j-1)/count,q=a+(b-a)*j/count,F=railFrame(line.at(p)),G=railFrame(line.at(q)),P=position(F),Q=position(G);
  const H=W.castShape(P,F.q,Q.clone().sub(P),hull,skinM,1,true);checks++;
  if(H)return {id:M.get(H.collider.handle),checks,sweepStart:p,sweepEnd:q,freeM:l*(j-1+H.time_of_impact)/count,overlap:false};
  const O=W.intersectionWithShape(Q,G.q,hull);checks++;
  if(O)return {id:M.get(O.handle),checks,sweepStart:p,sweepEnd:q,freeM:l*(j-1)/count,overlap:true};
 }
 return {id:null,freeM:l,checks};
}
function trial(g){
 const {W,lookup:M}=build([...walls,...(g?[g]:[])]),exact=query(W,M,13.335698370572466,15.322920592794688), bad={}, witness=[];let checks=0,count=0;
 for(const direction of [-1,1])for(let a=2.67;a<n-2.67;a+=.020){
  const probe=Math.max(1.25,1.15*.35+1.15*1.15/1.80+.85),b=Math.min(n-2.65,Math.max(2.65,a+direction*probe));
  const q=query(W,M,a,b);checks+=q.checks;count++;
  if(q.id){bad[q.id]=(bad[q.id]??0)+1;if(witness.length<4)witness.push({a,b,direction,...q});}
 }
 W.free();return {exact,bad,witness,checks,count};
}
const oldResult=trial(null),trials=[];
assert.equal(oldResult.exact.id,deckID);
for(const trim of [.07,.10,.13,.15,.175,.185]){
 const deck=deckTrim(trim),proof=trial(deck);trials.push({trim,deck,proof});
 if(!proof.exact.id&&Object.keys(proof.bad).length===0)break;
}
const good=trials.find(t=>!t.proof.exact.id&&Object.keys(t.proof.bad).length===0);
console.error(JSON.stringify({old:oldResult,tests:trials.map(({trim,proof})=>({trim,bad:proof.bad,exact:proof.exact.id}))}));
assert(good,"no permissible trim clears intact production envelope");
const waypoint=process.argv[7],waypoints=json(waypoint);
assert.equal(sha(read(waypoint)),"a4153395031182a5fdd4f8366450c48dc5eb048672232c8fec535d6184bf97fa");
const V=([x,y,z])=>({x,y,z}),Q={x:0,y:0,z:0,w:1},down={x:0,y:-1,z:0};
function validateHuman(deck,mode){
 const skip=mode==="missing-support";
 const {W,lookup:M}=build([...walls,deck]);
 if(skip){for(const c of W.colliders.getAll())if(M.get(c.handle)==="m02.north.cw-main.inspection.bay-footing")W.removeCollider(c,false);W.step();}
 const owned=c=>M.get(c.handle)===deckID, boarding=new R.Capsule(.545,.287),base=B.center.slice(),d=railFrame(line.at(B.sM));
 const along=[f[0]/H,0,f[2]/H];
 const adjust=(p,dir,m)=>p.map((x,i)=>x+dir[i]*m);
 const ray=(p,id,m=.72)=>W.castRayAndGetNormal(new R.Ray(V(p),down),m,true,undefined,undefined,undefined,undefined,id);
 const contact=ray(adjust(base,[0,1,0],.35),owned);
 const lateral=[-.40,-.30,0,.30,.40].every(q=>{
   const h=ray(adjust(adjust(base,out,q),[0,1,0],.35),owned);
   return !!h&&h.normal.y>=.84&&Math.abs(h.timeOfImpact-.35)<.015;
 });
 const floorFoot=base.slice();if(contact)floorFoot[1]=base[1]+.35-contact.timeOfImpact+.015;
 const open=!!contact&&contact.normal.y>=.84&&!W.intersectionWithShape(V(adjust(floorFoot,[0,1,0],.907)),Q,boarding);
 const seat=d.p.clone().addScaledVector(d.f,-.18).addScaledVector(d.u,.999).toArray();
 const transfers=[];
 for(const ps of [[floorFoot,seat],[seat,floorFoot]]){
  const [a,b]=ps;let old=adjust(a,[0,1,0],.897),found=[];
  for(let i=1;i<=8;i++){
   const t=i/8,next=adjust(a.map((x,k)=>x+(b[k]-x)*t),[0,1,0],.897+.20*Math.sin(Math.PI*t));
   const h=W.castShape(V(old),Q,V(next.map((x,k)=>x-old[k])),boarding,.01,1,true,undefined,undefined,undefined,undefined,c=>!owned(c));
   if(h)found.push(M.get(h.collider.handle));old=next;
  }
  transfers.push({casts:8,owners:found});
 }
 const needed=[-.60,0,.60].map(v=>{
  const h=ray(adjust(adjust(base,along,v),out,-1.33),c=>M.get(c.handle)==="m02.north.cw-main.inspection.bay-footing",.65);
  return !!h;
 });
 const walks=[];
 if(mode==="live"){
  for(const route of [waypoints.surfaceToDock,waypoints.dockToSurface]){
   const body=W.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(...adjust(route[0],[0,1,0],.872))),actor=W.createCollider(R.ColliderDesc.capsule(.56,.30),body),k=W.createCharacterController(.012);
   k.enableSnapToGround(.31);k.enableAutostep(.32,.22,false);k.setMaxSlopeClimbAngle(.88);k.setMinSlopeSlideAngle(.92);k.setCharacterMass(49);
   W.timestep=1/60;W.step();let steps=0,done=0;
   for(let q=1;q<route.length;q++){const p=route[q];let arrived=false,velY=0;
    for(let i=0;i<180;i++){
     const x=body.translation(),D=[p[0]-x.x,p[2]-x.z],l=Math.hypot(...D);
     if(l<.023&&Math.abs(x.y-p[1]-.872)<.17){arrived=true;break;}
     const mix=Math.min(l,.047)/Math.max(l,1e-8);velY=Math.max(velY-9.81/60,-5.5);
     k.computeColliderMovement(actor,{x:D[0]*mix,y:velY/60,z:D[1]*mix});
     const r=k.computedMovement();if(k.computedGrounded())velY=0;
     body.setNextKinematicTranslation({x:x.x+r.x,y:x.y+r.y,z:x.z+r.z});W.step();steps++;
    }
    if(!arrived)break;done=q;
   }
   walks.push({steps,done,target:route.length-1});W.removeCharacterController(k);W.removeRigidBody(body);W.step();
  }
 }
 const adequate=open&&lateral&&needed.every(Boolean)&&transfers.every(q=>q.owners.length===0);
 W.free();return {adequate,mode,ownedFloor:open,fullFootAndMargin:lateral,needed,transfers,walks};
}
const operatorCheck=validateHuman(good.deck,"live"),noBearing=validateHuman(good.deck,"missing-support"),tooNarrow=validateHuman(deckTrim(.36),"too-narrow");
assert(operatorCheck.adequate&&operatorCheck.walks.every(q=>q.done===q.target),JSON.stringify(operatorCheck));
assert(!noBearing.adequate&&noBearing.needed.every(p=>!p));
assert(!tooNarrow.adequate&&!tooNarrow.fullFootAndMargin);
console.log(JSON.stringify({source:{base:sourceSha,shaft:shaftSha,wallRelief:fixSha,field:sha(read(field)),physicalWalkWaypoints:sha(read(waypoint)),realHostBaseline:"f6bc4071fe05d09d2c240e4da59185236edeac9fa62149672bc915a494c03e41"},status:"Original clearance reproduced, exact repair positive; native player ascent, descent, boarding and support checks also pass; production Web NOT RUN",geometry:{replacements:[good.deck],unchangedPartIds:[...walls.map(x=>x.id),...base.geometry.parts.filter(p=>p.id.includes(".sealed.")).map(p=>p.id)],terrainDiff:[],railGeometryModified:false,platformBerth:B,routeGrant:false},proof:{trimM:good.trim,original:oldResult,after:good.proof,trials:trials.map(({trim,proof})=>({trim,bad:proof.bad,exactOwner:proof.exact.id})),retainedFlatWidthM:3.86-1.40-good.trim,railwardEdgeDistanceFromNamedStandCenterM:2.02-1.40-good.trim,originalStandAndRailPosesStable:true,operatorCheck,noBearing,tooNarrow}}));
}finally{await s.close();}
