/** Two original stations, one cart, the exact independently verified Forge
 * intertie. Only the hash-pinned private Web candidate imports this entry. */
import * as T from "three";
import R from "@dimforge/rapier3d-compat";
import A from "../../studio/examples/m02/ridge-link.candidate.json";
import B from "../../studio/examples/m02/silver-saddle-early-west.candidate.json";
import C from "../../studio/examples/m02/saddle-silver-intertie-steel.candidate.json";
import D from "../../studio/examples/m02/silver-foothill-west-trunk-01.candidate.json";
import E from "../../studio/examples/m02/silver-foothills.route.json";
import Eworks from "../../studio/examples/m02/silver-foothills.earthwork.json";
import {continuousHeadAtEdge} from "../../studio/forge/m02-continuous-head";
import {mountWorldRail,type WorldRailPlatform} from "./m02-world-ride";
import {mountM02Earthwork,type EarthStrip} from "./m02-earthwork-mount";
import {mountSpreadReturns} from "./m02-spread-install";
import {compileFixedRailLane,type RailEdge,type RailVec} from "./rail-line";
import {mountMeasuredRunningHeads} from "./m02-measured-heads";
import {prepareReturnMeshes,mountReturnMeshes,type ReturnMesh} from "./m02-return-shared-mesh";
import {railFrame,railHeadTopM,railSteels,bogieOffsets} from "./rail-volume";
import {mountLocalTerrainOpenings} from "../land";
import {hash} from "../core/protocol";
import type {RailRegionSpec} from "./rail-region";
import type {SurveyStockReseat} from "../world/scenery";
const seal="5d8f631dd74b1c8e2cc9dc75cd6946565e6582fe6f1ba1cdfd0d74589fac64cd",
 id="m02.saddle-silver.intertie.closed",weldId="m02.saddle.silver.join.e12",
 cSeal="f781bd0e331e15ca9faf8806964efd060ecb4f593f0562261e80115bc368a92f";
type Civil={schema:string;source:string;len:number;split:number;
  cuts:{cell:readonly [number,number];triangleIndex:0|1}[];meshes:ReturnMesh[];
  ports:readonly [string,string];authorized:false};
const fwd=(raw:unknown)=>raw as readonly RailEdge[];
const reverse=(es:readonly RailEdge[])=>es.slice().reverse().map(e=>({
 ...e,points:e.points.slice().reverse() as unknown as RailEdge["points"],bankDeg:e.bankDeg===undefined?undefined:-e.bankDeg,
 bankWindow:e.bankWindow?[1-e.bankWindow[1],1-e.bankWindow[0]] as const:undefined,
 undulationWindow:e.undulationWindow?[1-e.undulationWindow[1],1-e.undulationWindow[0]] as const:undefined,
}));
const rail=(raw:readonly RailEdge[],end=0)=>compileFixedRailLane("main",raw,.16,6,end);
const a=fwd(A.map.runs[0].edges.slice(-2)),c=fwd(C.edges),b=reverse(fwd(B.edges)),d=reverse(fwd(D.edges)),e=fwd(E.map.runs[0].edges.slice(0,2));
const legs=[a,c,b,d,e],lengths=legs.map(x=>rail(x).lengthM),len=lengths.reduce((a,b)=>a+b,0),start=lengths[0]-3.6,
 final=len-lengths.at(-1)!+E.construction.stop.sM,newLength=lengths[1]+lengths[2];
const all=legs.flat(),lane=rail(all,len-final);
const beforeCuts=A.externalPort.position as unknown as RailVec;
const farCap=D.ports.at(-1)!;
const oldNodes=new Set(d.map(x=>x.id)),oldColors=railSteels.at(-1)!.color;
const oldParts=D.parts.filter(x=>x.role!=="closed-physical-engineering-stop").map(x=>({
 ...x,color:x.role==="running-head"?0x9eacb3:0x6d6257}));
const spec:RailRegionSpec={schema:"windstars.rail.region.v1",world:"windstars",units:"m",north:"-Z",id,revision:1,
 runs:[{id:id+".run",layer:"L0",gaugeM:1.06,direction:"both",maxGrade:.16,minRadiusM:6,edges:all}],
 stops:[{id:A.stop.id,title:A.stop.title,runId:id+".run",sM:start},{id:E.construction.stop.id,title:E.construction.stop.title,runId:id+".run",sM:final}],
 lines:[{id:id+".test",title:"南鞍—银月 · 封闭验收",runs:[id+".run"]}],ports:[],links:[],devices:[],resources:[]};
const platforms:WorldRailPlatform[]=[{...A.stop,sM:start,side:A.stop.platform.side as -1,center:A.stop.platform.center as unknown as RailVec},
 {...E.construction.stop,sM:final,side:E.construction.stop.platform.side as -1,center:E.construction.stop.platform.center as unknown as RailVec}];
const stockBase="b5de759d07ade14caf8d92b6ad65337afbaf355716fd659b2b14836ff75a6ed7";
if(import.meta.env.VITE_WS_M02_SADDLE_SILVER!==seal||C.productionAuthorized||A.externalPort.authorized||
   C.from!==A.externalPort.id||!farCap.closed||Math.abs(newLength-175.20014908573166)>.000002||
   Math.abs(lengths[3]-D.newLengthM)>1e-8||start<1.9||len-final<1.9||beforeCuts.length!==3)
 throw Error("M02 intertie accepts only projected original endpoints, same pinned old berths, prevalidated steel and isolated booth");
export const sceneryReseat:SurveyStockReseat={
 plot:398,original:[-56.1822,-55.27512,1.19678,1.00401,0],nextXZ:[-50.8922,-53.10512],maxShiftM:6.8,maxSurfaceDeltaM:2.85};
let data:Civil|null=null;
export async function mountM02Landscape(){
 const url=new URL("v01f/saddle-silver-civil.json",document.baseURI);
 const response=await fetch(url);if(!response.ok)throw Error("Missing exact Forge intertie civil assembly");
 const text=await response.text();
 if(await hash(text)!==seal)throw Error("Wrong Forge intertie civil bytes");
 const q=JSON.parse(text) as Civil;
 if(q.schema!=="windstars.m02.saddle-silver.civil.v1"||q.source!==cSeal||q.authorized!==false||
    q.ports[0]!==C.from||q.ports[1]!==C.to||q.cuts.length!==236)throw Error("M02 intertie civil ownership pins differ");
 mountLocalTerrainOpenings(q.cuts.map(r=>[...r.cell,r.triangleIndex] as const));
 data=q;
}
type Host=Omit<Parameters<typeof mountWorldRail>[0],"spec"|"infrastructure">;
export async function openM02WorldRail(host:Host){
 if(!data)throw Error("M02 intertie openings must be loaded before the visual and native terrain");
 const civil=mountReturnMeshes(host.scene,host.phys.world,prepareReturnMeshes(data.meshes),true);
 const series=mountReturnMeshes(host.scene,host.phys.world,prepareReturnMeshes(B.meshes),true);
 const old=mountReturnMeshes(host.scene,host.phys.world,prepareReturnMeshes(oldParts),true);
 const oldHeads=new Set(oldParts.filter(x=>x.role==="running-head").map(x=>old.colliders.get(x.id)!.handle));
 if(oldHeads.size<2||!civil.colliders.size||!series.colliders.size)throw Error("Missing real old or new structural components");
 const construction=[...A.strips,...Eworks.strips] as unknown as EarthStrip[];
 const infrastructure=mountM02Earthwork(host.scene,host.phys,construction,platforms);
 mountSpreadReturns(host.scene,host.phys.world,A.strips as unknown as EarthStrip[]);
 const trackHeadAcross=rail(all,len-final),scopeSeams=[lengths[0],lengths[0]+data.split,
    lengths[0]+lengths[1],lengths[0]+lengths[1]+lengths[2],len-lengths.at(-1)!];
 let activated=false,maxSeamError=0,seamQueries=0;
 const bufferChecks:{side:string;valid:boolean;actualContactDistance:number}[]=[];
 const V=T.Vector3;
 const headProps:Parameters<typeof mountWorldRail>[0]["isolatedIntertie"]={
   marker:seal,
   omitOriginalTop:(p)=>p.kind==="steel"&&p.color===oldColors&&(p.id===weldId||oldNodes.has(p.id)),
   heads:(world,physical,input)=>{
      if(activated||Math.abs(physical.routes.main.lengthM-len)>1e-7||physical.routes.main.edges.length!==all.length)
        throw Error("M02 intertie shared steel ownership not exact");
      const previous=new Set<number>();world.forEachCollider(x=>previous.add(x.handle));
      const raw=mountMeasuredRunningHeads(world,physical,input);
      const installed:R.Collider[]=[];
      world.forEachCollider(x=>{if(!previous.has(x.handle))installed.push(x);});
      if(installed.length!==physical.routes.main.edges.length)throw Error("M02 intertie exact original shape owners changed");
      const allHeads=new Set(installed.filter((q,i)=>{
         const coord=physical.routes.main.edges[i];
         if(coord.id===weldId||oldNodes.has(coord.id)){world.removeCollider(q,false);return false;}
         return true;
      }).map(q=>q.handle));
      const welded=continuousHeadAtEdge(trackHeadAcross.edges.find(x=>x.id===weldId)!,1.06,"m02.intertie.commission.e12");
      const heads=mountReturnMeshes(host.scene,world,prepareReturnMeshes(welded),true);
      for(const h of heads.colliders.values())allHeads.add(h.handle);
      for(const h of oldHeads)allHeads.add(h);
      world.updateSceneQueries();
      let reads=0,err=0;
      const line=physical.routes.main;
      const activeHeadAt=(s:number,side:number)=>{
        const f=railFrame(line.at(s)),o=f.p.clone().addScaledVector(f.right,side).addScaledVector(f.u,.38);
        const h=world.castRayAndGetNormal(new R.Ray(o,f.u.clone().negate()),.29,true,
          undefined,undefined,undefined,undefined,x=>allHeads.has(x.handle)&&x.isEnabled()&&!x.isSensor());
        const v=h?Math.abs(h.timeOfImpact-(.38-railHeadTopM)):Infinity;reads++;
        if(Number.isFinite(v))err=Math.max(err,v);
        return !!h&&f.u.dot(h.normal)>=.92&&v<=.024;
      };
      for(const s of scopeSeams)for(let i=-66;i<=66;i++)for(const side of [-.53,.53]){
        if(!activeHeadAt(s+i*.005,side))throw Error("M02 intertie genuine physical steel continuity failed at "+s+"/"+i);
        seamQueries++;
      }
      const measured=raw.measurements(),startN=reads;maxSeamError=err;
      // A physical buffer closes the independent original A cut and silver
      // test ceiling. Neither the public map nor any old update pack can use
      // this local-only temporary ownership at the candidate endpoints.
      const close=(side:string,s:number,sign:1|-1)=>{
         const f=railFrame(line.at(s)),readHead=(side:number)=>{
            const q=f.p.clone().addScaledVector(f.right,side).addScaledVector(f.u,.42);
            const h=world.castRayAndGetNormal(new R.Ray(q,f.u.clone().negate()),.32,true,
              undefined,undefined,undefined,undefined,c=>allHeads.has(c.handle)&&c.isEnabled());
            return h&&Math.abs(h.timeOfImpact-(.42-railHeadTopM))<.001&&f.u.dot(h.normal)>.99;
         };
         // The ordinary world-up terminal fixture is built for flat stops.
         // Here the crossbar is beyond the existing stop on a grade, so use
         // the exact gauge-plane normals without relaxing height tolerance.
         if(![-.53,.53].every(readHead))throw Error("slope cap not seated on actual steel: "+side);
         const solid=(name:string,w:number,h:number,d:number,lat:number,y:number)=>{
            const p=f.p.clone().addScaledVector(f.right,lat).addScaledVector(f.u,y);
            const model=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshLambertMaterial({color:0xb05b36}));
            model.name=id+".outer-"+side+"-"+name;model.position.copy(p);model.quaternion.copy(f.q);host.scene.add(model);
            return world.createCollider(R.ColliderDesc.cuboid(w/2,h/2,d/2).setTranslation(p.x,p.y,p.z).setRotation(f.q));
         };
         for(const j of [-.53,.53])solid(j<0?"left":"right",.22,.68,.17,j,railHeadTopM+.34);
         const cross=solid("crossbar",.28,.32,1.70,0,railHeadTopM+.84);
         world.updateSceneQueries();
         const z=railFrame(line.at(s-2.36*sign)),p=z.p.clone().addScaledVector(z.u,1.456);
         const hits=world.castShape(p,z.q,z.f.clone().multiplyScalar(1.02*sign),new R.Cuboid(1.70,1.104,1.145),.022,1,true,
           undefined,undefined,undefined,undefined,c=>c.handle===cross.handle);
         if(!hits||hits.time_of_impact<=0||hits.time_of_impact>=1)throw Error("intertie forbids a nonphysical external cap");
         bufferChecks.push({side,valid:cross.isValid(),actualContactDistance:hits.time_of_impact*1.02});
      };
      close("saddle",.32,-1);
      close("silver",line.lengthM-.32,1);
      activated=true;
      return {
        supports(s){return bogieOffsets.every(m=>s+m>=0&&s+m<=line.lengthM&&[-.53,.53].every(k=>activeHeadAt(s+m,k)));},
        measurements(){return {pieces:measured.pieces,colliders:allHeads.size,preflight:startN,inMotion:reads-startN,maxErrorM:err};}
      };
   }
 };
 const result=await mountWorldRail({...host,spec,infrastructure,isolatedIntertie:headProps});
 host.canvas.dataset.m02SaddleSilver=JSON.stringify({scope:"CLOSED PRIVATE",authorized:false,worldStock:stockBase,
   fullCandidateNewSectionM:lengths[1],existingSilverArcM:lengths[2],newAndPriorArcM:newLength,stationDistanceM:final-start,start,end:final,
   originalStops:platforms.map(p=>[p.id,p.center]),seamQueries,maxSeamError,bufferChecks,oldRoadUnchanged:true,active:activated});
 return result;
}
