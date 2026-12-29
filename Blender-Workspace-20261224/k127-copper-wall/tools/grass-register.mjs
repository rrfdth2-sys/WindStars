// Call the same import CLI used by the Studio E10-B local bridge.
// This developer index is private. Never copy it into a runtime catalog.
import {readFileSync,writeFileSync,mkdirSync,existsSync,lstatSync,realpathSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';

const env=process.env;
const job=resolve(env.WS_GRASS),tools=join(env.WS_E10,'tools');
const hash=b=>createHash('sha256').update(b).digest('hex');
const read=f=>JSON.parse(readFileSync(f));
const put=(f,value)=>writeFileSync(f,JSON.stringify(value,null,2)+'\n',{flag:'wx',mode:0o600});
const options={cwd:job,encoding:'utf8',stdio:['ignore','pipe','pipe'],timeout:60000};
const run=(exe,args)=>{
  try{return JSON.parse(execFileSync(exe,args,options));}
  catch(e){throw Error('E10-B failed: '+String(e.stdout||e.stderr||e.message).slice(0,860));}
};
const invoke=(...args)=>run(env.PYTHON||'python3',['-B',join(tools,'e10b-incremental.py'),...args]);
const original='qtn:nature:Grass_Common_Short';
const item='ws-review:wind-grass:Grass_Windswept_01';
const source='reference.zip',input='Grass-Windswept-E10B.zip';

function verifyFile(base,key,want){
  const path=join(base,key);
  assert(!lstatSync(path).isSymbolicLink() && realpathSync(path)===path);
  assert.equal(hash(readFileSync(path)),want);
  return path;
}

export function lookup(base,id){
  assert([original,item].includes(id));
  const response=run(process.execPath,['--v8-pool-size=1',join(tools,'e10b-query.mjs'),base,JSON.stringify({exactId:id})]);
  assert.equal(response.hits,1);
  assert.equal(response.scope,'technical review only');
  const row=response.entries[0];
  const {current,stage,history}=invoke('provenance',base,id);
  assert.equal(row.id,id);assert.equal(stage.id,id);
  assert.equal(row.actualRuntimeApproved,false);
  assert.equal(stage.runtimeApproved,false);assert.equal(stage.artReview,'pending');
  assert.equal(history.length,0);
  assert.equal(row.geometrySha256,current.geometrySha256);
  assert.equal(row.sourceSha256,stage.sourceSha256);
  assert.equal(current.provenance.source.license,'CC0-1.0');
  assert.equal(current.normalizedSha256,row.preview.sha256);
  assert.equal(row.preview.path,current.normalizedPath);
  assert.match(row.preview.path,/^models\/[a-f0-9]{24}\.gltf$/);
  assert.equal(stage.collision.kind,'none-suggestion');
  assert.equal(row.triangles,155);
  assert.equal(row.category,'植被');
  const p=verifyFile(base,row.preview.path,row.preview.sha256);
  const gltf=read(p),primitive=gltf.meshes[0].primitives[0];
  assert.deepEqual(Object.keys(primitive.attributes).sort(),['COLOR_0','NORMAL','POSITION','TEXCOORD_0']);
  assert.equal(gltf.materials.length,1);
  assert.equal(gltf.materials[0].doubleSided,true);
  const objects=[];
  for(const dep of [...gltf.images,...gltf.buffers]){
    assert.match(dep.uri,/^\.\.\/objects\/[a-f0-9]{64}\.(bin|png)$/);
    const name=dep.uri.slice(11);
    verifyFile(base,'objects/'+name,name.split('.')[0]);
    objects.push(name);
  }
  assert.deepEqual(objects.sort(),current.artifactObjects);
  assert.equal(gltf.images[0].uri,'../objects/'+read(join(job,'reopen.json')).texture+'.png');
  return {id:row.id,fingerprint:current.fingerprint,geometry:row.geometrySha256,model:row.preview.sha256,
      source:current.provenance.fileSha256,technicalOnly:true,triangles:row.triangles,
      texture:stage.textures[0].sha256,relativeFile:row.preview.path,reviewed:false};
}

function intake(base,file){
  const z=join(job,file);
  const receipt=invoke('import',z,base,'--profile','low');
  assert.equal(receipt.archiveSha256,hash(readFileSync(z)));
  assert.equal(receipt.schema,'windstars.e10b.import-receipt.1');
  assert.equal(receipt.provided,1);
  assert.equal(receipt.quarantined,0);
  assert.equal(receipt.runtimeNewApproved,0);
  assert.equal(receipt.technicalOnly,true);
  assert.equal(receipt.stateSha256,hash(readFileSync(join(base,'state.json'))));
  return receipt;
}

function register(){
  const base=join(job,'registry');
  assert(!existsSync(base));
  mkdirSync(base,{mode:0o700});
  const parent=intake(base,source);
  const baseline=lookup(base,parent.commits[0].id);
  assert.equal(baseline.id,original);
  const imported=intake(base,input);
  assert.equal(imported.active,2);
  assert.equal(imported.healthyCommitted,1);
  assert.equal(imported.commits[0].kind,'new');
  const candidate=lookup(base,imported.commits[0].id);
  assert.equal(candidate.id,item);
  assert.equal(candidate.fingerprint,imported.commits[0].fingerprint);
  assert.equal(candidate.source,read(join(job,'edit.json')).rawExport);
  assert.equal(baseline.source,read(join(job,'edit.json')).sourceSHA256);
  for(const key of ['id','fingerprint','geometry','model','source'])assert.notEqual(candidate[key],baseline[key],key);
  assert.equal(candidate.texture,baseline.texture);
  const repeated=intake(base,input);
  assert.equal(repeated.unchangedReused,1);
  assert.equal(repeated.stateWasUpdated,false);
  assert.equal(repeated.newDependencyObjects,0);
  assert.equal(repeated.stateSha256,imported.stateSha256);
  assert.deepEqual(lookup(base,original),baseline);
  assert.deepEqual(lookup(base,item),candidate);
  const cold=join(job,'independent-registry');
  const repeat=intake(cold,input);
  assert.equal(repeat.active,1);
  assert.equal(repeat.healthyCommitted,1);
  assert.deepEqual(lookup(cold,item),candidate);
  for(const [k,v] of Object.entries({parent,imported,repeated,repeat}))put(join(job,k+'.receipt.json'),v);
  put(join(job,'registered.json'),{schema:'windstars.grass-intake.1',baseline,candidate,
     indexSHA256:hash(readFileSync(join(base,'index.json'))),independentIndexSHA256:hash(readFileSync(join(cold,'index.json'))),
     localOnly:true,runtimeNewApproved:0,unchangedReused:repeated.unchangedReused,secondRegistry:true});
  console.log('E10-B PASS',candidate.id,candidate.fingerprint,candidate.geometry);
}
if(resolve(process.argv[1])===fileURLToPath(import.meta.url))register();
