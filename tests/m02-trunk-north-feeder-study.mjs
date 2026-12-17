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
const Q=JSON.parse(read(process.argv[7])),blocks=Q.sections.filter(o=>/^north/.test(o.id));
const {compileFixedRailLane}=await s.ssrLoadModule('/src/cartography/rail-line.ts');
const rows=[], rocks=plots.stones.filter(v=>v[0]>190&&v[0]<350&&v[1]>45&&v[1]<160),trees=plots.plants.filter(v=>v[0]>190&&v[0]<350&&v[1]>45&&v[1]<160);
const routes=blocks.map(o=>compileFixedRailLane("main",o.edges,.16,6,0));
const existing=routes.flatMap(L=>Array.from({length:Math.ceil(L.lengthM*2)+1},(_,i)=>L.at(Math.min(i*.5,L.lengthM)).position));
const gap=(x,z)=>existing.reduce((q,b)=>Math.min(q,Math.hypot(x-b[0],z-b[2])),Infinity);
const worldGuard=(x,z)=>withinWorld(x,z)&&path(x,z)>2.2&&!reserved(x,z,.15)&&!water(x,z)&&!rocks.some(v=>Math.hypot(x-v[0],z-v[1])<.8*v[2]+.35)&&!trees.some(v=>Math.hypot(x-v[0],z-v[1])<.35*v[2]+.35);
for(const [k,L] of routes.entries())for(let arc=2;arc<L.lengthM-2;arc+=2.25){
 const F=L.at(arc),P=F.position;
 const ahead=[-1,-.5,0,.5,1].map(o=>L.at(arc+o).position);
 if(ahead.some(p=>Math.abs(p[1]-q(p[0],p[2]))>1.5))continue;
 for(const sign of [-1,1])for(const degrees of [35,50,65,80,95,110]){
  const ang=Math.atan2(F.tangent[2],F.tangent[0])+sign*degrees*Math.PI/180,C=[Math.cos(ang),Math.sin(ang)],N=[-C[1],C[0]];
  const heading=(P[0]-83.78)*C[0]+(P[2]+25.26)*C[1];
  if(heading>=-40)continue;
  for(const start of [7,9,11,13]) {
   let min=Infinity,max=-Infinity,walk=Infinity;const groundSamples=[];let ok=true;
   for(let s=0;s<=10.1&&ok;s+=.24)for(const w of [-1.34,-.65,0,.65,1.34]){
     const x=P[0]+C[0]*(start+s)+N[0]*w,z=P[2]+C[1]*(start+s)+N[1]*w,Y=q(x,z),g=gap(x,z);
     if(!worldGuard(x,z)||g<2.65){ok=false;break;}
     min=Math.min(min,Y);max=Math.max(max,Y);walk=Math.min(walk,path(x,z));groundSamples.push([x,Y,z]);
   }
   if(ok&&max-min<1.3&&Math.abs((min+max)/2-P[1])<1.9)
    rows.push({source:blocks[k].id,arc,P,sign,degrees,start,forward:C,groundMin:min,groundMax:max,walk,heading,first:groundSamples[2],fallback:false});
  }
 }
}
console.log(JSON.stringify({count:rows.length,picked:rows.sort((a,b)=>a.heading-b.heading).slice(0,15),source:sha(process.argv[7]),region:'L0',mode:'NO TURNOUT OR LINK PERMISSION'},null,2));
}finally{await s.close()}
