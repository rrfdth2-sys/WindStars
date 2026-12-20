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
 old=input("silver-ridge.earthwork"),west=input("ridge-west.candidate"),link=input("ridge-link.candidate");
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
 const R=(await v.ssrLoadModule(es)).default;
 const {initPhysics,Physics,step}=await v.ssrLoadModule("/src/physics.ts");await initPhysics();assert.equal(step,1/60);
 const {scenery}=await v.ssrLoadModule("/src/world/scenery.ts"),{blockers}=await v.ssrLoadModule("/src/nature.ts");
 const {mountM02Earthwork}=await v.ssrLoadModule("/src/cartography/m02-earthwork-mount.ts");
 const {compileM02ThroughService}=await v.ssrLoadModule("/src/cartography/m02-through-service.ts");
 const {mountRailTrack}=await v.ssrLoadModule("/src/cartography/rail-fixed-track.ts");
 const {mountMeasuredRunningHeads}=await v.ssrLoadModule("/src/cartography/m02-measured-heads.ts");
 const {mountOuterLimit,mountSpreadReturns}=await v.ssrLoadModule("/src/cartography/m02-spread-install.ts");
 const service=await compileM02ThroughService([donor.map,west.map,link.map]);
 const physics=new Physics(),world=physics.world,scene=new T.Scene(),parts=[];
 // No rasterization is done. Keep the original GLB mesh/node transforms;
 // skip only image decoding, not a single proxy.
 const loader=new GLTFLoader();
 loader.register(()=>({name:'KCC_no_images',loadTexture:()=>Promise.resolve(new T.Texture())}));
 const glb=await loader.parseAsync(stock.buffer.slice(stock.byteOffset,stock.byteOffset+stock.length),"");
 const lod=scenery(scene,physics,glb.scene);assert(blockers.length>100);
 const {railFrame}=await v.ssrLoadModule("/src/cartography/rail-volume.ts");
 const lane=service.line.routes.main,V=T.Vector3,box=(a,b)=>new T.Box3(new V(...a),new V(...b));
 const shell=box([-1.7,.352,-1.145],[1.7,2.56,1.145]),center=box([-.68,.96,-.42],[.62,2.56,.42]);
 const start=link.oldM-2,end=link.oldM+link.stop.sM;
 const pts=Array.from({length:1+Math.ceil((end-start)/.10)},(_,i)=>{const s=Math.min(end,start+i*.10),f=railFrame(lane.at(s));return {s,f}});
 assert(pts.at(-1).s===end&&pts.every((v,i)=>!i||v.s>pts[i-1].s));
 const reports=[],candidates=[];
 scene.updateMatrixWorld(true);
 for(const part of scene.children)if(part.isInstancedMesh&&/^cc0\/(CommonTree|Pine)/.test(part.name)){
    const geo=part.geometry,attr=geo.getAttribute("position"),idx=geo.index;
    geo.computeBoundingSphere();geo.computeBoundingBox();
    for(let i=0;i<part.count;i++){
       const mat=new T.Matrix4();part.getMatrixAt(i,mat);
       mat.premultiply(part.matrixWorld);
       const origin=new V().setFromMatrixPosition(mat);
       const wind=/Leaves/.test(part.material.name)?.018*Math.max(0,geo.boundingBox.max.y)*Math.hypot(1,.31)*mat.getMaxScaleOnAxis():0;
       const sphere=geo.boundingSphere.clone().applyMatrix4(mat);sphere.radius+=wind+3.5;
       const near=pts.filter(({f})=>sphere.containsPoint(f.p));if(!near.length)continue;
       const vertices=Array.from({length:attr.count},(_,k)=>new V().fromBufferAttribute(attr,k).applyMatrix4(mat));
       const tri=new T.Triangle(),t=vertices.map(()=>new V());
       const loose=shell.clone().expandByScalar(wind);
       const check={name:part.name,material:part.material.name,i,origin:origin.toArray(),wind,near:near.length,hit:0,body:0,potential:0,minD:Infinity};
       for(const {s,f} of near){
          const inv=f.q.clone().invert();let hit=0,tight=0,potential=0;
          for(let k=0;k<t.length;k++)t[k].copy(vertices[k]).sub(f.p).applyQuaternion(inv);
          for(let j=0;j<(idx?.count??t.length);j+=3){
             const q=k=>t[idx?idx.getX(k):k];tri.a=q(j);tri.b=q(j+1);tri.c=q(j+2);
             if(!loose.intersectsTriangle(tri))continue;
             potential++;
             if(shell.intersectsTriangle(tri))hit++;
             if(center.intersectsTriangle(tri))tight++;
          }
          check.minD=Math.min(check.minD,Math.hypot(f.p.x-origin.x,f.p.z-origin.z));
          if(hit){check.hit++;check.first??=s;check.last=s;}
          if(tight)check.body++;
          if(potential)check.potential++;
       }
       if(check.potential)reports.push(check);candidates.push(check);
    }
 }
 assert(candidates.length>10);console.log(JSON.stringify({n:candidates.length,pts:pts.length,hit:reports.length,reports},null,2));
 write(out,JSON.stringify({script:sha(read(new URL(import.meta.url))),stock:sha(stock),terrain:link.terrain,
   n:candidates.length,pts:pts.length,start,end,hit:reports.length,reports,candidates},null,2)+"\n");
 world.free();
}finally{await v.close();}
