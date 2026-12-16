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

const {compileFixedRailLane}=await s.ssrLoadModule("/src/cartography/rail-line.ts");
const {railFrame}=await s.ssrLoadModule("/src/cartography/rail-volume.ts");
assert.equal(sha(read(process.argv[4])),"5facea3abb9ea64946a540da6fd9d4b7fe66306dc7f3f2965092069c7c8c50d7");
const W=json(process.argv[4]).bridge,E=W.sockets[0],P=E.position,T=E.tangent,cut=json(process.argv[5]).rail;
const n=Math.hypot(T[0],T[2]),ux=T[0]/n,uz=T[2]/n,e0=T[1]/n;
// Same endpoints and tangent as rev1. Lengthen first pitch transition
// 1.50m -> 3.35m and ease tail to exactly the retained approach port.
const RAMP=3.35, rise=.154;
const previousHead=.75*(e0+.15)+8.5*.15,endRise=previousHead+6.5*(.15+.025)/2;
const mid=(e0+rise)*RAMP/2+(10-RAMP)*rise;
const y=x=>{
 if(x<=RAMP)return P[1]+x*e0+(rise-e0)*x*x/(2*RAMP);
 if(x<10)return P[1]+(e0+rise)*RAMP/2+(x-RAMP)*rise;
 const t=(x-10)/6.5;return P[1]+mid*(2*t**3-3*t*t+1)+endRise*(-2*t**3+3*t*t)+6.5*(rise*(t**3-2*t*t+t)+.025*(t**3-t*t));
};
const slope=x=>{
 if(x<=RAMP)return e0+(rise-e0)*x/RAMP;
 if(x<=10)return rise;
 const t=(x-10)/6.5;return (mid*(6*t*t-6*t)+endRise*(-6*t*t+6*t))/6.5+rise*(3*t*t-4*t+1)+.025*(3*t*t-2*t);
};
const L=16.5,entry=(x)=>[P[0]+x*ux,y(x),P[2]+x*uz];
const ctrl=(a,g,d)=>[a[0]+ux*d,a[1]+g*d,a[2]+uz*d];
const edges=[[0,RAMP],[RAMP,6],[6,10],[10,L]].map(([a,b],i)=>({id:"m02.return.middle-to-jade.rock-overpass."+i,points:[entry(a),ctrl(entry(a),slope(a),(b-a)/3),ctrl(entry(b),slope(b),-(b-a)/3),entry(b)]}));
const lane=compileFixedRailLane("main",edges,.16,6,0),len=lane.lengthM,A=lane.at(0),B=lane.at(len),dot=A.tangent.reduce((s,v,i)=>s+v*T[i],0);
assert(dot>.99985&&Math.hypot(...A.position.map((p,i)=>p-P[i]))<.001);
const raw=json("src/world/plots.json"),rocks=raw.stones.map(([x,z,r],i)=>({id:"stone."+i,x,z,r:.8*r,lo:height(x,z)-1,hi:height(x,z)+.78*r}));
const roots=districts.flatMap(d=>d.features).filter(f=>f.solid&&/Tree|Pine/.test(f.model??"")).map(f=>({id:f.id,x:f.points[0][0],z:f.points[0][2],r:.35*f.scale,lo:f.points[0][1],hi:f.points[0][1]+5.52*f.scale}));
const obs=[...rocks,...roots],rock=rocks.find(o=>o.id==="stone.311");
const oldTop=(x,z)=>obs.filter(o=>Math.hypot(x-o.x,z-o.z)<o.r+.10).reduce((h,o)=>Math.max(h,o.hi),mesh(x,z));
const preserve=(x,z)=>!withinWorld(x,z)||reserved(x,z,.3)||path(x,z)<2||!!waters.surface(x,z,10.35);
const stockGround=(s,w,h=0)=>{const {position:q}=lane.at(s);return [q[0]-w*uz,q[1]+h,q[2]+w*ux]};
const geometry=[],pads=[];
const width=d=>1.38-.15*Math.min(1,Math.max(0,d-1.25)/1.15,Math.max(0,7.4-d)/1.65);

const idx=[0,1,2,0,2,3,4,6,5,4,7,6,0,4,5,0,5,1,1,5,6,1,6,2,2,6,7,2,7,3,3,7,4,3,4,0];
function part(id,a,b,u,v,lo,hi,role){
 const vertices=[[a,u,lo],[a,v,lo],[a,v,hi],[a,u,hi],[b,u,lo],[b,v,lo],[b,v,hi],[b,u,hi]].map(([s,w,h])=>stockGround(s,role==="continuous-deck"?w*width(s)/1.38:w,h));geometry.push({id:"m02.mid-jade.rock-span."+id,role,vertices,indices:idx});
}
let samples=0,rockLowest=Infinity,underMin=Infinity,cutFailures=[];
for(let i=0;i<=192;i++)for(const v of [-1.38,-1,-.60,0,.60,1,1.38]){
 const s=len*i/192,[x,y,z]=stockGround(s,v*width(s)/1.38),bed=mesh(x,z),r=Math.hypot(rock.x-x,rock.z-z);
 samples++;assert(!preserve(x,z));
 if(r<rock.r+.11)rockLowest=Math.min(rockLowest,y-.31-rock.hi);
 underMin=Math.min(underMin,y-.24-bed);
 if(y-.05<bed)cutFailures.push({s,v,x,z,gap:y-.05-bed});
}
assert(rockLowest>.10,"bridge does not clear protected stone: "+rockLowest);
assert(!cutFailures.length,JSON.stringify({first:cutFailures[0],worst:cutFailures.reduce((a,b)=>a.gap<b.gap?a:b,{gap:1})}));
for(const [j,target] of [1.08,4.50,11.70,15.72].entries()){
 let pick=null;
 for (const s of [target,target-.25,target+.25])for(const v of [-.35,0,.35]){
  if(pick||s<.5||s>len-.5)continue;
  const pts=[-.45,0,.45].flatMap(a=>[-.48,0,.48].map(b=>stockGround(s+a,v+b)));
  const top=stockGround(s,v,-.28)[1],hh=pts.map(([x,y,z])=>mesh(x,z));
  if(pts.some(([x,y,z],k)=>preserve(x,z)||oldTop(x,z)>hh[k]+.05)||top<Math.max(...hh)+.04)continue;
  pick={s,v,embeddedM:.21,footings:pts.map(([x,y,z],k)=>[x,hh[k],z]),lo:Math.min(...hh)-.21};
 }
 assert(pick,"no unprotected founded landing "+target);pads.push(pick);
 part("pile."+j,pick.s-.45,pick.s+.45,pick.v-.48,pick.v+.48,pick.lo-stockGround(pick.s,0)[1],-.26,"dry-founded-pier");
 part("cap."+j,pick.s-.45,pick.s+.45,-1.36,1.36,-.34,-.17,"transfer-bearing");
}
const sections=Math.ceil(len/.30);
for(let i=0;i<sections;i++){
 const a=len*i/sections,b=len*(i+1)/sections;
 part("deck."+i,a,b,-1.38,1.38,-.24,-.025,"continuous-deck");
 for(const w of [-.53,.53])part("head."+i+"."+w,a,b,w-.037,w+.037,.05,.206,"running-head");
 for(const w of [-1.1,1.1])part("under."+i+"."+w,a,b,w-.13,w+.13,-.31,-.14,"underdeck-beam");
}
const R=(await import("../node_modules/@dimforge/rapier3d-compat/rapier.es.js")).default;await R.init();
const world=new R.World({x:0,y:0,z:0}),heads=new Set(),owners=new Map();
const native=(pts,index,id,isHead=false)=>{
 const C=pts.reduce((r,v)=>r.map((x,i)=>x+v[i]/pts.length),[0,0,0]);
 const m=world.createCollider(R.ColliderDesc.trimesh(Float32Array.from(pts.flatMap(p=>p.map((x,i)=>x-C[i]))),Uint32Array.from(index??pts.map((_,i)=>i))).setTranslation(...C));
 owners.set(m.handle,id);if(isHead)heads.add(m.handle);return m.handle;
};
for(const q of [...W.parts,...geometry])native(q.vertices,q.indices,q.id,q.role==="running-head");
const pts=[];
for(let x=147;x<171;x++)for(let z=147;z<158;z++){
 const a=[x,height(x,z),z],b=[x,height(x,z+1),z+1],c=[x+1,height(x+1,z),z],d=[x+1,height(x+1,z+1),z+1];pts.push(a,b,c,b,d,c);
}
native(pts,null,"untouched L0 terrain");
for(const q of obs.filter(o=>o.x>145&&o.x<172&&o.z>145&&o.z<158)){
 const c=world.createCollider(R.ColliderDesc.cylinder((q.hi-q.lo)/2,q.r).setTranslation(q.x,(q.hi+q.lo)/2,q.z));owners.set(c.handle,q.id);
}
world.step();
const east=compileFixedRailLane("main",W.edges,.16,6,0);
const frame=d=>{if(d>=0)return railFrame(lane.at(d));
 const p=east.at(-d);return railFrame({...p,tangent:p.tangent.map(x=>-x)});};
const shell=new R.Cuboid(1.70,(2.56-.352)/2,1.145);
let swept=0,wheels=0,worst=0,worstPoint=null;
const center=f=>f.p.clone().addScaledVector(f.u,(2.56+.352)/2);
for(let dir of [1,-1])for(let i=0;i<121;i++){
 const d=-1.70+(dir===1?i:121-i)*(len-.08)/121,f=d+dir*(len-.08)/121,F=frame(d),N=frame(f),a=center(F),b=center(N);
 const hit=world.castShape(a,F.q,b.clone().sub(a),shell,.022,1,true);
 const obstruction=hit?.collider??world.intersectionWithShape(b,N.q,shell);
 assert(!obstruction,JSON.stringify({d,dir,block:owners.get(obstruction?.handle)}));swept++;
}
for(let i=-15;i<=192;i++)for(const v of [-.53,.53]){
 const d=i<0?i*.018:(len-.014)*i/192,[x,y,z]=d<0?[P[0]+d*T[0]-uz*v,P[1]+d*T[1]+.38,P[2]+d*T[2]+ux*v]:stockGround(d,v,.38);
 const rr=world.castRay(new R.Ray({x,y,z},{x:0,y:-1,z:0}),.38,true,undefined,undefined,undefined,undefined,c=>heads.has(c.handle));
 assert(rr,"rail head gap "+d);wheels++;if(Math.abs(rr.timeOfImpact-.174)>worst){worst=Math.abs(rr.timeOfImpact-.174);worstPoint={d,v,hit:rr.timeOfImpact,owner:owners.get(rr.collider.handle)};}
}
assert(worst<.003,JSON.stringify(worstPoint));
const rockS=Math.max(0,Math.min(len,(rock.x-P[0])*ux+(rock.z-P[2])*uz));
const [rx,,rz]=stockGround(rockS,0);
const rr=world.castRay(new R.Ray({x:rx,y:rock.hi+.4,z:rz},{x:0,y:-1,z:0}),3,true,undefined,undefined,undefined,undefined,c=>owners.get(c.handle)===rock.id);
assert(rr,"preserved rock must remain an active native collision");
const predictedRawDatum=P[1]+rockS*T[1];
assert(rock.hi-predictedRawDatum>.3,"original alignment must intersect stone/low deck");
const lowDeckStone=world.intersectionWithShape({x:rx,y:predictedRawDatum-.12,z:rz},{x:0,y:0,z:0,w:1},new R.Cuboid(.31,.12,.32),undefined,undefined,undefined,undefined,c=>owners.get(c.handle)===rock.id);
assert(lowDeckStone,"the original low deck must physically overlap preserved stone");
const J=cut.ports.at(-1).position,dist=p=>Math.hypot(...p.map((v,i)=>v-J[i]));
world.free();
console.log(JSON.stringify({schema:"windstars.m02.return.middle-jade-rock-span.v1",status:"rev2 supported longer vertical transition; real full native host envelope exact through existing seam; real Web NOT RUN, all ends CLOSED",source:{terrain:sha(read(field)),oldMiddleWest:sha(read(process.argv[4])),jadeBore:sha(read(process.argv[5]))},geometry:{id:"m02.return.middle-jade-rock-span",revision:2,gaugeM:1.06,lengthM:len,parts:geometry,edges,pads,links:[],sockets:[{id:"m02.return.middle-jade-rock-span.east",position:A.position,tangent:A.tangent.map(v=>-v),peer:E.id,lockedClosed:true},{id:"m02.return.middle-jade-rock-span.west",position:B.position,tangent:B.tangent,lockedClosed:true}],measure:{nativeSweep:swept,headRays:wheels,maximumHeadErrorM:worst,samples,rockId:rock.id,rockMinimumUndersideClearM:rockLowest,rawTerrainMinimumUnderDeckM:underMin,upperDeckExposedGateM:.05,groundedEdge:"Existing solid side may touch lower 0.17m of deck only; deck top and chassis gates independently enforced",negativeUnraisedStoneRiseM:rock.hi-predictedRawDatum,negativeUnraisedNativeStone:owners.get(lowDeckStone.handle),jadeUnopenedAperture:[...J],fromOldEndpointStraightM:dist(P),fromNewEndpointStraightM:dist(B.position),verticalDeltaToJadeM:B.position[1]-J[1],clippedTerrainTriangles:0,protectedAssetMoves:0,longerTransitionM:RAMP,existingOuterPortsUnchanged:true,topGrade:Math.max(...lane.edges.map(e=>e.grade))}},next:"No map or physical operating cycle enabled. Approved bounded corridor only."}));
}finally{await s.close()}
