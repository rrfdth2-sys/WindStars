import assert from 'node:assert/strict';import {createServer} from 'vite';import * as T from 'three';
import {createRequire} from 'node:module';import {readFileSync} from 'node:fs';import {dirname,join} from 'node:path';
globalThis.document={createElement(){return {getContext(){return {createRadialGradient(){return {addColorStop(){}}}, fillRect(){}}}}}};
globalThis.location={origin:'https://appassets.androidplatform.net',pathname:'/index.html',href:'https://appassets.androidplatform.net/index.html',search:'',hash:''};
const rp=join(dirname(createRequire(import.meta.url).resolve('@dimforge/rapier3d-compat')),'rapier.es.js');
const s=await createServer({configFile:'vite.m02-world.config.ts',mode:'production',resolve:{alias:{'@dimforge/rapier3d-compat':rp}},appType:'custom',logLevel:'error',server:{middlewareMode:true,watch:null,hmr:false},optimizeDeps:{noDiscovery:true,include:[]}});
try{
 const R=(await s.ssrLoadModule(rp)).default;
 await R.init();const world=new R.World({x:0,y:-9.81,z:0}),scene=new T.Scene(),canvas={dataset:{}};
 const {Physics}=await s.ssrLoadModule('/src/physics.ts'),{excavation}=await s.ssrLoadModule('/src/cartography/excavation.ts');
 const {cellAt}=await s.ssrLoadModule('/src/cartography/cells.ts'),{waters}=await s.ssrLoadModule('/src/cartography/water/map.ts');
 const {atmosphere}=await s.ssrLoadModule('/src/sky.ts');atmosphere(scene);
 const phys=new Physics(),snapshots=[];
 const make=phys.shell.bind(phys);phys.shell=(vertices,indices,x,guard)=>{snapshots.push({vertices,indices,x});make(vertices,indices,x,guard);};
 excavation(scene,phys);phys.shell=make;phys.world.updateSceneQueries();
 const {mountSealedDiscovery}=await s.ssrLoadModule("/src/cartography/m02-discovery-sealed.ts");mountSealedDiscovery({scene,phys,canvas});

 const {compileFixedRailLane}=await s.ssrLoadModule('/src/cartography/rail-line.ts');
 const {railFrame}=await s.ssrLoadModule('/src/cartography/rail-volume.ts');
 const spec=JSON.parse(readFileSync('studio/examples/m02/underground-discovery.sealed.json'));
 const parts=JSON.parse(readFileSync('studio/examples/m02/discovery-dry-pocket.sealed.json'));
 const run=compileFixedRailLane("main",spec.edges,.18,5,3.2,25);
 const pad=parts.parts.find(p=>p.id==='pad'),cap=parts.parts.find(p=>p.id==='rail-cap-no-boarding'),V=T.Vector3,Q=T.Quaternion;
 const foot=new V(pad.p[0],pad.p[1]+pad.size[1]/2,pad.p[2]),top=new V(0,1,0);
 const query=(start,end,filter)=>{
  let old=start.clone().addScaledVector(top,.897);
  for(let j=1;j<=8;j++){
   const f=j/8,next=start.clone().lerp(end,f).addScaledVector(top,.897+.2*Math.sin(Math.PI*f));
   const hit=phys.world.castShape(old,new Q(),next.clone().sub(old),new R.Capsule(.53,.28),.01,1,true,undefined,undefined,phys.capsule,undefined,filter);
   if(hit){const c=hit.collider;return {segment:j,toi:hit.time_of_impact,collider:c?.translation(),half:c?.halfExtents?.()};}old=next;
  }return null;
 };
 const capHandle=[];phys.world.forEachCollider(c=>{if(new V().copy(c.translation()).distanceTo(new V(...cap.p))<.001)capHandle.push(c.handle);});
 assert.equal(capHandle.length,1);
 const floorHandles=[];phys.world.forEachCollider(c=>{if(new V().copy(c.translation()).distanceTo(new V(...pad.p))<.001)floorHandles.push(c.handle);});
 const found=[];
 for(let m=105;m<=run.lengthM;m+=.05){
  const at=run.at(m),f=railFrame(at),seat=new V(-.18,.999,0).applyQuaternion(f.q).add(f.p);
  const fixed=c=>!floorHandles.includes(c.handle);
  const noCap=c=>fixed(c)&&!capHandle.includes(c.handle);
  const dry=Math.hypot(seat.x-foot.x,seat.z-foot.z);
  found.push({m,rail:f.p.toArray(),seat:seat.toArray(),bank:at.bankRad*180/Math.PI,tangent:at.tangent,dryGapM:dry,stepM:seat.y-foot.y,asBuilt:query(foot,seat,fixed),ignoringOnlyCap:query(foot,seat,noCap)});
 }
 found.sort((a,b)=>a.dryGapM-b.dryGapM);
 const closest=found[0],allowed=found.filter(p=>!p.asBuilt),withoutCap=found.filter(p=>!p.ignoringOnlyCap);
 assert(closest.asBuilt&&allowed.length===0);
 console.log(JSON.stringify({status:'SEALED',foot:foot.toArray(),mSamples:found.length,closest,allowed:allowed.length,withoutCap:withoutCap.length,nearby:found.filter(v=>v.dryGapM<3.2&&Math.abs(v.stepM)<1.5).length,railGrant:JSON.parse(canvas.dataset.m02Discovery).routeGrant}));
 phys.world.free();world.free();
}finally{await s.close();}
