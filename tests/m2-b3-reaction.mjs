// DEV-only contact metrology. Run after, never before, the safety/drive
// fixtures. A load check that disagrees with raw events must stay visible.
import {makeRig} from "./m2-native-rig.mjs";
import {oneAssembly} from "./m2-b3-assembly.mjs";

const check=(v,why)=>{if(!v)throw Error("M2_WITNESS_"+why)};
const round=v=>+v.toFixed(8);

function atRest(host,models,scene,deepSolve){
 const {R}=host,substeps=6;
 const a=makeRig(host,models,scene,{layout:oneAssembly,substeps,pitch:true,steer:true,roll:true,
     localFrame:true,fillet:.006,sprung:true,deepSolve,critical:true,auditApron:true});
 const tr=a.assembly;
 const q=new R.EventQueue(true);
 try{
   const carried=[a.hull,a.load,...a.treads,...a.flanges],cart=new Set(carried.map(c=>c.handle));
   for(const c of carried){
     c.setActiveEvents(R.ActiveEvents.CONTACT_FORCE_EVENTS);
     c.setContactForceEventThreshold(0);
   }
   const bodies=[a.body,...a.bogies];
   const momentum=()=>bodies.reduce((s,b)=>s+b.mass()*b.linvel().y,0);
   const h=a.w.timestep,g=-a.w.gravity.y,mass=a.combinedMass();
   check(Math.abs(h*substeps-host.step)<1e-8&&mass===280,"HOST_DRIFT");
   const cycle=k=>{tr.drive(k);a.w.step(q)};
   for(let i=0;i<50;i++)for(let k=0;k<substeps;k++)cycle(k);
   // Do not rely on auto-drain: the 0.17.3 collector retained warm-up
   // forces even with autoDrain=true. Explicitly delimit the measurement.
   q.drainContactForceEvents(()=>{});q.clear();
   const start=a.sample();
   const before=momentum(),loaded=[0,0,0,0];
   let eventsY=0,contactsY=0,incident=0;
   const pairs={};
   for(let i=0;i<20;i++)for(let k=0;k<substeps;k++){
     cycle(k);
     q.drainContactForceEvents(e=>{
       const first=cart.has(e.collider1()),second=cart.has(e.collider2());
       if(first===second)return;
       const track=first?e.collider2():e.collider1();
       const role=a.steelNames.get(track);
       if(!role){incident++;return}
       const reaction=e.totalForce().y*(second?1:-1)*h;
       eventsY+=reaction;
       pairs[role]=(pairs[role]??0)+reaction;
     });
     for(const [j,c] of a.treads.entries()){
       let upward=0;
       a.w.contactPairsWith(c,b=>{
         if(!a.steelNames.has(b.handle))return;
         a.w.contactPair(c,b,(man,flip)=>{
           const y=man.normal().y*(flip?1:-1);
           for(let z=0;z<man.numContacts();z++)upward+=y*man.contactImpulse(z);
         });
       });
       contactsY+=upward;
       if(upward>0)loaded[j]++;
     }
   }
   const after=momentum(),gravity=mass*g*20*substeps*h;
   const expected=gravity+after-before,end=a.sample();
   check(tr.sensors().locked==="main"&&tr.sameSet()&&!tr.state().trip,"MECHANISM");
   check(Math.abs(end.s-start.s)<.001&&end.speed<.001,"DRIFT");
   check(!incident&&loaded.every(v=>v===20*substeps),"OTHER_SUPPORT");
   // Equality of two API readouts is not evidence of physical calibration.
   check(Math.abs(eventsY-contactsY)<.01,"RAW_CHANNEL_MISMATCH");
   return {massKg:mass,clockHz:60,substeps,ticks:20,warmupTicks:50,
      solver:a.w.numSolverIterations,extra:a.body.additionalSolverIterations(),pgs:a.w.numInternalPgsIterations,
      gravityNs:round(gravity),deltaPyNs:round(after-before),expectedNs:round(expected),
      eventNs:round(eventsY),manifoldNs:round(contactsY),relativeError:round((contactsY-expected)/expected),
      loaded,incident,pairs};
 }finally{q.free();a.free()}
}
export function reactionWitness(host,models,scene){
 return {schema:"m2.reaction.witness.v1",scope:"stationary, no traction, approach only",
   policy:"Record both raw APIs; never rescale reactions or grant production acceptance from them.",
   cases:[false,true].map(deep=>atRest(host,models,scene,deep)),quantitativeAdmission:"HOLD"};
}
