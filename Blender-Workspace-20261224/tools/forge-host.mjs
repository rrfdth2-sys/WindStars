// Read-only bridge to the user's existing Studio. No independent placement algorithm.
import {join,resolve} from 'node:path';
import {pathToFileURL,fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
import {work,source,base,lib,save,json,sha,verify,pins} from './prepare.mjs';

export async function withForge(fn,overrides={}){
  const {createServer}=await import(pathToFileURL(lib.resolve('vite')));
  // Equivalent to tools/forge-loader.mjs. The only writable cache lives here.
  const server=await createServer({
    root:source,configFile:false,envFile:false,publicDir:false,
    cacheDir:join(work,'cache/vite'),appType:'custom',logLevel:'error',
    server:{middlewareMode:true,hmr:false,watch:null},optimizeDeps:{noDiscovery:true,include:[]},
    resolve:{alias:{'@dimforge/rapier3d-compat':join(source,'node_modules/@dimforge/rapier3d-compat/rapier.es.js').replaceAll('\\','/')}},
    define:{__WS_PRIVATE_CREEK__:'false',__WS_PRIVATE_FACADES__:'false'},
    ...overrides
  });
  const load=(entry='/studio/forge/compile.ts')=>server.ssrLoadModule(entry);
  try {return await fn(load,server);} finally {await server.close();}
}
export const example=join(source,'studio/examples/jade-valley.json');
export const dist=join(base,'inputs/field-habitat-v1/districts.json');
const tuple=(v)=>v.map(x=>+x.toFixed(6));
async function register(){
  const meta=json(join(work,'private/inputs.json'));
  await withForge(async load=>{
    const forge=await load(), reg=await load('/src/resources/registry.ts');
    const raw=json(example), compiled=forge.compiler()(raw);
    forge.assertReady(compiled);
    const original=json(dist).find(x=>x.id===raw.areas[0].id);
    const sourceByName=new Map(meta.scenery.nodes.map(o=>[o.name,o]));
    const aliases=reg.queryAssets({approvedOnly:true}).map(a=>a.name);
    assert.deepEqual([...sourceByName.keys()].sort(),[...aliases].sort());
    const assets=aliases.sort().map(name=>{
      const a=reg.requireApproved(name), mesh=sourceByName.get(name);
      assert(reg.assetById(a.id)===a && a.name===name && mesh);
      const size=tuple(mesh.aabb[0].map((v,i)=>mesh.aabb[1][i]-v));
      assert(size.every((v,i)=>Math.abs(v-a.size[i])<.00002),name+' registry measurement');
      const uses=JSON.parse(JSON.stringify([...json(dist).flatMap(d=>d.features),...json(join(base,'inputs/flora.json'))])).filter(f=>f.kind==='model'&&f.model===name);
      return {id:a.id,name,title:a.title,category:a.category,sourcePack:a.sourcePack,source:a.source,license:a.license,
        sourceSha256:a.sha256,archiveSha256:a.archiveSha256,packSha256:meta.scenery.original,version:meta.scenery.asset.generator,
        approved:a.approved,sourceSize:a.sourceSize,registrySize:a.size,registryOrigin:a.origin,
        gameAABB:mesh.aabb,declaredAABB:mesh.declaredAABB,gameSize:size,origin:[0,0,0],groundMinY:mesh.aabb[0][1],lod:a.lod||null,collisionIntent:a.collision,
        triangles:mesh.triangles,registryTriangles:a.triangles,materials:mesh.materials,vertices:mesh.vertices,
        instancing:'world/scenery.ts 48m spatial batches',terrainTags:a.tags,layers:[...new Set(uses.map(f=>f.points[0][3]))],
        existingScaleRange:uses.length?[Math.min(...uses.map(f=>f.scale??1)),Math.max(...uses.map(f=>f.scale??1))]:null,
        instancesInDistrictsAndFlora:uses.length,unit:'m',anchor:'source local origin',yaw:'game +Y degrees = Blender +Z degrees'};
    });
    const comparison={features:JSON.stringify(compiled.districts[0].features)===JSON.stringify(original.features),
      field:JSON.stringify(compiled.districts[0].field)===JSON.stringify(original.field),structures:JSON.stringify(compiled.districts[0].structures)===JSON.stringify(original.structures),
      ways:JSON.stringify(compiled.districts[0].ways)===JSON.stringify(original.ways)};
    const actor=json(join(work,'checks/character.json')),rt=json(join(work,'checks/roundtrip.json'));
    assert(rt.reimported && !Object.keys(rt.exceeded).length);
    const character={name:meta.liora.nodes[0].name,skin:'Silver',revision:'R20',inputSHA256:meta.liora.original,
      exportSHA256:rt.exportSHA256,rig:meta.liora.joints,clips:meta.liora.clips,
      source:'inputs/liora.glb',license:'project origin per local NOTICE; no redistribution',
      category:'character',collisionIntent:'runtime Physics, no mesh collision',boundMeters:actor.bindXYZmeters,
      materials:meta.liora.materials,anchors:{blade:'hand1',scabbard:'pelvis'},lod:null,scale:1,
      runtimeOverlays:['src/character.ts','src/animation/sword.ts','src/animation/powerGrip.ts','src/animation/ground.ts','src/animation/expression.ts'],
      mode:'artist sidecar, never placed as a static E09 model'};
    const hashes=Object.fromEntries(['studio/forge/compile.ts','studio/forge/objects.ts','studio/forge/scatter.ts','studio/forge/spec.ts',
      'studio/forge/validate.ts','src/resources/registry.ts','src/resources/e09-data.json','studio/examples/jade-valley.json','src/character.ts','src/animation/sword.ts','src/animation/clips.ts','package-lock.json'].map(p=>[p,sha(join(source,p))]));
    save('private/catalog.json',{schema:'windstars.local.blender/1',world:'windstars',projectSchema:2,coordinates:'X,-Z,Y in Blender, meter',sources:hashes,assets,character});
    const evidence={inventory:verify(),projectSchema:2,compiler:'studio/forge/compile.ts',sources:hashes,districtSHA256:pins['inputs/field-habitat-v1/districts.json'],exampleOK:compiled.ok,
      matchesFieldDonor:comparison,approvedRows:assets.length,catalogSize:reg.catalog.length,assetIds:assets.map(a=>a.id),registryTriangleDifferences:assets.filter(a=>a.triangles!==a.registryTriangles).map(a=>a.name),
      staleDeclaredBounds:assets.filter(a=>a.gameAABB.flat().some((v,i)=>Math.abs(v-a.declaredAABB.flat()[i])>1e-5)).map(a=>a.name),characterClips:character.clips.length,sourceChanged:false,productionActivation:false};
    save('checks/catalog.json',evidence);
    console.log('FORGE',evidence.exampleOK,comparison,evidence.approvedRows,evidence.registryTriangleDifferences,compiled.summary);
    console.log('CRATE',assets.find(a=>a.name==='Prop_Crate'));
  });
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))await register();
