// Keep 89's original driver, input, browser viewport, graphics settings and button checks.
import {readFileSync as read,writeFileSync as write,mkdirSync} from 'node:fs';
import {resolve,join,dirname} from 'node:path';
import {pathToFileURL,fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
process.umask(0o077);
const [prior,base,input,out]=process.argv.slice(2),here=dirname(fileURLToPath(import.meta.url));
const sha=b=>createHash('sha256').update(b).digest('hex');
const id=JSON.parse(read(join(here,'build.json')));
assert.deepEqual(id,JSON.parse(read(join(base,'identity.json'))));
let start=read(join(prior,'start.mjs'),'utf8'),trip=read(join(prior,'trip.mjs'),'utf8');
assert.equal(sha(start),'9f5d523f40af3cc2ac29b03b1b0824c4512c91fa971a8901008bd8d0ebb7d701');
assert.equal(sha(trip),'46136537d9f1af7710ecae38da70690fa418b1c05c348abcbf77efbba4a0a67c');
const sub=(k,v)=>{assert.equal(start.split(k).length,2);start=start.replace(k,()=>v)};
sub("['83','85'].includes(version)",'version==="90"');
sub("const pin=version==='85'?",'const pin='+JSON.stringify([id.launcher,id.web])+'; // ');
sub('let stop,recording=false;','let stop,recording=false,partial=false;');
sub('if(recording)return;', 'if(recording)return;partial=true;');
sub("write(join(out,'partial.json'),JSON.stringify(r),{flag:'wx'});",
    "r.errors=errors;r.seen=seen.size;r.utc=new Date().toISOString();write(join(out,'partial.json'),JSON.stringify(r),{flag:'wx'});"+
    "await page.screenshot({path:join(out,'last.png'),timeout:18000}).catch(e=>console.error('snapshot unavailable',e.message));");
sub("}catch(e){report.error=String(e.stack)", "}catch(e){if(partial){console.log('bounded prefix only')}else{report.error=String(e.stack)");
sub('process.exitCode=1}', 'process.exitCode=1}}');
sub("try{report.trace=await page.evaluate", "if(!partial)try{report.trace=await page.evaluate");
const end=trip.indexOf(" const longer=await mark('idle240'");
assert(end>0);trip=trip.slice(0,end).replaceAll("version==='85'","version==='90'")+
 " await page.screenshot({path:join(out,'last.png'),timeout:30000});\n}\n";
const dir=resolve(out);mkdirSync(dir);
const file=join(dir,'start.mjs');write(file,start,{flag:'wx'});write(join(dir,'trip.mjs'),trip,{flag:'wx'});
process.argv=[process.argv[0],file,'90',resolve(base),resolve(input),join(dir,'browser')];
await import(pathToFileURL(file));
