/** Exact private production mount. It borrows the existing world, character,
 * track generator, Rapier/rail driver and Forge accepts. No editor surfaces,
 * alternate simulation owner or stitched-in safety recorder. */
import * as T from "three";
import R from "@dimforge/rapier3d-compat";
import tideRoute from "../../studio/examples/m02/tide-ledge.route.json";
import tideWorks from "../../studio/examples/m02/tide-ledge.earthwork.json";
import silverRoute from "../../studio/examples/m02/silver-ridge.route.json";
import silverWorks from "../../studio/examples/m02/silver-ridge.earthwork.json";
import ridgeWest from "../../studio/examples/m02/ridge-west.candidate.json";
import ridgeLink from "../../studio/examples/m02/ridge-link.candidate.json";
import {mineField,shaftPin} from "./m02-shaft-landscape";
import {registerShaftCorridor} from "./m02-shaft-register";
import {bindShaftHost} from "./m02-shaft-host";
import {mountSideShaftTurnout} from "./m02-shaft-turnout";
import {mountM02LoadedLiftDevice} from "./m02-loaded-lift-device";
import {loadedThroughRail} from "./m02-lift-through";
import {mountReturnMeshes,prepareReturnMeshes} from "./m02-return-shared-mesh";
import {mountM02Earthwork,type EarthStrip} from "./m02-earthwork-mount";
import {mountOuterLimit,mountSpreadReturns,readSpreadSupport} from "./m02-spread-install";
import {mountRailTrack,type RailPart} from "./rail-fixed-track";
import {mountMeasuredRunningHeads} from "./m02-measured-heads";
import {mountWorldRail,type WorldRailPlatform} from "./m02-world-ride";
import {railFrame,railHeadTopM,bogieOffsets} from "./rail-volume";
import type {RailLine,RailVec} from "./rail-line";
import type {RailRegionSpec} from "./rail-region";
import type {BranchHost} from "./m02-regional-branch";
import {waters} from "./water/map";

type Lane=RailLine["routes"]["main"];
const V=T.Vector3,Q=T.Quaternion,up=new V(0,1,0),down=new V(0,-1,0);
const reportKey="m02TideShaft";
function portion(lane:Lane,start:number,end=lane.lengthM):Lane{
 const at=(s:number)=>lane.at(s+start);
 return {...lane,at,edges:lane.edges.filter(e=>e.s1>start&&e.s0<end).map(e=>{
  const d=Math.max(0,start-e.s0);
  return {...e,s0:Math.max(0,e.s0-start),s1:Math.min(e.s1,end)-start,lengthM:Math.min(e.s1,end)-Math.max(e.s0,start),at:s=>e.at(s+d)};
 }),lengthM:end-start,berthM:end-start};
}
/** Access only the surveyed existing touch platforms. The original Tide Hall
 * west platform remains a real landmark but is not written into the trial
 * stops until it can share traffic with a working main-side operating grant. */
export async function openTideShaft(host:BranchHost){
 if(!shaftPin||!host.combined||import.meta.env.VITE_WS_U01_G!=="1")throw Error("M02 shaft not in a joint private test");
 const d=host.canvas.dataset,{site,shell,t,r,pair}=mineField(),{g,c,plan}=pair,world=host.phys.world;
 const corridor=await registerShaftCorridor({pair,tide:t,upland:[r,ridgeWest.map,ridgeLink.map] as unknown as RailRegionSpec[]});
 if(corridor.stations.length!==6||corridor.index.links.length!==3||corridor.index.scope!=="world")
   throw Error("M02 wrong corridor registry");
 const root=new T.Group();root.name=pair.map.id;host.scene.add(root);
 const meshes=mountReturnMeshes(host.scene,world,prepareReturnMeshes(site.meshes),true);
 const geometry=new T.BoxGeometry(1,1,1),tones=new Map<number,T.MeshLambertMaterial>(),owned=new Map<number,string>();
 meshes.colliders.forEach((collider,id)=>owned.set(collider.handle,id));owned.set(shell.handle,"old-gallery-shell");
 const tone=(n:number)=>{let p=tones.get(n);if(!p){p=new T.MeshLambertMaterial({color:n});tones.set(n,p);}return p;};
 function solid(id:string,point:T.Vector3,q:T.Quaternion,size:RailVec,color:number){
   const m=new T.Mesh(geometry,tone(color));m.name=id;m.position.copy(point);m.quaternion.copy(q);m.scale.set(...size);root.add(m);
   const k=world.createCollider(R.ColliderDesc.cuboid(size[0]/2,size[1]/2,size[2]/2).setTranslation(...point.toArray()).setRotation(q));
   owned.set(k.handle,id);return k;
 }
 const bearingRotation=new Q().setFromAxisAngle(up,-Math.atan2(g.forward[2],g.forward[0]));
 solid(plan.id+".foundation",new V(...site.footing.center),bearingRotation,site.footing.size,0x67645d);
 const banks=mountM02Earthwork(host.scene,host.phys,site.strips,[],true);
 const stops=(xs:typeof tideRoute.construction.stops,fn:(s:number)=>number,reverse=false)=>xs.map(({id,title,sM,platform})=>({
   id,title,sM:fn(sM),side:(reverse?-platform.side:platform.side) as -1|1,center:platform.center as unknown as RailVec
 }));
 const oldLow=stops(tideRoute.construction.stops,s=>pair.lowerSource.lengthM-s,true);
 const upperOrigin=corridor.upperStartM+pair.surface.lane.lengthM;
 const upStops=[...stops(silverRoute.construction.stops,s=>upperOrigin+s),
   {id:ridgeWest.stop.id,title:ridgeWest.stop.title,sM:upperOrigin+ridgeWest.oldM+ridgeWest.stop.sM,
    side:ridgeWest.stop.platform.side,center:ridgeWest.stop.platform.center},
   {id:ridgeLink.stop.id,title:ridgeLink.stop.title,sM:upperOrigin+ridgeLink.oldM+ridgeLink.stop.sM,
    side:ridgeLink.stop.platform.side,center:ridgeLink.stop.platform.center}] as unknown as WorldRailPlatform[];
 const ground=(xs:unknown)=>xs as readonly EarthStrip[];
 const lower=mountM02Earthwork(host.scene,host.phys,ground(tideWorks.strips),oldLow);
 const strips=[...ground(silverWorks.strips),...ground(ridgeWest.strips),...ground(ridgeLink.strips)];
 const upper=mountM02Earthwork(host.scene,host.phys,strips,upStops);
 if(readSpreadSupport(world,strips,upper.supports!).length!==2)throw Error("M02 shaft lost old saddle formation");
 mountSpreadReturns(host.scene,world,strips);
 const support=new Set([...banks.supports!,...lower.supports!,...upper.supports!]);
 for(const s of support)owned.set(s.handle,lower.supports!.has(s)?"old-tide-bed":"ridge-formation");
 const reg={platforms:[oldLow.at(-1)!,...upStops],floors:new Map([...lower.floors,...upper.floors]),supports:support};
 function lay(lane:Lane,id:string,landing?:0|1,toe=false){
   const line:RailLine={schema:"windstars.rail.gameplay.v1",id,gaugeM:1.06,maxGrade:.16,
       routes:{main:lane,siding:lane},switchM:lane.lengthM,homeM:0};
   const rows:RailPart[]=[];mountRailTrack(line,[],()=>false,true,null,p=>{if(p.kind==="steel"||p.kind==="tie")rows.push(p);},root);
   if(landing!==undefined){
     const f=new V(...g.forward),p=new V(...(landing?g.high:g.low).position),side=landing?1:-1;
     const trim=rows.filter(q=>q.kind==="steel"&&Math.abs(q.position.clone().sub(p).dot(f)-side*q.size[0]/2)<.01);
     if(trim.length!==6)throw Error("M02 platform mismatch on physical ends");
     for(const q of trim){q.position.addScaledVector(f,side*.0035);q.size=[q.size[0]-.007,q.size[1],q.size[2]];}
   }
   if(toe){
     const f=railFrame(lane.at(0));
     const trim=rows.filter(p=>p.kind==="steel"&&Math.abs(p.position.clone().sub(f.p).dot(f.f)-p.size[0]/2)<.008);
     if(trim.length!==6)throw Error("M02 turnout receiver changed");
     for(const p of trim){p.position.addScaledVector(new V(1,0,0).applyQuaternion(p.rotation),.0035);p.size=[p.size[0]-.007,p.size[1],p.size[2]];}
   }
   const batch=new Map<number,RailPart[]>();
   for(const p of rows){const list=batch.get(p.color)??[];list.push(p);batch.set(p.color,list);}
   for(const [color,list] of batch){
     const m=new T.InstancedMesh(geometry,tone(color),list.length),matrix=new T.Matrix4();m.name=id+".steel."+color;
     list.forEach((p,i)=>m.setMatrixAt(i,matrix.compose(p.position,p.rotation,new V(...p.size))));
     m.computeBoundingSphere();root.add(m);
   }
   const before=new Set<number>();world.forEachCollider(q=>before.add(q.handle));
   mountMeasuredRunningHeads(world,line,rows);
   const heads=new Set<number>();
   world.forEachCollider(q=>{if(!before.has(q.handle)){heads.add(q.handle);owned.set(q.handle,id+".head");}});
   if(heads.size!==lane.edges.length)throw Error("M02 incomplete measured steel");
   return {lane,heads};
 }
 const take=pair.takeoffM,cartId=pair.map.id+".loaded",old=pair.lowerSource;
 const left=lay(portion(old,0,take-5-.007),"m02.tide-fixed-west");
 const right=lay(portion(old,take+.007),"m02.tide-fixed-east");
 const junction=mountSideShaftTurnout({world,scene:host.scene,id:pair.map.id+".switch",vehicleId:cartId,old,branch:pair.bottom.lane,takeoffM:take});
 const low=lay(portion(pair.bottom.lane,5),"m02.shaft-low",0,true);
 // Native-only commissioning window. The station's donor remains absent
 // and its branch buffer remains set; replacing the duplicate steel is not
 // a route grant. No live or default build enables this flag.
 const upperWindowTrial=import.meta.env.VITE_WS_M02_SHAFT_CLOSED_WINDOW_NATIVE==="1";
 const upperDrivingTrial=import.meta.env.VITE_WS_M02_SHAFT_CLOSED_WINDOW_DRIVE_NATIVE==="1";
 if(upperDrivingTrial&&!upperWindowTrial)throw Error("M02 upper drive demands the single-owner native window");
 const originalHigh=pair.surface.lane;
 let mainPoint:ReturnType<ReturnType<ReturnType<typeof import("./m02-s43-carrier").createS43Carrier>["carriers"]>["engage"]>|null=null;
 let mainWindow:{a:number;b:number;steel:Set<number>;checks:number;bearers:number;maxErrorM:number;pinLossDenied:boolean}|null=null;
 const mainReceiverLocked=()=>{
   if(!mainPoint?.pin.isEnabled()||mainPoint.pin.isSensor()||!mainPoint.pin.isValid())return false;
   const read=mainPoint.observe();
   return !read.moving&&read.locked==="main"&&read.seated==="main"&&read.railProved;
 };
 let high:ReturnType<typeof lay>;
 if(upperWindowTrial){
   if(import.meta.env.VITE_WS_M02_UNIFIED!=="1"||host.uiAvailable?.()!==upperDrivingTrial)
     throw Error("M02 upper commissioning requires the closed unified native world");
   const [{buildTransferSite},{createS43Carrier},{default:recipe},{default:source}]=await Promise.all([
     import("../../studio/forge/m02-transfer-site"),import("./m02-s43-carrier"),
     import("../../studio/examples/m02/ridge-transfer.candidate.json"),import("../../studio/examples/m02/ridge-tide-link.candidate.json")]);
   const donor=(source.map as unknown as RailRegionSpec).runs.find(r=>r.id===recipe.source.mineLead);
   if(!donor)throw Error("M02 upper receiver loses its measured source");
   const trial=buildTransferSite(recipe as Parameters<typeof buildTransferSite>[0],donor,
     "2b89badf33f4f38dc165e7f09c6733f5a3566af595e674db9384129279876090");
   const a=recipe.takeoffM,b=a+5;
   if(a<20||b+5>=originalHigh.lengthM||Math.abs(originalHigh.lengthM-trial.old.lengthM)>1e-6||
      [0,a-4,a,a+2.5,b,b+4,originalHigh.lengthM].some(s=>{
        const t=originalHigh.at(s),v=trial.old.at(s);
        return new V(...t.position).distanceTo(new V(...v.position))>1e-6||
          new V(...t.tangent).dot(new V(...v.tangent))<.99999;
      }))throw Error("M02 receiver is not the same physical shaft lead");
   // The old lead retains the lift-facing and far fixed intervals. The
   // original arc length and all station coordinates remain the same.
   const left=lay(portion(originalHigh,0,a),"m02.shaft-high-before-window",1);
   const right=lay(portion(originalHigh,b),"m02.shaft-high-after-window");
   const fixedHeads=new Set([...left.heads,...right.heads]);
   host.phys.stream(new V(...originalHigh.at(a).position));world.updateSceneQueries();
   const point=createS43Carrier({world,scene:host.scene,old:originalHigh,branch:trial.lanes.lead.lane,startM:a,
     id:"m02.shaft-upper-single-owner-points",prefix:"m02.shaft-upper-single-owner.",vehicleId:cartId,bothArms:true,segments:71}).carriers().engage();
   const pointHeads=new Set(point.rows.filter(r=>Math.abs(r.mesh.scale.y-.032)<1e-7).map(r=>r.c.handle));
   if(pointHeads.size!==142)throw Error("M02 invalid receiver moving head inventory");
   world.updateSceneQueries();
   let checks=0,maxErrorM=0,bearers=0;
   // Centered tread spans the tiny moving seam, but cannot manufacture
   // support in a gap. Separately read both contact owners.
   for(let i=0;i<=106;i++){
     const s=a-.15+i*.05,f=railFrame(originalHigh.at(s));
     const z=s>=a&&s<=b;
     for(const side of [-.53,.53]){
       const p=f.p.clone().addScaledVector(f.right,side).addScaledVector(f.u,.38);
       const hit=world.castShape(p,f.q,f.u.clone().negate(),new R.Cuboid(.021,.004,.022),0,.27,true,
         undefined,undefined,undefined,undefined,c=>c.isEnabled()&&(pointHeads.has(c.handle)||fixedHeads.has(c.handle)));
       checks++;
       if(!hit||Math.abs(hit.time_of_impact-(.38-railHeadTopM-.004))>.012)
         throw Error("M02 sealed receiver tread gap "+s);
       maxErrorM=Math.max(maxErrorM,Math.abs(hit.time_of_impact-(.38-railHeadTopM-.004)));
       if(Math.min(Math.abs(s-a),Math.abs(s-b))>.028&&pointHeads.has(hit.collider.handle)!==z)
         throw Error("M02 wrong upper receiver running head owner");
     }
   }
   for(let i=0;i<9;i++){
     const s=a+.25+i*.55,f=railFrame(originalHigh.at(s));
     const bearing=[];
     for(const side of [-.63,0,.63]){
       const origin=f.p.clone().addScaledVector(f.right,side).addScaledVector(f.u,.08);
       const hit=world.castRayAndGetNormal(new R.Ray(origin,f.u.clone().negate()),.40,true,
         undefined,undefined,undefined,undefined,c=>c.isEnabled()&&!c.isSensor()&&c.handle!==host.phys.capsule.handle&&
           !point.rows.some(row=>row.c.handle===c.handle)&&!fixedHeads.has(c.handle)&&c.handle!==point.pin.handle);
       if(!hit||f.u.dot(hit.normal)<.85||hit.timeOfImpact<.025||hit.timeOfImpact>.35)
         throw Error("M02 upper receiver lacks physical bearing "+JSON.stringify({s,side,depth:hit?.timeOfImpact}));
       bearing.push(hit.timeOfImpact);
     }
     // A timber spans the three verified bearing points. Deep or uneven
     // formation is rejected, never replaced with an unsupported prop.
     if(Math.max(...bearing)-Math.min(...bearing)>.09)
       throw Error("M02 upper receiver uneven bearing");
     const bottom=.08-Math.max(...bearing)-.015,top=.105,height=top-bottom;
     solid("m02.shaft-upper-window-bearer."+i,f.p.clone().addScaledVector(f.u,(bottom+top)/2),
       f.q,[.24,height,1.62],0x684632);
     bearers++;
   }
   world.updateSceneQueries();
   const ready=point.observe();
   if(!ready.railProved||ready.seated!=="main"||ready.locked!=="main"||ready.moving||ready.occupied)
     throw Error("M02 upper receiver main pin and steel were not proved");
   mainPoint=point;
   if(!mainReceiverLocked())throw Error("M02 upper receiver live pin lost before trial");
   let pinLossDenied=false;
   try{
     point.pin.setEnabled(false);
     pinLossDenied=!mainReceiverLocked();
   }finally{point.pin.setEnabled(true);}
   world.updateSceneQueries();
   if(!pinLossDenied||!mainReceiverLocked())throw Error("M02 upper receiver cannot reject and restore physical pin proof");
   mainWindow={a,b,steel:pointHeads,checks,bearers,maxErrorM,pinLossDenied};
   high={lane:originalHigh,heads:new Set([...fixedHeads,...pointHeads])};
 }else high=lay(originalHigh,"m02.shaft-high",1);
 const ridge=lay(corridor.high.line.routes.main,"m02.ridge-running");
 // Query real head ownership only after the host laid the inlet/track.
 const cap=mountOuterLimit(host.scene,world,corridor.high.line,ridgeLink.externalPort.cap);
 // Existing cave shell, not a separate hidden floor, supports the new toes.
 for(let j=0;j<9;j++){
   const k=.17+j*.55,f=railFrame(junction.stock.at(junction.join+k)),wing=railFrame(pair.bottom.lane.at(k));
   const p=wing.p.clone().addScaledVector(wing.right,-.85),w=Math.max(1.72,.86-f.right.dot(p.sub(f.p)));
   if(w>=4)throw Error("M02 excessive turnout sleeper");
   const base=f.p.clone().addScaledVector(f.right,.86-w/2);
   solid("m02.shaft.toe-sleeper."+j,base.clone().addScaledVector(up,.034),f.q,[.24,.142,w],0x684632);
   for(const side of [-1,0,1]){
     const origin=base.clone().addScaledVector(f.right,side*(w/2-.07));
     const hit=world.castRay(new R.Ray(origin,down),.087,true,undefined,undefined,undefined,undefined,
       q=>q.handle===shell.handle||[...lower.supports!].some(c=>c.handle===q.handle));
     if(!hit||hit.timeOfImpact>.065)throw Error("M02 unseated turnout bearer "+j+"/"+side);
   }
 }
 const device=mountM02LoadedLiftDevice(root,world,c,g,plan);
 host.phys.stream(new V(...g.center));world.updateSceneQueries();
 const stroke=device.auditExternalStroke();
 if(device.labSupportSurvey()?.positive!==true||stroke.hits.length)throw Error("M02 loaded stroke is obstructed: "+JSON.stringify(stroke.hits.map(h=>[h,owned.get(Number(h.at(-2)))])));
 let portRays=0,headRays=0,maxEndGap=0;
 const installed=()=>[low,high].map((k,i)=>{
   const side=i?"high":"low",sign=i?1:-1,f=railFrame(k.lane.at(i?0:k.lane.lengthM));
   const state=device.view(),dock=state.phase==="dock"?state.side:state.phase==="landing"?state.goal:null;
   const ends=device.railEnds(side);
   return [-.53,.53].every(a=>{
     const p=f.p.clone().addScaledVector(f.right,a),origin=p.clone().addScaledVector(f.f,sign*.08).addScaledVector(up,.32);
     const hit=world.castRay(new R.Ray(origin,down),.16,true,undefined,undefined,undefined,undefined,q=>k.heads.has(q.handle)&&q.isEnabled());portRays++;
     if(!hit||Math.abs(hit.timeOfImpact-.114)>=.025)return false;
     if(dock!==side)return true;
     const n=ends.map(a=>new V(...a)).find(x=>Math.abs(x.clone().sub(p).dot(f.right))<.003);
     if(!n||!device.fixtures().aligned[i])return false;
     const gap=Math.abs(n.clone().sub(p).dot(f.f))+.004;maxEndGap=Math.max(maxEndGap,gap);
     return gap<.016&&Math.abs(n.y-(origin.y-hit.timeOfImpact))<.009;
   });
 }) as [boolean,boolean];
 if(!installed().every(Boolean))throw Error("M02 unproved fixed/deck rail-head match");
 const short=high.lane,donor=ridge.lane;
 const whole={...short,lengthM:short.lengthM+donor.lengthM,at:(s:number)=>s<=short.lengthM?short.at(s):donor.at(s-short.lengthM)};
 const finish=upStops.at(-1)!.sM-corridor.upperStartM;
 const ride=loadedThroughRail({low:junction.gallery,high:whole,center:g.center,deckLength:c.deckLengthM,world,lift:device,
   startM:corridor.lowerHomeM,finishM:finish,commissionedUpperM:finish,
   installed:()=>host.dryRail?.()===true?installed():[false,false],canvas:host.canvas,
   axis:{forward:g.forward,cartId,deckId:plan.id+".deck"}});
 const dryAt=(s:number)=>{
   const [x,y,z]=ride.line.routes.main.at(s).position;
   return host.dryRail?.()===true&&!waters.sample({x,y:y+.05,z},10.35,.035);
 };
 const same=new Set([...left.heads,...right.heads,...junction.steel,...low.heads,...high.heads,...ridge.heads]);
 const tread=new R.Cylinder(.0655,.16),axleQ=new Q().setFromAxisAngle(new V(1,0,0),Math.PI/2);
 let upperMotionReads=0,upperMotionMaxErrorM=0;
 const upperTread=mainWindow?new R.Cuboid(.021,.004,.022):null;
 const wheels=(to:number)=>{
   const lane=ride.line.routes.main,land=[ride.seam-c.deckLengthM/2,ride.out,corridor.fixed[0].sM];
   if(mainWindow&&to+2.76>=ride.out+mainWindow.a&&to-2.76<=ride.out+mainWindow.b&&!mainReceiverLocked())return false;
   for(const a of bogieOffsets)for(const side of [-.53,.53]){
    const s=to+a;
    if(s<=junction.far+1){
      const f=railFrame(lane.at(s)),p=f.p.clone().addScaledVector(f.u,railHeadTopM+.16+.017).addScaledVector(f.right,side);
      const hit=world.castShape(p,f.q.clone().multiply(axleQ),down,tread,0,.041,true,
        undefined,undefined,undefined,undefined,q=>q.isEnabled()&&!q.isSensor()&&same.has(q.handle));headRays++;
      if(!hit||Math.abs(hit.time_of_impact-.017)>=.009)return false;
      continue;
    }
    if(s>land[0]-.1&&s<land[1]+.1)continue; // the separately proved loaded and docked deck owns these metres
    if(mainWindow&&upperTread&&s>=ride.out+mainWindow.a-.05&&s<=ride.out+mainWindow.b+.05){
      const f=railFrame(lane.at(s)),origin=f.p.clone().addScaledVector(f.right,side).addScaledVector(f.u,.38);
      const read=world.castShape(origin,f.q,f.u.clone().negate(),upperTread,0,.27,true,
        undefined,undefined,undefined,undefined,c=>c.isEnabled()&&!c.isSensor()&&high.heads.has(c.handle));
      headRays++;upperMotionReads++;
      if(!read)return false;
      const error=Math.abs(read.time_of_impact-(.38-railHeadTopM-.004));
      upperMotionMaxErrorM=Math.max(upperMotionMaxErrorM,error);
      if(error>.012||Math.abs(f.u.dot(read.normal1))<.92)return false;
      continue;
    }
    for(const shift of land.some(m=>Math.abs(m-s)<.026)?[-.04,.04]:[0]){
      const f=railFrame(lane.at(s+shift)),origin=f.p.clone().addScaledVector(f.right,side).addScaledVector(f.u,.38);
      const hit=world.castRayAndGetNormal(new R.Ray(origin,f.u.clone().negate()),.29,true,undefined,undefined,undefined,undefined,
         q=>q.isEnabled()&&!q.isSensor()&&same.has(q.handle));headRays++;
      if(!hit||f.u.dot(hit.normal)<.92||Math.abs(hit.timeOfImpact-.38+railHeadTopM)>.024)return false;
    }
   }
   return true;
 };
 let actual:ReturnType<typeof bindShaftHost>;
 let denied=0;
 const state=()=>{const j=junction.lock();return {selected:j.selected,pending:j.pending,authorized:j.authorized,stage:j.stage,
   real:{moving:j.real.moving,locked:j.real.locked,seated:j.real.seated,occupied:j.real.occupied,proved:j.real.railProved},denied};};
 const layout={id:cartId,site:shaftPin,active:corridor.index.fingerprint,prior:corridor.prior.fingerprint,stop:reg.platforms.map(s=>[s.id,s.sM]),
   closedPort:ridgeLink.externalPort.id,externalCap:cap.evidence,cut:site.counts,stroke:stroke.physicallySwept,
   registered:corridor.stations.map(s=>s.id),seams:corridor.fixed.map(q=>[q.link.id,q.sM]),home:corridor.lowerHomeM,
   signal:junction.join-2.45,reverseSignal:junction.far+2.55,center:g.center,rise:plan.riseM,deck:ride.seam,lowPort:ride.seam-c.deckLengthM/2,highPort:ride.out,
   noPublicRouting:true,nonChannel:"private Web",oldTideWestInService:false,
   ...(mainWindow?{upperReceiverNative:{startM:mainWindow.a,endM:mainWindow.b,checks:mainWindow.checks,
     maxErrorM:mainWindow.maxErrorM,bearers:mainWindow.bearers,movingHeadCount:mainWindow.steel.size,
     mainOnly:true,pinLive:mainReceiverLocked(),pinLossDenied:mainWindow.pinLossDenied,noBranchGrant:true}}:{})};
 d[reportKey]=JSON.stringify(layout);
 const runtime=await mountWorldRail({...host,...(upperWindowTrial&&!upperDrivingTrial?{uiAvailable:()=>false}:{}),spec:t,infrastructure:reg,liftRide:{...ride,stops:reg.platforms,obstacleName:q=>owned.get(q.handle),
   request:()=>host.dryRail?.()===true&&ride.request(),
   available:()=>host.dryRail?.()===true&&ride.available()},shaft:{
   signal:junction.join-2.45,centerM:ride.seam,
   reverse:{stopM:junction.far+2.55,confirmed:()=>{
     const q=junction.lock(),n=q.real;
     return q.authorized&&q.selected==="west"&&!q.pending&&!n.moving&&!n.occupied&&n.vehicleId===cartId&&
        n.railProved&&n.locked==="west"&&n.seated==="west"&&n.brakeHeld&&n.speedMps===0&&Math.abs(n.cartM-junction.far-2.55)<1e-6;
   }},
   available:()=>{const q=junction.lock();return q.authorized&&q.selected==="west"&&q.real.locked==="west"&&!q.pending&&!q.real.moving;},
   request:(side)=>{if(!junction.set(side)){denied++;return false;}return true;},
   bind(query,vehicle,riderPresent){
     actual=bindShaftHost({world,device,corridor,junction,ride,lead:high.heads,ridge:ridge.heads,
       supports:new Set([...support].map(c=>c.handle)),installed,dry:()=>dryAt(vehicle().view().s),vehicle,riderPresent,
       query:(a,b,k)=>wheels(b)?query(a,b,k):{freeM:0,blockerId:"m02.shaft.missing-running-head"}});
     return actual;
   },publish(){
     d.m02TideSwitch=JSON.stringify(state());
     d.m02TideProofs=JSON.stringify({ports:installed(),portRays,headRays,maxEndGap,fixed:actual.counts,...(mainWindow?{upperWindow:{treadReads:upperMotionReads,maxErrorM:upperMotionMaxErrorM,mainLocked:mainReceiverLocked()}}:{})});
   }
 }});
 return runtime;
}
