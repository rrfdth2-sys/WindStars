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
assert.equal(sha(read(process.argv[5])),"6269ae0a1f6fe97f62c2e3fe63ca0c407310a2807d2cec982eb3832b1b46cc21");
const layout=json("studio/examples/creekwind-layout.json");
const roots=districts.find(d=>d.id==="creekwind").features.filter(o=>o.solid).map(o=>({id:o.id,x:o.points[0][0],z:o.points[0][2],r:.35*(o.scale??1)+.35}));

const t=Math.atan2(M.tangent[2],M.tangent[0]),Edir=Math.atan2(E.tangent[2],E.tangent[0]);
function bowl(p,h,R,a,s,w){
 const turn=s*a/R,x=a===0?p[0]+s*Math.cos(h):p[0]+R/a*(Math.sin(h+turn)-Math.sin(h)),z=a===0?p[2]+s*Math.sin(h):p[2]-R/a*(Math.cos(h+turn)-Math.cos(h));
 return [x-w*Math.sin(h+turn),z+w*Math.cos(h+turn)];
}
const cuts=[];
for(const from of [0,1,2,3,4,5]){
 const P=[M.position[0]-from*Math.cos(t),M.position[1],M.position[2]-from*Math.sin(t)];
 for(const side of [-1,0,1])for(const width of [1.145,1.38,1.55,1.81]){
  let first=null,last=null,fail=0;
  for(let d=0;d<=5;d+=.025)for(const h of [-width,0,width]){
   const [x,z]=bowl(P,t,6,side,d,h);
   if(!withinWorld(x,z)){const q={d,x,z,h};first??=q;last=q;fail++;}
  }
  cuts.push({from,side,width,fail,first,last});
 }
}
const eas=[];
for(let i=0;i<=13;i+=.5){
 const [x,z]=bowl(E.position,Edir,6,0,i,0);const near=[];
 for(const q of layout.plots)if(Math.hypot(x-q.center[0],z-q.center[1])<9)near.push(q.id);
 eas.push({i,x,z,existingY:mesh(x,z),stockReserve:reserved(x,z,.3),near,wet:!!waters.surface(x,z,10.35),in:withinWorld(x,z)});
}
console.log(JSON.stringify({cuts,eas},null,2));
}finally{await s.close()}
