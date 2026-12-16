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
const loftFile=process.argv[6];
assert.equal(sha(read(loftFile)),"aeec7c41d2c03b1308a59cd4e84f3f9057059f697f24097debe98229d5b77167");
const THREE=await import("three"),RAPIER=(await import("../node_modules/@dimforge/rapier3d-compat/rapier.es.js")).default;await RAPIER.init();
const V=THREE.Vector3,QUAT=THREE.Quaternion,G=THREE.Matrix4,up=new V(0,1,0),loftWorld=new RAPIER.World({x:0,y:0,z:0});
const B=read(loftFile),m0=B.readUInt32LE(12),gl=JSON.parse(B.subarray(20,20+m0)),bin=28+m0,prim=gl.meshes[0].primitives[0],pa=gl.accessors[prim.attributes.POSITION],ia=gl.accessors[prim.indices];
assert(ia.count===37*36&&pa.componentType===5126&&[5123,5125].includes(ia.componentType));
const offset=r=>bin+(r.byteOffset??0)+(gl.bufferViews[r.bufferView].byteOffset??0);
const readIndex=j=>ia.componentType===5125?B.readUInt32LE(offset(ia)+j*4):B.readUInt16LE(offset(ia)+j*2);
const vertex=j=>new V(...[0,1,2].map(i=>B.readFloatLE(offset(pa)+readIndex(j)*12+i*4)));
const base=new QUAT().setFromAxisAngle(up,-84*Math.PI/180),origin=new V(326,17.745,107),loftIndex=new Map();
for(let i=0;i<ia.count;i+=36){
 const A=vertex(i),X=vertex(i+1).sub(A),Y=vertex(i+5).sub(A),Z=A.clone().sub(vertex(i+7)),L=[X.length(),Y.length(),Z.length()];
 const C=A.clone().addScaledVector(X,.5).addScaledVector(Y,.5).addScaledVector(Z,-.5).applyQuaternion(base).add(origin);
 const q=base.clone().multiply(new QUAT().setFromRotationMatrix(new G().makeBasis(X.normalize(),Y.normalize(),Z.normalize())));
 const c=loftWorld.createCollider(RAPIER.ColliderDesc.cuboid(...L.map(a=>a/2)).setTranslation(...C.toArray()).setRotation(q));
 loftIndex.set(c.handle,i/36);
}
loftWorld.step();
const loaded=new RAPIER.Cuboid(1.242,(2.54-.352)/2+.022,.682);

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
function scan(spec){
const {L,errors}=knots(spec);
const points=[];let total=0;
for(const seg of L){
 const len=seg.curve?Math.abs(seg.curve.a)*R:norm(v(seg.A,seg.B)),n=Math.ceil(len/.25);
 for(let i=0;i<n;i++){
  const f=i/n,c=seg.curve,k=c?c.phi+c.a*f:0,dir=c?m([-Math.sin(k),Math.cos(k)],Math.sign(c.a)):u(v(seg.B,seg.A)),point=c?p(c.c,m([Math.cos(k),Math.sin(k)],R)):p(seg.A,m(v(seg.B,seg.A),f));
  points.push({point,dir,s:total+len*f});
 }
 total+=len;
}
const ways=districts.flatMap(d=>d.ways).filter(w=>w.points.some(p=>p[3]==="L0"));
const h1=early.position[1],h2=E.position[1],e1=early.tangent[1]/norm(xz(early.tangent)),e2=-E.tangent[1]/norm(xz(E.tangent)),z=4,g=(h2-h1-(e1+e2)*z/2)/(total-z);
const roadCenter=points.reduce((a,b)=>Math.hypot(...v(a.point,[255.9814,132.2532]))<Math.hypot(...v(b.point,[255.9814,132.2532]))?a:b);
const yNodes=[[0,h1,e1],[roadCenter.s-3.15,19.58,0],[roadCenter.s+3.15,19.58,0],[total,h2,e2]];
function y(s){
 const i=yNodes.findIndex((p,i)=>i>0&&p[0]>=s),[a,A,da]=yNodes[i-1],[b,B,db]=yNodes[i],t=(s-a)/(b-a),j=1-t;
 return A*j*j*(1+2*t)+B*t*t*(3-2*t)+(b-a)*(da*t*j*j-db*t*t*j);
}
function wayDist(x,z){
 let best=Infinity,which=null,h=null;
 for(const w of ways)for(let i=1;i<w.points.length;i++){
  const a=w.points[i-1], b=w.points[i];if(a[3]!=="L0"||b[3]!=="L0")continue;
  const dx=b[0]-a[0],dz=b[2]-a[2],n=dx*dx+dz*dz,t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[2])*dz)/n)),d=Math.hypot(x-a[0]-t*dx,z-a[2]-t*dz)-w.width/2;
  if(d<best){best=d;which=w.id;h=a[1]+t*(b[1]-a[1]);}
 }
 return {best,which,h};
}
const issues={}; const envelopeCells=new Set(), outsideCells=new Set();let peakBoundaryInward=0; const profile=[]; let loftExactQueries=0; const loftExact=[]; let zgrade=0, minCWMainCover=Infinity, maximumViaduct=0, peakCover=0, viaduct=0, bore=0; const ext=[[Infinity,Infinity],[-Infinity,-Infinity]];
for(const {point:[x,z],dir:[dx,dz],s} of points){
 const reasons={};
 if(Math.hypot(x-326,z-107)<9){
  const h=Math.atan2(dz,dx);
  for(const H of [h,h+Math.PI]){
   loftExactQueries++;loftWorld.intersectionsWithShape({x,y:y(s)+(2.54+.352)/2,z},{x:0,y:Math.sin(-H/2),z:0,w:Math.cos(-H/2)},loaded,col=>{loftExact.push({s,part:loftIndex.get(col.handle)});return true;});
  }
 }
 for(let q=-1.81;q<=1.813;q+=.125){const A=x-dz*q,B=z+dx*q,key=[Math.round(A*4),Math.round(B*4)].join(":");envelopeCells.add(key);if(!withinWorld(A,B)){outsideCells.add(key);for(let delta=.025;delta<=3;delta+=.025){if(withinWorld(A+Math.sign(q)*dz*delta,B-Math.sign(q)*dx*delta)){peakBoundaryInward=Math.max(peakBoundaryInward,delta);break;}}}} const d=s>0?Math.min(.05,s):.05;
 zgrade=Math.max(zgrade,Math.abs(s>0?(y(s)-y(s-d))/d:(y(d)-y(s))/d));
 let isBore=false,isBridge=false;
 if(profile.length===0||s-profile.at(-1).s>=4)profile.push({s,point:[x,y(s),z],ground:mesh(x,z)});

 for(const w of [-1.81,-1.2,-.6,0,.6,1.2,1.81]){
 const a=x-dz*w,b=z+dx*w,h=mesh(a,b),Y=y(s),way=wayDist(a,b);
 for(const [j,n] of [a,b].entries()){ext[0][j]=Math.min(ext[0][j],n);ext[1][j]=Math.max(ext[1][j],n);}
 if(way.best<.30&&way.which==="cw-main")minCWMainCover=Math.min(minCWMainCover,Math.min(h,way.h)-Y-3.49);
 if(w===0){if(h-Y>=3.49){isBore=true;peakCover=Math.max(peakCover,h-Y);}if(Y-h>=1.3){isBridge=true;maximumViaduct=Math.max(maximumViaduct,Y-h);}}
 for(const q of layout.plots){
  const E=layout.envelopes[q.model],angle=q.yaw*Math.PI/180,u=a-q.center[0],v=b-q.center[1],X=u*Math.cos(angle)-v*Math.sin(angle),Z=u*Math.sin(angle)+v*Math.cos(angle),gy=mesh(...q.center);
  if(Math.abs(X)<E.visibleX+.75&&Math.abs(Z)<E.visibleZ+.75&&Y+3.50>gy+E.bottom-.8&&Y-.85<gy+7.0)reasons[q.id]=[a,b,Y,gy];
 }
 for(const f of layout.reserves)if(Math.hypot(a-f.center[0],b-f.center[1])<f.radius+.4&&Y+3.50>h-1.25&&Y-.85<h+2.5)reasons[f.id]=[a,b,Y-h];
 for(const f of roots)if(Math.hypot(a-f.x,b-f.z)<f.r&&Y+3.5>h-1.15&&Y-.55<h+4.5)reasons[f.id]=[a,b,Y-h];
 if(!withinWorld(a,b))reasons.outside=[a,b];
 if(waters.surface(a,b,10.35))reasons.water=[a,b];
 if(reserved(a,b,.3)&&way.best>1.8)reasons.otherReserve=[a,b];
 if(way.best<.42&&Y-.63-Math.max(h,way.h)<2.4&&Y+3.50>Math.min(h,way.h)-1.25)reasons[way.which+"-interface"]=[a,b,Y,h,way.h];
 if(h-Y>3.55)reasons.rockBore=[a,b,h-Y];
 if(Y-h>1.3)reasons.bridge=[a,b,Y-h];
 }
 if(isBore)bore+=.25;if(isBridge)viaduct+=.25;
 for(const [k,v] of Object.entries(reasons)){const q=issues[k]??={count:0,first:{s,v},last:null};q.count++;q.last={s,v};}
}
return {id:spec.id,horizontalM:total,zDelta:h2-h1,gradeMax:zgrade,nominalRadiusM:R,boundsWithEnvelope:ext,roadCenter,yNodes,sampledAreaEstimateM2:envelopeCells.size/16,outsideSampledAreaEstimateM2:outsideCells.size/16,maxSampleRetractionToExistingBoundaryM:peakBoundaryInward,boreSampledApproxM:bore,viaductSampledApproxM:viaduct,maximumRailOverGroundM:maximumViaduct,exactLoftColliders:37,loftNative:{queries:loftExactQueries,hits:loftExact},comparison:{prior138MNormalizedReplacementM:138.33878702530023+4.50,deltaM:total-(138.33878702530023+4.50),priorEnvelopeM2:514.25,deltaFootprintEstimateM2:envelopeCells.size/16-514.25},peakCover,minCWMainCover,profile,issues,filletErrors:errors,stepM:.25,start,end,waypoints:spec.via};
}
console.log(JSON.stringify({endpoints:[M,E],scope:"Outside samples and layout parcel masks fail closed. Road profiles use the original interpolated triangles; estimated area uses 0.25m unique raster-cell centers and is not a cadastral/permit delta; woodland, homes and reserve labels are protected footprint tests, not new colliders. No grades relaxed, no mesh written, no commissioning. Original road/house/farm assets pinned. Prior 138.339m profile entry was 4.1m before the sealed port, this entry is 8.6m; compare by adding back 4.5m for common-start equalization. The nominal 331.295m whole-corridor approval is not a geometric tolerance or a permission for this northern alternative.",status:"One directional long contour measured, no links or construction. Horizontal circular fillets, signed elevation profiles, 0.25m sampled envelope; no construction design or alignment 3D-positive.",profiles:profiles.map(scan)},null,2));loftWorld.free();
}finally{await s.close()}
