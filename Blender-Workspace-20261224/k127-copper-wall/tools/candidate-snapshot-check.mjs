// CPU-only integrity probes. Synthetic failures stay inside a fresh private job.
import {readSnapshot,checkHostSources} from './candidate-server.mjs';
import {readFileSync,writeFileSync,mkdirSync,realpathSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const base=resolve(process.env.WS_JOB),input=join(base,'Candidate');
assert.equal(realpathSync(base),base);
for(const v of ['WS_STUDIO','WS_WEB','WS_GRASS','WS_E10','WS_FOUR']){
 if(process.env[v]){const s=realpathSync(process.env[v]);assert(s!==base&&!base.startsWith(s+'/'));}
}
const home=join(base,'snapshot-negative');
mkdirSync(home,{mode:0o700});
const sha=b=>createHash('sha256').update(b).digest('hex');
const original=readSnapshot(input);
const cases=[
 ['glb','From-E10B.glb',buf=>{const b=Buffer.from(buf);b[b.length-1]^=1;return b;}],
 ['receipt','registered.json',buf=>{const r=JSON.parse(buf);r.candidate.reviewed=true;return Buffer.from(JSON.stringify(r,null,2)+'\n');}],
 ['version','review-sources.json',buf=>{const r=JSON.parse(buf);r.binding.fingerprint='c'.repeat(64);return Buffer.from(JSON.stringify(r,null,2)+'\n');}]
];
const rejected=[];
for(const [label,bad,alter] of cases){
 const out=join(home,label);
 mkdirSync(out,{mode:0o700});
 for(const [,name] of cases){
   const buf=readFileSync(join(input,name));
   const copy=bad===name?alter(buf):buf;
   assert.equal(sha(copy)===sha(buf),bad!==name);
   writeFileSync(join(out,name),copy,{mode:0o600,flag:'wx'});
 }
 assert.throws(()=>readSnapshot(out),e=>e.message.includes('Revision mismatch: '+bad));
 rejected.push(label);
}
const positive=readSnapshot(input);
assert(positive.equals(original));
const proof={schema:'windstars.studio-pending.snapshot-integrity.1',snapshotSHA256:sha(positive),
  hostFiles:checkHostSources(),rejected,untouched:true,browser:'NOT RUN',runtimeNewApproved:0};
writeFileSync(join(home,'result.json'),JSON.stringify(proof,null,2)+'\n',{mode:0o600,flag:'wx'});
console.log('Snapshot checks PASS',proof);
