// Offline DOM fixture. Use the actual coach panel, passenger phases, camera, Three geometry
// and the unchanged main.ts input block. Supply stationary desk/physics answers and count commands.
// No renderer, save data, physics step, vehicle motion, asset files or production boot are involved.
import * as T from "three";
import R from "@dimforge/rapier3d-compat";
import {mountCoachService} from "./src/cartography/m02-coach-service.local";
import {createM02PassengerPreview} from "./src/cartography/m02-passenger-preview";
import {SURFACE_PASSENGER_PROFILE as profile} from "./src/cartography/m02-vehicle-profile";
import {gain, StandardPad} from "./src/controls";
const V=T.Vector3,yes=()=>true,no=()=>false,noop=()=>{},frame={position:[0,0,0],tangent:[1,0,0]};
const el=id=>document.getElementById(id),canvas=el("world");
const visual=createM02PassengerPreview(undefined,true);
visual.pose(1.98,0,x=>({...frame,position:[x,0,0]}),1);
const bench=visual.root.getObjectByName("rear-left.bench"),floor=visual.root.getObjectByName("coach.floor");
const stand=[bench.position.x+.59,floor.position.y+floor.scale.y/2+.015,0];
const seat={stand,surface:[bench.position.x+.065,bench.position.y+bench.scale.y/2,bench.position.z],
  benchSupported:true,standSupported:true,torsoClear:true,standingClear:true};
const center=new V(0,profile.railHeadAboveFrameM+(profile.cells[1].bottomAboveRailM+profile.cells[1].topAboveRailM)/2,0);
const collider=handle=>({handle,isValid:yes,isSensor:no,isEnabled:yes});
let capsule=true,open=false,arrived=false;
const actor={...collider(5),isEnabled:()=>capsule,setEnabled:on=>capsule=on};
const body={...collider(2),translation:()=>center,rotation:()=>new T.Quaternion(),isFixed:yes,bodyType:()=>R.RigidBodyType.Fixed};
const phys={capsule:actor,grounded:true,world:{getCollider:h=>h===5?actor:null,castShape:()=>null}};
const calls=[],keys=new Set(),events=[],hostKeys=[];
const game={time:0,p:new V(...stand),prev:new V(...stand),v:new V(),queue:[],hold:-1,action:"idle",chargeStage:0,
  press:code=>calls.push(code),resetFootActions:noop};
const stock={group:[collider(1),body],c:[collider(3),collider(4)],stationary:true};
const rig={tick:0,prepareFixed(){this.tick++},travel:{passenger:stock,mine:{c:[{translation:()=>new V(20,0,0)}]}},
  passengerVisual:visual,receiverBuffer:collider(10),points:{donor:null,east:{pin:collider(11)}},
  feedback:()=>({pin:"through"}),coachCabinFooting:()=>open,coachBenchReadback:()=>open?seat:null,
  sealedCoachRider:()=>null,get openBoardingRole(){return open?"passenger":null},
  openBoarding:()=>{open=true;return {c:collider(6),edge:new V(0,.77,2),sill:new V(0,.77,.88)}}};
const platform={id:"platform",zone:"platform",facing:1};
const site={deck:{rail:frame,side:1,center:[1.98,.77,2]},contract:{vehicles:{passenger:"coach",mine:"mine"},berths:{passenger:[platform]}}};
const train={cart:{view:()=>({s:0,v:0,arm:"brake"})},current:()=>arrived?platform:{zone:"surface"},target:()=>null,
  evidence:{totalM:0},point:()=>frame,coachEastState:()=>null};
const desk={state:()=>({phase:"idle"}),startEmptyPassengerArrival:yes,
  step:()=>{arrived=true;return {kind:"yard-complete",direction:"empty-passenger-arrive"}},
  snapshot:()=>({shaft:{authorisedVehicle:null},vehicles:{passenger:{planted:true}},points:{east:{valid:true,runningHeadProved:true,pin:"through"}},obstacle:{}})};
const host={game,phys,canvas,busy:no,uiAvailable:yes,save:noop,toast:noop,
  seatedPhysics:noop,releasePhysics:()=>actor.setEnabled(true),clearFootInput:()=>{releaseControls();game.resetFootActions()}};
const coach=mountCoachService(host,site,rig,{passenger:train},yes,{authorisedVehicle:null},desk);
const rail={busy:coach.busy,keyEvent:no};
const start=noop,hide=noop,showMap=noop,settings=noop,photo=noop;
const androidPreviewScope=undefined,dialog={open:false},hypot=Math.hypot,clamp=T.MathUtils.clamp;
let onkeydown,onkeyup,onblur,stickX=0,stickY=0,yaw=0,pitch=0,up=false,down=false,distance=6.25,lens=false;
/* ORIGINAL_MAIN_INPUT */
window.onkeydown=onkeydown;window.onkeyup=onkeyup;window.onblur=onblur;
const label=n=>n?.dataset?.yard||n?.id||n?.tagName;
for(const type of ["pointerdown","click","keydown","keyup"])document.addEventListener(type,e=>{
  events.push({type,target:label(e.target),code:e.code,detail:e.detail,repeat:e.repeat,trusted:e.isTrusted,
    x:e.clientX,y:e.clientY,pointer:e.pointerType});
},true);
for(const type of ["keydown","keyup"])window.addEventListener(type,e=>{
  hostKeys.push([type,e.code,e.defaultPrevented]);
});
const camera=new T.PerspectiveCamera(53,16/9,.1,500);
function sample(n=1){
  for(let i=0;i<n;i++)coach.tick(1/60);
  camera.rotation.set(-.115,0,0,"YXZ");
  const active=coach.cabinCamera.follow(camera);
  const view=el("m02-unified-yard-controls").querySelector('[data-yard="vista"]');
  const state=JSON.parse(canvas.dataset.m02Coach);
  return {seat:state.seat.phase,phase:state.phase,focus:label(document.activeElement),held:[...keys],up,
    active,outside:active&&camera.layers.isEnabled(1),button:view&&!view.hidden?view.textContent:null,
    pressed:view?.getAttribute("aria-pressed"),calls:calls.splice(0),events:events.splice(0),hostKeys:hostKeys.splice(0)};
}
function gamepad(){
  const device={connected:true,mapping:"standard",index:0,axes:[0,0,0,0],buttons:[{pressed:false}]};
  Object.defineProperty(navigator,"getGamepads",{configurable:true,value:()=>[device]});
  try{
    for(const p of [false,true,true,false]){device.buttons[0].pressed=p;pad.sample(rail.busy(),false)}
  }finally{delete navigator.getGamepads}
}
window.probe={sample,gamepad};
