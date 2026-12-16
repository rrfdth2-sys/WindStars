// Isolated Web fixture. Uses the native engine types and actual mechanical
// meshes/colliders, never the official map, Forge route, application save,
// or a fabricated production transfer.
import * as T from "three";
import R from "@dimforge/rapier3d-compat";
import {mountM02LoadedLiftDevice} from "../src/cartography/m02-loaded-lift-device";
import {railSteels} from "../src/cartography/rail-volume";
import {Physics,initPhysics} from "../src/physics";

await initPhysics();
const phys=new Physics(),world=phys.world;world.timestep=1/60;
const scene=new T.Scene();scene.background=new T.Color(0xa5ccd6);
const stage=new T.Group();scene.add(stage);
const render=new T.WebGLRenderer({antialias:false});render.setSize(720,385);document.body.append(render.domElement);
scene.add(new T.HemisphereLight(0xa9d1d2,0x684530,2));
const sun=new T.DirectionalLight(0xffe6b8,2);sun.position.set(4,29,10);scene.add(sun);
const camera=new T.PerspectiveCamera(55,720/385,.05,150);
function mesh(s:[number,number,number],p:[number,number,number],color:number){
 const m=new T.Mesh(new T.BoxGeometry(...s),new T.MeshLambertMaterial({color}));m.position.set(...p);stage.add(m);return m;
}
mesh([11,.8,9],[0,-.76,0],0x536353);
const wide=new URLSearchParams(location.search).get("profile")==="wide";
const c={id:"separate-proof",measuredRiseM:wide?19.73:20.58,deckLengthM:wide?5.55:4.6,deckWidthM:2.5,
 sweptHeadroomM:2.8,maxSpeedMps:1.2,accelerationMps2:.65,emergencyDecelMps2:1.05};
const device=mountM02LoadedLiftDevice(stage,world,c,{center:[0,0,0],forward:[1,0,0],
 low:{position:[-c.deckLengthM/2,0,0],tangent:[1,0,0],gaugeM:1.06},
 high:{position:[c.deckLengthM/2,c.measuredRiseM,0],tangent:[1,0,0],gaugeM:1.06}});
const approachHeads=[[],[]] as [R.Collider[],R.Collider[]];
const len=4;
for(const [i,s] of [-1,1].entries()){
  const y=i?c.measuredRiseM:0,x=s*(c.deckLengthM/2+len/2);
  const base=mesh([len,.22,1.94],[x,y-.11,0],0x80613c);
  phys.box(x,base.position.y,0,len,.22,1.94);
  for(const z of [-.53,.53])for(const p of railSteels){
    mesh([len,p.height,p.width],[x,y+p.y,z],p.color);
    const r=phys.box(x,y+p.y,z,len,p.height,p.width);
    if(Math.abs(p.height-.032)<1e-6)approachHeads[i].push(r);
  }
}
function fixedEnds(i:number){return approachHeads[i].map(c=>{
  const p=c.translation();return [p.x+(i===0?1:-1)*len/2,p.y+.016,p.z];
});}
const ports=()=>{
  const span=c.deckLengthM*.5,y1=c.measuredRiseM;
  return [0,1].map(i=>fixedEnds(i).length===2&&fixedEnds(i).every(([x,y,z])=>
    Math.abs(x-(i===0?-span:span))<.002&&Math.abs(y-(i===0?0:y1)-.206)<.002&&Math.abs(Math.abs(z)-.53)<.002
  )) as [boolean,boolean];
};
function gap(){
  return [0,1].map(i=>(device.railEnds(i===0?"low":"high").map(([x,y,z])=>{
    const a=fixedEnds(i).find(p=>Math.abs(p[2]-z)<.002);
    return a?Math.hypot(a[0]-x,a[1]-y,a[2]-z):Infinity;
  })));
}
const car=mesh([2.4,.64,1.24],[0,.72,0],0xb78347),rider=mesh([.46,.94,.37],[-.21,1.49,0],0xe7dfbd);
for(const x of [-.78,.78])for(const z of [-.53,.53]){
 const wheel=new T.Mesh(new T.CylinderGeometry(.16,.16,.1,10),new T.MeshLambertMaterial({color:0x464d50}));
 wheel.rotation.x=Math.PI/2;wheel.position.set(x,-.356,z);car.add(wheel);
}
const cart=world.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(0,.72,0));
const cartHull=world.createCollider(R.ColliderDesc.cuboid(1.2,.32,.62),cart);
const passenger=phys.body;passenger.setTranslation({x:-.21,y:1.49,z:0},true);
const actor=phys.capsule;
world.step();
let tick=0,power=true,maxDelta=0,maxFollow=0;
const say=document.querySelector("output")!;
function action(s:"low"|"high"){document.body.dataset.accepted=String(device.request(s,"wagon-with-passenger",tick));}
document.querySelector<HTMLButtonElement>("#up")!.onclick=()=>action("high");
document.querySelector<HTMLButtonElement>("#down")!.onclick=()=>action("low");
document.querySelector<HTMLButtonElement>("#cut")!.onclick=()=>{power=false;};
function frame(){
 for(let j=0;j<8;j++){
   const v=device.step(1/60,{tick:++tick,power,authority:true,physicalPortReady:ports(),
     cart:{id:"wagon-with-passenger",fullyOnDeck:true,riderOnCart:true,brakeHeld:true,vx:0,colliders:[cartHull,actor]}});
   // This proof fixture uses a single world.step(), and does not run a
   // route integrator while the loaded platform owns the cart and rider.
   const [x,y,z]=device.datum();
   cart.setNextKinematicTranslation({x,y:y+.72,z});passenger.setNextKinematicTranslation({x:x-.21,y:y+1.49,z});
   world.step();
   maxDelta=Math.max(maxDelta,Math.abs(v.dy));
   maxFollow=Math.max(maxFollow,Math.abs(cart.translation().y-y-.72),Math.abs(passenger.translation().y-y-1.49));
 }
 const v=device.view(),h=device.datum()[1];car.position.y=cart.translation().y;rider.position.y=passenger.translation().y;
 camera.position.set(7,Math.max(7,h+4.0),8.6);camera.lookAt(0,h+.9,0);
 render.render(scene,camera);
 document.body.dataset.sample=JSON.stringify({phase:v.phase,side:v.side,y:h,v:v.v,open:v.traction?.landing??null,
   maxDelta,maxFollow,tick,gapM:gap(),mechanics:device.fixtures(),assembly:device.assembly()});
 say.value=v.phase+" · "+h.toFixed(3)+" m";requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
