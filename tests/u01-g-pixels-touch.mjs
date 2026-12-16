// Production-host A/B for only the previously validated F08 dwelling texture
// lease. G keeps both houses resident; this is not the F06 unloading runtime.
// CHROMIUM=... node tests/u01-g-pixels-touch.mjs OFF_WEB ON_WEB EXACT_DISTRICTS NEW_OUT
import assert from 'node:assert/strict';
import {readFileSync as read,lstatSync,readdirSync,mkdirSync,writeFileSync as write} from 'node:fs';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {chromium} from 'playwright';
import {observePixels,samplePixels} from './v01-f-pixel-observer.mjs';
const [off,on,districts,out]=process.argv.slice(2);
const sha=b=>createHash('sha256').update(b).digest('hex'),json=p=>JSON.parse(read(p));
const frozen=json('checks/u01/g-field-margin.json');
const f=sha(read(districts));assert.equal(f,frozen.protectedTerrainAndWater);
const field=json(districts).find(r=>r.id==='creekwind'),route=field.ways.find(r=>r.id==='cw-main');
const at=route.points.find(([x])=>x>=303.386), yaw=2.09;
const lane=route.points.filter(([x])=>x>=303.386&&x<=311.188);
assert(at&&lane.length>12);
const payload=root=>{
 const files=new Map(),spec=[];
 for(const name of readdirSync(root,{recursive:true}).sort()){
  const path=join(root,name),s=lstatSync(path);assert(!s.isSymbolicLink());
  if(!s.isFile())continue;
  const b=read(path);files.set(name,b);spec.push({name,bytes:b.length,sha256:sha(b)});
 }
 const size={files:spec.length,bytes:spec.reduce((t,v)=>t+v.bytes,0),sha256:sha(JSON.stringify(spec))};
 const built=json(root+'.receipt.json');assert.deepEqual(size,built.result);
 return {files,spec,size,source:built.source};
};
const a=payload(off),b=payload(on);
assert.deepEqual(a.size,frozen.runtime.candidate);
const {dwellingPixels:policy,...unchanged}=b.source;
assert.equal(policy,'F08-shared-dwelling-PNG-v1');assert.deepEqual(unchanged,a.source);
const stable=r=>r.spec.filter(p=>!p.name.startsWith('assets/')&&p.name!=='index.html');
assert.deepEqual(stable(a),stable(b));assert.equal(stable(b).length,68);
const origin='https://appassets.androidplatform.net';
const mime={html:'text/html',js:'application/javascript',css:'text/css',json:'application/json',
 glb:'model/gltf-binary',gltf:'model/gltf+json',png:'image/png',wasm:'application/wasm',ktx2:'image/ktx2'};
const slot='windstars.save.2',prefix='windstars.u01-g-copy-v2.';
const profile={worldId:'windstars',saveSchemaVersion:2,
 unlocked:['windstars.base.site.meadow','windstars.base.site.mirror'],stars:['windstars.base.star.006','windstars.base.star.021'],
 quests:[],items:[],visits:[],enabled:[],clock:{hour:10.5,elapsed:109,seed:73491,mode:0,wet:0,snow:0,flow:false},
 prefs:{quality:0,volume:0,fps:0,adaptive:false,shake:false,blur:false,flash:false},
 position:{region:'windstars.base.network.creekwind',layer:'L0',xyz:at.slice(0,3),yaw}};
const saved=JSON.stringify(profile),oldSlots={[slot]:saved,'windstars.backup.pre2':'keep-original',
 'windstars.backup.import':'keep-backup','windstars.u01-copy-v2.windstars.save.2':'keep-other-candidate','windstars.wayfinding.1':'keep-guidance'};
const report={schema:'windstars.u01.g-field-f08-pixel-touch/1',status:'HOLD',
 observation:'Native PNG ImageBitmap counts of only the two verified playable dwellings. No estimated actual RAM/VRAM or device frame rates.',
 eye:profile.position,terrain:f,frozen:a.size,trial:b.size,fixtures:sha(saved),browser:'',
 entry:origin+'/index.html',viewport:{width:844,height:450},pixelRatio:.72,softwareRenderer:'SwiftShader/WebGL2; not an Android claim',
 visit:'A short ordinary walk on the existing village road, not full traversal or residency unload.',
 observer:sha(read('tests/v01-f-pixel-observer.mjs')),oldRuntimeSHA:frozen.runtime.candidate.sha256,
 productionRelease:'HOLD',android:'NOT RUN',signing:'NOT RUN',runs:[]};
mkdirSync(out,{mode:0o700});
const save=()=>write(join(out,'receipt.json'),JSON.stringify(report,null,2)+'\n',{mode:0o600});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:[
 '--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader',
 '--disable-background-timer-throttling','--disable-backgrounding-occluded-windows','--disable-renderer-backgrounding']});
report.browser=browser.version();save();
const sleep=ms=>new Promise(r=>setTimeout(r,ms)),dist=(x,y)=>Math.hypot(...x.map((v,i)=>v-y[i]));
async function observe(name,pack,shared) {
 const io=new Set(),row={name,shared,errors:[],phases:[],status:'HOLD'},q=row.errors;
 report.runs.push(row);save();
 const ctx=await browser.newContext({viewport:report.viewport,deviceScaleFactor:report.pixelRatio,isMobile:true,hasTouch:true,serviceWorkers:'block'});
 const audit=await ctx.newPage(),p=await ctx.newPage();p.setDefaultTimeout(60000);
 let prev;
 try {
  await ctx.route('**/*',r=>{
   const req=r.request(),u=new URL(req.url()),path=u.pathname.slice(1);
   if(u.origin!==origin||u.search||req.method()!=='GET'||path.includes('..')){q.push('outside local origin');return r.abort();}
   if(path==='fixture.html')return r.fulfill({contentType:'text/html',body:'<!doctype html><title>synthetic only</title>'});
   if(!pack.files.has(path)){q.push('missing '+path);return r.abort();}
   io.add(path);return r.fulfill({contentType:mime[path.split('.').at(-1)]??'application/octet-stream',body:pack.files.get(path)});
  });
  await audit.goto(origin+'/fixture.html');
  await audit.evaluate(({old,key})=>{
   for(const [k,v] of Object.entries(old))localStorage.setItem(k,v);
   window.copy=null;window.writes=[];
   window.addEventListener('storage',e=>{
    if(e.storageArea!==localStorage)return;window.writes.push(e.key);
    if(e.key===key&&e.oldValue===null&&window.copy===null)window.copy=e.newValue;
   });
  },{old:oldSlots,key:prefix+slot});
  const expected=await observePixels(p,pack.files);
  const pixelAudit=row.pixelAudit={expected,shared,samples:[]};
  p.on('pageerror',err=>q.push(err.message.slice(0,170)));
  p.on('console',m=>{if(m.type()==='error')q.push(m.text().slice(0,200));});
  const state=()=>p.locator('#world').evaluate(c=>{
   const d=c.dataset;return {p:d.m02Player?.split(',').map(Number)??[],ready:document.body.dataset.ready,
    grounded:d.m02Feet==='true',body:d.m02AvatarCollider==='true',active:d.m02DualActive,
    trains:JSON.parse(d.m02DualTrains??'[]'),routes:JSON.parse(d.m02GRegions??'[]'),debug:typeof window.debug,webgl:!!c.getContext('webgl2'),
    water:[d.m02ProtectedWater,d.m02JadeReturnProtectedWater,d.m02LakeProtectedWater,d.m02NorthProtected,d.m02FoothillsProtected]};
  });
  const t0=performance.now();
  await p.goto(report.entry,{waitUntil:'domcontentloaded'});
  await p.waitForFunction(()=>document.body.dataset.ready==='1'||document.getElementById('loading')?.textContent.includes('加载失败'),null,{timeout:150000});
  row.startupWebMs=performance.now()-t0;
  await p.waitForFunction(()=>document.getElementById('world').dataset.m02Feet==='true',null,{timeout:15000});
  const s=await state();
  assert(s.ready==='1'&&s.webgl&&s.debug==='undefined'&&s.grounded&&s.body&&!s.active);
  assert.equal(s.trains.length,5);assert(s.trains.every(q=>q[2]===0&&q[3]===0));
  assert.equal(s.routes.flatMap(k=>k.stations).length,14);
  assert.equal(s.routes.flatMap(k=>k.seams).length,4);assert.deepEqual(s.water,frozen.actualTouch.hydrologyFingerprints);
  row.seed=s;row.startErrorM=dist(s.p,profile.position.xyz);assert(row.startErrorM<.05);
  assert(await audit.evaluate(b=>window.copy===b,saved));
  for(const label of ['cold','parked']){
   if(label==='parked')await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(r)))));
   await samplePixels(p,{pixelAudit},label,true,1);
   const t=await state();assert.deepEqual(t.trains,s.trains);assert(dist(t.p,s.p)<.015);
   row.phases.push({label,p:t.p});
  }
  await p.waitForFunction(()=>document.getElementById("perf")?.textContent?.includes("次绘制"),null,{timeout:30000});
  const native=(await p.locator('#perf').textContent()).match(/(\d+) 次绘制\s+(\d+) 三角面\s+(\d+) 刚体\s+(\d+) 碰撞体/);
  assert(native);row.drawSample={draws:+native[1],faces:+native[2],bodies:+native[3],colliders:+native[4]};
  row.screenshotSHA256=sha(await p.screenshot({path:join(out,name+'.png'),timeout:45000}));save();
  const c=await ctx.newCDPSession(p),box=await p.locator('#stick').boundingBox();assert(box);
  const cx=box.x+box.width*.5,cy=box.y+box.height*.5,co=Math.cos(yaw),si=Math.sin(yaw);
  const event=(type,x,y)=>c.send('Input.dispatchTouchEvent',{type,touchPoints:x===undefined?[]:[{x,y,id:17,radiusX:6,radiusY:6,force:1}]});
  let walked=0,first=s.p,samples=0;
  for(const i of [4,8,12,8,4,0]){
   const [gx,,gz]=lane[i];let down=false;const start=performance.now();
   try{for(;;){
    const t=await state(),[x,,z]=t.p,dx=gx-x,dz=gz-z,d=Math.hypot(dx,dz);
    assert(t.grounded&&t.body&&!t.active);assert.deepEqual(t.trains,s.trains);
    walked+=Math.hypot(x-first[0],z-first[2]);first=t.p;samples++;
    if(d<.28)break;
    assert(performance.now()-start<35000,'village touch endpoint not reached');
    const r=d<.85?10:d<1.7?17:26;
    await event(down?'touchMove':'touchStart',cx+r*(co*dx+si*dz)/d,cy+r*(-si*dx+co*dz)/d);down=true;
    await sleep(d<1.7?120:160);
   }}finally{if(down)await event('touchEnd');}
  }
  await samplePixels(p,{pixelAudit},'short walking return (no residency change)',true,1);
  const finish=await state();
  const offset=Math.hypot(finish.p[0]-at[0],finish.p[2]-at[2]);
  assert(walked>12&&offset<.39);row.walk={lengthM:walked,returnM:offset,samples,grounded:true};
  const own=await audit.evaluate(({old,key,prefix})=>({
   changed:Object.keys(old).filter(k=>localStorage.getItem(k)!==old[k]),writes:window.writes,
   data:JSON.parse(localStorage.getItem(key)),
  }),{old:oldSlots,key:prefix+slot,prefix});
  assert(!own.changed.length&&own.writes.length>0&&own.writes.every(k=>k?.startsWith(prefix)));
  assert.deepEqual(own.data.stars,profile.stars);assert.equal(own.data.position.region,profile.position.region);
  assert(!q.length);row.oldSlotsUnchanged=5;
  row.localReads={files:io.size,total:[...io].reduce((t,k)=>t+pack.files.get(k).length,0),dwellings:[...io].filter(n=>n.startsWith('v01f/b/')).length};
  assert.equal(row.localReads.dwellings,4);
  row.status='PASS';save();
  console.log(name,row.startupWebMs,row.walk,pixelAudit.samples);
 }catch(error){row.error=String(error.message??error).slice(0,280);throw error;}
 finally{save();await ctx.close();}
}
try{
 await observe('control',a,false);await observe('shared',b,true);
 const [c,t]=report.runs;
 assert.deepEqual(c.seed,t.seed);assert.deepEqual(c.localReads.dwellings,t.localReads.dwellings);
 assert.equal(c.drawSample.bodies,t.drawSample.bodies);assert.equal(c.drawSample.colliders,t.drawSample.colliders);
 const [u,v]=[c,t].map(x=>x.pixelAudit.samples[0]);
 assert.equal(u.live-v.live,4);assert.equal(u.liveRGBA8EquivalentB-v.liveRGBA8EquivalentB,262144);
 report.change={gainedImageCopies:4,rgba8EquivalentSavedBytes:262144,packBytes:b.size.bytes-a.size.bytes,
  noAdditionalAssetFiles:true,unchangedDwellings:4,timings:'descriptive one pair, no speed-up inference',
  release:'Not triggered by road travel; separate isolated renderer tests explicit retirement.'};
 report.status='PASS scoped game native PNG counts and short contact-safe touch return';
 save();
}finally{await browser.close();}
