// Native G04 study and M04-B sidecar. A Studio project stores the study,
// while the relief envelope carries the visual-only seed, density and placement.
import {join,resolve,dirname} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {mkdirSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import assert from 'node:assert/strict';
import {four,host,field,job,recipe,raw,config,save,read,sha,digest,withHost} from './context.mjs';

const folder=dirname(fileURLToPath(import.meta.url));
const batch=read(process.argv[2]?resolve(process.argv[2]):join(folder,'seeds.json'));
const pins=read(join(job,'pins.json'));
const work=join(job,'forge');
assert.equal(batch.schema,'windstars.copper-wall.batch.1');
assert.equal(Object.keys(batch).sort().join(), 'schema,variants');
assert(batch.variants.length>=1&&batch.variants.length<=4);
const names=batch.variants.map(v=>v.name);
assert(names.every(v=>/^[a-z][a-z0-9-]{1,23}$/.test(v))&&new Set(names).size===names.length);
assert.equal(new Set(batch.variants.map(v=>v.seed)).size,names.length);
const held=['kaykit:dungeon:torch_mounted','kaykit:resource-bits:Copper_Nugget_Large'].sort();
mkdirSync(work,{recursive:true});
save(join(work,'vite.config.mjs'),config);
const original=process.cwd();
const fieldData=read(field);
const control=digest(fieldData);
const jobs=[];
const blank=()=>({schema:2,world:'windstars',areas:[],prefabs:[]});
function official(id,command,...args){
 const proc=spawnSync(process.execPath,['--max-old-space-size=480','--v8-pool-size=1',join(four,'tools/forge.mjs'),command,...args],
   {cwd:work,windowsHide:true,encoding:'utf8'});
 if(proc.error)throw proc.error;
 if(proc.status!==0)throw Error(id+' '+command+' '+proc.status+' '+proc.stderr.slice(0,550)+' '+proc.stdout.slice(0,320));
 return JSON.parse(proc.stdout);
}

await withHost(four,async load=>{
 const g=await load('/studio/forge/scenes.ts');
 const f=await load('/studio/forge/compile.ts');
 const {compileRelief}=await load('/studio/forge/m04b-relief.ts');
 const {forgeRelief}=await import(pathToFileURL(join(four,'tools/m04b-forge.mjs')));
 const originalPlan=compileRelief(raw,fieldData);
 for(const change of [{layer:'L-2'},{density:1.4},{seed:1.1},{collider:true},{target:'tide-hall'},
   {center:[recipe.center[0],recipe.center[1]+.3,recipe.center[2]]}]){
   assert.throws(()=>compileRelief({...raw,sites:[{...recipe,...change}]},fieldData));
 }
 for(const spec of batch.variants){
    assert.equal(Object.keys(spec).sort().join(),'density,name,seed');
    const {name,seed,density}=spec;
    assert(Number.isInteger(seed)&&seed>0&&seed<=0x7fffffff);
    assert(Number.isFinite(density)&&density>=.58&&density<=1.1);
    const dir=join(job,name);
    mkdirSync(dir);
    const full={...raw,sites:[{...recipe,seed,density}]};
    const plan=compileRelief(full,fieldData),site=plan.sites[0];
    assert.equal(site.id,'copper-slit');assert.equal(site.layer,'L-1');
    assert.deepEqual(site.pivot,originalPlan.sites[1].pivot);
    assert.deepEqual([...site.held].sort(),held);
    const input=join(dir,'wall.recipe.json');
    save(input,full);
    save(join(dir,'g04.recipe.json'),full.sites[0]);
    let viaFile;
    try{process.chdir(work);viaFile=await forgeRelief(field,input);}finally{process.chdir(original);}
    assert.deepEqual(viaFile,{...plan,field:pins.fieldSHA256});
    save(join(dir,'wall.plan.json'),viaFile);
    const draft=g.applySceneBatch(blank(),full.sites[0]);
    assert.deepEqual(draft.held.map(x=>x.asset).sort(),held);
    const project=draft.project;
    assert.deepEqual(g.applySceneBatch(project,full.sites[0]).unchanged,[site.id]);
    const area=project.areas[0],cut=area.caveStudy.regional.cuts[0];
    assert(area.caveStudy.preserveLegacy&&cut.seed===area.seed&&cut.seed===seed&&cut.target===site.target);
    for(const k of ['strokes','structures','features','ways','objects','removed','atmosphere'])assert.equal(area[k].length,0);
    const accepted=f.parseProject(project);
    const result=f.compiler()(accepted);f.assertReady(result);
    const warnings=result.findings.map(x=>x.code);
    assert.deepEqual(warnings,['STUDY_PLAY_REQUIRED']);
    const fp=join(dir,'study.project.json');
    save(fp,accepted);
    const districts=digest(result.districts);
    const validation=official(name,'validate',fp);
    const preview=official(name,'generate',fp,join(dir,'generated'));
    assert.deepEqual(preview,validation);
    assert.equal(digest(read(join(dir,'generated/districts.json'))),districts);
    const rawReview=official(name,'scene-plan','-',join(dir,'g04.recipe.json'),name);
    assert.equal(rawReview.report.errors,0);
    assert.deepEqual(rawReview.report.held.map(x=>x.asset).sort(),held);
    assert(!rawReview.report.releaseReady);
    assert.equal(digest(read(join(work,'.studio-build','scene-reviews',name,'districts.candidate.json'))),districts);
    jobs.push({name,seed,density,projectSHA256:sha(fp),projectData:digest(accepted),districtSHA256:districts,
       recipeSHA256:sha(input),planSHA256:sha(join(dir,'wall.plan.json')),siteData:digest(site),
       heldAssetCount:held.length,heldUsed:false,nativeRelief:true,nativeValidate:true,nativeGenerate:true,
       nativeScenePlan:true,warnings,gate:rawReview.report.state});
    console.log('NATIVE FORGE',name,site.seed,site.density,districts,rawReview.report.state);
 }
});
await withHost(host,async load=>{
 const f=await load('/studio/forge/compile.ts');
 for(const x of jobs){
    const parsed=f.parseProject(read(join(job,x.name,'study.project.json')));
    const result=f.compiler()(parsed);f.assertReady(result);
    assert.equal(digest(result.districts),x.districtSHA256,'Studio/Four compiler mismatch');
    assert.equal(digest(parsed),x.projectData);
 }
});
assert.equal(control,digest(fieldData));
assert.equal(new Set(jobs.map(x=>x.districtSHA256)).size,jobs.length);
save(join(job,'forge.json'),{schema:1,jobs,negativeRecipesRejected:6,release:false});
console.log('MATCHED STUDIO AND FOUR',jobs.length);
