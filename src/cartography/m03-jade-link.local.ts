// Optional, in-memory captions along the existing footpath. No map object,
// destination, route grant, persistent target or render loop is registered.
import type {WorldCore} from "../world/world";
import type {Layer} from "../core/protocol";
import {districts} from "./active";
import {layout,networkId} from "./layout";

type Position = Readonly<{x:number;y:number;z:number}>;
type Marker = WorldCore["markers"][number];
const distance=(n:number)=>Math.max(1,Math.round(n))+" m";

export function createJadeLink(markers:readonly Marker[],status:Readonly<DOMStringMap>){
  const valley=districts.find(d=>d.id==="jade-valley");
  const lane=valley?.ways.find(w=>w.id==="jade-lane");
  const bridge=valley?.ways.find(w=>w.id==="jade-crossing");
  const trail=valley?.ways.find(w=>w.id==="jade-trail");
  const portal=layout.features.find(f=>f.kind==="portal"&&f.id==="jade-portal");
  const mark=markers.find(m=>m.id===networkId("jade-entrance"));
  // Never adapt a different survey by name alone.
  if(!mark||mark.title!=="听水洞入口"||mark.layer!=="L0"||
     mark.at.x!==176||mark.at.y!==8||mark.at.z!==194||
     !lane||lane.points.at(-1)?.[0]!==144||lane.points.at(-1)?.[2]!==196||
     !bridge||bridge.width!==3.8||bridge.points[0][0]!==144||bridge.points.at(-1)?.[0]!==162||
     !bridge.points.every(p=>p[1]>=8.07&&p[1]<=8.34&&p[2]===196&&p[3]==="L0")||
     !trail||trail.points[0][0]!==162||trail.points[0][2]!==196||
     !portal||portal.width!==6||portal.height!==5||
     portal.points[0].join(",")!=="174,-6,157,L-1"||portal.points.at(-1)?.join(",")!=="174,8,192,L0")return;

  const west=bridge.points[0][0],east=bridge.points.at(-1)![0],turn=portal.points[0][0];
  const pathZ=bridge.points[0][2],mouthZ=portal.points.at(-1)![2],laneX=139.475,photoZ=174;
  const cave=mark.title.slice(0,-2);
  let last=NaN,extreme=0,direction=0;
  function reset(){last=NaN;direction=0}

  return ({x,y,z}:Position,layer:Layer,visible:boolean):string|undefined=>{
    // The existing rider UI publishes these values after rail.updateUI().
    // Stay clear of the platform, stair, sign and historical marker.
    if(!(x>=139&&x<=174.48&&z>=173.55&&z<=197.25)||
       status.m02Station!=="m02.jade-west-return.bank"||status.m02Speed!=="0.00000"||
       status.m02Cart!=="141.03000,8.62000,203.62000"){
      reset();return;
    }
    const approach=Math.abs(x-laneX)<=.48&&z>pathZ;
    const crossing=Math.abs(z-pathZ)<=.48;
    const ramp=Math.abs(x-turn)<=.48&&z<pathZ;
    const below=z<mouthZ;
    // Bridge crown rises 27 cm. The cover follows a 2-in-5 slope.
    const deckY=below?8+(z-mouthZ)*.4:x>=west&&x<=east?8.205:8.055;
    if(!(approach||crossing||ramp)||layer!==(below?"L-1":"L0")||
       !(Math.abs(y-deckY)<.26)||Math.hypot(x-mark.at.x,z-mark.at.z)<1.77){
      reset();return;
    }
    // Unwrap the two bends to one distance. A pause, camera turn or small
    // stick correction should not reverse the caption. Discard stale jumps.
    const s=approach?laneX+pathZ-z:ramp?turn+pathZ-z:x;
    if(!Number.isFinite(last)||Math.abs(s-last)>2){
      direction=s<=laneX+.6?1:0;extreme=s;
    }
    last=s;
    if(direction>=0&&s<extreme-.6){direction=-1;extreme=s}
    if(direction<=0&&s>extreme+.6){direction=1;extreme=s}
    if(direction>0)extreme=Math.max(extreme,s);
    if(direction<0)extreme=Math.min(extreme,s);
    if(!visible)return;
    if(z<=photoZ+.65)return "◇ "+cave+"摄影点 · 原路回站";
    if(!direction)return;
    if(direction<0){
      if(z<pathZ-.42)return "◇ 向南回"+trail.title+" "+distance(pathZ-z);
      if(x>east+.25)return "◇ 向西回"+bridge.title+" "+distance(x-east);
      if(x>west+.25)return "◇ "+bridge.title+" · 向西 "+distance(x-west);
      if(x>laneX+.6)return "◇ 向西回栖月西岸 "+distance(x-laneX);
      return "◇ 栖月西岸 · 沿原阶回站";
    }
    if(z>pathZ+.42)return "◇ 向北至"+lane.title;
    if(x<west-.25)return "◇ 向东至"+bridge.title+" "+distance(west-x);
    if(x<east-.25)return "◇ "+bridge.title+" · 向东 "+distance(east-x);
    if(x<turn-.42)return "◇ 向东至坡口转弯处 "+distance(turn-x);
    if(!below)return "◇ "+mark.title+" · 向北下坡";
    return "◇ 向北至摄影点 "+distance(z-photoZ);
  };
}
