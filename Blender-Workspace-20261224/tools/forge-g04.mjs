// Exercise the actual G04 batch composer with the eight supplied recipes and
// the same Blender-exported E09 model library used by the native projects.
import assert from 'node:assert/strict';
import {join} from 'node:path';
import {mkdirSync,readFileSync,writeFileSync,existsSync} from 'node:fs';
import {work,source,verify,save,json,hash,sha,glb,encode} from './prepare.mjs';
import {withForge} from './forge-host.mjs';
import {T,loadAsset,inspectObject} from './three-loader.mjs';
import {recordCanvas} from './canvas-record.mjs';

const folder=join(work,'forge/g04'),file=join(source,'studio/examples/g04-host-recipes.json');
const library=join(work,'exports/E09.game-candidate.glb');
const pack=await loadAsset(library),catalog=json(join(work,'private/catalog.json'));
const recipes=json(file),blank=()=>({schema:2,world:'windstars',areas:[],prefabs:[]});
const before=verify(),start=sha(file),digest=x=>hash(Buffer.from(JSON.stringify(x)));
assert.equal(pack.ws.sha256,json(join(work,'checks/forge-physics.json')).pack.candidate);
assert.equal(recipes.length,8);
mkdirSync(folder,{recursive:true});
const report=[];
recordCanvas();
await withForge(async load=>{
  const forge=await load(),scenes=await load('/studio/forge/scenes.ts');
  const reg=await load('/src/resources/registry.ts'),{prefab}=await load('/src/cartography/props.ts');
  const together=scenes.applySceneBatch(blank(),recipes);
  assert.equal(together.affected.length,8);
  assert.throws(()=>scenes.applySceneBatch(blank(),[recipes[0],recipes[0]]));
  for(const raw of recipes){
    const arg=scenes.sceneArgs(raw),name=arg.prefix;
    assert(/^g04-[a-z]+$/.test(name));
    const seed=structuredClone(raw);seed.seed++;
    const res=scenes.applySceneBatch(blank(),raw),doc=res.project;
    assert.deepEqual(together.project.areas.find(a=>a.id===name),doc.areas[0]);
    assert.deepEqual(scenes.applySceneBatch(doc,raw).unchanged,[name]);
    assert.throws(()=>scenes.applySceneBatch(doc,seed),/保留人工设计/);
    const protectedDoc=structuredClone(doc);protectedDoc.areas[0].title+=' *';
    assert.throws(()=>scenes.applySceneBatch(protectedDoc,seed,res.ownership),/保留人工设计/);
    const cache=forge.compiler(),built=cache(doc);
    forge.assertReady(built);
    assert.deepEqual(cache(doc).rebuilt,[]);
    const alt=scenes.applySceneBatch(doc,seed,res.ownership);
    const alternate=forge.compiler()(alt.project);forge.assertReady(alternate);
    assert.notEqual(digest(alternate.districts),digest(built.districts));
    const district=built.districts[0];const list=district.features.filter(f=>f.kind==='model');
    const rows=[];
    for(const f of list){
      const id=reg.requireApproved(f.model);
      const row=catalog.assets.find(a=>a.id===id.id);assert(row&&row.sourceSha256===id.sha256);
      const o=prefab(pack.scene,f);
      o.position.fromArray(f.points[0]);o.updateMatrixWorld(true);
      const v=inspectObject(o);
      assert.equal(v.triangles,row.triangles);assert(v.images>0);
      rows.push({id:f.id,model:f.model,asset:id.id,layer:f.points[0][3],matrix:o.matrixWorld.toArray(),
        tint:f.tint,scale:f.scale??1,yaw:f.yaw??0,solid:f.solid??false,bounds:v.aabb,triangles:v.triangles});
    }
    const path=join(folder,name+'.project.json'),out=join(folder,name+'.glb');
    const payload=JSON.stringify(doc,null,2)+'\n';
    if(existsSync(path))assert.equal(readFileSync(path,'utf8'),payload,'retain edited Studio project');
    else writeFileSync(path,payload,{flag:'wx'});
    const reopen=forge.compiler()(forge.parseProject(json(path)));forge.assertReady(reopen);
    assert.equal(digest(reopen.districts),digest(built.districts));
    assert(Buffer.byteLength(payload)<2*1024*1024);
    let triangles=0,images=0,geometry=null,peak=0;
    if(rows.length){
      const {d,bytes}=glb(readFileSync(library));
      const sourceNodes=new Map(d.nodes.map(n=>[n.name,n]));
      d.nodes=rows.map(r=>({name:r.id,mesh:sourceNodes.get(r.model).mesh,matrix:r.matrix,
        extras:{ws_model:r.model,ws_asset:r.asset,ws_tint:r.tint,ws_layer:r.layer}}));
      d.scenes=[{name,nodes:d.nodes.map((_,i)=>i)}];d.scene=0;
      const buffer=encode(d,bytes);
      if(existsSync(out))assert.equal(sha(out),hash(buffer));
      else writeFileSync(out,buffer,{flag:'wx'});
      const active=await loadAsset(out),stats=inspectObject(active.scene);
      triangles=stats.triangles;images=stats.images;geometry=sha(out);
      assert.equal(triangles,rows.reduce((n,r)=>n+r.triangles,0));
      assert.equal(active.scene.children.length,rows.length);
      for(const r of rows){
        const actual=active.scene.getObjectByName(r.id);
        assert(actual&&actual.userData.ws_asset===r.asset);
        const bb=inspectObject(actual).aabb.flat();
        peak=Math.max(peak,...r.bounds.flat().map((v,i)=>Math.abs(v-bb[i])));
      }
      assert(peak<.0001);
    }
    save('forge/g04/'+name+'.instances.json',{name,template:raw.template,rows,held:res.held,config:arg});
    const proof={id:name,template:raw.template,layer:arg.layer,projectSHA256:sha(path),assemblySHA256:geometry,triangles,images,
      held:res.held.length,heldIDs:res.held.map(a=>a.asset),warnings:built.findings.map(f=>f.code),sourceDigest:digest(built.districts),
      exactReuse:true,manualEditProtected:true,alternateSeedVerified:true,models:rows.length,uniqueModels:new Set(rows.map(r=>r.model)).size,
      maxAABBDeltaM:peak,soloCompile:true};
    report.push(proof);console.log('G04',name,rows.length,triangles,peak,res.held.length);
  }
});
assert.equal(start,sha(file));assert.deepEqual(verify(),before);
save('checks/g04-scenes.json',{input:before,recipeSHA256:start,batchComposer:sha(join(source,'studio/forge/scenes.ts')),
  modelPackSHA256:pack.ws.sha256,assembled:report.length,mode:'eight isolated studio documents, registered model layers only',
  production:false,routeGrant:false,jobs:report});
