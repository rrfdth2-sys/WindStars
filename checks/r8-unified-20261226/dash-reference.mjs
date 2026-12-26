// Quantify the intentional ground Q against unmodified pre-P0 R8.
// This is a separate diagnostic process. No source, position or timing edits.
import assert from 'node:assert/strict';
import {mkdirSync,readFileSync,writeFileSync,realpathSync,readdirSync,copyFileSync,symlinkSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {join,resolve,dirname} from 'node:path';
import {pin,source,sub,text,sha,json,save,baseEnv,recovery,runtime,here} from './inputs.mjs';
const [old,work,rec,seed,out]=process.argv.slice(2).map(x=>resolve(x));
assert.equal(process.argv.length,7,'node dash-reference.mjs ORIGINAL_R8 WORK RECOVERY SYNTHETIC_SEED NEW_OUT');
process.umask(0o077);
const before=source(old),meta=json(join(here,'source.json'));
assert.equal(before.sha256,meta.clean);assert.equal(before.count,829);
assert.equal(sha(readFileSync(seed)),pin.reference.syntheticSeed);
const web=recovery(rec);
const test=join(work,'dash'),target=json(join(test,'receipt.json'));
assert.equal(target.state,'PASS_DASH');assert.equal(target.source,pin.result.sha256);
let code=text(join(test,'yard.mjs'));const host=text(join(test,'host.ts'));
assert.equal(sha(code+host),target.test);
assert.equal(sha(host),'ec3698a99b01d1c6524917e3342c70f653506d7b13c0cc9814f253b4599770ef');
assert.equal(sha(code),'c35ac34ae78afc4d7f8baca68d7112dfec85be52e2fe4ee302eae92589a7d64f');
mkdirSync(out);const root=join(out,'reference');mkdirSync(root);
for(const k of Object.keys(before.files)){
  const f=join(root,k);mkdirSync(dirname(f),{recursive:true});copyFileSync(join(old,k),f);
}
mkdirSync(join(root,'node_modules'));
for(const k of readdirSync(join(old,'node_modules')).filter(k=>!k.startsWith('.'))){
  symlinkSync(realpathSync(join(old,'node_modules',k)),join(root,'node_modules',k),'junction');
}
assert.deepEqual(source(root),before);
const change=(a,b)=>{code=sub(code,a,b)};
const block=(a,b,replacement)=>{
  const i=code.indexOf(a),j=code.indexOf(b,i+1);assert(i>=0&&j>i,a);
  change(code.slice(i,j),replacement+'\n');
};
change(target.inputs.manifest,pin.reference.web);
change(target.source,before.sha256);
change("R8-57.1 P0-56 + M02-48 + C03 joint + M02-49,","Original R8 / empty meadow / intentional Q,");
change("  ..."+JSON.stringify(runtime('coach'))+",","  PRIVATE_FORGE_COLD_COHORT: '1',");
change("    coachLook:()=>io.read().yaw,\n",'');
block('  (await mod("world/sealed-cells"))','  const w=phys.world,stepWorld=w.step;',[
 "  (await mod('cartography/m02-forge-cold-cohort.local')).armColdForge(phys, canvas);",
 "  const cold=readout('m02ForgeCold');assert(cold.armed&&cold.retained===52211);",
 "  assert(!canvas.__p0Query56&&!canvas.__p0Guard53&&!initial);",
 "  report.reference={cold,owners:owners.owners,closed:!forge.routable,empty:true};",
 "  let observe=()=>{};"
].join('\n'));
const start="    assert(!game.air&&phys.grounded&&!rail.busy()&&game.courtSkills&&game.queue.length===0);";
const i=code.indexOf(start),j=code.indexOf("  }else if(lane==='fault'){",i);
assert(i>0&&j>i);
const active=code.slice(i,j);
block('// This block runs inside the pinned C03 yard harness.', '} catch (e) {',[
 "  tick(24,4);",
 "  const tapKey=k=>{io.keyboard(k,true);io.keyboard(k,false)};",
 "  const keysOK=()=>old.length;",
 "  const mark=(name,row)=>note(name,{position:game.p.toArray().map(round),grounded:phys.grounded,...row});",
 active,
 "  report.path={worldSteps};report.state='PASS_REFERENCE_DASH';"
].join('\n'));
writeFileSync(join(out,'yard.mjs'),code,{flag:'wx'});
writeFileSync(join(out,'host.ts'),host,{flag:'wx'});
const run=spawnSync(process.execPath,[join(out,'yard.mjs'),root,web,join(rec,'field-habitat-v1/districts.json'),join(rec,'flora.json'),seed],
  {cwd:out,env:baseEnv(),encoding:'utf8',stdio:['ignore','pipe',2]});
const row=run.stdout.split('\n').find(s=>s.startsWith('C03_REPORT '));assert(row,'reference early stop');
const ref=JSON.parse(row.slice(11));save(join(out,'receipt.json'),ref);
assert.equal(run.status,0,ref.error);assert.equal(ref.state,'PASS_REFERENCE_DASH');
assert.deepEqual(source(old),before);assert.deepEqual(source(root),before);
const {p0,...candidate}=target.events.find(x=>x.s==='legal-dash');
const reference=ref.events.find(x=>x.s==='legal-dash');
const proof={referenceSource:before.sha256,referenceWeb:pin.reference.web,candidateSource:pin.result.sha256,
 candidateWeb:target.inputs.manifest,reference,candidate,firstFallback:target.firstFallback,referenceSteps:ref.path.worldSteps,
 candidateSteps:target.path.worldSteps,first35RoundedPositionsMatch:reference.positions===candidate.positions,
 finalDifferenceM:Math.hypot(...candidate.position.map((v,i)=>v-reference.position[i]))};
save(join(out,'comparison.json'),proof);
console.log(JSON.stringify(proof,null,2));
assert.deepEqual(candidate.actions,reference.actions);assert.deepEqual(candidate.hits,reference.hits);
assert.equal(proof.candidateSteps,proof.referenceSteps);assert(proof.finalDifferenceM<.001);
