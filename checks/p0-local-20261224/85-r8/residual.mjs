// Forensic unit probe only. Never loads the game's host, starts a journey, changes game code or grants a lease.
// Reproduce the stock locomotive's last 17 targets from the recorded run, separately from the whole-world audit.
import {createRequire} from 'node:module';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const args=process.argv.slice(2);
assert(args.length===4,'node residual.mjs CHECKS57 PRIVATE_ROOT83 PRIVATE_TRIP NEW_JSON');
const [checks,root,trip,out]=args.map(x=>resolve(x));
const inputs=join(checks,'inputs.mjs');
assert.equal(createHash('sha256').update(readFileSync(inputs)).digest('hex'),'a2430837ec2f331132e46f5c5d8099816e08228e881c7d255349cad56bbb3262');
const {source}=await import(pathToFileURL(inputs));
const report=JSON.parse(readFileSync(join(trip,'private.json')));
assert.equal(report.source,'8e778eaaf8fd7584e9e202a3eb21ce3e5d0cb812aa0a0df8ccd4735f12fcf433');
assert.equal(source(root).sha256,report.source);
assert(report.ticks===4181&&report.firstFallback.tick===1645&&report.firstFallback.why==='new-attachment'&&report.state67==='04db8f2bd5137b0ba1d03389f4ad80154fd67b11484c4b47dc1eb6372465008c');
const req=createRequire(join(root,'package.json')),esbuild=req('esbuild'),T=req('three');
const R=(await import(pathToFileURL(join(root,'node_modules/@dimforge/rapier3d-compat/rapier.es.js')))).default;
await R.init();assert.equal(R.version(),'0.17.3');
function load(path){
 const js=esbuild.buildSync({absWorkingDir:root,entryPoints:[path],bundle:true,platform:'node',write:false,format:'cjs',external:['three']}).outputFiles[0].text;
 const m={exports:{}};
 new Function('require','module',js)(req,m);
 return m.exports;
}
const {buildTransferSite}=load('studio/forge/m02-transfer-site.ts'),{railFrame,railHeadTopM}=load('src/cartography/rail-volume.ts');
const {SURFACE_PASSENGER_PROFILE}=load('src/cartography/m02-vehicle-profile.ts'),unit=SURFACE_PASSENGER_PROFILE.cells[0];
assert.equal(unit.id,'loco');
const spec=req('./studio/examples/m02/ridge-transfer.candidate.json'),pair=req('./studio/examples/m02/ridge-tide-link.candidate.json');
const site=buildTransferSite(spec,pair.map.runs.find(q=>q.id===spec.source.mineLead),'2b89badf33f4f38dc165e7f09c6733f5a3566af595e674db9384129279876090');
const a=site.lanes.surface.lane,p=site.lanes.common.lane,berths=site.contract.berths.passenger;
const from=berths.find(b=>b.zone==='surface'),to=berths.find(b=>b.zone==='platform');
const start=a.lengthM-from.sM,limit=a.lengthM+(p.lengthM-to.sM),rows=report.samples;
const offset=rows[2748].dist-start;
assert.equal(rows[3846].dist,offset+limit);
const height=unit.topAboveRailM-unit.bottomAboveRailM;
function pose(tick,dist=unit.centerSM){
 const t=rows[tick-1],m=t.dist+dist-offset-a.lengthM;
 assert(m>0&&m<p.lengthM);
 const k=p.at(p.lengthM-m),f=railFrame({...k,tangent:k.tangent.map(x=>-x),bankRad:-k.bankRad});
 if(dist)f.p.addScaledVector(f.u,railHeadTopM+unit.bottomAboveRailM+height*.5);
 return {...f,edge:k.edgeId};
}
const pivot=pose(3847,0),deck=railFrame(site.deck.rail);
assert(pivot.edge.endsWith('.e1')&&site.deck.rail.edgeId.endsWith('.e0')&&pivot.p.distanceTo(deck.p)<1e-9&&pivot.f.clone().add(deck.f).length()<1e-9);
const w=new R.World({x:0,y:-9.81,z:0}),f=pose(3830);w.timestep=1/60;
const b=w.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(...f.p.toArray()).setRotation(f.q));
w.createCollider(R.ColliderDesc.cuboid(unit.lengthM/2,height/2,unit.widthM/2),b);
const vec=x=>new T.Vector3().copy(x);
const results=[];
function relativeVelocity(){
 const a=b.rotation(),q=b.nextRotation(),f=Math.fround;
 assert(!a.x&&!a.z&&!q.x&&!q.z&&q.y===a.y&&q.w===a.w&&vec(b.localCom()).lengthSq()===0);
 function yaw(p,y){
  const t=f(2*y*p.z),u=f(-2*y*p.x);
  return {x:f(p.x+f(f(a.w*t)+f(y*u))),y:p.y,z:f(p.z+f(f(a.w*u)-f(y*t)))};
 }
 const base=yaw(yaw(b.translation(),-a.y),a.y),next=b.nextTranslation(),inv=f(1/w.timestep);
 return new T.Vector3(f(f(next.x-base.x)*inv),f(f(next.y-base.y)*inv),f(f(next.z-base.z)*inv));
}
let predicted;
for(let tick=3831;tick<=3847;tick++){
 const t=pose(tick);
 b.setNextKinematicTranslation(t.p);b.setNextKinematicRotation(t.q);
 predicted=vec(b.nextTranslation()).sub(b.translation()).divideScalar(w.timestep);
 const velocity=tick>3831?relativeVelocity():undefined;
 w.step();
 if(velocity){
  const actual=vec(b.linvel());
  results.push({tick,cartDistanceM:rows[tick-1].dist,naiveErrorMps:actual.distanceTo(predicted),
    relativeErrorMps:actual.distanceTo(velocity),speedMps:actual.length()});
  assert(velocity.equals(actual));
 }
}
const actual=vec(b.linvel()),error=actual.distanceTo(predicted),pending=vec(b.nextTranslation()).distanceTo(b.translation());
const atEnd=vec(b.translation()).distanceTo(pose(3847).p);
assert(error>=.00001&&actual.length()>.005&&predicted.length()<.033&&pending===0&&atEnd<.0001);
const data={status:'HOLD',scope:'Isolated original locomotive on recorded last 17 targets. Probe only, no live world or passenger.',
  version:R.version(),input:report.source,trackFrom:3830,last:3847,sameGeometricPivot:true,adjacentSeam:true,
  terminalPositionErrorM:atEnd,pendingM:pending,expectedMps:predicted.length(),observedMps:actual.length(),velocityVectorErrorMps:error,
  requiredVectorErrorBelowMps:.00001,stockRestLimitMps:.005,naiveVectorAccepted:false,relativeMatches:results.length,results,stockRestAccepted:false,
  angularSpeedRadS:vec(b.angvel()).length(),previousCartStepM:rows[3846].dist-rows[3845].dist};
w.step();data.speedAfterOneIdleSolveMps=vec(b.linvel()).length();w.free();
assert.equal(source(root).sha256,report.source);
assert(results.length===16&&actual.length()<.033&&data.speedAfterOneIdleSolveMps<=.005);
writeFileSync(out,JSON.stringify(data,null,2)+'\n',{flag:'wx',mode:0o600});
console.log(data);
