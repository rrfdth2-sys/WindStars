import * as T from "three";
import R from "@dimforge/rapier3d-compat";
import type {Physics} from "../physics";
import west from "../../studio/examples/m02/bluedepth-west-trunk.candidate.json";
import northwest from "../../studio/examples/m02/bluedepth-northwest-arc.candidate.json";
import {compileUndergroundChain,type Batch} from "../../studio/forge/m02-underground-batch";
import {railFrame} from "./rail-volume";
import {androidPreviewScope} from "./m02-android-preview-scope";

/** The miniature Android Preview excludes the remote non-operational survey.
 * Both original closure solids use the unchanged measured endpoint frame. */
export function mountRecoveredSealedForge(host:{scene:T.Scene;phys:Physics;canvas:HTMLCanvasElement}){
 if(!androidPreviewScope||import.meta.env.VITE_WS_RECOVERY_SEALED_FORGE!=="1"||import.meta.env.VITE_WS_M02_UNIFIED!=="1")
  throw Error("Caps-only Forge installation is preview-only");
 const {scene,phys,canvas}=host;
 const roster=canvas.dataset.m02Unified;
 if(!roster||JSON.parse(roster).owners.length!==3)throw Error("Original unified originals missing");
 const chain=compileUndergroundChain("m02.forge.recovered.closed-survey",[west as unknown as Batch,northwest as unknown as Batch]);
 const lane=chain.line.routes.main;
 if(Math.abs(lane.lengthM-1040.450733282509)>1e-7||chain.regions.length!==10)throw Error("Original cap source pins disagree");
 const root=new T.Group();root.name=chain.line.id+".retained-original-caps";
 const geometry=new T.BoxGeometry(1,1,1), material=new T.MeshLambertMaterial({color:0x43494e});
 const boxes=new T.InstancedMesh(geometry,material,2),size=new T.Vector3(.32,3.20,4.1);
 const endpoint=[0,lane.lengthM].map((s,i)=>{
  const f=railFrame(lane.at(s));
  const p=f.p.clone().addScaledVector(f.right,0).addScaledVector(f.u,1.3);
  boxes.setMatrixAt(i,new T.Matrix4().compose(p,f.q,size));
  return phys.world.createCollider(R.ColliderDesc.cuboid(size.x/2,size.y/2,size.z/2)
    .setRotation(f.q).setTranslation(p.x,p.y,p.z));
 });
 if(endpoint.length!==2||!endpoint.every(c=>c.isValid()&&c.isEnabled()&&!c.isSensor())||
  canvas.dataset.m02Unified!==roster)throw Error("Original two caps or traffic roster invalid");
 boxes.computeBoundingSphere();root.add(boxes);scene.add(root);phys.world.updateSceneQueries();
 canvas.dataset.m02RecoveredForge=JSON.stringify({
  metres:0,surveyExcludedM:lane.lengthM,regions:0,parts:2,endBuffers:2,routable:false,owners:3,scope:"MINI PREVIEW: ORIGINAL TWO CAPS ONLY"});
}
