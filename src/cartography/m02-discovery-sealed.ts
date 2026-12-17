import * as T from "three";
import R from "@dimforge/rapier3d-compat";
import type {Physics} from "../physics";
import {compileFixedRailLane,type RailEdge,type RailLine} from "./rail-line";
import {compileRailAtlas,type RailAtlasLive} from "./rail-atlas";
import {mountRailTrack} from "./rail-fixed-track";
import {railFrame} from "./rail-volume";
import spec from "../../studio/examples/m02/underground-discovery.sealed.json";

// Geometry-only private world attachment. No station, user save, spawn,
// teleport, route grant, transit actor or new topology. The surveyed blind
// rock pocket already lies below the original top-surface mesh; no portal
// cut is safe before a bounded access route can be examined.
export function mountSealedDiscovery({scene,phys,canvas}:{scene:T.Scene;phys:Physics;canvas:HTMLCanvasElement}){
 if(!import.meta.env.PROD||location.href!=="https://appassets.androidplatform.net/index.html"||
  import.meta.env.VITE_WS_M02_DISCOVERY!=="1"||import.meta.env.VITE_WS_U01_G!=="1"||
  import.meta.env.VITE_WS_U01_V2_COPY!=="1"||spec.portAuthority!==false)throw Error("Private discovery scope required");
 const edges=(spec.edges as unknown as RailEdge[]),run=compileFixedRailLane("main",edges,.18,5,3.2,25);
 if(Math.abs(run.lengthM-121.97377468489685)>1e-6)throw Error("Discovery survey identity mismatch");
 const id="m02.discovery.sealed",line:RailLine={schema:"windstars.rail.gameplay.v1",id,gaugeM:1.06,maxGrade:.18,
  homeM:3,switchM:run.lengthM,routes:{main:run,siding:run}};
 const colors=new Map<number,T.Matrix4[]>(),root=new T.Group();root.name=id;
 let colliders=0;
 const put=(color:number,p:T.Vector3,q:T.Quaternion,size:readonly[number,number,number])=>{
  phys.world.createCollider(R.ColliderDesc.cuboid(size[0]/2,size[1]/2,size[2]/2).setTranslation(p.x,p.y,p.z).setRotation(q));
  const draws=colors.get(color)??[];draws.push(new T.Matrix4().compose(p,q,new T.Vector3(...size)));colors.set(color,draws);colliders++;
 };
 mountRailTrack(line,[],()=>false,true,null,p=>{if(p.kind!=="support")put(p.color,p.position,p.rotation,p.size);},root);
 const piece=(s:number,x:number,y:number,size:readonly[number,number,number],color:number)=>{
  const f=railFrame(run.at(s));put(color,f.p.clone().addScaledVector(f.right,x).addScaledVector(f.u,y),f.q,size);
 };
 const n=Math.ceil(run.lengthM/.28),ds=run.lengthM/n;
 for(let j=0;j<n;j++){
  const s=(j+.5)*ds;
  piece(s,0,-.81,[ds+.13,.95,5.5],0x485055);
  piece(s,0,-.441,[ds+.13,.18,2.35],0x595452);
  piece(s,-2.40,1.24,[ds+.24,3.24,.50],0x465059);
  piece(s,2.40,1.24,[ds+.24,3.24,.50],0x465059);
  piece(s,0,3.15,[ds+.28,.56,5.1],0x42484d);
 }
 for(const s of [0,run.lengthM])piece(s,0,1.25,[.32,3.2,4.1],0x41474b);
 for(const [color,rows] of colors){
  const mesh=new T.InstancedMesh(new T.BoxGeometry(1,1,1),new T.MeshLambertMaterial({color}),rows.length);
  rows.forEach((m,i)=>mesh.setMatrixAt(i,m));mesh.computeBoundingSphere();root.add(mesh);
 }
 scene.add(root);phys.world.updateSceneQueries();
 const at=run.at,cutY=-18;
 let a=0,b=run.lengthM;for(let i=0;i<48;i++){const m=(a+b)/2;if(at(m).position[1]>cutY)a=m;else b=m;}
 const split=(a+b)/2;
 const atlas=compileRailAtlas({id,revision:"sealed-v1",scope:"world",stops:[],runs:[{id:id+".run",lengthM:run.lengthM,direction:"both",at,
  spans:[{id:id+".upper",layer:"L-1",fromM:0,toM:split},{id:id+".lower",layer:"L-2",fromM:split,toM:run.lengthM}]}]});
 const dynamic:RailAtlasLive={id,revision:"sealed-v1",scope:"world",vehicles:[]};
 canvas.dataset.m02Discovery=JSON.stringify({id,phase:"SEALED",routeGrant:false,stops:0,colliders,batches:colors.size,metres:run.lengthM,split});
 return {atlas,dynamic};
}
