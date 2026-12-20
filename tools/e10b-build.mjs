/** Reference-driven E10-B closure for the existing Forge build, never ABI-1 content. */
import { createHash } from "node:crypto";
import { existsSync, lstatSync, mkdirSync, readFileSync, readdirSync, renameSync, statSync, writeFileSync } from "node:fs";
import { basename, dirname, join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
const hash = b => createHash("sha256").update(b).digest("hex");
const validFile=/^[a-f0-9]{64}\.(?:bin|gltf|png|jpg)$/;
const modelId=/^[a-z0-9-]+:[a-z0-9-]+:[a-zA-Z0-9_.-]+$/;
const approved="windstars.e10b.approved.1";
export const productionDir="e10b-assets";
export const manifest="src/resources/e10b-approved.json";
const read = path => JSON.parse(readFileSync(path,"utf8"));
function need(x,msg) { if (!x) throw Error(msg); }
function index(doc) {
  need(doc.schema===approved && Array.isArray(doc.rows),"Must use formal E10-B approver manifest");
  const entries=new Map();
  for(const r of doc.rows) {
    need(!entries.has(r.id)&&modelId.test(r.id)&&r.source.license==="CC0-1.0"&&
         r.model.path.endsWith(".gltf")&&r.dependencies.some(d=>d.path===r.model.path&&d.bytes===r.model.bytes),
         "Invalid approved resource "+r.id);
    entries.set(r.id,r);
  }
  return entries;
}
function setFile(map, ref) {
  need(validFile.test(ref.path)&&Number.isSafeInteger(ref.bytes)&&ref.bytes>0&&ref.bytes<=1_200_000,
      "Invalid approved object");
  const prev=map.get(ref.path);
  need(!prev||prev.bytes===ref.bytes,"Conflicting byte lengths");
  map.set(ref.path,ref);
}
function unique(rows, key) {return [...new Map(rows.map(r=>[r[key],r])).values()];}
export function planApproved(districts, doc=read(manifest)) {
  const source=index(doc), required=new Map(), fileTable=new Map(), areas=[];
  for(const d of districts) {
    const features=d.features.filter(f=>f.kind==="model"&&modelId.test(f.model));
    if(!features.length) continue;
    const rows=new Map(), closure=new Map(), textures=new Map(), buckets=new Set();
    let triangles=0, nearTriangles=0, colliders=0, upperDraws=0;
    for(const f of features) {
      const r=source.get(f.model), scale = f.scale??1;
      need(r, "Unapproved runtime model "+f.model);
      need(Number.isFinite(scale)&&r.placementScale[0]<=scale&&scale<=r.placementScale[1]&&
          !!f.solid===!!r.colliders.length,
          "Scale/physical role mismatch: "+f.id);
      need(Array.isArray(r.layers)&&r.layers.includes(f.points[0][3]),"Model not reviewed for this map layer: "+f.id);
      rows.set(r.id,r); required.set(r.id,r);
      triangles+=r.triangles;
      if(r.lod.mode==="full-mesh") nearTriangles+=r.triangles;
      colliders+=r.colliders.length;
      const bucket=r.id+"/"+f.points[0].slice(0,3).map(v=>Math.floor(v/16)).join("/");
      if(!buckets.has(bucket)) {upperDraws+=r.primitiveDraws;buckets.add(bucket);}
    }
    for(const r of rows.values()) {
      for(const x of r.dependencies) {setFile(closure,x);setFile(fileTable,x);}
      for(const x of r.textures) textures.set(x.path,x.pixels[0]*x.pixels[1]*4);
    }
    const bytes=[...closure.values()].reduce((n,a)=>n+a.bytes,0),
      gpuBytes=[...textures.values()].reduce((n,a)=>n+a,0);
    need(bytes<=1_500_000&&gpuBytes<=12*1024*1024&&triangles<=45_000&&upperDraws<=40&&colliders<=45,
         "Per-district new-scene art/draw/collision budget exceeded: "+d.id);
    areas.push({id:d.id,ids:[...rows.keys()].sort(),instances:features.length,triangles,solidMeshTriangles:nearTriangles,
                upperDraws,colliders,bytes,gpuBaseTextureBytes:gpuBytes,objects:[...closure.keys()].sort()});
  }
  const rows=[...required.values()].sort((a,b)=>a.id.localeCompare(b.id)),
    objects=[...fileTable.values()].sort((a,b)=>a.path.localeCompare(b.path));
  return { schema:"windstars.e10b.reference-closure.1",rows,objects,areas,
    releaseBytes:objects.reduce((n,a)=>n+a.bytes,0),
    excludedApproved:[...source.keys()].filter(k=>!required.has(k)).sort()
  };
}
export function approvedVite(plan) {
  // Only exact references enter the production game JavaScript. The developer
  // registry remains small and separate; the base core intentionally sees [].
  const end="/"+manifest;
  return {
    name:"windstars-approved-map-asset-metadata",enforce:"pre",
    load(id) {
      if(!id.replaceAll("\\","/").endsWith(end)) return;
      return JSON.stringify({schema:approved,rows:plan.rows});
    },
  };
}
export function fromStage(plan,stage,outRoot) {
  if(!plan.objects.length) return {};
  need(stage, "E10-B approved references require a matching local approved art cache (WINDSTARS_E10B_ART)");
  const dir=join(outRoot,productionDir,"objects");
  need(!existsSync(join(outRoot,productionDir)),"Refusing to modify an existing art export");
  const tmp=dir+"-partial";
  const fileMap={}, buffers=new Map();
  for(const d of plan.objects) {
    const path=join(stage,"objects",d.path);
    const info=lstatSync(path);
    need(info.isFile()&&!info.isSymbolicLink()&&info.size===d.bytes,"Missing or wrong-length approved art "+d.path);
    const b=readFileSync(path);
    need(hash(b)===d.path.split(".")[0],"Changed approved art "+d.path);
    buffers.set(d.path,b);
  }
  for(const r of plan.rows) {
    const data=JSON.parse(buffers.get(r.model.path));
    const expected=new Set(r.dependencies.filter(d=>d.path!==r.model.path).map(d=>d.path));
    const used=new Set([...(data.buffers??[]),...(data.images??[])].map(d=>d.uri));
    need(used.size===expected.size&&[...used].every(d=>expected.has(d)),
         "Unregistered asset dependency: "+r.id);
  }
  mkdirSync(tmp,{recursive:true});
  for(const [path,b] of buffers) {
    writeFileSync(join(tmp,path),b,{flag:"wx"});
    fileMap[productionDir+"/objects/"+path]=path.split(".")[0];
  }
  renameSync(tmp,dir);
  return fileMap;
}
export function prepareStudio(stage, cache, doc=read(manifest)) {
  const src=index(doc), refs=new Map();
  for(const r of src.values()) for(const d of r.dependencies) setFile(refs,d);
  const dir=join(cache,productionDir,"objects");
  const newVerified=[], kept=[];
  const readChecked=(path, d)=>{
    const info=lstatSync(path);
    need(info.isFile()&&!info.isSymbolicLink()&&info.size===d.bytes,
        "Missing or wrong length Studio art "+d.path);
    const b=readFileSync(path);
    need(hash(b)===d.path.split(".")[0],"Altered Studio art "+d.path);
    return b;
  };
  // Rolling chunks can omit already-installed objects. Verify the complete
  // current allowlist before adding a new one, never overwrite an earlier hash.
  for(const d of refs.values()) {
    const here=join(dir,d.path);
    if(existsSync(here)) {readChecked(here,d);kept.push(d.path);}
    else newVerified.push([d.path,readChecked(join(stage,"objects",d.path),d)]);
  }
  mkdirSync(dir,{recursive:true});
  for(const [file,bytes] of newVerified) {
    const dest=join(dir,file);
    writeFileSync(dest,bytes,{flag:"wx"});
  }
  return {studioPreviewOnly:true,objects:refs.size,reused:kept.length,added:newVerified.length,
    addedBytes:newVerified.reduce((s,[_,b])=>s+b.length,0)};
}
if(import.meta.url===pathToFileURL(process.argv[1]??"").href) {
  const [action,file,stage,dest]=process.argv.slice(2);
  if(action==="studio"&&file&& !stage) {
    const result=prepareStudio(resolve(file),resolve(".studio-build"));
    console.log(JSON.stringify(result,null,2));
  } else if(action==="report"&&file) {
    const p=approvedForDistricts(read(file));
    console.log(JSON.stringify({...p,rows:p.rows.map(r=>r.id)},null,2));
  } else throw Error("e10b-build.mjs studio <approved-cache> | report <compiled-districts.json>");
}

// Forge producer and Android packager must derive the same closure, including
// verified embedded wall or dry-niche fixtures, not an arbitrary allowlist.
export function approvedForDistricts(districts) {
  return planApproved(districts.map(d=>{
    const w=d.caveStudy?.westDress;
    const decor=(d.caveStudy?.dryNooks??[]).map(n=>({id:n.id,kind:"model",model:n.asset,solid:false,scale:1,points:[n.at]}));
    if(w)decor.push({id:"west-high-torch",kind:"model",model:w.asset,solid:false,scale:w.scale,points:[[-144,0,-w.depth,"L-1"]]});
    for(const w of d.caveStudy?.extraWestLamps??[])decor.push({id:"west-g05-torch",kind:"model",model:w.asset,solid:false,scale:w.scale,points:[[-144,0,-w.depth,"L-1"]]});
    return decor.length?{...d,features:[...d.features,...decor]}:d;
  }));
}
