// Shared host for the isolated playtest and standalone Android QA entry.
// Rail poses come only from route arc length; Rapier observes clearance and
// bounds the walking capsule. There is no rail rigid body or rail world.step.
import R from "@dimforge/rapier3d-compat";
import * as T from "three";
import { Physics, step } from "../physics";
import { MotionSample } from "../animation/motion";
import { holdIntent,createHoldDriver } from "./rail-hold";
import { createServiceWalkway,type Landing } from "./rail-walkway";
import { createRailCart, railCartPreset, type RailOrder } from "./rail-cart";
import { compileRailLine, railLineReceipt, type RailBranch, type RailLine, type RailSpec, type RailVec } from "./rail-line";
import type { Character } from "../character";
import lineSpec from "../../studio/examples/m01-gameplay-line.json";

const V=T.Vector3, Q=T.Quaternion;
const up=new V(0,1,0), identity=new Q();
const line=compileRailLine(lineSpec as unknown as RailSpec);
const meta=railLineReceipt(line);
function pose(sample:{position:RailVec;tangent:RailVec}) {
  const p=new V(...sample.position),f=new V(...sample.tangent);
  const right=f.clone().cross(up).normalize(),vertical=right.clone().cross(f);
  const q=new Q().setFromRotationMatrix(new T.Matrix4().makeBasis(f,vertical,right));
  return {p,f,right,q};
}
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

export async function prepare({scene,renderer,camera,hero}:Host, qa?: {version:string;restart:()=>void;freeDrive?:boolean}) {
  const simple=qa?.freeDrive===true;
  for(const child of scene.children)child.visible=child===hero.root;
  scene.background=new T.Color(0x263540);
  scene.fog=new T.FogExp2(0x263540,.032);
  const root=new T.Group(), light=new T.DirectionalLight(0xffe9cc,2.1);
  light.position.set(-12,16,9);
  scene.add(root,light,new T.HemisphereLight(0xc2e1f9,0x836856,2.35));
  const physics=new Physics(), world=physics.world;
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
  function beam(color:number,a:InstanceType<typeof V>,b:InstanceType<typeof V>,h:number,w:number){
    const d=b.clone().sub(a), len=d.length(), f=d.normalize(),right=f.clone().cross(up).normalize();
    const q=new Q().setFromRotationMatrix(new T.Matrix4().makeBasis(f,right.clone().cross(f),right));
    queue(color,[len+.006,h,w],a.clone().lerp(b,.5),q);
  }
  queue(palette.soil,[88,.40,56],new V(26,141.41,11));
  const anchor=pose(line.routes.main.at(0)).p.y;
  // Both paths use the same analytic edge placements and rail offsets.
  const painted=new Set<string>();
  for(const route of Object.values(line.routes)){
    for(const edge of route.edges){
      if(painted.has(edge.id))continue;painted.add(edge.id);
      const segs=Math.ceil(edge.lengthM/.49);
      for(let j=0;j<segs;j++){
        const a=pose(edge.at(j*edge.lengthM/segs)),b=pose(edge.at((j+1)*edge.lengthM/segs));
        for(const side of [-1,1]){
          const x=side*line.gaugeM/2;
          beam(palette.steel,a.p.clone().addScaledVector(a.right,x).addScaledVector(up,.166),
            b.p.clone().addScaledVector(b.right,x).addScaledVector(up,.166),.074,.068);
        }
        beam(palette.stone,a.p.clone().addScaledVector(up,-.16),b.p.clone().addScaledVector(up,-.16),.31,1.83);
      }
      for(let s=.22;s<edge.lengthM;s+=.62){
        const a=pose(edge.at(s));
        queue(palette.timber,[.24,.10,1.72],a.p.clone().addScaledVector(up,.055),a.q);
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
  for(const [color,rows] of instances){
    const n=new T.InstancedMesh(boxGeom,mat(color),rows.length),mx=new T.Matrix4();
    for(const [i,m] of rows.entries())n.setMatrixAt(i,mx.compose(m.p,m.q,new V(...m.size)));
    n.computeBoundingSphere();root.add(n);
  }
  const cartObj=new T.Group();root.add(cartObj);
  box(cartObj,palette.dark,[2.40,.14,1.15],new V(0,.44,0));
  box(cartObj,0x966040,[2.24,.19,1.19],new V(0,.57,0));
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
  const rims:T.Group[]=[];
  for(const x of [-.78,.78])for(const z of [-.53,.53]){
    const spin=new T.Group();spin.position.set(x,.363,z);cartObj.add(spin);rims.push(spin);
    const tyre=new T.Mesh(new T.CylinderGeometry(.16,.16,.117,12),mat(palette.dark));
    tyre.rotation.x=Math.PI/2;spin.add(tyre);
    box(spin,palette.steel,[.23,.03,.126],new V());
    box(spin,palette.steel,[.03,.23,.126],new V());
  }
  // Padded C4 envelope (2.40 m hull plus seated player's original sweep).
  const shape=new R.Cuboid(1.70,1.12,1.145), probeCentre=new V(0,1.34,0);
  const filters=(c:R.Collider)=>solid.has(c.handle)&&c.isEnabled()&&!c.isSensor();
  const walkway=simple?createServiceWalkway(line,root,world,(c,size,p)=>box(root,c,[...size],p),filters):null;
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
  const vehicle=createRailCart(line,(from,to,branch)=>{
    if(!solid.size)return {freeM:Math.abs(to-from),blockerId:null};
    const r=line.routes[branch],d=Math.abs(to-from), n=Math.max(1,Math.ceil(d/.25));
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
  },{explicitChoice:simple});

  let mounted=false,station="home",offset=-1.33,walkVelocity=0,why="",boardCount=0,exitCount=0;
  let held="", t=0,lastV=0,brakeNudge=0;
  const intent=holdIntent(),driver=createHoldDriver(vehicle);
  let walkS=line.homeM-1.33,walkBranch:RailBranch="main",walkSide:1|-1=1;
  const foot=new V(), transferSeconds=.42;
  let transfer:{onto:boolean,spot:Landing,time:number}|null=null,exitPending=false,exitDwell=0;
  const walkPoint=()=>{if(simple)return foot.clone();const d=dockByKey.get(station)!;return d.point.clone().addScaledVector(d.f,offset);};
  function moveRider(spot:Landing,onto:boolean){intent.clear();driver.park();transfer={onto,spot,time:0};}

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
  function order(op:string){
    const before=vehicle.view();
    why="";
    if(transfer)return;
    if(walkway&&op==="board"){
      if(mounted)return;
      const spot=walkway.landing(before.branch,before.s,walkSide);
      if(before.v!==0)why="等矿车完全停稳再上车";
      else if(!spot||walkPoint().distanceTo(spot.at)>.57)why="走到车旁，再点上车";
      else if(!walkway.clearPath(spot))why="这侧上车通道被挡";
      else{mounted=true;boardCount++;moveRider(spot,true);}
      return;
    }
    if(walkway&&op==="exit"){
      if(!mounted||exitPending)return;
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
    {left:"◀左",right:"右▶",board:"上车",forward:"前进",backward:"后退",exit:"下车",main:"主线",siding:"支线"}:{left:"◀左",right:"右▶",board:"上车",power:"牵引",coast:"滑行",brake:"制动",
    reverse:"换向",switch:"道岔",exit:"下车",emergency:"急停"};
  const ui=document.createElement("section");ui.id="rail-game";
  ui.innerHTML='<style>body #hud,html body:not(.hidden) #touch,body #touch,body #camera,body #toast{display:none!important}#world{pointer-events:none}#rail-game{position:fixed;inset:0;z-index:10;display:flex;flex-flow:column;justify-content:space-between;padding:10px;pointer-events:none;color:#fff6e0;font:650 clamp(12px,1.7vw,17px)/1.4 system-ui}#rail-game header,#rail-game footer{display:flex;gap:6px;justify-content:space-between;align-items:flex-start}#rail-game footer{justify-content:center;flex-wrap:wrap}#rail-game button,#rail-game output{pointer-events:auto;touch-action:none;background:#143047ee;border:1px solid #afc3b4;border-radius:11px;color:inherit;min-height:44px;min-width:47px;padding:7px 9px;font:inherit;user-select:none}#rail-game button{white-space:nowrap;width:auto;height:auto;line-height:1.16}#rail-game .rail-choice{display:flex;gap:6px;margin-right:auto;pointer-events:auto}#rail-game .rail-choice[hidden]{display:none}#rail-game [aria-disabled="true"]{border-color:#f7bd55}#rail-game [data-rail=forward],#rail-game [data-rail=backward]{min-width:82px;min-height:49px}#rail-game output{white-space:pre-line;max-width:70vw}#rail-game button[hidden]{display:none}#rail-game button[data-on="true"]{background:#215944}#rail-game button[data-rail="emergency"]{background:#8f3b39}@media(max-width:520px){#rail-game footer{max-width:410px;margin:0 auto}#rail-game button{padding:5px 7px}}</style><header><output></output><div class="rail-choice" hidden></div><button data-rail="leave">退出试验</button></header><footer></footer>';
  document.body.append(ui);
  const output=ui.querySelector("output")!, choiceUI=ui.querySelector<HTMLDivElement>(".rail-choice")!,
    buttons=new Map<string,HTMLButtonElement>();
  function holdPointer(button:HTMLButtonElement,id:string){
    const sign=id==="left"||id==="backward"?-1:1,isDriving=id==="forward"||id==="backward";
    const token=(n:number)=>"p:"+n;
    button.onpointerdown=e=>{
      if(exitPending||transfer||isDriving!==mounted||e.button!==0)return;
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
    button.dataset.rail=id;button.textContent=label;
    (id==="main"||id==="siding"?choiceUI:ui.querySelector("footer")!).append(button);buttons.set(id,button);
    if(simple&&["left","right","forward","backward"].includes(id))holdPointer(button,id);
    else if(id==="left"||id==="right"){
      button.onpointerdown=e=>{button.setPointerCapture(e.pointerId);held=id;};
      button.onpointerup=button.onpointercancel=button.onlostpointercapture=()=>{if(held===id)held="";};
    }else button.onclick=()=>order(id);
  }
  const leave=ui.querySelector<HTMLButtonElement>('button[data-rail="leave"]')!;
  if(qa)leave.textContent="回到起点";
  leave.onclick=qa?.restart??(()=>location.replace("/"));
  const keymap:Record<string,string>=simple?
    {KeyA:"left",KeyD:"right",KeyF:"board",KeyX:"exit",ArrowRight:"forward",ArrowLeft:"backward"}:{KeyA:"left",KeyD:"right",KeyF:"board",KeyX:"exit",KeyW:"power",KeyN:"coast",
    KeyB:"brake",KeyR:"reverse",KeyT:"switch",Space:"emergency"};
  addEventListener("keydown",e=>{
    const key=keymap[e.code];
    if(!key)return;
    e.preventDefault();e.stopImmediatePropagation();
    if(simple&&["left","right","forward","backward"].includes(key)){
      if(!e.repeat&&!exitPending&&!transfer&&(["forward","backward"].includes(key)===mounted))
        intent.press("k:"+e.code,key==="left"||key==="backward"?-1:1);
    }else if(key==="left"||key==="right")held=key;
    else if(!e.repeat)order(key);
  },true);
  addEventListener("keyup",e=>{if(simple)intent.release("k:"+e.code);else if(keymap[e.code]===held)held="";},true);
  const focusLoss=()=>{held="";if(simple){intent.clear();driver.park();}else if(mounted)order("brake");};
  addEventListener("blur",focusLoss);document.addEventListener("visibilitychange",()=>{if(document.hidden)focusLoss();});
  if(walkway){
    world.updateSceneQueries();
    const ground=walkway.landing(walkBranch,walkS,walkSide);
    if(!ground)throw Error("rail: no safe spawn footing");
    foot.copy(ground.at);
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
    if(transfer){
      transfer.time+=step;
      if(transfer.time>=transferSeconds){
        if(!transfer.onto){
          mounted=false;exitCount++;walkS=transfer.spot.s;walkBranch=transfer.spot.branch;
          walkSide=transfer.spot.side;foot.copy(transfer.spot.at);
        }
        transfer=null;
      }
    }
    if(walkway&&!mounted){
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
      if(transfer||exitPending)vehicle.input("brake");
      else driver.apply(mounted?intent.sign():0,step);
    }
    vehicle.step(step);
    if(exitPending&&walkway){
      const v=vehicle.view();
      exitDwell=v.v===0?exitDwell+step:0;
      if(exitDwell>=.15){
        const options=[walkway.landing(v.branch,v.s,walkSide),walkway.landing(v.branch,v.s,walkSide===1?-1:1)];
        const spot=options.find((p):p is Landing=>p!==null&&walkway.clearPath(p));
        if(spot)moveRider(spot,false);
        else why="两侧没有安全落脚点，已停稳";
        exitPending=false;exitDwell=0;
      }
    }
    const after=vehicle.view();
    brakeNudge=T.MathUtils.damp(brakeNudge,T.MathUtils.clamp((lastV-after.v)/step*.012,-.04,.04),9,step);
    lastV=after.v;
    const facing=dockByKey.get(station)!.yaw;
    actorMotion.observe(step,mounted?new V():walkPoint().sub(before),facing,Math.abs(walkVelocity)>.015&&!mounted?"walk":"idle",
      !mounted,0,0);
  },draw(dt:number,alpha:number){
    t+=dt;
    const state=vehicle.view(), p=pose(vehicle.at(alpha));
    cartObj.position.copy(p.p);cartObj.quaternion.copy(p.q);
    const scroll=state.travelM-(1-alpha)*(state.s-state.prev);
    for(const rim of rims)rim.rotation.z=-scroll/railCartPreset.wheelRadiusM;
    overlay.restore();
    const point=mounted?new V(-.18,.999,0).applyQuaternion(p.q).add(p.p):walkPoint();
    hero.root.position.copy(point);
    const facing=simple?pose(line.routes[walkBranch].at(walkS)).f:dockByKey.get(station)!.f;
    const yaw=mounted?-Math.PI/2:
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
    const desired=desiredFocus.clone().add(mounted ? new V(2*brakeNudge,3.15,5.8).addScaledVector(p.f,-1.48):
      new V(-1.45,2.25,5.2));
    const a=1-Math.exp(-8*Math.max(dt,0));
    if(!lastDraw){cameraFocus.copy(desiredFocus);viewPosition.copy(desired);}
    cameraFocus.lerp(desiredFocus,a);viewPosition.lerp(desired,a);
    camera.position.copy(viewPosition);camera.lookAt(cameraFocus);
    const color=state.occupied||state.reason==="SWITCH_WAIT"?0xf7bd55:state.branch==="main"?0x65e8a5:0x81baf5;
    green.color.setHex(color);
    directionArrow.rotation.z=state.branch==="main"?-.40:-1.95;
    lever.rotation.z=state.branch==="main"?-.33:.33;
    const commandNote:Record<string,string>={SWITCH_OCCUPIED:"道岔区有车，拒绝变轨",ROUTE_RESERVED:"回到分岔前才可变轨",
      SWITCH_APPROACH:"已进入道岔制动区，拒绝变轨",BRAKE_BEFORE_REVERSE:"请制动停稳后换向",EMERGENCY_LATCH:"急停未完成"};
    const previousTips=why?(commandNote[why]??why):state.blockedBy?"前方障碍，制动保护":mounted?
      state.occupied?"道岔占用 · 已锁定":state.station?"站内 · 制动停稳后可下车":"手动驾驶 · 先制动再换向":"沿站台走到金色标记，再上车";
    const tips=!simple?previousTips:why?(commandNote[why]??why):exitPending?"制动停车 · 停稳后下车":
      transfer?(transfer.onto?"上车中":"下车中"):!mounted?"沿步道走到矿车旁，再上车":
      state.occupied?"道岔占用 · 已锁定":state.switchContext&&!state.choice?
        (state.reason==="SWITCH_WAIT"?"已在道岔前停稳 · 请选择路线":"接近道岔 · 请选择路线"):
      intent.conflict()?"方向冲突 · 已收动力":driver.view().label==="REVERSAL_BRAKE"?"反向制动":
      driver.view().label==="DWELL"?"停稳 · 准备换向":state.blockedBy?"前方障碍 · 已保护":
      driver.view().label==="COAST"&&state.v!==0?"滑行":"按住前进或后退，松手滑行";
    output.textContent=(qa ? "试玩 "+qa.version+" · " : "")+(mounted?"铜脉线 · 驾驶":"铜脉线 · 步道")+"　"+Math.abs(state.v).toFixed(2)+" m/s\n"+
      (simple&&!state.choice?"路线未选":state.branch==="main"?"主线 · 翻坡":"支线 · 采掘站")+
      " · "+(state.direction===1?"前进":"倒车")+(simple?" · "+state.s.toFixed(2)+" m":"")+"\n"+tips;
    choiceUI.hidden=!simple||!mounted||!state.switchContext||!!transfer||exitPending;
    for(const [id,b] of buttons){
      if(id==="main"||id==="siding"){
        b.hidden=choiceUI.hidden;b.dataset.on=String(state.choice&&state.branch===id);
        b.setAttribute("aria-disabled",String(state.occupied));continue;
      }
      b.hidden=mounted?["left","right","board"].includes(id):!["left","right","board"].includes(id);
      if(walkway){
        b.disabled=!!transfer||exitPending;
        const face=id==="forward"?1:id==="backward"?-1:0;
        b.dataset.on=String(face!==0&&face===intent.sign()||id==="board"&&state.v===0&&
          walkPoint().distanceTo(walkway.target(state.branch,state.s,walkSide))<=.57);
      }else b.dataset.on=String(id===state.arm||id==="switch"&&state.occupied||id==="board"&&Math.abs(offset)<=.38);
    }
    renderer.render(scene,camera);
    lastDraw={cart:p.p.toArray(),seat:mounted?point.toArray():null,camera:camera.position.toArray(),
      seatError:mounted?hero.bone("pelvis").getWorldPosition(new V()).distanceTo(point):null,
      signal:color,calls:renderer.info.render.calls,triangles:renderer.info.render.triangles};
  }};
}
