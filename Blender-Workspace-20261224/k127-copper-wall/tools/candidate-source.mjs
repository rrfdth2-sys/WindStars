// Read only the already registered E10-B item and the two original G04 studies.
// No local profile, stable Studio source, runtime data, or source asset is written.
import {readFileSync,existsSync,mkdirSync,realpathSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
import {four,host,job,web,withHost,read,sha,digest,save} from './context.mjs';
import {lookup} from './grass-register.mjs';

const pins=read(fileURLToPath(new URL('./candidate-pins.json',import.meta.url)));
const grass=resolve(process.env.WS_GRASS);
const e10=resolve(process.env.WS_E10);
export function verify(){
  for(const [label,path] of Object.entries({four,studio:host,web,e10,grass})){
    assert.equal(realpathSync(path),path);
    assert(job!==path&&!job.startsWith(path+'/'));
    for(const [key,expected] of Object.entries(pins[label])){
      const file=join(path,key);
      assert.equal(realpathSync(file),file);
      assert.equal(sha(file),expected,'Source changed: '+label+'/'+key);
    }
  }
  const proof=read(join(grass,'registered.json'));
  const ref=proof.candidate;
  assert.equal(ref.id,'ws-review:wind-grass:Grass_Windswept_01');
  assert.equal(ref.fingerprint,'5f580405207d26ac1eb83ce5784c721f59d4f9f628d298a20f32f473615f56d5');
  assert.equal(ref.technicalOnly,true);
  assert.equal(proof.runtimeNewApproved,0);
  const records=[];
  for(const [key,index] of [['brook','registry'],['glade','independent-registry']]){
    const home=join(grass,index);
    assert.equal(sha(join(home,'index.json')),key==='brook'?proof.indexSHA256:proof.independentIndexSHA256);
    assert.deepEqual(lookup(home,ref.id),ref);
    const doc=read(join(grass,key,'review-only.json'));
    const ex=read(join(grass,key,'native-export.json'));
    const reopened=read(join(grass,key,'reopened.json'));
    assert.equal(sha(join(grass,key,'from-e10b.glb')),ex.sha256);
    assert.equal(ex.id,doc.source);assert.equal(ex.id,ref.id);
    assert.equal(ex.geometrySha256,ref.geometry);
    assert.equal(doc.fingerprint,ref.fingerprint);
    assert.equal(doc.modelSHA256,ex.sha256);
    assert.equal(reopened.fingerprint,ref.fingerprint);
    assert(ex.runtimeApproved===false&&doc.technicalOnly&&!doc.gameExport);
    assert.equal(reopened.floatingIslands,0);
    assert.equal(reopened.rootIntersections,doc.placements.length*9);
    assert(doc.placements.every(o=>o.model===ref.id&&o.at[3]==='L0'&&o.solid===false));
    records.push(doc);
  }
  const bytes=readFileSync(join(grass,'brook','from-e10b.glb'));
  assert(bytes.equals(readFileSync(join(grass,'glade','from-e10b.glb'))));
  return {records,bytes,binding:{id:ref.id,fingerprint:ref.fingerprint,geometrySHA256:ref.geometry,
    normalizedSHA256:ref.model,glbSHA256:records[0].modelSHA256,textureSHA256:ref.texture,triangles:ref.triangles}};
}

export async function inspect(){
  if(!existsSync(job))mkdirSync(job,{mode:0o700});
  assert.equal(realpathSync(job),job);
  const {records,binding}=verify();
  const spec=read(join(four,'studio/examples/g04-host-recipes.json')).find(x=>x.template==='forest_trail');
  const cases=[];
  for(const root of [four,host])await withHost(root,async load=>{
    const {applySceneBatch}=await load('/studio/forge/scenes.ts');
    const f=await load('/studio/forge/compile.ts');
    const {requireApproved,assetById}=await load('/src/resources/registry.ts');
    assert.equal(assetById(binding.id),undefined);
    assert.throws(()=>requireApproved(binding.id),/素材未审核/);
    const blank=()=>({schema:2,world:'windstars',areas:[],prefabs:[]});
    for(const doc of records){
      const plan=applySceneBatch(blank(),{...spec,seed:doc.hostSeed});
      const {project}=plan;
      assert.equal(plan.held.length,0);
      assert.equal(digest(project),doc.hostHash);
      const built=f.compiler()(project);f.assertReady(built);
      const hash=digest(built.districts),r=built.results[0];
      const error=Math.max(...doc.placements.map((p,i)=>Math.abs(r.terrain.y(p.at[0],p.at[2])-doc.rootContact[i].inset-p.at[1])));
      console.log(root===four?'Four':'Studio',doc.entry,hash,doc.districtHash===hash,'maxDeltaM',error);
      assert.equal(hash,doc.districtHash);
      if(root===four){
        cases.push({key:doc.entry,seed:doc.hostSeed,project,hash,guide:doc.guide,
          poses:doc.placements,seat:doc.rootContact.map(v=>v.inset)});
      }
      assert(error<=.000501);
    }
  });
  return {base:'63de75b59f15aaf1cebbc80daa60313360e010ab',binding,cases};
}

if(resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const result=await inspect();
  save(join(job,'review-sources.json'),result);
  console.log('SOURCE PASS',digest(result));
}
