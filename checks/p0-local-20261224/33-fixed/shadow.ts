// Post-timing only. All variant writes target one disposable native copy.
// Capture serialized physics in RAM, never emit a snapshot or real save.
import R from "@dimforge/rapier3d-compat";
export function inspect33(canvas:HTMLCanvasElement,w:R.World,handles:readonly number[]){
 const parked:number[]=(canvas as any).__p33ParkedHandles?.()??[];
 const inventory={movable:0,kinematic:0,kinematicStill:0,sleeping:0,dynamic:0,activeIsland:0};
 w.forEachRigidBody(b=>{
   if(!b.isFixed())inventory.movable++;
   if(b.isKinematic()){inventory.kinematic++;if(!b.isMoving())inventory.kinematicStill++;}
   if(b.isDynamic())inventory.dynamic++;
   if(b.isSleeping())inventory.sleeping++;
 });
 w.forEachActiveRigidBody(()=>{inventory.activeIsland++});
 const state=w.serializationPipeline.serializeAll(w.gravity,w.integrationParameters,w.islands,w.broadPhase,
   w.narrowPhase,w.bodies,w.colliders,w.impulseJoints,w.multibodyJoints);
 const v=R.World.restoreSnapshot(state);
 try{
  if(v.bodies.len()!==w.bodies.len()||v.colliders.len()!==w.colliders.len()||v.timestep!==w.timestep)
   throw Error("Native copy mismatch");
  const bodies=parked.map(h=>v.getRigidBody(h)).filter(b=>b?.isKinematic()&&!b.isMoving());
  const toggle=(on:boolean)=>{for(const h of handles)v.colliders.raw.coSetEnabled(h,on)};
  const run=()=>v.physicsPipeline.step(v.gravity,v.integrationParameters,v.islands,v.broadPhase,
    v.narrowPhase,v.bodies,v.colliders,v.impulseJoints,v.multibodyJoints,v.ccdSolver);
  function batch(mode:string){
   const pairs=mode==="pair"||mode==="recheck",samples:number[]=[],writes:number[]=[];
   toggle(mode==="full");
   for(let i=-4;i<20;i++){
    const a=performance.now();if(pairs)toggle(false);const b=performance.now();
    run();
    const c=performance.now();if(pairs)toggle(true);
    if(i>=0){samples.push(c-b);writes.push(b-a+performance.now()-c)}
   }
   return {mode,samples,writes};
  }
  const measurements=[batch("pair"),batch("hold"),batch("full"),batch("recheck")];
  for(const b of bodies)b.setBodyType(R.RigidBodyType.Fixed,false);
  measurements.push(batch("parkedFixed"));
  return {scope:"Post-exit disposable copy, solver-only, no inputs or game clocks. No FPS estimate.",
    inventory,stored:v.colliders.len(),cold:handles.length,parked:parked.length,quiet:bodies.length,measurements};
 }finally{v.free()}
}