/** Bounded native assembly of the new s43 dry foundations and switch lock.
 * Exact existing steel is mounted once. The unadmitted branch is queried,
 * never registered, disabled, double-mounted, or represented as open. */
import assert from "node:assert/strict";
import {readFileSync as read} from "node:fs";
import {createRequire} from "node:module";
import {createHash} from "node:crypto";
import {dirname,join} from "node:path";
import {createServer} from "vite";
import {carryNearCommon} from "./m02-foothill-s43-carrier-fixture.mjs";
const sha=b=>createHash("sha256").update(b).digest("hex");
const field=read(process.argv[2]), raw=read("studio/examples/m02/creekwind-return-foothill-s43.candidate.json"),
  spec=JSON.parse(raw), terrain=JSON.parse(field), routeRaw=read("studio/examples/m02/creekwind-south.route.json"),route=JSON.parse(routeRaw).map;
assert.equal(sha(field),spec.fieldSha);assert.equal(sha(routeRaw),spec.routeSha);
assert.equal(spec.gaugeM,1.06);assert(!spec.authority.authorityGrant&&spec.authority.routeConnections.length===0);
globalThis.location={search:"?studio=2"};globalThis.sessionStorage={getItem:()=>JSON.stringify({districts:terrain,id:"creekwind",start:terrain.find(r=>r.id==="creekwind").start})};
const es=join(dirname(createRequire(import.meta.url).resolve("@dimforge/rapier3d-compat")),"rapier.es.js");
const server=await createServer({configFile:false,appType:"custom",logLevel:"error",server:{middlewareMode:true,watch:null,hmr:false},
 define:{__WS_PRIVATE_CREEK__:"false",__WS_PRIVATE_FACADES__:"false"},
 optimizeDeps:{noDiscovery:true,include:[]},resolve:{alias:{"@dimforge/rapier3d-compat":es}}});
try{
 const {default:R}=await server.ssrLoadModule("@dimforge/rapier3d-compat"),T=await server.ssrLoadModule("three");
 const {height,path,reserved}=await server.ssrLoadModule("/src/land.ts");
 const {waters}=await server.ssrLoadModule("/src/cartography/water/map.ts");
 const {compileFixedRailLane}=await server.ssrLoadModule("/src/cartography/rail-line.ts");
 const {mountRailTrack}=await server.ssrLoadModule("/src/cartography/rail-fixed-track.ts");
 const {railFrame,railSteels,wheelCenterM,wheelRadiusM}=await server.ssrLoadModule("/src/cartography/rail-volume.ts");
 await R.init();
 const V=T.Vector3,Q=T.Quaternion,up=new V(0,1,0),down=new V(0,-1,0),world=new R.World(new V());
 const main=compileFixedRailLane("main",route.runs[0].edges,.16,6,0),branch=compileFixedRailLane("main",[
   {id:"m02.return.foothill.s43.closed-branch",points:spec.candidate.controls}],.16,6,0);
 assert(Math.abs(branch.lengthM-spec.candidate.length)<1e-7);
 const approach=main.at(spec.candidate.start);
 assert(new V(...approach.position).distanceTo(new V(...branch.at(0).position))<1e-7);
 const width=24,x0=277,z0=123,l=24,v=[],tri=[];
 for(let iz=0;iz<=l;iz++)for(let ix=0;ix<=width;ix++)v.push(x0+ix,height(x0+ix,z0+iz),z0+iz);
 for(let iz=0;iz<l;iz++)for(let ix=0;ix<width;ix++){
   const a=iz*(width+1)+ix,b=a+1,c=a+width+1,d=c+1;tri.push(a,c,b,c,d,b);
 }
 const land=world.createCollider(R.ColliderDesc.trimesh(new Float32Array(v),new Uint32Array(tri),R.TriMeshFlags.FIX_INTERNAL_EDGES));
 const stock=new Map(),probe=[];
 function track(l,id,take){
   mountRailTrack({schema:"windstars.rail.gameplay.v1",id,gaugeM:1.06,maxGrade:.16,routes:{main:l,siding:l},homeM:0,switchM:l.lengthM},
      [],()=>false,true,null,p=>{if(p.kind==="steel"&&Math.abs(p.size[1]-.032)<.000001)take(p);},new T.Group());
 }
 const collider=(size,p,q=new Q(),body)=>world.createCollider(R.ColliderDesc.cuboid(...size.map(w=>w/2))
   .setTranslation(p.x,p.y,p.z).setRotation(q),body);
 const root=new T.Group();
 track(main,"m02.foothill.owned-once",p=>{const c=collider(p.size,p.position,p.rotation);stock.set(c.handle,p);});
 track(branch,"m02.foothill.uninstalled",p=>probe.push(p));
 world.updateSceneQueries();
 const soil=(x,z)=>world.castRay(new R.Ray(new V(x,34,z),down),25,true,undefined,undefined,undefined,undefined,c=>c.handle===land.handle);
 const plots=JSON.parse(read("src/world/plots.json"));
 const blockers=[...plots.stones.map(([x,z,r])=>[x,z,r*.85]),...terrain.flatMap(d=>d.features).filter(f=>f.solid&&/Tree|Pine/.test(f.model??"")).map(f=>[f.points[0][0],f.points[0][2],.35*f.scale])];
 const pads=[];
 for(let i=0;i<=6;i++){
   const a=branch.at(branch.lengthM*i/6), [x,y,z]=a.position,[tx,,tz]=a.tangent,n=Math.hypot(tx,tz);
   const X=x-tz*1.55/n,Z=z+tx*1.55/n, samples=[-.55,0,.55].flatMap(dx=>[-.55,0,.55].map(dz=>[X+dx,Z+dz]));
   const ground=samples.map(([u,w])=>soil(u,w));assert(ground.every(Boolean));
   const gy=ground.map(r=>34-r.timeOfImpact);
   if(samples.some(([u,w],j)=>reserved(u,w,.3)||path(u,w)<2||waters.surface(u,w,10.35)||
      blockers.some(([j,k,r])=>Math.hypot(u-j,w-k)<r+.4)||gy[j]>=y-.1))continue;
   const bottom=Math.min(...gy)-.021,top=y-.055,h=top-bottom;assert(h>.12);
   const center=new V(X,(top+bottom)/2,Z),size=[1.1,h,1.1];
   const view=new T.Mesh(new T.BoxGeometry(...size),new T.MeshLambertMaterial({color:0x817260}));view.position.copy(center);root.add(view);
   const foot=collider(size,center);world.updateSceneQueries();
   const floorError=samples.map(([u,w])=>world.castRay(new R.Ray(new V(X+(u-X)*.99,34,Z+(w-Z)*.99),down),25,true,
      undefined,undefined,undefined,undefined,c=>c.handle===foot.handle)?.timeOfImpact);
   assert(floorError.every(d=>Number.isFinite(d)&&Math.abs(34-d-top)<.00002),"real dry pad floor rays");
   pads.push({stationM:branch.lengthM*i/6,datum:[X,top,Z],widthM:1.1,heightM:h,footingRays:9,
      minimumEmbedM:Math.min(...gy)-bottom,maxTopErrorM:Math.max(...floorError.map(d=>Math.abs(34-d-top)))});
 }
 assert(pads.length===spec.candidate.pads,"dry footing count drift");
 const contacts=[];
 for(const p of probe){
   world.intersectionsWithShape(p.position,p.rotation,new R.Cuboid(...p.size.map(n=>n/2)),c=>{
     const q=stock.get(c.handle);
     if(q)contacts.push({stock:q.id,part:p.id,position:p.position.toArray()});return true;
   },undefined,undefined,undefined,undefined,c=>stock.has(c.handle));
 }
 const distance=(p,a)=>new V(...a.position).distanceTo(new V(...p));
 const candidateM=where=>{
   let best=[Infinity,0];
   for(let s=0;s<=branch.lengthM;s+=.02){const d=distance(where,branch.at(s));if(d<best[0])best=[d,s];}
   return best[1];
 };
 // Centreline shared rail near the throat is never duplicated; the
 // later crossings are the incompatible running faces that still need
 // a real fixed-wing/frog design. This probe does not fake a switch.
 const analysed=contacts.map(c=>({...c,branchM:candidateM(c.position)}));
 const crossing=analysed.filter(c=>c.branchM>4);
 // Sample actual vehicle wheel envelope against the original mounted
 // running heads beyond the common approach. A crossing can miss the
 // two steel solids but still put the inactive track into wheel space.
 const wheelShape=new R.Cylinder(.131/2,wheelRadiusM);
 const wheelHits=[];
 const across=new Q().setFromAxisAngle(new V(1,0,0),Math.PI/2);
 let wheelChecks=0;
 for(let d=4;d<=branch.lengthM;d+=.025){
   const f=railFrame(branch.at(d)),rotation=f.q.clone().multiply(across);
   for(const sign of [-1,1]){
     wheelChecks++;
     const p=f.p.clone().addScaledVector(f.u,wheelCenterM).addScaledVector(f.right,.53*sign);
     const other=world.intersectionWithShape(p,rotation,wheelShape,undefined,undefined,undefined,undefined,c=>stock.has(c.handle));
     if(other)wheelHits.push({branchM:d,side:sign,stockEdge:stock.get(other.handle).id,shapeCenter:p.toArray()});
   }
 }
 assert(contacts.length>0,"common approach must not be mounted twice");

 // Support a real, local mechanical lock fixture on the first measured pad.
 // Kinematic actuation + Rapier pin body pose and occupancy readbacks are
 // independent, and are explicitly insufficient to open a route here.
 const p=new V(...pads[0].datum).addScaledVector(up,.18);
 const point=world.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(...p.toArray()));
 const pin=world.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(...p.toArray()));
 const cart=world.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(p.x+4,p.y,p.z));
 const tongue=collider([.08,.07,.42],new V(),new Q(),point);
 const lockingPin=collider([.03,.05,.03],new V(),new Q(),pin);
 const actor=collider([.9,.7,1.8],new V(),new Q(),cart);
 const at=(take,locked,occupied)=>{
   const x=p.x+take*.095;
   point.setNextKinematicTranslation(new V(x,p.y,p.z));
   pin.setNextKinematicTranslation(new V(x,p.y+(locked?0:.09),p.z-.21));
   cart.setNextKinematicTranslation(new V(p.x+(occupied?0:4),p.y+.2,p.z));
   world.step();world.updateSceneQueries();
 };
 const occupying=()=>!!world.intersectionWithShape(p.clone().addScaledVector(up,.3),new Q(),new R.Cuboid(.62,.62,1.0),
   undefined,undefined,undefined,undefined,c=>c.handle===actor.handle);
 const check=(take,sign)=>sign===1&&!occupying()&&Math.abs(tongue.translation().x-(p.x+take*.095))<.002&&
   Math.abs(lockingPin.translation().x-tongue.translation().x)<.002&&Math.abs(lockingPin.translation().y-p.y)<.002;
 for(const target of [-1,1]){
   at(target,true,false);assert(check(target,1)&&!check(target,-1)&&!check(-target,1));
   at(target,false,false);assert(!check(target,1));
   at(target,true,true);assert(occupying()&&!check(target,1));
 }
 assert(contacts.length>=crossing.length);
 const carrierRequested=process.argv.includes("--carrier")||process.argv.includes("--loaded-pass");
 const loadedDrivers=process.argv.includes("--loaded-pass")?{
   ...(await server.ssrLoadModule("/src/cartography/rail-cart.ts")),...(await server.ssrLoadModule("/src/cartography/rail-hold.ts"))}:undefined;
 // A fresh test world owns its own pinned soil and exactly one stock
 // throat; no colliders are disabled or removed from the G world.
 const carrierWorld=carrierRequested?new R.World(new V()):null;
 const carrierLand=carrierWorld?.createCollider(R.ColliderDesc.trimesh(new Float32Array(v),new Uint32Array(tri),R.TriMeshFlags.FIX_INTERNAL_EDGES));
 const carrier=carrierWorld?carryNearCommon({R,T,main,branch,railFrame,railSteels,soilWorld:carrierWorld,land:carrierLand,pinnedRegionStart:spec.candidate.start,loadedDrivers}):undefined;
 carrierWorld?.free();
 console.log(JSON.stringify({result:"HOLD_NO_RUNNING_FROG",carrier,source:{terrain:sha(field),candidate:sha(raw),route:sha(routeRaw)},gaugeM:1.06,sharedCutWindowM:spec.part.reserveCommonGuardIntervalM,
   branchSurveyM:branch.lengthM,pads,ownedStockSegments:stock.size,probeArmsUninstalled:true,overlapPairs:contacts.length,
   beyondInitialSharedPairs:crossing.length,beyondInitialRefs:[...new Set(crossing.map(c=>c.stock))],
   commonOverlap:{count:analysed.length-crossing.length,lastBranchM:Math.max(...analysed.filter(c=>c.branchM<=4).map(c=>c.branchM))},
   wheelEnvelopeBeyondCommon:{checks:wheelChecks,hits:wheelHits.length,first:wheelHits[0]??null,last:wheelHits.at(-1)??null},
   firstBeyondInitial:crossing[0],lastBeyondInitial:crossing.at(-1),
   pinFixture:{dryPad:0,physicalReadback:true,positivePositions:2,negative:["not engaged","wrong route","wrong approach","actual occupancy"],runningAuthority:false},
   routeConnections:[],productionWeb:"NOT RUN",android:"NOT RUN",signing:"NOT RUN"},null,2));
 world.free();
}finally{delete globalThis.location;delete globalThis.sessionStorage;await server.close();}
