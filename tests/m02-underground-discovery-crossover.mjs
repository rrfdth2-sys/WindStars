// Offline surveyed candidate only; does not register a service or cut the world.
import assert from 'node:assert/strict';
import {createServer} from 'vite';
import * as T from 'three';
import {createRequire} from 'node:module';
import {dirname,join} from 'node:path';
globalThis.location={origin:'https://appassets.androidplatform.net',pathname:'/index.html',search:'',hash:''};
const server=await createServer({configFile:"vite.config.ts",optimizeDeps:{noDiscovery:true,include:[]},appType:"custom",logLevel:"error",server:{middlewareMode:true,hmr:false,watch:null}});
try {
 const {compileFixedRailLane}=await server.ssrLoadModule('/src/cartography/rail-line.ts');
 const {railFrame,bogieOffsets,railHeadTopM}=await server.ssrLoadModule('/src/cartography/rail-volume.ts');
 const {mountRailTrack}=await server.ssrLoadModule('/src/cartography/rail-fixed-track.ts');
 const {createRailCart}=await server.ssrLoadModule('/src/cartography/rail-cart.ts');
 const {height}=await server.ssrLoadModule('/src/land.ts');
 const {cellAt}=await server.ssrLoadModule('/src/cartography/cells.ts');
 const {waters}=await server.ssrLoadModule('/src/cartography/water/map.ts');
 const radius=11.5,grade=.106,cx=-53,cz=-153,startY=-12,n=12,total=3.36*Math.PI;
 const y=t=>startY-radius*grade*t,at=t=>[cx+radius*Math.cos(t),y(t),cz+radius*Math.sin(t)];
 const derivative=t=>[-radius*Math.sin(t),-radius*grade,radius*Math.cos(t)];
 const h=total/n/3;
 const edges=Array.from({length:n},(_,i)=>{
  const a=i*total/n,b=(i+1)*total/n,p=at(a),q=at(b);
  return {id:'discovery-spiral-'+i,bankDeg:i===0||i===n-1?0:14,
   points:[p,p.map((x,j)=>x+h*derivative(a)[j]),q.map((x,j)=>x-h*derivative(b)[j]),q]};
 });
 const lane=compileFixedRailLane('main',edges,.18,5,3,25),line={gaugeM:1.06,homeM:3,switchM:Infinity,routes:{main:lane}};
 assert(lane.lengthM>=100&&lane.lengthM<=150);
 const geology={minRoofCoverM:Infinity,oldMineHits:0,wetSamples:0,read:0};const V=T.Vector3;
 for(let s=0;s<=lane.lengthM;s+=.3){
  const f=railFrame(lane.at(s));
  for(const d of [-3.1,0,3.1]){
   const p=f.p.clone().addScaledVector(f.right,d);
   const q=f.p.clone().addScaledVector(f.right,d).addScaledVector(f.u,3.3);
   geology.minRoofCoverM=Math.min(geology.minRoofCoverM,height(q.x,q.z)-q.y);
   for(const u of [-3,0,3])for(const v of [-3,0,3])geology.oldMineHits+=Number(!!cellAt(p.x+u,p.z+v));
   for(const dy of [-.55,0,1,2,3])geology.wetSamples+=Number(!!waters.sample({x:p.x,y:p.y+dy,z:p.z},0));
   geology.read++;
  }
 }
 assert.deepEqual([geology.oldMineHits,geology.wetSamples],[0,0]);assert(geology.minRoofCoverM>3);
 const parts=[],scene=new T.Group();mountRailTrack(line,[],()=>false,true,null,p=>parts.push(p),scene);
 const heads=parts.filter(p=>p.kind==='steel'&&Math.abs(p.size[1]-.032)<1e-6);assert(heads.length>500);
 const centerA=at(0),centerB=at(2*Math.PI);const crossoverDrop=centerA[1]-centerB[1];assert(crossoverDrop>7);
 const sample=compileFixedRailLane('main',edges,.18,5,3.2,25),sampleLine={...line,routes:{main:sample}};
 const rp=join(dirname(createRequire(import.meta.url).resolve('@dimforge/rapier3d-compat')),'rapier.es.js');
 const R=(await server.ssrLoadModule(rp)).default;await R.init();
 const world=new R.World({x:0,y:-9.81,z:0}),owners=new Map(),layout=[];
 function box(kind,p,q,size){
  const c=world.createCollider(R.ColliderDesc.cuboid(...size.map(n=>n/2)).setTranslation(...p.toArray()).setRotation(q));
  owners.set(c.handle,kind);layout.push({kind,p:p.toArray(),q:q.toArray(),size});return c;
 }
 const scene3=new T.Group();
 mountRailTrack(sampleLine,[],()=>false,true,null,p=>{
  if(p.kind!=='support')box(p.kind,p.position,p.rotation,p.size);
 },scene3);
 const sections=Math.ceil(sample.lengthM/.28);const ds=sample.lengthM/sections;
 function piece(kind,f,x,y,size){
  box(kind,f.p.clone().addScaledVector(f.right,x).addScaledVector(f.u,y),f.q,size);
 }
 for(let i=0;i<sections;i++){
  const f=railFrame(sample.at((i+.5)*ds));
  piece('rock-invert',f,0,-.81,[ds+.13,.95,5.5]);
  piece('continuous-bearing',f,0,-.441,[ds+.13,.18,2.35]);
  piece('rock-wall',f,-2.40,1.24,[ds+.24,3.24,.50]);
  piece('rock-wall',f,2.40,1.24,[ds+.24,3.24,.50]);
  piece('rock-crown',f,0,3.15,[ds+.28,.56,5.1]);
 }
 for(const s of [0,sample.lengthM])piece('isolated-cap',railFrame(sample.at(s)),0,1.25,[.32,3.2,4.1]);
 world.updateSceneQueries();
 const shape=new R.Cuboid(1.70,(2.56-.352)/2,1.145);
 const pos=f=>f.p.clone().addScaledVector(f.u,(2.56+.352)/2);
 const probe=(a,b)=>{
  const n=Math.max(1,Math.ceil(Math.abs(b-a)/.11));let f=railFrame(sample.at(a));
  for(let j=1;j<=n;j++){
   const next=railFrame(sample.at(a+(b-a)*j/n)),u=pos(f),v=pos(next);
   const hit=world.castShape(u,f.q,v.clone().sub(u),shape,.022,1,true),contact=hit?.collider??world.intersectionWithShape(v,next.q,shape);
   if(contact)return {freeM:Math.abs(b-a)*(j-1)/n,blockerId:owners.get(contact.handle)};
   f=next;
  }
  return {freeM:Math.abs(a-b),blockerId:null};
 };
 const evidence={headRays:0,bearingRays:0,bodyCasts:0,maxBankDeg:0};
 for(let s=3.0;s<sample.lengthM-3.0;s+=.17){
  const f=railFrame(sample.at(s));evidence.maxBankDeg=Math.max(evidence.maxBankDeg,Math.abs(f.bankRad)*180/Math.PI);
  for(const side of [-.53,.53]){
   const p=f.p.clone().addScaledVector(f.right,side).addScaledVector(f.u,.5), ray=new R.Ray(p,f.u.clone().negate());
   const h=world.castRay(ray,.45,true,undefined,undefined,undefined,undefined,c=>owners.get(c.handle)==='steel');
   assert(h&&Math.abs(h.timeOfImpact-(.5-railHeadTopM))<.025,JSON.stringify({s,side,h:h?.timeOfImpact}));
   evidence.headRays++;
  }
  const bearing=world.castRay(new R.Ray(f.p.clone().addScaledVector(f.right,.88),f.u.clone().negate()),.78,true,
   undefined,undefined,undefined,undefined,c=>owners.get(c.handle)==='rock-invert');
  assert(bearing&&bearing.timeOfImpact<.42);evidence.bearingRays++;
  for(const sign of [-1,1]){
   assert.equal(probe(s,s+sign*.25).blockerId,null,JSON.stringify({s,sign}));evidence.bodyCasts++;
  }
  const seat=new V(0,1.36,0).applyQuaternion(f.q).add(f.p);
  assert(seat.distanceTo(f.p.clone().addScaledVector(f.u,1.36))<1e-10);
 }
 const cart=createRailCart(sampleLine,probe,{fixedLane:'main',localReverse:{minimum:()=>3,maxMps:1.25},endContinuous:true,reverseContinuous:true});
 function drive(target){let frames=0;for(;frames<11000;frames++){cart.step(1/60);const x=cart.view();
  if(Math.abs(x.s-target)<.035&&x.v===0)return frames+1;}throw Error(JSON.stringify(cart.view()));}
 assert(cart.input('power'));const out=drive(sample.berthM);
 cart.input('brake');assert(cart.input('reverse'));cart.input('power');const back=drive(3);
 // Find coincident horizontal crossing of the first and second turn.
 let upper=null,lower=null,best=Infinity;
 for(let i=10;i<38;i+=.2)for(let j=68;j<sample.lengthM-4;j+=.2){
  if(j-i<60)continue;
  const a=sample.at(i).position,b=sample.at(j).position,d=Math.hypot(a[0]-b[0],a[2]-b[2]);
  if(d<best){best=d;upper=i;lower=j;}
 }
 assert(best<.10&&upper!==null&&lower!==null);
 const high=railFrame(sample.at(upper)),low=railFrame(sample.at(lower));
 const split={upper,lower,horizontalGapM:best,verticalGapM:high.p.y-low.p.y,
  upperXYZ:high.p.toArray(),lowerXYZ:low.p.toArray(),cases:[]};
 assert(split.verticalGapM>7);
 // Physical parked obstruction at one elevation must block that level only.
 for(const [blocked,clear,label] of [[upper,lower,'upper'],[lower,upper,'lower']]){
  const bed=railFrame(sample.at(blocked)),witness=box('occupied-'+label,pos(bed),bed.q,[2.4,1.6,1.24]);world.updateSceneQueries();
  assert.equal(probe(blocked-3.5,blocked+.3).blockerId,'occupied-'+label);
  assert.equal(probe(clear-3.5,clear+.3).blockerId,null);
  split.cases.push({occupied:label,ownLevel:'BLOCKED',otherLevel:'CLEAR'});
  world.removeCollider(witness,false);world.updateSceneQueries();
 }
 const f=railFrame(sample.at(12));piece('closed-rock-negative',f,0,1.5,[.75,3.05,3.85]);world.updateSceneQueries();
 assert.equal(probe(8,14).blockerId,'closed-rock-negative');
 console.log(JSON.stringify({scope:'Independent native Rapier WASM segment fixture; generated fixed rail and continuous tunnel invert/sidewall/crown. Not a carved production world terrain, no gameplay install.',
 split,sourceSurvey: 'ceccaa5705d2b98dd559947dd517b1b36bd0e6dc',sampleM:sample.lengthM,gaugeM:1.06,from:sample.at(0).position,to:sample.at(sample.lengthM).position,
 geology,shellSections:sections,shapeCounts:layout.reduce((m,x)=>(m[x.kind]=(m[x.kind]??0)+1,m),{}),
 evidence,controlledNativeMotion:{out,back},uncutRockNegative:'BLOCKED',android:'NOT RUN',productionWeb:'NOT RUN',recipe:edges},null,2));
 world.free();
}finally{await server.close();}
