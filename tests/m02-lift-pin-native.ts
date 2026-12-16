// Native Rapier proof of shared mechanism phase ordering, not the world rail
// integration: fixed exact 19.73m geometry and a seated physical load.
import * as T from "three";
import R from "@dimforge/rapier3d-compat";
import {mountM02LoadedLiftDevice} from "../src/cartography/m02-loaded-lift-device";
import type {LoadedLiftLanding} from "../src/cartography/rail-lift";
type Event = {side:LoadedLiftLanding;phase:string;tick:number;modelDeltaM:number;physicalDeltaM:number;
  yBefore:number;yAfter:number;pinBefore:readonly number[];pinAfter:readonly number[];
  pinAligned:readonly boolean[];gateOpen:readonly boolean[];traction:LoadedLiftLanding|null};
export async function proof(){
 await R.init();
 const stage=new T.Group(),world=new R.World({x:0,y:-9.81,z:0});
 const dt=1/60,rise=19.73,deckLength=5.55,deckWidth=2.5;
 world.timestep=dt;
 const c={id:"A-exact-timing",measuredRiseM:rise,deckLengthM:deckLength,deckWidthM:deckWidth,
  sweptHeadroomM:2.8,maxSpeedMps:1.2,accelerationMps2:.65,emergencyDecelMps2:1.05};
 const device=mountM02LoadedLiftDevice(stage,world,c,{center:[0,0,0],forward:[1,0,0],
  low:{position:[-deckLength/2,0,0],tangent:[1,0,0],gaugeM:1.06},
  high:{position:[deckLength/2,rise,0],tangent:[1,0,0],gaugeM:1.06}});
 const wagon=world.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(0,.72,0));
 const wagonShell=world.createCollider(R.ColliderDesc.cuboid(1.2,.32,.62),wagon);
 const person=world.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(-.21,1.49,0));
 const rider=world.createCollider(R.ColliderDesc.capsule(.40,.29),person);
 world.step();let tick=0;
 const movingPin:Event[]=[],finish:Event[]=[],firstActualPin:Event[]=[],dock:Event[]=[];
 const step=(side:LoadedLiftLanding)=>{
  const before=device.datum()[1],p0=device.fixtures(),cartId="same-wagon-and-rider";
  const state=device.step(dt,{tick:++tick,power:true,authority:true,physicalPortReady:[true,true],
   cart:{id:cartId,fullyOnDeck:true,riderOnCart:true,brakeHeld:true,vx:0,colliders:[wagonShell,rider]}});
  const [x,y,z]=device.datum();
  wagon.setNextKinematicTranslation({x,y:y+.72,z});person.setNextKinematicTranslation({x:x-.21,y:y+1.49,z});world.step();
  const after=device.fixtures();
  const row:Event={side,phase:state.phase,tick,modelDeltaM:state.dy,physicalDeltaM:y-before,yBefore:before,yAfter:y,
   pinBefore:p0.boltExtensionM,pinAfter:after.boltExtensionM,pinAligned:after.berthLock,
   gateOpen:after.gateOpen,traction:state.traction?.landing??null};
  if(Math.abs(state.dy)>1e-9&&!after.allBoltsClear)movingPin.push(row);
  if(state.phase==="landing"&&Math.abs(state.dy)>1e-9)finish.push(row);
  if(!p0.boltExtensionM.some(z=>z>.004)&&after.boltExtensionM.some(z=>z>.004)&&state.phase==="landing")firstActualPin.push(row);
  return row;
 };
 step("low");
 for(const side of ["high","low"] as const){
  if(!device.request(side,"same-wagon-and-rider",tick))throw Error("native loaded request failed");
  let ok=false;
  for(let i=0;i<2300;i++){
   const v=step(side);
   if(v.phase==="fault")throw Error("fixture fault "+JSON.stringify(v));
   if(v.traction===side){dock.push(v);ok=true;break;}
  }
  if(!ok)throw Error("did not reach actual aligned/locked landing");
 }
 return {source:"actual Rapier (works offline) + loaded physical platform and same kinematic load, exact 19.73m / 5.55m field dimensions",
  worldSteps:tick,movingPin,finish,firstActualPin,dock};
}
