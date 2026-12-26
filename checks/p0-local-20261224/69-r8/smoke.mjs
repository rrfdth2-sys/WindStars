// Diagnostic only. Same production openWorld, high setting and keyboard sequence as the desktop tool.
// SwiftShader explicitly enabled here only. Shorter observation windows and a walk/flight after both Qs.
import {check} from './dash.mjs';
import {resolve,join} from 'node:path';
import {writeFileSync,mkdirSync} from 'node:fs';
import assert from 'node:assert/strict';
process.umask(0o077);
const [version,root,directory,output]=process.argv.slice(2);
assert(['65','69'].includes(version)&&process.env.CHROMIUM_BIN&&output);
mkdirSync(directory);
const args=['--disable-background-networking','--disable-background-timer-throttling','--disable-renderer-backgrounding',
 '--disable-audio-output','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader',
 '--enable-angle-features=enableParallelCompileAndLink'];
const record=await check(resolve(root),version,{directory:resolve(directory),browser:process.env.CHROMIUM_BIN,
 viewport:{width:640,height:360},args,smoke:true});
assert(record.khr&&record.engine.includes('SwiftShader'));
assert(record.rows.every(r=>r.steps===6&&r.scan===232*r.steps&&r.reused===1182*r.steps));
assert(record.segments.some(x=>x.label==='walk'&&x.ground&&x.metres>.25));
assert(record.segments.some(x=>x.label==='flight'&&x.metres>.6&&x.rise>.6));
if(version==='69')assert(record.warm&&record.queue?.state==='complete'&&record.queue.ready===record.queue.links);
writeFileSync(output,JSON.stringify(record)+'\n',{flag:'wx'});
console.log(record.summary,record.segments);
