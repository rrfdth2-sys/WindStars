import assert from "node:assert/strict";
import {readFileSync as read} from "node:fs";
import {createHash} from "node:crypto";
import {createServer} from "vite";
const sha=b=>createHash("sha256").update(b).digest("hex"),j=p=>JSON.parse(read(p));
const field=process.argv[2], file="studio/examples/m02/creekwind-south.route.json",route=j(file).map;
assert.equal(sha(read(field)),"5f8dda3f718691496ee73b17378a9d4e8ba35e2ba39e227682b01fe52da21fd4");
const D=j(field);globalThis.location={search:"?studio=2"};globalThis.sessionStorage={getItem:()=>JSON.stringify({districts:D,id:"creekwind",start:D.find(p=>p.id==="creekwind").start})};
const ssr=await createServer({configFile:false,logLevel:"error",appType:"custom",server:{middlewareMode:true,watch:null,hmr:false},optimizeDeps:{noDiscovery:true,include:[]},define:{__WS_PRIVATE_CREEK__:"false",__WS_PRIVATE_FACADES__:"false"}});
try{
const {height,path,reserved}=await ssr.ssrLoadModule("/src/land.ts");
const {waters}=await ssr.ssrLoadModule("/src/cartography/water/map.ts");
const {compileFixedRailLane}=await ssr.ssrLoadModule("/src/cartography/rail-line.ts");
const main=compileFixedRailLane("main",route.runs[0].edges,.16,6,0);
const plots=j("src/world/plots.json");
const solid=[...plots.stones.map(([x,z,r],i)=>({x,z,r:.85*r,id:"stone."+i})),...D.flatMap(d=>d.features).filter(f=>f.solid&&/Tree|Pine/.test(f.model??"")).map(f=>({x:f.points[0][0],z:f.points[0][2],r:.35*f.scale,id:f.id}))];
const ground=(x,z)=>{const a=Math.floor(x),b=Math.floor(z),i=x-a,k=z-b;return i+k<1?(1-i-k)*height(a,b)+i*height(a+1,b)+k*height(a,b+1):(i+k-1)*height(a+1,b+1)+(1-i)*height(a,b+1)+(1-k)*height(a+1,b);};
const fmt=x=>+x.toFixed(3);
const sites=[];
for(const start of [13,19,25,31,37,43,49]){
for(const side of [-1,1]){
const run=18,offset=3.3;const p=main.at(start),q=main.at(start+run);
const t=q.tangent, n=[-t[2]*side,0,t[0]*side], v=q.position.map((a,i)=>a+n[i]*offset);
const controls=[p.position,p.position.map((a,i)=>a+p.tangent[i]*run/3),v.map((a,i)=>a-t[i]*run/3),v];
let branch;
try{branch=compileFixedRailLane("main",[{id:"m02.east-meadow.return.candidate",points:controls}],.16,6,0);}catch(e){sites.push({start,side,fault:String(e)});continue;}
const as=branch.edges[0];let cut=0,fill=0,protect=0,wet=0,roots=new Set(),pads=0,road=0;
for(let i=0;i<=72;i++){
 const {position:[x,y,z],tangent:[tx,ty,tz]}=as.at(as.lengthM*i/72);const l=Math.hypot(tx,tz);
 for(const w of [-1.38,0,1.38,1.80,2.20]){
  // Last samples are the exterior equipment side, not a second trackbed.
  const X=x-tz*w*side/l,Z=z+tx*w*side/l,g=ground(X,Z);
  cut=Math.max(cut,g-y);fill=Math.max(fill,y-g);
  if(reserved(X,Z,.3))protect++;
  if(path(X,Z)<2)road++;
  if(waters.surface(X,Z,10.35))wet++;
  for(const b of solid)if(Math.hypot(X-b.x,Z-b.z)<b.r+.22)roots.add(b.id);
 }
 if(i%12===0){
   const X=x-tz*1.55*side/l,Z=z+tx*1.55*side/l;
   const pp=[-.55,0,.55].flatMap(dx=>[-.55,0,.55].map(dz=>[X+dx,Z+dz]));
   if(pp.every(([a,b])=>!reserved(a,b,.3)&&path(a,b)>=2&&!waters.surface(a,b,10.35)&&!solid.some(r=>Math.hypot(a-r.x,b-r.z)<r.r+.4)&&ground(a,b)<y-.1))pads++;
 }
}
sites.push({start,side,oldEdge:p.edgeId,controls,grade:as.grade,radius:as.radius,length:as.lengthM,cut:fmt(cut),fill:fmt(fill),protect,road,wet,rootProximity:[...roots],pads});
}}
const candidate=sites.find(a=>a.start===43&&a.side===1), tempting=sites.find(a=>a.start===49&&a.side===1);
const existingStop=route.stops.find(a=>a.id==="m02.creekwind-sw");
const stopOffsetM=1.7+1.2+.65,siteRunM=18;
for(const row of sites.filter(a=>!a.fault))row.stopSpaceM=existingStop.sM-row.start-siteRunM;
assert(candidate.pads>=5&&candidate.protect===0&&candidate.road===0&&candidate.wet===0&&candidate.rootProximity.length===0);
assert(candidate.stopSpaceM>=stopOffsetM&&tempting.stopSpaceM<stopOffsetM);
const verified=compileFixedRailLane("main",[{id:"m02.east-meadow.return.foothill.south",points:candidate.controls}],.16,6,0),oldAt=main.at(candidate.start),branchAt=verified.at(0);
const fit={gapM:Math.hypot(...oldAt.position.map((a,i)=>a-branchAt.position[i])),dot:oldAt.tangent.reduce((sum,a,i)=>sum+a*branchAt.tangent[i],0)};
assert(fit.gapM<.001&&fit.dot>.99985);
const centre=(lane,s)=>lane.at(s).position;
const oldWindow=[];
for(let x=39.45;x<=65;x+=.025)oldWindow.push({s:x,p:centre(main,x)});
let lastShared=null,firstFullSeparate=null;
for(let x=0;x<=verified.lengthM;x+=.025){
 const p=centre(verified,x);let nearest=null;
 for(const e of oldWindow){
  const d=Math.hypot(p[0]-e.p[0],p[2]-e.p[2]);
  if(!nearest||d<nearest.d)nearest={d,oldS:e.s};
 }
 if(nearest.d<2.76)lastShared={oldS:fmt(nearest.oldS),branchS:fmt(x),gap:fmt(nearest.d)};
 else if(firstFullSeparate===null)firstFullSeparate={oldS:fmt(nearest.oldS),branchS:fmt(x),gap:fmt(nearest.d)};
}
assert(lastShared&&firstFullSeparate&&firstFullSeparate.oldS-candidate.start>7.66);
const endpointOnOld=main.at(candidate.start+siteRunM);
const part= {reserveCommonGuardIntervalM:[candidate.start-stopOffsetM,candidate.start+siteRunM+stopOffsetM],measuredHorizontalStartToEndM:Math.hypot(oldAt.position[0]-endpointOnOld.position[0],oldAt.position[2]-endpointOnOld.position[2]),lastShared,firstFullSeparate,meaning:"Common-formation overlap measured by centerlines <2.76m; planning reservation, not rail cuts or switch steel. Actual handling length awaits real locked frog and rail plan."};
console.log(JSON.stringify({schema:"windstars.m02.return.dry-site-screen.v1",scopedStatus:"GEOMETRY SCREENED; LOCK/ACTUAL SUPPORT/SWEPT COLLISION/WEB NOT RUN",fieldSha:sha(read(field)),routeSha:sha(read(file)),stableDeviceCandidateId:"m02.return.foothill.s43.turnout",stableOriginalStationIds:route.stops.map(x=>x.id),gaugeM:1.06, fit,part,tangent:oldAt.tangent,stopOffsetM, candidate,heldAlternative:{...tempting,reason:"existing stop approach has less than 3.55m clear reserve"},physicalThroat:"18m allowance, 365 projected probes (73 stations × 5) check actual ground/masks/water; protected-site screen only, not moving lock proof. Start/common rail belongs to existing route; reserve one unmounted branch and do not add another past the rail separation until physical selector tested. No port or authorization registered.",sites},null,2));
}finally{await ssr.close()}
