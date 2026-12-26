// Compare the actual C03 recipe, disposable P0 driver and a negative
// control built on the patched copy with all four gate variables inherited.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync as read,readdirSync,lstatSync } from 'node:fs';
import { resolve,join } from 'node:path';
assert.equal(process.argv.length,6,'node gates.mjs C03_ROOT R8_CLEAN_WEB P0_WEB OFF_WEB');
const [c03,clean,p0,off]=process.argv.slice(2).map(x=>resolve(x));
const sha=b=>createHash('sha256').update(b).digest('hex');
const blob=b=>createHash('sha1').update('blob '+Buffer.byteLength(b)+'\0').update(b).digest('hex');
const file='tests/c03-world-motion/turn-prepare.mjs';
const readDriver=root=>read(join(root,file),'utf8').replace(/\r\n/g,'\n');
const base=readDriver(c03),driver=readDriver(p0+'.driver');
assert.equal(blob(base),'29b3a48fbec2b9386c4b0e6e6206e9cdba69a1a1');
assert.equal(readDriver(off+'.driver'),base);
const keys=[...driver.matchAll(/VITE_WS_PRIVATE_P0_([A-Z0-9_]+):'1'/g)].map(x=>x[1]);
assert.deepEqual(keys,['SEALED_CELLS','FINE_SEALED','SOLVER_REGIONS','LOCAL_INDEX','LOCAL_RAYS',
  'DOCK_SWEEP','DOCK_LEAVES','FORGE_51','FORGE_52','FORGE_54']);
assert.equal(driver,base.replace("VITE_WS_PRIVATE_FORGE_COLD_COHORT:'1'",keys.map(k=>"VITE_WS_PRIVATE_P0_"+k+":'1'").join(',')));
function check(dir){
  const files=readdirSync(dir,{recursive:true}).map(s=>s.replaceAll('\\','/')).sort().flatMap(name=>{
    const path=join(dir,name),meta=lstatSync(path);assert(!meta.isSymbolicLink());
    return meta.isFile()?[{name,bytes:meta.size,sha256:sha(read(path))}]:[];
  });
  const receipt=read(dir+'.receipt.json'),data=JSON.parse(receipt);
  const manifest={files:files.length,bytes:files.reduce((n,f)=>n+f.bytes,0),sha256:sha(JSON.stringify(files))};
  assert.deepEqual(data.result,manifest);assert.equal(data.android,'NOT RUN');assert.equal(data.signing,'NOT RUN');
  const chunks=files.map(v=>v.name).filter(s=>s.startsWith('assets/')&&s.endsWith('.js'));
  const code=chunks.map(n=>read(join(dir,n),'utf8'));
  const count=needle=>code.filter(src=>src.includes(needle)).length;
  const owners={legacy:count('m02ForgeCold'),sealed:count('__p0SealedRead'),guarded:count('__p0Guard53')};
  return {manifest,receipt:sha(receipt),source:data.source,static:files.filter(v=>!v.name.startsWith('assets/')&&v.name!=='index.html'),owners};
}
const a=check(clean),b=check(p0),c=check(off);
assert.equal(a.manifest.sha256,'72eaf861ab7037f0e7b4f7d47fc77b2d1f3f3343cebc7b6fa0c3bdb29be5e98d');
assert.deepEqual(b.source,a.source);assert.deepEqual(c.source,a.source);
assert.equal(a.static.length,70);assert.deepEqual(b.static,a.static);assert.deepEqual(c.static,a.static);
assert.deepEqual(a.owners,{legacy:1,sealed:0,guarded:0});assert.deepEqual(c.owners,a.owners);
assert.deepEqual(b.owners,{legacy:0,sealed:1,guarded:1});
const compact=({manifest,receipt,owners})=>({manifest,receipt,owners});
console.log(JSON.stringify({scope:'Private build outputs and JS observer definitions, no browser timing',
  originalDriver:blob(base),p0Driver:blob(driver),p0AllowList:keys,staticIdentical:a.static.length,
  clean:compact(a),p0:compact(b),off:compact(c),offByteIdentical:a.manifest.sha256===c.manifest.sha256,
  offReceiptIdentical:a.receipt===c.receipt},null,2));
