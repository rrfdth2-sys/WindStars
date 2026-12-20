import {androidPreviewScope} from "./m02-android-preview-scope";
// One host/player; two base and optional regional services. No service lends
// another its region grants, destination state, controls or physical authority.
import {mountM02Landscape as baseLandscape,openM02WorldRail as creekwind} from "./m02-world-through-entry";
import {openM02WorldRail as jade} from "./m02-jade-south-entry";
import {bindM02Maps} from "./m02-atlas-mount";
import type {CandidateGroundBake} from "./m02-world-entry";
const manual=import.meta.env.VITE_WS_U01_G_MANUAL_LIFT==="1";
const shaft=!!import.meta.env.VITE_WS_M02_SHAFT_PIN;
let yard:Awaited<ReturnType<typeof import("./m02-unified-yard.local").prepareUnifiedYard>>|null=null;

export async function mountM02Landscape(isolatedBake?:CandidateGroundBake){
 if(isolatedBake&&import.meta.env.VITE_WS_M02_UNIFIED!=="1")throw Error("Cannot install extra ground outside the unified candidate");
 if(import.meta.env.VITE_WS_M02_UNIFIED==="1"){
   if(!manual||!shaft)throw Error("M02 unified sources missing");
   if(import.meta.env.VITE_WS_M02_UNIFIED_YARD==="1"){
     if(isolatedBake)throw Error("Unified yard already owns the optional grade stage");
     yard=await (await import("./m02-unified-yard.local")).prepareUnifiedYard();
   }
   await (await import("./m02-loaded-field-preview")).mountM02Landscape(yard?.bake??isolatedBake);
   await (await import("./m02-shaft-landscape")).prepareWebShaft();
 }else if(manual)await (await import("./m02-loaded-field-preview")).mountM02Landscape();
 else{
   baseLandscape();
   if(shaft)await (await import("./m02-shaft-landscape")).prepareWebShaft();
   if(import.meta.env.VITE_WS_U01_WEST_CHAIN)await (await import("./m02-west-chain-scene")).prepareWestChain();
 }
}
export async function openM02WorldRail(host:Parameters<typeof creekwind>[0]){
  if(import.meta.env.VITE_WS_M02_JADE_MIRROR==="1"&&!import.meta.env.VITE_WS_M02_UNIFIED)return (await import("./m02-jade-mirror-entry")).openJadeMirrorWorld(host);
  if(import.meta.env.VITE_WS_M02_UNIFIED==="1"){
    let yardSeatBusy=()=>false;
    const state=await (await import("./m02-jade-mirror-entry")).openJadeMirrorWorld({...host,uiAvailable:()=>!yardSeatBusy()&&(host.uiAvailable?.()??true)},true);
    if(import.meta.env.VITE_WS_M03_RIVER_LOOKOUT)
      (await import("./m03-river-lookout.local")).mountM03RiverLookout(host);
    if(import.meta.env.VITE_WS_RECOVERY_SEALED_FORGE==="1")
      (await import("./m02-forge-co-install-recovery.local")).mountRecoveredSealedForge(host);
    if(yard){const dispatch=yard.mount({...host,busy:state.busy,uiAvailable:host.uiAvailable??(()=>true)});
      yardSeatBusy=dispatch.busy;
      return {...state,busy:()=>dispatch.busy()||state.busy(),mounted:()=>dispatch.busy()||state.mounted(),
        yardTransferSaveTarget:dispatch.yardTransferSaveTarget,
        board:()=>!dispatch.busy()&&state.board(),tick:(dt:number)=>dispatch.tick(dt)||state.tick(dt),
        draw:(alpha:number)=>{state.draw(alpha);dispatch.draw();},restoreHero:()=>{state.restoreHero();dispatch.restoreHero();}};
    }
    return state;
  }
  const g=import.meta.env.VITE_WS_U01_G==="1";
  if(shaft&&(!g||manual||import.meta.env.VITE_WS_M02_RIDGE_LINK!=="1"))throw Error("M02 private shaft needs exact G/Saddle pair");
  if(g&&(import.meta.env.VITE_WS_U01_NORTH!=="1"||import.meta.env.VITE_WS_U01_REGIONAL!=="1"||
     import.meta.env.VITE_WS_U01_V2_COPY!=="1"))throw Error("U01 G requires the complete private baseline");
  const ridgeLink=import.meta.env.VITE_WS_M02_RIDGE_LINK==="1";
  const ridgeWest=import.meta.env.VITE_WS_M02_RIDGE_WEST==="1";
  type Rail=Awaited<ReturnType<typeof creekwind>>;
  const services:Rail[]=[],maps:Pick<Rail,"map">[]=[];
  const runs=new Set<string>(), stops=new Set<string>(), atlases=new Set<string>();
  function register(ids:Set<string>,id:string){
    if(ids.has(id))throw Error("M02 joint service identity conflict: "+id);
    ids.add(id);
  }
  function registerMap(m:ReturnType<Rail["map"]>){
    register(atlases,m.atlas.id);
    for(const r of m.index.regions){
      for(const run of r.runs)register(runs,run.id);
      for(const stop of r.stopAnchors)register(stops,stop.id);
    }
  }
  async function install(open:typeof creekwind,north=false,westRidge=false){
    const index=services.length;
    // Mount once, bind once. Any later service can block any earlier one.
    const s=await open({...host,combined:true,claimBlocked:()=>services.some((other,j)=>j!==index&&other.busy())},false);
    const m=s.map();registerMap(m);
    const west=g&&!manual&&index===1;
    if(m.index.links.length!==(westRidge&&ridgeLink?2:north?(g?2:1):(!manual&&index===0)||west||westRidge?1:0))throw Error("No new inter-service grant");
    // Seams are identified by directed, verified pins, not by import order.
    // No unverified outer arm or transfer is included in the registry.
    function requirePin(id:string,source:string,port:string,dest:string,inlet:string){
      const e=m.index.links.find(e=>e.id===id);
      if(!e||e.from.regionId!==source||e.from.portId!==port||e.to.regionId!==dest||e.to.portId!==inlet||
         !(e.gapM>=0&&e.gapM<.001&&e.tangentDot>.99985))throw Error("Unverified M02 link "+id);
    }
    if(westRidge){
      if(ridgeLink)requirePin("m02.ridge-link.join","m02.ridge-west","m02.ridge-west.run.end","m02.ridge-link","m02.ridge-link.run.start");
      if(!ridgeWest||m.atlas.id!=="m02.silver-ridge"||index!==2)throw Error("Ridge service identity mismatch");
      requirePin("m02.ridge-west.join","m02.silver-ridge","m02.silver-ridge.run.end","m02.ridge-west","m02.ridge-west.run.start");
    }
    if(north){
      if(m.atlas.id!==(g?"m02.silver-foothills":"m02.north-ring"))throw Error("Wrong lake service owner");
      requirePin("m02.north-ring.join","m02.north-ring","m02.north-ring.shore","m02.mirror-lake","m02.mirror-lake.north");
      if(g)requirePin("m02.silver-foothills.join","m02.silver-foothills","m02.silver-foothills.ring","m02.north-ring","m02.north-ring.west");
    }
    if(west){
      if(m.atlas.id!=="m02.jade-west-return")throw Error("Wrong Jade service owner");
      requirePin("m02.jade-west-return.jade-pin","m02.jade-west-return","m02.jade-west-return.to-jade","m02.jade-south","m02.jade-south.level.west");
    }
    services.push(s);maps.push(s);return s;
  }
  const a=manual?await (async()=>{
    if(!g)throw Error("Manual shaft requires verified G");
    const {openManualLiftWorldRail}=await import("./m02-loaded-field-preview");
    const lift=await openManualLiftWorldRail({...host,combined:true,claimBlocked:()=>services.some((o,j)=>j>0&&o.busy())});
    const [low,high]=lift.maps.map(v=>v.map());
    if(low.atlas.id!=="m02.jade-west-return"||high.atlas.id!=="m02.creekwind-south"||
      low.index.links.length!==1||low.index.links[0].id!=="m02.jade-west-return.jade-pin"||
      high.index.links.length!==1||(low.dynamic.vehicles??[]).length+(high.dynamic.vehicles??[]).length!==1)
      throw Error("G shared cart lost an accepted seam or gained a duplicate");
    lift.maps.forEach(v=>{registerMap(v.map());maps.push(v);});
    services.push(lift);return lift;
  })():await install(creekwind);
  if(!manual)await install(g?(await import("./m02-jade-west-return-entry")).openM02WorldRail:jade);
  if(import.meta.env.VITE_WS_U01_REGIONAL==="1"){
    if(import.meta.env.VITE_WS_U01_JOINT!=="1")throw Error("Private Web only");
    const {openM02WorldRail:ridge}=ridgeWest?await import("./m02-ridge-west-entry"):await import("./m02-silver-ridge-entry");
    const {openM02WorldRail:tide}=await import("./m02-tide-ledge-entry");
    const north=import.meta.env.VITE_WS_U01_NORTH==="1";
    const {openM02WorldRail:lake}=g?await import("./m02-silver-foothills-entry"):north?await import("./m02-north-ring-entry"):await import("./m02-mirror-lake-entry");
    if(shaft){
       const s:Rail=await (await import("./m02-shaft-entry")).openTideShaft({
         ...host,combined:true,claimBlocked:()=>services.some(x=>x!==s&&x.busy())
       });
       const m=s.map();
       if(m.index.links.length!==3||m.atlas.id!=="m02.ridge-tide")throw Error("Missing M02 private shaft registry");
       registerMap(m);services.push(s);maps.push(s);
    }else {await install(ridge,false,ridgeWest);await install(tide);}

    // Jade and lake independently attest terrain/road/S4 stability. Keep
    // both original receipts with no last-writer-wins on Jade's witness.
    const d=host.canvas.dataset,jadeSeal=d.m02ProtectedWater;
    if(!jadeSeal)throw Error("Missing Jade water seal");
    await install(lake,north);
    if(north&&(!d.m02NorthProtected||d.m02NorthLink!=="m02.north-ring.join"))throw Error("Missing extended hydro seal");
    if(g&&(!d.m02JadeReturnProtectedWater||d.m02JadeReturn!=="combined"||!d.m02FoothillsProtected||
      d.m02FoothillsLink!=="m02.silver-foothills.join"))throw Error("Missing G field seal");
    if(!d.m02ProtectedWater||d.m02ProtectedWater===jadeSeal)throw Error("Missing Mirror Lake seal");
    d.m02LakeProtectedWater=d.m02ProtectedWater;d.m02ProtectedWater=jadeSeal;
    if(services.length!==(manual||shaft?4:5)||stops.size!==(ridgeLink?16:ridgeWest?15:g?14:north?12:11)||runs.size!==(shaft?13:ridgeLink?11:ridgeWest?10:g?9:north?7:6))throw Error("Incomplete U01 operating district");
  }
  if(g&&!manual){
    const lines=services.map(s=>{
      const m=s.map(),vehicles=m.dynamic.vehicles??[];
      if(vehicles.length!==1)throw Error("G requires exactly one cart per service");
      return {owner:m.atlas.id,vehicle:vehicles[0].id,
        runs:m.index.regions.flatMap(r=>r.runs.map(t=>[t.id,t.lengthM])),
        stations:m.index.regions.flatMap(r=>r.stopAnchors.map(t=>t.id)),
        seams:m.index.links.map(t=>[t.id,t.gapM,t.tangentDot])};
    });
    if(new Set(lines.map(l=>l.vehicle)).size!==services.length)throw Error("Duplicate cart identity");
    host.canvas.dataset.m02GRegions=JSON.stringify(lines);
  }
  bindM02Maps(maps);
  host.canvas.dataset.u01RailVehicleOwners=String(services.length);
  host.canvas.dataset.u01RailTransferMode=shaft?"ridgeline-shaft-private":manual?"manual-same-vehicle":"off";
  function occupied(){
    const busy=services.filter(s=>s.busy());
    if(busy.length>1)throw Error("Multiple railway services claimed one rider");
    return busy[0];
  }
  function candidate(){
    const here=services.filter(s=>(!androidPreviewScope||(androidPreviewScope==="shaft"&&s.map().atlas.id==="m02.ridge-tide"))&&s.canBoard());
    return here.length===1?here[0]:undefined;
  }
  return {
    liveLayer:()=>occupied()?.liveLayer()??null,
    board:()=>!occupied()&&(candidate()?.board()??false),
    busy:()=>!!occupied(),mounted:()=>occupied()?.mounted()??false,
    tick:(dt:number)=>occupied()?.tick(dt)??false,
    keyEvent:(e:KeyboardEvent,down:boolean)=>occupied()?.keyEvent(e,down)??false,
    draw:(alpha:number)=>{for(const s of services)s.draw(alpha);},
    restoreHero:()=>{for(const s of services)s.restoreHero();},
    clear:()=>{for(const s of services)s.clear();},
    pauseManual:()=>occupied()?.pauseManual(),
    updateUI:()=>{
      const chosen=occupied()??candidate();
      for(const s of services)if(s!==chosen)s.updateUI(false);
      // Away from rail still publish the stable legacy walk HUD metrics, but
      // never expose another service's button. Valid berth envelopes
      // cannot intersect in this candidate by surveyed world positions.
      (chosen??a).updateUI(true,!chosen);
      host.canvas.dataset.m02DualActive=chosen?.map().atlas.id??"";
      host.canvas.dataset.m02DualTrains=JSON.stringify(services.map(s=>{
        const q=s.state(),m=s.map();return [m.atlas.id,q.s,q.v,m.dynamic.selected?.length??0];
      }));
    },
  };
}
