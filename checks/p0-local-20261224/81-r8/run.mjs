// Run the sealed 69 control via the pinned 72 test harness. No candidate code.
import assert from 'node:assert/strict';
import {readFileSync as read,writeFileSync as write} from 'node:fs';
import {resolve,join} from 'node:path';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
process.umask(0o077);
const [mode,h,k,n,b,r,seed,out]=process.argv.slice(2);
assert(['clock','trace','lease','dynamic','pin','exit'].includes(mode)&&out);
let driver=read(join(h,'native.mjs'),'utf8');
assert.equal(createHash('sha256').update(driver).digest('hex'),'004562c49186d194f17acc42dbde6441f4cede6b26ce9a3c7389d719255a7574');
const sub=(a,s)=>{assert.equal(driver.split(a).length,2,a);driver=driver.replace(a,()=>s)};
const before='mkdirSync(out);';
const clock=[
  ['      const t62=performance.now();','      const cpu81=process.threadCpuUsage(),t62=performance.now();'],
  ['      meter.end(performance.now()-t62);','      const elapsed81=performance.now()-t62,delta81=process.threadCpuUsage(cpu81);meter.end(elapsed81);report.samples.at(-1).cpu=(delta81.user+delta81.system)/1000;']
];
let edits=clock.map(e=>'edit(...'+JSON.stringify(e)+');').join('\n');
if(mode!=='clock'){
 const {add}=await import('./probe.mjs');
 edits+='\n('+add.toString()+')(edit,block,'+JSON.stringify(mode)+');';
}
sub(before,edits+'\n'+before);
const file=resolve(out+'.driver.mjs');
write(file,driver,{flag:'wx'});
const result=spawnSync(process.execPath,[file,'A','brake',k,n,b,join(b,'coach'),r,seed,out],{stdio:'inherit'});
assert.equal(result.status,0);
