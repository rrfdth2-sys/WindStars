import { mkdirSync,readFileSync,writeFileSync } from "node:fs";
import { digest } from "../tools/forge.mjs";
import { loadForge } from "../tools/forge-loader.mjs";
import assert from "node:assert/strict";
const read=p=>JSON.parse(readFileSync(p,"utf8"));
const data=read("studio/examples/g04-host-recipes.json");
const input={schema:2,world:"windstars",areas:[],prefabs:[]};
const api=await loadForge(), scenes=await loadForge("/studio/forge/scenes.ts");
const output=process.argv[2]??".studio-build/g04";
mkdirSync(output,{recursive:true});
const rows=[];
for(const c of data){
 const begin=performance.now();
 try{
  const applied=scenes.applySceneBatch(input,c), p=applied.project;
  const cache=api.compiler(), work=cache(p);
  if(!work.ok){rows.push({scene:c.template,ok:false,issues:work.findings});continue;}
  const d=api.assertReady(work);
  assert.deepEqual(cache(p).rebuilt,[],"identical area cache miss");
  assert.equal(digest(d),digest(api.assertReady(api.compiler()(p))));
  assert.deepEqual(scenes.applySceneBatch(p,c).unchanged,[c.prefix],"same recipe not idempotent");
  const change=structuredClone(c);change.seed++;
  assert.throws(()=>scenes.applySceneBatch(p,change),/保留人工设计/);
  const edited=scenes.applySceneBatch(p,change,applied.ownership);
  assert.deepEqual(edited.affected,[c.prefix]);
  const d2=api.assertReady(api.compiler()(edited.project));
  assert.notEqual(digest(d),digest(d2),"seed did not affect content");
  const s=scenes.sceneArgs(c);
  const plain=scenes.applySceneBatch(input,{...s,distribution:"natural_scatter"});
  const re=api.assertReady(api.compiler()(plain.project));
  assert.notEqual(digest(re),digest(d),"distribution did not affect content");
  writeFileSync(output+"/"+c.prefix+".project.json",JSON.stringify(p)+"\n");
  writeFileSync(output+"/"+c.prefix+".districts.json",JSON.stringify(d)+"\n");
  rows.push({scene:c.template,region:c.prefix,ok:true,data:digest(d),items:d[0].features.map(f=>f.kind),
    summary:work.summary[0],held:applied.held,issues:work.findings,timeMs:Math.round(performance.now()-begin),
    inputBytes:Buffer.byteLength(JSON.stringify(c)),projectBytes:Buffer.byteLength(JSON.stringify(p)),runtimeBytes:Buffer.byteLength(JSON.stringify(d))});
 }catch(e){rows.push({scene:c.template,ok:false,err:e.message});}
}
writeFileSync(output+"/qa-static.json",JSON.stringify(rows,null,2)+"\n");
console.log(JSON.stringify(rows.map(x=>[x.scene,x.ok,x.err??x.summary??x.issues?.slice(0,2)])));
if(rows.some(x=>!x.ok))process.exitCode=1;
