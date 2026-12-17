// Reuse exact stock cubic geometry. Arc-length slicing is done at the
// two native switch toes only: no hard-coded link to a nearby platform.
import {compileFixedRailLane,type RailEdge,type RailVec} from "../../src/cartography/rail-line";
import type {RailRegionSpec} from "../../src/cartography/rail-region";
import type {IntertiePlan} from "./m02-intertie";
import {compileIntertie} from "./m02-intertie";
const fixed=(edges:readonly RailEdge[])=>compileFixedRailLane("main",edges,.16,6,0);
function prefix(edges:readonly RailEdge[],distance:number){
 const old=fixed(edges),toe=old.at(distance),i=edges.findIndex(e=>e.id===toe.edgeId);
 if(i<0||old.edges[i].bankDeg!==0||edges[i].undulationM)throw Error("Intertie cannot cut a bank or hump");
 const [p,a,b,q]=edges[i].points;
 const mid=(v:RailVec,w:RailVec,t:number)=>v.map((x,j)=>x+(w[j]-x)*t) as unknown as RailVec;
 function cut(t:number){
   const r=mid(p,a,t),s=mid(a,b,t),u=mid(b,q,t),v=mid(r,s,t),w=mid(s,u,t);
   return [p,r,v,mid(v,w,t)] as const;
 }
 const test=(t:number)=>cut(t)[3].reduce((sum,x,j)=>sum+(x-toe.position[j])*toe.tangent[j],0);
 let lo=0,hi=1;
 if(test(lo)>=0||test(hi)<=0)throw Error("Intertie toe is not strictly inside donor edge");
 for(let n=0;n<57;n++){const m=(lo+hi)/2;if(test(m)<0)lo=m;else hi=m;}
 const clipped=[...edges.slice(0,i),{id:toe.edgeId+".toe",points:cut((lo+hi)/2)}];
 const lane=fixed(clipped),end=lane.at(lane.lengthM);
 if(Math.abs(lane.lengthM-distance)>.0001||end.position.some((v,j)=>Math.abs(v-toe.position[j])>.000001))throw Error("Intertie modified donor position");
 return clipped;
}
export function compileIntertieAlignment(plan:IntertiePlan,mirror:RailRegionSpec,west:RailRegionSpec,
  slices:readonly {owner:string;run:{edges:readonly RailEdge[]}}[],owner:string){
 const s=slices.findIndex(q=>q.owner===owner),stock=mirror.runs[0],jade=west.runs[0];
 if(s<=0||stock.gaugeM!==plan.gaugeM||jade.gaugeM!==plan.gaugeM||[stock,jade].some(q=>q.layer!==plan.layer||q.direction!=="both"))
   throw Error("Intertie stock missing");
 const throat=slices[s].run.edges;
 const measured=compileIntertie(plan,fixed(stock.edges),fixed(throat));
 const old=slices.slice(0,s).flatMap(q=>q.run.edges),receiving=[...old,...prefix(throat,plan.end.chainM)];
 const back=receiving.reverse().map(e=>{
   if(e.bankDeg||e.undulationM)throw Error("Non-level stock bank reversal needs explicit transform");
   return {...e,points:[...e.points].reverse() as unknown as RailEdge["points"]};
 });
 const first=prefix(stock.edges,plan.start.chainM),second=measured.edges,a=fixed(first).lengthM,b=a+measured.lane.lengthM,c=b+fixed(back).lengthM;
 const edges=[...first,...second,...back,...jade.edges],measuredRoute=fixed(edges);
 const id=plan.id+".passage",runId=id+".run";
 const north=mirror.stops.filter(s=>s.sM<a-1.70),bank=west.stops.filter(s=>s.sM>1.70);
 if(north.length!==1||bank.length!==1||Math.abs(measuredRoute.lengthM-c-fixed(jade.edges).lengthM)>.00001)throw Error("Intertie stock berth absent");
 const stops=[{...north[0],runId},{...bank[0],runId,sM:bank[0].sM+c}];
 const spec:RailRegionSpec={schema:"windstars.rail.region.v1",revision:1,id,world:mirror.world,units:"m",north:"-Z",
   runs:[{id:runId,layer:stock.layer,direction:"both",gaugeM:plan.gaugeM,maxGrade:.16,minRadiusM:6,edges}],
   stops,lines:[{id:id+".line",title:"镜月北岸 · 栖月西岸（联调）",runs:[runId]}],ports:[],links:[],devices:[],resources:[]};
 return {spec,northM:a,hollowM:b,jadeM:c,oldReturnM:c-b,measuredRoute,throat:fixed(throat),stock:fixed(stock.edges)};
}
