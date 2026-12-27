// Derive only the test driver. Neither the archived driver nor the pinned product is edited.
import {readFileSync as read,writeFileSync as write,mkdirSync} from 'node:fs';
import {resolve,join,dirname} from 'node:path';
import {pathToFileURL,fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
process.umask(0o077);
const [prior,base,input,target,stock,mode='trace']=process.argv.slice(2);
const here=dirname(fileURLToPath(import.meta.url)),home=resolve(target);
const sha=b=>createHash('sha256').update(b).digest('hex');
const pin85=['74636e77a3f098b42e6fe417f2eec1a813604585810327d8b762460331e9a5b8','c38473ffcd8e8e2d63ac82e57908296b4c81cf4928c32fff820eec01b61f9754'];
const src85='f756510e662f79334c4574245ee3b8e339555c117328c50d3c8499848f257a2f';
const arm=read(join(base,'identity.json'),'utf8');
const id=JSON.parse(arm),b=Array.isArray(id)?null:id;
if(b)assert.deepEqual(b,JSON.parse(read(join(here,'build.json'))));
const rev=b?'90':'85',orig=read(join(prior,'native.mjs'),'utf8');
assert.equal(sha(orig),'feea983bb5d79146c94b26048d633e1540421a28bc8c3034f2dd0149a035ac38');
assert(['trace','timed','blocked'].includes(mode));
let code=orig;
function replace(k,x){
 assert.equal(code.split(k).length,2,'driver anchor '+k);
 code=code.replace(k,()=>x);
}
replace("['83','85'].includes(version)","version==="+JSON.stringify(rev));
replace("const pin=version==='85'?", "const pin="+JSON.stringify(b?[b.launcher,b.web]:pin85)+"; // ");
replace("assert.equal(source,version==='85'?", "assert.equal(source,"+JSON.stringify(b?.source??src85)+"); // ");
replace("new URL('../85-r8/production.json',import.meta.url)",JSON.stringify(resolve(prior,'../85-r8/production.json')));
if(b)replace('const template=','flags.VITE_WS_PRIVATE_P0_STAND_90="1";\nconst template=');
replace('const output=resolve(out);',
  'const {install,observeSource}=await import('+JSON.stringify(pathToFileURL(join(here,'probe.mjs')).href)+');\n'+
  'const trace='+JSON.stringify(mode!=='timed')+';\n'+
  'const output=resolve(out);');
replace('write(file,adapter,',
  "const instrumented=trace?adapter.replace('enforce:\"pre\",resolveId','enforce:\"pre\",transform:globalThis.observe90,resolveId'):adapter;\n"+
  "globalThis.observe90=observeSource;write(file,instrumented,");
replace('adapter:sha(adapter),rows','adapter:sha(instrumented),trace,rows');
replace("let anchor;const yaw=", "const watch=install(ctx,rows,report,trace,code);let anchor;const yaw=");
replace("const moved=handle.tick", "watch.begin();const moved=handle.tick");
replace("if(handle.busy()){handle.draw(1);handle.restoreHero()}", "if(handle.busy()){handle.draw(1);watch.draw();handle.restoreHero()}watch.finish();");
replace("readState(input);", "readState(input);watch.post(body);");
replace("b[0].click();","watch.action(k,()=>b[0].click());");
const cut=code.indexOf("tick(83);mark('idle84')");
assert(cut>0);
code=code.slice(0,cut)+"tick(83);mark('idle84');watch.done();\n   "+code.slice(code.indexOf("report.status='FINISHED';",cut));
if(mode==='blocked'){

 const {blockage}=await import('./blocked.mjs');
 const pos=code.indexOf("tick(8);click('stand');");
 assert(pos>0);
 code=code.slice(0,pos)+blockage+code.slice(code.indexOf("report.status='FINISHED';",pos));
}
mkdirSync(home);
const file=join(home,'route.mjs');
write(file,code,{flag:'wx'});
process.argv=[process.argv[0],file,rev,resolve(base),resolve(input),join(home,'trace'),resolve(stock)];
await import(pathToFileURL(file));
