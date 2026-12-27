// Production play.mjs, original private bundle. No response edits, personal profiles or saves.
import assert from 'node:assert/strict';
import {readFileSync as read,writeFileSync as write,mkdirSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {createRequire} from 'node:module';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
export const sha=b=>createHash('sha256').update(b).digest('hex');
export const save=(file,data)=>write(file,JSON.stringify(data)+'\n',{flag:'wx'});
export const manifest='809381dba46ef1643a5ef86352706da4e96d5b29323122f6156e4eb4979e592a';
export const launcher='146eb26a0792e392f69900dc202acbcd9479891db1453f606d20ef9bfc30bdbf';
// Third observation: one browser process. Re-enter the original launcher twice in serial,
// each time in an independent empty offline browser context. No shared origin data.
let shared;
export async function closeShared(){if(shared)await shared.close()}
export async function boot(bundle,out,prepare,settings={},opt={}){
  process.umask(0o077);
  assert.equal(process.platform,'linux','cloud only');
  assert(process.env.CHROMIUM_BIN);
  const dir=resolve(out),file=join(resolve(bundle),'play.mjs');
  const launcherHash=sha(read(file)); assert.equal(launcherHash,opt.launcher||launcher);
  const {openWorld,validate,expected,entry}=await import(pathToFileURL(file));
  assert.equal(expected,opt.web||manifest);
  assert.equal(validate().length,100);
  assert.equal(entry,'https://appassets.androidplatform.net/index.html');
  mkdirSync(dir);
  const {chromium}=createRequire(file)('./runtime/index.js'),raw=chromium.launchPersistentContext;
  const test={browser:process.env.CHROMIUM_BIN,directory:dir,viewport:{width:1280,height:720},
   args:['--disable-background-networking','--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-audio-output',
         '--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']};
  let own,expired=false;
  const stop=()=>{expired=true;void own?.close().catch(()=>{})};
  const watchdog=setTimeout(stop,opt.limit||240000);
  chromium.launchPersistentContext=async function(...args){
    if(expired)throw Error('timeout');
    const {executablePath,headless,chromiumSandbox,args:flags,...context}=args[1];
    assert(headless&&context.offline&&context.serviceWorkers==='block');
    if(!shared)shared=await chromium.launch({executablePath,headless,chromiumSandbox,args:flags});
    assert.equal(shared.contexts().length,0);
    const ctx=own=await shared.newContext(context);
    await ctx.addInitScript(prepare,settings);
    return ctx;
  };
  const start=new Date().toISOString();
  try {
    const {ctx,page,errors,seen,fresh}=await openWorld({test,high:!!opt.high});
    assert(fresh&&page.url()===entry);
    assert.deepEqual(errors,[]);
    const meta={start,entry,expected,launcherHash,web:validate().length,browser:ctx.browser().version(),node:process.version,
      view:test.viewport,isolatedContext:true,fresh,seen:seen.size,high:!!opt.high};
    const finish=async()=>{
      try {
        assert(!expired);assert.deepEqual(errors,[]);assert.equal(page.url(),entry);
        meta.seen=seen.size;meta.end=new Date().toISOString();meta.errors=errors;
        assert.equal(validate().length,100);
      } finally {clearTimeout(watchdog);await ctx.close()}
      return meta;
    };
    return {ctx,page,errors,meta,finish};
  } catch(e){clearTimeout(watchdog);await own?.close().catch(()=>{});throw e}
  finally{chromium.launchPersistentContext=raw}
}
export function menu({hour=10.35,q=1}={}){
 const el=k=>document.getElementById(k);
 el('settings').click();
 if(!document.querySelector('dialog').open)throw Error('settings');
 if(el('quality').selectedIndex!==q){el('quality').selectedIndex=q;el('quality').dispatchEvent(new Event('change',{bubbles:true}))}
 for(const k of ['flow','blur','adaptive','shake'])if(el(k).checked)el(k).click();
 el('sun').value=String(hour);el('sun').dispatchEvent(new Event('input'));el('close').click();
 return {q:el('quality').selectedIndex,hour:el('sun').value,weather:el('weather').selectedIndex,
   dpr:devicePixelRatio,auto:el('adaptive').checked,flow:el('flow').checked};
}
