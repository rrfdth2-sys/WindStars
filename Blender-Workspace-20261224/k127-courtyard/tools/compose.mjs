// Pin the real G04 composition and old reference; each variant is a separate project.
import {join,resolve} from 'node:path';
import assert from 'node:assert/strict';
import {existsSync, mkdirSync} from 'node:fs';
import {withForge,source,json,digest,hash,sha,work,root,keep} from './bridge.mjs';
import {recipe,survey} from './survey.mjs';

const cfg=json(process.argv[2]?resolve(process.argv[2]):join(root,'tools/batch.json'));
const meta=json(join(work,'sources.json'));
assert(cfg.schema===1&&cfg.template===recipe.template&&cfg.variants.length>0&&cfg.variants.length<=4);
const ids=cfg.variants.map(v=>v.name);
assert(new Set(ids).size===ids.length&&ids.every(x=>/^[a-z][a-z0-9-]{1,23}$/.test(x)));
const blank=()=>({schema:2,world:'windstars',areas:[],prefabs:[]});
const results=[];
await withForge(async load=>{
 const forge=await load(),g=await load('/studio/forge/scenes.ts');
 const {makePrefab,placePrefab}=await load('/studio/forge/objects.ts');
 const {clearance,footprint,radius}=await load('/studio/forge/scatter.ts');
 const reg=await load('/src/resources/registry.ts');
 const orig=g.applySceneBatch(blank(),recipe).project;
 const control=forge.compiler()(orig);forge.assertReady(control);
 const prior=digest(control.districts);
 assert.equal(prior,'a434895ba0442969050d83aa483a37ca83bb808775b6fa48c78fef1de3e12e22');
 const options=await survey(load);
 const site=options[0];assert(site,'No reviewed site in G04 neighbourhood');
 assert.throws(()=>g.sceneArgs({...recipe,density:100}));
 assert.throws(()=>g.sceneArgs({...recipe,layer:'L-2'}));
 assert.throws(()=>g.applySceneBatch(blank(),[recipe,recipe]));
 for(const spec of cfg.variants){
   const {name,title,seed,density,width,margin,props,greenery}=spec;
   assert.equal(Object.keys(spec).length,8);
   assert(typeof title==='string'&&title.length>=1&&title.length<=26);
   assert(Number.isInteger(seed)&&seed>=0&&seed<=0xffffffff);
   assert(density>=.5&&density<=1&&width>=2.8&&width<=3.5&&margin>=.6&&margin<=1.2);
   for(const [role,names] of Object.entries({props,greenery})){
     assert(Array.isArray(names)&&names.length);
     for(const n of names){
       assert(recipe.assetMix[role].includes(n),'outside the original G04 palette');
       const item=reg.requireApproved(n);assert(item.approved&&item.license==='CC0-1.0');
     }
   }
   const raw={...recipe,center:site.center,seed,density,assetMix:{props,greenery},roadClearance:{width,margin}};
   const config=g.sceneArgs(raw);
   const composed=g.applySceneBatch(blank(),config);
   assert.equal(composed.held.length,0);
   const doc=composed.project;
   assert.deepEqual(g.applySceneBatch(doc,config).unchanged,[recipe.prefix]);
   const edited=structuredClone(doc);edited.areas[0].title+=' *';
   assert.throws(()=>g.applySceneBatch(edited,{...config,seed:(seed+1)>>>0},composed.ownership),/保留人工设计/);
   const cmp=forge.compiler(),compiled=cmp(doc);
   forge.assertReady(compiled);
   const {district,selected,terrain}=compiled.results[0];
   assert.equal(compiled.summary[0].editedMeters,0);
   assert.equal(district.structures.length,1);
   const hall=district.structures[0];assert.equal(hall.kind,'hall');
   assert.equal(hall.at[3],'L0');
   assert.equal(district.ways.length,1);assert.equal(district.ways[0].kind,'paving');
   const warnings=compiled.findings.map(t=>t.code);
   assert(warnings.every(c=>c==='ART_REVIEW'),'Hold for current host checks: '+warnings);
   const count=2*Math.round(8*density);
   assert.equal(selected.length,count);
   const distances=[];
   for(const m of selected){
     const a=reg.requireApproved(m.model),r=footprint(a,m.scale);
     assert(terrain.inside(m.at[0],m.at[2],r));
     assert(!clearance(m.at,r,[],district.ways));
     assert(Math.abs(terrain.y(m.at[0],m.at[2])-m.at[1])<=.001);
     for(const p of district.ways[0].points)
       distances.push(Math.hypot(p[0]-m.at[0],p[2]-m.at[2])-r-district.ways[0].width*.5);
   }
   assert(!clearance(hall.at,radius(hall),[],district.ways));
   const prefab=makePrefab(doc,selected,title);
   const reloaded=forge.parseProject(JSON.parse(JSON.stringify(doc)));
   const rebuilt=forge.compiler()(reloaded);forge.assertReady(rebuilt);
   assert.equal(digest(compiled.districts),digest(rebuilt.districts));
   assert.deepEqual(cmp(doc).rebuilt,[]);
   // Reuse the actual group in a throwaway copy, removing only its generated rows.
   const repeat=structuredClone(reloaded),a=repeat.areas[0];
   assert.equal(a.templates.length,2);
   const target=[0,1,2].map(i=>selected.reduce((n,o)=>n+o.at[i],0)/selected.length);
   a.templates=[];
   const placed=placePrefab(a,repeat.prefabs[0],[...target,'L0'],{ground:true},terrain.y);
   const test=forge.compiler()(repeat);forge.assertReady(test);
   assert.equal(test.results[0].selected.length,selected.length);
   let delta=0;
   for(const [i,copy] of placed.entries()){
     const orig=selected[i];assert.equal(copy.model,orig.model);assert.equal(copy.solid,orig.solid);
     for(let k=0;k<3;k++)delta=Math.max(delta,Math.abs(copy.at[k]-orig.at[k]));
   }
   assert(delta<=.0011);
   const out=join(work,name);mkdirSync(out,{recursive:true});
   keep(join(out,'scene.project.json'),reloaded);keep(join(out,'g04.recipe.json'),config);
   keep(join(out,'area.json'),rebuilt.districts);
   const result={name,bodySHA256:digest(reloaded),projectSHA256:sha(join(out,'scene.project.json')),
     recipeSHA256:sha(join(out,'g04.recipe.json')),districtSHA256:digest(rebuilt.districts),
     nativeGenerated:true,unchangedOnRepeat:true,handEditsProtected:true,compiledTwice:true,
     grouped:prefab.members.length,restamped:placed.length,restampMaxDeltaM:delta,
     minimumSampledRoadGapM:Math.min(...distances),surfaceEdits:0,held:composed.held.length,warnings};
   console.log('G04',name,result.grouped,result.minimumSampledRoadGapM,selected.map(m=>m.model).join(','));
   results.push(result);
 }
 assert.equal(new Set(results.map(x=>x.districtSHA256)).size,results.length);
 keep(join(work,'batch.json'),{schema:1,source:meta.base,controlSHA256:prior,site,results,worldChanged:false,routeGrant:false});
});
