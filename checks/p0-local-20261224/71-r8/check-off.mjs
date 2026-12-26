// Smoke test for the same independent production overlay built without its opt-in.
import assert from 'node:assert/strict';
import {readFileSync as read,mkdirSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
process.umask(0o077);
const [root,directory,browser]=process.argv.slice(2).map(v=>resolve(v));
assert.equal(process.argv.length,5,'node check-off.mjs PRIVATE_OFF_LAUNCHER NEW_DIRECTORY CHROMIUM');
const get=x=>JSON.parse(read(new URL('./'+x+'.json',import.meta.url)));
const off=get('stage-off'),build=get('build-off'),run=join(root,'play.mjs');
assert.equal(createHash('sha256').update(read(run)).digest('hex'),off.launcher);
assert.equal(off.web,build.web.sha256);
const host=await import(pathToFileURL(run));
assert.equal(host.expected,off.web);mkdirSync(directory);
const {ctx,page,seen,fresh,errors}=await host.openWorld({high:true,test:{directory,browser,
 viewport:{width:1280,height:720},args:['--disable-background-networking','--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-audio-output']}});
try{
 assert(fresh&&page.url()===host.entry);
 await page.waitForFunction(()=>document.getElementById('world').__p0SealedRead?.().steps>=36,null,{timeout:480000});
 const sample=await page.evaluate(()=>{
  const e=document.getElementById('world'),q=e.__p0SealedRead(),g=e.__p0Guard53();
  return {quality:document.getElementById('quality').selectedIndex,offline:!navigator.onLine,
   width:e.width,height:e.height,steps:q.steps,owned:g.owned,active:q.active,bodies:g.bodies,
   halo:q.buffers.every(Boolean),fallback:q.fallback,ground:e.c03ReadOnly.grounded,workerHook:!!e.__p0Worker71};
 });
 assert(sample.offline&&!sample.workerHook&&sample.width===1280&&sample.height===720&&sample.quality===2);
 assert(sample.owned===7784&&sample.active===106&&sample.bodies===1414&&sample.halo&&!sample.fallback&&sample.ground);
 const workerAsset=[...seen].some(k=>k.includes('grid71.worker-')),workers=page.workers().length;
 assert.equal(workerAsset,false);assert.equal(workers,0);assert.deepEqual(errors,[]);
 console.log('OFF_RESULT '+JSON.stringify({browser:ctx.browser().version(),web:off.web,workers,workerAsset,assets:seen.size,errors,...sample}));
}finally{await ctx.close()}
