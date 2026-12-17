import assert from 'node:assert/strict';import {createHash} from 'node:crypto';import {Scene,Vector3 as V, Quaternion} from 'three';
import {readFileSync as read} from 'node:fs';
import {createServer} from 'vite';
import {resolve} from 'node:path';
const [f,r,e,first,repo=process.cwd()]=process.argv.slice(2),engine=resolve(repo,'node_modules/@dimforge/rapier3d-compat/rapier.es.js'), sha=p=>createHash('sha256').update(read(p)).digest('hex'),D=JSON.parse(read(f));
assert.deepEqual([sha(f),sha(r),sha(e)],['5f8dda3f718691496ee73b17378a9d4e8ba35e2ba39e227682b01fe52da21fd4','047e651407c8af895b4e5455e420009c4fd4ec476e25c18e95bf0c8e588fccc7','b23da4199b00a1949c24685118af967e798a46451520481de229307a335fa4c5']);
globalThis.location={search:"?studio=2"};globalThis.sessionStorage={getItem:()=>JSON.stringify({districts:D,id:"creekwind",start:D.find(p=>p.id==="creekwind").start})};
const s=await createServer({root:repo,resolve:{alias:{'@dimforge/rapier3d-compat':engine}},configFile:false,logLevel:'error',appType:'custom',server:{middlewareMode:true,watch:null,hmr:false},optimizeDeps:{noDiscovery:true,include:[]},define:{__WS_PRIVATE_CREEK__:'false',__WS_PRIVATE_FACADES__:'false'}});
try{
const {height,path,reserved}=await s.ssrLoadModule('/src/land.ts');const {withinWorld}=await s.ssrLoadModule('/src/cartography/active.ts');const {waters}=await s.ssrLoadModule('/src/cartography/water/map.ts');
const cfg=JSON.parse(read(r)), p=JSON.parse(read(process.argv[7])).ports[1],len=Math.hypot(p.tangent[0],p.tangent[2]),d=[p.tangent[0]/len,p.tangent[2]/len],n=[-d[1],d[0]],g0=p.tangent[1]/len;
const plots=JSON.parse(read(resolve(repo,'src/world/plots.json')));
const route=cfg.map.runs[0], E=JSON.parse(read(e)), R=(await s.ssrLoadModule(engine)).default;
const q=(x,z)=>{const a=Math.floor(x),b=Math.floor(z),i=x-a,j=z-b;return i+j<=1?(1-i-j)*height(a,b)+i*height(a+1,b)+j*height(a,b+1):(i+j-1)*height(a+1,b+1)+(1-i)*height(a,b+1)+(1-j)*height(a+1,b);};
const water=(x,z)=>waters.surface(x,z,q(x,z));
const base=JSON.parse(read(process.argv[7])), A=base.ports[1].xyz;
const {compileFixedRailLane}=await s.ssrLoadModule('/src/cartography/rail-line.ts');
const assoc=(d0,l,y)=>[A[0]+d[0]*d0+n[0]*l,A[1]+y,A[2]+d[1]*d0+n[1]*l];
const nearby=v=>Math.hypot(v[0]-A[0],v[1]-A[2])<40;const trees=plots.plants.filter(nearby),stones=plots.stones.filter(nearby);
const calc=j=>{
 const e={id:'next-route-study',points:[A,assoc(j.a,0,g0*j.a),assoc(j.f-j.b,j.l-j.r,j.y-j.g*j.b),assoc(j.f,j.l,j.y)]};
 let lane;try{lane=compileFixedRailLane("main",[e],.16,6,0);}catch{return null;}
 const tests=[];let min=Infinity,max=-Infinity,underRoad=0,lastRoad=0,firstRoad=Infinity,minRoadClearance=Infinity;for(let s=0;s<lane.lengthM;s+=.24){
 const f=lane.at(s),[x,y,z]=f.position,t=f.tangent,m=Math.hypot(t[0],t[2]),w=[-t[2]/m,t[0]/m];
 for(const b of [-1.35,0,1.35]){
 const X=x+b*w[0],Z=z+b*w[1],g=q(X,Z),W=water(X,Z),R=path(X,Z);
 const obstruction=stones.some(v=>Math.hypot(X-v[0],Z-v[1])<v[2]*.8+.35)||trees.some(v=>Math.hypot(X-v[0],Z-v[1])<v[2]*.35+.35);
 if(!withinWorld(X,Z)||reserved(X,Z,.15)||obstruction)tests.push({s,P:[X,y,Z],g,type:'protected'});
 if(y-.35-g<.08)tests.push({s,P:[X,y,Z],g,type:'terrain'});
 if(R<2){underRoad++;lastRoad=s;firstRoad=Math.min(firstRoad,s);minRoadClearance=Math.min(minRoadClearance,y-.42-g);if(y-.42-g<2.6)tests.push({s,P:[X,y,Z],g,type:'old-road'});}
 min=Math.min(min,y-g);max=Math.max(max,y-g);
 if(W&&y-.42-W.surfaceY<.55)tests.push({s,P:[X,y,Z],g,type:'wet-low'});
 }}
 const bad=tests.map(o=>o.type);return {j,len:lane.lengthM,edge:e,min,max,underRoad,lastRoad,firstRoad,minRoadClearance,first:tests[0]??null,bad:[...new Set(bad)],grade:lane.edges[0].grade,radius:lane.edges[0].radius};
};
const direct=calc({a:5,b:5,f:15,l:0,r:0,y:1.6,g:.09}), all=[];
for(const f of [11,14,17,20,24,29,34,40])for(const l of [-30,-24,-18,-14,-10,-7,-4,0,4,7,10,14,18,24,30])for(const r of [l*.2,l*.48,l*.69])for(const g of [-.06,0,.06,.11,.14])for(const y of [0,.5,1,1.5,2,2.5,3,3.5,4,4.5,5]){
 const j={f,l,r,g,y,a:f*.31,b:f*.32},v=calc(j);if(v)all.push(v);
}
const score=(a)=>a.len+Math.max(0,a.j.l)*.2-a.max*.3;
const ok=all.filter(r=>!r.bad.length&&r.max<5.4).sort((a,b)=>score(b)-score(a));
console.log(JSON.stringify({source:[sha(f),sha(r),sha(e),sha(process.argv[7])],direct,geometricCandidates:all.length,legalCandidates:ok.length,first:ok.slice(0,20),leastBad:all.filter(a=>a.bad.length).sort((a,b)=>b.first.s-a.first.s).slice(0,5)},null,2));
}finally{await s.close()}
