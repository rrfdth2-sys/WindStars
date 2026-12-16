import assert from "node:assert/strict";
import {readFileSync as read} from "node:fs";
import {createHash} from "node:crypto";
import {createServer} from "vite";
const sha=b=>createHash("sha256").update(b).digest("hex");
const json=p=>JSON.parse(read(p));
const [field,candidateFile]=process.argv.slice(2);
assert(field&&candidateFile,"usage: node tests/m02-return-two-options.mjs <pinned field districts.json> <accepted lift geometry.json>");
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
const fmt=x=>+x.toFixed(3);
const wp=(x,z)=>[x,z],norm=(v)=>Math.hypot(...v),sub=(a,b)=>a.map((x,i)=>x-b[i]),add=(a,b)=>a.map((x,i)=>x+b[i]),mul=(a,k)=>a.map(x=>x*k),unit=a=>mul(a,1/norm(a)),dot=(a,b)=>a[0]*b[0]+a[1]*b[1];
const qd=j=>j[0]*j[0]+j[1]*j[1];
const c=json(candidateFile);
const {compileFixedRailLane}=await s.ssrLoadModule("/src/cartography/rail-line.ts");
const branch=compileFixedRailLane("main",[{id:"m02.return.goal",points:c.candidate.controls}],.16,6,0);
const p=branch.at(9.45),q=branch.at(8.18),target=[p.position[0],p.position[2]],approach=unit([p.tangent[0],p.tangent[2]]);
const targetBefore=add(target,mul(approach,14));
const origin=[136,203.62],Ry=8.62;
const defs=[{id:"in-world-northern-inner-turn",points:[origin,[126,203.62],[126,218],[113,218],[112,164],[144,151],[181,153],[213,150],[240,130],[275,119],[297,114],[313,114],[313,130.25],targetBefore,target],r:6}];
// Append final pure north straight to the surveyed up-line. Cubic Hermite rise
// reproduces that edge's tangent at the tie-in, but remains a paper alignment.
function trace(d){
 const p=d.points,r=d.r;
 const out=[[...p[0],0]], segs=[];
 const put=(v)=>{const pre=out.at(-1),len=norm(sub(v,pre.slice(0,2)));if(len>1e-9)out.push([...v,pre[2]+len]);};
 const line=(a,b)=>{const n=Math.ceil(norm(sub(a,b))/.25);for(let j=1;j<=n;j++)put(add(a,mul(sub(b,a),j/n)));};
 let begin=p[0];
 const issues=[];
 for(let i=1;i<p.length-1;i++){
  const a=unit(sub(p[i],p[i-1])),b=unit(sub(p[i+1],p[i])),turn=Math.atan2(a[0]*b[1]-a[1]*b[0],dot(a,b)),t=r*Math.tan(Math.abs(turn)/2);
  const l=sub(p[i],mul(a,t)),m=add(p[i],mul(b,t));
  if(dot(sub(l,begin),a)<-.00001||t>norm(sub(p[i+1],p[i])))issues.push({filletOverlap:i,incomingM:fmt(dot(sub(l,begin),a)),requiredM:fmt(t)});
  line(begin,l);
  const side=turn>0?1:-1,center=add(l,mul([-a[1],a[0]],side*r)),init=Math.atan2(l[1]-center[1],l[0]-center[0]),n=Math.ceil(Math.abs(turn)*r/.25);
  for(let j=1;j<=n;j++){const angle=init+turn*j/n;put(add(center,[Math.cos(angle)*r,Math.sin(angle)*r]));}
  begin=m;
 }
 line(begin,p.at(-1));return {out,issues};
}
function scan(d){
 const {out,issues}=trace(d),total=out.at(-1)[2],Y1=p.position[1],gradIn=-p.tangent[1]/Math.hypot(p.tangent[0],p.tangent[2]);
 const G=.16;
 const rows=out.map(([x,z,l],i)=>{
  const dir=unit(sub(out[Math.min(i+1,out.length-1)].slice(0,2),out[Math.max(0,i-1)].slice(0,2)));
  const X=[-1.38,0,1.38].map(w=>[x-dir[1]*w,z+dir[0]*w]);
  const terrain=X.map(([xx,zz])=>mesh(xx,zz));
  return {l,x,z,lo:Math.min(...terrain),hi:Math.max(...terrain),reserve:X.some(([a,b])=>reserved(a,b,.3)),wet:X.some(([a,b])=>waters.surface(a,b,10.35)),road:X.some(([a,b])=>path(a,b)<2),out:X.some(([a,b])=>!withinWorld(a,b))};
 });
 const early=Math.min(...rows.filter(a=>a.l<5).map(a=>a.lo));
 const m=12,f=12,k=12,run=total-m-f-k;
 const g=(Y1-Ry-gradIn*k/2)/(run+(m+f)/2);
 const yAt=l=>{
  if(l<m)return Ry+g*l*l/(2*m);
  l-=m;if(l<run)return Ry+g*m/2+l*g;
  l-=run; if(l<f)return Ry+g*m/2+g*run+g*l*(1-l/(2*f));
  l-=f;return Ry+g*(m/2+run+f/2)+gradIn*l*l/(2*k);
 };
 let wc=null,wf=null,wetRuns=[],wetStart=null,roadRuns=0,reserveRuns=0,outside=0,cuts=0,fill=0;
 for(let i=0;i<rows.length;i++){
  const a=rows[i],y=yAt(a.l),ds=i?a.l-rows[i-1].l:0,cut=a.hi-y,h=y-a.lo;
  if(cut>cuts){cuts=cut;wc=[a.x,y,a.z,a.hi].map(fmt);}
  if(h>fill){fill=h;wf=[a.x,y,a.z,a.lo].map(fmt);}
  if(a.wet&&wetStart===null)wetStart=a.l;
  if(!a.wet&&wetStart!==null){wetRuns.push([fmt(wetStart),fmt(a.l),fmt(a.l-wetStart)]);wetStart=null;}
  if(a.road)roadRuns+=ds;if(a.reserve)reserveRuns+=ds;if(a.out)outside+=ds;
 }
 const exactStartToEndRise=Y1-Ry;
 let forcedCut=0,forcedFill=0,fc=null,ff=null;
 for(const a of rows){
   const maxAllowed=Math.min(Ry+G*a.l,Y1+G*(total-a.l)),minAllowed=Math.max(Ry-G*a.l,Y1-G*(total-a.l));
   if(a.hi-maxAllowed>forcedCut){forcedCut=a.hi-maxAllowed;fc=[a.x,maxAllowed,a.z,a.hi].map(fmt)}
   if(minAllowed-a.lo>forcedFill){forcedFill=minAllowed-a.lo;ff=[a.x,minAllowed,a.z,a.lo].map(fmt)}
 }
 return {id:d.id,lengthM:fmt(total),radiusM:d.r,endpointRiseM:fmt(exactStartToEndRise),signedGradeEndpoint:gradIn,realStructureWitness:"fitted candidate only, not optimized",soloStructureSpans:rows.reduce((acc,a,i)=>{const y=yAt(a.l),type=a.hi-y>2.7?"tunnelBand":y-a.lo>1.2?"viaductBand":null,prev=acc.at(-1); if(type){if(prev?.type===type&&prev.endIndex===i-1){prev.endIndex=i;prev.to=fmt(a.l);prev.end=[a.x,y,a.z].map(fmt);}else acc.push({type,endIndex:i,from:fmt(a.l),to:fmt(a.l),begin:[a.x,y,a.z].map(fmt),end:[a.x,y,a.z].map(fmt)});}return acc;},[]).filter(a=>a.to-a.from>=2),fittedMaxGrade:Math.max(Math.abs(gradIn),Math.abs(g)),maxCut:fmt(cuts),maxFill:fmt(fill),wc,wf,
   gradeBasedLowerBound:{cut:fmt(forcedCut),fill:fmt(forcedFill),fc,ff},wetRuns,roadM:fmt(roadRuns),reserveM:fmt(reserveRuns),outsideM:fmt(outside),maxStepM:.25,issues};
}
const options=defs.map(scan);
const {out}=trace(defs[0]);const L=out.at(-1)[2],Y=p.position[1],endGrade=-p.tangent[1]/Math.hypot(p.tangent[0],p.tangent[2]),run=L-36,g=(Y-Ry-endGrade*6)/(run+12);
const getY=l=>l<12?Ry+g*l*l/24:Ry+g*(l-6);
const raw=json(process.argv[4]),A=raw.rail.axis[0],B=raw.rail.axis[1],F=unit([B[0]-A[0],B[2]-A[2]]),R=[-F[1],F[0]],railG=raw.rail.grade;
assert.equal(raw.rail.gaugeM,1.06);
const P=(u,v,y)=>[A[0]+u*F[0]+v*R[0],y,A[2]+u*F[1]+v*R[1]];
const berth=2/Math.sqrt(1+railG*railG), top=A[1]+berth*railG+.50,C=P(berth,-2.02,top);
const root=districts.find(d=>d.id==="jade-valley");
const ordinary=json("src/world/plots.json").stones.map(([x,z,r],i)=>[x,z,.8*r,"stone."+i,height(x,z)-1,height(x,z)+r*.78]);
const stems=districts.flatMap(d=>d.features).filter(f=>f.solid&&/Tree|Pine/.test(f.model??"")).map(f=>[f.points[0][0],f.points[0][2],.35*f.scale,f.id,f.points[0][1],f.points[0][1]+5*f.scale]);
const obj=[...ordinary,...stems];
const K=(x,z,y)=>reserved(x,z,.25)||!withinWorld(x,z)||!!waters.surface(x,z,10.35)||obj.some(([a,b,r,id,lo,hi])=>Math.hypot(x-a,z-b)<r+.12&&y>=lo-.05&&y<=hi+1.5);
const portal=P(berth,-2.72,top),outward=[-R[0],-R[1]];
let best=null;
for(let x=194.25;x<198;x+=.125)for(let z=138;z<147;z+=.125){
 const len=norm([x-portal[0],z-portal[2]]);if(len<4||len>14)continue;
 const d=unit([x-portal[0],z-portal[2]]),n=[-d[1],d[0]],Y=mesh(x,z)+.048,g=(Y-top)/len;
 if(Math.abs(g)>.16||dot(d,outward)<.5)continue;
 let cut=0,loss=0,min=Infinity,legal=true;
 for(let i=0;i<=42&&legal;i++){
  const f=i/42,cx=portal[0]+d[0]*len*f,cz=portal[2]+d[1]*len*f,cy=top+(Y-top)*f;
  for(const o of [-.70,0,.70]){
   const a=cx+n[0]*o,b=cz+n[1]*o,dh=cy-mesh(a,b);
   if(K(a,b,cy)||dh<-.08){legal=false;break;}
   cut=Math.max(cut,-dh);loss=Math.max(loss,dh);
  }
 }
 if(!legal)continue;
 const S=[x+d[0]*1.38,0,z+d[1]*1.38];S[1]=mesh(S[0],S[2]);if(K(S[0],S[2],S[1]))continue;
 const floorDelta=S[1]-Y;if(Math.abs(floorDelta)>.19)continue;
 const slopes=[-.36,.36].map(off=>mesh(S[0]+n[0]*off,S[2]+n[1]*off));
 if(Math.abs(slopes[1]-slopes[0])>.22)continue;
 if(!best||len+cut*4<best.len+best.cut*4)best={x,z,len,d,n,Y,g,S,cut,loss,root};
}
const parts=[],pads=[];
function box(id,u0,u1,v0,v1,lo,hi,color){
 const vertices=[[u0,lo,v0],[u0,lo,v1],[u0,hi,v1],[u0,hi,v0],[u1,lo,v0],[u1,lo,v1],[u1,hi,v1],[u1,hi,v0]].map(([u,y,v])=>P(u,v,y));
 parts.push({id,positions:vertices.flat(),indices:[0,1,2,0,2,3,4,6,5,4,7,6,0,4,5,0,5,1,1,5,6,1,6,2,2,6,7,2,7,3,3,7,4,3,4,0],color});
}
box("m02.portal.west-deck",.32,3.69,-2.72,-1.37,top-.22,top,0x645b48);
for(const u of [.8,3.18]){
 const w=-2.10,dh=.39,pts=[-dh,0,dh].flatMap(o=>[-dh,0,dh].map(v=>P(u+o,w+v,0)));
 assert(pts.every(([a,,z])=>!K(a,z,mesh(a,z))),"dock safety protected footing");
 const grounds=pts.map(([a,,z])=>mesh(a,z)),bottom=Math.min(...grounds)-.16;
 box("m02.portal.west-dock-footing."+u,u-dh,u+dh,w-dh,w+dh,bottom,top-.22,0x60584f);
 pads.push({u,w,bottom,top:top-.22,highestRock:Math.max(...grounds),probeN:grounds.length});
}
const spawn=P(1.01,-2.40,top+.052);
const yJade=root.field.bounds;
assert(spawn[0]>yJade[0]&&spawn[0]<yJade[2]&&spawn[2]>yJade[1]&&spawn[2]<yJade[3]&&Math.abs(spawn[1]-mesh(spawn[0],spawn[2]))>2.25);
console.log(JSON.stringify({id:"m02.return.sample.west-dock",sM:2,side:-1,center:C,parts,floorIds:["m02.portal.west-deck"],spawn,region:"windstars.base.network.jade-valley",notes:{source:sha(read(process.argv[4])),externalWalkIn:"HOLD no proved path from original dry plain. Normal candidate deck save only, no old route or station claimed.",pads,worldRegion:"WorldCore active L0 district resolves jade-valley. Confirm actual restored location in host.",candidateIsolation:"dock only, no permanent station; no eastern unloading or registry links"}},null,2));
}finally{await s.close()}
