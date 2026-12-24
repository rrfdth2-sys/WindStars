// Real file:// smoke test in a disposable test profile. Only bundled assets.
import assert from 'node:assert/strict';
import {join} from 'node:path';
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {freemem} from 'node:os';
import {work,source,verify,json,sha,hash,save} from './prepare.mjs';

const input=join(work,'forge','WindStars-Studio.html');
const stamp=json(join(work,'checks','offline-studio.json'));
assert.equal(sha(input),stamp.applicationSHA256);
const pageUrl=pathToFileURL(input).href,cache=join(work,'cache');
const {chromium}=await import(pathToFileURL(join(source,'node_modules/playwright/index.mjs')));
const browserFile=join(process.env['ProgramFiles(x86)'],'Microsoft/Edge/Application/msedge.exe');
const free=()=>Math.floor(freemem()/1048576);
assert(free()>3250,'HOLD memory '+free());
const browser=await chromium.launch({headless:true,executablePath:browserFile,timeout:45000,env:{...process.env,TMP:cache,TEMP:cache},
  args:['--disable-background-networking','--disable-component-update','--no-first-run','--disable-sync','--renderer-process-limit=1','--mute-audio']});
const result=[],issues=[],blocked=[],logs=[];
const localCopy=k=>join(work,'previews','Studio-'+k+'.png');
try{
  const page=await browser.newPage({viewport:{width:1190,height:744},deviceScaleFactor:1,acceptDownloads:true,serviceWorkers:'block'});
  page.on('pageerror',e=>{issues.push(e.message);console.log('PAGE',e.stack.slice(0,620));});
  page.on('console',m=>{if(m.type()==='error'){logs.push(m.text().slice(0,180));console.log('BROWSER',m.text().slice(0,180));}});
  await page.route('**/*',route=>{
    const url=route.request().url();
    if(url===pageUrl||url.startsWith('blob:')||url.startsWith('data:'))return route.continue();
    blocked.push(new URL(url).protocol);return route.abort();
  });
  await page.goto(pageUrl,{timeout:60000,waitUntil:'load'});
  console.log('OPEN',await page.title(),free());
  await page.waitForFunction(()=>document.body.dataset.ready!==undefined||document.querySelector('#status')?.textContent?.includes('失败'),null,{timeout:50000});
  const gui=async()=>page.evaluate(()=>({ready:document.body.dataset.ready,layer:document.querySelector('#layer')?.value,library:Number(document.body.dataset.library),
    pending:document.querySelector('#ws-loading')?.textContent,error:document.querySelector('#status.err')?.textContent,status:document.querySelector('#status')?.textContent,
    count:document.querySelectorAll('#ws-project option').length-1,frame:Number(document.body.dataset.frame),triangles:Number(document.body.dataset.triangles)}));
  const ui=await gui();console.log('UI',JSON.stringify(ui));assert.equal(ui.ready,'1');
  assert.equal(ui.library,15);assert.equal(ui.count,stamp.documents.length);
  for(const row of stamp.documents){
    assert(free()>1450,'HOLD memory');
    const initial=await gui();
    await page.locator('#ws-project').selectOption(row.id);
    await page.waitForFunction(k=>document.querySelector('#status.err')||Number(document.body.dataset.frame)>k,initial.frame||0,{timeout:35000});
    const after=await gui();
    console.log('IMPORT',row.id,after.status,'frame',after.frame,'tris',after.triangles,free());
    assert(!after.error&&after.status.includes('已导入工程')&&after.triangles>0);
    assert.equal(after.layer,row.layer);
    await page.locator('#save').click({timeout:9000});
    const raw=await page.evaluate(()=>localStorage.getItem('windstars.studio.project.2'));
    assert(raw&&JSON.parse(raw).schema===2);
    const stored=hash(Buffer.from(JSON.stringify(JSON.parse(raw))));
    assert.equal(stored,row.payloadSHA256,'Studio save mismatch '+row.id);
    let exported=false;
    if(['supply-pair','forest-jade','orchard-indigo','g04-forest','g04-cave'].includes(row.id)){
      const d=page.waitForEvent('download',{timeout:12000});
      await page.locator('#export').click({timeout:9000});
      const file=await d;assert.equal(await file.failure(),null);
      const stream=await file.createReadStream(),pieces=[];
      for await(const chunk of stream)pieces.push(chunk);
      const doc=JSON.parse(Buffer.concat(pieces).toString('utf8'));
      assert.equal(hash(Buffer.from(JSON.stringify(doc))),stored);exported=true;
    }
    if(free()>2100&&['forest-jade','orchard-indigo','g04-forest','g04-mine'].includes(row.id)){
      await page.screenshot({path:localCopy(row.id),type:'png',timeout:18000});
    }
    result.push({id:row.id,loaded:true,stored,exported,frame:after.frame,layer:after.layer,renderedTriangles:after.triangles});
  }
  // Test the native file picker path independently of the sample selector.
  const userFile=join(work,'forge','supply-pair.project.json');
  const before=(await gui()).frame;
  await page.locator('#file').setInputFiles(userFile);
  await page.waitForFunction(n=>Number(document.body.dataset.frame)>n,before);
  const manual=await gui();
  assert(!manual.error&&manual.status.includes('已导入工程'));
  assert.equal(await page.locator('#ws-project').inputValue(),'');
  await page.locator('#tabs button').filter({hasText:'资源库'}).click({timeout:9000});
  const tiles=page.locator('.e09-tiles button');
  assert(await tiles.count()>0);
  await tiles.first().click({timeout:9000});
  const library=await page.locator('.e09-summary').innerText();
  console.log('LIBRARY',library);
  assert(/15/.test(library));
  if(free()>2100)await page.screenshot({path:localCopy('E09'),type:'png',timeout:18000});
  await page.locator('#tabs button').filter({hasText:'区域设计'}).click({timeout:9000});
  const original=JSON.parse(readFileSync(userFile,'utf8'));
  const draft=structuredClone(original);
  draft.areas[0].title+=' · 本地核验';
  const title=page.locator('#project-name');
  assert.equal(await title.inputValue(),original.areas[0].title);
  await title.fill(draft.areas[0].title);
  await page.locator('#regenerate').click({timeout:9000});
  const state=async expected=>{
    assert.equal(await title.inputValue(),expected.areas[0].title);
    assert.equal(await page.locator('#area-title').innerText(),expected.areas[0].title);
    await page.locator('#save').click({timeout:9000});
    const stored=await page.evaluate(()=>localStorage.getItem('windstars.studio.project.2'));
    assert.deepEqual(JSON.parse(stored),expected);
  };
  await state(draft);
  await page.locator('#undo').click({timeout:9000});await state(original);
  await page.locator('#redo').click({timeout:9000});await state(draft);
  const pendingFile=page.waitForEvent('download',{timeout:12000});
  await page.locator('#export').click({timeout:9000});
  const userExport=await pendingFile,content=[];
  assert.equal(await userExport.failure(),null);
  for await(const piece of await userExport.createReadStream())content.push(piece);
  assert.deepEqual(JSON.parse(Buffer.concat(content).toString('utf8')),draft);
  await page.locator('#undo').click({timeout:9000});await state(original);
  assert.deepEqual(JSON.parse(readFileSync(userFile,'utf8')),original);
  console.log('NATIVE EDIT + UNDO + REDO + MODIFIED DOWNLOAD PASS');
  assert(!issues.length&&!blocked.length&&!logs.length);
  save('checks/studio-ui.json',{applicationSHA256:sha(input),version:browser.version(),approved:ui.library,imports:result.length,
    exports:result.filter(x=>x.exported).length,errors:issues.length,consoleErrors:logs.length,externalRequests:blocked.length,realFileImport:true,assetPanel:true,
    localOnly:true,editUndoRedo:true,manualSelectorReset:true,editedExport:true,originalUnchanged:true,source:verify(),projects:result});
  console.log('STUDIO REOPEN PASS',result.length,'samples',result.filter(x=>x.exported).length,'exports');
}finally{await browser.close();}
