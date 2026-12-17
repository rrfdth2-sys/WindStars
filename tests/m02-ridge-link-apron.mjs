/** Isolated 60 Hz Physics/KCC station test with real native chunks and stock
 * scenery proxies. No vehicle input, Web touch, passenger test or release. */
import assert from "node:assert/strict";
import {readFileSync as read,writeFileSync as write} from "node:fs";
import {createHash} from "node:crypto";
import {dirname,join} from "node:path";
import {createRequire} from "node:module";
import {createServer} from "vite";
import * as T from "three";
import {GLTFLoader} from "three/addons/loaders/GLTFLoader.js";
const [field,web,out]=process.argv.slice(2),sha=b=>createHash("sha256").update(b).digest("hex");
const dir="studio/examples/m02/",input=f=>JSON.parse(read(dir+f+".json")),donor=input("silver-ridge.route"),
 old=input("silver-ridge.earthwork"),west=input("ridge-west.candidate"),link=input("ridge-link.candidate");
const build=JSON.parse(read(web+".receipt.json")),stock=read(join(web,"scenery.glb"));
assert.equal(link.terrain,sha(read(field)));assert.equal(build.source.world,link.terrain);
assert.equal(build.source.ridgeLink,sha(read(dir+"ridge-link.candidate.json")));
assert.equal(build.source.sceneryDerivative,sha(stock));
const mode=process.argv[5],ease=mode==="ease";assert(["ease","control"].includes(mode));
const districts=JSON.parse(read(field));
// The non-rendering import chain creates a single radial sprite texture.
globalThis.document={createElement(tag){assert.equal(tag,"canvas");return {getContext(type){
 assert.equal(type,"2d");return {createRadialGradient(){return {addColorStop(){}}},fillRect(){}};
}}}};
globalThis.location={search:"?studio=2"};
globalThis.sessionStorage={getItem:()=>JSON.stringify({districts,id:"creekwind",start:districts.find(d=>d.id==="creekwind").start})};
const es=join(dirname(createRequire(import.meta.url).resolve("@dimforge/rapier3d-compat")),"rapier.es.js");
const v=await createServer({configFile:false,logLevel:"error",resolve:{alias:{"@dimforge/rapier3d-compat":es}},
 server:{middlewareMode:true,watch:null,hmr:false},optimizeDeps:{noDiscovery:true,include:[]},
 define:{__WS_PRIVATE_CREEK__:"false",__WS_PRIVATE_FACADES__:"false"}});
try{
 const R=(await v.ssrLoadModule(es)).default;
 const {initPhysics,Physics,step}=await v.ssrLoadModule("/src/physics.ts");await initPhysics();assert.equal(step,1/60);
 const {scenery}=await v.ssrLoadModule("/src/world/scenery.ts"),{blockers}=await v.ssrLoadModule("/src/nature.ts");
 const {mountM02Earthwork}=await v.ssrLoadModule("/src/cartography/m02-earthwork-mount.ts");
 const {compileM02ThroughService}=await v.ssrLoadModule("/src/cartography/m02-through-service.ts");
 const {mountRailTrack}=await v.ssrLoadModule("/src/cartography/rail-fixed-track.ts");
 const {mountMeasuredRunningHeads}=await v.ssrLoadModule("/src/cartography/m02-measured-heads.ts");
 const {mountOuterLimit,mountSpreadReturns}=await v.ssrLoadModule("/src/cartography/m02-spread-install.ts");
 const service=await compileM02ThroughService([donor.map,west.map,link.map]);
 const {buildM02Earthwork}=await v.ssrLoadModule("/studio/forge/m02-earthwork.ts");
 const {compileFixedRailLane}=await v.ssrLoadModule("/src/cartography/rail-line.ts");
 const {railFrame}=await v.ssrLoadModule("/src/cartography/rail-volume.ts");
 const {height,path,reserved}=await v.ssrLoadModule("/src/land.ts");
 const {withinWorld}=await v.ssrLoadModule("/src/cartography/active.ts");
 const {waters}=await v.ssrLoadModule("/src/cartography/water/map.ts");
 const {plants,stones}=JSON.parse(read("src/world/plots.json"));
 assert.equal(sha(read("src/world/plots.json")),link.flora);
 const [x0,,z0]=west.externalPort.position;
 const objects=[...plants.map(([x,z,v])=>[x,z,1.45*v+.35]),...stones.map(([x,z,v])=>[x,z,.85*v+.30])]
    .filter(([x,z,r])=>Math.hypot(x-x0,z-z0)<200+r);
 const guard=(x,z)=>!withinWorld(x,z)||reserved(x,z,.15)||path(x,z)<2.15||
    !!waters.surface(x,z,10.35)||objects.some(([a,b,r])=>Math.hypot(x-a,z-b)<r);
 const lane=compileFixedRailLane("main",link.map.runs[0].edges,.16,6,0);
 const policy={maxWalkGrade:.22,maxRiseM:3,extension:{regionId:link.map.id,index:service.index},
    spreadCourses:JSON.parse(read("checks/m02/ridge-link-forge.json")).spreadCourses};
 const make=deckTransition=>buildM02Earthwork(lane,[link.stop],[{...link.guide,deckTransition}],height,guard,policy);
 const canonical=make();
 assert.deepEqual(canonical.strips,link.strips,"generator changed the default route");
 assert.deepEqual(canonical.approaches,link.approaches);
 const transition={levelM:.24,blendEndM:1.8};
 for(const bad of [null,{levelM:.15,blendEndM:1},{levelM:.24,blendEndM:Infinity},{levelM:.75,blendEndM:.8},
                   {levelM:.75,blendEndM:8.8}])assert.throws(()=>make(bad),/invalid deck transition/);
 const chosen=ease?make(transition):canonical;
 const delta={rows:[],maxAbsM:0,points:0,generator:sha(read("studio/forge/m02-earthwork.ts")),strips:sha(JSON.stringify(chosen.strips))};
 assert.equal(chosen.strips.length,link.strips.length);
 assert.deepEqual(chosen.benches,link.benches);
 for(const [i,a] of chosen.strips.entries()){
    const b=link.strips[i];
    if(a.kind!=="approach"){assert.deepEqual(a,b);continue}
    assert.equal(a.rows.length,b.rows.length);
    for(const [j,q] of a.rows.entries()){
      const o=b.rows[j],dy=q.left[1]-o.left[1],t=structuredClone(q);
      for(const edge of ["left","right"]){
        assert.equal(q[edge][1]-o[edge][1],dy);t[edge][1]=o[edge][1];
      }
      assert.deepEqual(t,o,"only approach height may change");
      if(dy!==0){
        assert(ease&&j>0&&j<=9&&dy>0&&dy<.025);
        delta.rows.push({j,from:o.left[1],to:q.left[1]});delta.points+=2;
        delta.maxAbsM=Math.max(delta.maxAbsM,Math.abs(dy));
      }
    }
 }
 assert.equal(delta.rows.length,ease?9:0);
 assert.equal(chosen.approaches[0].maxEdgeGrade,link.approaches[0].maxEdgeGrade);
 assert.equal(chosen.approaches[0].maxCrossSlope,link.approaches[0].maxCrossSlope);
 const physics=new Physics(),world=physics.world,scene=new T.Scene(),parts=[];
 // No rasterization is done. Keep the original GLB mesh/node transforms;
 // skip only image decoding, not a single proxy.
 const loader=new GLTFLoader();
 loader.register(()=>({name:'KCC_no_images',loadTexture:()=>Promise.resolve(new T.Texture())}));
 const glb=await loader.parseAsync(stock.buffer.slice(stock.byteOffset,stock.byteOffset+stock.length),"");
 scenery(scene,physics,glb.scene);assert(blockers.length>100);
 const strips=[...old.strips,...west.strips,...chosen.strips];
 const berths=[...donor.construction.stops,west.stop,link.stop].map(({id,title,sM,platform},k)=>({
   id,title,sM:sM+(k===2?west.oldM:k===3?link.oldM:0),side:platform.side,center:platform.center
 }));
 const rig=mountM02Earthwork(scene,physics,strips,berths);
 mountRailTrack(service.line,[],()=>false,true,null,p=>{if(p.kind!=="support")parts.push(p)},scene);
 const measured=mountMeasuredRunningHeads(world,service.line,parts);
 mountSpreadReturns(scene,world,strips);mountOuterLimit(scene,world,service.line,link.externalPort.cap);
 const apron=chosen.strips.find(s=>s.kind==="approach"),apronHandle=[...rig.supports][strips.indexOf(apron)*2].handle;
 const floor=[...rig.floors.get(link.stop.id)][0].handle;
 const V=T.Vector3,pt=row=>new V(...row.left).lerp(new V(...row.right),.5);
 const p=new V(...link.stop.platform.center),vel=new V(),points=apron.rows.map(pt);
 const toe=points.at(-1),end=toe.clone().addScaledVector(toe.clone().sub(points.at(-2)).setY(0).normalize(),1.5);
 const road=[p.clone(),...points,end];
 physics.warp(p); // One initial spawn only. No movement by position correction.
 // Before measuring any travel, let the standard spawn skin (.89 vs .86)
 // seat with gravity; do not hide non-grounded frames on the actual path.
 const settle=[];
 for(let j=0;j<6;j++){
   vel.y=Math.max(-32,vel.y-9.81*step);
   physics.move(p,vel,step*j);settle.push(physics.grounded);
 }
 assert(physics.grounded&&physics.capsule.isEnabled());
 const stats={settle,unseatedFrames:[],distanceXZ:0,maxVerticalM:0,footing:{berth:0,apron:0,ground:0},missed:0,wall:0,frames:0,
   maxFootDistanceM:0,minFootDistanceM:Infinity,sample:[]};
 const walkTo=(goal,cap=190,blocked=false)=>{
   let reached=false;
   for(let i=0;i<cap;i++){
     const move=goal.clone().sub(p).setY(0),length=move.length();
     if(length<.075){reached=true;break;}
     const desired=move.normalize().multiplyScalar(2.8*.54),u=1-Math.exp(-11*step);
     vel.x+=(desired.x-vel.x)*u;vel.z+=(desired.z-vel.z)*u;vel.y=Math.max(-32,vel.y-9.81*step);
     const d=physics.move(p,vel,step*(stats.frames+settle.length));if(blocked)continue;
     stats.frames++;
     assert(physics.capsule.isEnabled()&&Math.hypot(d.x,d.z)<.034);
     const hit=world.castRay(new R.Ray(p.clone().add(new V(0,.15,0)),new V(0,-1,0)),.32,true,
        undefined,undefined,physics.capsule);
     assert(hit,"no floor under moving feet");
     const h=hit.collider.handle;
     const type=h===apronHandle?"apron":h===floor?"berth":"ground";
     if(type==="ground")assert([...physics.chunks.values()].some(t=>t[0].handle===h));
     stats.footing[type]++;
     stats.maxFootDistanceM=Math.max(stats.maxFootDistanceM,hit.timeOfImpact-.15);
     stats.minFootDistanceM=Math.min(stats.minFootDistanceM,hit.timeOfImpact-.15);
     stats.distanceXZ+=Math.hypot(d.x,d.z);stats.maxVerticalM=Math.max(stats.maxVerticalM,Math.abs(d.y));
     if(!physics.grounded){stats.missed++;stats.unseatedFrames.push({frame:stats.frames,p:p.toArray(),type});}
     if(physics.wall)stats.wall++;
     if(stats.frames%40===0)stats.sample.push({step:stats.frames,p:p.toArray(),type});
   }
   if(!blocked)assert(reached,"KCC stopped on station path "+[p.toArray(),goal.toArray()]);
   return reached;
 };
 for(const target of road.slice(1))walkTo(target);
 const arrival=p.toArray(),outbound=stats.distanceXZ;
 for(const target of road.slice(0,-1).reverse())walkTo(target);
 const back=p.toArray(),returned=Math.hypot(p.x-road[0].x,p.z-road[0].z);
 assert(stats.footing.apron>400&&stats.footing.berth>90&&stats.footing.ground>40&&stats.wall===0&&
   stats.maxFootDistanceM<.07&&stats.minFootDistanceM>-.02&&stats.maxVerticalM<.08&&returned<.08&&physics.grounded,JSON.stringify(stats));
 if(ease)assert.equal(stats.missed,0,"revised footpath loses contact");
 else assert(stats.missed===1&&stats.unseatedFrames[0].frame===980,"expected original return seam to reproduce");
 // Sweep the loaded envelope across the entire apron, berth and first
 // metres beyond the toe in both directions after streaming terrain.
 const shell=new R.Cuboid(1.70,(2.56-.352)/2,1.145),to=berths.at(-1).sM,from=to-15;
 const pose=s=>{const f=railFrame(service.line.routes.main.at(s));return {p:f.p.clone().addScaledVector(f.u,1.456),q:f.q}};
 const adjacency={from,to,sweeps:0,heads:0,lower:measured.measurements()};
 for(const sign of [1,-1])for(const stride of [.06,.26])for(let i=0;i<250;i++){
    const a=sign===1?from+i*.06:to-i*.06,b=Math.min(to,Math.max(from,a+sign*stride));
    const u=pose(a),v=pose(b);
    assert(!world.castShape(u.p,u.q,v.p.clone().sub(u.p),shell,.022,1,true)&&
       !world.intersectionWithShape(v.p,v.q,shell),"loaded car strikes revised apron at "+a);
    assert(measured.supports(b));adjacency.sweeps++;adjacency.heads++;
 }
 adjacency.upper=measured.measurements();
 const block=points[12];
 physics.box(block.x,block.y+.8,block.z,1.4,1.6,1.4);
 world.updateSceneQueries();
 for(const target of points.slice(0,4))walkTo(target,190,true);
 assert(!walkTo(points[21],290,true)&&physics.wall,"injected obstruction not rejected");
 const report={scope:"Isolated real Rapier Physics.move, 60 Hz; no Web or Android claim. Original scenery proxies; GLB image decode skipped.",
   source:sha(read(new URL(import.meta.url))),terrain:link.terrain,link:build.source.ridgeLink,stock:sha(stock),blockers:blockers.length,
   mode,transition:ease?transition:null,delta,adjacency,profile:chosen.approaches[0],outboundM:outbound,arrival,back,returnedM:returned,stats,
   negative:"Solid obstruction blocks separate subsequent approach",version:R.version(),status:ease?"PASS isolated KCC only, Web NOT RUN":"HOLD original approach: grounded=false once on return"};
 console.log({...report,stats:{...stats,sample:stats.sample.length}});write(out,JSON.stringify(report,null,2)+"\n");
 world.free();
}finally{await v.close();}
