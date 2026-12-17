/** Static near/far GLB tree triangle comparison to loaded carriage. No engine or visual release claim. */
import assert from "node:assert/strict";
import {readFileSync as read,writeFileSync as write} from "node:fs";
import {createHash} from "node:crypto";
import {dirname,join} from "node:path";
import {createRequire} from "node:module";
import {createServer} from "vite";
import * as T from "three";
import {GLTFLoader} from "three/addons/loaders/GLTFLoader.js";
const [field,web,out]=process.argv.slice(2),sha=b=>createHash("sha256").update(b).digest("hex");
const dir="studio/examples/m02/",input=f=>JSON.parse(read(dir+f+".json")),donor=input("silver-ridge.route"),
 west=input("ridge-west.candidate"),link=input("ridge-link.candidate");
const build=JSON.parse(read(web+".receipt.json")),stock=read(join(web,"scenery.glb"));
assert.equal(link.terrain,sha(read(field)));assert.equal(build.source.world,link.terrain);
assert.equal(build.source.ridgeLink,sha(read(dir+"ridge-link.candidate.json")));
assert.equal(build.source.sceneryDerivative,sha(stock));
const districts=JSON.parse(read(field));
// The non-rendering import chain creates a single radial sprite texture.
globalThis.document={createElement(tag){assert.equal(tag,"canvas");return {getContext(type){
 assert.equal(type,"2d");return {createRadialGradient(){return {addColorStop(){}}},fillRect(){}};
}}}};
globalThis.location={search:"?studio=2"};
globalThis.sessionStorage={getItem:()=>JSON.stringify({districts,id:"creekwind",start:districts.find(d=>d.id==="creekwind").start})};
const es=join(dirname(createRequire(import.meta.url).resolve("@dimforge/rapier3d-compat")),"rapier.es.js");
const v=await createServer({configFile:false,logLevel:"error",resolve:{alias:{"@dimforge/rapier3d-compat":es}},
 server:{middlewareMode:true,watch:null,hmr:false},optimizeDeps:{noDiscovery:true,include:[]},
 define:{__WS_PRIVATE_CREEK__:"false",__WS_PRIVATE_FACADES__:"false"}});
try{
 const {fitStockCrowns}=await v.ssrLoadModule("/studio/forge/m02-crown-fit.ts");
 const {initPhysics,Physics,step}=await v.ssrLoadModule("/src/physics.ts");await initPhysics();assert.equal(step,1/60);
 const {scenery}=await v.ssrLoadModule("/src/world/scenery.ts"),{blockers}=await v.ssrLoadModule("/src/nature.ts");
 const {compileM02ThroughService}=await v.ssrLoadModule("/src/cartography/m02-through-service.ts");
 const service=await compileM02ThroughService([donor.map,west.map,link.map]);
 const physics=new Physics(),world=physics.world,scene=new T.Scene();
 // No rasterization is done. Keep the original GLB mesh/node transforms;
 // skip only image decoding, not a single proxy.
 const loader=new GLTFLoader();
 loader.register(()=>({name:'KCC_no_images',loadTexture:()=>Promise.resolve(new T.Texture())}));
 const glb=await loader.parseAsync(stock.buffer.slice(stock.byteOffset,stock.byteOffset+stock.length),"");
 scenery(scene,physics,glb.scene);assert(blockers.length>100);
 const {railFrame}=await v.ssrLoadModule("/src/cartography/rail-volume.ts");
 const lane=service.line.routes.main,V=T.Vector3,box=(a,b)=>new T.Box3(new V(...a),new V(...b));
 const shell=box([-1.7,.352,-1.145],[1.7,2.56,1.145]),center=box([-.68,.96,-.42],[.62,2.56,.42]);
 const start=link.oldM-2,end=link.oldM+link.stop.sM;
 const pts=Array.from({length:1+Math.ceil((end-start)/.10)},(_,i)=>{const s=Math.min(end,start+i*.10),f=railFrame(lane.at(s));return {s,f}});
 assert(pts.at(-1).s===end&&pts.every((v,i)=>!i||v.s>pts[i-1].s));
 const plots=JSON.parse(read("src/world/plots.json")).plants;
 const configPath="studio/examples/m02/ridge-link-canopy.candidate.json",recipe=JSON.parse(read(configPath));
 const verified={terrain:sha(read(field)),stock:sha(stock),owner:build.source.ridgeLink,plots:sha(read("src/world/plots.json"))};
 const before=JSON.parse(read("checks/m02/ridge-link-canopy-hold.json"));
 assert.equal(before.stock,sha(stock));assert.equal(before.terrain,link.terrain);
 const findIndex=([x,,z])=>plots.findIndex(([a,b])=>Math.hypot(x-a,z-b)<.0001);
 const groups=new Map(before.reports.map(({origin})=>[findIndex(origin),[]]));
 assert(!groups.has(-1)&&groups.size===5);

 const tri=new T.Triangle();
 const mat4=()=>new T.Matrix4();
 scene.updateMatrixWorld(true);
 for(const part of scene.children)if(part.isInstancedMesh&&/^cc0\/(CommonTree|Pine)/.test(part.name)){
    const geo=part.geometry,attr=geo.getAttribute("position"),idx=geo.index;
    geo.computeBoundingSphere();geo.computeBoundingBox();
    for(let i=0;i<part.count;i++){
       const mat=mat4();part.getMatrixAt(i,mat);
       mat.premultiply(part.matrixWorld);
       const origin=new V().setFromMatrixPosition(mat),plot=findIndex(origin.toArray());
       if(!groups.has(plot))continue;
       const leaf=/Leaves/.test(part.material.name),wind=leaf?.018*Math.max(0,geo.boundingBox.max.y)*Math.hypot(1,.31)*mat.getMaxScaleOnAxis():0;
       const rootRadius=geo.boundingSphere.center.length()+geo.boundingSphere.radius;
       const radius=rootRadius*mat.getMaxScaleOnAxis()+wind+3.5;
       const near=pts.filter(({f})=>f.p.distanceTo(origin)<=radius).sort((a,b)=>a.f.p.distanceToSquared(origin)-b.f.p.distanceToSquared(origin));
       assert(near.length>0);
       const vertices=Array.from({length:attr.count},(_,k)=>new V().fromBufferAttribute(attr,k));
       const temp=vertices.map(()=>new V()),index=idx?.array??vertices.map((_,k)=>k);
       const bucket=groups.get(plot);
       bucket.push({part,name:part.name,leaf,material:part.material.name,i,origin,wind,near,mat,index,vertices,temp});
    }
 }
 const trackSupport=(obj,recipe=null)=>{
   const {vertices,index,temp,wind}=obj;
   const m=recipe??obj.mat;
   const loose=shell.clone().expandByScalar(wind+.08);
   const result={mesh:obj.name.split("/")[1],material:obj.material,tested:0,body:[],shell:[],guard:[]};
   const a=new V(),r=new T.Matrix4();
   for(const {s,f} of obj.near){
     r.makeRotationFromQuaternion(f.q.clone().invert());
     r.setPosition(a.copy(f.p).negate().applyMatrix4(r));
     r.multiply(m);
     const bound=new T.Box3();
     for(let k=0;k<temp.length;k++)bound.expandByPoint(temp[k].copy(vertices[k]).applyMatrix4(r));
     result.tested++;
     if(!bound.intersectsBox(loose))continue;
     let present=false,contact=false,body=false;
     for(let k=0;k<index.length;k+=3){
        tri.a=temp[index[k]];tri.b=temp[index[k+1]];tri.c=temp[index[k+2]];
        if((tri.a.x>loose.max.x&&tri.b.x>loose.max.x&&tri.c.x>loose.max.x)||
           (tri.a.x<loose.min.x&&tri.b.x<loose.min.x&&tri.c.x<loose.min.x)||
           (tri.a.y>loose.max.y&&tri.b.y>loose.max.y&&tri.c.y>loose.max.y)||
           (tri.a.y<loose.min.y&&tri.b.y<loose.min.y&&tri.c.y<loose.min.y)||
           (tri.a.z>loose.max.z&&tri.b.z>loose.max.z&&tri.c.z>loose.max.z)||
           (tri.a.z<loose.min.z&&tri.b.z<loose.min.z&&tri.c.z<loose.min.z))continue;
        if(!loose.intersectsTriangle(tri))continue;
        present=true;
        if(shell.intersectsTriangle(tri))contact=true;
        if(center.intersectsTriangle(tri)){body=true;break}
     }
     if(present)result.guard.push(s);if(contact)result.shell.push(s);if(body)result.body.push(s);
   }
   for(const k of ["body","shell","guard"]){
      const a=result[k];result[k]={count:a.length,extent:a.length?[Math.min(...a),Math.max(...a)]:null};
   }
   return result;
 };
 const connections=(parts,recipe)=>{
   const totals=[];
   for(const leaf of parts.filter(q=>q.leaf)){
     const bark=parts.find(x=>!x.leaf&&x.name===leaf.name);
     assert(bark);
     // Work in tree-local coordinates. Both layers have identical yaw.
     const nodes=[],parent=[],weld=new Map();
     const find=i=>parent[i]===i?i:(parent[i]=find(parent[i]));
     const union=(i,j)=>{i=find(i);j=find(j);if(i!==j)parent[Math.max(i,j)]=Math.min(i,j)};
     const append=item=>{
        const pose=recipe?(item.name.split("/")[1]===recipe.kind?recipe.near:recipe.far??recipe.near):null;
        const coords=item.vertices.map(v=>item.leaf&&pose?v.clone().multiply(new V(...pose.foliageXYZ)):v);
        for(let i=0;i<item.index.length;i+=3){
           const ids=[item.index[i],item.index[i+1],item.index[i+2]],t=ids.map(j=>coords[j]),id=nodes.length;
           const bb=new T.Box3().setFromPoints(t);
           nodes.push({id,bb,t,leaf:item.leaf});parent.push(id);
           for(const p of t){
              const key=p.toArray().map(k=>Math.round(k*100000)).join('/');
              if(weld.has(key))union(weld.get(key),id);else weld.set(key,id);
           }
        }
     };
     append(bark);append(leaf);
     const base=nodes.filter(v=>!v.leaf).sort((a,b)=>a.bb.min.y-b.bb.min.y)[0].id;
     const ray=new T.Ray(),x=new V();
     const crosses=(a,b)=>{
        for(let i=0;i<3;i++){
           ray.origin.copy(a[i]);ray.direction.subVectors(a[(i+1)%3],a[i]);
           const far=ray.direction.lengthSq();if(far<1e-14)continue;
           ray.direction.normalize();
           if(ray.intersectTriangle(b[0],b[1],b[2],false,x)&&x.distanceToSquared(ray.origin)<=far+1e-9)return true;
        }
        return false;
     };
     const sweep=nodes.slice().sort((a,b)=>a.bb.min.y-b.bb.min.y);
     for(let i=0;i<sweep.length;i++){
       const a=sweep[i];
       for(let j=i+1;j<sweep.length&&sweep[j].bb.min.y<=a.bb.max.y;j++){
          const b=sweep[j];if(!a.bb.intersectsBox(b.bb)||find(a.id)===find(b.id))continue;
          if(crosses(a.t,b.t)||crosses(b.t,a.t))union(a.id,b.id);
       }
     }
     const foliage=nodes.filter(t=>t.leaf),outside=foliage.filter(t=>find(t.id)!==find(base));
     totals.push({type:leaf.name.split('/')[1],triangles:foliage.length,outside:outside.length,
        looseIds:outside.map(n=>n.id),islands:new Set(outside.map(t=>find(t.id))).size,attached:foliage.length-outside.length});
   }
   return totals;
 };
 const totals=()=>{
   let batches=0,triangles=0,matrices=0,bytes=0;
   const roots=[],entries=[],materials=new Set(),geometries=new Set();
   for(const a of scene.children)if(a.isInstancedMesh&&/^cc0\/(CommonTree|Pine)/.test(a.name)){
      batches++;matrices+=a.count;bytes+=a.instanceMatrix.array.byteLength;
      materials.add(a.material);geometries.add(a.geometry);
      triangles+=(a.geometry.index?.count??a.geometry.attributes.position.count)*a.count/3;
      for(let i=0;i<a.count;i++){
         const matrix=Array.from(a.instanceMatrix.array.subarray(i*16,i*16+16));
         entries.push(matrix);roots.push(matrix.slice(12,15));
      }
   }
   return {batches,triangles,matrices,bytes,materials:materials.size,geometries:geometries.size,
     positions:sha(JSON.stringify(roots)),blockers:sha(JSON.stringify(blockers)),transforms:sha(JSON.stringify(entries)),entries};
 };
 const baseline=totals(),summary=[];let fineHold=null;
 assert(baseline.batches>5&&baseline.matrices>100);
 const fit=cfg=>fitStockCrowns(scene,cfg,verified,plots);
 assert.throws(()=>fit({...recipe,source:{...recipe.source,owner:"a".repeat(64)}}),/fingerprint/);
 const bad=structuredClone(recipe);bad.rows[0].near.foliageXYZ[0]=.01;
 assert.throws(()=>fit(bad),/invalid shape/);
 const stale=structuredClone(recipe);stale.rows[0].rootM[1]+=.12;
 assert.throws(()=>fit(stale),/unexpected transform/);
 const absent=groups.get(15)[0].part,initialName=absent.name;
 absent.name="removed";assert.throws(()=>fit(recipe),/incomplete tree/);absent.name=initialName;
 assert.deepEqual(totals(),baseline);
 const trial=fit(recipe);assert.equal(trial.matrices,20);
 const changed=totals(),sameExceptLeaves=({entries,transforms,...rest})=>rest;
 assert.deepEqual(sameExceptLeaves(changed),sameExceptLeaves(baseline));
 assert.equal(changed.entries.filter((m,i)=>m.some((q,k)=>q!==baseline.entries[i][k])).length,20);
 assert.throws(()=>fit(recipe),/unexpected transform/);assert.deepEqual(totals(),changed);
 const reject=structuredClone(recipe.rows.find(r=>r.plot===51));delete reject.far;reject.near.foliageXYZ[1]=1;
 const rejectAttachments=connections(groups.get(51),reject);
 const reduced=({looseIds,...rest})=>rest;
 const fineStart=Math.max(0,link.oldM-20),fineN=Math.ceil((end-fineStart)/.04);
 const fine=Array.from({length:fineN+1},(_,i)=>{const s=fineStart+(end-fineStart)*i/fineN;return {s,f:railFrame(lane.at(s))}});
 assert(Math.abs(fine.at(-1).s-end)<1e-6&&fine.every((r,i)=>!i||r.s>fine[i-1].s));
 for(const [idx,parts] of groups){
   assert.equal(parts.length,4);
   const target=recipe.rows.find(r=>r.plot===idx);assert(target);
   const validate=connections(parts,target),prior=connections(parts,null);
   for(const [i,c] of validate.entries()){
      assert(c.looseIds.every(n=>prior[i].looseIds.includes(n)),"newly disconnected leaf triangle");
      assert(c.islands<=prior[i].islands,"newly disconnected leaf group");
   }
   if(idx===51)assert(rejectAttachments.every((p,i)=>p.islands>prior[i].islands));
   const old=parts.map(p=>trackSupport(p)),adjusted=[];
   for(const [k,item] of parts.entries()){
      const {name,i,origin,part,wind}=item,actual=mat4();
      const prev=before.reports.find(t=>t.name===name&&t.i===i&&t.material===item.material);
      assert.equal(old[k].shell.count,prev?.hit??0);assert.equal(old[k].body.count,prev?.body??0);
      part.getMatrixAt(i,actual);actual.premultiply(part.matrixWorld);
      assert(new V().setFromMatrixPosition(actual).equals(origin));
      const geo=part.geometry;
      const radius=(geo.boundingSphere.center.length()+geo.boundingSphere.radius)*actual.getMaxScaleOnAxis()+wind+.08+3.5;
      item.near=fine.filter(({f})=>f.p.distanceTo(origin)<=radius);
      if(idx===51&&name.startsWith("cc0/Pine_5/")&&item.leaf){
         // Coarse .10 m stationing had missed this single wind-reserve
         // strike. Keep that rejected variant as a .04 m negative.
         const coarse=actual.clone().scale(new V(.95/target.far.foliageXYZ[0],1,1));
         fineHold=trackSupport(item,coarse);
         assert(fineHold.guard.count>0&&fineHold.shell.count===0);
      }
      const row=trackSupport(item,actual);assert(row.tested>1&&row.guard.count===0,JSON.stringify({idx,row}));
      adjusted.push(row);
   }
   summary.push({idx,old,adjusted,componentsBefore:prior.map(reduced),componentsAfter:validate.map(reduced)});
 }
 trial.restore();assert.deepEqual(totals(),baseline);
 const result={scope:"L1 only. Existing tree batches. No live C change; no screenshot or performance claim.",
   schema:recipe.schema,source:verified,fixture:sha(read(new URL(import.meta.url))),
   forge:sha(read("studio/forge/m02-crown-fit.ts")),recipe:sha(read(configPath)),previous:sha(read("checks/m02/ridge-link-canopy-hold.json")),
   visual:"HOLD actual LOD transition, view and weather NOT RUN",android:"NOT RUN",release:"HOLD",
   range:[fineStart,end],maxStepM:.04,samples:fine.length,wind:"Static triangle SAT expanded by per-mesh upper sway bound plus .080 m. Not a dynamic GPU trace.",
   original:sameExceptLeaves(baseline),changed:sameExceptLeaves(changed),oldMatrices:baseline.transforms,
   updatedMatrices:changed.transforms,changedSlots:trial.matrices,restored:totals().transforms,summary,
   negatives:["stale route","wrong elevation","excessive compression","missing part","double apply","separated branch islands"],
   rejected51:rejectAttachments.map(reduced),rejectedFarReserve:fineHold,status:"PASS scoped geometry and rollback; no new detached clusters, not an art pass"};
 console.log(JSON.stringify({summary:summary.map(t=>[t.idx,t.componentsAfter.map(p=>p.islands)]),stats:result.original,samples:fine.length}));
 write(out,JSON.stringify(result,null,2)+"\n");
 world.free();
}finally{await v.close();}
