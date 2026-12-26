// Additional functional check only. Adapt the local native lift fixture in a new private directory.
// Physical shaft/device and through-rail controller, synthetic cart and seat feedback.
import assert from 'node:assert/strict';
import {readFileSync as read,writeFileSync as write,mkdirSync,symlinkSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
process.umask(0o077);
assert.equal(process.argv.length,5,'node lift.mjs WORK65 WORK70 NEW_DIR');
const [a,b,out]=process.argv.slice(2).map(x=>resolve(x));mkdirSync(out);
const H=x=>createHash('sha256').update(x).digest('hex');
const pins={
 'tests/perf-query-refresh-native.local.mjs':'5175dd0e40e095aefe9f3380cf0ec464e0e9c79963b96da807d6a0edb8dc890c',
 'src/cartography/m02-loaded-lift-device.ts':'e4be37782afa67e0c2fe979c7ec7aee7eddf20598c6f31593ca72eadcff714b7',
 'src/cartography/m02-lift-through.ts':'f248aa001aff2f1bda5515ffe7bdc28194c861fbdcdf6d37b9bcd890ac7a6bb6',
 'src/cartography/rail-lift.ts':'ca4ed84caec41080af64e3b5c49fea1b79d6c78ec3b9c86e8dcec1b18b0914ed'};
const run=(work,arm)=>{
 const root=join(work,'coach'),dir=join(out,arm),dest=join(dir,'fixture.mjs'),data=join(dir,'summary.json');
 mkdirSync(dir);symlinkSync(join(root,'node_modules'),join(dir,'node_modules'),'dir');
 const manifest=JSON.parse(read(join(work,'source.manifest.json')));
 for(const [key,h] of Object.entries(pins))assert.equal(H(read(join(root,key))),h);
 for(const key of ['src/world/solver-regions.ts','src/world/local-index.ts']){
  const expected=JSON.parse(read(new URL('./build-on.json',import.meta.url))).changes.find(x=>x.path===key)[arm==='A'?'base':'result'];
  assert.equal(manifest[key],expected);assert.equal(H(read(join(root,key))),expected);
 }
 let code=read(join(root,Object.keys(pins)[0]),'utf8');
 const replace=(a,b)=>{assert.equal(code.split(a).length,2,'fixture anchor '+a);code=code.replace(a,()=>b)};
 replace('configFile:false','configFile:false,envFile:false,cacheDir:resolve(out,"..","vite")');
 replace(' const mode=(skip,scenario)=>{',`
 const {createSolverRegions}=await server.ssrLoadModule('/src/world/solver-regions.ts');
 const {installLocalIndex}=await server.ssrLoadModule('/src/world/local-index.ts');
 const mode=(skip,scenario)=>{`);
 replace(' const nativeUpdate=',`
 // Empty bodies occupy otherwise unrelated roster positions. The live cart
 // is the first kinematic and the stock falling prop is the first dynamic.
 const actor=R.RigidBodyDesc.kinematicPositionBased;
 const extra=(desc,dx)=>world.createRigidBody(desc.setTranslation(g.center[0]+dx,g.center[1],g.center[2]));
 const player=extra(actor(),-320),bands=new Map(),empty=new Set([player]);
 for(let i=0;i<1394;i++)empty.add(extra(actor(),192));
 for(let i=0;i<17;i++)empty.add(extra(R.RigidBodyDesc.dynamic().setGravityScale(0),-320));
 const plate=world.createCollider(R.ColliderDesc.cuboid(1,.05,1).setTranslation(g.center[0]+192,g.center[1],g.center[2]));
 world.forEachRigidBody(b=>bands.set(b.handle,{radius:b===body?2:1,count:b.numColliders()}));
 const reg=createSolverRegions(world,canvas,new Map(),bands,player);
 assert(reg);const solver=()=>canvas.__p0SolverRead(),move=[];
 world.forEachCollider(c=>{if(c.parent())move.push({c,radius:2})});
 assert.equal(move.length,2);
 const controller=world.createCharacterController(.01);
 const observed=[],rawStep=world.physicsPipeline.step;
 world.physicsPipeline.step=function(...args){observed.push(plate.isEnabled());return rawStep.apply(this,args)};
 installLocalIndex({world,controller},canvas,move,()=>true,()=>null,reg);
 assert(canvas.__p0LocalRead);
 const prepare=()=>{
   reg.begin();
   world.forEachRigidBody(b=>{
    const p=b.translation(),u=b.nextTranslation(),v=b.linvel();
    reg.sweep(bands.get(b.handle),Math.min(p.x,u.x),Math.min(p.y,u.y),Math.min(p.z,u.z),
      Math.max(p.x,u.x),Math.max(p.y,u.y),Math.max(p.z,u.z),Math.hypot(v.x,v.y,v.z),1/60);
   });reg.end();
 };
 const nativeUpdate=`);
 replace('world.forEachRigidBody(bd=>b.push(', 'world.forEachRigidBody(bd=>!empty.has(bd)&&b.push(');
 replace(' nativeStep();synced=snap();trace=[];', ' prepare();nativeStep();assert(plate.isEnabled());synced=snap();trace=[];');
 replace('const r={scenario,skip,', 'const r={scenario,solver:solver(),observed,local:canvas.__p0LocalRead(),skip,');
 replace("const n=scenario==='motion'?400:90;","const n=scenario==='motion'?3300:90;");
 replace("const state=device.view();","const state=device.view();assert(state.phase!=='fault');if(Math.abs(state.dy)>1e-9)assert(device.fixtures().allBoltsClear);");
 const split=code.indexOf(" for(const scenario of ['park','obstacle','motion'])");
 assert(split>0);code=code.slice(0,split)+`
 for(const scenario of ['obstacle','motion'])report.runs.push(mode(false,scenario));
 report.status='PASS';flush();
}finally{await server.close()}
`;
 write(dest,code,{flag:'wx'});
 const r=spawnSync(process.execPath,[dest,data],{cwd:root,encoding:'utf8',env:{PATH:process.env.PATH,HOME:dir,TMPDIR:dir,LANG:'C.UTF-8'}});
 assert.equal(r.status,0,r.stderr.slice(-1300));const results=JSON.parse(read(data));
 assert.equal(results.status,'PASS');
 return {driver:H(code),runs:results.runs};
};
const A=run(a,'A'),B=run(b,'B');assert.equal(A.driver,B.driver);
const checks=[];
for(const [i,x] of A.runs.entries()){
 const y=B.runs[i],n=i===0?90:3300;
 assert.equal(x.records.length,n);assert.equal(x.hash,y.hash);assert.deepEqual(x.records,y.records);
 assert.equal(x.checks,y.checks);assert(!x.skipped&&!y.skipped);
 assert.deepEqual(x.local,y.local);assert.equal(x.observed.length,n);assert.equal(y.observed.length,n);
 assert(x.observed.every(Boolean)&&y.observed.every(v=>!v));assert(!y.solver.reject70);
 assert(x.solver.restored===n&&y.solver.restored===n&&y.solver.eligible70===n);
 assert.equal(y.solver.original70,x.solver.masked);assert.equal(y.solver.paths70,1395);
 const first=x.records.find(r=>r.y>0)?.k??null;
 if(i===0)assert(x.seenObstruction&&y.seenObstruction);else assert(x.moved&&y.moved&&first>50&&x.requests===1);
 const upper=x.records.find(r=>r.state==='dock'&&r.side==='high')?.k??null;
 if(i===1)assert(upper&&x.records.at(-1).side==='high'&&x.records.at(-1).state==='dock');
 checks.push({firstUpperDock:upper,noMotionWithPin:true,scenario:x.scenario,steps:n,fixture:x.hash,includesSnapshotAndPredicateOrder:true,firstMovingStep:first,
   moved:x.moved,lastPhase:x.records.at(-1).state,obstructionSteps:i===0?[34,41]:null,queries:x.records.reduce((n,r)=>n+r.queries,0),
   stepsRestored:y.solver.restored,remotePlateEnabledDuringSolve:[true,false],extraAtEnd:y.solver.extra70,geomEdits:x.solver.invalidated});
}
console.log(JSON.stringify({scope:'Native loaded lift fixture only. Synthetic cart, seat observation and empty bodies. No route access, timing or player-trip claim.',pins,driver:A.driver,checks},null,1));
