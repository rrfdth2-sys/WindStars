/** The two real source branches and the Forge civil batch share one loaded
 * Rapier world. No unit or headless test grants default map admission. */
import assert from "node:assert/strict";
import * as T from "three";
import {readFileSync as read,writeFileSync as write} from "node:fs";
import {createHash} from "node:crypto";
import {createServer} from "vite";
import {dirname,join} from "node:path";
import {createRequire} from "node:module";
import {GLTFLoader} from "three/addons/loaders/GLTFLoader.js";
const [districtPath,steelPath,civilPath,assetPath,out]=process.argv.slice(2);
const sha=x=>createHash("sha256").update(x).digest("hex"),state=p=>JSON.parse(read(p)),
 src=(name)=>state("studio/examples/m02/"+name+".json"),S=state(steelPath),C=state(civilPath),D=state(districtPath);
const A=src("ridge-link.candidate"),B=src("silver-saddle-early-west.candidate"),OLD=src("silver-foothill-west-trunk-01.candidate");
assert.equal(S.terrain,sha(read(districtPath)));
assert.equal(C.source,sha(read(steelPath)));
assert.equal(S.productionAuthorized,false);assert.equal(C.authorized,false);
const asset=read(assetPath);
assert.equal(sha(asset),"b5de759d07ade14caf8d92b6ad65337afbaf355716fd659b2b14836ff75a6ed7");
globalThis.document={createElement:()=>({getContext:()=>({createRadialGradient:()=>({addColorStop(){}}),fillRect(){}})})};
globalThis.location={search:"?studio=2"};globalThis.sessionStorage={getItem:()=>JSON.stringify({
 districts:D,id:"creekwind",start:D.find(x=>x.id==="creekwind").start})};
const RURL=join(dirname(createRequire(import.meta.url).resolve("@dimforge/rapier3d-compat")),"rapier.es.js");
const srv=await createServer({configFile:false,logLevel:"error",appType:"custom",resolve:{alias:{"@dimforge/rapier3d-compat":RURL}},
 server:{middlewareMode:true,watch:null,hmr:false},optimizeDeps:{noDiscovery:true,include:[]},define:{
 __WS_PRIVATE_CREEK__:"false",__WS_PRIVATE_FACADES__:"false",
 "import.meta.env.VITE_WS_M02_RETURN_SAMPLE":JSON.stringify("1")}});
const use=n=>srv.ssrLoadModule("/src/"+n+".ts");
try{
 const [{Physics},{mountLocalTerrainOpenings},{compileM02ThroughService},{compileFixedRailLane},
 {mountRailTrack},{mountMeasuredRunningHeads},{railFrame,railHeadTopM},{mountM02Earthwork},{mountOuterLimit,mountSpreadReturns},
 {mountSilverWestPocket},{prepareReturnMeshes,mountReturnMeshes},{auditReturnRunningHeads,guardReturnProbe},{scenery},
 {caverns},{createRailCart}] = await Promise.all(["physics","land","cartography/m02-through-service","cartography/rail-line",
 "cartography/rail-fixed-track","cartography/m02-measured-heads","cartography/rail-volume","cartography/m02-earthwork-mount",
 "cartography/m02-spread-install","cartography/m02-silver-west-pocket","cartography/m02-return-shared-mesh",
 "cartography/m02-return-seam","world/scenery","world/caverns","cartography/rail-cart"].map(use));
 const R=(await srv.ssrLoadModule(RURL)).default;await R.init();
 mountLocalTerrainOpenings(C.cuts.map(c=>[...c.cell,c.triangleIndex]));
 const phys=new Physics(),w=phys.world,scene=new T.Scene(),V=T.Vector3,up=new V(0,1,0);
 const loader=new GLTFLoader();loader.register(()=>({name:"native-geometry-no-images",loadTexture:()=>Promise.resolve(new T.Texture())}));
 const stock=await loader.parseAsync(asset.buffer.slice(asset.byteOffset,asset.byteOffset+asset.byteLength),"");
 scenery(scene,phys,stock.scene,{plot:398,original:[-56.1822,-55.27512,1.19678,1.00401,0],nextXZ:[-50.8922,-53.10512],maxShiftM:6.8,maxSurfaceDeltaM:2.85});
 caverns(scene,phys,stock.scene);
 const originalA=src("silver-ridge.route"),ridgeWest=src("ridge-west.candidate"),bed=src("silver-ridge.earthwork");
 const oldA=(await compileM02ThroughService([originalA.map,ridgeWest.map,A.map])).line;
 const stops=[...originalA.construction.stops,ridgeWest.stop,A.stop].map(({id,title,sM,platform},k)=>({
   id,title,sM:sM+(k===2?ridgeWest.oldM:k===3?A.oldM:0),side:platform.side,center:platform.center}));
 const strips=[...bed.strips,...ridgeWest.strips,...A.strips];
 mountM02Earthwork(scene,phys,strips,stops);mountSpreadReturns(scene,w,strips);
 const prepare=(l)=>{
    const parts=[];mountRailTrack(l,[],()=>false,true,null,p=>{if(p.kind!=="support")parts.push(p)},scene);
    const prev=new Set();w.forEachCollider(c=>prev.add(c.handle));
    const proof=mountMeasuredRunningHeads(w,l,parts);
    const heads=[];w.forEachCollider(c=>{if(!prev.has(c.handle))heads.push(c);});
    return {heads,proof};
 };
 const oldHead=prepare(oldA),oldCap=mountOuterLimit(scene,w,oldA,A.externalPort.cap);
 const maps=["mirror-lake","north-ring","silver-foothills"].map(s=>src(s+".route").map);
 const mines=oldA.routes.main,baseLine=(await compileM02ThroughService(maps,maps.map(r=>r.id).reverse())).line;
 const parts=[];mountRailTrack(baseLine,[],()=>false,true,null,p=>parts.push(p),scene);
 const legacyB=mountSilverWestPocket(scene,w,baseLine.routes.main,parts);
 const existingParts=[];w.forEachCollider(c=>{if(legacyB.name(c)?.includes(".continuous-steel."))existingParts.push(c);});
 assert.equal(legacyB.farPhysical,true);
 const mkLane=(r)=>compileFixedRailLane("main",r,.16,6,0);
 const reverse=(r)=>({...r,at:s=>{
   const q=r.at(r.lengthM-s);return {...q,tangent:q.tangent.map(v=>-v),bankRad:-q.bankRad};
 }});
 const Bforward=mkLane(B.edges),b=reverse(Bforward),c=mkLane(S.edges),
   c1=mkLane(S.edges.slice(0,S.innerSplitIndex)),c2=mkLane(S.edges.slice(S.innerSplitIndex));
 assert(Math.abs(c.lengthM-C.len)<1e-8&&Math.abs(c1.lengthM-C.split)<1e-8);
 const pack=l=>({...oldA,routes:{main:l,siding:l}});
 const bHeads=prepare(pack(Bforward)),head1=prepare(pack(c1)),head2=prepare(pack(c2));
 const bCap=mountOuterLimit(scene,w,pack(Bforward),"m02.silver-saddle.receiver.closed-end");
 mountReturnMeshes(scene,w,prepareReturnMeshes(B.meshes),true);
 mountReturnMeshes(scene,w,prepareReturnMeshes(C.meshes),true);
 function seam(prior,next,heads0,heads1,label){
   const p=railFrame(prior.at(prior.lengthM)),q=railFrame(next.at(0));
   const fit={before:prior,after:next,gapM:p.p.distanceTo(q.p),tangentDot:p.f.dot(q.f),rollDot:p.u.dot(q.u)};
   assert(fit.gapM<.001&&fit.tangentDot>.99985&&fit.rollDot>.99985);
   const native=auditReturnRunningHeads(w,fit,{before:heads0,after:heads1});
   const missing=auditReturnRunningHeads(w,fit,{before:heads0,after:[]});
   assert(!missing.proved);
   // Checking within 25 mm of a steep ownership boundary with a global
   // vertical ray can cross the joint plane and hit the neighbouring owner.
   // Prove this explicitly AND test height and flange clearance along each
   // track's normal, which is the actual game bogie query axis.
   let checks=0,errorM=0,oldVerticalCrossOwner=0,foreign=[],physicalLineMiss=0;
   const groups=[heads0,heads1],any=new Set(groups.flat().map(x=>x.handle));
   const cast=(f,side,vertical,allowed)=>{
      const up=vertical?new V(0,1,0):f.u,
         o=f.p.clone().addScaledVector(f.right,side).addScaledVector(up,.38);
      return w.castRayAndGetNormal(new R.Ray(o,up.clone().negate()),.29,true,
        undefined,undefined,undefined,undefined,c=>allowed.has(c.handle));
   };
   for(const [i,lane] of [prior,next].entries()){
      const self=new Set(groups[i].map(x=>x.handle)),peer=new Set(groups[1-i].map(x=>x.handle));
      for(const dx of [.012,.025,.038,.052,.11,.25,.48])for(const lat of [-.53,.53]){
         const f=railFrame(lane.at(i===0?lane.lengthM-dx:dx)),own=cast(f,lat,false,self);
         if(!own||f.u.dot(own.normal)<.92)foreign.push({axis:"track-normal",i,dx,lat,hit:own?.timeOfImpact});
         else errorM=Math.max(errorM,Math.abs(own.timeOfImpact-(.38-railHeadTopM)));
         if(dx>=.025){
            const global=cast(f,lat,true,self);
            if(!global||global.normal.y<.92){
               const other=cast(f,lat,true,peer);
               if(!other||Math.abs(other.timeOfImpact-.174)>.024||other.normal.y<.92||dx>.025)
                 foreign.push({axis:"vertical",i,dx,lat,other:other?.timeOfImpact,global:global&&[global.timeOfImpact,global.normal.y]});
               else oldVerticalCrossOwner++;
            }
         }
         for(const d of [-.125,.125])assert(!cast(f,lat+d,false,self),"flange gap now solid "+label);
         checks++;
      }
      // With neither ownership filtered away, reject every genuine physical
      // gap at 5 mm intervals through the join independently of the poses.
      for(let n=0;n<=38;n++)for(const lat of [-.53,.53]){
         const dx=.0007+n*.005,f=railFrame(lane.at(i===0?lane.lengthM-dx:dx));
         const q=cast(f,lat,false,any);
         if(!q||Math.abs(q.timeOfImpact-(.38-railHeadTopM))>.024||f.u.dot(q.normal)<.92)physicalLineMiss++;
      }
   }
   assert(!foreign.length&&!physicalLineMiss&&errorM<=.024&&native.filledFlange===0&&
      native.missing===oldVerticalCrossOwner,JSON.stringify({label,native,errorM,oldVerticalCrossOwner,physicalLineMiss,foreign}));
   return {label,proved:true,checks,errorM,physicalLineMiss,oldVerticalCrossOwner,priorVerticalAudit:native,
      gapM:fit.gapM,tangentDot:fit.tangentDot,rollDot:fit.rollDot};
 }
 const seams=[seam(mines,c1,oldHead.heads,head1.heads,"south-saddle"),
   seam(c1,c2,head1.heads,head2.heads,"inner-forge-ownership"),
   seam(c2,b,head2.heads,bHeads.heads,"silver-new-west"),
   seam(b,legacyB.lane,bHeads.heads,existingParts,"silver-legacy-already-verified")];
 const oldOwned=new Set(w.colliders.getAll().map(x=>x.handle));
 // The actual original physical closure remains in ordinary builds. Only
 // this exact isolated stitch detaches these three inner caps, after verifying
 // both tangent and real head metal, and retains external line guards.
 const remove=(q,id)=>{
    assert(q.isValid());w.removeCollider(q,false);
    const object=scene.getObjectByName(id);assert(object?.parent);object.parent.remove(object);
 };
 for(const [j,x] of ["left","right","crossbar"].entries()){
   remove(oldCap.bodies[j],A.externalPort.cap+"."+x);
   remove(bCap.bodies[j],"m02.silver-saddle.receiver.closed-end."+x);
 }
 remove(legacyB.stop,OLD.ports.at(-1).cap);
 w.updateSceneQueries();
 for(const k of [oldCap,bCap])assert(k.evidence.hit>0&&k.evidence.hit<1);
 assert.equal(oldOwned.size-w.colliders.len(),7);
 const routeParts=[mines,c1,c2,b,legacyB.lane],edgeEnds=[0];
 for(const r of routeParts)edgeEnds.push(edgeEnds.at(-1)+r.lengthM);
 const first=stops.at(-1).sM,last=edgeEnds[4]+5.70;
 // Local endpoint is on old silver steel, not a teleport or a waypoint
 // measured in empty ground. Original private region identities remain pinned.
 assert(first<edgeEnds[1]-2&&legacyB.shift>7&&last<edgeEnds[5]-2);
 const lane={...c,lengthM:edgeEnds.at(-1),berthM:last,at:s=>{
   const i=Math.min(routeParts.length-1,Math.max(0,edgeEnds.findIndex(x=>x>s)-1));
   return routeParts[i].at(s-edgeEnds[i]);
 }};
 const line={...oldA,homeM:first,routes:{main:lane,siding:lane}},names=new Map(),
   bodies=new Set([...oldHead.heads,...head1.heads,...head2.heads,...bHeads.heads,...existingParts].map(c=>c.handle));
 const loadAt=s=>{const a=railFrame(lane.at(s));phys.stream(a.p);phys.capsule.setEnabled(false);w.updateSceneQueries();return a;};
 const bound=s=>{const f=railFrame(lane.at(s));return {p:f.p.clone().addScaledVector(f.u,1.456),q:f.q};};
 const shell=new R.Cuboid(1.70,1.104,1.145);
 let sweeps=0,rays=0,solid=null,discontinuous=null,tick=0;
 function probe(a,b){
    const sign=b>=a?1:-1;let p=a;
    loadAt(a);
    for(let t=.14;t<=Math.abs(b-a)+.15;t+=.14){
       const s=sign>0?Math.min(b,a+t):Math.max(b,a-t),x=bound(p),y=bound(s);
       const obj=w.castShape(x.p,x.q,y.p.clone().sub(x.p),shell,.022,1,true)||w.intersectionWithShape(y.p,y.q,shell);
       sweeps++;
       if(obj){
         const q=obj.collider??obj;solid??={s,p,type:q.shapeType(),native:q.translation(),id:names.get(q.handle)??null};
         return {freeM:Math.abs(p-a),blockerId:"m02.intertie.physical-block"};
       }
       for(const x of [-.78,.78])for(const z of [-.53,.53]){
          const f=railFrame(lane.at(s+x)),g=f.p.clone().addScaledVector(f.right,z).addScaledVector(f.u,.38),
            q=w.castRayAndGetNormal(new R.Ray(g,f.u.clone().negate()),.29,true,
              undefined,undefined,undefined,undefined,c=>bodies.has(c.handle));
          rays++;
          if(!q||Math.abs(q.timeOfImpact-(.38-railHeadTopM))>.024||f.u.dot(q.normal)<.92){
             discontinuous??={s,x,z,pose:g.toArray(),hit:q?.timeOfImpact};
             return {freeM:Math.abs(p-a),blockerId:"m02.intertie.physical-head-gap"};
          }
       }
       if(s===b)break;p=s;
    }
    return {freeM:Math.abs(b-a),blockerId:null};
 }
 const unit="m02.intertie.single-cart",negative=[];
 for(const [i,s] of edgeEnds.slice(1,-1).entries()){
    const denied=guardReturnProbe({boundaryM:s,vehicleId:unit,tick:()=>2,read:()=>null,forward:probe})(s-2,s+.4,"main");
    assert.equal(denied.blockerId,"m02.return.uncommissioned-or-unlocked-seam");
    negative.push({seam:i,deny:denied.blockerId,stoppedBeforeM:1.7}); 
 }
 const cart=createRailCart(line,probe,{fixedLane:"main",reverseContinuous:true,endContinuous:true,speedLimitMps:2.45,
   localReverse:{minimum:()=>first,maxMps:1.95}});
 assert(cart.input("power"));
 for(;tick<18000&&Math.abs(cart.view().s-last)>1e-8;tick++){
   cart.step(1/60);if(cart.view().v===0&&cart.view().blockedBy)break;
 }
 const arrived=cart.view();
 if(Math.abs(last-arrived.s)<1e-8&&arrived.v===0&&!arrived.blockedBy){
   assert(cart.input("brake")&&cart.input("reverse")&&cart.input("power"));
   for(;tick<37000&&Math.abs(cart.view().s-first)>1e-8;tick++){
     cart.step(1/60);if(cart.view().v===0&&cart.view().blockedBy)break;
   }
 }
 const returned=cart.view(),ok=Math.abs(last-arrived.s)<1e-8&&Math.abs(first-returned.s)<1e-8&&
   arrived.v===0&&returned.v===0&&!arrived.blockedBy&&!returned.blockedBy;
 const receipt={schema:"windstars.m02.saddle-silver.native-intertie.v1",rapier:R.version(),source:sha(read(steelPath)),
  civil:sha(read(civilPath)),stockAsset:sha(asset),seams,ticks:tick,nativeSweeps:sweeps,steelRays:rays,negative,oldOriginalParts:oldOwned.size-7,
  native:ok?"PASS":"HOLD",first,last,constructedConnectorM:c.lengthM,sameCartEachWayM:ok?last-first:null,
  joinedReceivedSilverM:b.lengthM,arrived,returned,solid,discontinuous,web:"NOT RUN",android:"NOT RUN",
  oldPublishedCandidate:"unchanged",authorized:false};
 write(out,JSON.stringify(receipt,null,2)+"\n",{flag:"wx"});console.log(JSON.stringify(receipt));
 assert(ok,"native loaded same-cart reaches and returns only after actual clearance proof");
 w.free();
}finally{await srv.close();}
