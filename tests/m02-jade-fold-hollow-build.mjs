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



const old=json(process.argv[4]).geometry;
assert.equal(sha(read(process.argv[4])),"eb53da9035a92ea20357b8306f8127861d825401b514560c0adb9e018a0d8a93");
const M=old.sockets[1],E=json(process.argv[5]).rail.ports[1];
const raw=json("src/world/plots.json"),rocks=raw.stones.map(([x,z,r],i)=>({id:"stone."+i,x,z,r:.8*r,lo:height(x,z)-1,hi:height(x,z)+.78*r}));
const roots=districts.flatMap(d=>d.features).filter(f=>f.solid&&/Tree|Pine/.test(f.model??"")).map(f=>({id:f.id,x:f.points[0][0],z:f.points[0][2],r:.35*f.scale,lo:f.points[0][1],hi:f.points[0][1]+.70*7.8847852*f.scale}));
const objects=[...rocks,...roots];
const R=6.5;
const {compileFixedRailLane}=await s.ssrLoadModule("/src/cartography/rail-line.ts");
const v=(a,b)=>a.map((v,i)=>v-b[i]), p=(a,b)=>a.map((v,i)=>v+b[i]),m=(v,s)=>v.map(x=>x*s), norm=v=>Math.hypot(...v),u=a=>m(a,1/norm(a)),dot=(a,b)=>a.reduce((q,v,i)=>q+v*b[i],0),cross=(a,b)=>a[0]*b[1]-a[1]*b[0];
const xz=a=>[a[0],a[2]], start=xz(M.position),end=xz(E.position),T=u(xz(M.tangent)),Q=u(xz(E.tangent));
const profiles=[
 {id:"inside-west-fold",via:[[135,151],[119,156],[113,167],[110,192],[108,208],[109,223.85]]},
 {id:"looser-west-fold",via:[[132,151],[104,155],[96,169],[95,195],[96,220],[108,224.25]]}
];
function knots(prof){
 const pts=[start,p(start,m(T,4)),...prof.via,p(end,m(Q,6)),end];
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
const h1=M.position[1],h2=E.position[1],e1=M.tangent[1]/norm(xz(M.tangent)),e2=-E.tangent[1]/norm(xz(E.tangent)),z=4,g=(h2-h1-(e1+e2)*z/2)/(total-z);
const y=s=>s<z?h1+e1*s+(g-e1)*s*s/(2*z):s>total-z?h2-e2*(total-s)+(e2-g)*(total-s)**2/(2*z):h1+(e1+g)*z/2+g*(s-z);
function wayDist(x,z){
 let best=Infinity,which=null,h=null;
 for(const w of ways)for(let i=1;i<w.points.length;i++){
  const a=w.points[i-1], b=w.points[i];if(a[3]!=="L0"||b[3]!=="L0")continue;
  const dx=b[0]-a[0],dz=b[2]-a[2],n=dx*dx+dz*dz,t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[2])*dz)/n)),d=Math.hypot(x-a[0]-t*dx,z-a[2]-t*dz)-w.width/2;
  if(d<best){best=d;which=w.id;h=a[1]+t*(b[1]-a[1]);}
 }
 return {best,which,h};
}
const issues={};
for(const {point:[x,z],dir:[dx,dz],s} of points){
 const reasons={};
 for(const w of [-1.85,-1,0,1,1.85]){
 const a=x-dz*w,b=z+dx*w,h=mesh(a,b),Y=y(s),way=wayDist(a,b);
 if(!withinWorld(a,b))reasons.outside=[a,b];
 const obstacle=objects.find(o=>Y+2.8>=o.lo&&Y-.50<=o.hi&&Math.hypot(o.x-a,o.z-b)<o.r+.14);if(obstacle)reasons[obstacle.id]=[a,b,Y];
 if(waters.surface(a,b,10.35))reasons.water=[a,b];
 if(reserved(a,b,.3)&&way.best>1.8)reasons.otherReserve=[a,b];
 if(way.best<.42&&Y-.25-Math.max(h,way.h)<2.4)reasons[way.which+"-low"]=[a,b,Y-.25-Math.max(h,way.h)];
 if(h-Y>3.55)reasons.rockBore=[a,b,h-Y];
 if(Y-h>1.3)reasons.bridge=[a,b,Y-h];
 }
 for(const [k,v] of Object.entries(reasons)){const q=issues[k]??={count:0,first:{s,v},last:null};q.count++;q.last={s,v};}
}
return {sampleStations:points.filter((_,i)=>i%12===0).map(({s,point})=>[s,...point,y(s),mesh(...point)]),id:spec.id,horizontalM:total,clearFirstM:Math.min(total, ...Object.entries(issues).filter(([k])=>!["bridge","rockBore"].includes(k)).map(([k,o])=>o.first.s)),zDelta:h2-h1,gradeMax:Math.max(Math.abs(e1),Math.abs(e2),Math.abs(g)),issues,filletErrors:errors,stepM:.25,start,end,waypoints:spec.via};
}

const chosen=profiles[1], survey=scan(chosen), rejected=scan(profiles[0]), cat=knots(chosen);
assert(!survey.filletErrors.length&&!Object.keys(survey.issues).some(k=>!["bridge","rockBore"].includes(k)));
const h0=M.position[1],h1=E.position[1],a0=M.tangent[1]/norm(xz(M.tangent)),a1=-E.tangent[1]/norm(xz(E.tangent));
const marks=4,span=survey.horizontalM,k=(h1-h0-(a0+a1)*marks/2)/(span-marks);
const originalHeight=n=>n<marks?h0+a0*n+(k-a0)*n*n/(2*marks):n>span-marks?h1-a1*(span-n)+(a1-k)*(span-n)**2/(2*marks):h0+(a0+k)*marks/2+k*(n-marks);
const originalGrade=n=>n<marks?a0+(k-a0)*n/marks:k;
assert.equal(sha(read(process.argv[6])),"c895efb3ba51def42318c00c0075527e114dc427a64844cbb873948174283792");
const previous=json(process.argv[6]).geometry,port=previous.sockets[1],begin=61.0,limit=82.0;
const initialGrade=port.tangent[1]/norm(xz(port.tangent)),lowGrade=-.095,finalGrade=-.022;
const xs=[0,6,20,27], mid0=port.position[1]+(initialGrade+lowGrade)*3,mid1=mid0+lowGrade*14;
const heightAt=n=>{const d=n-begin;return d<6?port.position[1]+initialGrade*d+(lowGrade-initialGrade)*d*d/12:d<20?mid0+lowGrade*(d-6):d<27?mid1+lowGrade*(d-20)+(finalGrade-lowGrade)*(d-20)**2/14:mid1+(lowGrade+finalGrade)*3.5+finalGrade*(d-27)};
const gradeAt=n=>{const d=n-begin;return d<6?initialGrade+(lowGrade-initialGrade)*d/6:d<20?lowGrade:d<27?lowGrade+(finalGrade-lowGrade)*(d-20)/7:finalGrade};
let seq=0,l=0;const edges=[];
for(const seg of cat.L){
 const c=seg.curve,len=c?Math.abs(c.a)*R:norm(v(seg.A,seg.B));
 if(l>=limit)break;
 if(l+len<=begin){l+=len;continue;}
 const first=Math.max(begin,l),until=Math.min(l+len,limit),stops=Array.from({length:Math.ceil((until-first)/5)+1},(_,i)=>first+(until-first)*i/Math.ceil((until-first)/5));
 for(let i=1;i<stops.length;i++){
  const start=stops[i-1],end=stops[i],f0=(start-l)/len,f1=(end-l)/len;
  const A=c?p(c.c,m([Math.cos(c.phi+c.a*f0),Math.sin(c.phi+c.a*f0)],R)):p(seg.A,m(v(seg.B,seg.A),f0));
  const B=c?p(c.c,m([Math.cos(c.phi+c.a*f1),Math.sin(c.phi+c.a*f1)],R)):p(seg.A,m(v(seg.B,seg.A),f1));
  const tang=f=>c?m([-Math.sin(c.phi+c.a*f),Math.cos(c.phi+c.a*f)],Math.sign(c.a)):u(v(B,A));
  const d=c?R*4/3*Math.tan((end-start)/R/4):(end-start)/3;
  const tA=tang(f0),tB=tang(f1);
  edges.push({id:"m02.return.fold-hollow."+seq++,points:[[A[0],heightAt(start),A[1]],[A[0]+d*tA[0],heightAt(start)+d*gradeAt(start),A[1]+d*tA[1]],[B[0]-d*tB[0],heightAt(end)-d*gradeAt(end),B[1]-d*tB[1]],[B[0],heightAt(end),B[1]]]});
 }
 l+=len;
}
// Fold tiny tangent-correction arcs into the first ~2.4m of their
// following straight. Keep exact outer knots and tangents and verify the
// midpoint departure against the 0.25m surveyed polyline below.
const lerp=(a,b,t)=>p(a,m(v(b,a),t));
function split(c,t){const a=lerp(c[0],c[1],t),b=lerp(c[1],c[2],t),d=lerp(c[2],c[3],t),e=lerp(a,b,t),f=lerp(b,d,t),q=lerp(e,f,t);return [[c[0],a,e,q],[q,f,d,c[3]]]}
for(let j=0;j<edges.length;j++){
 const chord=o=>norm(v(o.points[3],o.points[0]));
 if(chord(edges[j])>=1.0)continue;
 let k=j+1;while(k<edges.length&&chord(edges[k])<1.0)k++;
 assert(k<edges.length&&chord(edges[k])>2.6);
 const [left,right]=split(edges[k].points,2.4/chord(edges[k])),A=edges[j].points[0],B=left[3],ta=u(v(edges[j].points[1],A)),tb=u(v(B,left[2])),D=norm(v(B,A))/3;
 let selected=null,best=0;
 for(const f of [.70,.80,.90,1,1.08,1.16,1.24,1.32,1.40,1.48])for(const g of [.7,.8,.9,1,1.1,1.2,1.3,1.4]){
  const candidate={...edges[j],points:[A,p(A,m(ta,D*f)),v(B,m(tb,D*g)),B]};
  try{const c=compileFixedRailLane("main",[candidate],.16,6,0).edges[0],r=c.radius??100;
   if(r>best){best=r;selected=candidate;}
  }catch{}
 }
 assert(selected,"merged bounded curve must meet original radius/grade "+j);
 edges.splice(j,k-j+1,selected,{...edges[k],points:right});
}
const lane=compileFixedRailLane("main",edges,.16,6,0),end0=lane.at(0),end1=lane.at(lane.lengthM);
assert(norm(v(port.position,end0.position))<.001&&dot(port.tangent,end0.tangent)>.99985);
const trace=cat.L.flatMap(seg=>{const c=seg.curve,len=c?Math.abs(c.a)*R:norm(v(seg.A,seg.B)),n=Math.ceil(len/.04);
 return Array.from({length:n+1},(_,i)=>{const f=i/n,z=c?c.phi+c.a*f:0;
 return c?p(c.c,m([Math.cos(z),Math.sin(z)],R)):p(seg.A,m(v(seg.B,seg.A),f));});
});
const maxTrackPlanDifference=Math.max(...Array.from({length:241},(_,i)=>Math.min(...trace.map(p=>norm(v(xz(lane.at(lane.lengthM*i/240).position),p))))));
assert(maxTrackPlanDifference<.12);
const loc=(s,w,h=0)=>{const a=lane.at(s),[x,y,z]=a.position,t=u(xz(a.tangent));return [x-w*t[1],y+h,z+w*t[0]]};
const guard=(x,z)=>!withinWorld(x,z)||reserved(x,z,.30)||path(x,z)<2||!!waters.surface(x,z,10.35);
const occupied=(x,y,z)=>objects.find(o=>y>=o.lo-.14&&y<=o.hi+.14&&Math.hypot(o.x-x,o.z-z)<o.r+.15);
const face=[0,1,2,0,2,3,4,6,5,4,7,6,0,4,5,0,5,1,1,5,6,1,6,2,2,6,7,2,7,3,3,7,4,3,4,0],parts=[],pads=[];
const part=(id,a,b,t0,t1,lo,hi,role)=>parts.push({id:"m02.return.fold-hollow."+id,role,vertices:[[a,t0,lo],[a,t1,lo],[a,t1,hi],[a,t0,hi],[b,t0,lo],[b,t1,lo],[b,t1,hi],[b,t0,hi]].map(p=>loc(...p)),indices:face});
let minUnder=Infinity,maxY=0,checks=0,hard=[];
for(let i=0;i<=240;i++)for(const w of [-1.42,-.71,0,.71,1.42]){
 const d=lane.lengthM*i/240,[x,y,z]=loc(d,w),ground=mesh(x,z);checks++;
 minUnder=Math.min(minUnder,y-ground-.67);
 if(guard(x,z)||occupied(x,y-.35,z)||y<ground+.67)hard.push({d,w,x,y,z,ground,object:occupied(x,y-.35,z)?.id});
}
assert(!hard.length,JSON.stringify(hard.slice(0,8)));
for(const [j,k] of [.94,6.90,12.50,19.40].entries()){
 let pick=null;
 for(const d of [k,k-.35,k+.35])for(const v of [0,-.42,.42]){
  if(pick||d<.57||d>lane.lengthM-.57)continue;
  const pts=[-1.03,-.51,0,.51,1.03].flatMap(s=>[-1.02,-.51,0,.51,1.02].map(t=>{const [x,,z]=loc(d+s,v+t);return [x,mesh(x,z),z]}));
  if(pts.some(q=>guard(q[0],q[2])||occupied(...q))){if(process.env.DEBUG)console.error(JSON.stringify({d,v,pts:pts.filter(q=>guard(q[0],q[2])||occupied(...q)),ob:pts.map(q=>occupied(...q)?.id)}));continue;}
  const lo=Math.min(...pts.map(a=>a[1]))-.25,hi=loc(d,0,-.44)[1], tallest=hi-lo;
  if(hi<Math.max(...pts.map(a=>a[1]))+.10||tallest>12.4){if(process.env.DEBUG)console.error({d,v,lo,hi,tallest});continue;}
  pick={d,v,lo,hi,tallest,pts};
 }
 assert(pick,"no dry grounded pier "+k);pads.push(pick);maxY=Math.max(maxY,pick.tallest);
 const datum=loc(pick.d,0)[1],lo=pick.lo-datum,top=-.43;
 part("pier."+j,pick.d-1.03,pick.d+1.03,pick.v-1.02,pick.v+1.02,lo,lo+.58,"solid-embedded-spread-footing");
 for(const d of [-.60,.60]){
  part("paired-shaft."+j+"."+d,pick.d-.58,pick.d+.58,pick.v+d-.31,pick.v+d+.31,lo+.42,top,"paired-viaduct-shaft");
 }
 for (const f of [.25,.50,.75]){
  const tie=lo+(top-lo)*f;part("tie."+j+"."+f,pick.d-.32,pick.d+.32,pick.v-.91,pick.v+.91,tie-.16,tie+.16,"solid-viaduct-cross-tie");
 }
 part("cap."+j,pick.d-.62,pick.d+.62,-1.34,1.34,-.62,-.19,"girder-bearing-crosshead");
}
for(let j=0,n=Math.ceil(lane.lengthM/.42);j<n;j++){
 const a=lane.lengthM*j/n,b=lane.lengthM*(j+1)/n;
 part("deck."+j,a,b,-1.38,1.38,-.24,-.025,"through-deck");
 for(const w of [-.53,.53])part("head."+j+"."+w,a,b,w-.037,w+.037,.052,.206,"running-head");
 for(const w of [-.99,.99])part("run-girder."+j+"."+w,a,b,w-.14,w+.14,-.66,-.16,"continuous-supported-stringer");
}
for(const part of parts){
 assert(typeof part.role==="string"&&part.vertices.flat().every(Number.isFinite));
 for(let j=0;j<part.indices.length;j+=3){
  const [a,b,c]=part.indices.slice(j,j+3).map(i=>part.vertices[i]);
  const h=v(b,a),q=v(c,a);
  assert(Math.hypot(h[1]*q[2]-h[2]*q[1],h[2]*q[0]-h[0]*q[2],h[0]*q[1]-h[1]*q[0])>1e-6);
 }
}
const RAPIER=(await import("../node_modules/@dimforge/rapier3d-compat/rapier.es.js")).default;await RAPIER.init();
const world=new RAPIER.World({x:0,y:0,z:0}),heads=new Set(),refs=new Map();
function triang(vertices,indices,id,head){
 const C=vertices.reduce((r,a)=>r.map((u,i)=>u+a[i]/vertices.length),[0,0,0]);
 const c=world.createCollider(RAPIER.ColliderDesc.trimesh(Float32Array.from(vertices.flatMap(p=>v(p,C))),Uint32Array.from(indices)).setTranslation(...C));
 refs.set(c.handle,id);if(head)heads.add(c.handle);
}
for(const a of [...previous.parts,...parts])triang(a.vertices,a.indices,a.id,a.role==="running-head");
const ground=[];
for(let x=90;x<104;x++)for(let z=164;z<193;z++){
 const a=[x,height(x,z),z],b=[x,height(x,z+1),z+1],c=[x+1,height(x+1,z),z],d=[x+1,height(x+1,z+1),z+1];ground.push(a,b,c,b,d,c);
}
triang(ground,ground.map((_,i)=>i),"unmodified terrain",false);
for(const o of objects.filter(a=>a.x>89&&a.x<105&&a.z>163&&a.z<194)){
 const c=world.createCollider(RAPIER.ColliderDesc.cylinder((o.hi-o.lo)/2,o.r).setTranslation(o.x,(o.hi+o.lo)/2,o.z));refs.set(c.handle,o.id);
}
world.step();
const box=new RAPIER.Cuboid(1.722,1.145,1.167),pv=a=>({x:a[0],y:a[1],z:a[2]});
function attitude(d){
 const [x,y,z]=lane.at(d).tangent,Y=-Math.atan2(z,x)/2,Q=Math.atan2(y,Math.hypot(x,z))/2;
 return {x:Math.sin(Y)*Math.sin(Q),y:Math.sin(Y)*Math.cos(Q),z:Math.cos(Y)*Math.sin(Q),w:Math.cos(Y)*Math.cos(Q)};
}
let sweep=0,rays=0,rerr=0;
for(const dir of [1,-1])for(let i=0;i<190;i++){
 const a=(dir===1?i:190-i)*(lane.lengthM-1.78)/190,b=a+dir*(lane.lengthM-1.78)/190,A=loc(a,0,1.63),B=loc(b,0,1.63);
 const contact=world.castShape(pv(A),attitude(a),pv(v(B,A)),box,.022,1,true);
 assert(!contact,JSON.stringify({a,dir,contact:refs.get(contact?.collider.handle)}));sweep++;
}
for(let j=-20;j<=288;j++)for(const w of [-.53,.53]){
 const d=j<0?j*.01:(lane.lengthM-.014)*j/288;
 const baseXZ=u(xz(port.tangent)),C=d<0?[port.position[0]+d*port.tangent[0]-w*baseXZ[1],port.position[1]+d*port.tangent[1]+.38,port.position[2]+d*port.tangent[2]+w*baseXZ[0]]:loc(d,w,.38);
 const hit=world.castRay(new RAPIER.Ray(pv(C),{x:0,y:-1,z:0}),.38,true,undefined,undefined,undefined,undefined,c=>heads.has(c.handle));
 assert(hit,"actual rail gap d "+d);rays++;rerr=Math.max(rerr,Math.abs(hit.timeOfImpact-.174));
}
assert(rerr<.002);
// Observe lost support if a central production pier is missing; do not allow
// the next distant pier or a render-only element to satisfy the contact.
let supportNegative;
const pad=pads[1],[cx,cy,cz]=loc(pad.d,pad.v+.60,0),point={x:cx,y:cy,z:cz};
const nRay=new RAPIER.Ray(point,{x:0,y:-1,z:0});
const pHit=world.castRay(nRay,.8,true,undefined,undefined,undefined,undefined,c=>refs.get(c.handle)==="m02.return.fold-hollow.paired-shaft.1.0.6");
assert(pHit);world.removeCollider(world.getCollider(pHit.collider.handle),true);world.step();
supportNegative=!world.castRay(nRay,.8,true,undefined,undefined,undefined,undefined,c=>refs.get(c.handle)==="m02.return.fold-hollow.paired-shaft.1.0.6");assert(supportNegative);
world.free();
console.log(JSON.stringify({schema:"windstars.m02.return.jade-fold-hollow.v1",status:"third closed actual geometry across dry steep hollow; no formal publication or opening, later geological and game/animation tests NOT RUN",sources:{intro:sha(read(process.argv[4])),previous:sha(read(process.argv[6])),jadeBore:sha(read(process.argv[5])),terrain:sha(read(field))},survey:{chosen,rejected,selected:survey},geometry:{id:"m02.return.jade-fold-hollow",revision:1,links:[],gaugeM:1.06,edges,parts,pads,lengthM:lane.lengthM,sectionSurveyRangeM:[begin,limit],sockets:[{id:"m02.return.jade-fold-hollow.middle",position:end0.position,tangent:m(end0.tangent,-1),peer:port.id,lockedClosed:true},{id:"m02.return.jade-fold-hollow.fold-toward-jade",position:end1.position,tangent:end1.tangent,lockedClosed:true}],metrics:{minimumRadiusM:Math.min(...lane.edges.map(e=>e.radius??Infinity)),maxGrade:Math.max(...lane.edges.map(e=>e.grade)),profile:{initialGrade,lowGrade,finalGrade},maximumAdjacentPierSpacingM:Math.max(...pads.slice(1).map((p,i)=>p.d-pads[i].d)),turnHeadingChangeDegrees: Math.acos(dot(u(xz(end0.tangent)),u(xz(end1.tangent))))*180/Math.PI,nativeSweep:sweep,wheelRays:rays,rerr,minUnder,maxPierM:maxY,groundChecks:checks,strictFiniteTriangles:parts.reduce((a,p)=>a+p.indices.length/3,0),maxTrackPlanDifference,activePierRemovalRefused:supportNegative,landMoves:0,targetChordNow:norm(v(end1.position,E.position)),unbuiltSurveyTrailM:survey.horizontalM-limit}}}));
}finally{await s.close()}
