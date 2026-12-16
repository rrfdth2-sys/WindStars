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
const candidate=process.argv[4], art=json(candidate),candidateSHA=sha(read(candidate));assert.equal(candidateSHA,"67bce9df85788f83d8b9683dc9ccfe59c17e25ef262c529c6c387c96fcd55795");
const {compileFixedRailLane}=await s.ssrLoadModule("/src/cartography/rail-line.ts");
const ln=compileFixedRailLane("main",art.geometry.edges,.16,6,0),ways=districts.flatMap(d=>d.ways);
const plots=json("src/world/plots.json"), {plotsClear}=await s.ssrLoadModule("/src/world/strata.ts");
const layout=json("studio/examples/creekwind-layout.json");
const vol=[...layout.plots.map(q=>({id:q.id,x:q.center[0],z:q.center[1],r:7})),...layout.reserves.map(q=>({id:q.id,x:q.center[0],z:q.center[1],r:q.radius})),...plots.plants.flatMap(([x,z,k],i)=>plotsClear(x,z)?[]:[{id:"plant."+i,x,z,r:.45+k*.34}]),...plots.stones.flatMap(([x,z,k],i)=>plotsClear(x,z)?[]:[{id:"stone."+i,x,z,r:.28+.80*k}])];
const nearest=(w,x,z)=>{let best=Infinity;for(let i=1;i<w.points.length;i++){const a=w.points[i-1],b=w.points[i],dx=b[0]-a[0],dz=b[2]-a[2],q=dx*dx+dz*dz;if(a[3]!=="L0"||b[3]!=="L0"||q<1e-8)continue;const t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[2])*dz)/q));best=Math.min(best,Math.hypot(x-a[0]-t*dx,z-a[2]-t*dz));}return best;};
function loc(s,w,dy=0){const {position:[x,y,z],tangent:[a,,b]}=ln.at(s),n=Math.hypot(a,b);return [x-w*b/n,y+dy,z+w*a/n];}
function spot(x,z){
 const h=mesh(x,z),old=vol.find(v=>Math.hypot(x-v.x,z-v.z)<v.r+.25);
 return {x,z,h,blocked:!withinWorld(x,z)?"world limit":waters.surface(x,z,10.35)?"S4 water":ways.find(w=>nearest(w,x,z)<w.width/2+.34)?.id??(old?.id??(reserved(x,z,.3)?"reserve":"")),legacyWayDistance:Math.min(...ways.map(w=>nearest(w,x,z)-w.width/2))};
}
const list=[];
for(const base of [3.55,5.55,14.55,16.55])for(const side of [-1,1]){
 const platform=loc(base,2.02*side,.50), y=platform[1];
 // Project a single 2.7m longitudinal × 4.6m lateral external switchback excavation.
 const shaftOffset=side*5.0,pad=loc(base,shaftOffset,.50);
 const samples=[];
 for(let a=-1.35;a<=1.351;a+=.15)for(let b=-2.30;b<=2.301;b+=.15){const [x,,z]=loc(base+a,shaftOffset+b);samples.push(spot(x,z));}
 let nearExistingFloor=[],walkMin=null;
 for(let l=2.65;l<=12;l+=.25){const [x,,z]=loc(base,side*l),p=spot(x,z);nearExistingFloor.push({...p,l});if(!p.blocked&&p.h>=y-.24&&p.h<=y+.24&&walkMin===null)walkMin={...p,l};}
 const issues=Object.fromEntries([...new Set(samples.filter(o=>o.blocked).map(x=>x.blocked))].map(k=>[k,{hits:samples.filter(x=>x.blocked===k).length,first:samples.find(x=>x.blocked===k)}]));
 const groundHi=Math.max(...samples.map(x=>x.h)),groundLo=Math.min(...samples.map(x=>x.h)),rise=groundHi-y,nRisers=Math.ceil(rise/.17);
 const riserM=rise/nRisers,head2pass=.28*6; // distance to rise through 6 prescribed steps, not a headroom claim
 const nFlights=Math.ceil(nRisers/10),maxFlightRisers=Math.ceil(nRisers/nFlights);
 list.push({base,side,platform,pad,deckY:y,groundHi,groundLo,rise,nRisers,riserM,nFlights,maxFlightRisers,stairRunM:maxFlightRisers*.29,protection:issues,
  lateralRays:nearExistingFloor,walkMin,roofGapAtBoardingM:mesh(platform[0],platform[2])-y,plannedShaftEnvelopeM:[2.7,4.6],cutAreaNominalM2:2.7*4.6,
  nominalSwitchbackNote:"Survey envelope only. Short stacked-stair concept; landing turn/full headroom and pit retaining wall assembly not yet built."});
}
list.sort((a,b)=>Object.keys(a.protection).length-Object.keys(b.protection).length||Math.abs(a.rise)-Math.abs(b.rise));
console.log(JSON.stringify({status:"Inspection access survey only; not mounted and no player spawn created",base:candidateSHA,results:list},null,2)); 
}finally{await s.close();}
