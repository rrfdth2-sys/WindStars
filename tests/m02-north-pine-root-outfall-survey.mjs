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
const [,,,,,,,glbFile,attrFile,phaseFile]=process.argv,modelHash=sha(read(glbFile));
assert.equal(modelHash,"1ae7b576bf0bad72e76cbbf9d21495ce4d9c44ecb9ace35147c08908e61c63ed");
const attrs=json(attrFile),asset=districts.flatMap(d=>d.features).find(f=>f.id==="cw-conifers-3"),trunkID=asset.id;
assert(attrs.exactFlags.find(a=>a.staticOwners.some(g=>g.id===trunkID)));
const T3=await import("three"),buf=read(glbFile),G=JSON.parse(buf.subarray(20,20+buf.readUInt32LE(12)));
const byName=G.nodes.findIndex(g=>g.name===asset.model);assert(byName>=0);
const bounds=new T3.Box3();
function cover(i,P){
 const n=G.nodes[i],mat=n.matrix?new T3.Matrix4().fromArray(n.matrix):new T3.Matrix4().compose(new T3.Vector3(...n.translation??[0,0,0]),new T3.Quaternion(...n.rotation??[0,0,0,1]),new T3.Vector3(...n.scale??[1,1,1]));
 const M=P.clone().multiply(mat);
 if(n.mesh!==undefined)for(const p of G.meshes[n.mesh].primitives){const {min,max}=G.accessors[p.attributes.POSITION];const b=new T3.Box3(new T3.Vector3(...min),new T3.Vector3(...max)).applyMatrix4(M);bounds.union(b);}
 for(const j of n.children??[])cover(j,M);
}
cover(byName,new T3.Matrix4());const dims=bounds.getSize(new T3.Vector3()).multiplyScalar(asset.scale);
const [x,treeY,z]=asset.points[0],rad=.35*asset.scale,hh=.35*dims.y;
const worldRadius=2.45,rootZone={planRadiusM:worldRadius,soilUndisturbedDepthM:1.65,minimumAdditionalSeparationM:1.25,note:"Conservative build exclusion, not a scientifically observed map root volume."};
const tests=[];let minRoot=Infinity,dNear=Infinity;
for(let q=56.5;q<=70;q+=.075){
 const {P:[X,Y,Z],T:[a,,b]}=point(q);
 for(const side of [-1.94,-1.6,-.85,0,.85,1.6,1.94]){
  const i=X-side*b,j=Z+side*a,m=mesh(i,j),d=Math.hypot(x-i,z-j),roof=Y+3.49,cover=m-roof;
  if(d<=worldRadius){minRoot=Math.min(minRoot,cover);tests.push([q,side,i,j,m,roof,d,cover]);}
  dNear=Math.min(dNear,d);
 }
}
assert(tests.length>20&&minRoot>=rootZone.soilUndisturbedDepthM+rootZone.minimumAdditionalSeparationM);
const p56=json(phaseFile).geometry.segments.at(-1).ports[1];
const inlet=point(56.5),[X,Y,Z]=inlet.P,peak=Y-.24;
const ways=districts.flatMap(d=>d.ways);
const plots=json("src/world/plots.json"),{plotsClear}=await s.ssrLoadModule("/src/world/strata.ts");
const solids=[...districts.flatMap(d=>d.features).filter(f=>f.model&&f.points[0]?.[3]==="L0").map(f=>({id:f.id,x:f.points[0][0],z:f.points[0][2],r: /Pine|Tree/.test(f.model)?2.45:.52*(f.scale??1)+.42})),
 ...plots.plants.map(([x,z,k],i)=>({x,z,id:"tree."+i,r:.42*k+.5})),...plots.stones.map(([x,z,k],i)=>({x,z,id:"stone."+i,r:.8*k+.3}))].filter(o=>Math.hypot(o.x-X,o.z-Z)<62&&(o.id.startsWith("cw-")||!plotsClear(o.x,o.z)));
function road(x,z){
 let d=Infinity, obj=null;for(const w of ways)for(let i=1;i<w.points.length;i++){
 const a=w.points[i-1],b=w.points[i],dx=b[0]-a[0],dz=b[2]-a[2],q=dx*dx+dz*dz;if(a[3]!=="L0"||b[3]!=="L0"||q<1e-12)continue;
 const t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[2])*dz)/q)),D=Math.hypot(x-a[0]-t*dx,z-a[2]-t*dz)-.5*w.width;
 if(D<d){d=D;obj=w.id;}}return {d,obj};
}
const dry=(x,z)=>{
 const h=mesh(x,z);
 return withinWorld(x,z)&&!waters.surface(x,z,h)&&!waters.surface(x,z,10.35)&&!reserved(x,z,.3)&&road(x,z).d>.9;
};
const rej={low:0,wet:0,grade:0,basin:0,cover:0,water:0,protected:0},sites=[],md=[-1,0,1];
for(let a=0;a<360;a+=4)for(let dist=10;dist<=55;dist+=.5){
 const t=a*Math.PI/180,d=[Math.cos(t),Math.sin(t)],[x,z]=[X+dist*d[0],Z+dist*d[1]],top=mesh(x,z),start=peak;
 if(top>start-.25||top<start-8){rej.low++;continue;}if(!dry(x,z)){rej.wet++;continue;}
 const end=top+.21,grade=(start-end)/dist;if(grade<.015||grade>.29){rej.grade++;continue;}
 let footprint=[],bad=false;
 for(const a of [0,.60,1.20,1.8,2.4])for(const w of [-.78,0,.78]){
  const U=x+d[0]*a+d[1]*w,V=z+d[1]*a-d[0]*w,h=mesh(U,V);
  footprint.push(h);
  if(!dry(U,V)||solids.some(q=>Math.hypot(U-q.x,V-q.z)<=q.r+.30))bad=true;
 }
 if(bad||Math.max(...footprint)-Math.min(...footprint)>.52){rej.basin++;continue;}
 let rootMargin=Infinity,protectedVertical=Infinity,minCover=Infinity,water=false,hits=0,daylight=null,air=0,possiblePad=true,exposed=[];
 for(let s=1;s<dist-1.8;s+=.30){
  const x0=X+d[0]*s,z0=Z+d[1]*s,H=mesh(x0,z0),roof=start-grade*s+.14,C=H-roof;
  if(!withinWorld(x0,z0)||waters.surface(x0,z0,H)||waters.surface(x0,z0,10.35))water=true;
  if(reserved(x0,z0,.3)||road(x0,z0).d<.6){protectedVertical=Math.min(protectedVertical,C);if(C<1.35)hits++;}
  if(solids.some(q=>Math.hypot(x0-q.x,z0-q.z)<q.r)){rootMargin=Math.min(rootMargin,C);if(C<2.9)hits++;}
  minCover=Math.min(minCover,C);
  if(C<.09){
   daylight=daylight??s;exposed.push({s,xyz:[x0,roof-.14,z0],ground:H,cover:C});air=Math.max(air,roof-H);
   for(const g of [-.24,0,.24])if(!dry(x0+d[1]*g,z0-d[0]*g)||solids.some(q=>Math.hypot(x0+d[1]*g-q.x,z0-d[0]*g-q.z)<q.r+.20))possiblePad=false;
  }

 }
 if(water||hits||!possiblePad||(daylight!==null&&(dist-daylight>6||air>.82))){if(water)rej.water++;if(hits)rej.protected++;if(minCover<.09)rej.cover++;continue;}
 sites.push({a,dist,xyz:[x,end,z],top,minCover,protectedVertical:Number.isFinite(protectedVertical)?protectedVertical:null,rootMargin:Number.isFinite(rootMargin)?rootMargin:null,
  fallM:start-end,grade,daylightM:daylight,airGapM:air,exposed,apronReliefM:Math.max(...footprint)-Math.min(...footprint),routing:"Only dry gravity design screen until actual outlet, hydraulic and ground retention acceptance."});
}
sites.sort((a,b)=>a.dist-b.dist);
console.log(JSON.stringify({scope:"Physical source terrain and Pine_2 dimensions; local root exclusion and gravity discharge design survey only, active rain not tested.",pine:{id:asset.id,model:asset.model,position:asset.points[0],scale:asset.scale,yaw:asset.yaw,productionColl:{shape:"cylinder",radiusM:rad,halfHeightM:hh,center:[x,treeY+hh,z]},dimensions:dims.toArray(),rootZone},proof:{worstCoverM:minRoot,clearanceBelowProtectiveSoilM:minRoot-1.65,closestPlanM:dNear,protectedProbeCount:tests.length,worst:tests.sort((a,b)=>a[7]-b[7]).slice(0,4)},drain:{from:p56.position,proposedPipeAxisY:peak,sites:sites.slice(0,7),testedSearchMaxM:55,rej,assumptions:{pipeCoreOuterRadiusM:.14,minGrade:.015,dryHoldBasinProjectedM:[2.4,1.56]},authority:false},source:{model:modelHash,field:sha(read(field)),align:sha(read(process.argv[6])),phase:sha(read(phaseFile)),protectedAttribution:sha(read(attrFile))}}));
}finally{await s.close();}
