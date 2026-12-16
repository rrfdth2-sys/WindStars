import {subtractCells,strip,nativeVertices} from "./m02-forge-portal-mesh.mjs";
import assert from "node:assert/strict";
import {readFileSync as read} from "node:fs";
import {createHash} from "node:crypto";
import {createServer} from "vite";
const sha=b=>createHash("sha256").update(b).digest("hex");
const json=p=>JSON.parse(read(p));
const [field,candidateFile]=process.argv.slice(2);
assert(field&&candidateFile,"usage: node tests/m02-return-two-options.mjs <pinned field districts.json> <s43 survey geometry.json> <mid-east outlet.json> <cw-ring span.json>");
assert.equal(sha(read(field)),"5f8dda3f718691496ee73b17378a9d4e8ba35e2ba39e227682b01fe52da21fd4");
const g="studio/examples/m02/jade-west-return.geometry.json";
assert.equal(sha(read(g)),"2245bee6f908f51fa99b16ec0e435e4ae42f91894bdec0753332222953e984e1");
const districts=json(field);
globalThis.location={search:"?studio=2"};
globalThis.sessionStorage={getItem:()=>JSON.stringify({districts,id:"creekwind",start:districts.find(p=>p.id==="creekwind").start})};
const s=await createServer({configFile:false,logLevel:"error",appType:"custom",server:{middlewareMode:true,watch:null,hmr:false},optimizeDeps:{noDiscovery:true,include:[]},define:{__WS_PRIVATE_CREEK__:"false",__WS_PRIVATE_FACADES__:"false"}});
try{
const {height,path,reserved}=await s.ssrLoadModule("/src/land.ts");
const {waters}=await s.ssrLoadModule("/src/cartography/water/map.ts");
const {withinWorld}=await s.ssrLoadModule("/src/cartography/active.ts");
const mesh=(x,z)=>{const a=Math.floor(x),b=Math.floor(z),i=x-a,j=z-b,y1=height(a+1,b),y2=height(a,b+1);return i+j<1?(1-i-j)*height(a,b)+i*y1+j*y2:(i+j-1)*height(a+1,b+1)+(1-i)*y2+(1-j)*y1};



const mid=json(process.argv[4]).geometry, M=mid.sockets[1],E=json(process.argv[5]).geometry.sockets[1];
assert.equal(sha(read(process.argv[5])),"6269ae0a1f6fe97f62c2e3fe63ca0c407310a2807d2cec982eb3832b1b46cc21");
const layout=json("studio/examples/creekwind-layout.json");
const {railFrame}=await s.ssrLoadModule("/src/cartography/rail-volume.ts");
const roots=districts.find(d=>d.id==="creekwind").features.filter(o=>o.solid).map(o=>({id:o.id,x:o.points[0][0],z:o.points[0][2],r:.35*(o.scale??1)+.35}));
const R=6.5;
const {compileFixedRailLane}=await s.ssrLoadModule("/src/cartography/rail-line.ts");
const v=(a,b)=>a.map((v,i)=>v-b[i]), p=(a,b)=>a.map((v,i)=>v+b[i]),m=(v,s)=>v.map(x=>x*s), norm=v=>Math.hypot(...v),u=a=>m(a,1/norm(a)),dot=(a,b)=>a.reduce((q,v,i)=>q+v*b[i],0),cross=(a,b)=>a[0]*b[1]-a[1]*b[0];
const rail=compileFixedRailLane("main",mid.edges,.16,6,0), early=rail.at(rail.lengthM-8.6), xz=a=>[a[0],a[2]], start=xz(early.position),end=xz(E.position),T=u(xz(early.tangent)),Q=u(xz(E.tangent));
const profiles=[{id:"earlier-8p6-north-of-cw-shop",via:[[244.5,146.25],[255.9814,137.5],[255.9814,128],[260,111],[273,94],[282,83],[297,75],[314,70],[330,70],[340,78]]}];
function knots(prof){
 const pts=[start,p(start,m(T,1)),...prof.via,p(end,m(Q,19.0)),end];
 const L=[],errors=[];let head=start;
 for(let i=1;i<pts.length-1;i++){
 const b=pts[i],A=u(v(b,pts[i-1])),B=u(v(pts[i+1],b)),a=Math.atan2(cross(A,B),dot(A,B)),z=R*Math.tan(Math.abs(a)/2),pre=v(b,m(A,z)),aft=p(b,m(B,z)),sg=Math.sign(a);
 if(dot(v(pre,head),A)<-1e-7||z>norm(v(pts[i+1],b)))errors.push(i);
 if(norm(v(pre,head))>.001)L.push({A:head,B:pre,curve:null});
 if(Math.abs(a)>1e-9){const mid=p(pre,m([-A[1],A[0]],R*sg));L.push({A:pre,B:aft,curve:{c:mid,r:R,phi:Math.atan2(pre[1]-mid[1],pre[0]-mid[0]),a}});}
 head=aft;
 }
 if(norm(v(end,head))>.001)L.push({A:head,B:end,curve:null});return {L,errors}
}
assert.equal(sha(read(process.argv[4])),"6bddb54e1feefca8ebd6c7bc1d77f8cdcf2c82f8d8491fee76c01a95077cdc45");
const surveyed=json(process.argv[6]).profiles[0];
const {L,errors}=knots(profiles[0]);assert.deepEqual(errors,[]);
let station=0;
for(const l of L){l.s=station;l.len=l.curve?Math.abs(l.curve.a)*R:norm(v(l.A,l.B));station+=l.len;}
assert(Math.abs(station-surveyed.horizontalM)<.001);
const zY=surveyed.yNodes;
const y=s=>{const i=zY.findIndex((p,i)=>i>0&&p[0]>=s),[a,A,da]=zY[i-1],[b,B,db]=zY[i],t=(s-a)/(b-a),j=1-t;return A*j*j*(1+2*t)+B*t*t*(3-2*t)+(b-a)*(da*t*j*j-db*t*t*j);};
const yp=s=>(y(s+.0001)-y(s-.0001))/.0002;
function point(s){
 const l=L.find(l=>l.s+l.len+1e-8>=s), f=(s-l.s)/l.len, C=l.curve, q=C?C.phi+C.a*f:0;
 const [x,z]=C?p(C.c,m([Math.cos(q),Math.sin(q)],R)):p(l.A,m(v(l.B,l.A),f));
 const [tx,tz]=C?m([-Math.sin(q),Math.cos(q)],Math.sign(C.a)):u(v(l.B,l.A));
 return {P:[x,y(s),z],T:[tx,yp(s),tz]};
}
const [,,,,,,,sampleFile,inspectionFile,ownerFile]=process.argv;
const sample=json(sampleFile),inspection=json(inspectionFile),owner=json(ownerFile);
assert.equal(sha(read(sampleFile)),"67bce9df85788f83d8b9683dc9ccfe59c17e25ef262c529c6c387c96fcd55795");
assert.equal(sha(read(inspectionFile)),"9c334a7645dc339ec3347f30a04da10c02e5f638afd02d239a937b760269011f");
assert.equal(inspection.source.base,sha(read(sampleFile)));
assert.equal(sample.geometry.links.length,0);assert(sample.geometry.sockets.every(p=>p.lockedClosed));
assert.equal(inspection.geometry.routeLinks.length,0);assert.equal(inspection.geometry.railStopsRetained,2);
assert(inspection.proof.pos.journeys.every(q=>q.walkedWithoutJump));
const gates=sample.geometry.parts.filter(a=>a.id.includes(".sealed."));
assert.equal(gates.length,2);
const main=compileFixedRailLane("main",sample.geometry.edges,.16,6,0);
assert.equal(Math.abs(main.lengthM-sample.geometry.lengthM)<.00001,true);
const ref=[0,7.0,14.0,34.5,45.5,56.5];
const pad=(s,side)=>{const {P:[x,y,z],T:[u,,v]}=point(s);return [x-v*side,y,z+u*side];};
const directions=point=>{const q=Math.hypot(...point.T);return point.T.map(v=>v/q);};
const ports=ref.map(s=>{const u=point(s),id="m02.north.return.port."+Math.round(s*1000).toString().padStart(6,"0");return {id,stationM:s,xyz:u.P,tangentE:directions(u),closed:true};});
for(const [i,j] of [[2,0],[3,1]]){
 const x=ports[i],p=sample.geometry.sockets[j];
 assert(Math.hypot(...v(x.xyz,p.position))<1e-6);
 assert(dot(x.tangentE,p.tangent)*(j===0?-1:1)>.99985);
 x.nativeExistingCap=p.id;
}
const cutStart=rail.at(rail.lengthM-8.6);
assert(Math.hypot(...v(ports[0].xyz,cutStart.position))<1e-6);
ports[0].candidateRevisionPolicy="Exact pitch/tangent matches existing mid-east ridge at chainage oldEnd−8.60m; requires an isolated reversible prefix/deck/wall clip and original sealed tail archival. Do not overwrite connected or approved assets.";
const ways=districts.flatMap(d=>d.ways).filter(w=>w.points.some(q=>q[3]==="L0"));
const stock=json("src/world/plots.json"),{plotsClear}=await s.ssrLoadModule("/src/world/strata.ts");
const natural=[...stock.plants.map(([x,z,k],i)=>({id:"plant."+i,x,z,r:.34*k+.45,rootDepth:1.20})),...stock.stones.map(([x,z,k],i)=>({id:"stone."+i,x,z,r:.8*k+.22,rootDepth:1.0}))].filter(a=>a.x>=232&&a.x<281&&a.z>92&&a.z<154&&!plotsClear(a.x,a.z));
natural.push(...districts.flatMap(d=>d.features).filter(a=>a.points[0]?.[3]==="L0"&&a.model&&/Pine|Fern|Tree|Stone/.test(a.model)).map(a=>({id:a.id,x:a.points[0][0],z:a.points[0][2],r:.35*(a.scale??1)+.47,rootDepth:/Pine|Tree/.test(a.model)?1.5:.6})));
const roadNear=(px,pz)=>{
 let d=Infinity,who=null,xY=null;
 for(const w of ways)for(let i=1;i<w.points.length;i++){
  const a=w.points[i-1],b=w.points[i],dx=b[0]-a[0],dz=b[2]-a[2],q=dx*dx+dz*dz;
  if(q<1e-8||a[3]!=="L0"||b[3]!=="L0")continue;
  const k=Math.min(1,Math.max(0,((px-a[0])*dx+(pz-a[2])*dz)/q)),D=Math.hypot(px-a[0]-k*dx,pz-a[2]-k*dz)-w.width/2;
  if(D<d){d=D;who=w.id;xY=a[1]+k*(b[1]-a[1]);}
 }return {d,who,xY};
};
const defs=[["ridge-prefix",0,1],["south-bore-approach",1,2],["north-road-exit-bore",3,4],["north-dry-ridge-bore",4,5]];
function measure([stub,i,j]){
 const a=ports[i],b=ports[j],offset=n=>[n-.00001,n+.00001],steps=Math.ceil((b.stationM-a.stationM)/.15);
 let minSky=Infinity,maxSky=-Infinity,minRoad=Infinity,minRoot=Infinity,steep=0,minR=Infinity,blocks=[],notes=new Set();
 for(let k=0;k<=steps;k++){
  const s=a.stationM+(b.stationM-a.stationM)*k/steps, p=point(s),dir=directions(p);
  steep=Math.max(steep,Math.abs(p.T[1]));
  if(s>.0001&&s<station-.0001){const l=offset(s).map(x=>directions(point(x)));const r=2e-5/Math.hypot(...v(l[0],l[1]));minR=Math.min(minR,r);}
  for(const w of [-1.94,-1.44,0,1.44,1.94]){
   const [x,y,z]=pad(s,w),h=mesh(x,z),depth=h-y-3.49,r=roadNear(x,z);
   minSky=Math.min(minSky,depth);maxSky=Math.max(maxSky,depth);
   if(!withinWorld(x,z)||waters.surface(x,z,10.35))blocks.push({s,w,reason:"world-edge or static S4"});
   if(r.d<=.34){minRoad=Math.min(minRoad,Math.min(h,r.xY)-y-3.49);notes.add(r.who);}
   for(const f of natural){if(Math.hypot(x-f.x,z-f.z)>f.r)continue;
    minRoot=Math.min(minRoot,depth-f.rootDepth);notes.add(f.id);
    if(depth<f.rootDepth+.20)blocks.push({s,w,reason:f.id});
   }
   if(reserved(x,z,.3)&&r.d>.34&&depth<1.25)blocks.push({s,w,reason:"protected surface without adequate separation"});
   if(r.d<=.34&&Math.min(h,r.xY)-y-3.49<1.25)blocks.push({s,w,reason:r.who+" inadequate cover"});
  }
 }
 return {id:"m02.north.return."+stub,from:a.id,to:b.id,phase:"PREPARATION ONLY; no meshes, no port activation",proposedStructure:"sealed bored lining on continuous locally modeled bearing raft; no surface cuts or water changes presumed",horizontalLengthM:b.stationM-a.stationM,
 measured:{samples:(steps+1)*5,minSkyCoverM:minSky,maxSkyCoverM:maxSky,protectedRoadCoverM:Number.isFinite(minRoad)?minRoad:null,rootMarginM:Number.isFinite(minRoot)?minRoot:null,approxMaxGrade:steep,approxMinRadiusM:Number.isFinite(minR)?minR:null,blockCount:blocks.length,firstBlocks:blocks.slice(0,4),contextIds:[...notes]},
 heldUntil:"Existing production candidate and inspection true host recheck; assembler must validate exact cubic at >=1m, compare both neighbouring original line assets and caps, drainage remains locked."};
}
const rows=defs.map(measure);
const remaining=owner.exactFlags;
console.log(JSON.stringify({schema:"windstars.m02.north.return.batch-preflight.v1",state:"Data and validator only; no rail, earthworks, links or construction permission beyond the reviewed scope.",inputs:{districts:sha(read(field)),approvedSurvey:sha(read(process.argv[6])),sample:sha(read(sampleFile)),inspection:sha(read(inspectionFile)),holdAttribution:sha(read(ownerFile))},chainage:"Approved horizontal metres; underpass running length includes vertical profile, so never sum them as mileage.",candidateOnlyPorts:ports,preservedStartingPrefix:"m02.return.mid-east prior original verified track below connector s0; 8.6m current rejected tail archived in isolated source, rebuilt only if actual spliced route clears future protection tests.",existing:{underpass:{scope:[14,34.5],lengthM:main.lengthM,sockets:sample.geometry.sockets,capIds:gates.map(p=>p.id)},inspection:inspection.geometry.berth},batches:rows,nextAfter56500:{stopReason:"Do not exceed 56.5m in first dry batch pass. Nearest actual attributed owner must receive independent real root protection and lining/support checks before crossing.",firstPlanFlag:remaining[0],laterFernFootingsMustNotShareTheirInstanceRoots:true,downstreamHasS4AndPublicWayTestsPending:true},runtime:"Nothing to load outside sealed, separately approved prototype and temporary stairwell. Batched scan uses native terrain height samples, not actual 3D mesh, KCC or vehicle acceptance."},null,2));
}finally{await s.close();}
