import assert from 'node:assert/strict';import {createHash} from 'node:crypto';import {Scene,Vector3 as V, Quaternion} from 'three';
import {readFileSync as read} from 'node:fs';
import {createServer} from 'vite';
import {resolve} from 'node:path';
const [f,r,e,first,repo=process.cwd()]=process.argv.slice(2),engine=resolve(repo,'node_modules/@dimforge/rapier3d-compat/rapier.es.js'), sha=p=>createHash('sha256').update(read(p)).digest('hex'),D=JSON.parse(read(f));
assert.deepEqual([sha(f),sha(r),sha(e)],['5f8dda3f718691496ee73b17378a9d4e8ba35e2ba39e227682b01fe52da21fd4','04539160a7ba680648ff5739af9801cdfe24e62e8e6c7c9f17ac0439ced94819','7998abd951289231f86cd5310e8d29a09c944b45cfa069e0f65e66529d965e3c']);
globalThis.location={search:"?studio=2"};globalThis.sessionStorage={getItem:()=>JSON.stringify({districts:D,id:"creekwind",start:D.find(p=>p.id==="creekwind").start})};
const s=await createServer({root:repo,resolve:{alias:{'@dimforge/rapier3d-compat':engine}},configFile:false,logLevel:'error',appType:'custom',server:{middlewareMode:true,watch:null,hmr:false},optimizeDeps:{noDiscovery:true,include:[]},define:{__WS_PRIVATE_CREEK__:'false',__WS_PRIVATE_FACADES__:'false'}});
try{
const {height,path,reserved}=await s.ssrLoadModule('/src/land.ts');const {withinWorld}=await s.ssrLoadModule('/src/cartography/active.ts');const {waters}=await s.ssrLoadModule('/src/cartography/water/map.ts');
const cfg=JSON.parse(read(r)),p=cfg.map.runs[0].edges.at(-1).points.at(-1),ca=cfg.map.runs[0].edges.at(-1).points.at(-2),dx=p[0]-ca[0],dz=p[2]-ca[2],len=Math.hypot(dx,dz),d=[dx/len,dz/len],n=[-d[1],d[0]];
const plots=JSON.parse(read(resolve(repo,'src/world/plots.json')));
const route=cfg.map.runs[0], E=JSON.parse(read(e)), R=(await s.ssrLoadModule(engine)).default;
await R.init();assert.equal(sha(first),'24b14a635de4a07354af785095fff6468fb890f39eb06bfd3e9fda2b6daf83e2');
const anchor=JSON.parse(read(first)), id='m02.trunk.mirror.meadow.02',size=7.0,parts=[],bearings=[],V3=([x,y,z])=>({x,y,z});
const at=(a,b,y)=>[p[0]+(a+11.2)*d[0]+b*n[0],p[1]+y,p[2]+(a+11.2)*d[1]+b*n[1]];
const point=(a,b)=>at(a,b,0), q=(x,z)=>{const a=Math.floor(x),b=Math.floor(z),i=x-a,j=z-b;return i+j<=1?(1-i-j)*height(a,b)+i*height(a+1,b)+j*height(a,b+1):(i+j-1)*height(a+1,b+1)+(1-i)*height(a,b+1)+(1-j)*height(a+1,b);};
const water=(x,z)=>waters.surface(x,z,q(x,z));
const check=(x,z)=>{
 assert(withinWorld(x,z)&&path(x,z)>=2&&!reserved(x,z,.15),JSON.stringify({x,z,path:path(x,z)}));
 for(const [i,v] of plots.stones.entries())assert(Math.hypot(x-v[0],z-v[1])>=v[2]*.8+.20,`old scenery stone ${i}`);
 for(const [i,v] of plots.plants.entries())assert(Math.hypot(x-v[0],z-v[1])>=v[2]*.35+.20,`old scenery tree ${i}`);
};
const base=JSON.parse(read(process.argv[7])), A=base.ports[1].xyz;
const {compileFixedRailLane}=await s.ssrLoadModule('/src/cartography/rail-line.ts');
const assoc=(d0,l,y)=>[A[0]+d[0]*d0+n[0]*l,A[1]+y,A[2]+d[1]*d0+n[1]*l];
const nearby=v=>Math.hypot(v[0]-A[0],v[1]-A[2])<40;const trees=plots.plants.filter(nearby),stones=plots.stones.filter(nearby);
const calc=j=>{
 const e={id:'next-route-study',points:[A,assoc(j.a,0,0),assoc(j.f-j.b,j.l-j.r,j.y-j.g*j.b),assoc(j.f,j.l,j.y)]};
 let lane;try{lane=compileFixedRailLane("main",[e],.16,6,0);}catch{return null;}
 const tests=[];for(let s=0;s<lane.lengthM;s+=.24){
 const f=lane.at(s),[x,y,z]=f.position,t=f.tangent,m=Math.hypot(t[0],t[2]),w=[-t[2]/m,t[0]/m];
 for(const b of [-1.35,0,1.35]){
 const X=x+b*w[0],Z=z+b*w[1],g=q(X,Z),W=water(X,Z),R=path(X,Z);
 const obstruction=stones.some(v=>Math.hypot(X-v[0],Z-v[1])<v[2]*.8+.35)||trees.some(v=>Math.hypot(X-v[0],Z-v[1])<v[2]*.35+.35);
 if(!withinWorld(X,Z)||reserved(X,Z,.15)||obstruction)tests.push({s,P:[X,y,Z],g,type:'protected'});
 if(y-.35-g<.08)tests.push({s,P:[X,y,Z],g,type:'terrain'});
 if(R<2&&y-.42-g<2.6)tests.push({s,P:[X,y,Z],g,type:'old-road'});
 if(W&&y-.42-W.surfaceY<.55)tests.push({s,P:[X,y,Z],g,type:'wet-low'});
 }}
 const bad=tests.map(o=>o.type);return {j,len:lane.lengthM,edge:e,first:tests[0]??null,bad:[...new Set(bad)],grade:lane.edges[0].grade,radius:lane.edges[0].radius};
};
const direct=calc({a:4,b:4,f:12,l:0,r:0,y:1.3,g:.14}), all=[];
for(const f of [7,9,11,13,15,18,22,26])for(const l of [0,2,4,6,8,10,13,16])for(const r of [0,l/3,l*.56])for(const g of [.08,.10,.12,.14])for(const y of [.45,.70,1,1.2,1.45,1.7,2,2.4,2.9]){
 const j={f,l,r,g,y,a:f*.37,b:f*.34},v=calc(j);if(v)all.push(v);
}
const ok=all.filter(r=>!r.bad.length).sort((a,b)=>b.len-a.len);
console.log(JSON.stringify({direct,geometricCandidates:all.length,legalCandidates:ok.length,first:ok.slice(0,15),leastBad:all.filter(a=>a.bad.length).sort((a,b)=>b.first.s-a.first.s).slice(0,5)},null,2));
}finally{await s.close()}
