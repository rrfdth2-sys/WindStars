// Compare the independent recipe to the original and verify actual bundles.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync as read,readdirSync,lstatSync} from 'node:fs';
import {resolve,join} from 'node:path';
assert.equal(process.argv.length,7,'node gates.mjs C03_ROOT CLEAN_R8_WEB WEB55 WEB56 OFF');
const [c03,clean,p55,p56,off]=process.argv.slice(2).map(x=>resolve(x));
const sha=b=>createHash('sha256').update(b).digest('hex');
const blob=b=>createHash('sha1').update('blob '+Buffer.byteLength(b)+'\0').update(b).digest('hex');
const driver=root=>read(join(root,'tests/c03-world-motion/turn-prepare.mjs'),'utf8').replace(/\r\n/g,'\n');
const original=driver(c03),originalDriver=blob(original);
assert.equal(originalDriver,'29b3a48fbec2b9386c4b0e6e6206e9cdba69a1a1');
assert.equal(driver(off+'.driver'),original);
function inspect(dir){
  const items=readdirSync(dir,{recursive:true}).map(s=>s.replaceAll('\\','/')).sort().flatMap(name=>{
    const file=join(dir,name),meta=lstatSync(file);assert(!meta.isSymbolicLink());
    return meta.isFile()?[{name,bytes:meta.size,sha256:sha(read(file))}]:[];
  });
  const receipt=read(dir+'.receipt.json'),snapshot=JSON.parse(receipt);
  const manifest={files:items.length,bytes:items.reduce((n,f)=>n+f.bytes,0),sha256:sha(JSON.stringify(items))};
  assert.deepEqual(snapshot.result,manifest);assert.equal(snapshot.android,'NOT RUN');assert.equal(snapshot.signing,'NOT RUN');
  const js=items.map(v=>v.name).filter(s=>s.startsWith('assets/')&&s.endsWith('.js')).map(f=>read(join(dir,f),'utf8'));
  const count=k=>js.filter(s=>s.includes(k)).length;
  // Count the defining module only. A read-only reference in the trace
  // module is not an owner. Live mode is checked again in the browser.
  const owners={legacy:count('m02ForgeCold'),sealed:count('"__p0SealedRead"'),guarded:count('"__p0Guard53"'),
    trace:count('"__p0Frames55"')};
  return {proof:count('"__p0Query56"'),manifest,receipt:sha(receipt),source:snapshot.source,static:items.filter(v=>!v.name.startsWith('assets/')&&v.name!=='index.html'),owners};
}
const baseline=inspect(clean),negative=inspect(off);
assert.equal(baseline.manifest.sha256,'72eaf861ab7037f0e7b4f7d47fc77b2d1f3f3343cebc7b6fa0c3bdb29be5e98d');
assert.equal(baseline.static.length,70);assert.deepEqual(negative.static,baseline.static);assert.deepEqual(negative.source,baseline.source);
assert.deepEqual(baseline.owners,{legacy:1,sealed:0,guarded:0,trace:0});assert.deepEqual(negative.owners,baseline.owners);
const compact=({manifest,receipt,owners})=>({manifest,receipt,owners});
assert.deepEqual([baseline.proof,negative.proof],[0,0]);
const modes=[];
for(const [mode,dir] of [[55,p55],[56,p56]]){
  const build=driver(dir+'.driver'),keys=['SEALED_CELLS','FINE_SEALED','SOLVER_REGIONS','LOCAL_INDEX','LOCAL_RAYS',
    'DOCK_SWEEP','DOCK_LEAVES','FORGE_51','FORGE_52','BENCH55'];
  keys.push('FORGE_54','FORGE_55');
  if(mode===56)keys.push('FORGE_56');
  assert.equal(build,original.replace("VITE_WS_PRIVATE_FORGE_COLD_COHORT:'1'",keys.map(k=>"VITE_WS_PRIVATE_P0_"+k+":'1'").join(',')));
  const actual=inspect(dir);
  assert.deepEqual(actual.static,baseline.static);assert.deepEqual(actual.source,baseline.source);
  assert.deepEqual(actual.owners,{legacy:0,sealed:1,guarded:1,trace:1});
  assert.equal(actual.proof,mode===56?1:0);
  modes.push({mode,proof:actual.proof,driver:blob(build),keys,...compact(actual)});
}
assert.equal(new Set(modes.map(x=>x.manifest.sha256)).size,2);
console.log(JSON.stringify({scope:'Isolated R8 recipe and manifests. See Web observations for live modes.',
  originalDriver,baselineProof:baseline.proof,offProof:negative.proof,staticIdentical:baseline.static.length,baseline:compact(baseline),modes,off:compact(negative),
  offByteIdentical:baseline.manifest.sha256===negative.manifest.sha256},null,2));
