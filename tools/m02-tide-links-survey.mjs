/** A bounded no-cut survey for an actual next L-2 destination, not a link grant.
 * Reuse the current game cells, S4, old wayfinding and exact tide branch. */
import assert from "node:assert/strict";
import {readFileSync as read,writeFileSync as write,mkdirSync} from "node:fs";
import {createHash} from "node:crypto";
import {dirname,join} from "node:path";
import {createServer} from "vite";
const [field,out=".studio-build/tide-connection/survey.json"]=process.argv.slice(2);
const sha=x=>createHash("sha256").update(x).digest("hex");
const base="c564bb141a0e1708a35d1e9ea0610a753159f607";
const districts=read(join(field,"districts.json")),terrainPin="5f8dda3f718691496ee73b17378a9d4e8ba35e2ba39e227682b01fe52da21fd4";
assert.equal(sha(districts),terrainPin);
const exactRoute=read("studio/examples/m02/tide-ledge.route.json"),routePin="53a7fa6607fdf330342622121c2a575f4d151f1fd4c7330f3473d2365d24e03a";
assert.equal(sha(exactRoute),routePin);
const route=JSON.parse(exactRoute).map;
const D=JSON.parse(districts),d=D.find(p=>p.caveStudy);
globalThis.location={search:"?studio=2"};
globalThis.sessionStorage={getItem:()=>JSON.stringify({districts:D,id:d.id,start:d.start})};
const s=await createServer({configFile:false,logLevel:"error",appType:"custom",server:{middlewareMode:true,watch:null,hmr:false},
 optimizeDeps:{noDiscovery:true,include:[]},define:{__WS_PRIVATE_CREEK__:"false",__WS_PRIVATE_FACADES__:"false"}});
const n3=x=>Number(x.toFixed(3)),angle=(h,w)=>Math.atan2(Math.sin(h-w),Math.cos(h-w));
const minR=6,step=.45,widths=[1.38,1.02];
const left=Math.PI/2; // east is 0, north along this corridor's increasing world Z
const datum=-25.936;
try{
 const {cellAt}=await s.ssrLoadModule("/src/cartography/cells.ts");
 const {waters}=await s.ssrLoadModule("/src/cartography/water/map.ts");
 const {height}=await s.ssrLoadModule("/src/land.ts");
 const {wayNodes,wayEdges}=await s.ssrLoadModule("/src/cartography/wayfinding.ts");
 const piers=[-109,-101,-93,-85].flatMap(x=>[-204,-194].map(z=>[x,z,.56*1.21]));
 const keep=d.caveStudy.regional.cuts.find(p=>p.target==="tide-hall").localKeep;
 const floorScope=new Set(["tide-hall","vault-link","dry-descent"]);
 const floor=(x,z)=>{const c=cellAt(x,z);return c&&c.layer==="L-2"&&floorScope.has(c.id)&&!c.shaft&&!c.open&&!c.exit?c.floor(x,z):null;};
 const cached=new Map();
 function kind(x,z,permitKeep=false,exact=false){
  // Use guard mask only as a pruning search; replay any success on coordinates
  // without this cache at 5cm, including diagonal footprint samples.
  const qx=Math.round(x*10),qz=Math.round(z*10),k=(qx*2048+qz)*2+(permitKeep?1:0);
  if(!exact){
   if(cached.has(k))return cached.get(k);
   x=qx/10;z=qz/10;
  }
  const c=cellAt(x,z),f=floor(x,z),p=(group)=>group.find(q=>Math.hypot(q[0]-x,q[1]-z)<q[2]+.0500001);
  let reason=null;
  // Check real S4 water before labeling a foreign cell; rain time fixed
  // as in the original fixture. No geometry/old lake levels are mutated.
  if(c){
   const y=c.floor(x,z);
   if([.05,.65,1.6,2.46].some(h=>waters.sample({x,y:y+h,z},10.35,.035)))reason="wet";
  }
  if(!reason&&f===null)reason=c?"other-cell:"+c.id:"uncut-rock";
  if(!reason&&!permitKeep&&p(keep))reason="legacy-junction-keep";
  if(!reason&&p(piers))reason="legacy-pier";
  if(!reason&&(datum-.04-f<-.018||datum-f<.050||f+c.height-datum-2.46<.05))reason="level-or-headroom";
  if(!reason&&height(x,z)-f-c.height<6.5)reason="rock-cover";
  if(!exact)cached.set(k,reason);
  return reason;
 }
 function clearance(q,w,exact=false,{keepAllowed=false,walkRule=true}={}){
  const cf=Math.cos(q.h),sf=Math.sin(q.h);
  const p=(u,v)=>kind(q.x+u*cf-v*sf,q.z+u*sf+v*cf,keepAllowed,exact);
  // Formation and separate conservative occupied outline from the production
  // mover (1.7 x 1.145) plus its 22mm query clearance.
  for(const u of [-1.722,-1,0,1,1.722])for(const v of [-1.167,0,1.167]){
   const denied=p(u,v);if(denied)return denied;
  }
  for(const v of [-w,w]){const denied=p(0,v);if(denied)return denied;}
  let old;
  if(walkRule&&q.x<-109&&q.z>=-203.1&&q.z<=-197&&Math.abs(q.z+200)<1.50)old="vault-walkway";
  if(walkRule&&q.z>-192&&q.z<-158&&q.x>=-109&&q.x<=-103&&Math.abs(q.x+106)<1.50)old="descent-walkway";
  return old??null;
 }
 function next(q,k,ds){
  if(Math.abs(k)<1e-9)return {x:q.x+Math.cos(q.h)*ds,z:q.z+Math.sin(q.h)*ds,h:q.h};
  const h=q.h+k*ds;
  return {x:q.x+(Math.sin(h)-Math.sin(q.h))/k,z:q.z-(Math.cos(h)-Math.cos(q.h))/k,h};
 }
 class Heap{
  arr=[];
  add(w){let p=this.arr.length;this.arr.push(w);while(p){const u=(p-1)>>1;if(this.arr[u].f<=w.f)break;this.arr[p]=this.arr[u];p=u;}this.arr[p]=w;}
  pop(){const h=this.arr[0],w=this.arr.pop();if(!this.arr.length)return h;let p=0;
   for(;;){let i=p*2+1;if(i>=this.arr.length)break;if(i+1<this.arr.length&&this.arr[i+1].f<this.arr[i].f)i++;
    if(w.f<=this.arr[i].f)break;this.arr[p]=this.arr[i];p=i;}this.arr[p]=w;return h;}
 }
 const goals=[
  {id:"balcony-dry-descent",anchor:"balcony-fork",x:-104.39,z:-176.3,h:left,progress:q=>q.z>-178.0&&q.x< -103&&q.x>-109&&Math.abs(angle(q.h,left))<.30},
  {id:"vault-link-west",anchor:"vault-seam",x:-123,z:-201.55,h:Math.PI,progress:q=>q.x<=-121.8&&q.z>=-202&&q.z<=-197.95&&Math.abs(angle(q.h,Math.PI))<.28}
 ];
 const starts=[
  {id:"west-exact-port",x:-102.22,z:-196.22,h:Math.PI,clipM:0},
  {id:"west-preserve-old-berth",x:-100.42,z:-196.22,h:Math.PI,clipM:1.8},
  {id:"east-exact-port",x:-88.22,z:-196.22,h:0,clipM:0}
 ];
 function test(start,goal,width,opts={}){
  const bins=new Map(),log={},seen=new Heap();let visited=0,limit=75000,maxAdvance=0;
  const options={keepAllowed:false,walkRule:true,...opts};
  const dist=q=>Math.hypot(goal.x-q.x,goal.z-q.z),
   cell=q=>[Math.round(q.x/.23),Math.round(q.z/.23),Math.round(angle(q.h,0)/.082)].join(","),
   fail=r=>{log[r]=(log[r]??0)+1};
  const first=clearance(start,width,true,options);
  const p0={...start,g:0,f:dist(start),p:null,k:0},status=()=>({start:start.id,clipM:start.clipM,goal:goal.id,
   formationHalfM:width,replay:!!opts.witness,keepAllowed:options.keepAllowed,walkRule:options.walkRule,visited,maxAdvanceM:n3(maxAdvance),
   closestM:n3(dist(best)),closest:[n3(best.x),n3(best.z),n3(best.h)],reasons:log});
  let best=p0;
  if(first)return {...status(),failure:first,path:null};
  seen.add(p0);bins.set(cell(p0),0);
  const steering=[0,-1/minR,1/minR,-1/8,1/8,-1/12,1/12];
  while(seen.arr.length&&visited++<limit){
   const q=seen.pop();
   if(q.g>(bins.get(cell(q))??Infinity)+1e-6)continue;
   maxAdvance=Math.max(maxAdvance,q.g);
   if(dist(q)<dist(best))best=q;
   if(goal.progress(q)){
    const path=[];for(let state=q;state?.p;state=state.p)path.push({end:[state.x,datum,state.z],head:state.h,k:state.k});
    path.reverse();
    let state={...start};let deny=null;
    for(const p of path){
     for(let ds=.05;ds<step+.00001;ds+=.05)if((deny=clearance(next(state,p.k,ds),width,true,options)))break;
     if(deny)break;
     state=next(state,p.k,step);
    }
    if(!deny)return {...status(),path,pathLengthM:n3(q.g),failure:null};
    fail("exact-replay:"+deny);
   }
   for(const k of steering){
    const a=next(q,k,step/2),r=next(q,k,step);
    if(r.x<-133||r.x>-77||r.z<-207||r.z>-157||q.g>58){fail("bounded-scope");continue;}
    const blocked=clearance(a,width,false,options)??clearance(r,width,false,options);
    if(blocked){fail(blocked);continue;}
    const key=cell(r),g=q.g+step;
    if(g>=(bins.get(key)??Infinity)-.000001)continue;
    bins.set(key,g);seen.add({...r,g,f:g+dist(r)+Math.abs(k)*.04,p:q,k});
   }
  }
  return {...status(),failure:visited>limit?"SEARCH_BUDGET":"NO_PATH_IN_BOUNDED_RASTER",path:null};
 }
 const roster=[];
 for(const start of starts)for(const goal of goals)for(const width of widths){
   const row=test(start,goal,width);roster.push(row);
   console.log(row.start,row.goal,row.formationHalfM,row.visited,row.failure,row.pathLengthM??row.closestM,row.closest,row.reasons);
 }
 // Deliberate permissive controls to isolate why a stretch appears possible.
 // They cannot generate a candidate or feed runtime permission.
 const permissive=[];
 if(!roster.some(r=>r.path)){
  for(const goal of goals){const r=test(starts[1],goal,1.02,{keepAllowed:true,walkRule:false,witness:true});permissive.push(r);
   console.log("counterfactual only",goal.id,r.failure,r.pathLengthM,r.reasons);}
 }
 const exactSpots=(keys)=>keys.map(id=>{const q=wayNodes[id];return {id,position:[q.x,q.y,q.z],layer:q.layer,knownCell:cellAt(q.x,q.z)?.id??"legacy-vault"}});
 const terminals=starts.filter(p=>p.clipM===0).map(p=>{
  const pts=[],cf=Math.cos(p.h),sf=Math.sin(p.h);
  for(const u of [-1.722,-1,0,1,1.722])for(const v of [-1.167,0,1.167]){
   const x=p.x+u*cf-v*sf,z=p.z+u*sf+v*cf,c=cellAt(x,z);
   pts.push({at:[n3(x),n3(datum),n3(z)],role:c?.id??"uncut-rock",
    protectionMarginM:n3(Math.min(...keep.map(([a,b,r])=>Math.hypot(a-x,b-z)-r))),
    violation:kind(x,z,false,true)});
  }
  return {port:p.id,bodyPlanProbes:pts,violations:pts.filter(q=>q.violation).length};
 });
 const oldCenter=wayNodes["dry-bend"].x,westStationX=starts.find(p=>p.clipM===1.8).x;
 const horizontalRun=Math.abs(oldCenter-westStationX),minPrecheckRiseM=2.32;
 const report={schema:"windstars.m02.tide-connection-survey.v1",base,terrainPin,routePin,
  scope:"bounded station approaches and actual L-2 rail feasibility, no new edges or changes to old geometry",
  terrainKept:true,externalConnections:0,candidateStatus:roster.some(x=>x.path)?"SURVEY_ONLY":"HOLD",
  exactOriginalStopIds:route.stops.map(x=>x.id),exactOriginalPortIds:route.ports.map(x=>x.id),minR,step,
  waterSource:"existing S4, field at 10.35",
  oldPath:exactSpots(["tide","tide-in","dry-bend","vault-seam","vault-turn","vault","balcony-fork","cascade","ramp-foot"]),
  dryEdges:wayEdges.filter(e=>["dry-bend","tide-in","tide","vault-seam","vault-turn","vault","balcony-fork","ramp-foot","cascade"].includes(e.a)&&
   ["dry-bend","tide-in","tide","vault-seam","vault-turn","vault","balcony-fork","ramp-foot","cascade"].includes(e.b)),
  maintenanceSources:{keeps:keep,existingPiers:piers},terminals,
  elevatedCrossPrecheck:{horizontalRunM:n3(horizontalRun),maxGrade:.16,maxRiseM:n3(horizontalRun*.16),
   minPrecheckRiseM,shortfallM:n3(minPrecheckRiseM-horizontalRun*.16),scope:"layout screen only, not built or approved"},
  roster,permissive,notRun:["candidate rail construction","real game rail extension","Android"]};
 mkdirSync(dirname(out),{recursive:true});write(out,JSON.stringify(report,null,2)+"\n");
}finally{await s.close();}
