import {compileRailAtlas,drawRailAtlas,projectRailAtlas} from "./rail-atlas";
import {ridgeNetwork} from "./rail-network-recipe";
import {plus,radial} from "./rail-rotary";
import type {createRailNetworkCart} from "./rail-network";
import type {RailVec} from "./rail-line";
const n=ridgeNetwork,w=430,h=138;
const defs=[
  ["home",n.names.start,n.paths.outbound.at(n.stops.home).position],
  ["arrival",n.names.return,n.paths.return.at(n.stops.arrival).position],
  ["ridge",n.names.ridge,n.paths.ridge.at(n.stops.ridge).position],
  ["junction","岔口驿站",n.paths.fanout.at(n.stops.junction).position],
] as const;
const revision="qa9-network-v2";
const atlas=compileRailAtlas({id:n.id,revision,scope:"preview",
  runs:Object.entries(n.paths).map(([id,lane])=>({id,lengthM:lane.lengthM,direction:1,at:s=>lane.at(s),
    spans:lane.edges.filter(e=>!n.hidden.has(e.id)).map(e=>({id:e.id,layer:"L0" as const,fromM:e.s0,toM:e.s1}))})),
  stops:defs.map(([id,title,position])=>({id,title,position,layer:"L0"})),
});
const extent=[...Object.values(n.paths)].flatMap(r=>r.edges.flatMap(e=>Array.from({length:9},(_,i)=>e.at(i*e.lengthM/8).position)));
const bounds=([0,2] as const).map(axis=>[Math.min(...extent.map(q=>q[axis])),Math.max(...extent.map(q=>q[axis]))]);
const scale=Math.min((w-50)/(bounds[0][1]-bounds[0][0]),(h-32)/(bounds[1][1]-bounds[1][0]));
const view={scope:"preview" as const,layer:"L0" as const,w,h,project:(x:number,z:number)=>[
  (x-(bounds[0][0]+bounds[0][1])/2)*scale,(z-(bounds[1][0]+bounds[1][1])/2)*scale] as const};
type State=ReturnType<ReturnType<typeof createRailNetworkCart>["state"]>;
export function makeNetworkMap(parent:HTMLElement){
  const sheet=document.createElement("section");sheet.className="network-chart";sheet.hidden=true;
  sheet.setAttribute("aria-label","铁路线路图");
  sheet.innerHTML='<canvas width="860" height="276" aria-label="四站、轨道方向、矿车与已选路线"></canvas><small>北 ↑　青线：轨道方向　金线：自动路线　白点：矿车</small>';
  parent.append(sheet);const canvas=sheet.querySelector("canvas")!,c=canvas.getContext("2d")!;
  let elapsed=1;
  function draw(state:State,pos:RailVec,axis:RailVec,dt:number){
    if(sheet.hidden)return;
    elapsed+=dt;if(elapsed<.068)return;elapsed=0;
    const seen=new Set<string>();
    const selected=state.plan.flatMap(id=>{
      if(seen.has(id))return [];seen.add(id);return [{runId:id,fromM:0,toM:n.paths[id].lengthM}];
    });
    const frame=projectRailAtlas(atlas,view,{id:n.id,revision,scope:"preview",
      selected,vehicles:[{id:"trial.cart.01",layer:"L0",position:pos,forwardXZ:[axis[0],axis[2]]}]});
    c.setTransform(2,0,0,2,w,h);c.clearRect(-w/2,-h/2,w,h);
    c.fillStyle="#192c37";c.fillRect(-w/2,-h/2,w,h);
    for(let x=-210;x<=210;x+=42){c.fillStyle="#253d45";c.fillRect(x,-84,.7,168);}
    for(let y=-84;y<=84;y+=28){c.fillStyle="#253d45";c.fillRect(-210,y,420,.7);}
    drawRailAtlas(c,frame,view,true);
    const v=radial(state.hub.yaw), center=n.hub.center, at=(p:RailVec)=>view.project(p[0],p[2]);
    const [x,z]=at(center), a=at(plus(center,v,-n.hub.radiusM)),b=at(plus(center,v,n.hub.radiusM));
    c.strokeStyle="#9da8a5";c.lineWidth=1.2;c.beginPath();c.arc(x,z,n.hub.radiusM*scale,0,Math.PI*2);c.stroke();
    c.strokeStyle=state.hub.locked?"#84dcc2":"#efbc65";c.lineWidth=2.7;c.beginPath();c.moveTo(...a);c.lineTo(...b);c.stroke();
    const l=at(state.lift.deckCenter);c.font="600 10px system-ui";c.fillStyle="#c8e8fd";
    c.fillText("升降 "+state.lift.heightM.toFixed(1)+"m",l[0]+5,l[1]+16);
    const cart=frame.vehicles[0];if(cart){c.fillStyle="#eefcff";c.beginPath();c.arc(...cart.at,3.7,0,Math.PI*2);c.fill();}
    canvas.dataset.stationCount=String(frame.stops.length);canvas.dataset.traceCount=String(frame.route.length);
    canvas.dataset.vehicleMap=cart?.at.map(a=>a.toFixed(3)).join(",")??"";
  }
  return {draw,toggle(){sheet.hidden=!sheet.hidden;elapsed=1;},visible:()=>!sheet.hidden};
}
