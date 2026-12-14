// Same Android-asset origin/disk profile across three real Chromium cold starts.
// User data and Android package installation are deliberately out of scope.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { pathToFileURL } from 'node:url';
const [oldApk,candidateApk,inputHash,fixturePath,packPath,evidenceDir,...args] = process.argv.slice(2);
assert(evidenceDir && process.env.CHROMIUM && process.env.PLAYWRIGHT_MODULE);
const { chromium }=await import(pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href);
const sha=b=>createHash('sha256').update(b).digest('hex');
const slot='windstars.save.2';
const domain='https://appassets.androidplatform.net/';
const url=domain+'index.html';
const pack='windstars.cloud-harbor-0.3.2.wind.json';
const packBytes=readFileSync(packPath),packHash=sha(packBytes);
assert.equal(packHash,'c48025988c986c90e5a9e248050abcbb7347a2f0a51b389a1b2e0a8e55fbca40');
const oldHash='16186e9efc4a49c3e3473a98976c500ae94ba75df8c42044c4b5c08ac2b97809';
assert.equal(sha(readFileSync(oldApk)),oldHash);
assert.match(inputHash,/^[a-f0-9]{64}$/);
assert.equal(sha(readFileSync(candidateApk)),inputHash);
const rehearsal=args.includes('--rehearsal');
assert.equal(inputHash===oldHash,rehearsal,'Use identical B22 bytes only in explicit rehearsal');
const need=args.filter(x=>x.startsWith('--asset=')).map(x=>x.slice(8));

const inspect=apk=>new Map(execFileSync('unzip',['-Z','-1',resolve(apk)],{encoding:'utf8'}).trim().split('\n')
 .filter(n=>n.startsWith('assets/')&&!n.endsWith('/')).map(n=>{
  const path=n.slice(7);assert(/^[\w./-]+$/.test(path)&&!path.includes('..'),path);
  return [path,execFileSync('unzip',['-p',resolve(apk),n],{maxBuffer:25*1024*1024})];
 }));
const old=inspect(oldApk),next=inspect(candidateApk);assert.equal(old.size,33);assert.equal(next.size,33);
assert(old.has('index.html')&&next.has('index.html'));
const realChange=[...next].some(([k,v])=>/\.(js|css|glb|gltf|png|ktx2|bin)$/.test(k)&&!old.get(k)?.equals(v)&&k!=='sw.js'&&!k.startsWith('service-worker'));
if(!rehearsal) assert(realChange,'Release requires changed game payload, not just version metadata');
const mime={html:'text/html',js:'application/javascript',json:'application/json',css:'text/css',wasm:'application/wasm',glb:'model/gltf-binary',ktx2:'image/ktx2'};
mkdirSync(evidenceDir,{recursive:true});
const profile=mkdtempSync(join(resolve(evidenceDir),'chrome-fixture-'));
const samples=[];
let c,p,hits,errors;
async function boot(assets){
 hits=new Set();errors=[];console.log('launch isolated Chromium profile');
 c=await chromium.launchPersistentContext(profile,{executablePath:process.env.CHROMIUM,serviceWorkers:'block',
  isMobile:true,hasTouch:true,viewport:{width:1024,height:512},deviceScaleFactor:1,
  args:[...(process.env.WS_BROWSER_SANDBOX?[]:['--no-sandbox']),'--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 await c.route('**/*',async r=>{
  const u=new URL(r.request().url());if(u.origin!==domain.slice(0,-1)){errors.push('unexpected external request '+u.origin);return r.abort()}
  const id=decodeURIComponent(u.pathname.slice(1));
  if(id==='index.html'||id==='__fixture__')console.log('from APK origin:',id);
  if(id==='__fixture__')return r.fulfill({contentType:'text/html',body:'<!doctype html><title>Isolated synthetic fixture</title>'});
  const f=assets.get(id);
  if(!f){errors.push('missing production asset '+id);return r.fulfill({status:404,body:'Missing'})}
  hits.add(id);
  return r.fulfill({contentType:mime[id.split('.').at(-1)]??'application/octet-stream',
   headers:{'Cache-Control':'no-store'},body:f});
 });
 p=c.pages()[0]??await c.newPage();p.setDefaultTimeout(100000);
 p.on('pageerror',e=>errors.push(e.message));
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
}
async function ready(){
 await p.waitForFunction(()=>document.body.dataset.ready==='1'||document.querySelector('#loading')?.textContent.includes('加载失败'));
 assert.equal(await p.evaluate(()=>document.body.dataset.ready),'1',await p.evaluate(()=>document.querySelector('#loading')?.textContent));
 assert.equal(p.url(),url);console.log('real production entry ready');
 assert(await p.evaluate(k=>!window.debug&&!sessionStorage.getItem(k)&&!document.querySelector('#world').getContext('webgl2').isContextLost(),slot));
}
async function close(){
 if(c){const errs=errors.slice(); await c.close();c=undefined;assert.deepEqual(errs,[])}
}
async function menu(){
 if(!await p.locator('#content').isVisible())await p.tap('#settings');
 if(!await p.locator('#content').evaluate(n=>n.open))await p.tap('#content summary');
}
const read=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),slot);
const backup=()=>p.evaluate(()=>localStorage.getItem('windstars.backup.import'));

async function store(){
 return p.evaluate(async()=>{
  const d=await new Promise((ok,no)=>{const r=indexedDB.open('windstars.content.1',1);
    r.onupgradeneeded=()=>no(Error('Storage was unexpectedly recreated'));r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
  try{
   const t=d.transaction(['meta','objects'],'readonly');
   const get=r=>new Promise((ok,no)=>{r.onerror=()=>no(r.error);r.onsuccess=()=>ok(r.result)});
   return await Promise.all([get(t.objectStore('meta').get('head')),get(t.objectStore('objects').getAll())]);
  }finally{d.close()}
 });
}
const name=()=>p.locator('#name').textContent();
async function benchmark(){
 const dev=await c.newCDPSession(p);
 await dev.send('Performance.enable');
 const frame=await p.evaluate(async()=>{
  const dt=[];let last=await new Promise(requestAnimationFrame);
  for(let i=0;i<45;i++){const now=await new Promise(requestAnimationFrame);dt.push(now-last);last=now;}
  dt.sort((a,b)=>a-b);
  return {frames:dt.length,medianMs:dt[22],p95Ms:dt[42]};
 });
 await dev.send('HeapProfiler.collectGarbage');
 const {metrics}=await dev.send('Performance.getMetrics');
 const heap=Object.fromEntries(metrics.filter(m=>['JSHeapUsedSize','JSHeapTotalSize','Nodes'].includes(m.name)).map(m=>[m.name,m.value]));
 await dev.detach();
 return {...frame,...heap};
}
async function thumbWalk(){
 const dev=await c.newCDPSession(p),b=await p.locator('#stick').boundingBox();
 assert(b);
 const point={x:Math.round(b.x+55),y:Math.round(b.y+55),id:1};
 const before=await read();
 await dev.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[point]});
 try{
   await dev.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{...point,y:point.y-32}]});
   assert.notEqual(await p.locator('#stick > div').evaluate(n=>n.style.transform),'translate(0px, 0px)');
   // Count frames, rather than waiting for the 4s simulation-time autosave
   // under an arbitrarily throttled software renderer.
   await p.evaluate(async()=>{for(let i=0;i<20;i++)await new Promise(requestAnimationFrame)});
 }finally{await dev.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await dev.detach()}
 await p.waitForFunction(()=>document.querySelector('#stick > div').style.transform==='');
 // Closing the ordinary settings menu saves current grounded position.
 await p.tap('#settings');await p.tap('#close');
 await p.waitForFunction(({slot,xyz})=>{
   const cur=JSON.parse(localStorage.getItem(slot)).position.xyz;
   return Math.hypot(cur[0]-xyz[0],cur[2]-xyz[2])>.12;
 },{slot,xyz:before.position.xyz},{timeout:20000});
 const after=await read();
 assert.equal(after.position.layer,before.position.layer);
 return Math.hypot(after.position.xyz[0]-before.position.xyz[0],after.position.xyz[2]-before.position.xyz[2]);
}
function compare(before,after){
 for(const k of ['worldId','saveSchemaVersion','unlocked','stars','quests','visits','items','enabled','prefs','clock'])
  assert.deepEqual(after[k],before[k],k);
 assert.equal(after.position.region,before.position.region);
 assert.equal(after.position.layer,before.position.layer);
 const d=Math.hypot(...after.position.xyz.map((n,i)=>n-before.position.xyz[i]));assert(d<.36,JSON.stringify({d,before:before.position,after:after.position}));return d;
}
try{
 await boot(old);
 const envelope=JSON.parse(readFileSync(fixturePath));assert.equal(sha(envelope.payload),envelope.sha256);
 const fixture=JSON.parse(envelope.payload);
 Object.assign(fixture,{enabled:[],position:{region:'windstars.base.network.prism-atrium',layer:'L-1',xyz:[-.65,.012,0],yaw:1.61},
  clock:{...fixture.clock,flow:false,hour:10.5,mode:0,snow:0,wet:0},prefs:{...fixture.prefs,quality:0,volume:.27,adaptive:false,shake:false}});
 await p.goto(domain+'__fixture__',{timeout:15000});
 await p.evaluate(({k,v})=>{localStorage.setItem(k,JSON.stringify(v));localStorage.setItem('windstars.backup.import',JSON.stringify(v))},{k:slot,v:fixture});
 await p.goto(url,{timeout:45000});await ready();
 await menu();console.log('install exact fixture content via B22 menu');
 await p.setInputFiles('#packFile',{name:pack,mimeType:'application/json',buffer:packBytes});
 await Promise.all([p.waitForEvent('load'),p.tap('[data-action="confirm"]')]);await ready();
 await menu();assert.equal(await p.locator('[data-pack="windstars.cloud-harbor"]').count(),1);await p.tap('#close');
 await p.waitForFunction(k=>JSON.parse(localStorage.getItem(k)).enabled.includes('windstars.cloud-harbor@0.3.2'),slot);
 const perfBefore=await benchmark();
 const before=await read(),priorDb=await store(),priorBackup=await backup();assert.equal(before.position.region,fixture.position.region);
 assert.equal(before.prefs.volume,.27);assert.deepEqual(priorDb[1].map(sha),[packHash]);
 await p.screenshot({path:join(evidenceDir,'B22-before.png')});
 samples.push({stage:'B22',apk:oldHash,label:await name(),position:before.position,packHash,assetCount:hits.size,perf:perfBefore});
 await close();
 // Start a NEW Chromium process on the same profile; assets change, data is not seeded, imported or reset.
 await boot(next);await p.goto(url,{timeout:45000});await ready();
 const nextSaved=await read(),distance=compare(before,nextSaved);
 assert.deepEqual(await store(),priorDb);assert.equal(await backup(),priorBackup);
 assert(need.every(k=>hits.has(k)),JSON.stringify([...hits]));
 await p.screenshot({path:join(evidenceDir,'candidate-after.png')});
 const perfNext=await benchmark();
 samples.push({stage:rehearsal?'B22 cold-start rehearsal':'candidate after replace simulation',apk:inputHash,
   label:await name(),distance,position:nextSaved.position,packHash,hits:[...hits].sort(),perf:perfNext});
 await p.tap('#settings');await p.locator('#volume').fill('0.31');await p.tap('#close');
 await p.waitForFunction(k=>JSON.parse(localStorage.getItem(k)).prefs.volume===.31,slot);
 const savedAfterWrite=await read();
 await close();
 await boot(next);await p.goto(url,{timeout:45000});await ready();
 const secondDistance=compare(savedAfterWrite,await read());
 assert.deepEqual(await store(),priorDb);assert.equal(await backup(),priorBackup);
 samples.push({stage:'candidate after second cold start',distance:secondDistance,prefVolume:.31,backupUnchanged:true,trueColdStart:true});
 const touchTravelM=await thumbWalk();
 assert.deepEqual(await store(),priorDb);assert.equal(await backup(),priorBackup);
 await close();
 writeFileSync(join(evidenceDir,'result.json'),JSON.stringify({rehearsal,oldHash,inputHash,profile:samples,touchTravelM,androidDevice:'NOT RUN'},null,2)+'\n');
 console.log(JSON.stringify({result:'PASS',rehearsal,oldHash,inputHash,distance,secondDistance}));
 console.log('Exact packaged assets, same Android asset origin, three isolated Chromium process starts; no import after hop; no Android Package Manager or device test.');
}finally{if(c)await c.close()}
