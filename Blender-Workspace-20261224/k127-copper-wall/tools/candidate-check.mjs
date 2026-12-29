// Chromium acceptance against the real pinned Studio page in temporary contexts.
import {serve,lib} from './candidate-server.mjs';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync,mkdirSync,realpathSync} from 'node:fs';
import {join,resolve} from 'node:path';
import assert from 'node:assert/strict';
const env=process.env;
assert.equal(env.WS_RENDER_SERIAL_HELD,'1');
const job=resolve(env.WS_JOB),run=env.WS_TEST_RUN;
assert(/^gui-[0-9]{2}$/.test(run));
const out=join(job,run);
mkdirSync(out,{mode:0o700});
assert.equal(realpathSync(out),out);
const write=(path,bytes)=>writeFileSync(join(out,path),bytes,{flag:'wx',mode:0o600});
const read=p=>JSON.parse(readFileSync(p));
const hash=b=>createHash('sha256').update(b).digest('hex');
const digest=v=>hash(JSON.stringify(v));
const kit=env.WS_REVIEW_KIT&&resolve(env.WS_REVIEW_KIT);
const proof=read(join(job,'contract.json'));
const {chromium}=lib('playwright');
const {createCanvas,loadImage}=createRequire(join(env.WS_FOUR,'package.json'))('@napi-rs/canvas');
const chromiumHash=hash(readFileSync(env.WS_CHROMIUM));
assert.equal(chromiumHash,'78af8b346e62fd075f14f898754c867a217302095cac0efb5560f9307aff3121');
const {origin,url,server,signal,input}=await serve(job,{kit});
const blocked=[],errors=[],results=[],requests=[];
let browser,context,page;
const important=message=>console.log(String(message).slice(0,230));
const link=(id)=>page.locator('#'+id);
const meta=()=>link('ws-proof').evaluate(el=>({...el.dataset}));
const project=(o)=>Buffer.from(JSON.stringify(o));
const currentMessage=async()=>await link('status').textContent();
async function action(step,err){
 const before=(await meta()).event||'';
 await step();
 await page.waitForFunction(prev=>{
   const d=document.querySelector('#ws-proof').dataset;
   return d.busy==='0'&&(d.event||'')!==prev;
 },before,{timeout:32000});
 const status=await currentMessage();
 const bad=await link('status').evaluate(o=>o.classList.contains('err'));
 if(err){assert(bad&&status.includes(err),status);}
 else if(bad)throw Error('Rejected: '+status);
}
const click=(id,err)=>action(()=>link(id).click(),err);
const upload=async(id,file,err)=>action(async()=>{
 const [dialog]=await Promise.all([page.waitForEvent('filechooser'),link(id).click()]);
 await dialog.setFiles(file);
},err);
async function fresh(){
 if(context){await context.close();page=null;}
 context=await browser.newContext({viewport:{width:1330,height:814},deviceScaleFactor:1,acceptDownloads:true,serviceWorkers:'block'});
 await context.route('**/*',r=>{
   const u=new URL(r.request().url());
   if(['blob:','data:'].includes(u.protocol))return r.continue();
   if(u.origin===origin&&r.request().method()==='GET'){requests.push(u.pathname);return r.continue();}
   blocked.push(u.protocol);return r.abort();
 });
 page=await context.newPage();
 page.setDefaultTimeout(23000);
 page.on('pageerror',e=>{important('PAGE '+e.message);errors.push('page');});
 page.on('console',m=>{if(m.type()==='error'){important('CONSOLE '+m.text());errors.push('console');}});
 page.on('response',r=>{if(r.status()>=400)important('HTTP '+r.status()+' '+new URL(r.url()).pathname);});
 page.on('popup',p=>{errors.push('runtime popup');p.close().catch(()=>{});});
 await page.goto(url,{waitUntil:'domcontentloaded',timeout:75000});
 await page.waitForFunction(()=>document.body.dataset.ready==='1'||document.querySelector('#status.err'),null,{timeout:65000});
 assert.equal(await link('status').evaluate(o=>o.classList.contains('err')),false,await currentMessage());
 assert.equal(await page.locator('body').getAttribute('data-ready'),'1');
 assert.equal(await page.locator('body.forge.ws-review-only[data-ws-pending]:not([inert])').count(),1);
 assert.equal(await link('ws-armed').isChecked(),false);
 for(const name of ['save','import','export','test','ws-all','ws-load'])assert(await link(name).isDisabled(),name);
 assert.equal(await page.evaluate(()=>localStorage.length),0);
 await link('ws-armed').check();
 assert(await link('import').isEnabled());
 assert(await link('test').isDisabled());
 assert(await link('mode-check').isDisabled());
 assert.equal(await link('tabs').isVisible(),false);
 assert.equal(await link('ws-fingerprint').textContent(),input.binding.fingerprint);
 assert.equal(await link('ws-id').textContent(),input.binding.id);
 important('NATIVE STUDIO READY');
}
async function verifyPlaced(rec,n){
 const d=await meta();
 assert.equal(d.project,rec.key);
 assert.equal(d.seed,String(rec.seed));
 assert.equal(d.fingerprint,input.binding.fingerprint);
 assert.equal(d.loaded,'1');assert.equal(d.glb,input.binding.glbSHA256);
 assert.equal(d.instanceCount,String(n));
 if(n)assert.equal(d.drawn,String(n),'actual Three.js onAfterRender');
 assert(await link('test').isDisabled());
 assert.equal(await page.evaluate(()=>sessionStorage.length),0);
 assert.equal(await page.evaluate(()=>localStorage.getItem('windstars.studio.project.2')),null);
 assert.equal(context.pages().length,1);
 return d.libraryCount;
}
async function visual(rec){
 const snap=async()=>{
   await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))));
   return link('view').screenshot({timeout:32000});
 };
 const shown=await snap();
 await click('before');
 const hidden=await snap();
 await click('before');
 await verifyPlaced(rec,rec.poses.length);
 const opening=await loadImage(shown),closing=await loadImage(hidden);
 assert.equal(opening.width,closing.width);assert.equal(opening.height,closing.height);
 const w=opening.width,h=opening.height;
 const ctx=createCanvas(w,h).getContext('2d');
 const pixels=image=>{ctx.drawImage(image,0,0);return ctx.getImageData(0,0,w,h).data;};
 const a=pixels(opening),b=pixels(closing);
 let changed=0;
 for(let i=0;i<a.length;i+=4){
    if(Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2])>26)changed++;
 }
 assert(changed>120&&changed<w*h*.5,'Candidate image delta: '+changed);
 const proof=await page.screenshot({timeout:36000});
 write(rec.key+'.studio.png',proof);
 return {changedPixels:changed,width:w,height:h,fullImageSHA256:hash(proof),shownSHA256:hash(shown),hiddenSHA256:hash(hidden)};
}
async function download(rec,path){
 const [transfer]=await Promise.all([page.waitForEvent('download'),click('export')]);
 assert.equal(transfer.suggestedFilename(),'windstars-'+rec.seed+'.review.json');
 const bytes=readFileSync(await transfer.path());
 const doc=JSON.parse(bytes);
 assert.equal(doc.schema,'windstars.studio.review.1');assert.equal(doc.scope,'review-only');
 assert.equal(doc.runtimeApproved,false);
 assert.deepEqual(doc.binding,input.binding);
 assert.deepEqual(doc.poses,rec.poses);assert.deepEqual(doc.host,rec.project);
 assert.equal(digest(doc),proof.hosts[0].outcomes.find(v=>v.key===rec.key).canonicalSHA256);
 if(path)write(path,bytes);
 return bytes;
}
async function closed(){
 assert(await link('test').isDisabled());
 const data=await page.evaluate(()=>({keys:Object.keys(localStorage),session:sessionStorage.length}));
 assert.equal(data.session,0);
 assert(data.keys.every(k=>k.startsWith('windstars.review.1.')));
 assert.equal(context.pages().length,1);
}
try{
 const noPublic=[];
 const gatedHTML=await (await fetch(url)).text();
 assert(gatedHTML.includes('<body data-ws-pending inert>'));
 for(const path of ['/','/studio.html?v2=1','/index.html','/?studio=2','/dist/','/release/','/runtime/','/runtime/models/Grass_Windswept_01.glb','/__pending/fake.glb','/__pending/'+'0'.repeat(64)+'.glb']){
   const r=await fetch(origin+path,{redirect:'manual'});
   assert([403,404].includes(r.status),path+' must be disabled');noPublic.push(r.status);
 }
 // A read-only handler must also reject writes to an otherwise valid URI.
 const deniedMethods=[];
 for(const method of ['POST','PUT']){
   const r=await fetch(origin+'/__pending/'+input.binding.glbSHA256+'.glb',{method,redirect:'manual'});
   assert.equal(r.status,403);deniedMethods.push(method);
 }
 assert.equal(signal.modelRequests,0);
 browser=await chromium.launch({headless:true,executablePath:env.WS_CHROMIUM,
   args:['--disable-background-networking','--disable-default-apps','--disable-sync','--no-first-run',
    '--renderer-process-limit=1','--mute-audio','--disable-component-update','--enable-unsafe-swiftshader',
    '--use-angle=swiftshader','--num-raster-threads=1'],
   env:{...env,LP_NUM_THREADS:'1',TMPDIR:out},timeout:50000});
 await fresh();
 for(const rec of input.cases){
   const key=rec.key,n=rec.poses.length;
   const file=join(job,'prep',key+'.start.review.json');
   await upload('import',file);
   assert.equal((await meta()).instanceCount,'0');
   const baseCount=(await meta()).libraryCount;
   if(key==='brook'){
     const original=readFileSync(kit?join(kit,'From-E10B.glb'):join(env.WS_GRASS,'brook/from-e10b.glb'));
     const mismatch=Buffer.from(original);mismatch[mismatch.length-1]^=1;
     await upload('ws-upload',{name:'wrong-model.glb',mimeType:'model/gltf-binary',buffer:mismatch},'模型文件指纹不匹配');
     assert.equal((await meta()).loaded,'0');
     assert(await link('ws-all').isDisabled());
     await upload('ws-upload',{name:'From-E10B.glb',mimeType:'model/gltf-binary',buffer:original});
   }else await click('ws-load');
   await verifyPlaced(rec,0);
   await click('ws-add');await verifyPlaced(rec,1);
   await click('ws-all');assert.equal(await verifyPlaced(rec,n),baseCount);
   await click('ws-drop');await verifyPlaced(rec,n-1);
   await click('ws-add');await verifyPlaced(rec,n);
   await click('save');
   const sk='windstars.review.1.'+input.binding.fingerprint+'.'+key+'-'+rec.seed;
   const saved=await page.evaluate(k=>localStorage.getItem(k),sk);
   assert(saved);
   const name=key+'.review.json';
   const downloaded=await download(rec,name);
   assert.equal(downloaded.toString(),saved);
   const negative=[['错指纹','候选版本指纹不匹配',d=>{d.binding.fingerprint='f'.repeat(64);}],
     ['错模型','模型或贴图摘要不匹配',d=>{d.binding.glbSHA256='0'.repeat(64);}],
     ['正式标记','禁止打开正式场景',d=>{d.runtimeApproved=true;}],
     ['改挂点','摆放数据不匹配',d=>{d.poses[0].solid=true;}]];
   for(const [,message,change] of negative){
      const d=JSON.parse(downloaded);change(d);
      await upload('import',{name:'bad.review.json',mimeType:'application/json',buffer:project(d)},message);
      assert.equal(await verifyPlaced(rec,n),baseCount);
   }
   await upload('import',{name:'formal.project.json',mimeType:'application/json',buffer:project(rec.project)},'禁止打开正式场景');
   await verifyPlaced(rec,n);
   assert.equal(saved,await page.evaluate(k=>localStorage.getItem(k),sk));
   await link('ws-armed').uncheck();
   assert.equal((await meta()).instanceCount,'0');
   assert(await link('export').isDisabled());
   await link('ws-armed').check();
   await link('ws-study').selectOption(rec.key);
   await click('ws-recover');await verifyPlaced(rec,n);
   const capture=await visual(rec);
   await closed();
   results.push({key,seed:rec.seed,instances:n,triangles:n*input.binding.triangles,
     libraryCount:Number(baseCount),admission:'HOLD',schema:JSON.parse(downloaded).schema,reviewFileSHA256:hash(downloaded),
     bytes:downloaded.length,saveEqualsDownload:true,sourceLibraryUnchanged:true,blockedJSON:negative.length+1,
     source:key==='brook'?'GLB file':kit?'pinned registration snapshot':'bound developer registry',restoredFromDraft:true,capture});
   important('SAVED '+key+' '+n+' visible delta '+capture.changedPixels);
 }
 assert.equal(await page.evaluate(()=>localStorage.length),2);
 for(const rec of input.cases){
    const result=results.find(v=>v.key===rec.key);
    await fresh();
    await upload('import',join(out,rec.key+'.review.json'));
    const size=await verifyPlaced(rec,rec.poses.length);
    assert.equal(Number(size),result.libraryCount);
    const bytes=await download(rec);
    assert.equal(hash(bytes),result.reviewFileSHA256);
    assert.equal(await page.evaluate(()=>localStorage.length),0);
    await closed();
    result.coldReopen=true;result.repeatDownloadSHA256=hash(bytes);
    important('COLD REOPEN '+rec.key+' '+result.reviewFileSHA256);
 }
 assert.equal(results.length,2);assert.notEqual(results[0].reviewFileSHA256,results[1].reviewFileSHA256);
 assert.equal(errors.length,0);assert.equal(blocked.length,0);assert(signal.transformed>0&&signal.modelRequests>=5);
 assert(requests.includes('/studio/studio.ts')&&requests.includes('/studio/forge/editor.ts')&&requests.includes('/scenery.glb'));
 const receipt={schema:'windstars.studio-pending.report.1',base:input.base,route:new URL(url).pathname+new URL(url).search,
  browser:browser.version(),chromiumHash,nativeV2:true,startupInert:true,sharedLock:true,temporaryContexts:3,serviceWorkers:false,
  sourceSHA256:digest(input),binding:input.binding,results,errors:errors.length,externalRequests:blocked.length,
  runtimeNewApproved:0,productionExport:false,blockedRoutes:noPublic.length,deniedMethods,invalidGLBRejected:true,
  defaultStorageUnchanged:true,independentDraftKeys:2,registryLoads:signal.modelRequests,
  gameplay:'NOT RUN',device:'NOT RUN',art:'HOLD',softwareFPS:'NOT RUN'};
 write('studio-receipt.json',JSON.stringify(receipt,null,2)+'\n');
 console.log('STUDIO REVIEW PASS',results.map(r=>[r.seed,r.instances,r.coldReopen]),signal);
}catch(e){
 if(page&&!page.isClosed()){
   try{
     important('FAIL '+(await currentMessage())+' / '+JSON.stringify(await page.evaluate(()=>document.getElementById('ws-proof')?.dataset||{})));
     write('diagnostic.png',await page.screenshot({timeout:11000}));
   }catch{}
 }
 throw e;
}finally{
 if(browser)await browser.close();
 await server.close();
}
