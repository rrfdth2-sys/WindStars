import assert from 'node:assert/strict';import {createHash} from 'node:crypto';import {Scene,Vector3 as V, Quaternion} from 'three';
import {readFileSync as read} from 'node:fs';
import {createServer} from 'vite';
import {resolve} from 'node:path';
const [f,r,e,first,repo=process.cwd()]=process.argv.slice(2),engine=resolve(repo,'node_modules/@dimforge/rapier3d-compat/rapier.es.js'), sha=p=>createHash('sha256').update(read(p)).digest('hex'),D=JSON.parse(read(f));
assert.equal(sha(f),'5f8dda3f718691496ee73b17378a9d4e8ba35e2ba39e227682b01fe52da21fd4');
globalThis.location={search:"?studio=2"};globalThis.sessionStorage={getItem:()=>JSON.stringify({districts:D,id:"creekwind",start:D.find(p=>p.id==="creekwind").start})};
const s=await createServer({root:repo,resolve:{alias:{'@dimforge/rapier3d-compat':engine}},configFile:false,logLevel:'error',appType:'custom',server:{middlewareMode:true,watch:null,hmr:false},optimizeDeps:{noDiscovery:true,include:[]},define:{__WS_PRIVATE_CREEK__:'false',__WS_PRIVATE_FACADES__:'false'}});
try{
const {height,path,reserved}=await s.ssrLoadModule('/src/land.ts');const {withinWorld}=await s.ssrLoadModule('/src/cartography/active.ts');const {waters}=await s.ssrLoadModule('/src/cartography/water/map.ts');
const cfg=JSON.parse(read(r)),p=cfg.map.runs[0].edges[0].points[0],ca=cfg.map.runs[0].edges[0].points[1],dx=p[0]-ca[0],dz=p[2]-ca[2],len=Math.hypot(dx,dz),d=[dx/len,dz/len],n=[-d[1],d[0]];
const plots=JSON.parse(read(resolve(repo,'src/world/plots.json')));
const route=cfg.map.runs[0], E=JSON.parse(read(e)), R=(await s.ssrLoadModule(engine)).default;
const q=(x,z)=>{const a=Math.floor(x),b=Math.floor(z),i=x-a,j=z-b;return i+j<=1?(1-i-j)*height(a,b)+i*height(a+1,b)+j*height(a,b+1):(i+j-1)*height(a+1,b+1)+(1-i)*height(a,b+1)+(1-j)*height(a+1,b);};
const {compileFixedRailLane}=await s.ssrLoadModule('/src/cartography/rail-line.ts'),near=v=>Math.hypot(v[0]-p[0],v[1]-p[2])<35,rocks=plots.stones.filter(near),trees=plots.plants.filter(near);
const at=(a,b,y)=>[p[0]+a*d[0]+b*n[0],p[1]+y,p[2]+a*d[1]+b*n[1]], sols=[];
let geom=0;
for(const length of [7,9,11,13,15,17,19,21])for(const shift of [-6,-4,-3,-2,-1,0,1,2,4])for(const rise of [.4,.6,.8,1,1.2,1.4,1.6,1.8,2,2.2,2.4,2.6])for(const g of [.06,.09,.12,.15]){
 const edge={id:'m02.trunk.silver.ridge-south-feeder.e1',points:[p,at(length*.28,0,0),at(length*.65,shift*.52,rise-length*.35*g),at(length,shift,rise)]};
 let L;try{L=compileFixedRailLane('main',[edge],.16,6,0);}catch{continue;}geom++;
 let min=Infinity,max=-Infinity,bad=false;
 for(let a=0;a<=L.lengthM&& !bad;a+=.22){const f=L.at(a),[x,y,z]=f.position,t=f.tangent,n=Math.hypot(t[0],t[2]);
  for(const w of [-1.18,0,1.18]){const X=x-w*t[2]/n,Z=z+w*t[0]/n,H=q(X,Z),h=y-H;min=Math.min(min,h);max=Math.max(max,h);
   if(h<.19||h>2.15||!withinWorld(X,Z)||path(X,Z)<2.15||reserved(X,Z,.15)||waters.surface(X,Z,H)||rocks.some(v=>Math.hypot(v[0]-X,v[1]-Z)<v[2]*.8+.2)||trees.some(v=>Math.hypot(v[0]-X,v[1]-Z)<v[2]*.35+.2))bad=true;
 }}
 if(!bad)sols.push({edge,arc:L.lengthM,len:length,shift,rise,g,min,max,grade:L.edges[0].grade,radius:L.edges[0].radius});
}
console.log(JSON.stringify({source:[sha(f),sha(r),sha(e)],sourceSocket:cfg.map.ports[0],sourcePoint:p,feasible:sols.length,evaluated:geom,picked:sols.sort((a,b)=>b.arc-a.arc).slice(0,12)},null,2));
}finally{await s.close()}
