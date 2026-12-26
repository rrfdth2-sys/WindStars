// Unit witnesses use native Rapier, the actual region module, the existing
// edit adapter and the prior P0-51 box transform. No game assets or saves.
import assert from 'node:assert/strict';
import {join,dirname,resolve} from 'node:path';
import {createRequire} from 'node:module';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync} from 'node:fs';
const [work,overlay,dest]=process.argv.slice(2).map(x=>resolve(x)),root=join(work,'coach');
const read=p=>readFileSync(p,'utf8'),proof=JSON.parse(read(join(overlay,'overlay.json')));
const req=createRequire(join(root,'package.json')),ts=req('typescript');
const R=(await import(pathToFileURL(join(dirname(req.resolve('@dimforge/rapier3d-compat')),'rapier.es.js')))).default;
await R.init();assert.equal(R.version(),'0.17.3');
const modules={'@dimforge/rapier3d-compat':{default:R},'three':req('three'),'./p0-query56':{}};
function moduleFrom(path,on=true){
  const file=Object.hasOwn(proof.files,path)?join(overlay,path):join(root,path);
  const code=read(file);
  if(Object.hasOwn(proof.files,path))assert.equal(createHash('sha256').update(code).digest('hex'),proof.files[path][1]);
  const js=ts.transpileModule(code.replaceAll(/import\.meta\.env\.VITE_WS_([A-Z_0-9]+)/g,(_,k)=>
    JSON.stringify((on||k!=='PRIVATE_P0_STATIC_60')?'1':'')),{
    compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022},reportDiagnostics:true});
  assert(!js.diagnostics?.length);const mod={exports:{}};
  new Function('require','exports','module',js.outputText)(id=>{
    assert(Object.hasOwn(modules,id),id);return modules[id];
  },mod.exports,mod);return mod.exports;
}
modules['../../studio/forge/p0-playable-registry']=moduleFrom('studio/forge/p0-playable-registry.ts');
const {installLocalIndex}=moduleFrom('src/world/local-index.ts');
function run(on){
  const {static60,createSolverRegions}=moduleFrom('src/world/solver-regions.ts',on);
  const world=()=>new R.World({x:0,y:-9.81,z:0}),w=world(),other=world(),canvas={};
  const box=(x,h=.7,y=0)=>w.createCollider(R.ColliderDesc.cuboid(h,.45,.35).setTranslation(x,y,0));
  const reg=(c,scope=w)=>static60(scope,c);
  const player=reg(box(0)),vehicle=reg(box(-64)),lift=reg(box(35,.9,70));
  const far=reg(box(140)),shared=reg(box(141)),edge=reg(box(195,11));
  const column=reg(w.createCollider(R.ColliderDesc.cylinder(8,.45).setTranslation(-270,5,0)));
  const turned=reg(w.createCollider(R.ColliderDesc.cuboid(.1,.35,11).setRotation(
    {x:0,y:Math.SQRT1_2,z:0,w:Math.SQRT1_2}).setTranslation(-350,0,0)));
  const hot=[player,vehicle,lift,edge,column,turned];
  const unknown=box(400),wrong=reg(box(410),other),sealed=reg(box(426));
  const changed=reg(box(440));changed.setHalfExtents({x:1,y:1,z:1});
  const sensor=box(454);sensor.setSensor(true);reg(sensor);
  const off=box(470);off.setEnabled(false);reg(off);
  const attached=reg(w.createCollider(R.ColliderDesc.cuboid(.8,.8,.8),w.createRigidBody(R.RigidBodyDesc.fixed().setTranslation(480,0,0))));
  const flat=w.createCollider(R.ColliderDesc.cuboid(1,.02,1).setTranslation(730,0,0));
  const always=[unknown,wrong,sealed,changed,sensor,attached];
  const regions=createSolverRegions(w,canvas,new Map([[sealed.handle,1]]));
  const read=()=>canvas.__p0SolverRead();
  assert.equal(read().indexed,1);
  if(on)assert.equal(read().static60.registered,8);else assert.equal(read().static60,undefined);
  const ctrl=w.createCharacterController(.012);
  const permit=()=>true;
  installLocalIndex({world:w,controller:ctrl},canvas,[],permit,()=>null,regions);
  const area=(x,y=0,h=1)=>({min:[x-h,y-h,-h],max:[x+h,y+h,h]});
  const base=[area(0),area(-64),{min:[34,-5,-2],max:[36,72,2]},area(183),area(-270,14),area(-338)];
  const values=[];let steps=0;
  let live=[...hot,far,shared],disabled=[off];
  function frame(label,t,areas,cold,opts={}){
    const expected=on?cold:[];
    if(!opts.stale){
      regions.begin();
      if(opts.bad)regions.sweep({radius:1},34000,0,0,34000,0,0,0,1/60);
      regions.end(areas,t);
    }
    let calls=0;
    const go=()=>regions.run(!opts.bypass,()=>{
      calls++;
      for(const c of [...live,...always])assert.equal(c.isEnabled(),!expected.includes(c),label);
      for(const c of disabled)assert(!c.isEnabled(),label);
      const skip=!!(opts.bad||opts.stale||opts.bypass);
      assert.equal(flat.isEnabled(),skip);
      if(opts.fail)throw Error('injected solver exception');
    });
    if(opts.fail)assert.throws(go,/injected solver exception/);else go();
    assert.equal(calls,1);steps++;
    assert(flat.isEnabled()&&[...live,...always].every(c=>c.isEnabled())&&disabled.every(c=>!c.isEnabled()),label);
    if(on)assert.equal(read().static60.masked,cold.length,label);
    values.push([label,read().masked]);
  }
  frame('real sweeps + rotated overhangs + vertical extent',0,base,[far,shared]);
  frame('reused',.01,base,[far,shared]);
  frame('touch one, wake both',.02,[...base,area(139) ],[]);
  frame('6 m exit band',.1,[...base,area(147.5)],[]);
  frame('departure',2,base,[]);
  frame('wait 1.499s',3.499,base,[]);
  frame('retire at 1.5s',3.5,base,[far,shared]);
  frame('return',3.6,[...base,area(141)],[]);
  frame('new departure',4,base,[]);
  frame('throw and restore',5.5,base,[far,shared],{fail:true});
  frame('unprepared',5.6,base,[],{stale:true});
  frame('unsupported callback',5.7,base,[],{bypass:true});
  frame('out of domain',5.8,base,[],{bad:true});
  frame('no ownership coverage',6,undefined,[]);
  frame('invalid motion',6.1,[area(NaN)],[]);
  frame('inverted',6.2,[area(0,0,-1)],[]);
  frame('invalid elapsed',NaN,base,[]);
  frame('before edit',6.3,base,[far,shared]);
  w.updateSceneQueries();
  const hit=w.castRay(new R.Ray({x:140,y:4,z:0},{x:0,y:-1,z:0}),5,true,undefined,undefined,undefined,undefined,c=>c===far);
  assert.equal(hit?.collider,far);assert(Math.abs(hit.timeOfImpact-3.55)<.001);
  far.setHalfExtents({x:2,y:.45,z:.35});frame('public resize',6.4,base,[shared]);
  w.colliders.raw.coSetTranslation(shared.handle,145,0,0);frame('raw pose',6.5,base,[]);
  player.setSensor(true);vehicle.setCollisionGroups(1);
  lift.setEnabled(false);live=live.filter(c=>c!==lift);disabled.push(lift);
  edge.setRotation({x:0,y:.6,z:0,w:.8});
  column.setRadius(.7);
  const old=turned.handle;w.removeCollider(turned,false);
  const replacement=reg(box(-350));assert.notEqual(replacement.handle,old);
  live=live.filter(c=>c!==turned);live.push(replacement);
  frame('all edited + new generation',7,[area(820)],[]);
  frame('no re-enrolment',10,[area(820)],[]);
  assert.equal(read().bypass,3);
  if(on){const s=read().static60;assert.equal(s.revoked,8);assert(s.retired>=2&&s.wakes>=2);}
  const result={steps,queryHit:hit.timeOfImpact,states:values,stats:read()};
  w.free();other.free();return result;
}
const proof60={candidate:proof.candidate,rapier:R.version(),on:run(true),off:run(false)};
writeFileSync(dest,JSON.stringify(proof60,null,2)+'\n',{flag:'wx',mode:0o600});
console.log(JSON.stringify({checks:proof60.on.steps+proof60.off.steps,extra:proof60.on.stats.static60}));
