import {createHash} from "node:crypto";
const fail=(r)=>{throw Error("M01_SECTION_"+r);};
const valid=(v)=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite);
const anyArray=(v)=>Array.isArray(v)||ArrayBuffer.isView(v)&&typeof v.length==="number";
const delta=(a,b)=>a.map((x,i)=>x-b[i]);
const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const norm=v=>Math.hypot(...v);
const axis=(o)=>o&&valid(o.origin)&&valid(o.u)&&valid(o.v)&&valid(o.normal)&&
 [o.u,o.v,o.normal].every(x=>Math.abs(norm(x)-1)<=1e-8)&&Math.abs(dot(o.u,o.v))<=1e-8&&
 norm(delta(cross(o.u,o.v),o.normal))<=1e-8;
const eps=1e-8, joinEps=2e-7;
function gate(g){
 const asymmetric=g?.depthMin!==undefined||g?.depthMax!==undefined;
 const width=x=>Number.isFinite(x)&&x>eps&&x<=32;
 if(!axis(g)||![g.halfWidth,g.halfHeight].every(width)||
   (asymmetric?(g.halfDepth!==undefined||!width(-g.depthMin)||!width(g.depthMax)):!width(g.halfDepth))||
   (g.expectedWinding!==undefined&&![-1,1].includes(g.expectedWinding)))fail("GATE");
 // Asymmetric support exactly preserves a published allocation on each side.
 return {origin:[...g.origin],u:[...g.u],v:[...g.v],normal:[...g.normal],
  halfWidth:g.halfWidth,halfHeight:g.halfHeight,
  ...(asymmetric?{depthMin:g.depthMin,depthMax:g.depthMax}:{halfDepth:g.halfDepth}),
  ...(g.expectedWinding===undefined?{}:{expectedWinding:g.expectedWinding})};
}
function exactVertex(v){
 const b=Buffer.allocUnsafe(24);for(let i=0;i<3;i++)b.writeDoubleBE(v[i],i*8);
 return b.toString("hex");
}
function faceKey(verts){
 const a=verts.map(exactVertex);
 // Cyclic index rotation does not change winding; mirrored faces never match.
 return [a.join(""),[a[1],a[2],a[0]].join(""),[a[2],a[0],a[1]].join("")].sort()[0];
}
const digest=arr=>{
 const h=createHash("sha256");for(const f of arr.sort())h.update(f,"hex");return h.digest("hex");
};
function local(g,v){const p=delta(v,g.origin);return [dot(p,g.u),dot(p,g.v),dot(p,g.normal)];}
const across=(p,i,min,max)=>Math.min(...p.map(x=>x[i]))<=max+eps&&Math.max(...p.map(x=>x[i]))>=min-eps;
const overlap=(p,i,lim)=>across(p,i,-lim,lim);
const in2=(p,g)=>Math.abs(p[0])<=g.halfWidth+eps&&Math.abs(p[1])<=g.halfHeight+eps;
const eqPt=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])<=joinEps;
function pointMm(p){return [Math.round(p[0]*1000)||0,Math.round(p[1]*1000)||0];}
function loopCheck(p){
 const orient=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
 const box=(a,b,c)=>c[0]>=Math.min(a[0],b[0])&&c[0]<=Math.max(a[0],b[0])&&c[1]>=Math.min(a[1],b[1])&&c[1]<=Math.max(a[1],b[1]);
 function touches(a,b,c,d){
  const u=orient(a,b,c),v=orient(a,b,d),x=orient(c,d,a),y=orient(c,d,b);
  return (u===0&&box(a,b,c))||(v===0&&box(a,b,d))||(x===0&&box(c,d,a))||(y===0&&box(c,d,b))||
   (u*v<0&&x*y<0);
 }
 let area=0;
 for(let i=0;i<p.length;i++){
  const j=(i+1)%p.length;area+=p[i][0]*p[j][1]-p[j][0]*p[i][1];
  for(let k=i+1;k<p.length;k++){
   const l=(k+1)%p.length;if(j===k||l===i)continue;
   if(touches(p[i],p[j],p[k],p[l]))fail("SELF_INTERSECTION");
  }
 }
 if(area===0)fail("ZERO_AREA");
 return area;
}
/** Diagnostic section of clipboard/fixture mesh only; does not cut, weld, cap,
 * infer support or grant compilation. Outside digest uses exact IEEE-754 world
 * vertices of faces whose OBB-local bounding box misses the reservation prism. */
export function sectionExactTriangleSoup(soup,orientedGate){
 const g=gate(orientedGate);
 const pos=soup?.positions, indices=soup?.indices;
 if(!anyArray(pos)||!anyArray(indices)||pos.length<9||pos.length%3!==0||indices.length<3||
   indices.length%3!==0||indices.length>300000||pos.length>600000)fail("SOUP");
 const world=[], projected=[];
 for(let i=0;i<pos.length;i+=3){
  const v=[pos[i],pos[i+1],pos[i+2]];
  if(!valid(v)||Math.abs(v[0])>1e5||Math.abs(v[1])>1e5||Math.abs(v[2])>1e5)fail("NONFINITE_OR_RANGE");
  world.push(v);projected.push(local(g,v));
 }
 const outside=[],all=[], points=new Map(), from=new Map(),to=new Map();
 let examined=0;
 const push=(a,b)=>{
  if(points.size>=1024)fail("BOUNDARY_BUDGET");
  const entry=(p)=>{
   const q=pointMm(p), id=q.join(","), prev=points.get(id);
   if(prev&&!eqPt(prev.uv,p))fail("QUANTIZATION_ALIAS");
   if(!prev)points.set(id,{q,uv:p});return id;
  };
  const ai=entry(a),bi=entry(b);
  if(ai===bi)fail("QUANTIZATION_ALIAS");
  if(from.has(ai)||to.has(bi))fail("SHARED_OR_WINDING");
  from.set(ai,bi);to.set(bi,ai);
 };
 for(let i=0;i<indices.length;i+=3){
  const ids=[indices[i],indices[i+1],indices[i+2]];
  if(!ids.every(id=>Number.isSafeInteger(id)&&id>=0&&id<world.length)||new Set(ids).size!==3)fail("INDEX");
  const xyz=ids.map(id=>world[id]), p=ids.map(id=>projected[id]), fk=faceKey(xyz);
  all.push(fk);
  if(!overlap(p,0,g.halfWidth)||!overlap(p,1,g.halfHeight)||!across(p,2,g.depthMin??-g.halfDepth,g.depthMax??g.halfDepth)){
   outside.push(fk);continue;
  }
  if(!overlap(p,2,0))continue;
  examined++;
  const on=p.filter(x=>Math.abs(x[2])<=eps);
  if(on.length)fail(on.length===3?"COPLANAR":"VERTEX_OR_EDGE_ON_GATE");
  const n=cross(delta(p[1],p[0]),delta(p[2],p[0]));
  if(norm(n)<eps)fail("DEGENERATE_FACE");
  const hits=[];
  for(let j=0;j<3;j++){
   const a=p[j],b=p[(j+1)%3];if((a[2]>0)===(b[2]>0))continue;
   const t=a[2]/(a[2]-b[2]);
   hits.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,0]);
  }
  if(hits.length!==2)fail("AMBIGUOUS_FACE");
  if(!overlap(hits,0,g.halfWidth)||!overlap(hits,1,g.halfHeight))continue;
  if(!hits.every(p=>in2(p,g)))fail("CLIPPED_SECTION");
  const a=hits[0],b=hits[1],signed=dot(delta(b,a),cross(n,[0,0,1]));
  if(Math.abs(signed)<=eps)fail("AMBIGUOUS_WINDING");
  if(signed>0)push(a,b);else push(b,a);
 }
 if(!from.size)fail("NO_INTERSECTION");
 if(points.size!==from.size||points.size!==to.size||
  [...points.keys()].some(k=>!from.has(k)||!to.has(k)))fail("OPEN_SECTION");
 const keys=[...points.keys()].sort(), start=keys[0], ids=[],seen=new Set();
 let q=start;
 while(!seen.has(q)){seen.add(q);ids.push(q);q=from.get(q);}
 if(q!==start||ids.length!==keys.length)fail("MULTIPLE_OR_SHARED_LOOPS");
 const samples=ids.map(id=>points.get(id).q), area2Mm2=loopCheck(samples);
 if(g.expectedWinding!==undefined&&Math.sign(area2Mm2)!==g.expectedWinding)fail("WRONG_WINDING");
 return {schema:"windstars.lab.oriented-section.1",status:"DIAGNOSTIC_ONLY",frame:g,
  triangleCount:all.length,outsideTriangleCount:outside.length,examined,sourceDigest:digest(all),outsideDigest:digest(outside),
  sectionUvMm:samples,area2Mm2,compileAllowed:false,actualWeld:"NOT RUN"};
}
