// Keep the packaged observer and timing rules. Use just the four cold
// views in first-visit order, then repeat them without closing the world.
import assert from 'node:assert/strict';
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {dirname,join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
process.umask(0o077);
const [root,work,out]=process.argv.slice(2).map(p=>resolve(p));
mkdirSync(work);
const here=dirname(fileURLToPath(import.meta.url)),read=k=>readFileSync(join(here,k),'utf8');
const once=(s,a,b)=>{assert.equal(s.split(a).length,2,a);return s.replace(a,b)};
const route='[65,130,195,130,65,0,-65,-130,-195,-130,-65,0]',four='[65,130,195,-65]';
let p=once(read('probe.mjs'),route,four);
p=once(p,"'survey','rush','snap'","'survey','rush','snap','clusters'");
let r=once(read('report.mjs'),route,four);
r=once(r,'[1,3,12].includes(count)','[4].includes(count)');
r=once(r,'count===12?frame(moved[11].i+1).at:null','frame(moved[count-1].i+1).at');
for(const [name,s] of [['probe.mjs',p],['report.mjs',r]])writeFileSync(join(work,name),s,{flag:'wx'});
const call=(script,...a)=>{
 const run=spawnSync(process.execPath,[join(work,script),...a],{stdio:'inherit'});
 if(run.error)throw run.error;assert.equal(run.status,0);
};
const dir=join(work,'run');
call('probe.mjs',root,dir,'khr','1','clusters','0','2');
call('report.mjs',join(dir,'raw.json'),out);
