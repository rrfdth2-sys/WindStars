// L1 switch geometry and lock observation only; no vehicle traffic grant.
import assert from 'node:assert/strict';
import {readFileSync as read} from 'node:fs';
import {createHash} from 'node:crypto';
import {dirname,join} from 'node:path';
import {createRequire} from 'node:module';
import {createServer} from 'vite';
import * as T from 'three';
const [field,closed]=process.argv.slice(2),file=n=>'studio/examples/m02/'+n+'.json';
const hex=data=>createHash('sha256').update(data).digest('hex');
const sha=p=>hex(read(p)),J=p=>JSON.parse(read(p));
const config=file('jade-mirror-intertie.candidate'),plan=J(config);
const files={field,ring:closed,lake:file('mirror-lake.route'),earth:file('mirror-lake.earthwork'),lowLakeExtension:file('mirror-east-world-trunk-02-shore-span.candidate')};
assert.deepEqual(Object.fromEntries(Object.entries(files).map(([k,v])=>[k,sha(v)])),plan.sources);
assert.equal(sha('src/world/plots.json'),'668bf91d20cbac07bb8be8f83ac0a1e66d007adf24ed2c02a142b152d8b793fe');
assert.equal(plan.scope,'ISOLATED_CONSTRUCTION');assert.equal(plan.autoAdmit,false);
const D=J(field),src=J(closed),m=J(files.lake),earth=J(files.earth),plots=J("src/world/plots.json");
const payload=JSON.stringify({districts:D,id:"creekwind",start:D.find(p=>p.id==="creekwind").start});
globalThis.location={search:"?studio=2"};globalThis.sessionStorage={getItem:()=>payload};
const engine=join(dirname(createRequire(import.meta.url).resolve('@dimforge/rapier3d-compat')),'rapier.es.js');
const app=await createServer({configFile:false,resolve:{alias:{'@dimforge/rapier3d-compat':engine}},
 logLevel:'error',appType:'custom',server:{middlewareMode:true,watch:null,hmr:false},
 optimizeDeps:{noDiscovery:true,include:[]},define:{__WS_PRIVATE_CREEK__:'false',__WS_PRIVATE_FACADES__:'false'}});
try{
 const load=p=>app.ssrLoadModule('/src/cartography/'+p+'.ts');
 const {height,path,reserved}=await app.ssrLoadModule('/src/land.ts'),{withinWorld}=await load('active');
 const {waters}=await load("water/map"),{compileFixedRailLane}=await load("rail-line");
 const {compileIntertie,buildIntertie}=await app.ssrLoadModule('/studio/forge/m02-intertie.ts');
 const {railFrame}=await load("rail-volume");
 const run=m.map.runs.find(r=>r.id===plan.start.runId),stage=src.sections.find(s=>s.id===plan.end.sectionId);
 const fixed=edges=>compileFixedRailLane("main",edges,.16,6,0);
 const lake=fixed(run.edges),west=fixed(stage.edges);
 assert.equal(run.gaugeM,1.06);assert.equal(src.geoLengthM,482.18048337040034);
 const voxel=new Map(),ground=(x,z)=>{
   const k=x+100000*z;
   if(!voxel.has(k))voxel.set(k,height(x,z));
   return voxel.get(k);
 };
 function face(x,z){
  const a=Math.floor(x),b=Math.floor(z),i=x-a,j=z-b;
  return i+j<1?(1-i-j)*ground(a,b)+i*ground(a+1,b)+j*ground(a,b+1):
   (i+j-1)*ground(a+1,b+1)+(1-i)*ground(a,b+1)+(1-j)*ground(a+1,b);
 }
 const trees=plots.plants.filter(([x,z])=>x>30&&x<120&&z>-75&&z<200);
 const stones=plots.stones.filter(([x,z])=>x>30&&x<120&&z>-75&&z<200);
 const objects=[...trees.map(([x,z,r])=>[x,z,.34*r,0,5*r]),...stones.filter(v=>v[2]>.9).map(([x,z,r])=>[x,z,r*.8,-1,r*.78])];
 const site=(x,z)=>{
  const groundM=face(x,z),wet=waters.surface(x,z,groundM);
  return {groundM,waterM:wet?.surfaceY??null,roadM:path(x,z),protected:!withinWorld(x,z)||reserved(x,z,.18),
   occupied:objects.some(([a,b,r])=>(a-x)**2+(b-z)**2<(r+.33)**2)};
 };
 const works=buildIntertie(plan,lake,west,site),{lane,geometry}=works;
 const summary={config:sha(config),generatedSHA:hex(JSON.stringify(geometry)),m:lane.lengthM,
  grade:Math.max(...lane.edges.map(e=>e.grade)),minRadiusM:Math.min(...lane.edges.map(e=>e.radius??Infinity)),
  fit:works.fits,piers:works.seats.length,bridges:works.spans.filter(s=>s.type!=="short"),survey:works.stats,
  parts:geometry.length,triangles:geometry.reduce((n,p)=>n+p.indices.length/3,0)};
const {compileIntertieAlignment}=await app.ssrLoadModule('/studio/forge/m02-intertie-alignment.ts');
const c=J(file('jade-west-return.geometry')),extension=c.map; extension.runs[0].edges=extension.runs[0].edges.reverse().map(e=>({...e,points:e.points.reverse()})); extension.stops=extension.stops.map(s=>({...s,sM:c.measurements.lengthM-s.sM}));
const o=compileIntertieAlignment(plan,m.map,extension,src.sections.map(q=>({owner:q.id,run:q})),plan.end.sectionId);
 const {surveyRailRegion}=await load("rail-region"),survey=await surveyRailRegion(o.spec,"world");
 assert.equal(survey.fingerprint,"350006c2ccf52e8cda2016ddd7a9a9149b205560fdeed1d25d53aebade3212c2");
 const R=(await app.ssrLoadModule(engine)).default;await R.init();
 const {mountIntertiePoints}=await load("m02-intertie-switch");
 const world=new R.World({x:0,y:-9.81,z:0}),scene=new T.Scene();
 const inter=mountIntertiePoints(scene,world,lane,geometry,plan.id);
 // Maintenance assurance for both *old* roads with the actual disengaged
 // tongue bodies, throw bars and pin cylinders. This is not a traffic permit.
 if(process.argv[4]==="--tread"){
   const source="checks/m02/jade-mirror-hold.production.json",failure=J(source).evidence.events.at(-1);
   assert.equal(failure.blocker,"MISSING_INTERTIE_HEAD");assert.equal(failure.s,14.81067);
   const {s,hand,normal,toi,pos}=failure.link.gap;
   const {pointWheelWitness}=await load("m02-intertie-switch");
   const witness=world.createCollider(R.ColliderDesc.cuboid(1.70,1.10,1.145).setTranslation(...o.measuredRoute.at(3.6).position));
   world.updateSceneQueries();const actors=[witness],line=o.measuredRoute;
   const read=pointWheelWitness(world,line,o.northM,o.hollowM,inter);
   assert(!read(s,hand).supported);assert(inter.request(true,actors,true));
   for(let i=0;i<260&&!inter.view().ready;i++){inter.tick(1/60,actors,true);world.step();}
   assert(inter.view().ready);
   const f=railFrame(line.at(s)),u=new T.Vector3(0,1,0),from=f.p.clone().addScaledVector(f.right,hand).addScaledVector(u,.38);
   const old=world.castRayAndGetNormal(new R.Ray(from,u.clone().negate()),.29,true,undefined,undefined,undefined,undefined,c=>inter.heads.has(c)&&inter.valid(c));
   assert.deepEqual(from.toArray(),pos);assert(old&&Math.abs(old.normal.y-normal)<1e-7&&Math.abs(old.timeOfImpact-toi)<1e-7&&normal<.92);
   const corrected=read(s,hand);assert(corrected.supported);
   const stats={samples:0,minNormal:1,maxErrorM:0,negatives:[]};
   for(const [toe,d]of [[o.northM,1],[o.hollowM,-1]])for(const side of [-.53,.53]){
     for(const ds of [0,.000005,.00001,.00002,.00005,.00007,.0001,.0005,inter.heelM,
         ...Array.from({length:Math.floor((inter.heelM+.16)*1000)},(_,i)=>(i+1)*.001)]){
       const q=read(toe+d*ds,side);assert(q&&q.supported,JSON.stringify(q));
       stats.samples++;stats.minNormal=Math.min(stats.minNormal,q.faceY,q.rimY);stats.maxErrorM=Math.max(stats.maxErrorM,q.errorM);
     }
   }
   for(const [i,p] of inter.points.entries()){
     for(const h of p.heads){
       h.setEnabled(false);world.updateSceneQueries();
       const blocked=[-.53,.53].filter(a=>!read(i?o.hollowM-.012:s,a).supported);
       assert.equal(blocked.length,1);assert(!inter.view().ready);
       stats.negatives.push({point:i,missingHead:blocked[0]});h.setEnabled(true);world.updateSceneQueries();assert(inter.view().ready);
     }
   }
   const shifted={...line,at(m){const q=line.at(m);return {...q,position:q.position.map((v,i)=>v+(i===1?.04:0))};}};
   assert(!pointWheelWitness(world,shifted,o.northM,o.hollowM,inter)(s,hand).supported);
   stats.negatives.push("40 mm vertical loss","unselected branch");
   console.log(JSON.stringify({scope:"L1 running face and axle sweep; no operator shortcut",source:sha(source),route:survey.fingerprint,
     legacy:{s,hand,pos,normal,toi},corrected,stats,traffic:"NOT RUN",android:"NOT RUN"},null,2));
 }else if(process.argv[4]==="--stock"){
   const {mountRailTrack}=await load("rail-fixed-track");
   const {mountMeasuredRunningHeads}=await load("m02-measured-heads");
   const {mountM02Earthwork}=await load("m02-earthwork-mount");
   const {prepareReturnMeshes,mountReturnMeshes}=await load("m02-return-shared-mesh");
   const headsA=new Set(),headsB=new Set(),old=new Set();
   const beds=mountM02Earthwork(scene,{world},earth.strips,m.map.stops);
   assert(beds.supports.size);
   world.forEachCollider(c=>old.add(c.handle));
   const stock={id:m.map.id,gaugeM:1.06,homeM:3.6,routes:{main:lake,siding:lake},switchM:lake.lengthM};
   const tracks=[];
   mountRailTrack(stock,[],()=>false,true,null,p=>{if(p.kind!=="support")tracks.push(p);},scene);
   mountMeasuredRunningHeads(world,stock,tracks);
   world.forEachCollider(c=>{if(!old.has(c.handle))headsA.add(c);});
   assert.equal(headsA.size,lake.edges.length);
   const roles=new Set(['rail-head','running-head','run-head']);
   for(const parts of stage.partGroups){
      const ids=parts.filter(p=>roles.has(p.role)).map(p=>p.id);
      const mount=mountReturnMeshes(scene,world,prepareReturnMeshes(parts),true,new Map(ids.map(id=>[id,[192,16,192]])),true);
      for(const id of ids)headsB.add(mount.colliders.get(id));
   }
   assert(headsB.size>=2);
   world.updateSceneQueries();
   const shape=new R.Cuboid(1.70,(2.56-.352)/2,1.145);
   const pose=f=>f.p.clone().addScaledVector(f.u,(.352+2.56)/2);
   const up=new T.Vector3(0,1,0),down=up.clone().negate();
   function check(track,heads,lo,hi) {
     const n=Math.ceil((hi-lo)/.037);
     let rays=0,casts=0,maxErrorM=0;
     for(const sign of [1,-1]){
       const pos=i=>sign===1?lo+(hi-lo)*i/n:hi-(hi-lo)*i/n;
       for(let i=1;i<=n;i++){
          const s=pos(i),a=railFrame(track.at(pos(i-1))),b=railFrame(track.at(s));
          const blocked=world.castShape(pose(a),a.q,pose(b).sub(pose(a)),shape,.022,1,true);
          assert(!blocked,"Old stock road blocked at "+s+" by "+blocked?.collider?.handle);casts++;
          assert(!world.intersectionWithShape(pose(b),b.q,shape));casts++;
          for(const offset of [-.78,.78])for(const side of [-.53,.53]){
             const f=railFrame(track.at(s+offset)),origin=f.p.clone().addScaledVector(f.right,side).addScaledVector(up,.38);
             const probe=world.castRayAndGetNormal(new R.Ray(origin,down),.29,true,undefined,undefined,undefined,undefined,h=>heads.has(h)&&inter.valid(h));
             assert(probe&&probe.normal.y>.92,"No stock rail at "+(s+offset));
             maxErrorM=Math.max(maxErrorM,Math.abs(probe.timeOfImpact-.174));rays++;
          }
       }
     }
     assert(maxErrorM<=.024);
     return {lo,hi,rays,casts,maxErrorM};
   }
   const r=inter.view();
   assert(r.phase==="closed"&&!r.ready&&r.readings.every(q=>q.ready&&!q.steel));
   const stockTrips=[check(lake,headsA,m.map.stops[0].sM,m.map.stops.at(-1).sM),check(west,headsB,1.8,west.lengthM-1.8)];
   const incursion=[];
   for(const [id,track,s] of [[0,lake,plan.start.chainM],[1,west,plan.end.chainM]]){
      for(const sign of [1,-1]){
         const f=railFrame(track.at(s+sign*1.04)),q=world.createCollider(R.ColliderDesc.cuboid(1.70,1.104,1.145).setRotation(f.q).setTranslation(...pose(f).toArray()));
         world.updateSceneQueries();assert(!inter.request(true,[q],true));incursion.push({id,sign});
         world.removeCollider(q,false);
      }
   }
   console.log(JSON.stringify({scope:"L1 stock envelope at both closed intertie turnouts, no trunk traffic claim",source:sha(config),route:survey.fingerprint,stockTrips,incursion,productionWeb:"NOT RUN",android:"NOT RUN"},null,2));
 }else{
 const witness=world.createCollider(R.ColliderDesc.cuboid(1.70,1.10,1.145).setTranslation(...o.measuredRoute.at(3.6).position));
 const at=i=>railFrame(lane.at(i));
 const add=(s)=>world.createCollider(R.ColliderDesc.cuboid(1.70,1.1,1.145).setTranslation(...at(s).p.toArray()));
 const actors=[witness],conflicts=[add(1.2),add(lane.lengthM-1.2)];
 world.updateSceneQueries();
 assert(!inter.request(true,actors,false));assert(!inter.request(true,[],true));
 for(const q of conflicts)assert(!inter.request(true,actors.concat(q),true));
 for(const q of conflicts)world.removeCollider(q,false);
 const cycles=[];
 for(const open of [true,false,true,false,true]){
  assert(inter.request(open,actors,true));
  assert(!inter.request(!open,actors,true));
  const steps={};
  for(let n=0;n<260;n++){
   const before=inter.view();steps[before.phase]=(steps[before.phase]??0)+1;
   if(before.phase===(open?"open":"closed"))break;
   assert(!before.ready&&before.phase!=="fault",JSON.stringify({n,before}));
   inter.tick(1/60,actors,true);world.step();
  }
  const after=inter.view();
  assert.equal(after.ready,open);
  assert(after.readings.every(q=>q.ready&&q.steel===open));
  cycles.push(steps);
 }
 const negatives=[];
 for(const d of inter.points){
   for(const x of [d.pin,...d.heads]){
     x.setEnabled(false);world.updateSceneQueries();assert(!inter.view().ready);negatives.push(d.id+(x===d.pin?"/pin":"/head"));
     x.setEnabled(true);world.updateSceneQueries();assert(inter.view().ready);
   }
 }
 const sealed=inter.view();assert(inter.request(false,actors,true));inter.tick(1/60,actors,false);assert.equal(inter.view().phase,"fault");
 negatives.push("drive during throw");
 console.log(JSON.stringify({scope:"L1 native, two movable turnouts; not combined traffic",route:survey.fingerprint,source:sha(config),
   sM:[o.northM,o.hollowM,o.jadeM],stations:o.spec.stops,chainM:o.spec.stops[1].sM-o.spec.stops[0].sM,
   bladeLengthM:inter.heelM,cycles,sealed,occupied:2,negatives,android:"NOT RUN"},null,2));
 }
 world.free();
}finally{await app.close()}
