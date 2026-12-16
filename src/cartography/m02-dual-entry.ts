// One host/player; two base and optional regional services. No service lends
// another its region grants, destination state, controls or physical authority.
import {mountM02Landscape,openM02WorldRail as creekwind} from "./m02-world-through-entry";
import {openM02WorldRail as jade} from "./m02-jade-south-entry";
import {bindM02Maps} from "./m02-atlas-mount";
export {mountM02Landscape};
export async function openM02WorldRail(host:Parameters<typeof creekwind>[0]){
  const services:Awaited<ReturnType<typeof creekwind>>[]=[];
  const runs=new Set<string>(), stops=new Set<string>(), atlases=new Set<string>();
  function register(ids:Set<string>,id:string){
    if(ids.has(id))throw Error("M02 joint service identity conflict: "+id);
    ids.add(id);
  }
  async function install(open:typeof creekwind,north=false){
    const index=services.length;
    // Mount once, bind once. Any later service can block any earlier one.
    const s=await open({...host,combined:true,claimBlocked:()=>services.some((other,j)=>j!==index&&other.busy())},false);
    const m=s.map();register(atlases,m.atlas.id);
    if(m.index.links.length!==(index===0||north?1:0))throw Error("No new inter-service grant");
    if(north){
      const seam=m.index.links[0];
      if(m.atlas.id!=="m02.north-ring"||seam.id!=="m02.north-ring.join"||
         seam.from.regionId!=="m02.north-ring"||seam.to.regionId!=="m02.mirror-lake"||
         seam.gapM>=.001||seam.tangentDot<=.99985)throw Error("Unverified north shore connection");
    }
    for(const r of m.index.regions){
      for(const run of r.runs)register(runs,run.id);
      for(const stop of r.stopAnchors)register(stops,stop.id);
    }
    services.push(s);return s;
  }
  const a=await install(creekwind);
  await install(jade);
  if(import.meta.env.VITE_WS_U01_REGIONAL==="1"){
    if(import.meta.env.VITE_WS_U01_JOINT!=="1")throw Error("Private Web only");
    const {openM02WorldRail:ridge}=await import("./m02-silver-ridge-entry");
    const {openM02WorldRail:tide}=await import("./m02-tide-ledge-entry");
    const north=import.meta.env.VITE_WS_U01_NORTH==="1";
    const {openM02WorldRail:lake}=north?await import("./m02-north-ring-entry"):await import("./m02-mirror-lake-entry");
    await install(ridge);await install(tide);
    // Jade and lake independently attest terrain/road/S4 stability. Keep
    // both original receipts with no last-writer-wins on Jade's witness.
    const d=host.canvas.dataset,jadeSeal=d.m02ProtectedWater;
    if(!jadeSeal)throw Error("Missing Jade water seal");
    await install(lake,north);
    if(north&&(!d.m02NorthProtected||d.m02NorthLink!=="m02.north-ring.join"))throw Error("Missing extended hydro seal");
    if(!d.m02ProtectedWater||d.m02ProtectedWater===jadeSeal)throw Error("Missing Mirror Lake seal");
    d.m02LakeProtectedWater=d.m02ProtectedWater;d.m02ProtectedWater=jadeSeal;
    if(services.length!==5||stops.size!==(north?12:11)||runs.size!==(north?7:6))throw Error("Incomplete U01 operating district");
  }
  bindM02Maps(services);
  function occupied(){
    const busy=services.filter(s=>s.busy());
    if(busy.length>1)throw Error("Multiple railway services claimed one rider");
    return busy[0];
  }
  function candidate(){
    const here=services.filter(s=>s.canBoard());
    return here.length===1?here[0]:undefined;
  }
  return {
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
