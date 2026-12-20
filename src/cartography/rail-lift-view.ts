import * as T from "three";
import type {RailLiftSpec,RailLiftView} from "./rail-lift";
import {railSteels} from "./rail-volume";
import type {LongShaftPlan} from "../../studio/forge/m02-long-shaft";

type V3=[number,number,number];
type Kind="tower"|"deck"|"rail"|"gate"|"counterweight";
type Segment=Readonly<{bay:number;role:"upright"|"guide"}>;
type ColliderFactory=(world:T.Vector3,size:V3,yaw:number,kind:Kind,segment?:Segment)=>{
 setTranslation(p:{x:number;y:number;z:number}):void;
};
const V=T.Vector3,geo=new T.BoxGeometry(1,1,1);
/** Local X follows the existing rail frame. The callback creates actual
 * same-sized obstacles/supports and can register each kind with host filters. */
export function mountRailLift(scene:T.Group,spec:RailLiftSpec,colliderFactory:ColliderFactory,gateLiftM=2.18,
    labBays?:LongShaftPlan["sections"]){
  if(!Number.isFinite(gateLiftM)||gateLiftM<2.18||gateLiftM>2.70)throw Error("Lift cabin gate travel outside preview bounds");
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
  function box(root:T.Group,pos:V3,size:V3,color:number,kind?:Kind,segment?:Segment){
    const m=new T.Mesh(geo,material(color));m.position.set(...pos);m.scale.set(...size);root.add(m);
    if(kind){
      const world=m.getWorldPosition(new V()),collider=colliderFactory(world,size,yaw,kind,segment);
      if(root!==structure)tracked.push({mesh:m,collider,last:world.clone()});
    }
    return m;
  }
  const r=spec.deckLengthM*.5,w=spec.widthM*.5,h=spec.riseM,z=w+.36,beam=h+3.18;
  const tower=0x58686a,base=0x4a514b,metal=0x688087,timber=0x8b6748,warning=0xebae55;
  const overlaps:{id:string;a:T.Mesh;b:T.Mesh}[]=[];
  const tie=(id:string,a:T.Mesh,b:T.Mesh)=>overlaps.push({id,a,b});
  // Load path: anchored base → plinth/upright → brackets/guide →
  // movable shoe and gusset → continuous deck sill.
  const shoes:{side:number;knee:T.Mesh;shoe:T.Mesh;jaw:T.Mesh;guides:T.Mesh[]}[]=[];
  const bracing:{side:number;bay:number;mesh:T.Mesh}[]=[];
  for(const x of [-r+.37,r-.37]){
    for(const side of [-1,1]){
      const pad=box(structure,[x,-.43,side*z],[.74,.22,.72],base,"tower");
      const plinth=box(structure,[x,-.16,side*z],[.49,.37,.49],base,"tower");
      const guideZ=side*(w+.155),guideH=h+2.55;
      function sections(role:Segment["role"],zz:number,ht:number,dx:number,dz:number,color:number){
        if(!labBays)return [box(structure,[x,ht*.5-.055,zz],[dx,ht+.11,dz],color,"tower")];
        return labBays.map(({index,lowM,highM})=>{
          // Fish-plated 120mm lap; load transfer surfaces are physical steel,
          // not a gap disguised by a continuous rendered vertical line.
          const lo=index===0?-.11:lowM-.06,hi=index===labBays.length-1?ht:highM+.06;
          return box(structure,[x,(lo+hi)/2,zz],[dx,hi-lo,dz],color,"tower",{bay:index,role});
        });
      }
      const posts=sections("upright",side*z,beam,.19,.22,tower);
      const guides=sections("guide",guideZ,guideH,.082,.095,metal);
      tie("foundation/plinth",pad,plinth);tie("plinth/upright",plinth,posts[0]);
      if(labBays)for(let i=1;i<posts.length;i++){
        const joint=labBays[i].lowM;
        const jacket=box(structure,[x,joint,side*z],[.238,.24,.28],0x48565c,"tower");
        tie("segmented-upright/lower-jacket",posts[i-1],jacket);
        tie("segmented-upright/upper-jacket",posts[i],jacket);
        tie("segmented-guide/lap",guides[i-1],guides[i]);
        let strut=bracing.find(x=>x.side===side&&x.bay===i)?.mesh;
        if(!strut){
          strut=box(structure,[0,joint,side*z],[2*(r-.37)+.02,.16,.17],tower,"tower");
          bracing.push({side,bay:i,mesh:strut});
        }
        tie("segmented-side-brace/upright",strut,posts[i]);
      }
      const feeds=labBays?
        [...labBays.flatMap(({lowM,highM,index})=>[
          {yy:lowM+.26,index},{yy:highM-.31,index}]),
         {yy:h+.59,index:posts.length-1},{yy:h+1.88,index:posts.length-1}]:
        [.26,h*.45+.52,h+.59,h+1.88].map(yy=>({yy,index:0}));
      for(const {yy,index} of feeds){
        const bracket=box(structure,[x,yy,side*(w+.322)],[.175,.13,.166],0x789092,"tower");
        const tab=box(structure,[x,yy,side*(w+.225)],[.050,.11,.070],0x789092,"tower");
        tie("upright/bracket",posts[index],bracket);tie("bracket/tab",bracket,tab);tie("tab/guide",tab,guides[index]);
      }
      const knee=box(deck,[x,.022,side*(w+.015)],[.34,.44,.38],0x536b6b,"deck");
      const shoe=box(deck,[x,.21,side*(w+.105)],[.31,.38,.113],0x98a59c,"deck");
      // Bronze jaw cheeks embrace the rail's face; the shaft is not a
      // separate dangling plate. Cross-sections stay outside the wagon.
      let jaw:T.Mesh|undefined;
      for(const sign of [-1,1])jaw=box(deck,[x+sign*.054,.21,guideZ],[.033,.28,.142],0xb18c55,"deck");
      tie("knee/shoe",knee,shoe);tie("shoe/jaw",shoe,jaw!);
      shoes.push({side,knee,shoe,jaw:jaw!,guides});
    }
    box(structure,[x,beam,0],[.22,.24,2*z+.27],tower,"tower");
  }
  for(const side of [-1,1]){
    box(structure,[0,beam,side*z],[2*r,.24,.25],tower,"tower");
    box(structure,[0,beam-1.03,side*z],[2*r-.32,.13,.17],tower,"tower");
    const sill=box(deck,[0,-.16,side*(w-.085)],[2*r-.024,.31,.22],metal,"deck");
    for(const shoe of shoes.filter(q=>q.side===side))tie("sill/knee",sill,shoe.knee);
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
  // Each line is one continuous rendered path, not a force model:
  // deck eye → vertical tangent → over the sheave → tangent → weight eye.
  const capR=.30,capY=beam-.42,ropeRadius=.015, deckEyeY=.55, weightEyeY=.87;
  const ropes:{side:number;arc:T.Mesh;cabin:T.Mesh;counter:T.Mesh;cabinEye:T.Mesh;counterEye:T.Mesh;sheave:T.Mesh}[]=[];
  const cableGeo=new T.CylinderGeometry(ropeRadius,ropeRadius,1,7);
  const cableMat=material(0x443e36);
  for(const side of [-1,1]){
    const cZ=side*(w+.025),cwZ=side*(w+.625),mid=(cZ+cwZ)*.5;
    const sheave=new T.Mesh(new T.CylinderGeometry(capR-.012,capR-.012,.13,24),material(0x846f56));
    sheave.position.set(0,capY,mid);sheave.rotation.z=Math.PI/2;structure.add(sheave);
    const hangerL=box(structure,[-.156,beam-.165,mid],[.052,.54,.17],tower,"tower");
    const hangerR=box(structure,[.156,beam-.165,mid],[.052,.54,.17],tower,"tower");
    const axle=box(structure,[0,capY,mid],[.37,.065,.065],metal,"tower");
    tie("hanger/axle",hangerL,axle);tie("hanger/axle",hangerR,axle);
    const stool=box(deck,[0,.18,cZ],[.19,.64,.15],metal,"deck");
    const cabinEye=box(deck,[0,deckEyeY,cZ],[.11,.18,.097],0xb0a184,"deck");
    tie("deck/eye",stool,cabinEye);
    for(const sx of [-1,1])box(structure,[sx*.39,(beam-.3)/2,cwZ],[.075,beam-.30,.105],tower,"tower");
    const block=box(weight,[0,.47,cwZ],[.75,.66,.30],0x796654,"counterweight");
    const counterEye=box(weight,[0,weightEyeY,cwZ],[.10,.17,.095],0xb0a184,"counterweight");
    tie("counterweight/eye",block,counterEye);
    const path=new class extends T.Curve<T.Vector3>{
      constructor(){super();}
      getPoint(t:number,target=new V()){
        const a=Math.PI*t;
        return target.set(0,capY+capR*Math.sin(a),mid-side*capR*Math.cos(a));
      }
    }();
    const arc=new T.Mesh(new T.TubeGeometry(path,20,ropeRadius,7,false),cableMat);structure.add(arc);
    const cabin=new T.Mesh(cableGeo,cableMat),counter=new T.Mesh(cableGeo,cableMat);structure.add(cabin,counter);
    ropes.push({side,arc,cabin,counter,cabinEye,counterEye,sheave});
  }
  const extend=(m:T.Mesh,z:number,y0:number,y1:number)=>{
    m.position.set(0,(y0+y1)*.5,z);m.scale.y=y1-y0;
  };
  function contact(a:T.Mesh,b:T.Mesh){
    const yy=(m:T.Mesh)=>m.position.y+(m.parent===deck?deck.position.y:m.parent===weight?weight.position.y:0);
    const d=[Math.abs(a.position.x-b.position.x),Math.abs(yy(a)-yy(b)),Math.abs(a.position.z-b.position.z)];
    return Math.min(...[0,1,2].map(i=>(a.scale.getComponent(i)+b.scale.getComponent(i))*.5-d[i]));
  }
  const p=new V();
  function draw(state:RailLiftView){
    deck.position.y=state.heightM;
    // Visible rigid gates lift up and are no longer traversable obstacles
    // when fully overhead. Their collision never opens invisibly.
    rear.position.y=.04+(1-state.gate.rear)*gateLiftM;
    front.position.y=.04+(1-state.gate.front)*gateLiftM;
    weight.position.y=h-state.heightM;
    for(const rope of ropes){
      extend(rope.cabin,rope.cabinEye.position.z,deckEyeY+deck.position.y,capY);
      extend(rope.counter,rope.counterEye.position.z,weightEyeY+weight.position.y,capY);
    }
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
  // Test readback derives from the mounted mesh centers/sizes and actual
  // rendered curve; it is not used to advance or authorize the mechanism.
  function assembly(){
    return {contacts:overlaps.map(e=>({id:e.id,overlapM:contact(e.a,e.b)})),
      sliding:shoes.map(s=>Math.max(...s.guides.map(g=>contact(g,s.jaw)))),
      ropes:ropes.map(r=>{
        const path=(r.arc.geometry as T.TubeGeometry).parameters.path;
        const end=(m:T.Mesh,dy:number)=>m.position.clone().addScaledVector(new V(0,1,0),dy*m.scale.y*.5);
        const eye=(m:T.Mesh,dy:number)=>m.position.clone().add(new V(0,dy,0));
        return {cabinEyeGapM:end(r.cabin,-1).distanceTo(eye(r.cabinEye,deck.position.y)),
          cabinTangentGapM:end(r.cabin,1).distanceTo(path.getPoint(0)),
          counterTangentGapM:end(r.counter,1).distanceTo(path.getPoint(1)),
          counterEyeGapM:end(r.counter,-1).distanceTo(eye(r.counterEye,weight.position.y)),
          grooveGapM:path.getPoint(.5).distanceTo(r.sheave.position)-ropeRadius-
            (r.sheave.geometry as T.CylinderGeometry).parameters.radiusTop};
      })};
  }
  return {draw,structure,assembly};
}
