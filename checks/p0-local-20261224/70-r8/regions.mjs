// Isolated unit diagnostics of the real adapters. No timing or deployment.
import assert from 'node:assert/strict';
import {readFileSync as read} from 'node:fs';
import {join,resolve} from 'node:path';
import {createRequire} from 'node:module';
import {compileFunction} from 'node:vm';
import {createHash} from 'node:crypto';
const [a,b]=process.argv.slice(2).map(v=>resolve(v,'coach'));
assert.equal(process.argv.length,4,'node regions.mjs WORK65 WORK70');
const req=createRequire(join(a,'package.json'));
const {default:R}=await import(req.resolve('@dimforge/rapier3d-compat/rapier.es.js'));await R.init();
assert.equal(R.version(),'0.17.3');
assert.equal(R.ActiveCollisionTypes.DEFAULT,15);
assert.equal(R.ActiveCollisionTypes.DEFAULT&R.ActiveCollisionTypes.KINEMATIC_FIXED,0);
assert.equal(R.ActiveCollisionTypes.DEFAULT&R.ActiveCollisionTypes.DYNAMIC_FIXED,2);
const H=x=>createHash('sha256').update(x).digest('hex');
const source=['9ce5fc0ae30b6f565b2e2e32fcc190301419c47f73e2b0d8b185627d0653b376',
 '3509ae1ca87eb0e616fc3cd38d1326ff09362a7422af23df6741e54001507a5f'];
const modules=[a,b].map((root,i)=>{
 const original=read(join(root,'src/world/solver-regions.ts'),'utf8');assert.equal(H(original),source[i]);
 const {code}=req('esbuild').transformSync(original,{format:'cjs',loader:'ts',target:'node22'});
 const m={exports:{}};compileFunction(code,['module','exports','require'])(m,m.exports,k=>{assert.equal(k,'@dimforge/rapier3d-compat');return R});
 return m.exports.createSolverRegions;
});
function run(i,name){
 const w=new R.World({x:0,y:-9.81,z:0}),canvas={},bands=new Map();
 const body=(kind,x)=>{
  const b=w.createRigidBody(kind.setTranslation(x,0,0));
  bands.set(b.handle,{radius:1,count:1});
  w.createCollider(R.ColliderDesc.ball(.3),b);
  return b;
 };
 try{
 const K=R.RigidBodyDesc.kinematicPositionBased;
 const player=body(K(),0),dyn=Array.from({length:18},()=>body(R.RigidBodyDesc.dynamic(),-96));
 dyn[0].sleep();
 const kin=Array.from({length:1395},()=>body(K(),96));
 if(name==='identity')bands.set(kin[0].handle,bands.get(dyn[0].handle));
 const thin=x=>w.createCollider(R.ColliderDesc.cuboid(1,.05,1).setTranslation(x,0,0));
 const actor=thin(96),ground=thin(0),cold=thin(304),prop=thin(-96),stop=thin(96);
 const sealed=new Map([[stop.handle,1]]);
 if(name==='sensor')player.collider(0).setSensor(true);
 if(name==='nondefault')kin[0].collider(0).setActiveCollisionTypes(R.ActiveCollisionTypes.ALL);
 const api=modules[i](w,canvas,sealed,bands,player);
 assert(api);const stats=()=>canvas.__p0SolverRead();
 const seen=[];
 function cycle(mode){
  api.begin();
  for(const b of [...kin,...dyn,player]){
   let x=b.translation().x,speed=0,sparse=false;
   if(mode==='approach'&&b===dyn[0])x=96;
   if(mode==='fast'&&b===dyn[0])speed=90;
   if(mode==='invalid'&&b===dyn[0])x=NaN;
   if(mode==='sparse'&&b===player){speed=42;sparse=true}
   api.sweep(bands.get(b.handle),x,0,0,x,0,0,speed,w.timestep,sparse);
  }
  api.end();
  if(mode==='edited')api.edit(actor.handle);
  if(mode==='revoked')api.reject70?.('rbSetBodyType');
  const go=()=>api.run(mode!=='callback',()=>{
    const r=stats();
    assert(stop.isEnabled()&&prop.isEnabled()&&ground.isEnabled());
    const bypass=['fast','invalid','callback'].includes(mode);
    const omit=i===1&&['normal','throw','callback-return'].includes(mode)&&!r.reject70;
    assert.equal(actor.isEnabled(),!omit,name+' '+mode+' actor');
    assert.equal(cold.isEnabled(),bypass,name+' '+mode+' cold');
    assert.equal(r.masked,bypass?0:omit?2:1);
    if(i===1)assert.equal(r.original70,bypass?0:1);
    seen.push([mode,r.masked,r.extra70??0,r.reject70??'',actor.isEnabled()]);
    if(mode==='throw')throw Error('injected solve failure');
  });
  if(mode==='throw')assert.throws(go,/injected solve failure/);else go();
  assert([actor,cold,prop,ground,stop].every(x=>x.isEnabled()));
 }
 cycle('normal');
 if(['sensor','nondefault','identity'].includes(name)){
   if(i===1)assert.equal(stats().reject70,name==='identity'?'identity':'pair-policy');
 }else{
   cycle(name);if(name==='callback')cycle('callback-return');
   if(name==='revoked')cycle('revoked');
 }
 assert.equal(stats().restored+stats().bypass,stats().steps);
 return {seen,restored:stats().restored,bypass:stats().bypass};
 }finally{w.free()}
}
const cases=['approach','sparse','fast','invalid','callback','throw','edited','revoked','nondefault','sensor','identity'];
const pairs=cases.map(name=>({name,A:run(0,name),B:run(1,name)}));
console.log(JSON.stringify({scope:'Synthetic fixtures, real Rapier flags and production region adapters. No performance measurements.',source,pairs},null,1));
