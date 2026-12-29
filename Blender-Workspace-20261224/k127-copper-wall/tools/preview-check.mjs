// Separate acceptance check for the opt-in viewport only. No storage or download.
import {serve} from './preview.mjs';
import {createRequire} from 'node:module';
import {join} from 'node:path';
import {freemem} from 'node:os';
import {spawnSync} from 'node:child_process';
import {readFileSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';

const work=process.env.WS_JOB;
const lib=createRequire(join(process.env.WS_STUDIO,'package.json'));
const {chromium}=lib('playwright');
const data=JSON.parse(readFileSync(join(work,'assembly.json')));
assert(freemem()>2600*1048576);
if(process.platform==='linux'){
 assert(process.env.WS_RENDER_SERIAL_HELD==='1','Use tools/serial.py');
 assert.equal(spawnSync('pgrep',['-xc','chromium']).status,1,'Another Chromium is active');
}
const {server,url,viewportPin}=await serve(work,join(work,'preview-cache'));
let browser;
const reports=[],errors=[];
try{
 browser=await chromium.launch({headless:true,executablePath:process.env.WS_CHROMIUM,
  args:['--disable-background-networking','--disable-default-apps','--disable-sync','--no-first-run','--renderer-process-limit=1',
     '--mute-audio','--disable-component-update','--enable-unsafe-swiftshader','--use-angle=swiftshader','--num-raster-threads=1'],
    env:{...process.env,LP_NUM_THREADS:'1',TMPDIR:work},timeout:30000});
 const page=await browser.newPage({viewport:{width:1250,height:762},serviceWorkers:'block',acceptDownloads:false});
 await page.route('**/*',r=>{
   const u=new URL(r.request().url());
   if(['blob:','data:'].includes(u.protocol)||u.origin===new URL(url).origin)return r.continue();
   errors.push('external request');return r.abort();
 });
 page.on('console',m=>{if(m.type()==='error'){console.error(m.text().slice(0,210));errors.push('console');}});
 page.on('pageerror',err=>{console.error(err.message.slice(0,275));errors.push('page');});
 await page.goto(url,{waitUntil:'domcontentloaded',timeout:55000});
 await page.waitForFunction(()=>document.body.dataset.ready==='1',null,{timeout:55000});
 for(const item of data.cases){
   await page.locator('#file').setInputFiles(join(work,item.name,'studio-export.project.json'));
   await page.waitForFunction(()=>document.querySelector('#status')?.textContent?.includes('已导入工程'));
   await page.locator('#layer').selectOption('L-1');
   const toolbar=page.locator('#ws-copper');
   await toolbar.waitFor({state:'visible',timeout:13500});
   assert.equal(await toolbar.getAttribute('data-seed'),String(item.seed));
   const pass={name:item.name,seed:item.seed,levels:[]};
   for(const l of item.levels){
      const mode=l.stats.name;
      await page.locator('[data-copper="'+mode+'"]').click();
      const d=await toolbar.evaluate(el=>({...el.dataset}));
      assert.equal(d.mode,mode);
      assert.equal(Number(d.count),l.stats.meshes);
      assert.equal(Number(d.triangles),l.stats.triangles);
      assert(Number(d.shared)>0);
      const img=await page.locator('#view').screenshot({timeout:20000});
      assert(img.length>3600);
      const file=join(work,item.name,'studio-'+mode+'.png');
      writeFileSync(file,img,{flag:'wx'});
      pass.levels.push({mode,meshes:Number(d.count),sharedGroups:Number(d.shared),triangles:Number(d.triangles)});
   }
   await page.locator('[data-copper="survey"]').click();
   assert.equal(await toolbar.getAttribute('data-count'),'0');
   await page.locator('#layer').selectOption('L0');
   assert.equal(await toolbar.count(),0);
   reports.push({...pass,returnToSurvey:true,hiddenOutsideLayer:true});
   console.log('VIEW PASS',item.name);
 }
 assert(!errors.length);
 writeFileSync(join(work,'preview.json'),JSON.stringify({viewportPin,optionalViewOnly:true,gameEntry:false,errors:0,reports},null,2)+'\n',{flag:'wx'});
}finally{if(browser)await browser.close();await server.close();}
