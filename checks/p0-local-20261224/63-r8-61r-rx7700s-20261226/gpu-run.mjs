// node gpu-run.mjs <61-R> <target> <new report folder> [1|2]
import assert from 'node:assert/strict';
import {tmpdir} from 'node:os';
import {mkdtempSync,mkdirSync,copyFileSync,constants} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {resolve,join} from 'node:path';
const [bundle,game,dest,q='1']=process.argv.slice(2);
assert(['1','2'].includes(q));
const folder=resolve(dest);
mkdirSync(folder);
const profileParent=join(mkdtempSync(join(tmpdir(),'WS63-')),'test');
const env={...process.env};
delete env.CHROMIUM_BIN;
const gpu=new URL('./gpu.mjs',import.meta.url).href;
console.log(new Date().toISOString(),'Q'+q);
const r=spawnSync(process.execPath,['--import',gpu,resolve(bundle,'probe.mjs'),resolve(game),
 profileParent,'native',q,'detail','0','2','summary'],{env,stdio:'inherit'});
if(r.error)throw r.error;
for(const file of ['summary.json','gpu.json']){
 const from=join(profileParent,file);
 try{copyFileSync(from,join(folder,file),constants.COPYFILE_EXCL)}
 catch(e){console.error(file,e.code);process.exitCode=1}
}
assert.equal(r.status,0);
console.log(new Date().toISOString(),'finished');
