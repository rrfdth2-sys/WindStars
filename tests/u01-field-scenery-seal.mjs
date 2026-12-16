// Static / L0 only. Verify one production composition against the measured
// single-feature candidates and original terrain; not a WebGL/Android test.
// node tests/u01-field-scenery-seal.mjs <off Web> <composed Web> <exact original districts.json>
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync as read,readdirSync,lstatSync} from 'node:fs';
import {dirname,join} from 'node:path';
import {u01FieldSceneryMode} from '../tools/u01-field-scenery-mode.mjs';

const [control,variant,terrain]=process.argv.slice(2);assert(control&&variant&&terrain);
const sha=b=>createHash('sha256').update(b).digest('hex'),json=p=>JSON.parse(read(p));
const field=json('checks/u01/g-field-margin.json'),pixels=json('checks/u01/g-dwelling-pixels.json');
const court=json('checks/u01/g15-court-prop-verified.json'),archive=json('checks/u01/g-field-unsigned-apk.json');
const build=root=>{
 const spec=readdirSync(root,{recursive:true}).sort().flatMap(name=>{
  const p=join(root,name),s=lstatSync(p);assert(!s.isSymbolicLink());
  return s.isFile()?[{name,bytes:s.size,sha256:sha(read(p))}]:[];
 });
 const {source,result}=json(root+'.receipt.json');
 assert.deepEqual(result,{files:spec.length,bytes:spec.reduce((n,r)=>n+r.bytes,0),sha256:sha(JSON.stringify(spec))});
 return {source,result,spec};
};
const a=build(control),b=build(variant);
assert.deepEqual(a.result,field.runtime.candidate);
assert.deepEqual(a.result,archive.containedWeb);
assert.deepEqual(a.result,pixels.before);
assert.deepEqual(a.result,court.control);
const {fieldSceneryComposition:composed,dwellingPixels:lease,courtG15:prop,...source}=b.source;
assert.equal(composed,'G-field-margin+F08-dwellings+G15-one-court-v1');
assert.equal(lease,'F08-shared-dwelling-PNG-v1');assert.deepEqual(source,a.source);
assert.equal(source.world,sha(read(terrain)));assert.equal(source.world,field.protectedTerrainAndWater);
assert.equal(source.sceneryDerivative,field.stockSceneryGLB);assert.equal(source.saveScope,'read-only-v2-to-u01-g-v1');
assert.equal(prop.instance,court.media.instance);assert.equal(prop.catalog,court.media.asset);
assert.equal(prop.sha256,court.media.bundledGLB);assert.equal(prop.collision,false);
const authored=r=>r.spec.filter(x=>x.name!=='index.html'&&!x.name.startsWith('assets/'));
const stock=authored(a),issued=authored(b),woodpile=issued.filter(r=>r.name===prop.resource);
assert.deepEqual(woodpile,[{name:prop.resource,bytes:court.media.extraGLBBytes,sha256:court.media.bundledGLB}]);
assert.equal(stock.length,68);assert.deepEqual(issued.filter(x=>x.name!==prop.resource),stock);
const chunks=b.spec.map(r=>r.name).filter(n=>n.startsWith('assets/'));
for(const name of ['rustic-pixels','g15-court-prop']){
 assert.equal(chunks.filter(n=>n.startsWith('assets/'+name+'-')).length,1);
 assert(!a.spec.some(r=>r.name.startsWith('assets/'+name+'-')));
}
const entry=(root,record)=>{
 const main=record.spec.find(r=>/^assets\/index-.*\.js$/.test(r.name));
 assert(main);return read(join(root,main.name),'utf8');
};
const off=entry(control,a),on=entry(variant,b);
const storageKeys=['windstars.save.2','wind-stars-v1','windstars.backup.pre2',
 'windstars.backup.import','windstars.u01-g-copy-v2.','windstars.u01-g-copy-v2.wayfinding.1'];
for(const k of storageKeys)assert(off.includes(k)&&on.includes(k),'lost candidate save/old input key');
const placement=read(variant+'.instances.json');
assert.equal(sha(placement),source.surfaceFlora);assert.equal(source.surfaceFlora,field.plantBindings.combinedPayload);
assert(placement.equals(read(control+'.instances.json')));
const plants=JSON.parse(placement);
const oldDistricts=json(terrain);
const oldIDs=new Set(oldDistricts.flatMap(d=>[d.id,...d.features.map(f=>f.id),...d.ways.map(f=>f.id),...d.structures.map(f=>f.id)]));
const baseFlora=oldDistricts.find(d=>d.id==='creekwind').features.filter(f=>f.kind==='model');
assert.equal(baseFlora.length,28);assert.equal(plants.length,51);assert.equal(source.fieldMargin.additional,18);
const ids=new Set();
for(const p of plants){
 assert(p.kind==='model'&&p.solid===false&&!ids.has(p.id)&&!oldIDs.has(p.id));
 assert.equal(p.points.length,1);assert(p.points[0].slice(0,3).every(Number.isFinite));assert.equal(p.points[0][3],'L0');
 ids.add(p.id);
}
assert(!ids.has(prop.instance)&&!oldIDs.has(prop.instance));
const stage=json(variant+'.scenery.json');
assert.equal(stage.protectedFieldsByteSemantics,'unchanged after removing exactly the additions');
assert.equal(stage.scenes.textureObjectsAdded,0);assert.equal(stage.combinedInstances,51);
const knownPlants=Object.values(field.plantBindings.extraIDs).flat().sort();
assert.deepEqual(plants.slice(33).map(r=>r.id).sort(),knownPlants);
const allPlantModels=[...new Set([...baseFlora,...plants].map(f=>f.model))].sort();
assert.equal(allPlantModels.length,5);
const opts=['WS_U01_G_FIELD_SCENERY','WS_U01_DWELLING_PIXELS','WS_U01_G15_COURT'];
for(const [i,mode] of [{composed:true,pixels:true,g15:true},{composed:false,pixels:true,g15:false},{composed:false,pixels:false,g15:true}].entries()){
 assert.deepEqual(u01FieldSceneryMode({[opts[i]]:'1'}),mode);
 assert.throws(()=>u01FieldSceneryMode({[opts[i]]:'yes'}),/Invalid private/);
 assert.throws(()=>u01FieldSceneryMode({[opts[i]]:'1',[opts[(i+1)%3]]:'1'}),/dedicated composed recipe/);
}
assert.deepEqual(u01FieldSceneryMode({}),{composed:false,pixels:false,g15:false});
const negatives=[
 ['no-field','exact field batch'],['no-asset','explicit local asset'],
 ['mixed-recipes','dedicated composed recipe'],['wrong-asset','wrong private G15 prop']
].map(([name,expected])=>{
 const log=read(join(dirname(variant),name+'.log'));
 assert(log.includes(Buffer.from(expected)));
 return {name,expected};
});
const fixture=JSON.parse(execFileSync(process.execPath,['tests/u01-v2-scope.mjs','--g']));
assert.equal(fixture.status,'PASS');assert.equal(fixture.candidatePrefix,'windstars.u01-g-copy-v2.');
assert.equal(fixture.cases.length,30);
console.log(JSON.stringify({
 schema:'windstars.u01.g-field-scenery-composed/1',stage:'PASS production build and L0 composition only',
 selector:opts[0]+'=1 with exact private G field and previously reviewed local prop; unset selector and prop-path request to recover exact G field',
 source,control:a.result,variant:b.result,additiveBytes:b.result.bytes-a.result.bytes,
 scene:{originalCreekwindPlants:28,previousEastPlants:33,mergedFieldPlants:18,totalPlantBindings:79,
  existingPlantModelIDs:allPlantModels,addedPrivateProp:prop,unchangedStockFiles:stock.length,
  resourceDuplicatesAdded:0,railGeometryChanged:false,saveSchemaChanged:false},
 evidenceReuse:{fieldRecord:sha(read('checks/u01/g-field-margin.json')),
  dwellingRecord:sha(read('checks/u01/g-dwelling-pixels.json')),courtRecord:sha(read('checks/u01/g15-court-prop-verified.json')),
  limits:'These prior single-feature receipts do not claim joint WebGL or phone performance.'},
 verifiedSaveKeyStrings:storageKeys,l1SyntheticSave:{prefix:fixture.candidatePrefix,cases:fixture.cases.length,inputs:fixture.inputs},
 fieldStageSha256:sha(read(variant+'.scenery.json')),
 compositionBuild:sha(read(variant+'.receipt.json')),gateMatrix:'PASS',negativeBuildCases:negatives,
 jointWebTouch:'NOT RUN',android:'NOT RUN',release:'HOLD',package:'NOT BUILT',signing:'NOT RUN'
},null,2));
