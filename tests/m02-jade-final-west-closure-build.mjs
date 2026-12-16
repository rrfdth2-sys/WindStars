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
assert.equal(sha(read(process.argv[6])),"5d2ac9750353252394c6491db01612e0c9365bcd70340aada1b689078edb9443");
const previous=json(process.argv[6]).geometry,port=previous.sockets[1],begin=82.0,limit=survey.horizontalM;
const formerBore=json(process.argv[5]), stone=rocks.find(o=>o.id==="stone.726");
assert(stone&&formerBore.rail.gaugeM===1.06);
const abutting=compileFixedRailLane("main",formerBore.rail.edges,.16,6,0);
const levels=[[82,port.position[1],port.tangent[1]/norm(xz(port.tangent))],[91,10.93,0],[105,11.46,.083],[121,12.33,0],[limit,E.position[1],-E.tangent[1]/norm(xz(E.tangent))]];
function vertical(s){
 const i=Math.max(0,Math.min(levels.length-2,levels.findIndex(a=>a[0]>=s)-1)),[a,ya,da]=levels[i],[b,yb,db]=levels[i+1],d=b-a,t=(s-a)/d;
 return [ya*(2*t**3-3*t*t+1)+yb*(-2*t**3+3*t*t)+d*(da*(t**3-2*t*t+t)+db*(t**3-t*t)),(ya*(6*t*t-6*t)+yb*(-6*t*t+6*t))/d+da*(3*t*t-4*t+1)+db*(3*t*t-2*t)];
}
const heightAt=n=>vertical(n)[0],gradeAt=n=>vertical(n)[1];
let seq=0,l=0;const edges=[];
for(const seg of cat.L){
 const c=seg.curve,len=c?Math.abs(c.a)*R:norm(v(seg.A,seg.B));
 if(l>=limit)break;
 if(l+len<=begin){l+=len;continue;}
 const first=Math.max(begin,l),until=Math.min(l+len,limit),stops=Array.from({length:Math.ceil((until-first)/4)+1},(_,i)=>first+(until-first)*i/Math.ceil((until-first)/4));
 for(let i=1;i<stops.length;i++){
  const start=stops[i-1],end=stops[i],f0=(start-l)/len,f1=(end-l)/len;
  const A=c?p(c.c,m([Math.cos(c.phi+c.a*f0),Math.sin(c.phi+c.a*f0)],R)):p(seg.A,m(v(seg.B,seg.A),f0));
  const B=c?p(c.c,m([Math.cos(c.phi+c.a*f1),Math.sin(c.phi+c.a*f1)],R)):p(seg.A,m(v(seg.B,seg.A),f1));
  const tang=f=>c?m([-Math.sin(c.phi+c.a*f),Math.cos(c.phi+c.a*f)],Math.sign(c.a)):u(v(B,A));
  const d=c?R*4/3*Math.tan((end-start)/R/4):(end-start)/3;
  const tA=tang(f0),tB=tang(f1);
  edges.push({id:"m02.return.fold-final."+seq++,points:[[A[0],heightAt(start),A[1]],[A[0]+d*tA[0],heightAt(start)+d*gradeAt(start),A[1]+d*tA[1]],[B[0]-d*tB[0],heightAt(end)-d*gradeAt(end),B[1]-d*tB[1]],[B[0],heightAt(end),B[1]]]});
 }
 l+=len;
}
// Fold tiny tangent-correction arcs into the first ~2.4m of their
// following straight. Keep exact outer knots and tangents and verify the
// midpoint departure against the 0.25m surveyed polyline below.
const lerp=(a,b,t)=>p(a,m(v(b,a),t));
function split(c,t){const a=lerp(c[0],c[1],t),b=lerp(c[1],c[2],t),d=lerp(c[2],c[3],t),e=lerp(a,b,t),f=lerp(b,d,t),q=lerp(e,f,t);return [[c[0],a,e,q],[q,f,d,c[3]]]}
if(process.env.DEBUG)console.error(edges.map(e=>[e.id,norm(v(e.points[3],e.points[0]))]));
for(let j=0;j<edges.length;j++){
 const chord=o=>norm(v(o.points[3],o.points[0]));
 if(chord(edges[j])>=1.0)continue;
 let k=j+1;while(k<edges.length&&chord(edges[k])<1.0)k++;
 assert(k<edges.length&&chord(edges[k])>2.6);
 const keepTail=chord(edges[k])>3.5;
 const [left,right]=split(edges[k].points,keepTail?2.4/chord(edges[k]):1),A=edges[j].points[0],B=left[3],ta=u(v(edges[j].points[1],A)),tb=u(v(B,left[2])),D=norm(v(B,A))/3;
 let selected=null,best=0;
 for(const f of [.70,.80,.90,1,1.08,1.16,1.24,1.32,1.40,1.48])for(const g of [.7,.8,.9,1,1.1,1.2,1.3,1.4]){
  const candidate={...edges[j],points:[A,p(A,m(ta,D*f)),v(B,m(tb,D*g)),B]};
  try{const c=compileFixedRailLane("main",[candidate],.16,6,0).edges[0],r=c.radius??100;
   if(r>best){best=r;selected=candidate;}
  }catch{}
 }
 assert(selected,"merged bounded curve must meet original radius/grade "+j);
 edges.splice(j,k-j+1,...(keepTail?[selected,{...edges[k],points:right}]:[selected]));
}
const lane=compileFixedRailLane("main",edges,.16,6,0),end0=lane.at(0),end1=lane.at(lane.lengthM);
assert(norm(v(port.position,end0.position))<.001&&dot(port.tangent,end0.tangent)>.99985);
assert(norm(v(E.position,end1.position))<.001&&dot(E.tangent,end1.tangent)<-.99985);
const trace=cat.L.flatMap(seg=>{const c=seg.curve,len=c?Math.abs(c.a)*R:norm(v(seg.A,seg.B)),n=Math.ceil(len/.04);
 return Array.from({length:n+1},(_,i)=>{const f=i/n,z=c?c.phi+c.a*f:0;
 return c?p(c.c,m([Math.cos(z),Math.sin(z)],R)):p(seg.A,m(v(seg.B,seg.A),f));});
});
const maxTrackPlanDifference=Math.max(...Array.from({length:241},(_,i)=>Math.min(...trace.map(p=>norm(v(xz(lane.at(lane.lengthM*i/240).position),p))))));
assert(maxTrackPlanDifference<.12);
const loc=(s,w,h=0)=>{const a=lane.at(s),[x,y,z]=a.position,t=u(xz(a.tangent));return [x-w*t[1],y+h,z+w*t[0]]};
const guard=(x,z)=>!withinWorld(x,z)||reserved(x,z,.30)||path(x,z)<2||!!waters.surface(x,z,10.35);
const occupied=(x,y,z)=>objects.find(o=>y>=o.lo-.14&&y<=o.hi+.14&&Math.hypot(o.x-x,o.z-z)<o.r+.15);
const flare=d=>.32*Math.min(1,Math.max(0,d-23.8)/2,Math.max(0,48.5-d)/3);
const face=[0,1,2,0,2,3,4,6,5,4,7,6,0,4,5,0,5,1,1,5,6,1,6,2,2,6,7,2,7,3,3,7,4,3,4,0],parts=[],pads=[];
const part=(id,a,b,t0,t1,lo,hi,role)=>parts.push({id:"m02.return.fold-final."+id,role,vertices:[[a,t0,lo],[a,t1,lo],[a,t1,hi],[a,t0,hi],[b,t0,lo],[b,t1,lo],[b,t1,hi],[b,t0,hi]].map(([s,w,h])=>loc(s,w+(role==="rock-lining-wall"||role==="solid-portal-crown"?Math.sign(w)*flare(s):0),h)),indices:face});

let guards=0,minStoneStand=Infinity,rockCoverMin=Infinity,rockCoverMax=-Infinity,crownCount=0,rockCount=0;
const toe=[],cuts=[],crownStart=20.65,groundedSill=24.1,halfClear=1.82,roof=3.48;
for(let j=0;j<=240;j++)for(const w of [-halfClear,-.91,0,.91,halfClear]){
 const d=lane.lengthM*j/240,[x,y,z]=loc(d,w+Math.sign(w)*flare(d)),h=mesh(x,z),obs=objects.filter(o=>Math.hypot(o.x-x,o.z-z)<o.r+.15);
 assert(!guard(x,z),JSON.stringify({d,w,x,z,guard:true}));
 assert(!obs.some(o=>o.lo<y+roof+.14&&o.hi>y-.85),JSON.stringify({d,w,x,z,obs:obs.map(o=>o.id)}));
 guards++;
 if(Math.hypot(stone.x-x,stone.z-z)<stone.r+.15)minStoneStand=Math.min(minStoneStand,stone.lo-y-roof);
 if(d>=groundedSill){
  rockCoverMin=Math.min(rockCoverMin,h-y-roof);rockCoverMax=Math.max(rockCoverMax,h-y-roof);
  if(h-y-roof>=1.5)rockCount++;
 }
}
assert(minStoneStand>4.0&&rockCount>400);
const cells=[];
const panels=Math.ceil(lane.lengthM/.43);
for(let j=0;j<panels;j++){
 const a=lane.lengthM*j/panels,b=lane.lengthM*(j+1)/panels;
 const [l0,r0,l1,r1]=[loc(a,-halfClear-flare(a)),loc(a,halfClear+flare(a)),loc(b,-halfClear-flare(b)),loc(b,halfClear+flare(b))];
 const A=lane.at(a).position,B=lane.at(b).position,dx=B[0]-A[0],dz=B[2]-A[2],ll=dx*dx+dz*dz;
 const cy=p=>A[1]+((p[0]-A[0])*dx+(p[2]-A[2])*dz)/ll*(B[1]-A[1]);
 const sq=[l0,r0,r1,l1],mid=loc((a+b)/2,0);
 const planes=sq.map((a,i)=>{const b=sq[(i+1)%4],t=p=>(b[0]-a[0])*(p[2]-a[2])-(b[2]-a[2])*(p[0]-a[0]),pol=Math.sign(t(mid));return p=>pol*t(p)});
 if(b>=16.0)cells.push([...planes,p=>p[1]-cy(p)+.70,p=>cy(p)+3.56-p[1]]);
 part("deck."+j,a,b,-1.60,1.60,-.58,-.033,"founded-railway-bed");
 for(const w of [-.53,.53])part("head."+j+"."+w,a,b,w-.037,w+.037,.05,.206,"running-head");
 if(a<groundedSill)for(const w of [-1.08,1.08])part("under."+j+"."+w,a,b,w-.13,w+.13,-.86,-.45,"continuous-truss-bearing");
 if(b>19.40)for(const w of [-1.59,1.59])part("wall."+j+"."+w,a,b,w-.15,w+.15,-.88,3.28,"rock-lining-wall");
 if(b>crownStart){part("roof."+j,a,b,-1.74,1.74,3.25,roof,"solid-portal-crown");crownCount++;}
}
for (const [j,target] of [1.27,7.00,12.62,17.57,20.45].entries()){
 let selected=null;
 for(const d of [target,target-.3,target+.3])for(const w of [0,-1.23,1.23,-.92,.92]){
  if(selected)continue;
  const footprint=[-.45,0,.45].flatMap(a=>[-.40,0,.40].map(b=>{const [x,y,z]=loc(d+a,w+b);return [x,mesh(x,z),z]}));
  const floor=loc(d,0)[1],high=Math.max(...footprint.map(p=>p[1])),low=Math.min(...footprint.map(p=>p[1]));
  if(high>floor-.31||floor-low>5||footprint.some(([x,y,z])=>guard(x,z)||objects.some(o=>y<o.hi&&y>=o.lo-.16&&Math.hypot(o.x-x,o.z-z)<o.r+.16)))continue;
  selected={d,w,footprint,low,high,floor};
 }
 assert(selected,"no verified low side founded landing "+target);
 const {d,w,low,floor}=selected;
 part("foundation."+j,d-.45,d+.45,w-.43,w+.43,low-floor-.24,-.48,"ground-founded-portal-or-dry-pier");
 part("bearing."+j,d-.45,d+.45,-1.29,1.29,-.79,-.47,"solid-pier-to-girders-crosshead");
 pads.push(selected);
}
const rawTriangles=[],nextTriangles=[],oldTiles=new Map(formerBore.cut.triangles.map(t=>[t.cell.join(",")+":"+t.triangleIndex,t.replaceWith]));
let cutProbe=0,untouchedStone=0,mergedPrior=0,minStoneCutSeparationM=Infinity;
for(let x=90;x<124;x++)for(let z=185;z<230;z++){
 const a=[x,height(x,z),z],b=[x,height(x,z+1),z+1],c=[x+1,height(x+1,z),z],d=[x+1,height(x+1,z+1),z+1];
 for(const [k,q] of [[0,[a,b,c]],[1,[b,d,c]]]){
  const id=[x,z].join(",")+":"+k, originals=oldTiles.get(id)??[q];rawTriangles.push(...originals);
  let changed=false;
  const next=originals.flatMap(t=>{
   const sliced=subtractCells(t,cells,poly=>{for(const q of poly){
    cutProbe++;assert(!guard(q[0],q[2]),JSON.stringify({protectedCut:q}));
    if(Math.hypot(q[0]-stone.x,q[2]-stone.z)<stone.r+.45){minStoneCutSeparationM=Math.min(minStoneCutSeparationM,stone.lo-q[1]);assert(stone.lo-q[1]>4.0,JSON.stringify({cutStoneBase:q}));}
   }});
   if(sliced)changed=true;return sliced??[t];
  });
  nextTriangles.push(...next);
  if(changed){cuts.push({cell:[x,z],triangleIndex:k,replaceWith:next});if(oldTiles.has(id))mergedPrior++;}
  else if(Math.hypot(x+.5-stone.x,z+.5-stone.z)<stone.r+.45)untouchedStone++;
 }
}
assert(cuts.length>30&&untouchedStone>20);
for(const p of parts){
 assert(typeof p.role==="string"&&p.vertices.flat().every(Number.isFinite));
 for(let i=0;i<p.indices.length;i+=3){
  const [x,y,z]=p.indices.slice(i,i+3).map(i=>p.vertices[i]),a=v(y,x),b=v(z,x);
  assert(Math.hypot(a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0])>1e-6,p.id);
 }
}
const RAPIER=(await import("../node_modules/@dimforge/rapier3d-compat/rapier.es.js")).default;await RAPIER.init();
const box=new RAPIER.Cuboid(1.722,1.145,1.167),pv=a=>({x:a[0],y:a[1],z:a[2]});
const previousLane=compileFixedRailLane("main",previous.edges,.16,6,0);
function full(d){
 if(d<0)return previousLane.at(previousLane.lengthM+d);
 if(d<=lane.lengthM)return lane.at(d);
 const p=abutting.at(abutting.lengthM-(d-lane.lengthM));return {...p,tangent:m(p.tangent,-1)};
}
function attitude(t){const [x,y,z]=t,Y=-Math.atan2(z,x)/2,Q=Math.atan2(y,Math.hypot(x,z))/2;
 return {x:Math.sin(Y)*Math.sin(Q),y:Math.sin(Y)*Math.cos(Q),z:Math.cos(Y)*Math.sin(Q),w:Math.cos(Y)*Math.cos(Q)};
}
function fullPos(d,w=0,h=0){const f=full(d),[x,y,z]=f.position,[a,b]=u(xz(f.tangent));return [x-w*b,y+h,z+w*a];}
function run(candidate){
 const world=new RAPIER.World({x:0,y:0,z:0}),heads=new Set(),refs=new Map();
 function triang(vertices,indices,id,head){
  const C=vertices.reduce((r,a)=>r.map((u,i)=>u+a[i]/vertices.length),[0,0,0]);
  const c=world.createCollider(RAPIER.ColliderDesc.trimesh(Float32Array.from(vertices.flatMap(p=>v(p,C))),Uint32Array.from(indices)).setTranslation(...C));
  refs.set(c.handle,id);if(head)heads.add(c.handle);
 }
 for(const a of [...previous.parts,...parts,...formerBore.parts])triang(a.vertices,a.indices,a.id,["running-head","rail-head"].includes(a.role));
 const grou=(candidate?nextTriangles:rawTriangles).flat();
 triang(grou,grou.map((_,i)=>i),candidate?"cut L0 retained surface":"stock L0 wall",false);
 for(const o of objects.filter(a=>a.x>88&&a.x<126&&a.z>182&&a.z<231)){
  const c=world.createCollider(RAPIER.ColliderDesc.cylinder((o.hi-o.lo)/2,o.r).setTranslation(o.x,(o.hi+o.lo)/2,o.z));refs.set(c.handle,o.id);
 }
 world.step();
 let sweep=0,hits=[],rays=0,rerr=0,nearStart=0,nearEnd=0;
 const total=lane.lengthM+1.0,steps=Math.ceil(total/.185);
 for(const dir of [1,-1])for(let i=0;i<steps;i++){
  const a=-.50+(dir===1?i:steps-i)*total/steps,b=a+dir*total/steps,A=fullPos(a,0,1.63),B=fullPos(b,0,1.63);
  const contact=world.castShape(pv(A),attitude(full(a).tangent),pv(v(B,A)),box,.022,1,true);
  if(contact)hits.push({a,dir,obstacle:refs.get(contact.collider.handle),toi:contact.time_of_impact});
  sweep++;
 }
 if(candidate)for(let j=0,n=Math.ceil(total/.09);j<=n;j++)for(const w of [-.53,.53]){
  let d=-.5+total*j/n;if(Math.abs(d)<.004||Math.abs(d-lane.lengthM)<.004)d+=.006;
  const C=fullPos(d,w,.38),hit=world.castRay(new RAPIER.Ray(pv(C),{x:0,y:-1,z:0}),.38,true,undefined,undefined,undefined,undefined,c=>heads.has(c.handle));
  assert(hit,"actual rail gap d "+d);
  rays++;rerr=Math.max(rerr,Math.abs(hit.timeOfImpact-.174));if(d<.19)nearStart++;if(d>lane.lengthM-.19)nearEnd++;
 }
 const stoneCollider=world.castRay(new RAPIER.Ray({x:stone.x,y:stone.hi+.6,z:stone.z},{x:0,y:-1,z:0}),1,true,undefined,undefined,undefined,undefined,c=>refs.get(c.handle)===stone.id);
 assert(stoneCollider,"stock scenery stone keeps real collider");
 world.free();return {sweep,obstructions:hits.length,first:hits[0],last:hits.at(-1),rays,maxRailErrorM:rerr,nearStart,nearEnd,stockStoneCollidable:!!stoneCollider};
}
const yes=run(true),no=run(false);
assert(!yes.obstructions&&yes.maxRailErrorM<.0025&&yes.nearStart>=12&&yes.nearEnd>=12,JSON.stringify(yes));
assert(no.obstructions>20&&no.first.obstacle==="stock L0 wall");
const outfallChecks=[["north",97,204],["jade-pine-outside",128,213]].map(([id,x,z])=>({id,x,z,groundY:mesh(x,z),avoidProtected:!guard(x,z),underS4:!!waters.surface(x,z,10.35)}));
assert(outfallChecks.every(o=>o.avoidProtected&&!o.underS4));
console.log(JSON.stringify({schema:"windstars.m02.return.jade-fold-final.v1",status:"structurally closes west sub-gap in isolated candidate only; outer sockets sealed pending actual completion, water and Web checks",sources:{earlierWestFold:sha(read(process.argv[6])),jadeShortBore:sha(read(process.argv[5])),field:sha(read(field))},geometry:{id:"m02.return.jade-fold-final",revision:1,gaugeM:1.06,edges,parts,pads,links:[],lengthM:lane.lengthM,sockets:[{id:"m02.return.jade-fold-final.hollow",position:end0.position,tangent:m(end0.tangent,-1),peer:port.id,lockedClosed:true},{id:"m02.return.jade-fold-final.prior-short-bore",position:end1.position,tangent:end1.tangent,peer:E.id,lockedClosed:true}],cut:{patch:cuts,withoutMovingStockScenery:true,mergedPrior,untouchedStoneTriangles:untouchedStone},measures:{guards,cutProbe,roof,rockCount,crownCount,rockCoverMin,rockCoverMax,minStoneFootingToCrownM:minStoneStand,minStoneCutSeparationM,actualMinRadiusM:Math.min(...lane.edges.map(a=>a.radius??Infinity)),actualMaxGrade:Math.max(...lane.edges.map(a=>a.grade)),positive:yes,negative:no,maxTrackPlanDifference,boreFlareEachSideM:.32}},outfall:{candidates:outfallChecks,admission:"HOLD: only ground-height/protection, not a verified conduit, rated runoff station, or in-game rain"},worldLoopOpened:false }));
}finally{await s.close()}
