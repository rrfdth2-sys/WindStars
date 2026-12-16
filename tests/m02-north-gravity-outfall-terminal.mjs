import {subtractCells,strip,nativeVertices} from "./m02-forge-portal-mesh.mjs";
import assert from "node:assert/strict";
import {readFileSync as read} from "node:fs";
import {createHash} from "node:crypto";
import {createServer} from "vite";
const sha=b=>createHash("sha256").update(b).digest("hex");
const json=p=>JSON.parse(read(p));
const [field,candidateFile]=process.argv.slice(2);
assert(field&&candidateFile,"usage: node tests/m02-return-two-options.mjs <pinned field districts.json> <s43 survey geometry.json> <c61a01d bridge-portal.json>");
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
const designFile=process.argv[4],D0=json(designFile);assert.equal(sha(read(designFile)),"e661bb6bec147e6296a210e1247601dc903b2ee7550b8b41523a4f75f9504a23");
const DX=D0.drain.sites[0],t=DX.a*Math.PI/180,D=[Math.cos(t),Math.sin(t)],Q=[-D[1],D[0]],m=DX.xyz,ID="m02.north.outfall.dry-basin";
const pos=(s,w,y)=>[m[0]+D[0]*s+Q[0]*w,y,m[2]+D[1]*s+Q[1]*w];
const inv=P=>[(P[0]-m[0])*D[0]+(P[2]-m[2])*D[1],(P[0]-m[0])*Q[0]+(P[2]-m[2])*Q[1]];
const pipeY=s=>m[1]-DX.grade*s;
const {runoffLiner,runoffPulse}=await import("./m02-forge-runoff-kit.mjs");
const road=districts.flatMap(d=>d.ways),flora=districts.flatMap(d=>d.features).filter(f=>f.model&&f.points[0][3]==="L0");
function safe(x,z){
 const H=mesh(x,z);
 assert(withinWorld(x,z)&&!reserved(x,z,.3)&&path(x,z)>=2.0&&!waters.surface(x,z,H)&&!waters.surface(x,z,10.35)&&!flora.some(f=>Math.hypot(f.points[0][0]-x,f.points[0][2]-z)<(/Pine|Tree/.test(f.model)?2.45:.9)),JSON.stringify({forbiddenDryConstruct:[x,H,z]}));
 return H;
}
const parts=[], box=(a,b,w0,w1,lo,hi,role,id)=>parts.push(strip(pos,ID+"."+id,a,b,w0,w1,lo,hi,role));
const sleeve=runoffLiner(ID+".daylight-sleeve",[-3.24,-2.20,-1.12,0].map(s=>pos(s,0,pipeY(s))));parts.push(sleeve);
const p=DX.xyz, ring=(i,j)=>sleeve.vertices[i*32+16+((j+16)%16)];
let saddle=null,depthFoot=null;
const end=sleeve.poly.length-1;
for(const [i,j] of [[end-2,end],[end-3,end-1],[end-4,end-2]]){
 const low=Array.from({length:16},(_,k)=>k).sort((a,b)=>ring(j,a)[1]-ring(j,b)[1])[0],top=[ring(i,low-2),ring(i,low+2),ring(j,low+2),ring(j,low-2)];
 const ground=top.map(q=>safe(q[0],q[2]));
 if(top.some((q,k)=>q[1]<ground[k]-.055))continue;
 const base=Math.min(...ground)-.18,vertices=[...top,...top.map(([x,,z])=>[x,base,z])];
 const cmd=[0,1,2,0,2,3,4,6,5,4,7,6,0,4,5,0,5,1,1,5,6,1,6,2,2,6,7,2,7,3,3,7,4,3,4,0];
 saddle={id:ID+".physical-outer-saddle",role:"closed-outer-pipe-saddle",vertices,indices:cmd};parts.push(saddle);
 depthFoot={center:vertices.reduce((a,q)=>a.map((v,i)=>v+q[i]/vertices.length),[0,0,0]),ground,base,top};break;
}
assert(saddle,"no authentic saddle at the dry portal");
const basins=[],A=[.22,.99,1.76,2.53],width=.65;
for(let i=0;i<3;i++){
 const a=A[i],b=A[i+1],strata=[];
 for(let s=a;s<=b+.001;s+=(b-a)/8)for(const w of [-width,-.35,0,.35,width]){const [x,,z]=pos(s,w,0);strata.push(safe(x,z));}
 const y=Math.max(...strata)+.014, foundation=Math.min(...strata)-.16;
 box(a,b,-width,width,foundation,y,"exact-land-founded-water-retention-bed","bay."+i);
 for(const w of [-width,width])box(a,b,w-.026,w+.026,y-.03,y+.19,"solid-basin-side-retaining-wall","side."+i+"."+w);
 // Each cell holds a guaranteed first 120 mm; the last has no outside spillway.
 const h=y+.15;
 if(i<2){box(b-.052,b,-width,width,y-.04,h,"internal-stepped-weir","weir."+i);}
 else{box(b-.075,b,-width,width,y-.06,y+.19,"closed-finite-terminal-retaining-weir","weir."+i);}
 basins.push({a,b,y,foundation,minimumDrySupportM:y-Math.max(...strata),capacityM3:(b-a-.085)*(2*width-.076)*.12});
}
const lip=m[1]-.105;assert(lip-basins[0].y>.018&&lip-basins[0].y<.22&&basins.every((p,i)=>i===0||p.y<basins[i-1].y));
const chute=(s,w,h)=>pos(s,w,lip+(basins[0].y-lip)*s/.22+h);
parts.push(strip(chute,ID+".mouth-water-drop",0,.22,-.105,.105,-.025,0,"owned-jet-spreader-flume"));
const volume=basins.reduce((n,p)=>n+p.capacityM3,0);assert(volume>=.30);
const before=[],after=[],patch=[],portion=[P=>inv(P)[0]+3.24,P=>-inv(P)[0]+.045,P=>inv(P)[1]+.16,P=>.16-inv(P)[1],P=>P[1]-pipeY(inv(P)[0])+.159,P=>pipeY(inv(P)[0])+.167-P[1]];
let cutProbes=0;
for(let x=Math.floor(m[0])-4;x<=Math.ceil(m[0])+5;x++)for(let z=Math.floor(m[2])-4;z<=Math.ceil(m[2])+4;z++){
 const a=[x,height(x,z),z],b=[x,height(x,z+1),z+1],c=[x+1,height(x+1,z),z],d=[x+1,height(x+1,z+1),z+1];
 for(const [i,T] of [[0,[a,b,c]],[1,[b,d,c]]]){
  const f=subtractCells(T,[portion],P=>{
   for(let j=0;j<P.length;j++)for(let k=0;k<=4;k++){
    const a=P[j],b=P[(j+1)%P.length],r=k/4,x=a[0]+r*(b[0]-a[0]),z=a[2]+r*(b[2]-a[2]);safe(x,z);cutProbes++;
   }
  });
  before.push(T);after.push(...(f??[T]));if(f)patch.push({cell:[x,z],triangleIndex:i,replaceWith:f});
 }
}
assert(patch.length>0);
const R=(await import("../node_modules/@dimforge/rapier3d-compat/rapier.es.js")).default;await R.init();
const V=([x,y,z])=>({x,y,z}),Q0={x:0,y:0,z:0,w:1};
function verify(mode){
 const w=new R.World({x:0,y:0,z:0}),I=new Map();
 I.set(w.createCollider(nativeVertices(R,mode==="without-portal-cut"?before:after)).handle,"stock-terrain");
 for(const a of parts){
  if(mode==="no-saddle"&&a===saddle)continue;
  const f=Float32Array.from(a.vertices.flat()),c=[0,0,0];for(let n=0;n<f.length;n++)c[n%3]+=f[n]/(f.length/3);
  I.set(w.createCollider(R.ColliderDesc.trimesh(f.map((x,i)=>x-c[i%3]),Uint32Array.from(a.indices),R.TriMeshFlags.FIX_INTERNAL_EDGES).setTranslation(...c)).handle,a.id);
 }
 w.step();let hits=[],count=0;
 for(let s=-3.17;s<-.018;s+=.028)for(const d of [-.053,0,.053]){
  const v=pos(s,d,pipeY(s)),q=w.intersectionWithShape(V(v),Q0,new R.Ball(.025));count++;if(q)hits.push({s,d,id:I.get(q.handle)});
 }
 let saddleFound=0,basinsFound=0;
 for(const i of [0,1]){
  const A=depthFoot.top[i],B=depthFoot.top[i+2],Y=A.map((x,i)=>(x+B[i])*.5);
  const hit=w.castRay(new R.Ray(V(Y.map((q,i)=>q+(i===1?.06:0))),{x:0,y:-1,z:0}),.14,true,undefined,undefined,undefined,undefined,c=>I.get(c.handle)===saddle.id);
  if(hit)saddleFound++;
 }
 for(const [i,z] of basins.entries())for(const u of [-.33,0,.33]){
 const P=pos((z.a+z.b)/2,u,z.y+.44),h=w.castRay(new R.Ray(V(P),{x:0,y:-1,z:0}),1.3,true);
 assert(h&&I.get(h.collider.handle)===ID+".bay."+i);basinsFound++;
 }
 const mid=pos(-1.37,0,pipeY(-1.37)),plug=w.createCollider(R.ColliderDesc.ball(.095).setTranslation(...mid));w.step();
 const blocked=w.intersectionWithShape(V(mid),Q0,new R.Ball(.025),undefined,undefined,undefined,undefined,c=>c.handle===plug.handle);
 w.free();return {mode,count,hits:hits.length,first:hits.slice(0,4),saddleFound,basinsFound,solidPlugDetected:!!blocked};
}
const good=verify("present"), old=verify("without-portal-cut"), missing=verify("no-saddle");
console.error(JSON.stringify({good,old,missing,volume,basins,patch:patch.length}));
assert(good.hits===0&&good.saddleFound===2&&good.basinsFound===9&&good.solidPlugDetected);
assert(old.hits>0&&missing.saddleFound===0);
const design={intensityMMH:50,areaM2:239,runoffCoefficient:.8,apronCapacityM3:.30,sections:Array.from({length:5},()=>({capacityM3ps:.008,poolM3:.035}))};
const normal=runoffPulse(design),blocked=runoffPulse({...design,closedSection:2});assert(normal.deliveredM3>.18&&blocked.deliveredM3===0&&blocked.slabSpillM3>.11);
console.log(JSON.stringify({schema:"windstars.m02.north.outfall-terminal.candidate.v1",sources:{dryDesign:sha(read(designFile)),field:sha(read(field))},geometry:{id:ID,parts,terrainDiff:patch,storageM3:volume,mouth:DX.xyz,physicalPipeLastM:3.24,closedUpstream:true,S4Connection:false,sleevePort:sleeve.poly[0],release:false},proof:{good,old,missing,cutProbes,basins,depthFoot,rain:{normal,blocked,storm:design}},scope:"Only the final 3.24m sleeve and finite receiving stone basin are real geometry now. Remaining upstream gravity pipe and the tunnel throat/raft penetration have not been physically constructed or permitted. Actual game rain/continuous storm/outfall NOT RUN. No S4 linkage or capacity credit beyond finite storage."}));
}finally{await s.close();}
