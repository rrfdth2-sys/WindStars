import assert from "node:assert/strict";
import { readFileSync, mkdirSync, writeFileSync, existsSync, realpathSync } from "node:fs";
import { resolve, join, relative, sep, isAbsolute } from "node:path";
import { performance } from "node:perf_hooks";
import { createHash } from "node:crypto";
import { NodeIO } from "@gltf-transform/core";
import { MeshoptSimplifier as meshopt } from "meshoptimizer";

const hash=b=>createHash("sha256").update(b).digest("hex");
const [, , stage, destination, ...requested]=process.argv;
if(!stage||!destination||existsSync(destination))throw Error("node tools/e10b-lod.mjs <stage> <NEW candidate folder> [one or more exact IDs]");
for(const key of ["public","src","studio","dist","android","node_modules",".git"]){
 const p=relative(resolve(key),resolve(realpathSync(resolve(destination,"..")),resolve(destination).split(sep).at(-1)));
 if(!isAbsolute(p)&&p!==".."&&!p.startsWith(".."+sep))throw Error("review output must stay outside the game");
}
const source=JSON.parse(readFileSync(join(stage,"index.json"),"utf8"));
assert.equal(source.schema,"windstars.e10b.stage.1");
await meshopt.ready;meshopt.useExperimentalFeatures=true;
const io=new NodeIO();
const begin=performance.now();
const inspected=source.rows.filter(r=>requested.length?requested.includes(r.id):
 r.triangles>=950&&["岩石","植被","家具","装饰"].includes(r.category))
 .sort((a,b)=>b.triangles-a.triangles||(a.id<b.id?-1:1));
assert(inspected.length>0 && (!requested.length||inspected.length===new Set(requested).size),"missing source model");
mkdirSync(destination);
const all=[];
const count=(d)=>d.getRoot().listMeshes().flatMap(m=>m.listPrimitives()).reduce((n,p)=>
 n+(p.getIndices()?.getCount()??p.getAttribute("POSITION")?.getCount()??0)/3,0);
function compact(a, n, remap, width){
 const b=new a.constructor(n);
 assert(Number.isSafeInteger(width)&&width>0);
 for(let i=0;i<remap.length;i++)
  if(remap[i]!==0xffffffff)
   b.set(a.subarray(i*width,i*width+width),remap[i]*width);
 return b;
}
for(const row of inspected){
 const result={id:row.id,sourceTriangles:row.triangles,sourceArtifact:row.preview.sha256,
               classification:"engineering-optimization candidate only",runtimeApproved:false};
 try{
  assert.equal(row.runtimeApproved,false);
  if(!["岩石","植被","家具","装饰"].includes(row.category))
   throw Error("retain exact modular silhouette, walkable/opening or architectural geometry");
  assert.match(row.preview.path,/^models\/[a-f0-9]{24}\.gltf$/);
  const path=join(stage,row.preview.path), raw=readFileSync(path);
  assert.equal(hash(raw),row.preview.sha256);
  const rawJson=JSON.parse(raw);
  for(const x of [...rawJson.buffers,...(rawJson.images??[])]){
   const m=/^\.\.\/objects\/([a-f0-9]{64})\.(bin|png|jpg)$/.exec(x.uri);
   assert(m&&row.artifactObjects.includes(m[1]+"."+m[2]),"unexpected resource reference");
   const file=join(stage,"objects",m[1]+"."+m[2]);
   assert.equal(hash(readFileSync(file)),m[1],"source dependency changed");
  }
  const d=await io.read(path), root=d.getRoot(), buffer=root.listBuffers()[0];
  assert.equal(count(d),row.triangles,"scene uses non-unique meshes; explicit instance validation needed");
  assert.equal(root.listAnimations().length,0);
  assert.equal(root.listSkins().length,0);
  const textureProof=()=>root.listTextures().map(x=>hash(x.getImage())).sort();
  const originalTextures=textureProof();
  let maxError=0, keptAlpha=0, changed=0;
  for(const mesh of root.listMeshes())for(const p of mesh.listPrimitives()){
   const alpha=p.getMaterial()?.getAlphaMode()??"OPAQUE";
   if(alpha!=="OPAQUE"){keptAlpha++;continue;}
   const position=p.getAttribute("POSITION"),xyz=position.getArray(),n=position.getCount();
   const sourceIdx=p.getIndices();
   const ii=sourceIdx?Uint32Array.from(sourceIdx.getArray()):Uint32Array.from({length:n},(_,i)=>i);
   if(!(xyz instanceof Float32Array)||ii.length<450||p.getMode()!==4)continue;
   const attrs=[p.getAttribute("NORMAL"),p.getAttribute("TEXCOORD_0")]
    .filter(x=>x&&x.getArray() instanceof Float32Array);
   const weights=attrs.flatMap(a=>Array(a.getElementSize()).fill(a.getElementSize()===2?.12:.24));
   const interleaved=new Float32Array(n*weights.length);
   for(let i=0;i<n;i++){
    let pos=i*weights.length;
    for(const a of attrs){
     const k=a.getElementSize();interleaved.set(a.getArray().subarray(i*k,i*k+k),pos);pos+=k;
    }
   }
   const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];
   for(let i=0;i<xyz.length;i++){
    const k=i%3;min[k]=Math.min(min[k],xyz[i]);max[k]=Math.max(max[k],xyz[i]);
   }
   const locks=new Uint8Array(n);
   // Lock only a representative original vertex at each extreme, preserving
   // authored size/pivot while allowing planar topology to simplify.
   for(let k=0;k<3;k++)for(const v of [min[k],max[k]]){
    for(let i=0;i<n;i++)if(xyz[3*i+k]===v){locks[i]=1;break;}
   }
   const [simplified,error]=meshopt.simplifyWithAttributes(ii,xyz,3,interleaved,
     weights.length||1,weights,locks,3*Math.ceil(ii.length/3*.52),.0075,["LockBorder"]);
   if(!simplified.length||simplified.length>ii.length*.95||!Number.isFinite(error))continue;
   assert(error<=.00751);
   maxError=Math.max(maxError,error);
   const needed=new Set(simplified);
   assert([...min,...max].every(Number.isFinite));
   const newMin=[Infinity,Infinity,Infinity],newMax=[-Infinity,-Infinity,-Infinity];
   for(const i of needed)for(let k=0;k<3;k++){
    newMin[k]=Math.min(newMin[k],xyz[3*i+k]);newMax[k]=Math.max(newMax[k],xyz[3*i+k]);
   }
   if([...min,...max].some((x,k)=>x!==[...newMin,...newMax][k]))continue;
   const [remap,remapped]=meshopt.compactMesh(simplified);
   for(const s of p.listSemantics()){
    const a=p.getAttribute(s),w=a.getElementSize();
    const b=compact(a.getArray(),remapped*w,remap,w);
    p.setAttribute(s,d.createAccessor().setType(a.getType()).setArray(b).setNormalized(a.getNormalized()).setBuffer(buffer));
   }
   p.setIndices(d.createAccessor().setType("SCALAR").setArray(
    remapped<=65535?Uint16Array.from(simplified):simplified).setBuffer(buffer));
   changed++;
  }
  result.lodTriangles=count(d);result.keptAlphaPrimitives=keptAlpha;
  if(result.lodTriangles>row.triangles*.92||!changed)throw Error("bounded reduction under 8%; retain source");
  for(const acc of root.listAccessors())if(acc.listParents().every(p=>p.propertyType==="Root"))acc.dispose();
  assert.deepEqual(textureProof(),originalTextures,"LOD must retain exact textures");
  const glb=await io.writeBinary(d);
  const back=await io.readBinary(glb);
  assert.equal(count(back),result.lodTriangles);
  result.relativeErrorBound=maxError;
  result.file=hash(row.id).slice(0,24)+".glb";result.sha256=hash(glb);
  result.bytes=glb.length;
  result.review="visual approval pending";
  writeFileSync(join(destination,result.file),glb,{flag:"wx"});
 }catch(e){
  result.keptSource=e.message;
 }
 all.push(result);
}
const report={schema:"windstars.e10b.lod-review.1",elapsedMs:Math.round(performance.now()-begin),
 candidates:all.filter(x=>x.file).length,maintainedSource:all.filter(x=>!x.file).length,rows:all};
writeFileSync(join(destination,"lod.json"),JSON.stringify(report,null,2)+"\n",{flag:"wx"});
console.log("LOD candidates",report.candidates,"kept source",report.maintainedSource);
