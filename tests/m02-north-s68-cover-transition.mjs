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
const ext=json(process.argv[7]);assert.equal(sha(read(process.argv[7])),"de59faea7ca3807e446881b45f65275c492ad406cc42148949ea82394454fae2");
const chosen=ext.geometry.segments.at(-1).ports[1];
assert(norm(v(chosen.position,point(68).P))<1e-7&&dot(chosen.tangent,u(point(68).T))>.99985);
const root=ext.proof.exactRoot;
const t0=68, limit=78;
function strategy(s,type){
 const a=point(s),d=Math.max(0,s-t0),v=Math.min(d,1.5),
  vertical=type==="stock"?0:.060*v*v+.18*Math.max(0,d-1.5),
  t=Math.min(1,d/3),shift=type==="low-plus-shoulder"?-.28*t*t*(3-2*t):0;
 const [x,y,z]=a.P,[U,,V]=a.T;
 return [x-V*shift,y-vertical,z+U*shift];
}
const shape=(s,type)=>{
 const A=strategy(s,type);
 const d=.00025,prev=strategy(Math.max(t0,s-d),type),next=strategy(s+d,type),T=u(v(next,prev));
 return {A,T};
};
const results=[];
for(const type of ["stock","low-only","low-plus-shoulder"]){
 let bounds=[],limitS=null,minR=Infinity,grade=0,clearWind=0;
 const notes=[];
 for(let s=t0; s<=limit;s+=.025){
  const {A:[x,y,z],T:[U,Y,V]}=shape(s,type),h=Math.hypot(U,V),d=shape(s+.001,type);
  const R=norm(v(d.A,[x,y,z]))/norm(v(d.T,[U,Y,V]));if(R>0)minR=Math.min(minR,R);
  grade=Math.max(grade,Math.abs(Y)/h);
  const cross=[];
  for(const w of [-1.94,-1.81,-1.4,0,1.4,1.81,1.94]){
   const X=x-w*V/h,Z=z+w*U/h,g=mesh(X,Z),cover=g-y-3.49,dist=Math.hypot(X-root.position[0],Z-root.position[2]);
   cross.push({w,X,Z,groundY:g,trackY:y,cover,root:dist<root.rootZone.planRadiusM,collision:(!withinWorld(X,Z)||waters.surface(X,Z,g)||waters.surface(X,Z,10.35))});
  }
  const min=cross.reduce((p,q)=>p.cover<q.cover?p:q);
  const bad=cross.find(q=>q.collision||q.cover<(q.root?2.90:1.25) || (reserved(q.X,q.Z,.3)&&q.cover<1.65));
  if((bad||grade>.16||minR<6)&&limitS===null)limitS={s,why:bad??(grade>.16?"grade":"curvature"),grade,R:minR};
  bounds.push({s,min});
  if (Math.round((s-t0)*40)%20===0)notes.push({s,min,grade,minR});
 }
 results.push({type,firstFail:limitS,profiles:notes,gate:{certificate:"horizontal and vertical pose strip only; native cubic compile and older rear connections required",minR,grade,estimatedBuildableToM:limitS?.s??limit}});
}
console.log(JSON.stringify({scope:"Two local adjustments of the exact approved corridor, no earthwork and no asset edits",ext:sha(read(process.argv[7])),source:sha(read(process.argv[6])),root,results},null,2));
}finally{await s.close();}
