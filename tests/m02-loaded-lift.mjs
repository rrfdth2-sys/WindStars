import assert from 'node:assert/strict';
import R from '@dimforge/rapier3d-compat/rapier.es.js';
import {createLoadedRailLift,checkLoadedLiftPortPair} from '../src/cartography/rail-lift.ts';

await R.init();
const dt=1/60,c={id:'isolated loaded lift',measuredRiseM:20.58,deckLengthM:4.6,deckWidthM:2.5,
 sweptHeadroomM:2.8,maxSpeedMps:1.2,accelerationMps2:.65,emergencyDecelMps2:1.05};
assert.throws(()=>createLoadedRailLift({...c,deckWidthM:1.5}));
assert.throws(()=>createLoadedRailLift({...c,measuredRiseM:NaN}));
const lo={position:[-2.3,0,0],tangent:[1,0,0],gaugeM:1.06};
const hi={position:[2.3,20.58,0],tangent:[1,0,0],gaugeM:1.06};
assert.deepEqual(checkLoadedLiftPortPair(c,[0,0,0],[1,0,0],lo,hi),[lo.position,hi.position]);
assert.throws(()=>checkLoadedLiftPortPair(c,[0,0,0],[1,0,0],lo,{...hi,position:[2.3,20.62,0]}));
assert.throws(()=>checkLoadedLiftPortPair(c,[0,0,0],[1,0,0],lo,{...hi,tangent:[-1,0,0]}));
assert.throws(()=>checkLoadedLiftPortPair(c,[0,0,0],[1,0,0],lo,{...hi,gaugeM:.750}));
function harness(){
 const w=new R.World({x:0,y:-9.81,z:0});w.timestep=dt;
 const bed=w.createRigidBody(R.RigidBodyDesc.kinematicPositionBased());
 const deck=w.createCollider(R.ColliderDesc.cuboid(2.3,.08,1.25).setTranslation(0,-.08,0),bed);
 const cartBody=w.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(0,.8,0));
 const cart=w.createCollider(R.ColliderDesc.cuboid(1.2,.8,.62),cartBody);
 const dressBody=w.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(0,1.6,0));
 w.createCollider(R.ColliderDesc.capsule(.40,.29),dressBody);
 const gates=[-2.16,2.16].map((x,i)=>{const b=w.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(x,i?.65:2.15,0));
 w.createCollider(R.ColliderDesc.cuboid(.065,.65,1.15),b);return {x,b};});
 const shaftWall=w.createCollider(R.ColliderDesc.cuboid(2.8,12,.12).setTranslation(0,10,1.54));
 const lift=createLoadedRailLift(c),summary={bodyPoseErrorM:0,maxStepM:0,steps:0,unsupported:0};
 let tick=0, gatesBlocked=false, power=true,permit=true,blocked=false,misalign=false,unlocked=false, skipSample=false,sideDoors=[0,1];
 w.step();
 function step(){
  const a=lift.view();
  const expectLock=a.berthLockCommand;
  const hy=bed.translation().y;
  const z=sideDoors.map((f,i)=>{
    const target=a.gateCommand===(i?'high':'low')?0:1;
    return gatesBlocked&&i===0&&target===1?Math.min(.50,f+.04):Math.max(0,Math.min(1,f+.05*Math.sign(target-f)));
  });
  sideDoors=z;
  const contact=w.castRay(new R.Ray({x:0,y:hy+.035,z:0},{x:0,y:-1,z:0}),.10,true,
     undefined,undefined,undefined,undefined,x=>x.handle===deck.handle);
  if(!contact)summary.unsupported++;
  const actualGate=gates.map(({b})=>b.translation().y-hy);
  const closed=actualGate.map(y=>Math.abs(y-.65)<.002);
  const open=actualGate.map(y=>Math.abs(y-2.15)<.002);
  const aligned=[Math.abs(hy)<.003,Math.abs(hy-c.measuredRiseM)<.003&&!misalign];
  const berthLock=aligned.map((s,i)=>s&&expectLock===(i?'high':'low'));
  const x=cartBody.translation().x;
  const nearBlocked=!!w.intersectionWithShape({x:0,y:hy+1.3,z:0},{x:0,y:0,z:0,w:1},new R.Cuboid(1.2,1.15,.62),undefined,undefined,undefined,undefined,
    c=>c.handle===shaftWall.handle);
  lift.step(dt,{tick:skipSample?++tick+1:++tick,power,authority:permit,clear:!blocked&&!nearBlocked,
   gateClosed:closed,gateOpen:open,berthLock,boltsClear:!berthLock.some(Boolean),aligned,cart:{id:'cart-and-rider',fullyOnDeck:!!contact&&Math.abs(x)<.05,riderOnCart:true,
    brakeHeld:true,chockLocked:!unlocked&&a.chockCommand,chockClear:!a.chockCommand,vx:0}});
  const after=lift.view();
  gates.forEach(({b,x},i)=>b.setNextKinematicTranslation({x,y:after.y+.65+1.5*(1-z[i]),z:0}));
  bed.setNextKinematicTranslation({x:0,y:after.y,z:0});
  cartBody.setNextKinematicTranslation({x:0,y:after.y+.8,z:0});
  dressBody.setNextKinematicTranslation({x:0,y:after.y+1.6,z:0});
  w.step();
  summary.maxStepM=Math.max(summary.maxStepM,Math.abs(after.dy));
  summary.bodyPoseErrorM=Math.max(summary.bodyPoseErrorM,Math.abs(cartBody.translation().y-bed.translation().y-.8),
    Math.abs(dressBody.translation().y-bed.translation().y-1.6));
  summary.steps++;
  return after;
 }
 return {lift,step,summary,now:()=>tick,set:(k,v)=>{
    if(k==='doors')gatesBlocked=v;if(k==='power')power=v;if(k==='clear')blocked=!v;if(k==='misalign')misalign=v;
    if(k==='chock')unlocked=!v;if(k==='sample')skipSample=!v;if(k==='authority')permit=v;
 },settle(s){
    for(let k=0;k<7000;k++){const q=step();if(q.phase==='fault')throw Error('unexpected fault at '+JSON.stringify(q));
     if(q.phase==='dock'&&q.side===s&&q.traction)return q;
     assert.equal(lift.permitted(s,tick),null);
    }throw Error('No authorized landing '+s);
 }};
}
const a=harness();a.step();
assert.equal(a.lift.permitted('high',a.now()),null);
assert(a.lift.request('high','cart-and-rider',a.now()));
const top=a.settle('high');
assert.equal(top.y,c.measuredRiseM);assert.equal(top.v,0);
assert(a.lift.request('low','cart-and-rider',a.now()));
const bottom=a.settle('low');
assert.equal(bottom.y,0);assert.equal(bottom.v,0);
assert(a.summary.maxStepM<=.020001&&a.summary.bodyPoseErrorM<.00001&&a.summary.unsupported===0);
for(const [kind,value,wait] of [['doors',true,0],['power',false,120],['clear',false,120],['chock',false,120],['sample',false,120],['authority',false,120],['misalign',true,0]]){
 const b=harness();b.step();assert(b.lift.request('high','cart-and-rider',b.now()));
 for(let i=0;i<wait;i++)b.step();b.set(kind,value);
 for(let i=0;i<(kind==='misalign'?3000:300);i++)b.step();
 const q=b.lift.view();assert.equal(q.traction,null,kind);
 if(kind==='doors'){assert.equal(q.y,0);assert.equal(q.phase,'securing');}else assert.equal(q.phase,'fault',kind);
}
console.log(JSON.stringify({scope:'L1 isolated real Rapier geometry/support witness; core has no production host integration and routes NOT REGISTERED',riseM:c.measuredRiseM,summary:a.summary,negative:10,webTouch:'NOT RUN',Android:'NOT RUN'},null,2));
