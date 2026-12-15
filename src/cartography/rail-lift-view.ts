import * as T from "three";
import type {RailLiftSpec,RailLiftView} from "./rail-lift";
import {railSteels} from "./rail-volume";

type V3=[number,number,number];
type Kind="tower"|"deck"|"rail"|"gate"|"counterweight";
type ColliderFactory=(world:T.Vector3,size:V3,yaw:number,kind:Kind)=>{
 setTranslation(p:{x:number;y:number;z:number}):void;
};
const V=T.Vector3,geo=new T.BoxGeometry(1,1,1);
/** Local X follows the existing rail frame. The callback creates actual
 * same-sized obstacles/supports and can register each kind with host filters. */
export function mountRailLift(scene:T.Group,spec:RailLiftSpec,colliderFactory:ColliderFactory){
  const structure=new T.Group();scene.add(structure);
  structure.position.set(...spec.center);
  const yaw=-Math.atan2(spec.forward[2],spec.forward[0]);
  structure.rotation.y=yaw;
  const deck=new T.Group(),rear=new T.Group(),front=new T.Group(),weight=new T.Group();
  structure.add(deck,weight);deck.add(rear,front);
  const materials=new Map<number,T.MeshLambertMaterial>();
  const material=(color:number)=>{
    if(!materials.has(color))materials.set(color,new T.MeshLambertMaterial({color}));
    return materials.get(color)!;
  };
  const tracked:{mesh:T.Mesh;collider:ReturnType<ColliderFactory>;last:T.Vector3}[]=[];
  function box(root:T.Group,pos:V3,size:V3,color:number,kind?:Kind){
    const m=new T.Mesh(geo,material(color));m.position.set(...pos);m.scale.set(...size);root.add(m);
    if(kind){
      const world=m.getWorldPosition(new V()),collider=colliderFactory(world,size,yaw,kind);
      if(root!==structure)tracked.push({mesh:m,collider,last:world.clone()});
    }
    return m;
  }
  const r=spec.deckLengthM*.5,w=spec.widthM*.5,h=spec.riseM,z=w+.36,beam=h+3.18;
  const tower=0x58686a,base=0x4a514b,metal=0x688087,timber=0x8b6748,warning=0xebae55;
  // Each guide/tower post takes load to a visible plinth. Nothing in either
  // entrance projects into the two running rail profiles.
  for(const x of [-r+.37,r-.37]){
    for(const side of [-1,1]){
      box(structure,[x,-.25,side*z],[.49,.42,.56],base,"tower");
      box(structure,[x,beam*.5,side*z],[.19,beam,.22],tower,"tower");
      box(structure,[x,(h+2.55)*.5,side*(w+.15)],[.072,h+2.55,.095],metal,"tower");
      box(deck,[x,.22,side*(w+.09)],[.30,.466,.21],0x6d8587,"deck");
    }
    box(structure,[x,beam,0],[.22,.24,2*z+.27],tower,"tower");
  }
  for(const side of [-1,1]){
    box(structure,[0,beam,side*z],[2*r,.24,.25],tower,"tower");
    box(structure,[0,beam-1.03,side*z],[2*r-.32,.13,.17],tower,"tower");
    box(deck,[0,-.16,side*(w-.085)],[2*r-.024,.31,.22],metal,"deck");
    box(deck,[0,.47,side*(w-.065)],[2*r-.32,.075,.08],warning,"gate");
    for(const x of [-r+.38,0,r-.38])
      box(deck,[x,.23,side*(w-.064)],[.072,.51,.08],tower,"gate");
  }
  // The actual visible carrying deck has the only floor collider. Steel
  // running head/web/base below also have their own exact-sized geometry.
  box(deck,[0,-.085,0],[2*r-.024,.163,2*w-.055],timber,"deck");
  for(let x=-r+.24;x<r;x+=.51)box(deck,[x,.052,0],[.235,.105,1.8],timber);
  for(const s of [-1,1])for(const p of railSteels)
    box(deck,[0,p.y,s*spec.gaugeM*.5],[2*r-.021,p.height,p.width],p.color,"rail");
  for(const [g,x] of [[rear,-r+.125],[front,r-.125]] as const){
    g.position.set(x,.04,0);
    for(const dy of [.28,.68,1.08])box(g,[0,dy,0],[.11,.105,2*w-.21],warning,"gate");
    for(const s of [-1,1])box(g,[0,.68,s*(w-.13)],[.123,1.22,.115],metal,"gate");
  }
  // Game-grade cable/sheave and guided counterweight. These are visual, not
  // real tension simulation. The counterweight housing stays on the outside.
  const capR=.29,sheaveMat=material(0x846f56);
  for(const x of [-r+.42,r-.42]){
    const cap=new T.Mesh(new T.CylinderGeometry(capR,capR,.18,14),sheaveMat);
    cap.position.set(x,beam-.265,z+.04);cap.rotation.x=Math.PI/2;structure.add(cap);
  }
  for(const side of [-1,1])box(structure,[side*.45,(beam-.3)/2,z+.57],[.077,beam-.30,.085],tower,"tower");
  box(weight,[0,.47,z+.57],[.77,.66,.30],0x796654,"counterweight");
  const cableA=box(structure,[0,1,0],[.027,1,.027],0x3a3d3b);
  const cableB=box(structure,[0,1,0],[.027,1,.027],0x3a3d3b);
  const cables=(m:T.Mesh,atX:number,atZ:number,y0:number,y1:number)=>{
    m.position.set(atX,(y0+y1)*.5,atZ);m.scale.y=Math.max(.002,y1-y0);
  };
  const p=new V();
  function draw(state:RailLiftView){
    deck.position.y=state.heightM;
    // Visible rigid gates lift up and are no longer traversable obstacles
    // when fully overhead. Their collision never opens invisibly.
    rear.position.y=.04+(1-state.gate.rear)*2.18;
    front.position.y=.04+(1-state.gate.front)*2.18;
    weight.position.y=h-state.heightM;
    cables(cableA,-r+.42,z-.09,.48+state.heightM,beam-.24);
    cables(cableB,r-.42,z+.57,weight.position.y+.78,beam-.24);
    structure.updateMatrixWorld(true);
    for(const entry of tracked){
      entry.mesh.getWorldPosition(p);
      if(entry.last.distanceToSquared(p)>1e-12){
        entry.last.copy(p);entry.collider.setTranslation({x:p.x,y:p.y,z:p.z});
      }
    }
    return {platformY:deck.getWorldPosition(new V()).y,rearY:rear.position.y,frontY:front.position.y,
      colliders:tracked.length,clear:state.boardOpen||state.releaseOpen};
  }
  draw({heightM:0,gate:{rear:0,front:1},boardOpen:true,releaseOpen:false} as RailLiftView);
  return {draw,structure};
}
