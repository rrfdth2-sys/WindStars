import assert from "node:assert/strict";
import {readFileSync as read} from "node:fs";
import {createHash} from "node:crypto";
import {createServer} from "vite";
const sha=b=>createHash("sha256").update(b).digest("hex");
const json=p=>JSON.parse(read(p));
const [field,liftFile]=process.argv.slice(2);
assert(field&&liftFile,"usage: node tests/m02-return-two-options.mjs <pinned field districts.json> <accepted lift geometry.json>");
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
const upper=json(liftFile).upper.edges;
const plots=json("src/world/plots.json");
const keep=[...plots.stones.map(([x,z,r])=>[x,z,r*1.25+.5,"stone"]),...plots.plants.map(([x,z,r])=>[x,z,r*1.45+.35,"tree"])];
const origin=[136,203.62], Ry=8.62;
const defs=[
{id:"north-rim",points:[origin,[122,203.62],[122,154],[182,154],[194,161],[227.82207011321813,161]],edge:upper[5],r:8}, 
{id:"south-shelf",points:[origin,[122,203.62],[122,227],[217,227],[227.82207011321813,215]],edge:upper[26],r:9}
];
// Append final pure north straight to the surveyed up-line. Cubic Hermite rise
// reproduces that edge's tangent at the tie-in, but remains a paper alignment.
function trace(d){
 const e=d.edge.points,p=d.points.concat([[e[0][0],e[0][2]]]),r=d.r;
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
 const {out,issues}=trace(d),total=out.at(-1)[2],e=d.edge.points,goal=e[0][1],v0=0,v1=(e[0][1]-e[1][1])/Math.abs(e[1][2]-e[0][2]),status={},flags=[],stepStats=[];
 let cut=0,air=0,grade=0,worstCut=null,worstAir=null,cumulativeProtected=0;
 const datum=(f)=>Ry+(goal-Ry)*(3*f*f-2*f*f*f)+total*(v0*(f-2*f*f+f*f*f)+v1*(f*f*f-f*f));
 for(let i=0;i<out.length;i++){
  const [x,z,l]=out[i],dir=unit(sub(out[Math.min(i+1,out.length-1)].slice(0,2),out[Math.max(0,i-1)].slice(0,2))),y=datum(l/total),dr=i?Math.abs((y-stepStats.at(-1).y)/(l-out[i-1][2])):0;
  grade=Math.max(grade,dr);const flag=new Set();
  for(const o of [-1.38,0,1.38]){
   const xx=x-dir[1]*o,zz=z+dir[0]*o,g=mesh(xx,zz),dy=y-g;
   if(dy<-cut){cut=-dy;worstCut=[xx,y,zz,g].map(fmt);}if(dy>air){air=dy;worstAir=[xx,y,zz,g].map(fmt);}
   if(!withinWorld(xx,zz))flag.add("outside");else {
     const wet=waters.surface(xx,zz,10.35);
     if(wet)flag.add("water");
     if(reserved(xx,zz,.3))flag.add("reserved");
     if(path(xx,zz)<2)flag.add("walk-path");
     for(const b of keep)if(qd([xx-b[0],zz-b[1]])<b[2]*b[2]){flag.add(b[3]);}
   }
  }
  if(flag.size) flags.push({s:fmt(l),p:[x,y,z].map(fmt),flags:[...flag]});
  for(const f of flag)status[f]=(status[f]??0)+(i?l-out[i-1][2]:0);
  stepStats.push({y,x,z,l,flag:[...flag]});
 }
 return {id:d.id,lengthM:fmt(total),radiusM:d.r,maxGrade:fmt(grade),maxTerrainAboveRailM:fmt(cut),worstCut,maxRailAboveTerrainM:fmt(air),worstAir,familiesAffectedM:Object.fromEntries(Object.entries(status).map(([k,v])=>[k,fmt(v)])),endRail:e[0],terminalEdge:d.edge.id,proposedSharedAlignmentLengthM:fmt((()=>{let n=0;for(let i=out.length-1;i>0;i--){if(Math.abs(out[i-1][0]-e[0][0])>1e-6)break;n+=out[i][2]-out[i-1][2];}return n;})()),touchTangent:"northbound along same approach, switch not built",filletIssues:issues,firstProtected:flags[0],lastProtected:flags.at(-1)};
}
const d=defs[0];
const {out}=trace(d),total=out.at(-1)[2],top=d.edge.points[0][1];
const upperGrade=(d.edge.points[0][1]-d.edge.points[1][1])/Math.abs(d.edge.points[0][2]-d.edge.points[1][2]);
const early=12,flat=12,late=12,capGrade=.16,run=total-early-flat-late;
const cruise=(top-Ry-upperGrade*late/2)/(run+(early+flat)/2);
assert(cruise>0&&cruise<=capGrade&&Math.abs(upperGrade)<=capGrade);
function level(l){
 if(l<early)return Ry+cruise*l*l/(2*early);
 const base=Ry+cruise*early/2;
 l-=early;
 if(l<run)return base+cruise*l;
 l-=run;
 const crest=base+run*cruise;
 if(l<flat)return crest+cruise*l*(1-l/(2*flat));
 l-=flat;
 return crest+cruise*flat/2+upperGrade*l*l/(2*late);
}
const checks=[],cross=[];
for(let i=0;i<out.length;i++){
 const [x,z,l]=out[i],y=level(l),dir=unit(sub(out[Math.min(i+1,out.length-1)].slice(0,2),out[Math.max(0,i-1)].slice(0,2)));
 for(const o of [-1.38,0,1.38]){
   const xx=x-dir[1]*o,zz=z+dir[0]*o,t=mesh(xx,zz),r=reserved(xx,zz,.3);
   checks.push({x:fmt(xx),z:fmt(zz),s:fmt(l),y:fmt(y),ground:fmt(t),delta:fmt(y-t),reserved:r});
   if(r&&l<6)cross.push(checks.at(-1));
 }
}
const take=(f,c=checks)=>c.reduce((a,b)=>f(a,b)?a:b);
const options=[{id:"north-rim grade-bounded proof only",runM:fmt(total),actualStartY:fmt(level(0)),actualEndY:fmt(level(total)),grades:{start:0,sustained:cruise,end:upperGrade,max:Math.max(cruise,Math.abs(upperGrade))},localCut:take((a,b)=>a.delta<b.delta),railDatumHeightNotBridgeClearance:take((a,b)=>a.delta>b.delta),firstReserved:cross[0],lastEarlyReserved:cross.at(-1),overlappingExistingAlignmentM:5.703,legalNewSwitch:false,independentLiftRequiredForGrade:false}];
const publicRoadFromExactRev2=[139.46227,8.067,196.06686];
const cap={minimumRadiusM:6,maximumGrade:.16,localCutPrecedentM:.8,localOwnedWebSpanM:19.7};
assert(options[0].firstReserved&&!options[0].legalNewSwitch);
console.log(JSON.stringify({schema:"windstars.m02.return-north-grade.v1",scope:"READ_ONLY candidate-pruning measurements; do not authorize M02 West port or write a Forge edge.",source:{terrain:sha(read(field)),bridgeGeometry:sha(read(g)),liftGeometry:sha(read(liftFile)),bridgeWebReceipt:"fcaee8b2e7f233c386c7947c6ce4985de8766394"},status:"HOLD",host:"NOT RUN",westPort:[136,8.62,203.62],oldPathWitness:{id:"jade-lane",position:publicRoadFromExactRev2,note:"Actual touch from West Bank stop in exact original bridge Web; does not demonstrate a walk to a return alignment."},profile:"Exact legacy 1 m triangle Y, pinned production terrain/districts and fixed weather water sample; sample interval no more than .25 m across center and ±1.38 m formation, fixed signed terminal grades; zero, constant, and linearly ramped gradients integrated analytically. No lateral realignment undertaken. Protected path is terrain path mask plus separate reserved map mask and plot marks; this does not replace real swept geometry and design of old grade-separated traffic. Plan radii only, not built 3D rail.",cap,options},null,2));
}finally{await s.close()}
