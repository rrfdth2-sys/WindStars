import {join} from 'node:path';
import assert from 'node:assert/strict';
import {save,read,job,four,withHost,withRock,raw,recipe,sha,digest} from './context.mjs';
import {bank,assemble} from './wall.mjs';

const {jobs}=read(join(job,'forge.json')),auth=read(join(job,'studio.json'));
const pins=read(join(job,'pins.json'));
const bucket=bank(),cases=[],stats=[];
let control,triangles;
const projects=new Map();
// Validate the downloaded studies in a clean authoring host. Core runtime
// layout subsequently includes all private district features from the trial.
await withHost(four,async load=>{
 const forge=await load('/studio/forge/compile.ts');
 for(const meta of jobs){
   const parsed=forge.parseProject(read(join(job,meta.name,'studio-export.project.json')));
   const result=forge.compiler()(parsed);
   forge.assertReady(result);
   assert.equal(digest(result.districts),meta.districtSHA256);
   assert.equal(digest(parsed),meta.projectData);
   projects.set(meta.name,parsed);
 }
});
await withRock(async h=>{
 assert.equal(h.tris,32046,'wrong shell');
 triangles=h.tris;
 control=assemble(bucket,h,h.compileRelief(raw,h.districts).sites[1],true);
 for(const [i,meta] of jobs.entries()){
    const dir=join(job,meta.name),fromStudio=join(dir,'studio-export.project.json');
    const rec=join(dir,'wall.recipe.json'),plan=join(dir,'wall.plan.json');
    assert.equal(auth.projects[i].downloadSHA256,sha(fromStudio));
    assert.equal(meta.recipeSHA256,sha(rec));assert.equal(meta.planSHA256,sha(plan));
    const parsed=projects.get(meta.name);
    assert.deepEqual(parsed,read(fromStudio));
    const area=parsed.areas[0],cut=area.caveStudy.regional.cuts[0],seed=cut.seed;
    const config=read(rec);
    assert.deepEqual(config.sites,[{...recipe,seed,density:meta.density}]);
    assert(area.seed===seed&&seed===meta.seed&&cut.target===recipe.target);
    const rebuilt=h.compileRelief(config,h.districts);
    // JSON encodes the original east tangent's signed -0 as 0.
    assert.deepEqual(JSON.parse(JSON.stringify({...rebuilt,field:pins.fieldSHA256})),read(plan));
    const site=rebuilt.sites[0];
    assert.equal(digest(site),meta.siteData);
    const value=assemble(bucket,h,site);
    const repeated=assemble(bank(),h,site);
    assert.equal(digest(repeated),digest(value),'non-deterministic build');
    const {report,...model}=value;
    stats.push({name:meta.name,...report,repeatSHA256:digest(value)});
    cases.push({name:meta.name,...model,projectHash:meta.projectData,
       projectFile:sha(fromStudio),districtHash:meta.districtSHA256,recipeHash:meta.recipeSHA256,seed,density:meta.density});
    console.log('WALL',meta.name,report.nearCrystals,report.levels.map(x=>[x.triangles,x.connected,x.floating,x.walkwayMarginM]));
 }
});
assert.equal(new Set(cases.map(x=>x.rawSignature)).size,cases.length,'seeds did not change geometry');
const data={schema:'windstars.copper-wall.1',base:pins.base,template:pins.templateSHA256,control,models:bucket.models,cases};
const file=join(job,'assembly.json');
save(file,JSON.stringify(data)+'\n');
save(join(job,'support.json'),{schema:1,assemblySHA256:sha(file),shellTriangles:triangles,
  input:'original Studio download + M04-B recipe',proof:'separate triangle contact graphs at both LODs',cases:stats,
  differentSeedGeometry:cases.length>1,release:false});
console.log('NATIVE SUPPORT PASS',cases.length,sha(file));
