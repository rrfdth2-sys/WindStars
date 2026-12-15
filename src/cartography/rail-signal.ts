import * as T from "three";
import type {RailBranch,RailLine} from "./rail-line";
const V=T.Vector3, UP=new V(0,1,0);
type Turn="LEFT"|"STRAIGHT"|"RIGHT";
const arms:Record<Turn,string>={LEFT:"←",STRAIGHT:"↑",RIGHT:"→"};
const names:Record<RailBranch,string>={main:"翻坡",siding:"采掘站"};
const branchNames:Record<RailBranch,string>={main:"主线",siding:"支线"};
const notice={hold:"停车选线",travel:"机械切换中",locked:"占用锁定",denied:"拒绝变轨",opened:"已到位"};
const branches=["main","siding"] as const;
function plan(v:readonly [number,number,number]){return new V(...v).setY(0).normalize();}
export function junctionIndications(line:RailLine) {
  const approach=plan(line.routes.main.at(line.switchM-1.8).tangent);
  const right=approach.clone().cross(UP).normalize();
  const port=new V(...line.routes.main.at(line.switchM).position);
  const routes=Object.fromEntries(branches.map(k=>{
    const destination=new V(...line.routes[k].at(line.switchM+9.8).position);
    const tangent=destination.sub(port).setY(0).normalize();
    const bearing=T.MathUtils.radToDeg(Math.atan2(tangent.dot(right),tangent.dot(approach)));
    const direction:Turn=bearing<-12?"LEFT":bearing>12?"RIGHT":"STRAIGHT";
    return [k,{direction,bearing,arrow:arms[direction],name:names[k],label:arms[direction]+" "+branchNames[k]}];
  })) as Record<RailBranch,{direction:Turn;bearing:number;arrow:string;name:string;label:string}>;
  return {routes,approach,right};
}

/** Position is animation/observed readiness, not an independent route or
 * physics integrator. Release traction only after this pointer settles. */
export function junctionActuation(){
  let commanded:RailBranch|null=null, settled:RailBranch|null=null, position=0;
  const ends={main:-.49,siding:.49};
  return {step(desired:RailBranch|null,dt:number){
    commanded=desired;
    const target=desired?ends[desired]:0;
    position+=T.MathUtils.clamp(target-position,-dt*2.05,dt*2.05);
    settled=Math.abs(position-target)<1e-6?desired:null;
    return commanded!==null&&settled!==commanded;
  },view:()=>({commanded,settled,position})};
}
const boxGeo=new T.BoxGeometry(1,1,1);
function panel(parent:T.Group,size:[number,number,number],pos:[number,number,number],color:number){
  const m=new T.Mesh(boxGeo,new T.MeshLambertMaterial({color}));
  m.scale.set(...size);m.position.set(...pos);parent.add(m);return m;
}
function text(parent:T.Group,label:string,at:[number,number,number],width:number,height:number,color:string,reverse=false){
  const canvas=document.createElement("canvas");canvas.width=512;canvas.height=100;
  const ctx=canvas.getContext("2d")!;
  ctx.font='700 66px system-ui, "Noto Sans CJK SC", sans-serif';
  ctx.fillStyle=color;ctx.textAlign="center";ctx.textBaseline="middle";
  ctx.fillText(label,256,51,492);
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
  const m=new T.Mesh(new T.PlaneGeometry(width,height),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false}));
  m.position.set(...at);if(reverse)m.rotation.y=Math.PI;parent.add(m);return m;
}
function raisedArrow(parent:T.Group,y:number,z:number,turn:Turn,color:number,reverse=false){
  const poly=[[-.105,-.305],[.105,-.305],[.105,.018],[.27,.018],[0,.33],[-.27,.018],[-.105,.018]];
  const shape=new T.Shape();
  for(const [i,[x,v]] of poly.entries())i?shape.lineTo(x,v):shape.moveTo(x,v);
  shape.closePath();
  const g=new T.ExtrudeGeometry(shape,{depth:.045,bevelEnabled:true,bevelThickness:.008,bevelSize:.014,bevelSegments:1});
  const outside=new T.Group();
  outside.position.set(0,y,z);if(reverse)outside.rotation.y=Math.PI;parent.add(outside);
  const mesh=new T.Mesh(g,new T.MeshStandardMaterial({color,emissive:color,emissiveIntensity:.7,roughness:.55}));
  mesh.rotation.z=turn==="LEFT"?Math.PI/2:turn==="RIGHT"?-Math.PI/2:0;
  outside.add(mesh);return outside;
}
export function mountJunctionIndication(line:RailLine,scene:T.Group,
  collider:(p:T.Vector3,size:[number,number,number],yaw:number)=>void){
  const {approach,right,routes}=junctionIndications(line);
  const baseY=line.routes.main.at(line.homeM).position[1]-.39;
  const junction=new V(...line.routes.main.at(line.switchM+.94).position);
  const post=junction.clone().addScaledVector(right,3.32);
  const decor=new T.Group();decor.position.copy(post);
  decor.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(right,UP,approach.clone().negate()));
  scene.add(decor);
  const yaw=-Math.atan2(right.z,right.x);
  function physical(size:[number,number,number],pos:[number,number,number],color:number){
    panel(decor,size,pos,color);
    const p=new V(...pos).applyQuaternion(decor.quaternion).add(decor.position);
    collider(p,size,yaw);
  }
  physical([.47,.34,.45],[0,baseY-post.y+.17,0],0x56615e);
  physical([.18,2.94,.21],[0,baseY-post.y+1.47,0],0x384749);
  physical([1.06,1.11,.17],[0,2.03,0],0x463b32);
  panel(decor,[.973,1.013,.036],[0,2.03,.093],0x142826);
  panel(decor,[.973,1.013,.036],[0,2.03,-.093],0x191f25);
  panel(decor,[1.17,.075,.31],[0,2.61,.016],0x475456);
  for(const x of [-.48,.48])for(const y of [1.54,2.51])
    panel(decor,[.032,.032,.029],[x,y,.119],0xb5a16e);
  text(decor,"铜脉岔口",[0,2.46,.124],.78,.13,"#f3dcac");
  text(decor,"回起点",[0,1.65,-.126],.74,.16,"#f4e3be",true);
  raisedArrow(decor,2.09,-.126,"STRAIGHT",0xefdba5,true);
  const wait=new T.Group();decor.add(wait);
  panel(wait,[.09,.30,.05],[0,2.19,.146],0xffb95c).material=new T.MeshLambertMaterial({color:0xffbc52,emissive:0xffa33a,emissiveIntensity:.82});
  panel(wait,[.092,.094,.05],[0,1.965,.146],0xffb95c).material=new T.MeshLambertMaterial({color:0xffbc52,emissive:0xffa33a,emissiveIntensity:.82});
  const statuses=Object.fromEntries(Object.entries(notice).map(([key,label])=>
    [key,text(decor,label,[0,1.63,.134],.91,.16,key==="opened"?"#e0e8bd":"#ffcb69")]));
  const options=Object.fromEntries(branches.map(k=>{
    const group=new T.Group();decor.add(group);
    raisedArrow(group,2.06,.132,routes[k].direction,k==="main"?0xb8fde3:0xa7d6ff);
    text(group,routes[k].name,[0,1.79,.126],.68,.098,"#e5ecdc");
    return [k,group];
  })) as Record<RailBranch,T.Group>;
  const stand=new T.Group();decor.add(stand);stand.position.set(-.26,.45,.19);
  panel(stand,[.42,.22,.26],[0,0,0],0x4a5650);
  const lever=new T.Group();lever.position.set(.02,.08,.08);stand.add(lever);
  panel(lever,[.07,.65,.08],[0,.32,0],0xc18b53);
  panel(lever,[.21,.073,.095],[0,.65,0],0xe3c787);
  panel(stand,[.08,.082,.49],[.23,.01,.22],0x676b56);
  const indicator=junctionActuation();
  return {indicator,routes,draw({occupied,denied}:{occupied:boolean;denied:boolean}){
    const state=indicator.view();
    const status=denied?"denied":occupied?"locked":state.settled?"opened":state.commanded?"travel":"hold";
    lever.rotation.z=state.position;
    for(const k of branches)options[k].visible=state.settled===k;
    for(const [k,object] of Object.entries(statuses))object.visible=k===status;
    wait.visible=state.settled===null;
    const visible=branches.find(k=>options[k].visible)??null;
    return {display:visible?routes[visible].direction:"WARN",branch:visible,indicated:state.settled,
      travel:state.commanded!==null&&state.settled===null,lever:lever.rotation.z,status,
      distances:{s:line.switchM+.94,x:post.x,y:post.y,z:post.z}};
  }};
}
