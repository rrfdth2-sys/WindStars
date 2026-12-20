import assert from "node:assert/strict";
import {readFileSync as read} from "node:fs";
import {createHash} from "node:crypto";
import {createServer} from "vite";
import {createRequire} from "node:module";
import {dirname,join} from "node:path";
import {Scene,Vector3,Quaternion} from "three";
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
 assert.equal(receipt.physicalObjects,source.welded?6439:6441);assert.equal(receipt.heldFixtures.length,22);assert.equal(receipt.seams.length,29);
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
 if(source.welded){
   const centers=[19.22564735864496,77.81783657446256,227.8408947830677],misses=[];
   let cases=0;
   for(const m of centers)for(const axle of [-.78,.78])for(let i=-500;i<=500;i++){
      const q=receipt.witnessReturningWheels(receipt.metres-(m+i*1e-7)-axle);cases++;
      if(!q.ready)misses.push(q);
   }
   console.log(JSON.stringify({phase:"production native strict welded and nominal two-owner actual axle phases",cases,count:misses.length,first:misses.slice(0,4)},null,2));
   assert.equal(misses.length,0);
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
   const raw=JSON.parse(input),triangles=new Map(),keys=new Set(),headById=new Map();
   const head=new Set(["running-head","rail-head","run-head"]);
   const add=(key,sample)=>{const row=triangles.get(key)??[];row.push(sample);triangles.set(key,row);};
   const pin=p=>p.toArray().map(v=>Math.round(v*1e6)).join(",");
   for(const section of raw.sections)for(const m of section.partGroups.flat())if(head.has(m.role)){
     keys.add(m.id);headById.set(m.id,m);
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
   const actualOwners=frame?authored:new Map();
   if(!frame)world.forEachCollider(c=>{const id=receipt.name(c);if(id)actualOwners.set(c.handle,id);});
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
   let fallbackCalls=0,fallbackWallMs=0;
   if((frame||process.env.WS_RETURN_REAL_WHEEL==="1")&&holds.size){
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
       let missing=0,exact=false,first=null,corroborated=0,wheelRejected=0,negativeFalse=0;
       const cylinder=new R.Cylinder(.0655,.16);
       const uprightToAxle=new Quaternion().setFromAxisAngle(new Vector3(1,0,0),Math.PI/2);
       // Proof only: observe the unmodified native head and exact wheel
       // footprint against each owner separately. No world edits or ray relaxation.
       const footprint=(reading,t,ids=f.both,activeWorld=target,lookup=actualOwners)=>{
          const ownOnly=id=>c=>lookup.get(c.handle)===id;
          if(ids.length!==2||ids.join("|")!==f.both.join("|"))return false;
          const wheelFrame=railFrame(lane.at(t));
          const center=reading.clone().addScaledVector(wheelFrame.u,.38+.16);
          const q=wheelFrame.q.clone().multiply(uprightToAxle);
          const u=[f.A,f.A.clone().negate()];
          return ids.every((id,i)=>{
            const p=reading.clone().addScaledVector(u[i],.002);
            const verified=activeWorld.castRayAndGetNormal(new R.Ray({x:p.x,y:p.y+.38,z:p.z},down),.29,true,undefined,undefined,undefined,undefined,ownOnly(id));
            if(!verified||verified.normal.y<.92||Math.abs(verified.timeOfImpact-.174)>.024)return false;
            const hit=activeWorld.castShape(center,q,down,cylinder,0,.29,true,undefined,undefined,undefined,undefined,ownOnly(id));
            return !!hit&&hit.normal1.y>=.92&&Math.abs(hit.time_of_impact-.174)<=.024;
          });
       };
       for(let i=-500;i<=500;i++){
          const t=m+i*.0000001,p=phase(t,nearest.side);
          calls++;
          const r=target.castRayAndGetNormal(new R.Ray({x:p.x,y:p.y+.38,z:p.z},down),.29,true,undefined,undefined,undefined,undefined,c=>f.both.includes(actualOwners.get(c.handle)));
          if(!r||r.normal.y<.92||Math.abs(r.timeOfImpact-.174)>.024){
            missing++;if(i===0)exact=true;first??={m:t,xyz:[p.x,p.y+.38,p.z]};
            const start=performance.now(),supported=footprint(p,t);fallbackWallMs+=performance.now()-start;fallbackCalls++;
            if(supported){corroborated++;if(footprint(p,t,f.both.slice(0,1))||footprint(p,t,f.both.slice(1))||footprint(p,t,[f.both[0],"invalid"]))negativeFalse++;}
            else wheelRejected++;
          }
       }
       const physicalNegatives=[];
       if(first){
         const t=first.m,p=phase(t,nearest.side);
         function fixture(kind){
           const W=new R.World({x:0,y:-9.81,z:0}), own=new Map();
           try{
             f.both.forEach((id,i)=>{
                if((kind==="remove-left"&&i===0)||(kind==="remove-right"&&i===1))return;
                const r=headById.get(id),move=kind==="displace-real-right"&&i===1;
                const worldVertices=Float32Array.from(r.positions),baseFrame=frame??source.refs.get(id)??[0,1,2].map(j=>worldVertices.reduce((x,y,k)=>k%3===j?x+y/(worldVertices.length/3):x,0));
                const pts=worldVertices.map((v,j)=>v-baseFrame[j%3]);
                const origin=baseFrame.slice();if(move)origin[1]+=.035;
                if(kind==="lateral-gap"&&i===1){origin[0]-=f.A.x*.025;origin[2]-=f.A.z*.025;}
                const c=W.createCollider(R.ColliderDesc.trimesh(pts,Uint32Array.from(r.indices),R.TriMeshFlags.FIX_INTERNAL_EDGES).setTranslation(...origin));
                own.set(c.handle,kind==="wrong-id"&&i===1?"m02.unknown.guardrail":id);
             });
             W.updateSceneQueries();
             if(kind==="complete"&&process.env.WS_RETURN_DEBUG_WHEEL==="1"){
               const F=railFrame(lane.at(t)),center=p.clone().addScaledVector(F.u,.38+.16),q=F.q.clone().multiply(uprightToAxle);
               const details=f.both.map((id,i)=>{
                 const at=p.clone().addScaledVector(f.A,i===0?.002:-.002);
                 const filter=c=>own.get(c.handle)===id;
                 const ray=W.castRayAndGetNormal(new R.Ray({x:at.x,y:at.y+.38,z:at.z},down),.29,true,undefined,undefined,undefined,undefined,filter);
                 const cast=W.castShape(center,q,down,cylinder,0,.29,true,undefined,undefined,undefined,undefined,filter);
                 let owner=null;W.forEachCollider(c=>{if(filter(c))owner=c;});
                 const atContact=cast&&owner?[0,.0001,.00025,.0005,.001].map(delta=>{
                    const shifted=center.clone();shifted.y-=cast.time_of_impact+delta;
                    const z=owner.contactShape(cylinder,shifted,q,0);
                    return {delta,contact:z?{d:z.distance,n:z.normal1,p:z.point1}:null};
                 }):[];
                 return {id,ray:ray?{toi:ray.timeOfImpact,normal:ray.normal}:null,cast:cast?{toi:cast.time_of_impact,normal1:cast.normal1,normal2:cast.normal2}:null,atContact};
               });
               process.stderr.write(JSON.stringify({debug:first,sameActualPose:details})+"\n");
             }
             return footprint(p,t,f.both,W,own);
           }finally{W.free();}
         }
         for(const kind of ["complete","remove-left","remove-right","displace-real-right","lateral-gap","wrong-id"]){
           const allowed=fixture(kind);physicalNegatives.push({kind,allowed});if(kind!=="complete")assert.equal(allowed,false);
         }
       }
       wheelResiduals.push({owner:f.both,found:true,m,side:nearest.side,lat,samples:1001,missing,exact,first,corroborated,wheelRejected,negativeFalse,physicalNegatives});
     }
   }
   console.log(JSON.stringify({phase:"native exact common top-face diagnostic; independent own-side controls",
     frame:frame??"production",nativeHeads:keys.size,calls,topFaces:probes,skipped,sourcePairs:Object.fromEntries(sourcePairs),holds:[...holds.values()],wheelResiduals,fallbackCalls,fallbackWallMs},null,2));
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
   // Separate detached comparison only: retain every part and owner but
   // rebuild running heads in the proposed coherent frame, never other solids.
   const candidateFrame=process.env.WS_RETURN_COMMON_SWEEP_FRAME?.split(",").map(Number);
   const replacementNames=new Map(),steelByName=new Map();
   let alternateJoints=null,alternateWheel=null;
   if(candidateFrame){
      assert(candidateFrame.length===3&&candidateFrame.every(Number.isInteger));
      const raw=JSON.parse(input),steel=new Map(raw.sections.flatMap(q=>q.partGroups.flat()).filter(p=>/^(rail-head|running-head|run-head)$/.test(p.role)).map(p=>[p.id,p]));
      const remove=[];world.forEachCollider(c=>{if(steel.has(receipt.name(c)))remove.push(c);});
      assert.equal(remove.length,steel.size);for(const c of remove)world.removeCollider(c,false);
      for(const p of steel.values()){
         const local=Float32Array.from(p.positions).map((v,j)=>v-candidateFrame[j%3]);
         const c=world.createCollider(R.ColliderDesc.trimesh(local,Uint32Array.from(p.indices),R.TriMeshFlags.FIX_INTERNAL_EDGES).setTranslation(...candidateFrame));
         replacementNames.set(c.handle,p.id);steelByName.set(p.id,c);
      }
      world.updateSceneQueries();
      const {auditReturnRunningHeads}=await vite.ssrLoadModule("/src/cartography/m02-return-seam.ts");
      alternateJoints=source.fits.map((f,i)=>{
        const [a,b]=source.compiled.slice(i,i+2), before=a.heads.map(id=>steelByName.get(id)),after=b.heads.map(id=>steelByName.get(id));
        const positive=auditReturnRunningHeads(world,f,{before,after});
        return {source:[a.owner,b.owner],...positive,
          missingBefore:!auditReturnRunningHeads(world,f,{before:[],after}).proved,
          missingAfter:!auditReturnRunningHeads(world,f,{before,after:[]}).proved};
      });
      assert(alternateJoints.every(q=>q.proved&&q.missingBefore&&q.missingAfter));
      const readTrack=(m,side)=>{
        const f=railFrame(lane.at(m)),p=f.p.clone().addScaledVector(f.right,side);p.y+=.38;
        const q=world.castRayAndGetNormal(new R.Ray(p,{x:0,y:-1,z:0}),.29,true,undefined,undefined,undefined,undefined,c=>replacementNames.has(c.handle));
        return q?{ready:q.normal.y>=.92&&Math.abs(q.timeOfImpact-.174)<=.024,errorM:Math.abs(q.timeOfImpact-.174)}:{ready:false,errorM:0};
      };
      let samples=0,errorM=0;const misses=[],ticks=Math.ceil(lane.lengthM/.173);
      const scan=m=>{for(const side of [-.53,.53]){const r=readTrack(m,side);samples++;errorM=Math.max(errorM,r.errorM);if(!r.ready)misses.push({m,side});}};
      for(let i=0;i<=ticks;i++)scan(i*lane.lengthM/ticks);
      // These are newly sampled exact cross-section boundaries, report
      // raw ray misses without letting a corroborated micro-phase hide them.
      let m=0;
      for(const f of source.fits){m+=f.before.lengthM;for(const dx of [-.002,-.00003,-.000003,0,.000003,.00003,.002])scan(m+dx);}
      alternateWheel={samples,errorM,misses};
   }
   const sourceName=c=>replacementNames.get(c.handle)??receipt.name(c);
   // No colliders are removed. A second detached diagnostic read only
   // attributes underlying hits masked by the exact authored fixtures.
   const under=c=>!caps.has(sourceName(c));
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
        if(hit&&caps.has(sourceName(hit.collider))){
          authoring.add(sourceName(hit.collider));capCasts++;
          hit=world.castShape(u,at.q,delta,shape,margin,1,true,undefined,undefined,undefined,undefined,under);
        }
        const overlap=hit?null:world.intersectionWithShape(v,end.q,shape,undefined,undefined,undefined,undefined,under);
        if(!hit)overlapReads++;
        if(hit||overlap){
          const id=sourceName(hit?.collider??overlap)??"UNOWNED",key=JSON.stringify([dir,id]);
          const f=hits.get(key)??{dir,id,count:0,fromMinM:m,fromMaxM:m,first:{m,n,xyz:at.p.toArray(),toi:hit?.time_of_impact??null}};
          f.count++;f.fromMinM=Math.min(f.fromMinM,m);f.fromMaxM=Math.max(f.fromMaxM,m);hits.set(key,f);
        }
        at=end;
      }
   }
   console.log(JSON.stringify({phase:"detached repeated live lookahead geometry, no public grant, terrain/scenery not loaded",candidateFrame:candidateFrame??null,laneM:lane.lengthM,lookahead,margin,stepCount,casts,capCasts,overlapReads,
    authoring:[...authoring],alternateJoints,alternateWheel,physicalWithoutAuthoringMask:[...hits.values()]},null,2));
 }
 world.free();
} finally {await vite.close();}
