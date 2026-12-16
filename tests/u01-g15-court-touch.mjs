// Only this G court and one admitted-for-local-testing object. Both runs use
// the real offline production app entry; neither uses private saves or the APK.
// CHROMIUM=... node tests/u01-g15-court-touch.mjs OFF ON NEW_OUT [--field-composed]
// The composed mode checks the exact joint build in a single real touch run;
// it does not rerun the previous one-prop control or the F08 standalone route.
import assert from 'node:assert/strict';
import {readFileSync as read,lstatSync,readdirSync,mkdirSync,writeFileSync as write} from 'node:fs';
import {createHash} from 'node:crypto';
import {join} from 'node:path';
import {chromium} from 'playwright';
import {observePixels,samplePixels} from './v01-f-pixel-observer.mjs';
const [off,on,out,mode]=process.argv.slice(2);
assert(mode===undefined||mode==='--field-composed');
const composed=mode==='--field-composed';
const sha=b=>createHash('sha256').update(b).digest('hex'),json=p=>JSON.parse(read(p));
const base=json('checks/u01/g-field-margin.json');
const pack=p=>{
 const files=new Map(),spec=readdirSync(p,{recursive:true}).sort().flatMap(name=>{
   const f=join(p,name),n=lstatSync(f);assert(!n.isSymbolicLink());
   if(!n.isFile())return [];const b=read(f);files.set(name,b);return [{name,bytes:b.length,sha256:sha(b)}];
 });
 const {source,result}=json(p+'.receipt.json');
 assert.deepEqual(result,{files:spec.length,bytes:spec.reduce((n,f)=>n+f.bytes,0),sha256:sha(JSON.stringify(spec))});
 return {source,result,files,spec};
};
const a=pack(off),b=pack(on);
const {courtG15:prop,dwellingPixels,fieldSceneryComposition,...source}=b.source;
assert.equal(dwellingPixels,composed?'F08-shared-dwelling-PNG-v1':undefined);
assert.equal(fieldSceneryComposition,composed?'G-field-margin+F08-dwellings+G15-one-court-v1':undefined);
assert.deepEqual(source,a.source);
if(composed)assert.equal(source.surfaceFlora,base.plantBindings.combinedPayload);
assert.deepEqual(a.result,base.runtime.candidate);
const media=pk=>pk.spec.filter(x=>x.name!=='index.html'&&!x.name.startsWith('assets/'));
assert.deepEqual(media(b).filter(m=>m.name!==prop.resource),media(a));
assert(!a.files.has(prop.resource)&&b.files.get(prop.resource)?.length===12392);
assert.equal(sha(b.files.get(prop.resource)),prop.sha256);
const origin='https://appassets.androidplatform.net',slot='windstars.save.2',prefix='windstars.u01-g-copy-v2.';
const pose=[343.59064139162194,17.52268614981994,107.40395590803236],yaw=-.9883558430829165,goal=[340.34134,105.27231];
const save=JSON.stringify({worldId:'windstars',saveSchemaVersion:2,
 unlocked:['windstars.base.site.meadow','windstars.base.site.mirror'],stars:['windstars.base.star.006','windstars.base.star.021'],
 quests:[],items:[],visits:[],enabled:[],clock:{hour:10.5,elapsed:109,seed:73491,mode:0,wet:0,snow:0,flow:false},
 prefs:{quality:0,volume:0,fps:0,adaptive:false,shake:false,blur:false,flash:false},
 position:{region:'windstars.base.network.creekwind',layer:'L0',xyz:pose,yaw}});
const savedKeys={[slot]:save,'windstars.backup.pre2':'keep-pre2','windstars.backup.import':'keep-import','windstars.u01-copy-v2.windstars.save.2':'keep-other-copy',
'windstars.wayfinding.1':'keep-guide'};
const report={schema:composed?'windstars.u01.g-field-scenery-touch/1':'windstars.u01.g15-court-web/1',status:'HOLD',
 ...(composed?{context:'One exact combined candidate; real courtyard walk, two dwelling PNG caches, field recipe fingerprint (separate field path not rerun)'}:{}),
 proposal:prop,control:a.result,trial:b.result,origin:origin+'/index.html',fixture:sha(save),entryPose:pose,yaw,terrain:source.world,
 browser:'',viewport:{width:844,height:390},pixelRatio:.72,scope:'Actual Chromium WebGL / SwiftShader, one private prop, not Android',
 approval:'HOLD',android:'NOT RUN',signing:'NOT RUN',runs:[]};
const mime={html:'text/html',js:'application/javascript',css:'text/css',json:'application/json',png:'image/png',
 glb:'model/gltf-binary',wasm:'application/wasm',ktx2:'image/ktx2'};
mkdirSync(out,{mode:0o700});const flush=()=>write(join(out,'receipt.json'),JSON.stringify(report,null,2)+'\n',{mode:0o600});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:[
 '--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-background-timer-throttling',
 '--disable-backgrounding-occluded-windows','--disable-renderer-backgrounding']});
report.browser=browser.version();flush();
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function run(name,build,expected){
 const row={name,status:'HOLD',errors:[],shots:{}},errors=row.errors;report.runs.push(row);flush();
 const context=await browser.newContext({viewport:report.viewport,deviceScaleFactor:report.pixelRatio,hasTouch:true,isMobile:true,serviceWorkers:'block'});
 const audit=await context.newPage(),page=await context.newPage();page.setDefaultTimeout(60000);
 const seen=new Map();
 const state=()=>page.locator('#world').evaluate(c=>{const d=c.dataset;return {
  p:d.m02Player?.split(',').map(Number)??[],ground:d.m02Feet==='true',body:d.m02AvatarCollider==='true',
  trains:JSON.parse(d.m02DualTrains??'[]'),routes:JSON.parse(d.m02GRegions??'[]'),active:d.m02DualActive,debug:typeof window.debug,
  webgl:!!c.getContext('webgl2'),water:[d.m02ProtectedWater,d.m02JadeReturnProtectedWater,d.m02LakeProtectedWater,d.m02NorthProtected,d.m02FoothillsProtected]
 };});
 const snap=async k=>row.shots[k]=sha(await page.screenshot({path:join(out,name+'-'+k+'.png'),timeout:40000}));
 try{
  await context.route('**/*',r=>{
   const q=r.request(),u=new URL(q.url()),path=u.pathname.slice(1);
   if(u.origin!==origin||q.method()!=='GET'||u.search||path.includes('..')){errors.push('outside offline app');return r.abort();}
   if(path==='fixture.html')return r.fulfill({contentType:'text/html',body:'<!doctype html><title>synthetic test</title>'});
   if(!build.files.has(path)){errors.push('missing '+path);return r.abort();}
   seen.set(path,(seen.get(path)??0)+1);return r.fulfill({contentType:mime[path.split('.').at(-1)]??'application/octet-stream',body:build.files.get(path)});
  });
  await audit.goto(origin+'/fixture.html');
  await audit.evaluate(({before,key})=>{
   for(const [k,v] of Object.entries(before))localStorage.setItem(k,v);
   window.copy=null;window.writes=[];
   window.addEventListener('storage',e=>{if(e.storageArea===localStorage){
    window.writes.push(e.key);if(e.key===key&&e.oldValue===null&&window.copy===null)window.copy=e.newValue;
   }});
  },{before:savedKeys,key:prefix+slot});
  page.on('pageerror',e=>errors.push(e.message.slice(0,190)));
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,190));});
  if(composed)row.pixelAudit={expected:await observePixels(page,build.files),shared:true,samples:[]};
  await page.goto(report.origin,{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>document.body.dataset.ready==='1'||document.getElementById('loading')?.textContent.includes('加载失败'),null,{timeout:145000});
  const ready=await page.evaluate(()=>[document.body.dataset.ready,document.getElementById('loading')?.textContent]);assert.equal(ready[0],'1',ready[1]);
  await page.waitForFunction(()=>document.getElementById('perf')?.textContent.includes('次绘制'));
  const s=await state();
  assert(s.webgl&&s.debug==='undefined'&&s.ground&&s.body&&!s.active);
  assert.equal(s.trains.length,5);assert(s.trains.every(q=>q[2]===0&&q[3]===0));
  assert.equal(s.routes.flatMap(q=>q.stations).length,14);assert.deepEqual(s.water,base.actualTouch.hydrologyFingerprints);
  row.restoreErrorM=Math.hypot(...s.p.map((v,i)=>v-pose[i]));assert(row.restoreErrorM<.05);
  assert(await audit.evaluate(s=>window.copy===s,save));
  const perf=(await page.locator('#perf').innerText()).match(/(\d+) 次绘制\s+(\d+) 三角面\s+(\d+) 刚体\s+(\d+) 碰撞体/);
  assert(perf);
  row.seed=s;row.draws={calls:+perf[1],faces:+perf[2],bodies:+perf[3],colliders:+perf[4]};
  if(composed)await samplePixels(page,row,'cold two cottages with the court prop',true,1);
  await snap('ring');flush();
  const c=await context.newCDPSession(page),k=await page.locator('#stick').boundingBox();assert(k);
  const x0=k.x+k.width*.5,y0=k.y+k.height*.5,cos=Math.cos(yaw),sin=Math.sin(yaw);
  const touch=(type,x,y)=>c.send('Input.dispatchTouchEvent',{type,touchPoints:x===undefined?[]:[{x,y,id:17,radiusX:6,radiusY:6,force:1}]});
  const samples=[];
  for(const target of [goal,pose.filter((_,i)=>i!==1)]){
   let down=false,deadline=Date.now()+65000;
   try{for(;;){
    const q=await state(),[x,,z]=q.p,dx=target[0]-x,dz=target[1]-z,d=Math.hypot(dx,dz);
    assert(q.ground&&q.body&&!q.active);assert.deepEqual(q.trains,s.trains);
    samples.push(q.p);if(d<.32)break;assert(Date.now()<deadline,'real touch did not reach each courtyard endpoint');
    const r=d<.8?10:d<1.7?17:26;
    await touch(down?'touchMove':'touchStart',x0+r*(cos*dx+sin*dz)/d,y0+r*(-sin*dx+cos*dz)/d);down=true;
    await sleep(d<1.7?120:160);
   }}finally{if(down)await touch('touchEnd');}
   if(target===goal)await snap('court');
  }
  const travelled=samples.slice(1).reduce((v,p,i)=>v+Math.hypot(p[0]-samples[i][0],p[2]-samples[i][2]),0);
  assert(travelled>6&&travelled<10);
  row.walk={travelledM:travelled,samples:samples.length,final:samples.at(-1),groundEverySample:true};
  if(composed)await samplePixels(page,row,'return to the shared courtyard',true,1);
  const legacy=await audit.evaluate(({saved,key,prefix})=>({
   changed:Object.keys(saved).filter(k=>localStorage.getItem(k)!==saved[k]),copy:JSON.parse(localStorage.getItem(key)),
   localWrites:window.writes.filter(k=>k?.startsWith(prefix)).length,writes:window.writes.length
  }),{saved:savedKeys,key:prefix+slot,prefix});
  assert(!legacy.changed.length&&legacy.writes>0&&legacy.localWrites===legacy.writes);
  assert.deepEqual(legacy.copy.stars,['windstars.base.star.006','windstars.base.star.021']);
  assert.equal(legacy.copy.position.region,'windstars.base.network.creekwind');
  row.originalSlots=Object.keys(savedKeys).length;
  row.propRequests=seen.get(prop.resource)??0;assert.equal(row.propRequests,expected);assert(!errors.length);
  row.status='PASS';flush();console.log(name,row.draws,row.walk,row.propRequests);
 }catch(e){row.error=String(e.message??e).slice(0,280);flush();throw e;}
 finally{await context.close();}
}
try{
 if(composed){
  await run('field-composed',b,1);
  const [t]=report.runs;
  const previous=json('checks/u01/g15-court-prop-verified.json').production.comparison.find(r=>r.name==='court-prop').render;
  assert.equal(t.draws.bodies,previous.bodies);
  assert.equal(t.draws.colliders,previous.colliders);
  report.status='PASS combined cold host: F08 pixels and one court prop during touch; original slots protected';
  flush();
 }else{
   await run('control',a,0);await run('court-prop',b,1);
   const [c,t]=report.runs,{p:oldPose,...oldState}=c.seed,{p:newPose,...newState}=t.seed;
   assert.deepEqual(oldState,newState);
   // The stationary pose is sampled on independently scheduled physics frames.
   // Preserve the byte-level test as a diagnostic, under the existing G A/B
   // same-camera 2 mm compare bound rather than treating it as a motion gate.
   const poseDeltaM=Math.hypot(...oldPose.map((x,i)=>x-newPose[i]));
   assert(poseDeltaM<.002);
   report.cameraCompare={poseDeltaM,bitwiseEqual:poseDeltaM===0,sceneBoundM:.002};
   assert.equal(c.draws.bodies,t.draws.bodies);assert.equal(c.draws.colliders,t.draws.colliders);
   assert.notEqual(c.shots.ring,t.shots.ring);
   report.renderDelta={calls:t.draws.calls-c.draws.calls,faces:t.draws.faces-c.draws.faces,bodies:0,colliders:0};
   report.status='PASS one local prop in same cold G world and short physical touch return';flush();
 }
}finally{await browser.close();}
