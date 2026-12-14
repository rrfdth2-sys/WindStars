import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createSim} from './sim.ts';
const c=JSON.parse(readFileSync(new URL('../m01p-flat-proxy-roundtrip-a.json',import.meta.url)));
const envelope={hardEndS:7.55,maxPositiveAccel:2.5,minEmergencyDecel:2.8,minServiceDecel:2.3,stopReserveM:.025};
const detent=(d)=>({gearPosition:d,turnoutPosition:0,gearDetent:true,turnoutDetent:true});
function session(){
 const a=createSim(structuredClone(c.a),{physicalEdgeId:'m01p-flat-proxy',envelope,roundTrip:{returnHardEndS:2.50}});
 let tick=0,s=2.55;
 function call({at=s,dir=1,v=0,det=dir,hasRequest=false,offset=1,issued=false,ok=true,support=true}={}){
  const proof={tick,s:at,velocityMps:v*dir,horizontalSpeedMps:Math.abs(v),angularSpeedRadS:0,supported:support,detentSource:'measured-native-commissioning',actual:detent(det)};
  if(hasRequest)proof.request='return-to-start';
  if(issued)proof.handshake={observedTick:tick-offset,direction:-1,turnout:'main',s:at,velocityMps:0,settledTicks:12,detentTicks:3,actual:{...detent(-1),gearDetent:ok}};
  const q=a.physicalFeedback({schema:"windstars.m01.feedback.v1",tick:tick++,edgeId:"m01p-flat-proxy",dir,s:at,speed:v,stopped:v<=.001,fault:null},proof);
  s=at;
  return q;
 }
 function outward(at=7.46845) {
  let q=call();
  while(s<at){
   assert(q.moveGrantM>0,q.stopReason);
   const next=Math.min(at,s+Math.min(.004,q.moveGrantM));
   q=call({at:next,v:.3});
  }
  return q;
 }
 return {a,call,outward,where:()=>s};
}
test('station proof AND native mechanism witness are prerequisites; zero-grant atomic transition',()=>{
 const x=session();x.outward();
 for(let i=0;i<11;i++){
  const hold=x.call({det:-1,hasRequest:true,issued:true});assert.equal(hold.direction,1);assert.equal(hold.targetSpeedMps,0);
 }
 const stale=x.call({det:-1,hasRequest:true,issued:true,offset:2});assert.equal(stale.direction,1);
 const noDetent=x.call({det:-1,hasRequest:true,issued:true,ok:false});assert.equal(noDetent.direction,1);
 const noRequest=x.call({det:-1,issued:true});assert.equal(noRequest.direction,1);
 const s=x.where(), sw=x.call({det:-1,hasRequest:true,issued:true});
 assert.equal(sw.phase,'transition');assert.equal(sw.direction,-1);assert.equal(sw.moveGrantM,0);
 assert.equal(sw.targetSpeedMps,0);assert.equal(x.a.cart.s,s);assert.equal(x.a.cart.facing,1);
 const first=x.call({dir:-1});
 assert.equal(first.phase,'returning');assert.equal(first.direction,-1);assert(first.moveGrantM>0);
 assert.equal(x.a.cart.s,s);assert.equal(x.a.cart.facing,-1);
});
test('signed independent return bounds + 12 observed arrival ticks end without rearm',()=>{
 const x=session();x.outward();
 for(let i=0;i<11;i++)x.call({det:-1});
 const swap=x.call({det:-1,hasRequest:true,issued:true});assert.equal(swap.phase,'transition');
 let q=x.call({dir:-1});
 const destination=2.58;
 while(x.where()>destination){
  assert(q.moveGrantM>0,q.stopReason);
  const s=Math.max(destination,x.where()-Math.min(.004,q.moveGrantM));
  q=x.call({at:s,dir:-1,v:.3});
  assert.equal(q.direction,-1);
  assert(q.moveGrantM<=s-2.50+1e-9);
 }
 for(let i=0;i<11;i++)assert.equal(x.call({dir:-1}).phase,'returning');
 assert.equal(x.call({dir:-1}).phase,'returned');assert.equal(x.call({dir:-1}).moveGrantM,0);
});
test('no reverse while moving, while lacking support, or when tiny transition leaks pose',()=>{
 const m=session();m.outward();
 const moving=m.call({v:.3,det:-1,hasRequest:true,issued:true});
 assert.equal(moving.stopReason,'direction-detent-lost');assert.equal(moving.moveGrantM,0);
 const s=session();s.outward();assert.equal(s.call({support:false}).stopReason,'invalid-roundtrip-witness');
 const x=session();x.outward();for(let i=0;i<11;i++)x.call({det:-1});
 assert.equal(x.call({det:-1,hasRequest:true,issued:true}).phase,'transition');
 assert.equal(x.call({dir:-1,at:x.where()+.00001}).stopReason,'incoherent-motion');
 assert.equal(x.call({dir:-1}).stopReason,'fault-latched');
});
test('reverse short braking alone may not exceed explicit distance; independent of forward remaining range',()=>{
 const x=session();x.outward();for(let i=0;i<11;i++)x.call({det:-1});
 assert.equal(x.call({det:-1,hasRequest:true,issued:true}).phase,'transition');
 let q=x.call({dir:-1});
 // Feed the acknowledged legal deltas toward the final envelope; position is not commanded.
 while(x.where()>2.5801)q=x.call({at:Math.max(2.5801,x.where()-Math.min(.004,q.moveGrantM)),dir:-1,v:.3});
 const at=x.where();
 const forced=x.call({at:at-Math.min(.004,q.moveGrantM),dir:-1,v:1.2});
 assert.equal(forced.stopReason,'insufficient-stopping-authority');
 assert(forced.emergencyStopReserveM>forced.authorityRemainingM);
 assert.equal(forced.brakeMps2,3.2);
 assert(forced.moveGrantM<=forced.authorityRemainingM);
});
