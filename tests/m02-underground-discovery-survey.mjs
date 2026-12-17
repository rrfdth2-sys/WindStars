// Offline surveyed candidate only; does not register a service or cut the world.
import assert from 'node:assert/strict';
import {createServer} from 'vite';
import * as T from 'three';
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
 // Only fixed-step production controller + authoring-only clear query. This
 // proves reversible movement and shared framing, not a native Rapier route.
 const cart=createRailCart(line,(a,b)=>({freeM:Math.abs(b-a),blockerId:null}),{fixedLane:'main',localReverse:{minimum:()=>3,maxMps:1.25},endContinuous:true,reverseContinuous:true});
 assert(cart.input('power'));let maxBank=0,frames=0,maxQuatDelta=0;
 function drive(stop){
  for(let i=0;i<16000;i++){
   cart.step(1/60);
   const frame=railFrame(cart.at(1));maxBank=Math.max(maxBank,Math.abs(frame.bankRad));
   const seat=new V(0,1.36,0).applyQuaternion(frame.q).add(frame.p);
   assert(seat.distanceTo(frame.p.clone().addScaledVector(frame.u,1.36))<1e-10);
   const left=new V(0,railHeadTopM,-.53).applyQuaternion(frame.q).add(frame.p);
   const right=new V(0,railHeadTopM,.53).applyQuaternion(frame.q).add(frame.p);
   assert(Math.abs(left.distanceTo(right)-1.06)<1e-10);
   const colliderUp=new V(0,1,0).applyQuaternion(frame.q);
   maxQuatDelta=Math.max(maxQuatDelta,colliderUp.distanceTo(frame.u));
   for(const b of bogieOffsets)assert(Number.isFinite(railFrame(cart.at(1,b)).p.y));
   frames++;if(Math.abs(cart.view().s-stop)<.035&&cart.view().v===0)return;
  }
  throw Error('no endpoint reached '+JSON.stringify(cart.view()));
 }
 drive(lane.berthM);cart.input('brake');assert(cart.input('reverse'));assert(cart.input('power'));drive(3);
 assert(maxBank>13.8*Math.PI/180&&maxQuatDelta<1e-10);
 console.log(JSON.stringify({scope:'Isolated site survey, native Forge steel and production integrator; NO construction, shell/support, Rapier or Browser acceptance',gaugeM:1.06,center:[cx,cz],lengthM:lane.lengthM,grade:Math.max(...lane.edges.map(e=>e.grade)),minRadiusM:Math.min(...lane.edges.map(e=>e.radius)),crossoverDrop,geology,parts:parts.length,headCount:heads.length,frames,maxBankDeg:maxBank*180/Math.PI,maxQuatDelta,edges},null,2));
}finally{await server.close();}
