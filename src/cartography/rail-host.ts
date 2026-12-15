// Shared host for the isolated playtest and standalone Android QA entry.
// Rail poses come only from route arc length; Rapier observes clearance and
// bounds the walking capsule. There is no rail rigid body or rail world.step.
import R from "@dimforge/rapier3d-compat";
import * as T from "three";
import { Physics, step } from "../physics";
import { MotionSample } from "../animation/motion";
import { holdIntent,createHoldDriver } from "./rail-hold";
import { createServiceWalkway,type Landing } from "./rail-walkway";
import { railFrame,railSteels,mountRailCut,wheelCenterM,bogieOffsets,type FrameSample } from "./rail-volume";
import { createRailView } from "./rail-camera";
import { bindRailStick } from "./rail-stick";
import { mountJunctionIndication } from "./rail-signal";
import {createTerminalRailCart,table,terminalLine} from "./rail-terminal";
import {mountRailTerminal} from "./rail-terminal-view";
import {ridgeNetwork} from "./rail-network-recipe";
import {createRailNetworkCart,type Destination} from "./rail-network";
import {mountNetworkDevices} from "./rail-network-view";
import {makeNetworkMap} from "./rail-network-map";
import { createRailCart, railCartPreset, type RailOrder } from "./rail-cart";
import { compileRailLine, railLineReceipt, type RailBranch, type RailLine, type RailSpec, type RailVec } from "./rail-line";
import type { Character } from "../character";
import lineSpec from "../../studio/examples/m01-gameplay-line.json";

const V=T.Vector3, Q=T.Quaternion;
const up=new V(0,1,0), identity=new Q();
const qa6Line=compileRailLine(lineSpec as unknown as RailSpec);
type Host={scene:T.Scene; renderer:T.WebGLRenderer; camera:T.PerspectiveCamera; hero:Character};
const palette={steel:0xb8ced5, dark:0x394c55, copper:0xd7a35a,timber:0x71564a, stone:0x556470, soil:0x35464b};
function cover(hero:Character) {
  const saved:[T.Object3D,T.Quaternion,T.Vector3][]=[];
  const angle=(n:string,x:number,y=0,z=0)=>{
    const b=hero.bone(n);saved.push([b,b.quaternion.clone(),b.scale.clone()]);b.rotation.set(x,y,z);
  };
  return {
    restore(){for(const [b,q,s] of saved){b.quaternion.copy(q);b.scale.copy(s);}saved.length=0;},
    sit(weight=1){
      angle("pelvis",0);angle("chest",-.14);angle("tail",-1.02,-.21);angle("tips",-.65,.08);
      angle("hem",.055);hero.bone("hem").scale.y=.34;
      for(const side of [-1,1]){
        angle("thigh"+side,1.52,0,side*.055);angle("calf"+side,-1.43);angle("foot"+side,-.09);
        angle("ribbon"+side,-1.03,0,side*.06);angle("arm"+side,.63,0,side*.13);angle("fore"+side,.83);
      }
      for(const [b,q,scale] of saved){b.quaternion.slerp(q,1-weight);b.scale.lerp(scale,1-weight);}
    }
  };
}

export async function prepare({scene,renderer,camera,hero}:Host, qa?: {version:string;restart:()=>void;freeDrive?:boolean;threeD?:boolean;freeCamera?:boolean;analogWalk?:boolean;junctionSignal?:boolean;terminalPreview?:boolean;networkPreview?:boolean;switchPreview?:()=>void}) {
  const networkMode=qa?.networkPreview===true,terminalMode=qa?.terminalPreview===true,
    directed=terminalMode||networkMode,line=networkMode?ridgeNetwork.representative:terminalMode?terminalLine:qa6Line,meta=railLineReceipt(line);
  const railExtras=networkMode?Object.values(ridgeNetwork.paths):[];
  const omitRail=(id:string)=>networkMode?ridgeNetwork.hidden.has(id):terminalMode&&table.portIDs.includes(id);
  const simple=qa?.freeDrive===true, dimensional=qa?.threeD===true, freer=qa?.freeCamera===true, analog=qa?.analogWalk===true, signalPreview=qa?.junctionSignal===true;
  if(freer)hero.root.traverse(o=>{if(o instanceof T.Mesh||o instanceof T.Line||o instanceof T.Sprite)o.layers.set(1);});
  const pose=(sample:FrameSample)=>railFrame(dimensional?sample:{...sample,bankRad:0});
  for(const child of scene.children)child.visible=child===hero.root;
  scene.background=new T.Color(0x263540);
  scene.fog=new T.FogExp2(0x263540,dimensional?.026:.032);
  const root=new T.Group(), light=new T.DirectionalLight(0xffe9cc,2.1);
  light.position.set(-12,16,9);
  scene.add(root,light,new T.HemisphereLight(0xc2e1f9,0x836856,2.35));
  const physics=new Physics(), world=physics.world, viewSolids=new Set<R.Collider>(), footGround=new Set<R.Collider>();
  const boxGeom=new T.BoxGeometry(1,1,1);
  const mat=(c:number)=>new T.MeshLambertMaterial({color:c});
  function box(parent:T.Group, c:number, size:[number,number,number], p:InstanceType<typeof V>,q=identity){
    const mesh=new T.Mesh(boxGeom,mat(c));mesh.scale.set(...size);mesh.position.copy(p);mesh.quaternion.copy(q);parent.add(mesh);return mesh;
  }
  type Part={size:RailVec; p:InstanceType<typeof V>; q:InstanceType<typeof Q>};
  const instances=new Map<number,Part[]>();
  function queue(color:number,size:RailVec,p:InstanceType<typeof V>,q=identity) {
    const all=instances.get(color)??[];all.push({size,p,q});instances.set(color,all);
  }
  function beam(color:number,a:InstanceType<typeof V>,b:InstanceType<typeof V>,h:number,w:number,normal=up){
    const d=b.clone().sub(a), len=d.length(), f=d.normalize(),right=f.clone().cross(normal).normalize();
    const q=new Q().setFromRotationMatrix(new T.Matrix4().makeBasis(f,right.clone().cross(f),right));
    queue(color,[len+.006,h,w],a.clone().lerp(b,.5),q);
  }
  if(dimensional){
    for(const [i,part] of mountRailCut(line,root,freer,railExtras).entries()){
      const collider=world.createCollider(R.ColliderDesc.trimesh(part.vertices,part.indices,R.TriMeshFlags.FIX_INTERNAL_EDGES));
      viewSolids.add(collider);
      if(i===0)footGround.add(collider); // only the gravel terrain, not arbitrary rocks
    }
  }else queue(palette.soil,[88,.40,56],new V(26,141.41,11));
  if(freer){
    // A visible field abutment by the boarding platform is a real scene
    // obstacle; its renderer and shape share the same bounds.
    const hp=pose(line.routes.main.at(line.homeM));
    const wall=hp.p.clone().addScaledVector(hp.right,4.5).addScaledVector(up,1.58);
    box(root,0x526063,[2.13,3.94,.81],wall,hp.q);
    viewSolids.add(physics.box(wall.x,wall.y,wall.z,2.13,3.94,.81,Math.atan2(-hp.f.z,hp.f.x)));
  }
  const anchor=pose(line.routes.main.at(0)).p.y;
  // Both paths use the same analytic edge placements and rail offsets.
  const dimAfter=(frame:ReturnType<typeof pose>)=>dimensional?frame.u:up;
  const painted=new Set<string>();
  for(const route of [...Object.values(line.routes),...railExtras]){
    for(const edge of route.edges){
      if(painted.has(edge.id)||omitRail(edge.id))continue;painted.add(edge.id);
      const segs=Math.ceil(edge.lengthM/(dimensional?.37:.49));
      for(let j=0;j<segs;j++){
        const a=pose(edge.at(j*edge.lengthM/segs)),b=pose(edge.at((j+1)*edge.lengthM/segs));
        for(const side of [-1,1]){
          const x=side*line.gaugeM/2;
          if(dimensional)for(const profile of railSteels){
            const normal=a.u.clone().add(b.u).normalize();
            beam(profile.color,a.p.clone().addScaledVector(a.right,x).addScaledVector(a.u,profile.y),
              b.p.clone().addScaledVector(b.right,x).addScaledVector(b.u,profile.y),profile.height,profile.width,normal);
          }else beam(palette.steel,a.p.clone().addScaledVector(a.right,x).addScaledVector(up,.166),
            b.p.clone().addScaledVector(b.right,x).addScaledVector(up,.166),.074,.068);
        }
        const u=dimensional?a.u.clone().add(b.u).normalize():up;
        beam(palette.stone,a.p.clone().addScaledVector(dimAfter(a),-.16),b.p.clone().addScaledVector(dimAfter(b),-.16),.31,1.83,u);
        if(dimensional)beam(0x4c5552,a.p.clone().addScaledVector(a.u,-.28),b.p.clone().addScaledVector(b.u,-.28),.18,2.10,u);
      }
      for(let s=.22;s<edge.lengthM;s+=.62){
        const a=pose(edge.at(s));
        const timber=dimensional&&Math.floor(s/.62)%2?0x7c6152:palette.timber;
        queue(timber,[.24,.102,1.72],a.p.clone().addScaledVector(dimAfter(a),.055),a.q);
        if(dimensional)for(const side of [-1,1]){
          const plate=a.p.clone().addScaledVector(a.right,side*line.gaugeM/2).addScaledVector(a.u,.107);
          queue(0x3e5155,[.17,.028,.22],plate.clone(),a.q);
          for(const x of [-.054,.054])
            queue(0x948b70,[.036,.026,.036],plate.clone().addScaledVector(a.f,x).addScaledVector(a.right,side*.078),a.q);
        }
      }
      for(let s=1.3;s<edge.lengthM;s+=2.65){
        const a=pose(edge.at(s)), base=anchor-.39, top=a.p.y-.15;
        const h=top-base;
        if(h>.13){
          for(const side of [-1,1]) {
            const point=a.p.clone().addScaledVector(a.right,side*.58);point.y=base+h/2;
            queue(palette.dark,[.32,h,.31],point);
            queue(palette.stone,[.49,.1,.49],point.clone().setY(base+.05));
          }
          queue(palette.timber,[.40,.14,1.62],a.p.clone().setY(top),a.q);
        }
      }
    }
  }

  const solid=new Map<number,string>();
  const dockByKey=new Map<string,{point:InstanceType<typeof V>;f:InstanceType<typeof V>;yaw:number;collider:R.Collider}>();
  for(const station of ["home","main","siding"] as const){
    if(directed&&station==="main")continue;
    const r=station==="home"?line.routes.main:line.routes[station];
    const s=station==="home"?line.homeM:r.berthM;
    const {p,f,right,q}=pose(r.at(s));
    const ground=p.clone().addScaledVector(right,2.02).addScaledVector(up,.50);
    const yaw=Math.atan2(-f.z,f.x);
    if(!simple)queue(palette.timber,[4.5,.18,1.16],ground.clone().addScaledVector(up,-.09),q);
    if(!simple)for(const x of [-1.75,-.55,.55,1.75]){
      const pos=ground.clone().addScaledVector(f,x);
      queue(palette.dark,[.34,pos.y-(anchor-.35),.87],pos.clone().setY((pos.y+anchor-.35)/2));
    }
    queue(palette.copper,[.40,.022,.74],ground.clone().addScaledVector(up,.012),q);
    const collider=physics.box(ground.x,ground.y-.09,ground.z,4.5,.18,1.16,yaw);
    dockByKey.set(station,{point:ground,f,yaw,collider});
    const bumper=pose(r.at(station==="home"?0:r.lengthM));
    queue(palette.dark,[.22,.78,1.34],bumper.p.clone().addScaledVector(up,.41),bumper.q);
    queue(0xa84f35,[.25,.16,1.43],bumper.p.clone().addScaledVector(up,.75),bumper.q);
    const bumperShape=physics.box(bumper.p.x,bumper.p.y+.41,bumper.p.z,.22,.78,1.34,
      Math.atan2(-bumper.f.z,bumper.f.x));
    solid.set(bumperShape.handle,line.id+"."+station+".buffer");
  }
  const pivot=pose(line.routes.main.at(line.switchM));
  const signal=new T.Group();signal.position.copy(pivot.p).addScaledVector(pivot.right,simple?-2.94:-1.72);root.add(signal);
  box(signal,palette.dark,[.24,1.66,.24],new V(0,.83,0));
  box(signal,palette.timber,[.58,.39,.34],new V(0,1.60,0));
  const green=new T.MeshBasicMaterial({color:0x2e9d71});
  const directionArrow=new T.Mesh(new T.ConeGeometry(.17,.52,4),green);
  directionArrow.position.set(0,1.65,.19);signal.add(directionArrow);
  const lever=box(signal,palette.copper,[.063,.61,.063],new V(.19,.64,.20));
  const junctionSignal=signalPreview?mountJunctionIndication(line,root,(p,size,yaw)=>
    viewSolids.add(physics.box(p.x,p.y,p.z,...size,yaw))):null;
  if(junctionSignal||directed)signal.visible=false;
  const terminalView=terminalMode?mountRailTerminal(root,(p,r,h)=>
    viewSolids.add(physics.disc(p.x,p.y,p.z,r,h*.5))):null;
  const networkView=networkMode?mountNetworkDevices(ridgeNetwork,root,(p,r,h)=>
    viewSolids.add(physics.disc(p.x,p.y,p.z,r,h*.5)),(p,size,yaw,hard)=>{
      const c=physics.box(p.x,p.y,p.z,...size,yaw);viewSolids.add(c);
      if(hard)solid.set(c.handle,"network.visible.mechanical.gate."+c.handle);
      return c;
    }):null;
  for(const [color,rows] of instances){
    const n=new T.InstancedMesh(boxGeom,mat(color),rows.length),mx=new T.Matrix4();
    for(const [i,m] of rows.entries())n.setMatrixAt(i,mx.compose(m.p,m.q,new V(...m.size)));
    n.computeBoundingSphere();root.add(n);
  }
  const cartObj=new T.Group();root.add(cartObj);
  box(cartObj,palette.dark,[2.40,.14,1.15],new V(0,.44,0));
  box(cartObj,0x966040,[2.24,.19,1.19],new V(0,.57,0));
  function cylinder(parent:T.Group,r:number,h:number,color:number,p:InstanceType<typeof V>,zAxis=false){
    const wheel=new T.Mesh(new T.CylinderGeometry(r,r,h,dimensional?18:12),mat(color));
    wheel.position.copy(p);
    if(zAxis)wheel.rotation.x=Math.PI/2;
    parent.add(wheel);
    return wheel;
  }
  const bogies=new Map<number,T.Group>();
  if(freer)for(const at of bogieOffsets){
    const g=new T.Group();g.position.x=at;cartObj.add(g);bogies.set(at,g);
  }
  if(dimensional){
    // A lowered ladder-frame, visible axles and bearing boxes. Drawn from
    // the chassis, not four independent physical wheels.
    for(const z of [-.39,.39])box(cartObj,0x40515a,[2.25,.155,.10],new V(0,.423,z));
    for(const x of bogieOffsets){
      const g=bogies.get(x)??cartObj, lx=freer?0:x;
      cylinder(g,.042,1.30,0x9aabaf,new V(lx,freer?wheelCenterM:.365,0),true);
      for(const z of [-.40,.40])box(g,0x78868a,[.27,.15,.18],new V(lx,.403,z));
    }
    for(const x of [-1.115,1.115]){
      box(cartObj,0x55646b,[.20,.14,1.25],new V(x,.473,0));
      box(cartObj,0x464f54,[.22,.095,.33],new V(x*1.11,.47,0));
      cylinder(cartObj,.09,.075,0x7c8a8b,new V(x*1.16,.473,0),true).rotation.set(0,0,Math.PI/2);
      for(const z of [-.25,.25])box(cartObj,0xc0a67d,[.045,.041,.045],new V(x*1.10,.51,z));
    }
    for(const i of [-2,-1,0,1,2]){
      box(cartObj,i%2===0?0x7a4f31:0x915f3d,[2.00,.038,.186],new V(0,.686,i*.186));
    }
    for(const side of [-1,1])for(const x of [-.84,.84]){
      // Inboard bevel with plank seams, metal corner straps and rivet caps.
      const stiff=box(cartObj,0x485a61,[.065,.46,.070],new V(x,.80,side*.622));
      stiff.rotation.x=side*-.10;
      const shoulder=box(cartObj,0xad794c,[.69,.114,.080],new V(x,.923,side*.593));
      shoulder.rotation.x=side*-.16;
      for(const y of [.70,.90]) {
        box(cartObj,0xaca088,[.037,.037,.037],new V(x,y,side*.662));
      }
    }
  }
  for(const side of [-1,1]){
    if(simple){
      for(const x of [-.84,.84]){
        box(cartObj,0x9a664a,[.70,.44,.09],new V(x,.78,side*.57));
        box(cartObj,palette.copper,[.70,.06,.11],new V(x,1.01,side*.57));
      }
      box(cartObj,palette.dark,[.72,.09,.25],new V(-.12,.50,side*.70));
    }else{
      box(cartObj,0x9a664a,[2.38,.44,.09],new V(0,.78,side*.57));
      box(cartObj,palette.copper,[2.40,.06,.11],new V(0,1.01,side*.57));
    }
    box(cartObj,0x76554a,[.09,.38,1.14],new V(side*1.13,.76,0));
  }
  box(cartObj,palette.timber,[.39,.098,1.01],new V(-.18,.83,0));
  if(analog){
    // Fixed physical nose and tail; reverse never rotates the chassis or beam.
    box(cartObj,0xd5b179,[.086,.12,.75],new V(1.196,.66,0));
    const lamp=(x:number,y:number,z:number,color:number,r:number)=>{
      cylinder(cartObj,r+.025,.086,0x26353b,new V(x,y,z)).rotation.z=Math.PI/2;
      const face=new T.Mesh(new T.CircleGeometry(r,16),new T.MeshBasicMaterial({color}));
      face.position.set(x+(x>0?.046:-.046),y,z);
      face.rotation.y=(x>0?1:-1)*Math.PI/2;cartObj.add(face);
    };
    lamp(1.213,.90,0,0xffe0a4,.125);
    lamp(-1.206,.81,-.34,0xdb4141,.057);lamp(-1.206,.81,.34,0xdb4141,.057);
    box(cartObj,0x34434a,[.25,.082,.18],new V(-1.245,.51,0));
    const eyelet=new T.Mesh(new T.TorusGeometry(.077,.017,8,14),mat(0xadb2ab));
    eyelet.position.set(-1.39,.51,0);eyelet.rotation.x=Math.PI/2;cartObj.add(eyelet);
    const beam=new T.SpotLight(0xffd79d,23,11.5,.43,.68,1.55);
    beam.position.set(1.263,.90,0);beam.target.position.set(9.6,-.26,0);
    cartObj.add(beam,beam.target); // local light, no shadow pass
  }
  const rims:T.Group[]=[];
  for(const x of bogieOffsets)for(const z of [-line.gaugeM/2,line.gaugeM/2]){
    const g=bogies.get(x)??cartObj;
    const spin=new T.Group();spin.position.set(freer?0:x,freer?wheelCenterM:.363,z);g.add(spin);rims.push(spin);
    cylinder(spin,.16,.117,palette.dark,new V(),true);
    if(dimensional){
      for(const side of [-1,1]){
        cylinder(spin,.156,.024,0x809298,new V(0,0,side*.057),true);
        cylinder(spin,.114,.026,0x41545c,new V(0,0,side*.075),true);
        cylinder(spin,.052,.042,0xa6b3af,new V(0,0,side*.084),true);
        for(let i=0;i<4;i++){
          const r=i*Math.PI/2;
          const spoke=box(spin,palette.steel,[.08,.022,.022],new V(Math.cos(r)*.077,Math.sin(r)*.077,side*.088));
          spoke.rotation.z=r;
        }
      }
    }else{
      box(spin,palette.steel,[.23,.03,.126],new V());
      box(spin,palette.steel,[.03,.23,.126],new V());
    }
  }
  // Padded C4 envelope (2.40 m hull plus seated player's original sweep).
  const shape=new R.Cuboid(1.70,networkMode?1.025:1.12,1.145), probeCentre=new V(0,networkMode?1.23:1.34,0);
  const filters=(c:R.Collider)=>solid.has(c.handle)&&c.isEnabled()&&!c.isSensor();
  const walkway=simple?createServiceWalkway(line,root,world,(c,size,p)=>{
    box(root,c,[...size],p);
    if(freer)viewSolids.add(physics.box(p.x,p.y,p.z,...size));
  },filters,freer,analog,omitRail,railExtras):null;
  if(analog){
    // Wider boarding apron at the starter track. Same visible surface and
    // collider, joined to the walk strip, not a virtual movement plane.
    const position=new V(3.4,142.5-.10-.009,3.38);
    const size:[number,number,number]=[5.5,.20,1.46];
    box(root,0x745c49,size,position);
    const collider=physics.box(position.x,position.y,position.z,...size);
    footGround.add(collider);viewSolids.add(collider);
    for(const x of [1.1,3.4,5.7]){
      const pos=new V(x,142.001,3.7);
      box(root,palette.dark,[.25,.78,.31],pos);
      viewSolids.add(physics.box(pos.x,pos.y,pos.z,.25,.78,.31));
    }
  }
  const walkCart=analog?physics.box(-100,142,-100,2.49,.70,1.36):null;
  const walkSolid=(c:R.Collider)=>footGround.has(c)||viewSolids.has(c)||!!walkway?.surfaces.has(c)||filters(c)||c===walkCart;
  const orbit=freer?createRailView(renderer.domElement,camera,world,c=>
    viewSolids.has(c)||!!walkway?.surfaces.has(c)||filters(c)):null;
  let casts=0,hits=0, obstacle:{c:R.Collider;m:T.Mesh<T.BoxGeometry,T.MeshLambertMaterial>}|null=null;
  function hazard(branch:RailBranch|null) {
    if(obstacle){
      solid.delete(obstacle.c.handle);world.removeCollider(obstacle.c,false);root.remove(obstacle.m);
      obstacle.m.material.dispose();obstacle=null;
    }
    if(branch){
      const p=pose(line.routes[branch].at(line.switchM+6));
      const centre=p.p.addScaledVector(up,.62);
      const c=physics.box(centre.x,centre.y,centre.z,.58,1.24,1.64,Math.atan2(-p.f.z,p.f.x));
      solid.set(c.handle,"trial.rail.fallen-timber");
      obstacle={c,m:box(root,0x9c6038,[.58,1.24,1.64],centre,p.q)};
    }
    world.updateSceneQueries();
  }
  function trackProbe(from:number,to:number,branch:RailBranch,run=line.routes[branch]){
    if(!solid.size)return {freeM:Math.abs(to-from),blockerId:null};
    const r=run,d=Math.abs(to-from), n=Math.max(1,Math.ceil(d/.25));
    let a=pose(r.at(from));
    const centred=(p:ReturnType<typeof pose>)=>probeCentre.clone().applyQuaternion(p.q).add(p.p);
    for(let i=1;i<=n;i++){
      const b=pose(r.at(from+(to-from)*i/n));
      const p0=centred(a),p1=centred(b);
      casts++;
      const hit=world.castShape(p0,a.q,p1.clone().sub(p0),shape,.022,1,true,
          undefined,undefined,undefined,undefined,filters);
      if(hit){hits++;return {freeM:d*(i-1+T.MathUtils.clamp(hit.time_of_impact,0,1))/n,
        blockerId:solid.get(hit.collider.handle)??"rail.unknown"};}
      const q1=world.intersectionWithShape(p1,b.q,shape,undefined,undefined,undefined,undefined,filters);
      if(q1){hits++;return {freeM:d*(i-1)/n,blockerId:solid.get(q1.handle)??"rail.unknown"};}
      a=b;
    }
    return {freeM:d,blockerId:null};
  }
  const terminal=terminalMode?createTerminalRailCart(trackProbe):null;
  const network=networkMode?createRailNetworkCart((a,b,run)=>trackProbe(a,b,run.branch,run)):null;
  const vehicle=network??terminal??createRailCart(line,trackProbe,{explicitChoice:simple});

  let mounted=false,station="home",offset=-1.33,walkVelocity=0,why="",boardCount=0,exitCount=0;
  let held="", t=0,lastV=0,brakeNudge=0,cameraBank=0;
  const intent=holdIntent(),driver=createHoldDriver(vehicle);
  let walkS=line.homeM-1.33,walkBranch:RailBranch="main",walkSide:1|-1=1;
  const foot=new V(),oldFoot=new V(), walkKeys=new Set<string>(), transferSeconds=.42;
  let walkYaw=-Math.PI/2,grounded=true;
  const wish=new V(),relative=new V(),movement=new V(),footF=new V(),footRight=new V();
  const down=new V(0,-1,0),walkClearance=new R.Capsule(.535,.275),walkRate=2.55;
  function stepFoot(dx:T.Vector3){
    physics.body.setTranslation(foot.clone().addScaledVector(up,.89),false);
    world.propagateModifiedBodyPositionsToColliders();world.updateSceneQueries();
    physics.controller.computeColliderMovement(physics.capsule,dx.clone().addScaledVector(up,-.03),
      undefined,undefined,walkSolid);
    const m=physics.controller.computedMovement();
    if(Math.hypot(m.x,m.z)<1e-5)return false;
    const next=foot.clone().add(new V(m.x,0,m.z)),top=next.clone().addScaledVector(up,.25);
    const supported=(c:R.Collider)=>footGround.has(c)||!!walkway?.surfaces.has(c);
    const hit=world.castRayAndGetNormal(new R.Ray(top,down),.48,true,undefined,undefined,undefined,undefined,supported);
    if(!hit||hit.normal.y<.70)return false;
    next.y=top.y-hit.timeOfImpact+.015;
    if(Math.abs(next.y-foot.y)>.24)return false;
    if(world.intersectionWithShape(next.clone().addScaledVector(up,.895),identity,walkClearance,
      undefined,undefined,undefined,undefined,walkSolid))return false;
    foot.copy(next);return true;
  }
  let transfer:{onto:boolean,spot:Landing,time:number}|null=null,exitPending=false,exitDwell=0;
  const walkPoint=()=>{if(simple)return foot.clone();const d=dockByKey.get(station)!;return d.point.clone().addScaledVector(d.f,offset);};
  function moveRider(spot:Landing,onto:boolean){
    intent.clear();stick?.clear();walkKeys.clear();driver.park();transfer={onto,spot,time:0};
  }

  const eventLog:{tick:number;op:string;accepted:boolean;reason:string}[]=[];
  const cameraFocus=new V(),viewPosition=new V(),actorMotion=new MotionSample();
  const overlay=cover(hero);
  let lastDraw:{[key:string]:unknown}|null=null;
  const standFree=(at:InstanceType<typeof V>,dock:R.Collider)=> {
    const origin=at.clone().addScaledVector(up,.35);
    const support=world.castRay(new R.Ray(origin,new V(0,-1,0)),.46,true,undefined,undefined,
      undefined,undefined,c=>c===dock);
    return !!support&&!world.intersectionWithShape(at.clone().addScaledVector(up, .90),identity,
      new R.Capsule(.53,.27),undefined,undefined,undefined,undefined,filters);
  };
  const boardingSpot=(state:ReturnType<typeof vehicle.view>)=>{
    if(!walkway||state.v!==0)return null;
    const opposite=walkSide===1?-1:1;
    const reference=network?vehicle.at(1):undefined;
    if(network?.onDeck())return null;
    const candidates=[walkway.landing(state.branch,state.s,walkSide,reference),
      ...(analog?[walkway.landing(state.branch,state.s,opposite,reference)]:[])];
    const p=walkPoint();
    return candidates.find((s):s is Landing=>!!s&&
      p.distanceTo(s.at)<=(analog?.66:.57)&&walkway.clearPath(s))??null;
  };
  function order(op:string){
    const before=vehicle.view();
    why="";
    if(transfer)return;
    if(network&&op.startsWith("net:")){
      network.cancel();intent.clear();driver.park();network.operate(op.slice(4),mounted);return;
    }
    if(network&&op.startsWith("dest:")){
      intent.clear();
      if(op==="dest:cancel"){network.cancel();driver.park();}
      else network.destination(op.slice(5) as Destination,mounted);
      return;
    }
    if(op==="turntable"&&terminal){
      if(!mounted){why="先上车，再驶入转盘";return;}
      if(!terminal.rotate()){why="矿车先停稳在转盘中心";return;}
      intent.clear();driver.park();return;
    }
    if(walkway&&op==="board"){
      if(mounted)return;
      const spot=boardingSpot(before);
      if(before.v!==0)why="等矿车完全停稳再上车";
      else if(!spot)why="走到车旁的安全步道，再点上车";
      else{walkSide=spot.side;mounted=true;boardCount++;moveRider(spot,true);}
      return;
    }
    if(walkway&&op==="exit"){
      if(!mounted||exitPending)return;
      network?.cancel();
      if(terminal?.onDeck()||network?.onDeck()){why="机械平台上不能下车，驶离后再找步道";return;}
      intent.clear();driver.park();exitPending=true;exitDwell=0;return;
    }
    if(op==="board"){
      if(mounted)why="已在车上";
      else if(!before.parked || before.station!==station || Math.abs(offset)>.38)why="请走到金色站标，等矿车制动停稳";
      else if(!standFree(walkPoint(),dockByKey.get(station)!.collider))why="上车净空不足";
      else{mounted=true;boardCount++;}
    }else if(op==="exit"){
      const dock=before.station?dockByKey.get(before.station):undefined;
      if(!mounted||!before.parked||!dock)why="只能在站内制动停稳后下车";
      else if(!standFree(dock.point,dock.collider))why="下车净空不足";
      else{mounted=false;station=before.station!;offset=0;exitCount++;}
    }else if(mounted){
      if(op==="switch")op=before.branch==="main"?"siding":"main";
      if(simple&&(op==="main"||op==="siding")&&!before.switchContext)return;
      if(!vehicle.input(op as RailOrder))why=vehicle.view().denied;
    }
    eventLog.push({op,accepted:!why,reason:why,tick:before.tick});
    if(eventLog.length>128)eventLog.shift();
  }
  const labels:Record<string,string>=simple?
    {...(analog?{}:{left:"◀左",right:"右▶"}),board:"上车",forward:"前进",backward:directed?"制动":"后退",exit:"下车",
      ...(networkMode?{}:terminalMode?{turntable:"转盘调头"}:{main:"主线",siding:"支线"})}:{left:"◀左",right:"右▶",board:"上车",power:"牵引",coast:"滑行",brake:"制动",
    reverse:"换向",switch:"道岔",exit:"下车",emergency:"急停"};
  const ui=document.createElement("section");ui.id="rail-game";
  ui.innerHTML='<style>body #hud,html body:not(.hidden) #touch,body #touch,body #camera,body #toast{display:none!important}#world{pointer-events:none}#rail-game{position:fixed;inset:0;z-index:10;display:flex;flex-flow:column;justify-content:space-between;padding:10px;pointer-events:none;color:#fff6e0;font:650 clamp(12px,1.7vw,17px)/1.4 system-ui}#rail-game header,#rail-game footer{display:flex;gap:6px;justify-content:space-between;align-items:flex-start}#rail-game footer{justify-content:center;flex-wrap:wrap}#rail-game button,#rail-game output{pointer-events:auto;touch-action:none;background:#143047ee;border:1px solid #afc3b4;border-radius:11px;color:inherit;min-height:44px;min-width:47px;padding:7px 9px;font:inherit;user-select:none}#rail-game button{white-space:nowrap;width:auto;height:auto;line-height:1.16}#rail-game .rail-choice{display:flex;gap:6px;margin-right:auto;pointer-events:auto}#rail-game .rail-choice[hidden]{display:none}#rail-game [aria-disabled="true"]{border-color:#f7bd55}#rail-game [data-rail=forward],#rail-game [data-rail=backward]{min-width:82px;min-height:49px}#rail-game .view-actions{display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end}#rail-game .view-actions button[hidden]{display:none}#rail-game output{white-space:pre-line;max-width:70vw}#rail-game button[hidden]{display:none}#rail-game button[data-on="true"]{background:#215944}#rail-game .rail-stick{position:absolute;bottom:max(15px,env(safe-area-inset-bottom));left:max(20px,env(safe-area-inset-left));width:clamp(82px,12vw,110px);aspect-ratio:1;border:1px solid #e4f2ecdc;border-radius:50%;background:#182e3b85;display:grid;place-items:center;pointer-events:auto;touch-action:none;user-select:none}#rail-game .rail-stick[hidden]{display:none}#rail-game .rail-stick i{display:block;width:40%;aspect-ratio:1;background:#e7f6f4af;box-shadow:0 0 6px #1118;border-radius:50%;pointer-events:none}#rail-game.analog footer{justify-content:flex-end;align-self:flex-end;margin:0 6px max(5px,env(safe-area-inset-bottom)) 0}#rail-game.analog[data-rail-seated=true] footer{align-self:center;justify-content:center;margin:0 0 max(6px,env(safe-area-inset-bottom)) 0}#rail-game .terminal-action{position:absolute;bottom:calc(72px + env(safe-area-inset-bottom));left:50%;transform:translateX(-50%);pointer-events:none;display:flex;gap:7px;white-space:nowrap}#rail-game .network-menu{position:absolute;right:max(12px,env(safe-area-inset-right));top:63px;display:grid;gap:6px;pointer-events:none}#rail-game .network-menu[hidden]{display:none}#rail-game .network-chart{position:absolute;top:62px;left:50%;transform:translateX(-50%);padding:5px;background:#102631e9;border:1px solid #879f91;max-width:70vw;width:435px;border-radius:10px;pointer-events:none}#rail-game .network-chart[hidden]{display:none}#rail-game .network-chart canvas{width:100%;height:auto;display:block}#rail-game .network-chart small{display:block;text-align:center;font-size:10px;color:#e5edec}#rail-game [data-rail=network-map]{position:absolute;top:102px;left:max(10px,env(safe-area-inset-left))}#rail-game button[data-rail="emergency"]{background:#8f3b39}@media(max-width:520px){#rail-game footer{max-width:410px;margin:0 auto}#rail-game button{padding:5px 7px}}</style><header><output></output><div class="rail-choice" hidden></div><div class="view-actions"><button data-rail="view" hidden>第一人称</button><button data-rail="view-reset" hidden title="重置视角" aria-label="重置视角">↺</button><button data-rail="network-auto" hidden>自动</button><button data-rail="other-sample" hidden>岔口线</button><button data-rail="leave">退出试验</button></div></header><div class="terminal-action"></div><div class="network-menu" hidden></div><button data-rail="network-map" hidden>线路图</button><footer></footer>';
  document.body.append(ui);
  const stickControl=analog?document.createElement("div"):null;
  const stick=stickControl?bindRailStick((()=>{
    ui.classList.add("analog");stickControl.className="rail-stick";stickControl.setAttribute("role","group");
    stickControl.setAttribute("aria-label","移动摇杆");stickControl.dataset.rail="joystick";
    stickControl.innerHTML="<i></i>";ui.append(stickControl);return stickControl;
  })()):null;
  const networkBar=ui.querySelector<HTMLElement>(".terminal-action")!,menu=ui.querySelector<HTMLElement>(".network-menu")!;
  let networkButtonSignature="";
  const atlasDock=network?makeNetworkMap(ui):null;
  const mapKey=ui.querySelector<HTMLButtonElement>('button[data-rail="network-map"]')!;
  if(atlasDock)mapKey.hidden=false;
  const autoMenu=ui.querySelector<HTMLButtonElement>('button[data-rail="network-auto"]')!;
  const output=ui.querySelector("output")!, choiceUI=ui.querySelector<HTMLDivElement>(".rail-choice")!,
    buttons=new Map<string,HTMLButtonElement>();
  function activate(button:HTMLButtonElement,action:()=>void){
    if(!analog){button.onclick=action;return;}
    // The click synthesized after a look drag can be suppressed by mobile
    // browsers. Give a tap its own pointer-up action, and keep keyboard activation.
    let owner:number|null=null;
    button.onpointerdown=e=>{
      if(owner!==null||button.disabled||button.hidden||e.button!==0)return;
      owner=e.pointerId;button.setPointerCapture(owner);e.preventDefault();
    };
    button.onpointerup=e=>{
      if(owner!==e.pointerId)return;
      owner=null;
      const p=button.getBoundingClientRect();
      if(!button.hidden&&!button.disabled&&e.clientX>=p.left-5&&e.clientX<=p.right+5&&
        e.clientY>=p.top-5&&e.clientY<=p.bottom+5)action();
    };
    button.onlostpointercapture=button.onpointercancel=e=>{if(e.pointerId===owner)owner=null;};
    button.onclick=e=>{if(e.detail===0&&!button.hidden&&!button.disabled)action();};
  }
  function holdPointer(button:HTMLButtonElement,id:string){
    const sign=id==="left"||id==="backward"?-1:1,isDriving=id==="forward"||id==="backward";
    const token=(n:number)=>"p:"+n;
    button.onpointerdown=e=>{
      if(exitPending||transfer||isDriving!==mounted||e.button!==0||
        terminal&&["rotating","latching","fault"].includes(terminal.mechanism().stage))return;
      if(network){network.cancel();why="";if(["rotaryBusy","liftBusy","fault"].includes(network.state().phase))return;}
      e.preventDefault();button.setPointerCapture(e.pointerId);
      why="";intent.press(token(e.pointerId),sign);
    };
    const release=(e:PointerEvent)=>intent.release(token(e.pointerId));
    button.onpointerup=button.onpointercancel=button.onlostpointercapture=release;
    button.onpointermove=e=>{
      if(!button.hasPointerCapture(e.pointerId))return;
      const b=button.getBoundingClientRect();
      if(e.clientX<b.left-9||e.clientX>b.right+9||e.clientY<b.top-9||e.clientY>b.bottom+9)release(e);
    };
  }
  for(const [id,label] of Object.entries(labels)){
    const button=document.createElement("button");
    button.dataset.rail=id;button.textContent=(id==="main"||id==="siding")&&junctionSignal?
      junctionSignal.routes[id].label:label;
    (id==="main"||id==="siding"?choiceUI:id==="turntable"?ui.querySelector(".terminal-action")!:ui.querySelector("footer")!).append(button);buttons.set(id,button);
    if(simple&&["left","right","forward","backward"].includes(id))holdPointer(button,id);
    else if(id==="left"||id==="right"){
      button.onpointerdown=e=>{button.setPointerCapture(e.pointerId);held=id;};
      button.onpointerup=button.onpointercancel=button.onlostpointercapture=()=>{if(held===id)held="";};
    }else activate(button,()=>order(id));
  }
  const leave=ui.querySelector<HTMLButtonElement>('button[data-rail="leave"]')!;
  if(qa)leave.textContent="回到起点";
  activate(leave,qa?.restart??(()=>location.replace("/")));
  const otherSample=ui.querySelector<HTMLButtonElement>('button[data-rail="other-sample"]')!;
  if(qa?.switchPreview){otherSample.hidden=false;otherSample.textContent=networkMode?"岔口线":terminalMode?"环线":"折返线";
    activate(otherSample,qa.switchPreview);
  }
  if(network){
    activate(mapKey,()=>atlasDock?.toggle());
    activate(autoMenu,()=>{menu.hidden=!menu.hidden;});
    for(const [id,label] of [["arrival","归谷站"],["ridge","观景高台"],["junction","岔口驿站"],["cancel","退出自动"]]){
      const b=document.createElement("button");b.textContent=label;b.dataset.rail="auto-"+id;
      activate(b,()=>{menu.hidden=true;order("dest:"+id);});menu.append(b);
    }
  }
  const viewToggle=ui.querySelector<HTMLButtonElement>('button[data-rail="view"]')!;
  const viewReset=ui.querySelector<HTMLButtonElement>('button[data-rail="view-reset"]')!;
  if(orbit){
    viewToggle.hidden=viewReset.hidden=false;
    activate(viewToggle,()=>orbit.toggle());
    activate(viewReset,()=>orbit.reset());
  }
  const keymap:Record<string,string>=simple?
    {KeyA:"left",KeyD:"right",KeyF:"board",KeyX:"exit",ArrowRight:"forward",ArrowLeft:"backward"}:{KeyA:"left",KeyD:"right",KeyF:"board",KeyX:"exit",KeyW:"power",KeyN:"coast",
    KeyB:"brake",KeyR:"reverse",KeyT:"switch",Space:"emergency"};
  addEventListener("keydown",e=>{
    if(analog&&["KeyW","KeyA","KeyS","KeyD"].includes(e.code)){
      e.preventDefault();e.stopImmediatePropagation();
      if(!mounted&&!transfer&&!e.repeat)walkKeys.add(e.code);
      return;
    }
    const key=keymap[e.code];
    if(!key)return;
    e.preventDefault();e.stopImmediatePropagation();
    if(simple&&["left","right","forward","backward"].includes(key)){
      if(!e.repeat&&!exitPending&&!transfer&&(["forward","backward"].includes(key)===mounted)){
        network?.cancel();
        if(!network||!["rotaryBusy","liftBusy","fault"].includes(network.state().phase))
          intent.press("k:"+e.code,key==="left"||key==="backward"?-1:1);
      }
    }else if(key==="left"||key==="right")held=key;
    else if(!e.repeat)order(key);
  },true);
  addEventListener("keyup",e=>{walkKeys.delete(e.code);if(simple)intent.release("k:"+e.code);else if(keymap[e.code]===held)held="";},true);
  const focusLoss=()=>{held="";network?.cancel();walkKeys.clear();stick?.clear();orbit?.stopDrag();if(simple){intent.clear();driver.park();}else if(mounted)order("brake");};
  addEventListener("blur",focusLoss);document.addEventListener("visibilitychange",()=>{if(document.hidden)focusLoss();});
  if(walkway){
    world.updateSceneQueries();
    const ground=walkway.landing(walkBranch,walkS,walkSide);
    if(!ground)throw Error("rail: no safe spawn footing");
    foot.copy(ground.at);oldFoot.copy(foot);
  }
  physics.body.setTranslation(walkPoint().addScaledVector(up,.89),true);
  world.propagateModifiedBodyPositionsToColliders();world.updateSceneQueries();
  camera.fov=49;camera.updateProjectionMatrix();

  return {active:true,
    ...(import.meta.env.DEV?{inspect(){
      const state=vehicle.view();
      return {...state,position:vehicle.at(1).position,meta,mounted,offset,boardCount,exitCount,why,
        casts,hits,stepDt:step,events:eventLog.slice(),draw:lastDraw};
    },testBlocker:hazard}:{}),
    step(){
    const before=walkPoint();
    oldFoot.copy(foot);
    if(transfer){
      transfer.time+=step;
      if(transfer.time>=transferSeconds){
        if(!transfer.onto){
          mounted=false;exitCount++;walkS=transfer.spot.s;walkBranch=transfer.spot.branch;
          walkSide=transfer.spot.side;foot.copy(transfer.spot.at);oldFoot.copy(foot);
        }
        transfer=null;
      }
    }
    if(analog&&walkway&&!mounted){
      const axes=stick?.axes()??{x:0,y:0};
      const sign=(a:string,b:string)=>Number(walkKeys.has(a))-Number(walkKeys.has(b));
      const x=axes.x+sign("KeyD","KeyA"),y=axes.y+sign("KeyW","KeyS");
      footF.copy(orbit!.gaze()).setY(0).normalize();
      footRight.crossVectors(footF,up).normalize();
      wish.copy(footF).multiplyScalar(y).addScaledVector(footRight,x).clampLength(0,1).multiplyScalar(step*walkRate);
      if(wish.lengthSq()>1e-9){
        const last=pose(vehicle.at(1));
        if(walkCart){
          walkCart.setTranslation(last.p.clone().addScaledVector(last.u,.78));walkCart.setRotation(last.q);
        }
        stepFoot(wish);
      }
      movement.subVectors(foot,oldFoot);
      walkVelocity=Math.hypot(movement.x,movement.z)/step;
      if(walkVelocity>.04){
        const desiredYaw=Math.atan2(-movement.x,-movement.z),d=desiredYaw-walkYaw;
        walkYaw+=Math.atan2(Math.sin(d),Math.cos(d))*(1-Math.exp(-step*18));
      }
      grounded=true; // stepFoot refuses steps lacking actual terrain/deck support.
    }else if(walkway&&!mounted){
      const at=Math.max(.45,Math.min(line.routes[walkBranch].lengthM-.45,walkS+intent.sign()*step*2.15));
      const point=at!==walkS?walkway.landing(walkBranch,at,walkSide):null;
      walkVelocity=0;
      if(point){
        physics.body.setTranslation(before.clone().addScaledVector(up,.89),false);
        world.propagateModifiedBodyPositionsToColliders();world.updateSceneQueries();
        const delta=point.at.clone().sub(before);
        physics.controller.computeColliderMovement(physics.capsule,delta,
          undefined,undefined,c=>walkway.surfaces.has(c)||filters(c));
        if(new V().copy(physics.controller.computedMovement()).distanceTo(delta)<.019){
          walkVelocity=(at-walkS)/step;walkS=at;foot.copy(point.at);
        }
      }
    }else if(!mounted){
      const dock=dockByKey.get(station)!;
      const aim=T.MathUtils.clamp(offset+(Number(held==="right")-Number(held==="left"))*step*2.15,-1.65,1.65);
      physics.body.setTranslation(before.clone().addScaledVector(up,.89),false);
      world.propagateModifiedBodyPositionsToColliders();world.updateSceneQueries();
      physics.controller.computeColliderMovement(physics.capsule,
        dock.f.clone().multiplyScalar(aim-offset),undefined,undefined,c=>c===dock.collider||filters(c));
      offset+=dock.f.dot(physics.controller.computedMovement());
      walkVelocity=(offset-(before.clone().sub(dock.point).dot(dock.f)))/step;
    }
    if(simple){
      const state=vehicle.view();
      const switching=junctionSignal?.indicator.step(state.choice?state.branch:null,step);
      const deck=terminal?.mechanism(),autoDrive=network?.updateAuto(mounted);
      if(deck&&!deck.locked)intent.clear();
      if(transfer||exitPending||switching||deck&&!deck.locked||directed&&intent.sign()===-1||autoDrive==="hold")vehicle.input("brake");
      else driver.apply(mounted?(autoDrive==="drive"?1:intent.sign()):0,step);
    }
    if(network)network.step(step,mounted);else vehicle.step(step);
    if(exitPending&&(terminal?.onDeck()||network?.onDeck())){
      exitPending=false;exitDwell=0;why="转盘上不能下车，驶离后再找步道";
    }
    if(exitPending&&walkway){
      const v=vehicle.view();
      exitDwell=v.v===0?exitDwell+step:0;
      if(exitDwell>=.15){
        const reference=network?vehicle.at(1):undefined;
        const options=[walkway.landing(v.branch,v.s,walkSide,reference),walkway.landing(v.branch,v.s,walkSide===1?-1:1,reference)];
        const spot=options.find((p):p is Landing=>p!==null&&walkway.clearPath(p));
        if(spot)moveRider(spot,false);
        else why="两侧没有安全落脚点，已停稳";
        exitPending=false;exitDwell=0;
      }
    }
    const after=vehicle.view();
    brakeNudge=T.MathUtils.damp(brakeNudge,T.MathUtils.clamp((lastV-after.v)/step*.012,-.04,.04),9,step);
    lastV=after.v;
    const facing=analog?walkYaw:dockByKey.get(station)!.yaw;
    actorMotion.observe(step,mounted?new V():relative.subVectors(walkPoint(),before),facing,Math.abs(walkVelocity)>.015&&!mounted?"walk":"idle",
      !mounted,0,0);
  },draw(dt:number,alpha:number){
    t+=dt;
    const state=vehicle.view(), p=pose(vehicle.at(alpha));
    const turntable=terminal?.mechanism(),net=network?.state(alpha);
    if(net&&networkView){
      const device=networkView.draw(net);
      const c=renderer.domElement.dataset;
      c.networkPhase=net.phase;c.networkLeg=net.id;c.networkTarget=net.target??"";c.networkArrived=net.arrived??"";
      c.networkPlan=net.plan.join(",");c.networkBed=(device.yaw*180/Math.PI).toFixed(5);
      c.networkBedPort=net.hub.aligned;c.networkBedLock=String(net.hub.locked);
      c.networkGatePorts=device.ports.join(",");c.networkBedGap=device.gapM.toFixed(6);
      c.networkOrdinal=String(net.hub.ordinal);c.networkTurn=String(net.hub.turnSign);
      c.networkBedHeld=String(net.hub.held);c.networkPortRole=net.hub.alignedRole;
      c.networkPortLabel=ridgeNetwork.hub.map.get(net.hub.aligned)?.label??"";
      c.networkSigns=Object.values(device.signs).map(x=>x.title+":"+x.status).join("|");
      c.networkForkArrow=device.fork.display;c.networkForkStatus=device.fork.status;
      c.networkLiftAssembly=[device.assembly.join,device.assembly.jaw,device.assembly.gap].map(x=>x.toFixed(7)).join(",");
      camera.updateMatrixWorld();
      c.networkForkScreen=new V(device.fork.distances.x,device.fork.distances.y+2.03,device.fork.distances.z)
        .project(camera).toArray().map(x=>x.toFixed(4)).join(",");
      c.networkPortSigns=Object.entries(device.signs).map(([k,x])=>k+":"+x.status).join("|");
      c.networkLift=net.lift.phase;c.networkLiftY=device.liftY.toFixed(6);c.networkCircuits=net.cycles.bypass+","+net.cycles.ridge;
      c.networkEdge=vehicle.at(alpha).edgeId;
      c.networkCar=p.p.toArray().map(x=>x.toFixed(6)).join(",");
      c.networkOnDevice=String(network!.onDeck());
      world.updateSceneQueries();atlasDock?.draw(net,p.p.toArray(),p.f.toArray(),dt);
    }
    if(turntable&&terminalView){
      const drawHeading=turntable.locked?turntable.heading:Math.atan2(p.f.z,p.f.x);
      const tableYaw=terminalView.draw(drawHeading,turntable.stage,turntable.locked);
      const c=renderer.domElement.dataset;
      c.terminalStage=turntable.stage;c.terminalDeckYawDeg=(tableYaw*180/Math.PI).toFixed(5);
      c.terminalGapM=turntable.gapM.toFixed(6);c.terminalCanRotate=String(turntable.canRotate);
      c.terminalCentreM=turntable.centringM.toFixed(6);c.terminalLock=String(turntable.locked);
      c.terminalAngularRate=turntable.angularRate.toFixed(6);
      c.terminalCar=p.p.toArray().map(x=>x.toFixed(6)).join(",");
      c.terminalLane=state.branch==="main"?"OUT":"RETURN";
      c.terminalOnDeck=String(terminal!.onDeck());
    }
    cartObj.position.copy(p.p);cartObj.quaternion.copy(p.q);
    if(freer){
      const inverse=p.q.clone().invert();
      for(const [s,g] of bogies){
        const axle=pose(vehicle.at(alpha,s));
        g.position.copy(axle.p).sub(p.p).applyQuaternion(inverse);
        g.quaternion.copy(inverse).multiply(axle.q);
      }
    }
    const scroll=state.travelM-(1-alpha)*(state.s-state.prev);
    for(const rim of rims)rim.rotation.z=-scroll/railCartPreset.wheelRadiusM;
    overlay.restore();
    const point=mounted?new V(-.18,.999,0).applyQuaternion(p.q).add(p.p):analog?oldFoot.clone().lerp(foot,alpha):walkPoint();
    hero.root.position.copy(point);
    const facing=simple?pose(line.routes[walkBranch].at(walkS)).f:dockByKey.get(station)!.f;
    const yaw=mounted?-Math.PI/2:analog?walkYaw:
      Math.atan2(-facing.x*(Math.sign(walkVelocity)||1),-facing.z*(Math.sign(walkVelocity)||1));
    hero.root.rotation.set(0,yaw,0);
    if(mounted)hero.root.quaternion.premultiply(p.q);
    hero.update(dt,t,!mounted&&Math.abs(walkVelocity)>.015?"walk":"idle",mounted?Math.abs(state.v):Math.abs(walkVelocity),
        physics,!mounted,undefined,actorMotion,alpha);
    if(mounted){
      const f=transfer?T.MathUtils.smoothstep(transfer.time/transferSeconds,0,1):1;
      const seated=transfer?(transfer.onto?f:1-f):1;
      overlay.sit(seated);
      hero.root.position.add(point.clone().sub(hero.bone("pelvis").getWorldPosition(new V())));
      if(transfer)hero.root.position.lerp(transfer.spot.at,1-seated).addScaledVector(up,.24*Math.sin(Math.PI*f));
    }
    const desiredFocus=(transfer?hero.root.position:point).clone().add(new V(0,mounted?.54:.78,0));
    const flat=p.f.clone().setY(0).normalize(), levelSide=flat.clone().cross(up);
    if(dimensional)desiredFocus.addScaledVector(flat,mounted?.94:.60);
    const desired=dimensional?desiredFocus.clone().addScaledVector(flat,mounted?-4.65+2*brakeNudge:-3.85)
      .addScaledVector(levelSide,mounted?3.52:4.65).addScaledVector(up,mounted?2.40:2.92)
      :desiredFocus.clone().add(mounted ? new V(2*brakeNudge,3.15,5.8).addScaledVector(p.f,-1.48):
      new V(-1.45,2.25,5.2));
    const a=1-Math.exp(-(dimensional?5.8:8)*Math.max(dt,0));
    if(!lastDraw){cameraFocus.copy(desiredFocus);viewPosition.copy(desired);}
    cameraFocus.lerp(desiredFocus,a);viewPosition.lerp(desired,a);
    if(orbit){
      const along=p.f;
      const eyeTowards=mounted?p.f:orbit.gaze().setY(0).normalize();
      const eye=hero.bone("head").getWorldPosition(new V()).addScaledVector(eyeTowards,.135).addScaledVector(up,.105);
      let eyeBodyY=0;
      if(mounted){
        eyeBodyY=eye.clone().sub(p.p).applyQuaternion(p.q.clone().invert()).y;
        if(eyeBodyY<1.23)eye.addScaledVector(p.u,1.23-eyeBodyY);
        eyeBodyY=Math.max(1.23,eyeBodyY);
      }
      camera.fov=orbit.mode()==="first"?57:49;
      const entry=orbit.draw({focus:desiredFocus,eye,along,bankRad:mounted?p.bankRad:0},dt);
      cameraBank=entry.roll;
      viewToggle.textContent=entry.mode==="first"?"第三人称":"第一人称";
      renderer.domElement.dataset.eyeBodyY=eyeBodyY.toFixed(3);
      renderer.domElement.dataset.seatAnchorM=mounted&&!transfer?
        hero.bone("pelvis").getWorldPosition(new V()).distanceTo(point).toFixed(6):"";
      if(analog){
        renderer.domElement.dataset.actorFoot=mounted?"":point.toArray().map(x=>x.toFixed(4)).join(",");
        renderer.domElement.dataset.actorWalkMps=mounted?"0":walkVelocity.toFixed(3);
        renderer.domElement.dataset.actorHeadingDeg=(walkYaw*180/Math.PI).toFixed(2);
        renderer.domElement.dataset.actorGrounded=String(!mounted&&grounded);
        renderer.domElement.dataset.carHeadingDeg=(Math.atan2(p.f.z,p.f.x)*180/Math.PI).toFixed(3);
        renderer.domElement.dataset.cameraDirection=camera.getWorldDirection(new V()).toArray().map(x=>x.toFixed(6)).join(",");
      }
    }else{
      camera.position.copy(viewPosition);camera.lookAt(cameraFocus);
      // Maintain a comfortable horizon, borrowing only a little body roll.
      cameraBank=T.MathUtils.damp(cameraBank,dimensional&&mounted?p.bankRad*.19:0,4.5,Math.max(0,dt));
      camera.rotateZ(cameraBank);
    }
    if(dimensional){
      // Readback describes the rendered camera; no control/debug hook.
      const f=camera.getWorldDirection(new V()), r=f.clone().cross(up).normalize(), u=r.clone().cross(f);
      const screenUp=up.clone().applyQuaternion(camera.quaternion);
      renderer.domElement.dataset.horizonDeg=(Math.atan2(-screenUp.dot(r),screenUp.dot(u))*180/Math.PI).toFixed(3);
      const delta=camera.position.clone().sub(cameraFocus).setY(0);
      renderer.domElement.dataset.viewQuarterDeg=(Math.atan2(Math.abs(delta.dot(levelSide)),-delta.dot(flat))*180/Math.PI).toFixed(2);
      renderer.domElement.dataset.cameraHeightM=(camera.position.y-point.y).toFixed(3);
    }
    const color=state.occupied||state.reason==="SWITCH_WAIT"?0xf7bd55:state.branch==="main"?0x65e8a5:0x81baf5;
    green.color.setHex(color);
    directionArrow.rotation.z=state.branch==="main"?-.40:-1.95;
    lever.rotation.z=state.branch==="main"?-.33:.33;
    const switchRejected=why==="SWITCH_OCCUPIED"||why==="ROUTE_RESERVED"||why==="SWITCH_APPROACH";
    const indication=junctionSignal?.draw({occupied:state.occupied,denied:switchRejected});
    if(indication&&junctionSignal){
      const c=renderer.domElement.dataset;
      c.signalArrow=indication.display;c.signalBranch=indication.branch??"";
      c.signalStatus=indication.status;c.signalLeverRad=indication.lever.toFixed(5);
      c.signalTravel=String(indication.travel);
      camera.updateMatrixWorld();
      c.signalScreen=new V(indication.distances.x,indication.distances.y+2.03,indication.distances.z)
        .project(camera).toArray().map(x=>x.toFixed(4)).join(",");
      c.signalApproachBearingsDeg=[junctionSignal.routes.main.bearing,junctionSignal.routes.siding.bearing].map(x=>x.toFixed(2)).join(",");
    }
    const commandNote:Record<string,string>={SWITCH_OCCUPIED:"道岔区有车，拒绝变轨",ROUTE_RESERVED:"回到分岔前才可变轨",
      SWITCH_APPROACH:"已进入道岔制动区，拒绝变轨",BRAKE_BEFORE_REVERSE:"请制动停稳后换向",EMERGENCY_LATCH:"急停未完成"};
    const previousTips=why?(commandNote[why]??why):state.blockedBy?"前方障碍，制动保护":mounted?
      state.occupied?"道岔占用 · 已锁定":state.station?"站内 · 制动停稳后可下车":"手动驾驶 · 先制动再换向":"沿站台走到金色标记，再上车";
    const seated=mounted&&(!analog||!transfer);
    ui.dataset.railSeated=String(seated);
    const canBoard=analog&&!mounted&&!transfer?!!boardingSpot(state):false;
    if(stickControl&&stickControl.hidden!==(mounted||!!transfer)){
      stickControl.hidden=mounted||!!transfer;if(stickControl.hidden)stick?.clear();
    }
    if(network){
      autoMenu.hidden=!seated;if(!seated)menu.hidden=true;
      autoMenu.textContent=net?.target?"自动："+net.stationNames[net.target]:"自动";
      const opts=seated&&!exitPending&&net?net.options:[];
      const signature=opts.map(o=>o.id).join(",");
      if(signature!==networkButtonSignature){
        networkButtonSignature=signature;networkBar.replaceChildren();
        for(const a of opts){
          const b=document.createElement("button");b.textContent=a.label;b.dataset.rail="net-"+a.id;
          activate(b,()=>order("net:"+a.id));networkBar.append(b);
        }
      }
    }
    const networkTips=net?(why||net.note||(net.phase==="rotaryBusy"?"转盘转动 · 锁住车轮":net.phase==="liftBusy"?"升降台运行 · 锁住车辆":
      net.phase==="fault"?"机械未对齐 · 已锁停":net.phase==="rotaryReady"?"已停稳 · 请选择转盘出口":
      net.phase==="rotaryDocked"?"转盘 "+net.hub.ordinal+"/"+net.hub.portCount+" · "+(ridgeNetwork.hub.map.get(net.hub.aligned)?.label??"")+
        (net.hub.alignedRole==="in"?" · 仅进场，可继续左右转":" · 出口已锁定，可驶离或继续左右转"):
      net.phase==="forkSwitch"?"机械切换中 · 已收动力":net.phase==="forkReady"?"岔口驿站 · 请选择低环或高环":net.phase==="liftReady"?"居中停稳 · 可以升降":
      net.arrived?net.stationNames[net.arrived]+" · 已到达":!seated?(canBoard?"靠近停稳的矿车 · 可上车":"摇杆移动 · 拖动画面转视角"):
      net.target?"自动前往 "+net.stationNames[net.target]+" · 按驾驶键随时接管":"按住前进；按住制动停车")):null;
    const terminalTips=turntable?(why?why:transfer?(transfer.onto?"上车中":"下车中"):!mounted?
      (canBoard?"靠近停稳的矿车 · 可上车":"摇杆移动 · 拖动画面转视角"):exitPending?"正在停车 · 停稳后下车":
      turntable.stage==="fault"?"转盘未对齐 · 已锁停":turntable.stage==="rotating"?"正在调头 · 车辆固定在转盘上":
      turntable.stage==="latching"?"转盘正在对齐锁定":turntable.canRotate?"已停稳在转盘中心 · 可调头":
      state.branch==="siding"&&state.station==="siding"&&state.v===0?"归谷站 · 已到达，可下车":
      turntable.nearTable&&state.branch==="main"?"沿去程轨驶入转盘中心，停稳后调头":
      intent.sign()===-1?"人工制动 · 单向轨不倒车":"按住前进，松手滑行；按住制动停车"):null;
    const tips=networkTips??terminalTips??(!simple?previousTips:why?(commandNote[why]??why):exitPending?"制动停车 · 停稳后下车":
      transfer?(transfer.onto?"上车中":"下车中"):!mounted?
        (analog?(canBoard?"靠近停稳的矿车 · 可上车":"摇杆移动 · 拖动画面转视角"):"沿步道走到矿车旁，再上车"):
      state.occupied?"道岔占用 · 已锁定":indication?.travel?"道岔正在切换 · 已收动力":state.switchContext&&!state.choice?
        (state.reason==="SWITCH_WAIT"?"已在道岔前停稳 · 请选择路线":"接近道岔 · 请选择路线"):
      intent.conflict()?"方向冲突 · 已收动力":driver.view().label==="REVERSAL_BRAKE"?"反向制动":
      driver.view().label==="DWELL"?"停稳 · 准备换向":state.blockedBy?"前方障碍 · 已保护":
      driver.view().label==="COAST"&&state.v!==0?"滑行":"按住前进或后退，松手滑行");
    const rollDeg=Math.atan2(-p.right.y,p.u.y)*180/Math.PI;
    const grade=100*p.f.y/Math.hypot(p.f.x,p.f.z);
    const angleText=dimensional?[
      Math.abs(grade)>.6?(grade>0?"上坡 ":"下坡 ")+Math.abs(grade).toFixed(1)+"%":"",
      Math.abs(rollDeg)>.7?(rollDeg>0?"右倾 ":"左倾 ")+Math.abs(rollDeg).toFixed(1)+"°":"",
    ].filter(Boolean).join(" · "):"";
    output.textContent=(qa ? "试玩 "+qa.version+" · " : "")+((networkMode?"矿山环线":terminalMode?"折返线":"铜脉线")+(seated?" · 驾驶":" · 步道"))+"　"+Math.abs(state.v).toFixed(2)+" m/s\n"+
      (net?({outbound:"去程 · 出发站",return:"回程 · 归谷站",fanout:"双环 · 岔口驿站",
       bypass:"低环 · 缓坡",toLift:"高环 · 升降台",ridge:"高环 · 观景高台"}[net.id]):terminalMode?(state.branch==="main"?"去程 · 转盘台":"回程 · 归谷站"):(simple&&!state.choice?"路线未选":(indication?.branch&&!state.occupied&&state.direction===1?
         junctionSignal!.routes[indication.branch].arrow+" ":"")+(state.branch==="main"?"主线 · 翻坡":"支线 · 采掘站")))+
      " · "+(state.direction===1?"前进":"倒车")+(simple?" · "+state.s.toFixed(2)+" m":"")+(angleText?"\n"+angleText:"")+"\n"+tips;
    choiceUI.hidden=directed||!simple||!seated||!state.switchContext||!!transfer||exitPending;
    for(const [id,b] of buttons){
      if(id==="turntable"){
        b.hidden=!seated||!turntable?.nearTable||state.branch!=="main";
        b.dataset.on=String(!!turntable?.canRotate);
        b.setAttribute("aria-disabled",String(!turntable?.canRotate));continue;
      }
      if(id==="main"||id==="siding"){
        b.hidden=choiceUI.hidden;b.dataset.on=String(state.choice&&state.branch===id);
        b.setAttribute("aria-disabled",String(state.occupied));continue;
      }
      b.hidden=analog?(id==="board"?!canBoard:!seated)
        :mounted?["left","right","board"].includes(id):!["left","right","board"].includes(id);
      if(walkway){
        b.disabled=!!transfer||exitPending;
        const face=id==="forward"?1:id==="backward"?-1:0;
        b.dataset.on=String(face!==0&&face===intent.sign()||id==="board"&&(analog?canBoard:state.v===0&&
          walkPoint().distanceTo(walkway.target(state.branch,state.s,walkSide))<=.57));
      }else b.dataset.on=String(id===state.arm||id==="switch"&&state.occupied||id==="board"&&Math.abs(offset)<=.38);
    }
    renderer.render(scene,camera);
    lastDraw={cart:p.p.toArray(),seat:mounted?point.toArray():null,camera:camera.position.toArray(),
      seatError:mounted?hero.bone("pelvis").getWorldPosition(new V()).distanceTo(point):null,
      signal:color,trackRollDeg:rollDeg,gradePct:grade,cameraRollDeg:cameraBank*180/Math.PI,
      calls:renderer.info.render.calls,triangles:renderer.info.render.triangles};
  }};
}
