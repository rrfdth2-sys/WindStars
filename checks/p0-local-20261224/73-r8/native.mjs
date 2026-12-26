// Extend the archived driver. No substitutions in the timed game runtime.
import assert from 'node:assert/strict';
import {readFileSync as read,writeFileSync as write} from 'node:fs';
import {join,resolve} from 'node:path';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
process.umask(0o077);
const [arm,lane,archive,checks,seal,base,root,rec,seed,out]=process.argv.slice(2);
assert(['A','B','C'].includes(arm)&&['brake','trip','shadow','fault','probe'].includes(lane)&&out);
const sha=b=>createHash('sha256').update(b).digest('hex');
const ids={A:'87aa56313129457671257ca308a2fafa9a08ff3c3e49364aa21604533746c82f',...{"B":"57d0df8b382fd91d1f3c0f9acc57aecb936112ea86f9ec3c389cb439bdce0ecc","C":"5b50d374229e6d23d575259174f55923f08475d41dab4e7e24e730e3a8e3b1d1"}};
const source=read(join(archive,'native.mjs'),'utf8');
assert.equal(sha(source),'004562c49186d194f17acc42dbde6441f4cede6b26ce9a3c7389d719255a7574');
let script=source;
function sub(a,b){assert.equal(script.split(a).length,2,a);script=script.replace(a,()=>b)}
sub('c00e9c8e2dae55065ae75fa74569572ba42495416d79825c020c863b0a35baf0',ids[arm]);
sub("PRIVATE_P0_TRIP_72: \"'+(arm==='B'?1:0)+'\",", 'PRIVATE_P0_TRIP_72: "'+(arm==='C'?1:0)+'", PRIVATE_P0_EAST_73: "'+(arm==='A'?0:1)+'",');
const overlay=arm==='C';
if(lane==='fault')assert.equal(arm,'C');
if(lane==='probe')assert.equal(arm,'A');
if(['shadow','fault','probe'].includes(lane)||overlay){
 const {instrument}=await import('./instrument.mjs');
 sub('mkdirSync(out);',instrument(arm,lane)+'\nmkdirSync(out);');
}
sub('r.arm72=arm;r.lane72=lane;', 'r.arm73="'+arm+'";r.lane73="'+lane+'";');
const p=resolve(out+'.driver.mjs');
write(p,script,{flag:'wx'});
const args=[arm==='A'?'A':'B',lane==='trip'?'trip':'brake',checks,seal,base,root,rec,seed,out];
const result=spawnSync(process.execPath,[p,...args],{stdio:'inherit'});
assert.equal(result.status,0);
