import assert from 'node:assert/strict';import {createServer} from 'vite';import * as T from 'three';
import {createRequire} from 'node:module';import {readFileSync as read} from 'node:fs';import {dirname,join} from 'node:path';
const j=f=>JSON.parse(read(f));
globalThis.document={createElement(){return {getContext(){return {createRadialGradient(){return {addColorStop(){}}},fillRect(){}}}}}};
globalThis.__WS_PRIVATE_CREEK__=false;globalThis.__WS_PRIVATE_FACADES__=false;
const rp=join(dirname(createRequire(import.meta.url).resolve('@dimforge/rapier3d-compat')),'rapier.es.js');
const s=await createServer({configFile:false,mode:'production',define:{'import.meta.env.PROD':'true','import.meta.env.VITE_WS_M02_DISCOVERY':'"1"','import.meta.env.VITE_WS_U01_G':'"1"','import.meta.env.VITE_WS_U01_V2_COPY':'"1"'},resolve:{alias:{'@dimforge/rapier3d-compat':rp}},appType:'custom',logLevel:'error',server:{middlewareMode:true,watch:null,hmr:false},optimizeDeps:{noDiscovery:true,include:[]}});
try{
 const R=(await s.ssrLoadModule(rp)).default;await R.init();
 const {Physics}=await s.ssrLoadModule('/src/physics.ts'),{excavation}=await s.ssrLoadModule('/src/cartography/excavation.ts');
 const {atmosphere}=await s.ssrLoadModule('/src/sky.ts'),scene=new T.Scene();atmosphere(scene);
 const {railFrame}=await s.ssrLoadModule('/src/cartography/rail-volume.ts');
 const {createRailCart}=await s.ssrLoadModule('/src/cartography/rail-cart.ts');
 const {compileUndergroundBatch,compileUndergroundChain,installUndergroundChain}=await s.ssrLoadModule('/studio/forge/m02-underground-batch.ts');
 const {height}=await s.ssrLoadModule('/src/land.ts'),{waters}=await s.ssrLoadModule('/src/cartography/water/map.ts'),{cells}=await s.ssrLoadModule('/src/cartography/cells.ts');
 const {withinWorld}=await s.ssrLoadModule('/src/cartography/active.ts');
 const phys=new Physics();excavation(scene,phys);
 const upper=j('studio/examples/m02/bluedepth-west-trunk.candidate.json'), next=j('studio/examples/m02/bluedepth-northwest-arc.candidate.json');
 const id='m02.bluedepth.connected-native';
 assert.throws(()=>compileUndergroundBatch({...upper,regions:[...upper.regions,...next.regions]}),/Invalid sealed/);
 assert.throws(()=>compileUndergroundChain(id,[upper,{...next,donor:'unowned'}]),/ownership/);
 assert.throws(()=>compileUndergroundChain(id,[upper,{...next,expectedTangent:[1,0,0]}]),/donor pin/);
 assert.throws(()=>compileUndergroundChain(id,[upper,{...next,portAuthority:true}]),/Invalid sealed/);
 const fixture=installUndergroundChain(id,[upper,next],phys,scene);
 const {line,steel,footing:rockFooting,roadbed:annexSubgrade,regions,joins}=fixture,r=line.routes.main,stageSeamM=joins[0],from=6,to=r.berthM;
 assert.equal(joins.length,1);assert.equal(regions[7].s1,stageSeamM);assert.equal(regions[8].s0,stageSeamM);
 assert.equal(fixture.buffers.length,2);assert(r.lengthM>1000);
 let minimumRock=Infinity,minCave=Infinity,testedWater=0;
 for(let st=0;st<r.lengthM;st+=.24){
  const f=railFrame(r.at(st));
  for(const lat of [-2.9,0,2.9]){
   const q=f.p.clone().addScaledVector(f.right,lat);
   assert(withinWorld(q.x,q.z));minimumRock=Math.min(minimumRock,height(q.x,q.z)-q.y-4.05);
   for(const dy of [-1.7,0,2,4.05]){assert(!waters.sample({x:q.x,y:q.y+dy,z:q.z},0));testedWater++;}
  }
  for(const a of cells.values()){
   const x=a.x+.5,z=a.z+.5,vertical=a.floor(x,z)-f.p.y;
   if(vertical<4.7&&vertical+a.height>-2.25)minCave=Math.min(minCave,Math.hypot(x-f.p.x,z-f.p.z)-3.62);
  }
 }
 assert(minimumRock>=3&&minCave>=1,JSON.stringify({minimumRock,minCave}));
 const host=read('src/cartography/m02-world-ride.ts','utf8');
 assert(host.includes('chassisThicknessM=.14,chassisCenterM=.44')&&host.includes('sampleTop=2.775')&&host.includes('occupiedEnvelopeBottom=chassisCenterM-chassisThicknessM/2-.018'));
 const bottom=.44-.14/2-.018,top=2.775;
 const V=T.Vector3,body=new R.Cuboid(1.70,(top-bottom)/2,1.145);
 const center=f=>new V(0,(top+bottom)/2,0).applyQuaternion(f.q).add(f.p);
 const solid=c=>c.handle!==phys.capsule.handle&&!c.isSensor()&&c.isEnabled();
 const queries={body:0,steel:0,subgrade:0,footing:0};let lastContact=null;
 function probe(a,b){
   const meters=Math.abs(b-a),count=Math.max(1,Math.ceil(meters/.10));let old=railFrame(r.at(a));
   for(let k=1;k<=count;k++){
    const f=railFrame(r.at(a+(b-a)*k/count)),p=center(f),base=center(old);queries.body++;
    const hit=phys.world.castShape(base,old.q,p.clone().sub(base),body,.022,1,true,undefined,undefined,phys.capsule,undefined,solid);
    const overlap=!hit&&phys.world.intersectionWithShape(p,f.q,body,undefined,undefined,undefined,undefined,solid);
    if(hit||overlap){const c=hit?.collider||overlap,toi=hit?.time_of_impact??0;lastContact={a,b,sample:a+(b-a)*k/count,collider:c.translation(),half:c.halfExtents?.(),steel:steel.has(c.handle),toi};return {freeM:meters*(k-1+T.MathUtils.clamp(toi,0,1))/count,blockerId:'cave.obstruction'};}
    old=f;
   }
   return {freeM:meters,blockerId:null};
 }
 const seams=regions.slice(1).map((x,i)=>({s:x.s0,region:x.id,index:i+1,out:0,back:0}));
 const cart=createRailCart(line,probe,{fixedLane:'main',startM:from,endContinuous:true,localReverse:{minimum:()=>from,maxMps:1.25}});
 function run(dir,target){
  let q=cart.view(),last=q.s,maxStep=0;
  for(let k=0;k<80000;k++){
   cart.step(1/60);q=cart.view();
   for(const x of seams){if(last<x.s&&q.s>=x.s)x.out++;if(last>x.s&&q.s<=x.s)x.back++;}
   if(k%3600===0)console.error(JSON.stringify({dir,ticks:k,s:q.s,v:q.v,block:q.blockedBy}));
   const delta=(q.s-last)*dir;assert(delta>=-1e-9);maxStep=Math.max(maxStep,delta);last=q.s;
   if(q.v===0&&(q.blockedBy||Math.abs(q.s-target)<.04))return {ticks:k+1,s:q.s,v:q.v,block:q.blockedBy,maxStep};
  }
  assert.fail(JSON.stringify(q));
 }
 function wheel(){
  const misses=[];
  for(let st=from;st<=to;st+=.04){
   const f=railFrame(r.at(st));
   for(const side of [-1,1]){
    const p=f.p.clone().addScaledVector(f.right,.53*side).addScaledVector(f.u,.30);
    const h=phys.world.castRayAndGetNormal(new R.Ray(p,f.u.clone().negate()),.245,true,undefined,undefined,phys.capsule,undefined,c=>steel.has(c.handle));queries.steel++;
    if(!h||h.normal.y<=.8)misses.push({st,side,y:h?.normal.y});
   }
   for(const dx of [-.8,.8]){
    const p=f.p.clone().addScaledVector(f.right,dx).addScaledVector(f.u,.1),ray=new R.Ray(p,f.u.clone().negate());
    const contact=phys.world.castRay(ray,1,true,undefined,undefined,phys.capsule,undefined,c=>annexSubgrade.has(c.handle));queries.subgrade++;
    const foundation=phys.world.castRay(ray,2,true,undefined,undefined,phys.capsule,undefined,c=>rockFooting.has(c.handle));queries.footing++;
    if(!contact||!foundation||foundation.timeOfImpact<=contact.timeOfImpact)misses.push({st,dx,foundation:false});
   }
  }
  return misses;
 }
 const layers={"L-2":0,"L-1":0},crossings=[];
 for(let i=1,n=Math.ceil(r.lengthM/.02);i<=n;i++){
  const a=(i-1)*r.lengthM/n,b=i*r.lengthM/n,upper=m=>r.at(m).position[1]>=-18;
  if(upper(a)===upper(b))layers[upper(a)?"L-1":"L-2"]+=b-a;
  else {
    let lo=a,hi=b;for(let k=0;k<26;k++){const m=(lo+hi)/2;if(upper(m)===upper(a))lo=m;else hi=m;}
    const c=(lo+hi)/2;crossings.push(c);layers[upper(a)?"L-1":"L-2"]+=c-a;layers[upper(b)?"L-1":"L-2"]+=b-c;
  }
 }
 assert(crossings.length>=2);
 console.error('world survey complete');const railContactMisses=wheel();console.error('whole route steel and foundation scan complete');
 assert(cart.input('power'));const outbound=run(1,to);
 let inbound=null;if(!outbound.block){assert(cart.input('brake')&&cart.input('reverse')&&cart.input('power'));inbound=run(-1,from);}
 const routePass=!railContactMisses.length&&!outbound.block&&inbound&&!inbound.block&&seams.every(s=>s.out===1&&s.back===1);
 console.log(JSON.stringify({phase:'FORGE INSTALLED PRIVATE ISOLATED BATCH',status:routePass?'PASS':'HOLD',scope:'recovered published Forge geometry only; not original four-owner exact build',seams,metres:r.lengthM,regions,partCount:fixture.partCount,stageSeamM,joins,newMetres:r.lengthM-stageSeamM,crossings,minimumRock,minCave,testedWater,buffers:fixture.buffers.length,
  measuredLayers:layers,frames:Array.from({length:Math.ceil(r.lengthM/.5)+1},(_,i)=>{const m=Math.min(r.lengthM,i*.5);return [m,...r.at(m).position];}),qualities:r.edges.map(x=>({id:x.id,grade:x.grade,radius:x.radius,bank:x.bankDeg})),limits:{from,to},outbound,inbound,lastContact,queries,
  railContactMisses:railContactMisses.slice(0,20),missCount:railContactMisses.length,
  notRun:['real player boarding/driven in production Web','donor cap removal/cross-route lock','water change under weather, Android, cold save'],routeGrants:0},null,2));
 phys.world.free();
}finally{await s.close();}
