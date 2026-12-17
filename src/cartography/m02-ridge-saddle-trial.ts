/**
 * Private joint build of existing exact apron and crown trials. No new rail,
 * blockers, telemetry drives or runtime controls.
 */
import * as T from "three";
import R from "@dimforge/rapier3d-compat";
import {fitStockCrowns} from "../../studio/forge/m02-crown-fit";
import crown from "../../studio/examples/m02/ridge-link-canopy.candidate.json";
import apron from "../../studio/examples/m02/ridge-link-apron.candidate.json";
import link from "../../studio/examples/m02/ridge-link.candidate.json";
import plots from "../world/plots.json";
import {time} from "../sky";
import type {Physics} from "../physics";
import type {EarthStrip,EarthRow} from "./m02-earthwork-mount";
const owner="d56f747bc5aaaae62b720e12dc212d2d62d108e5c8c6fba9d820e338d67a0584";
const stock="b5de759d07ade14caf8d92b6ad65337afbaf355716fd659b2b14836ff75a6ed7";
const seal=(ok:unknown,message:string)=>{if(!ok)throw Error("Saddle pilot: "+message)};
export function fitSaddleApron(strips:EarthStrip[]):EarthStrip[]{
  seal(apron.schema==="windstars.m02.saddle-apron.v1"&&apron.owner===owner&&apron.terrain===link.terrain&&
    apron.stop===link.stop.id&&apron.delta.length===9,"stale apron");
  const i=strips.findIndex(s=>s.kind==="approach"&&s.id===apron.strip&&s.stopId===apron.stop);
  seal(i!==-1,"missing exact apron");
  const source=strips[i],rows=[...source.rows];
  for(const [n,{i,y}] of apron.delta.entries()){
    const r=source.rows[i];
    seal(i===n+1&&r&&r.left[1]===r.right[1]&&y-r.left[1]>0&&y-r.left[1]<.022,"off-contract tangent fit");
    const withY=(p:EarthRow["left"]):EarthRow["left"]=>[p[0],y,p[2]];
    rows[i]={...r,left:withY(r.left),right:withY(r.right)};
  }
  const next=[...strips];next[i]={...source,rows};return next;
}
export function saddleWitness(scene:T.Scene,phys:Physics,canvas:HTMLCanvasElement,refreshBounds:()=>void){
  const configured=fitStockCrowns(scene,{...crown,schema:"windstars.m02.stock-crown.v1"},
    {terrain:link.terrain,stock,owner,plots:link.flora},plots.plants);
  refreshBounds();
  const V=T.Vector3, origin=new V(), down=new V(0,-1,0), point=new V();
  const writes=(a:number[])=>a.map(x=>Number(x.toFixed(5)));
  const tracked=new Map<number,{mesh:T.InstancedMesh;lod:string;reach:number;windM:number}[]>(
    crown.rows.map(row=>[row.plot,[]]));
  const matrix=new T.Matrix4();
  for(const part of scene.children){
    if(!(part instanceof T.InstancedMesh)||!/^cc0\/(CommonTree|Pine)/.test(part.name)||
       Array.isArray(part.material)||!/^Leaves_/.test(part.material.name))continue;
    const [,variant,kind]=part.name.split("/");
    for(let i=0;i<part.count;i++){
      part.getMatrixAt(i,matrix);point.setFromMatrixPosition(matrix);
      const row=crown.rows.find(row=>Math.abs(row.rootM[0]-point.x)<.0001&&Math.abs(row.rootM[2]-point.z)<.0001);
      if(!row)continue;
      const box=part.geometry.boundingBox;
      if(!box)part.geometry.computeBoundingBox();
      const reach=part.boundingSphere!.radius;
      const windM=.018*Math.max(0,part.geometry.boundingBox!.max.y)*Math.hypot(1,.31)*matrix.getMaxScaleOnAxis();
      tracked.get(row.plot)!.push({mesh:part,lod:variant===kind?"near":"far",reach,windM});
    }
  }
  seal(configured.matrices===20&&[...tracked.values()].every(parts=>parts.length===2),"incomplete living crowns");
  let frames=0;
  const [sx,,sz]=link.stop.platform.center;
  const foot={n:0,miss:0,wall:0,noRay:0,maxGapM:0,distanceM:0,last:[0,0,0],ground:true,native:0,facilities:0};
  const last=new V();
  return {
    onFoot(p:T.Vector3,touch:number){
      if(Math.hypot(p.x-sx,p.z-sz)>16||touch<.06||!phys.capsule.isEnabled())return;
      if(foot.n>0)foot.distanceM+=Math.min(.08,Math.hypot(p.x-last.x,p.z-last.z));
      last.copy(p);
      foot.n++;foot.last=writes(p.toArray());foot.ground=phys.grounded;
      if(!phys.grounded)foot.miss++;
      if(phys.wall)foot.wall++;
      const hit=phys.world.castRay(new R.Ray(origin.copy(p).add(new V(0,.15,0)),down),.30,true,
        undefined,undefined,phys.capsule);
      if(!hit)foot.noRay++;
      else {
        foot.maxGapM=Math.max(foot.maxGapM,hit.timeOfImpact-.15);
        if([...phys.chunks.values()].some(list=>list[0]?.handle===hit.collider.handle))foot.native++;
        else foot.facilities++;
      }
      canvas.dataset.m02SaddleFeet=JSON.stringify(foot);
    },
    visual(camera:T.Camera,q:number,p:T.Vector3){
      if(++frames%3)return;
      if(!crown.rows.some(row=>point.fromArray(row.rootM).distanceTo(camera.position)<100))return;
      canvas.dataset.m02SaddleCanopy=JSON.stringify({frames,q,matrices:configured.matrices,clock:time.value,
        camera:writes(camera.position.toArray()),p:writes(p.toArray()),forward:writes(camera.getWorldDirection(new V()).toArray()),
        plants:[...tracked].map(([plot,parts])=>[plot,parts.filter(x=>x.mesh.visible).map(x=>x.lod),
          parts.map(t=>[t.lod,+t.windM.toFixed(4),+t.reach.toFixed(4)])])});
    }
  };
}
