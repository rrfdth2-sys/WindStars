// One host/world/player and two independent services. Neither service lends
// another its region grants, destination state, controls or physical authority.
import {mountM02Landscape,openM02WorldRail as creekwind} from "./m02-world-through-entry";
import {openM02WorldRail as jade} from "./m02-jade-south-entry";
import {bindM02Maps} from "./m02-atlas-mount";
export {mountM02Landscape};
export async function openM02WorldRail(host:Parameters<typeof creekwind>[0]){
  const a=await creekwind({...host,combined:true,claimBlocked:()=>!!services[1]?.busy()},false);
  const services=[a];
  const b=await jade({...host,combined:true,claimBlocked:()=>a.busy()},false);
  services.push(b);
  const routes=new Set<string>();
  for(const s of services)for(const r of s.map().index.regions)for(const line of r.runs){
    if(routes.has(line.id))throw Error("Independent services must have disjoint native run IDs");
    routes.add(line.id);
  }
  if(a.map().index.links.length!==1||b.map().index.links.length!==0)
    throw Error("Joint candidate may not create a rail link between Jade and Creekwind");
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
      // never expose another service's button. Both valid berth envelopes
      // cannot intersect in this candidate by surveyed world positions.
      (chosen??a).updateUI(true,!chosen);
      host.canvas.dataset.m02DualActive=chosen?.map().atlas.id??"";
      host.canvas.dataset.m02DualTrains=JSON.stringify(services.map(s=>{
        const q=s.state(),m=s.map();return [m.atlas.id,q.s,q.v,m.dynamic.selected?.length??0];
      }));
    },
  };
}
