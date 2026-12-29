// Single temporary browser profile. Test the unmodified native Studio V2 entry.
// The dev server and page can only serve the selected local application.
import {join} from 'node:path';
import {freemem} from 'node:os';
import {spawnSync} from 'node:child_process';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {host as source,web,job as work,read as json,hash,sha,digest,save as keep,withHost} from './context.mjs';
const lib=createRequire(join(source,'package.json'));

if(process.platform==='linux'){
 assert(process.env.WS_RENDER_SERIAL_HELD==='1','Use tools/serial.py for browser checks');
 const other=spawnSync('pgrep',['-xc','chromium'],{encoding:'utf8'});
 assert(other.status===1&&Number(other.stdout)===0,'HOLD another chromium is running');
}
assert(freemem()>2600*1048576,'HOLD low memory');
const {createServer}=await import(pathToFileURL(lib.resolve('vite')));
const {chromium}=lib('playwright');
const html=join(source,'studio.html'),before=sha(html);
const server=await createServer({root:source,configFile:false,envFile:false,publicDir:web,
 cacheDir:join(work,'ui-cache'),appType:'mpa',logLevel:'error',
 server:{host:'127.0.0.1',port:0,open:false,hmr:false,watch:null,preTransformRequests:false,
   fs:{strict:true,allow:[source,web,join(work,'ui-cache')]}},
 optimizeDeps:{noDiscovery:true,include:[]},define:{__WS_PRIVATE_CREEK__:'false',__WS_PRIVATE_FACADES__:'false'}});
const jobs=json(join(work,'forge.json')).jobs;
const expected=json(join(work,'pins.json')).studioWeb;
const downloads=[],touched={},issues=[],blocked=[],visited=[],fetchJobs=[];
let browser;
try{
 await server.listen();
 const origin='http://127.0.0.1:'+server.httpServer.address().port;
 browser=await chromium.launch({headless:true,executablePath:process.env.WS_CHROMIUM||'/usr/bin/chromium',
   args:['--disable-background-networking','--disable-default-apps','--disable-sync','--no-first-run','--renderer-process-limit=1',
     '--mute-audio','--disable-component-update','--enable-unsafe-swiftshader','--use-angle=swiftshader','--num-raster-threads=1'],
   env:{...process.env,LP_NUM_THREADS:'1',TMPDIR:work},timeout:30000});
 const page=await browser.newPage({viewport:{width:1160,height:720},deviceScaleFactor:1,serviceWorkers:'block',acceptDownloads:true});
 page.setDefaultTimeout(18000);
 page.on('pageerror',e=>{console.log('PAGE',e.message.slice(0,200));issues.push('page');});
 page.on('console',m=>{if(m.type()==='error'){console.log('CONSOLE',m.text().slice(0,210));issues.push('console');}});
 await page.route('**/*',route=>{
   const u=new URL(route.request().url());
   if(['data:','blob:'].includes(u.protocol)||u.origin===origin)return route.continue();
   blocked.push(u.protocol);return route.abort();
 });
 page.on('response',r=>{
    const key=new URL(r.url()).pathname.slice(1);
    if(Object.hasOwn(expected,key)){
      fetchJobs.push(r.body().then(b=>{touched[key]=hash(b);}));
    }
    if(r.status()>=400)console.log('SERVER STATUS',key,r.status());
 });
 await page.goto(origin+'/studio.html?v2=1',{waitUntil:'domcontentloaded',timeout:45000});
 await page.waitForFunction(()=>document.body.dataset.ready==='1'||document.querySelector('#status.err'),null,{timeout:55000});
 const ready=await page.locator('body').getAttribute('data-ready');
 console.log('STUDIO',ready,await page.locator('#status').textContent());
 assert.equal(ready,'1');
 const file=page.locator('#file');
 for(const job of jobs){
    const input=join(work,job.name,'study.project.json');
    assert.equal(sha(input),job.projectSHA256);
    await file.setInputFiles(input);
    await page.waitForFunction(()=>document.querySelector('#status.err')||document.querySelector('#status')?.textContent?.includes('已导入工程'));
    const state=await page.locator('#status').textContent();
    assert(state.includes('已导入工程'),state);
    const layer=page.locator('#layer');
    assert.equal(await layer.inputValue(),'L0'); // replace() deliberately resets to surface
    await layer.selectOption('L-1');
    assert.equal(await layer.inputValue(),'L-1');
    await page.locator('#save').click();
    const raw=await page.evaluate(()=>localStorage.getItem('windstars.studio.project.2'));
    assert.equal(digest(JSON.parse(raw)),job.projectData);
    const download=page.waitForEvent('download');
    await page.locator('#export').click();
    const saved=await download;assert.equal(await saved.failure(),null);
    const chunks=[];for await(const c of await saved.createReadStream())chunks.push(c);
    const output=Buffer.concat(chunks),data=JSON.parse(output.toString('utf8'));
    assert.deepEqual(data,json(input));
    assert.equal(data.areas.length,1);
    const area=data.areas[0],cut=area.caveStudy.regional.cuts[0];
    assert.equal(cut.seed,job.seed);assert.equal(area.seed,job.seed);
    assert.equal(area.id,'copper-slit');
    assert.equal(Number(await page.locator('#alt').inputValue()),area.start[1]);
    keep(join(work,job.name,'studio-export.project.json'),output);
    downloads.push(data);
    visited.push({name:job.name,import:true,download:true,savedPayloadSHA256:digest(data),
       downloadSHA256:hash(output),fileInputUnchanged:sha(input)===job.projectSHA256,seed:job.seed,initialLayer:"L0",manualLayerSelection:true,layer:area.start[3]});
    console.log('IMPORTED AND DOWNLOADED',job.name,job.seed);
 }
 await Promise.all(fetchJobs);assert.deepEqual(touched,expected);
 assert(!issues.length&&!blocked.length);
}finally{if(browser)await browser.close();await server.close();}
await withHost(source,async load=>{
 const forge=await load('/studio/forge/compile.ts');
 for(const [i,doc] of downloads.entries()){
   const parsed=forge.parseProject(doc),test=forge.compiler()(parsed);
   forge.assertReady(test);
   const rebuilt=digest(test.districts);
   assert.equal(rebuilt,jobs[i].districtSHA256);visited[i].recompiledSHA256=rebuilt;
 }
});
assert.equal(before,sha(html));
keep(join(work,'studio.json'),{entry:'studio.html?v2=1',htmlSHA256:before,authoringEditorSHA256:sha(join(source,'studio/forge/editor.ts')),
   browser:browser.version(),runtimeWebFiles:touched,externalRequests:blocked.length,pageAndConsoleErrors:issues.length,projects:visited,
   playSession:'NOT RUN',deviceFPS:'NOT RUN',productionExport:false});
console.log('ORIGINAL STUDIO ROUND TRIP PASS',downloads.length);
