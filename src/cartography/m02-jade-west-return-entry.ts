import {originalJadeWater} from "./m02-jade-south-entry";
import R from "@dimforge/rapier3d-compat";
import * as T from "three";
import oldRaw from "../../studio/examples/m02/jade-south.route.json";
import oldWorks from "../../studio/examples/m02/jade-south.earthwork.json";
import candidate from "../../studio/examples/m02/jade-west-return.geometry.json";
import {mountM02Earthwork,type EarthStrip} from "./m02-earthwork-mount";
import {bindM02Map} from "./m02-atlas-mount";
import {mountWorldRail,type WorldRailPlatform} from "./m02-world-ride";
import {composeRailServiceAtlas,railServicePlan} from "./rail-service-atlas";
import {compileM02ThroughService} from "./m02-through-service";
import {surveyRailRegion,type RailRegionSpec,type RailPortPin} from "./rail-region";
import type {RailVec} from "./rail-line";
import {height} from "../land";
import {waters} from "./water/map";
import {jadeBankRequested,mountJadeBankExtension} from "./m02-jade-bank-native-extension";
import {hash} from "../core/protocol";

export function mountM02Landscape(){} // protected shore and S4 retain original sources
type Host=Omit<Parameters<typeof mountWorldRail>[0],"spec"|"infrastructure"|"through">;
const V=T.Vector3,Q=T.Quaternion,up=new V(0,1,0);
const pin=(p:RailPortPin):RailPortPin=>({regionId:p.regionId,portId:p.portId,revision:p.revision,fingerprint:p.fingerprint});

export async function compileJadeReturn() {
 const original=oldRaw.map as unknown as RailRegionSpec, raw=candidate.map as unknown as RailRegionSpec;
 if(original.id!=="m02.jade-south"||raw.links.length||candidate.construction.terrainChanges||candidate.construction.submergedPiers)
  throw Error("Jade West crossing has an unapproved world or boundary");
 // Normalize the new run to west-to-east so the old run, original geometry
 // fingerprint, old stops and save identity remain byte-for-byte unchanged.
 const a=raw.runs[0], length=candidate.measurements.lengthM;
 const reversed={...a,edges:a.edges.slice().reverse().map(e=>({...e,points:e.points.slice().reverse() as unknown as typeof e.points}))};
 const proposed:RailRegionSpec={...raw,runs:[reversed],stops:raw.stops.map(p=>({...p,sM:length-p.sM})),
  ports:raw.ports.map(p=>({...p,end:p.end==="start"?"end" as const:"start" as const})),
  lines:[{id:"m02.jade-west-return.line",title:"栖月西岸接续",runs:[a.id]}],devices:[],resources:[],links:[]};
 const [fromRegion,toRegion]=await Promise.all([surveyRailRegion(proposed,"world"),surveyRailRegion(original,"world")]);
 const send=fromRegion.ports.find(p=>p.id===candidate.seam.newPortId),accept=toRegion.ports.find(p=>p.id===candidate.seam.oldPortId);
 if(!send||!accept||send.end!=="end"||accept.end!=="start")throw Error("Jade West incorrect directed access");
 const extension=proposed;
 const existingWithWitness={...original,links:[{id:"m02.jade-west-return.jade-pin",from:pin(send),to:pin(accept)}]};
 const service=await compileM02ThroughService([extension,existingWithWitness]);
 const oldHome=service.berths.find(s=>s.id==="m02.jade-south.west");
 if(!oldHome||service.seams.length!==1||!service.index.links.every(e=>e.gapM<.001&&e.tangentDot>.99985))
  throw Error("Jade West physical pins are not aligned");
 return {original,extension,service:{...service,line:{...service.line,homeM:oldHome.sM}}};
}
export async function openM02WorldRail(o:Host,bind=true){
 if(!bind&&(import.meta.env.VITE_WS_U01_G!=="1"||o.combined!==true||!o.claimBlocked))throw Error("Missing U01 combined rider guard");
 if(import.meta.env.VITE_WS_M02_JADE_RETURN!=="1")throw Error("Jade West requires isolated candidate flag");
 const {original,extension,service,infrastructure,attest}=await mountJadeReturnInfrastructure(o,bind);
 const chart=composeRailServiceAtlas(service.index,service.order);
 const runtime=await mountWorldRail({...o,spec:extension,installJadeBank:jadeBankRequested?(lane,parts)=>mountJadeBankExtension(o.phys.world,o.scene,lane,parts):undefined,vehicleId:original.id+".cart",infrastructure,
   through:{service,atlas:chart.atlas,selected:(a,b,g)=>railServicePlan(chart,a,b,g)}});
 await attest();
 if(import.meta.env.VITE_WS_U01_WEST_CHAIN){
   const {mountClosedWestChain}=await import("./m02-west-chain-scene");
   await mountClosedWestChain(o.phys,o.scene,o.canvas);
 }else if(import.meta.env.VITE_WS_U01_WEST_REV2_INSPECT==="1"){
   const {inspectM02WestRev2}=await import("./m02-west-rev2-inspection");
   await inspectM02WestRev2(o.phys,o.scene,o.canvas);
 }
 if(bind)bindM02Map(runtime);return runtime;
}
export async function mountJadeReturnInfrastructure(o:Host,bind=false){
 if(import.meta.env.VITE_WS_M02_JADE_RETURN!=="1")throw Error("Jade West requires isolated candidate flag");
 const {original,extension,service}=await compileJadeReturn();
 const dockRaw=candidate.construction.stops[0], berth=service.berths.find(b=>b.id===dockRaw.id)!;
 const platform:WorldRailPlatform={id:dockRaw.id,title:dockRaw.title,sM:berth.sM,side:-1,center:dockRaw.platform.center as unknown as RailVec};
 const floors0=oldRaw.construction.stops.map(p=>({id:p.id,title:original.stops.find(s=>s.id===p.id)!.title,
  sM:service.berths.find(s=>s.id===p.id)!.sM,side:p.platform.side,center:p.platform.center})) as unknown as WorldRailPlatform[];
 const old=new Map<number,string>(),finger=(c:R.Collider)=>JSON.stringify([c.translation(),c.rotation(),c.isEnabled(),c.isSensor()]);
 o.phys.world.forEachCollider(c=>old.set(c.handle,finger(c)));
 const protect=()=>JSON.stringify(Array.from({length:69},(_,i)=>Array.from({length:31},(_,j)=>{
  const x=135+i*.5,z=194+j*.5,w=waters.surface(x,z,10.35);return [height(x,z),w?.body.id,w?.surfaceY,w?.bedY,w?.depth];
 })));
 if(oldWorks.fixtureSha256!=="237d6e3c65f05d909bd05c1368dfd6e29682e9cdbc2180e6f21c576946f86f9a"||
    oldWorks.benches.length||oldWorks.strips.length!==5||original.links.length||original.devices.length||
    Math.abs(service.order[1].s1-service.order[1].s0-31.5)>1e-7)throw Error("Changed original Jade geography");
 const originalBefore=originalJadeWater(),before=protect(),legacy=mountM02Earthwork(o.scene,o.phys,oldWorks.strips as unknown as EarthStrip[],floors0);
 const floor=new Set<R.Collider>(),supports=new Set<R.Collider>(legacy.supports),root=new T.Group();root.name="m02.jade-west-return.forge";
 const materials={rail:new T.MeshLambertMaterial({color:0x706351,side:T.DoubleSide}),walk:new T.MeshLambertMaterial({color:0x7c6753,side:T.DoubleSide}),steel:new T.MeshLambertMaterial({color:0x424a48}),wood:new T.MeshLambertMaterial({color:0x735d43}),stone:new T.MeshLambertMaterial({color:0x7e7567})};
 const strip=(name:string,rows:readonly {left:readonly number[];right:readonly number[]}[],mat:T.Material)=>{
   const vertices=rows.flatMap(p=>[...p.left,...p.right]),indices:number[]=[];
   for(let k=0;k+1<rows.length;k++){const j=2*k;indices.push(j,j+2,j+1,j+1,j+2,j+3);}
   const geo=new T.BufferGeometry(); geo.setAttribute("position",new T.Float32BufferAttribute(vertices,3));geo.setIndex(indices);geo.computeVertexNormals();
   const m=new T.Mesh(geo,mat);m.name=name;root.add(m);
   const c=o.phys.world.createCollider(R.ColliderDesc.trimesh(new Float32Array(vertices),new Uint32Array(indices),R.TriMeshFlags.FIX_INTERNAL_EDGES));
   supports.add(c);
 };
 for(const st of candidate.construction.strips)strip(st.id,st.rows,materials.rail);
 strip("west-bank.bevel-step-surface",dockRaw.approach.rows,materials.walk);
 // The truss members and the dry feet are shared visible/collision geometry.
 // No earth sidewalls, water-height collision sheets or unbounded columns.
 for(const p of candidate.construction.parts){
  const a=new V(p.from[0],p.from[1],p.from[2]), b=new V(p.to[0],p.to[1],p.to[2]),d=b.clone().sub(a), len=d.length(), at=a.clone().add(b).multiplyScalar(.5);
  const rotation=new Q().setFromUnitVectors(up,d.normalize());
  const mat=p.id.startsWith("girder")?materials.steel:p.role==="mountable-tread"||p.role.includes("walking")||p.role==="boarding-floor"?materials.wood:materials.stone;
  const mesh=new T.Mesh(new T.BoxGeometry(p.widthM,len,p.depthM),mat);mesh.name=p.id;mesh.position.copy(at);mesh.quaternion.copy(rotation);root.add(mesh);
  const c=o.phys.world.createCollider(R.ColliderDesc.cuboid(p.widthM/2,len/2,p.depthM/2).setTranslation(at.x,at.y,at.z).setRotation(rotation));
  supports.add(c);if(p.id==="west-bank.deck")floor.add(c);
 }
 if(floor.size!==1)throw Error("Jade West missing surveyed boarding surface");
 o.scene.add(root);o.phys.world.updateSceneQueries();
 const infrastructure={platforms:[platform,...legacy.platforms],floors:new Map([...legacy.floors,[platform.id,floor]]),supports};
 async function attest(){
 for(const [handle,value] of old){const c=o.phys.world.getCollider(handle);if(!c||finger(c)!==value)throw Error("Jade West changed original collider");}
 if(protect()!==before||originalJadeWater()!==originalBefore)throw Error("Jade West changed original hydrology");
 const d=o.canvas.dataset;
 d.m02JadeReturn=bind?"isolated":"combined";
 d.m02JadeReturnProtectedWater=await hash(before);
 d.m02ProtectedWater=bind?d.m02JadeReturnProtectedWater:await hash(originalBefore);
 d.m02JadeLine=original.runs[0].id;d.m02JadeOldColliders=String(old.size);
 o.canvas.dataset.m02ClosedOuterPort="m02.jade-west-return.future-west";o.canvas.dataset.m02JadeReturnOldColliders=String(old.size);
 }
 return {original,extension,service,infrastructure,attest};
}
