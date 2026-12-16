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



const M=json(process.argv[4]).geometry.sockets[1],E=json(process.argv[5]).geometry.sockets[1];
const R=6.5;
const {compileFixedRailLane}=await s.ssrLoadModule("/src/cartography/rail-line.ts");
const v=(a,b)=>a.map((v,i)=>v-b[i]), p=(a,b)=>a.map((v,i)=>v+b[i]),m=(v,s)=>v.map(x=>x*s), norm=v=>Math.hypot(...v),u=a=>m(a,1/norm(a)),dot=(a,b)=>a.reduce((q,v,i)=>q+v*b[i],0),cross=(a,b)=>a[0]*b[1]-a[1]*b[0];
const xz=a=>[a[0],a[2]], start=xz(M.position),end=xz(E.position),T=u(xz(M.tangent)),Q=u(xz(E.tangent));
const profiles=[
 {id:"north-turn-trail-west", via:[[266,144],[282,132],[300,120],[308,108],[315,99],[325,97]]},
 {id:"village-southeast-turn-alternate", via:[[266,143],[287,137],[305,129],[323,124],[335,112],[336,101],[329.8,95.8]]}
];
function knots(prof){
 const pts=[start,p(start,m(T,4)),...prof.via,p(end,m(Q,8)),end];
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
 if(waters.surface(a,b,10.35))reasons.water=[a,b];
 if(reserved(a,b,.3)&&way.best>1.8)reasons.otherReserve=[a,b];
 if(way.best<.42&&Y-.25-Math.max(h,way.h)<2.4)reasons[way.which+"-low"]=[a,b,Y-.25-Math.max(h,way.h)];
 if(h-Y>3.55)reasons.rockBore=[a,b,h-Y];
 if(Y-h>1.3)reasons.bridge=[a,b,Y-h];
 }
 for(const [k,v] of Object.entries(reasons)){const q=issues[k]??={count:0,first:{s,v},last:null};q.count++;q.last={s,v};}
}
return {id:spec.id,horizontalM:total,zDelta:h2-h1,gradeMax:Math.max(Math.abs(e1),Math.abs(e2),Math.abs(g)),issues,filletErrors:errors,stepM:.25,start,end,waypoints:spec.via};
}
console.log(JSON.stringify({status:"measurement only; no links or construction",profiles:profiles.map(scan)},null,2));
}finally{await s.close()}
