import * as T from "three";
import {table,terminalLine} from "./rail-terminal";
import {railSteels} from "./rail-volume";
const V=T.Vector3, Q=T.Quaternion, UP=new V(0,1,0);
const cube=new T.BoxGeometry(1,1,1);
function makeBox(group:T.Group,size:[number,number,number],p:[number,number,number],color:number){
  const m=new T.Mesh(cube,new T.MeshLambertMaterial({color}));
  m.scale.set(...size);m.position.set(...p);group.add(m);
  return m;
}
function cylinder(group:T.Group,r:number,h:number,y:number,color:number){
  const m=new T.Mesh(new T.CylinderGeometry(r,r,h,48),new T.MeshLambertMaterial({color}));
  m.position.y=y;group.add(m);return m;
}
export function terminalStationSign(group:T.Group,label:string,where:T.Vector3,q:T.Quaternion){
  const c=document.createElement("canvas");c.width=384;c.height=96;
  const a=c.getContext("2d")!;a.fillStyle="#183533";a.fillRect(0,0,384,96);
  a.strokeStyle="#dbb879";a.lineWidth=6;a.strokeRect(3,3,378,90);
  a.font="bold 61px system-ui, sans-serif";a.textAlign="center";a.textBaseline="middle";a.fillStyle="#fff0b3";
  a.fillText(label,192,49,368);
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
  const plaque=new T.Mesh(new T.PlaneGeometry(1.24,.31),new T.MeshBasicMaterial({map,side:T.DoubleSide}));
  const o=new T.Group();o.position.copy(where);o.quaternion.copy(q);group.add(o);
  makeBox(o,[.11,1.43,.12],[0,.64,0],0x554e45);
  makeBox(o,[1.29,.36,.15],[0,1.34,0],0x554e45);
  plaque.position.set(0,1.34,.078);o.add(plaque);
}
export function mountRailRotor(parent:T.Group,style:{center:readonly [number,number,number];radiusM:number;gaugeM:number},deckFloor:(p:T.Vector3,r:number,h:number)=>void){
  const base=new T.Group();base.position.set(...style.center);parent.add(base);
  const plate=new T.Group();base.add(plate);
  const r=style.radiusM;
  cylinder(base,r+.19,.20,-.335,0x5a625c); // anchored stone collar
  cylinder(base,r+.025,.14,-.220,0x343936); // running rim under deck
  cylinder(plate,r-.018,.156,-.057,0x555755); // actual continuous circular platform
  cylinder(plate,.29,.22,-.207,0xaa804a); // visible axis/cap
  deckFloor(base.position.clone().add(new V(0,-.057,0)),r-.018,.156);
  const sleepers=[],mat=new T.MeshLambertMaterial({color:0x88684c});
  for(let s=-r+.24;s<r;s+=.53)sleepers.push(s);
  const beds=new T.InstancedMesh(cube,mat,sleepers.length),mx=new T.Matrix4();
  for(const [i,s] of sleepers.entries())beds.setMatrixAt(i,mx.compose(new V(s,.055,0),new Q(),new V(.245,.102,1.72)));
  beds.computeBoundingSphere();plate.add(beds);
  for(const side of [-1,1]){
    for(const rail of railSteels)makeBox(plate,[2*r-.024,rail.height,rail.width],[0,rail.y,side*style.gaugeM*.5],rail.color);
    makeBox(plate,[2*r-.14,.10,.19],[0,.085,side*1.19],0x715742);
    for(const x of [-3.8,-2.1,2.1,3.8]){
      makeBox(plate,[.06,.17,.48],[x,.075,side*1.00],0xb39059);
    }
  }
  for(const f of [1,-1])makeBox(plate,[.08,.12,.91],[f*(r-.045),.075,0],0xd6ac62);
  return {base,plate,draw:(yaw:number)=>{plate.rotation.y=-yaw;return -plate.rotation.y;}};
}
export function mountRailTerminal(parent:T.Group,deckFloor:(p:T.Vector3,r:number,h:number)=>void){
  const rotor=mountRailRotor(parent,{center:table.centre,radiusM:table.radiusM,gaugeM:terminalLine.gaugeM},deckFloor);
  const base=rotor.base;
  // Two fixed socket boxes, each with its own status and physical deck seam.
  const locks:[T.Mesh<T.BoxGeometry,T.MeshLambertMaterial>,number][]=[];
  for(const [index,port] of [table.inSock,table.outSock].entries()){
    const pos=new V(...port).sub(base.position);
    const yaw=index===0?table.entryHeading:table.returnHeading;
    const outward=new V(pos.x,0,pos.z).normalize(),side=outward.clone().cross(UP);
    const frame=new T.Group();frame.position.copy(pos).addScaledVector(side,1.13);
    frame.rotation.y=-yaw;base.add(frame);
    makeBox(frame,[.44,.31,.43],[0,.045,0],0x465559);
    const pin=makeBox(frame,[.08,.26,.08],[0,.24,0],0x9ed6a9);
    locks.push([pin,index]);
  }
  const signQ=new Q().setFromAxisAngle(UP,Math.PI/2);
  terminalStationSign(parent,"出发站",new V(3,142.48,3.68),signQ);
  terminalStationSign(parent,"归谷站",new V(2.10,142.48,-8.43),new Q().setFromAxisAngle(UP,-Math.PI/2));
  terminalStationSign(parent,"转盘台",new V(31.45,141.61,2.74),signQ);
  return {draw(heading:number,state:string,locked:boolean){
    const yaw=rotor.draw(heading); // rotated object, not a separate cart animation
    const returning=state==="return";
    for(const [pin,i] of locks){
      const engaged=locked&&i===Number(returning);
      pin.position.y=engaged?.16:.36;
      pin.material.color.setHex(engaged?0x91da9e:0xdda573);
      pin.material.emissive.setHex(engaged?0x387a45:0x50250d);
    }
    // Read back actual rendered orientation for old/new motion comparisons.
    return yaw;
  }};
}
