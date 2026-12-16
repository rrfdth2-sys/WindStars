import * as T from "three";
import R from "@dimforge/rapier3d-compat";
import {SaveBook,legacyView} from "../src/core/save";
import {localRailCandidateStorage} from "../src/core/m02-save-scope";
import {hash} from "../src/core/protocol";
import {mountShaftFixture,profiles} from "./m02-long-shaft-fixture";

const selection=Number(new URLSearchParams(location.search).get("rise")??20);
const plan=(()=>{
 const selected=profiles.find(p=>p.riseM===selection);
 if(!selected)throw Error("No compiled isolated profile");
 return selected;
})();
await R.init();
const scene=new T.Scene();scene.background=new T.Color(0x293d4a);
const stage=new T.Group();scene.add(stage);
const sky=new T.HemisphereLight(0xd8edf1,0x7b6149,2.45);scene.add(sky);
const sun=new T.DirectionalLight(0xffe6be,2.2);sun.position.set(8,67,5);scene.add(sun);
const camera=new T.PerspectiveCamera(50,1,.04,260);
const renderer=new T.WebGLRenderer({antialias:false,powerPreference:"low-power"});
document.body.append(renderer.domElement);
function resize(){camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);}
addEventListener("resize",resize);resize();
const world=new R.World({x:0,y:-9.81,z:0}),host=mountShaftFixture(stage,world,plan);
if(!host.audit.positive)throw Error("Mechanical fixture refused positive run");

const storage=localRailCandidateStorage(localStorage,"windstars.m02-long-shaft."+plan.id+"."),
 fp=await hash(JSON.stringify(plan)),save=new SaveBook(storage);
function inspectSave(){
 const p=save.data.position,legacy=legacyView(save.data);
 const matched=storage.getItem("tested-profile.sha256")===fp;
 if(!p||!matched||p.layer!=="L0")return {restored:null,reason:p?"PROFILE_OR_LAYER_MISMATCH":"NONE",legacy,fp};
 for(const [i,s] of (["low","high"] as const).entries()){
   if(p.region!==plan.landingIds[i])continue;
   const actual=host.dockFoot(s);
   if(actual&&Math.hypot(...actual.map((v,i)=>v-p.xyz[i]))<.003)return {restored:p,reason:"PHYSICALLY_SUPPORTED",legacy,fp};
 }
 return {restored:null,reason:"NOT_A_SAFE_FLOOR",legacy,fp};
}
const restored=inspectSave();
let recovered:R.RigidBody|null=null;
if(restored.restored){
 const at=restored.restored.xyz;
 // Cold load never resurrects moving custody. Restore a separate stationary
 // avatar-sized fixture on the surveyed walkable shoulder; the hoist is cold.
 recovered=world.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(at[0],at[1]+.86,at[2]));
 world.createCollider(R.ColliderDesc.capsule(.56,.3),recovered);
 world.updateSceneQueries();
 const marker=new T.Mesh(new T.CylinderGeometry(.28,.28,1.7,10),new T.MeshLambertMaterial({color:0x5adac8}));
 const p=recovered.translation();marker.position.set(p.x,p.y,p.z);stage.add(marker);
}
document.body.dataset.recovery=JSON.stringify({...restored,actualActor:recovered?.translation()??null});
let port=true,overview=false,frames=0;
const button=(id:string)=>document.querySelector<HTMLButtonElement>("#"+id)!;
document.querySelector("#title")!.textContent="M02 长井工程样件 · "+plan.riseM+" m";
const result=(ok:boolean)=>{document.body.dataset.accepted=String(ok);};
button("view").onclick=()=>{overview=!overview;button("view").textContent=overview?"跟随视角":"全井视角";};
button("up").onclick=()=>result(host.ask("high"));
button("down").onclick=()=>result(host.ask("low"));
button("port").onclick=()=>{
 port=!port;host.setPort(port?null:1);button("port").textContent=port?"远端断载":"重载上层";
};
button("cut").onclick=()=>{host.cut();};
button("save").onclick=()=>{
 const r=host.state(),s=r.traction,at=s&&host.dockFoot(s);
 if(!s||!at||!r.pin[s==="low"?0:1]||r.v!==0){result(false);return;}
 const i=s==="low"?0:1;
 save.data.position={region:plan.landingIds[i],layer:"L0",xyz:at,yaw:0};
 const written=save.persist();if(written)storage.setItem("tested-profile.sha256",fp);
 result(written);
};
const say=document.querySelector<HTMLOutputElement>("#status")!;
function frame(){
 // Batched real 60Hz fixed steps only for this engineering screenshot/witness;
 // not a mobile performance measurement and never a giant frame delta.
 for(let j=0;j<12;j++)host.frame();
 const f=host.state(),y=f.y,look=overview?plan.lowerY+plan.riseM*.5:y+1.05;
 camera.position.set(overview?plan.riseM*1.17+7:8,overview?look+plan.riseM*.13:y+4.1,overview?plan.riseM*.31+2:2.45);
 camera.lookAt(0,look,0);
 renderer.render(scene,camera);frames++;
 say.value=f.phase+" · "+f.localM.toFixed(3)+" m · "+(f.traction?"停靠许可":"牵引闭锁");
 document.body.dataset.state=JSON.stringify({...f,renderedFrames:frames,calls:renderer.info.render.calls,
   tris:renderer.info.render.triangles,renderer:renderer.getContext().getParameter(renderer.getContext().VERSION)});
 document.body.dataset.evidence=JSON.stringify(host.proof());
 requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
