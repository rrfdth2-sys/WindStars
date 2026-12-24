// Rebuild from a code-only copy beside the user's exact inputs/, source/ and preview/.
// A validated stage is never run twice. Partial output is left for inspection.
import {existsSync,writeFileSync,readdirSync,mkdirSync} from 'node:fs';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
import {verify,sha,json,hash} from './prepare.mjs';
let inside,free,node,python,blender,batch;

const names=[
  '10_Terrain','11_Far','12_E09','13_Jade','14_Creek','15_Valley','16_Highlands','17_Ruins','18_Caves','19_Water',
  '20_Lights','21_Court','22_Tracks','23_Stations','24_Vehicles','25_Exchange','26_Tide','27_Return','28_North',
  '29_S43','30_Sealed','31_Pass','32_Foliage','33_Effects','34_Deep','35_Transit'];
function plan(){
  const stages=[];
  const step=(id,files,run,min=1650)=>stages.push({id,files,run,min});
  const checks=n=>'checks/'+n+'.json';
  const js=(id,proof=id,argv=[],min=1650)=>step([id,...argv].join('-'),[checks(proof)],()=>node(id,...argv),min);
  const py=(id,proof,argv=[])=>step(id,[checks(proof)],()=>python(id,...argv));
  const document=(program,name,proof,opts=[],min=2650)=>{
    step(name,['blends/'+name+'.blend'],()=>blender(program,null,'build',...opts),min);
    step('read-'+name,[checks(proof)],()=>blender(program,name,'audit',...opts),min);
  };
  step('prepare',['private/input-lock.json','private/inputs.json',checks('inputs')],()=>node('prepare'));
  document('character','01_Liora_R20','character');
  step('roundtrip',[checks('roundtrip'),'exports/Liora_R20.game-candidate.glb'],()=>blender('roundtrip','01_Liora_R20'),2800);
  js('forge-host','catalog');
  document('assets','02_Forge_E09','assets');
  js('character-template','actor-host');
  js('forge-batch');js('forge-physics','forge-physics',[],2300);
  document('variants','03_Forge_Batches','forge-blender');
  step('runtime',['private/runtime/receipt.json'],()=>node('runtime'),3800);
  py('artplan','world-inventory');
  for(let i=0;i<names.length;i+=4){
    const parts=names.slice(i,i+4);
    step('world-'+i,parts.map(k=>'blends/parts/'+k+'.blend'),()=>blender('world',null,'build',...parts),2850);
    step('read-world-'+i,parts.map(k=>'private/audits/'+k+'.json'),()=>blender('world',null,'audit',...parts),2850);
  }
  py('world_proof','world-parts');
  document('field_guides','05_Field_Guides','field-guides');
  document('hub','04_Jade_Valley','hub-jade',['jade'],3000);
  document('hub','00_WindStars','hub-world',['world'],3900);
  js('forge-candidates','forge-m02',['m02'],2300);
  js('forge-candidates','forge-m03',['m03'],2300);
  document('candidates','06_Forge_Candidates','candidate-blender');
  js('candidate-host');py('workshop_index','workshop-index',['register']);
  step('villages',[checks('forge-scenes'),checks('forge-villages'),'blends/07_Forge_Villages.blend'],()=>batch('scene-recipes'),3200);
  js('forge-g04','g04-scenes',[],2400);
  step('studio',['forge/WindStars-Studio.html',checks('offline-studio')],()=>node('build-studio'),2000);
  js('studio-smoke','studio-ui',[],3700);
  for(const [name,clips] of [['travel-review','idle,walk,run,sprint,turn'],['blade-review','slash1,slash2,slash3,slash4,heavy,recover']]){
    step(name,['exports/clip-sets/'+name+'.json','exports/clip-sets/'+name+'.glb'],()=>node('clip-set',name,clips));
  }
  step('verify',[checks('workspace')],()=>python('workspace_check','--record'));
  assert.equal(new Set(stages.map(x=>x.id)).size,stages.length);
  return stages;
}
const evidence=files=>Object.fromEntries(files.map(f=>[f,sha(inside(f))]));
export function rebuild(mode,drivers){
  ({inside,free,node,python,blender,batch}=drivers);
  assert(mode==='fresh'||mode==='continue');
  const steps=plan(),state=inside('logs','rebuild.json');
  const inputs=readdirSync(inside('tools')).filter(f=>/^[\w-]+\.(?:mjs|ts|py)$/.test(f)||['scene-recipes.json','variants.json'].includes(f)).sort();
  const code=hash(JSON.stringify(evidence(inputs.map(f=>'tools/'+f))));
  if(mode==='fresh'){
    for(const d of ['originals','private','blends','exports','forge','checks','previews','logs','cache']){
      const dir=inside(d);
      assert(!existsSync(dir)||!readdirSync(dir).length,'Fresh needs a clean script-only folder. Keeping '+d);
    }
    mkdirSync(inside('logs'),{recursive:true});
    mkdirSync(inside('cache'),{recursive:true});
    writeFileSync(state,JSON.stringify({schema:1,code}),{flag:'wx'});
  }
  assert.equal(json(state).code,code,'Rebuild scripts changed');
  for(const stage of steps){
    const file=inside('logs','step-'+stage.id+'.json');
    if(existsSync(file)){
      assert.deepEqual(json(file),evidence(stage.files),'Keep edited files from '+stage.id);
      continue;
    }
    if(stage.id!=='prepare')verify();
    free(stage.min);
    const partial=stage.files.filter(x=>existsSync(inside(x)));
    assert(!partial.length,'Retaining incomplete stage '+stage.id+'. Inspect before resuming.');
    console.log('BUILD',stage.id);
    stage.run();
    verify();
    writeFileSync(file,JSON.stringify(evidence(stage.files))+'\n',{flag:'wx'});
  }
  verify();python('workspace_check');
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  assert(process.argv[2]==='--check-plan');
  ({inside}=await import('./dispatch.mjs'));
  const steps=plan();
  for(const stage of steps)for(const file of stage.files)assert(existsSync(inside(file)),file);
  assert.deepEqual(Object.keys(json(inside('private/partitions.json'))).sort(),names);
  console.log('CHECKED EXISTING STAGE OUTPUTS',steps.length,steps.flatMap(s=>s.files).length);
}
