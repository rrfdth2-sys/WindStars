import assert from "node:assert/strict";
import {readFileSync as read} from "node:fs";
import {createHash} from "node:crypto";
import {createServer} from "vite";
import {createRequire} from "node:module";
import {dirname,join} from "node:path";
import {Scene,Vector3} from "three";
const [input,field]=process.argv.slice(2).map(p=>read(p));
assert.equal(createHash("sha256").update(field).digest("hex"),"5f8dda3f718691496ee73b17378a9d4e8ba35e2ba39e227682b01fe52da21fd4");
const es=join(dirname(createRequire(import.meta.url).resolve("@dimforge/rapier3d-compat")),"rapier.es.js");
const districts=JSON.parse(field);
globalThis.location={search:"?studio=2"};
globalThis.sessionStorage={getItem:()=>JSON.stringify({districts,id:"creekwind",start:districts.find(p=>p.id==="creekwind").start})};
const vite=await createServer({configFile:false,logLevel:"error",resolve:{alias:{"@dimforge/rapier3d-compat":es}},
 server:{middlewareMode:true,hmr:false,watch:null},optimizeDeps:{noDiscovery:true,include:[]},
 define:{__WS_PRIVATE_CREEK__:"false",__WS_PRIVATE_FACADES__:"false"}});
try {
 const R=(await vite.ssrLoadModule(es)).default;await R.init();
 const {height}=await vite.ssrLoadModule("/src/land.ts");
 const {prepareUnifiedReturn,mountUnifiedReturnClosed}=await vite.ssrLoadModule("/src/cartography/m02-return-unified-closed.ts");
 const bytes=input.buffer.slice(input.byteOffset,input.byteOffset+input.byteLength);
 await assert.rejects(()=>prepareUnifiedReturn(bytes.slice(0,bytes.byteLength-1),height),/wrong isolated/);
 const source=await prepareUnifiedReturn(bytes,height),world=new R.World({x:0,y:-9.81,z:0}),scene=new Scene();
 const receipt=mountUnifiedReturnClosed(scene,world,source);
 console.log(JSON.stringify({...receipt,cuts:{geometryBoundToWorld:source.cuts.cells,maxY:source.cuts.maxY,applied:false}},null,2));
 assert.equal(receipt.physicalObjects,6441);assert.equal(receipt.heldFixtures.length,22);assert.equal(receipt.seams.length,29);
 assert(receipt.seams.every(q=>q.proved&&q.negativeWhenMissingMate),"physically distinct closed seams must have both native owners");
 assert.equal(receipt.authorized,false);
 if(process.env.WS_RETURN_DENSE==="1"){
   const u=receipt.metres,steps=Math.ceil(u/.173);let samples=0,maxM=0;
   const holds=[];
   for(let i=0;i<=steps;i++){
     const m=i*u/steps,q=receipt.witnessReturningWheels(m);
     samples+=q.samples;maxM=Math.max(q.maxM,maxM);
     if(!q.ready)holds.push({carM:m,...q});
   }
   console.log(JSON.stringify({phase:"first native complete running-head survey; no motion and no cap changes",steps,samples,maxM,holds},null,2));
   assert.equal(holds.length,0,"preserve first unsupported native axle");
 }
 if(process.env.WS_RETURN_SHELL==="1"){
   const {compileFixedRailLane}=await vite.ssrLoadModule("/src/cartography/rail-line.ts");
   const {railFrame}=await vite.ssrLoadModule("/src/cartography/rail-volume.ts");
   const lane=compileFixedRailLane("main",source.compiled.flatMap(q=>q.run.edges),.16,6,0);
   const top=2.56,bottom=.44-.14/2-.018,shape=new R.Cuboid(1.70,(top-bottom)/2,1.145);
   // Identical 2.29m clearance width. All original solid caps remain in
   // world. The diagnostic classifier distinguishes a planned visible
   // cap from a roof/wall/rail that must never be hidden in production.
   const caps=new Set(receipt.heldFixtures),stops=new Map(),obstacles=new Map();
   const steps=Math.ceil(lane.lengthM/.173),pos=f=>new Vector3(0,(top+bottom)/2,0).applyQuaternion(f.q).add(f.p);
   for(let j=0;j<=steps;j++){
     const m=j*lane.lengthM/steps,f=railFrame(lane.at(m));
     world.intersectionsWithShape(pos(f),f.q,shape,c=>{
      const id=receipt.name(c)??"UNOWNED";
      const pool=caps.has(id)?stops:obstacles,q=pool.get(id)??{id,count:0,firstM:m,xyz:f.p.toArray()};
      q.count++;pool.set(id,q);return true;
     });
   }
   console.log(JSON.stringify({phase:"isolated native full-shell overlap classification, no cap removal",steps,
    exactCaps:[...stops.values()],firstUnexpected:[...obstacles.values()].slice(0,12),unexpectedCount:obstacles.size},null,2));
 }
 if(process.env.WS_RETURN_EXACT_FACES==="1"){
   const raw=JSON.parse(input),triangles=new Map(),keys=new Set();
   const head=new Set(["running-head","rail-head","run-head"]);
   const add=(key,sample)=>{const row=triangles.get(key)??[];row.push(sample);triangles.set(key,row);};
   const pin=p=>p.toArray().map(v=>Math.round(v*1e6)).join(",");
   for(const section of raw.sections)for(const m of section.partGroups.flat())if(head.has(m.role)){
     keys.add(m.id);
     const p=i=>new Vector3(...m.positions.slice(i*3,i*3+3));
     for(let t=0;t<m.indices.length;t+=3){
       const [a,b,c]=m.indices.slice(t,t+3).map(p);
       const normal=b.clone().sub(a).cross(c.clone().sub(a)).normalize();
       // Source orientation differs across generated meshes. Only a broad,
       // near horizontal shared edge is a usable head surface candidate.
       if(Math.abs(normal.y)<.92)continue;
       for(const [u,v,w] of [[a,b,c],[b,c,a],[c,a,b]]){
        if(u.distanceTo(v)<.024||u.distanceTo(v)>.135)continue;
        add([pin(u),pin(v)].sort().join("/"),{u,v,w,id:m.id,source:section.id});
       }
     }
   }
   const frame=process.env.WS_RETURN_EXACT_MASTER?.split(",").map(Number);
   const target=frame?new R.World({x:0,y:-9.81,z:0}):world, authored=new Map();
   if(frame){
     assert(frame.length===3&&frame.every(Number.isInteger));
     for(const m of raw.sections.flatMap(q=>q.partGroups.flat()))if(keys.has(m.id)){
       const pts=Float32Array.from(m.positions).map((v,n)=>v-frame[n%3]);
       const c=target.createCollider(R.ColliderDesc.trimesh(pts,Uint32Array.from(m.indices),process.env.WS_RETURN_EXACT_FLAGS==="raw"?undefined:R.TriMeshFlags.FIX_INTERNAL_EDGES).setTranslation(...frame));
       authored.set(c.handle,m.id);
     }
     target.updateSceneQueries();
   }
   let calls=0,probes=0,skipped=0;const holds=new Map(),facesByPair=new Map(),sourcePairs=new Map(),down={x:0,y:-1,z:0};
   const hit=(p,allow)=>{calls++;return target.castRayAndGetNormal(new R.Ray({x:p.x,y:p.y+.174,z:p.z},down),.24,true,undefined,undefined,undefined,undefined,c=>allow.includes(frame?authored.get(c.handle):receipt.name(c)));};
   for(const rows of triangles.values()){
     const unique=new Map(rows.map(r=>[r.id,r]));
     if(unique.size!==2)continue;
     const [a,b]=[...unique.values()],both=[a.id,b.id];
     const q=a.u.clone().lerp(a.v,.5),edge=a.v.clone().sub(a.u);edge.y=0;edge.normalize();
     const toward=w=>{const n=w.clone().sub(q);n.y=0;return n.addScaledVector(edge,-n.dot(edge)).normalize();};
     const A=toward(a.w),B=toward(b.w);
     if(A.dot(B)>-.99){skipped++;continue;}
     // Top vs duplicate underside faces: each owner must independently
     // witness its own undisturbed surface 2 mm from the nominal edge.
     const posA=hit(q.clone().addScaledVector(A,.002),[a.id]),posB=hit(q.clone().addScaledVector(B,.002),[b.id]);
     if(!posA||!posB||posA.normal.y<.92||posB.normal.y<.92||Math.abs(posA.timeOfImpact-.174)>.003||Math.abs(posB.timeOfImpact-.174)>.003){skipped++;continue;}
     const pair=[a.source,b.source].sort().join("|");sourcePairs.set(pair,(sourcePairs.get(pair)??0)+1);probes++;
     for(const f of [.30,.4,.5,.6,.7])for(const d of [-.002,-.00003,-.000003,0,.000003,.00003,.002]){
       const p=a.u.clone().lerp(a.v,f).addScaledVector(A,d);
       const r=hit(p,both);
       if(!r||r.normal.y<.92||Math.abs(r.timeOfImpact-.174)>.024){
         const key=both.join("|"),old=holds.get(key)??{owner:both,source:pair,count:0,first:{p:p.toArray(),f,d,result:r?"wrong surface":"no hit"}};
         old.count++;holds.set(key,old);facesByPair.set(key,{q,A,both});
       }
     }
   }
   const wheelResiduals=[];
   if(frame&&holds.size){
     const {compileFixedRailLane}=await vite.ssrLoadModule("/src/cartography/rail-line.ts");
     const {railFrame}=await vite.ssrLoadModule("/src/cartography/rail-volume.ts");
     const lane=compileFixedRailLane("main",source.compiled.flatMap(q=>q.run.edges),.16,6,0);
     const phase=(m,side)=>{const f=railFrame(lane.at(m));return f.p.clone().addScaledVector(f.right,side);};
     const path=Array.from({length:Math.ceil(lane.lengthM/.1)+1},(_,i)=>Math.min(lane.lengthM,i*.1)).flatMap(m=>[-.53,.53].map(side=>({m,side,p:phase(m,side)})));
     for(const [key,f] of facesByPair){
       const nearest=path.reduce((a,b)=>a.p.distanceToSquared(f.q)<b.p.distanceToSquared(f.q)?a:b);
       const signed=m=>phase(m,nearest.side).sub(f.q).dot(f.A);
       let a=Math.max(nearest.m-.17,0),b=Math.min(nearest.m+.17,lane.lengthM);
       if(signed(a)*signed(b)>0){wheelResiduals.push({owner:f.both,found:false});continue;}
       for(let i=0;i<44;i++){const mid=(a+b)/2;if(signed(a)*signed(mid)<=0)b=mid;else a=mid;}
       const m=(a+b)/2,l=phase(m,nearest.side),lat=l.distanceTo(f.q.clone().setY(l.y));
       let missing=0,exact=false,first=null;
       for(let i=-500;i<=500;i++){
          const t=m+i*.0000001,p=phase(t,nearest.side);
          calls++;
          const r=target.castRayAndGetNormal(new R.Ray({x:p.x,y:p.y+.38,z:p.z},down),.29,true,undefined,undefined,undefined,undefined,c=>f.both.includes(authored.get(c.handle)));
          if(!r||r.normal.y<.92||Math.abs(r.timeOfImpact-.174)>.024){missing++;if(i===0)exact=true;first??={m:t,xyz:[p.x,p.y+.38,p.z]};}
       }
       wheelResiduals.push({owner:f.both,found:true,m,side:nearest.side,lat,samples:1001,missing,exact,first});
     }
   }
   console.log(JSON.stringify({phase:"native exact common top-face diagnostic; independent own-side controls",
     frame:frame??"production",nativeHeads:keys.size,calls,topFaces:probes,skipped,sourcePairs:Object.fromEntries(sourcePairs),holds:[...holds.values()],wheelResiduals},null,2));
   if(frame)target.free();
 }
 if(process.env.WS_RETURN_SWEEP==="1"){
   const {compileFixedRailLane}=await vite.ssrLoadModule("/src/cartography/rail-line.ts");
   const {railFrame}=await vite.ssrLoadModule("/src/cartography/rail-volume.ts");
   const lane=compileFixedRailLane("main",source.compiled.flatMap(q=>q.run.edges),.16,6,0);
   const top=2.56,bottom=.352,shape=new R.Cuboid(1.70,(top-bottom)/2,1.145);
   const pos=f=>new Vector3(0,(top+bottom)/2,0).applyQuaternion(f.q).add(f.p);
   const frame=(m,dir)=>{const q=lane.at(m);return railFrame(dir>0?q:{...q,tangent:q.tangent.map(x=>-x),bankRad:-q.bankRad});};
   const caps=new Set(receipt.heldFixtures),authoring=new Set(),hits=new Map();
   // No colliders are removed. A second detached diagnostic read only
   // attributes underlying hits masked by the exact authored fixtures.
   const under=c=>!caps.has(receipt.name(c));
   const stepCount=Math.ceil(lane.lengthM/.145),lookahead=Number(process.env.WS_RETURN_SWEEP_M??1.25),margin=.022;
   assert(Number.isFinite(lookahead)&&lookahead>=1.25&&lookahead<=5);
   let casts=0,capCasts=0,overlapReads=0;
   for(const dir of [-1,1])for(let i=0;i<=stepCount;i++){
      const a=i*lane.lengthM/stepCount,b=Math.min(lane.lengthM,Math.max(0,a+dir*lookahead));
      const count=Math.max(1,Math.ceil(Math.abs(b-a)/.26));
      let at=frame(a,dir);
      for(let k=1;k<=count;k++){
        const m=a+(b-a)*(k-1)/count,n=a+(b-a)*k/count,end=frame(n,dir);
        const u=pos(at),v=pos(end),delta=v.clone().sub(u);
        casts++;
        let hit=world.castShape(u,at.q,delta,shape,margin,1,true);
        if(hit&&caps.has(receipt.name(hit.collider))){
          authoring.add(receipt.name(hit.collider));capCasts++;
          hit=world.castShape(u,at.q,delta,shape,margin,1,true,undefined,undefined,undefined,undefined,under);
        }
        const overlap=hit?null:world.intersectionWithShape(v,end.q,shape,undefined,undefined,undefined,undefined,under);
        if(!hit)overlapReads++;
        if(hit||overlap){
          const id=receipt.name(hit?.collider??overlap)??"UNOWNED",key=JSON.stringify([dir,id]);
          const f=hits.get(key)??{dir,id,count:0,fromMinM:m,fromMaxM:m,first:{m,n,xyz:at.p.toArray(),toi:hit?.time_of_impact??null}};
          f.count++;f.fromMinM=Math.min(f.fromMinM,m);f.fromMaxM=Math.max(f.fromMaxM,m);hits.set(key,f);
        }
        at=end;
      }
   }
   console.log(JSON.stringify({phase:"detached repeated live lookahead geometry, no public grant, terrain/scenery not loaded",laneM:lane.lengthM,lookahead,margin,stepCount,casts,capCasts,overlapReads,
    authoring:[...authoring],physicalWithoutAuthoringMask:[...hits.values()]},null,2));
 }
 world.free();
} finally {await vite.close();}
