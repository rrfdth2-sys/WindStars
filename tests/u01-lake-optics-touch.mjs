// One actual local production WebGL run at the verified Mirror Lake save.
// Only observes the existing renderer and sends device touch; no debug warp,
// physics write, fake shader state, external asset request or real user save.
import assert from 'node:assert/strict';
import {readFileSync as read,readdirSync,lstatSync,mkdirSync,writeFileSync as write} from 'node:fs';
import {createHash} from 'node:crypto';
import {join} from 'node:path';
import {chromium} from 'playwright';

const [web,local,out]=process.argv.slice(2);assert(out);
const sha=b=>createHash('sha256').update(b).digest('hex'),json=n=>JSON.parse(read(n));
const native=json(local);
assert.equal(native.stage,'PASS L0/L1 exact builds and native S4 optics kernel only');
const files=new Map(),spec=readdirSync(web,{recursive:true}).sort().flatMap(name=>{
 const p=join(web,name),s=lstatSync(p);assert(!s.isSymbolicLink());
 if(!s.isFile())return [];
 const b=read(p);files.set(name,b);return [{name,bytes:b.length,sha256:sha(b)}];
});
const actual={files:spec.length,bytes:spec.reduce((n,x)=>n+x.bytes,0),sha256:sha(JSON.stringify(spec))};
assert.deepEqual(actual,native.trial);assert.deepEqual(actual,json(web+'.receipt.json').result);
const one=prefix=>spec.find(f=>f.name.startsWith(prefix)&&f.name.endsWith('.js')).name;
const three=one('assets/three-'),raw=files.get(three).toString();
const klass=raw.match(/class ([$\w]+) extends [$\w]+\{constructor\(\)\{super\(\),this.isScene=!0/)[1];
const alias=raw.slice(raw.lastIndexOf('export{')).match(new RegExp('\\b'+klass+' as ([$\\w]+)(?:,|})'))[1];
const origin='https://appassets.androidplatform.net', slot='windstars.save.2', isolated='windstars.u01-g-copy-v2.';
const fixture=JSON.stringify({worldId:'windstars',saveSchemaVersion:2,
 unlocked:['windstars.base.site.meadow','windstars.base.site.mirror'],stars:['windstars.base.star.006','windstars.base.star.021'],
 quests:[],items:[],visits:[],enabled:[],clock:{hour:10,elapsed:109,seed:73491,mode:0,wet:0,snow:0,flow:false},
 prefs:{quality:0,volume:0,fps:0,adaptive:false,shake:false,blur:false,flash:false},
 position:{region:'windstars.base.site.mirror',layer:'L0',xyz:[20.69622,-.20,-6.25033],yaw:0}});
const old={[slot]:fixture,'wind-stars-v1':'keep-old','windstars.backup.pre2':'keep-original',
 'windstars.backup.import':'keep-backup','windstars.wayfinding.1':'keep-wayfinding'};
const viewport={width:844,height:390},mime={html:'text/html',js:'application/javascript',wasm:'application/wasm',
 json:'application/json',css:'text/css',glb:'model/gltf-binary',png:'image/png',ktx2:'image/ktx2'};
const report={schema:'windstars.u01.g-lake-optics-touch/1',state:'HOLD',actual,fixtureSha256:sha(fixture),viewport,pixelRatio:.72,
 knownS4:'Same water field/geometry/locomotion/flow map. Dust and shaft draw caps only.',android:'NOT RUN',release:'HOLD',
 pictures:{},errors:[]};
mkdirSync(out,{mode:0o700});
const flush=()=>write(join(out,'receipt.json'),JSON.stringify(report,null,2)+'\n',{mode:0o600});
const chrome=await chromium.launch({executablePath:process.env.CHROMIUM,args:[
 '--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader',
 '--enable-unsafe-swiftshader','--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows']});
report.browser=chrome.version();flush();
try{
 const context=await chrome.newContext({viewport,deviceScaleFactor:report.pixelRatio,hasTouch:true,isMobile:true,serviceWorkers:'block'});
 const audit=await context.newPage(),page=await context.newPage();
 await context.route('**/*',r=>{
  const q=r.request(),u=new URL(q.url()),name=u.pathname.slice(1);
  if(u.origin!==origin||q.method()!=='GET'||u.search||name.includes('..')){report.errors.push('outside pinned Web');return r.abort();}
  if(name==='fixture.html')return r.fulfill({contentType:'text/html',body:'<!doctype html><title>synthetic save fixture</title>'});
  if(!files.has(name)){report.errors.push('missing '+name);return r.abort();}
  return r.fulfill({contentType:mime[name.split('.').at(-1)]??'application/octet-stream',body:files.get(name)});
 });
 await audit.goto(origin+'/fixture.html');
 await audit.evaluate(({old,key})=>{
  for(const [k,v] of Object.entries(old))localStorage.setItem(k,v);
  window.first=null;window.changes=[];
  window.addEventListener('storage',e=>{if(e.storageArea===localStorage){
   window.changes.push(e.key);if(e.key===key&&e.oldValue===null&&!window.first)window.first=e.newValue;
  }});
 },{old,key:isolated+slot});
 page.on('pageerror',e=>report.errors.push(e.message.slice(0,150)));
 page.on('console',e=>{if(e.type()==='error')report.errors.push(e.text().slice(0,150));});
 // Reuse the proven donor observer seam without the old driver or source shaders.
 await page.addInitScript(({origin,three,alias})=>{
  if(location.href!==origin+'/index.html')return;
  const observed=window.u01Lake={frames:[],touches:[],errors:[],last:null};
  document.addEventListener('pointerdown',e=>observed.touches.push({id:e.target.id,type:e.pointerType,trusted:e.isTrusted}),true);
  import('/'+three).then(m=>{
   const p=m[alias].prototype,after=p.onAfterRender;
   p.onAfterRender=function(r,scene,cam){
    const result=after.call(this,r,scene,cam);
    if(this!==scene||r.getRenderTarget()!==null||r.domElement?.id!=='world'||document.body.dataset.ready!=='1')return result;
    try{
     let actor=scene.getObjectByName('Liora');
     while(actor?.parent&&actor.parent!==scene)actor=actor.parent;
     const s=scene.getObjectByName('s4/silt'),b=scene.getObjectByName('s4/shafts'),
       wake=scene.getObjectByName('s4/interaction/wake');
     if(!actor||!s||!b||!wake)return result;
     const f={tick:performance.now(),p:actor.position.toArray(),eye:cam.position.toArray(),
       dust:s.visible?s.geometry.drawRange.count:0,shafts:b.visible?b.count:0,wake:wake.count};
     observed.last=f;observed.frames.push(f);if(observed.frames.length>1000)observed.frames.shift();
    }catch(e){observed.errors.push(String(e));}
    return result;
   };
  }).catch(e=>observed.errors.push(String(e)));
 },{origin,three,alias});
 await page.goto(origin+'/index.html',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>document.body.dataset.ready==='1'||document.getElementById('loading')?.textContent.includes('加载失败'),null,{timeout:105000});
 assert.equal(await page.evaluate(()=>document.body.dataset.ready),'1');
 const wait=(fn,arg,ms=35000)=>page.waitForFunction(fn,arg,{timeout:ms});
 const sample=()=>page.evaluate(()=>u01Lake.last);
 await wait(()=>window.u01Lake?.last&&document.getElementById('run').textContent.trim()==='奔跑');
 const start=await sample();assert(Math.hypot(start.p[0]-5.69622,start.p[2]-65.74967)<.5 && start.p[1]>.1&&!start.dust);
 const copied=await audit.evaluate(raw=>window.first===raw,fixture);assert(copied);
 const cdp=await context.newCDPSession(page);
 const hold=async(id,end)=>{
  const z=await page.locator(id).boundingBox();assert(z);
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:z.x+z.width*.5,y:z.y+z.height*.5,id:15,radiusX:5,radiusY:5,force:1}]});
  try{await end();}finally{await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});}
 };
 const stick=await page.locator('#stick').boundingBox();assert(stick);
 const push=async(dir,end)=>{
  const x=stick.x+stick.width*.5,y=stick.y+stick.height*.5;
  const send=(type,y)=>cdp.send('Input.dispatchTouchEvent',{
   type,touchPoints:y===undefined?[]:[{x,y,id:16,radiusX:5,radiusY:5,force:1}]
  });
  await send('touchStart',y);
  try{await send('touchMove',y+dir*stick.height*.41);await end();}
  finally{await send('touchEnd');}
 };
 const picture=async n=>{const p=n+'.png';report.pictures[n]=sha(await page.screenshot({path:join(out,p),timeout:40000}));};
 report.start=start;flush();
 await push(-1,()=>wait(()=>u01Lake.last&&u01Lake.last.p[2]<49 &&
   u01Lake.last.p[1]<-.25&&document.getElementById('run').textContent.trim()==='潜水'));
 const wet=await sample();
 assert(wet.p[2]<start.p[2]-12);report.entered=wet;flush();
 await hold('#run',()=>wait(y=>u01Lake.last && u01Lake.last.p[1]<Math.min(-2.9,y-1.3) &&
   u01Lake.last.eye[1]<-.26 && u01Lake.last.dust===36,wet.p[1]));
 const deep=await sample();assert(deep.dust===36&&deep.shafts===0);
 report.deep=deep;await picture('lake-underwater');flush();
 const idle0=await sample();
 await wait(t=>u01Lake.frames.filter(f=>f.tick>t).length>=5,idle0.tick);
 const idle=await sample();assert(Math.abs(idle.p[1]-idle0.p[1])<.11,"neutral dive unexpectedly changes depth");
 await hold('#jump',()=>wait(()=>u01Lake.last&&u01Lake.last.p[1]>-1.45&&!u01Lake.last.dust));
 const rise=await sample();assert(rise.p[1]>idle.p[1]+.70);
 report.rise=rise;flush();
 await push(1,()=>wait(()=>u01Lake.last&&u01Lake.last.p[2]>65.5&&u01Lake.last.p[1]>.16&&!u01Lake.last.dust &&
   document.getElementById('run').textContent.trim()==='奔跑'));
 report.bank=await sample();await picture('lake-returned-to-bank');
 const oldStatus=await audit.evaluate(({old,key,isolated})=>({
  changed:Object.keys(old).filter(k=>localStorage.getItem(k)!==old[k]),target:JSON.parse(localStorage.getItem(key)),
  writes:window.changes.length,external:window.changes.filter(k=>!k?.startsWith(isolated))}),{old,key:isolated+slot,isolated});
 assert(!oldStatus.changed.length&&!oldStatus.external.length&&oldStatus.writes>0);
 assert.deepEqual(oldStatus.target.stars,['windstars.base.star.006','windstars.base.star.021']);
 assert.equal(oldStatus.target.position.region,'windstars.base.site.mirror');
 const data=await page.evaluate(()=>({
  through:JSON.parse(document.getElementById('world').dataset.m02DualTrains??'[]'),
  stations:JSON.parse(document.getElementById('world').dataset.m02GRegions??'[]').flatMap(x=>x.stations).length,
  bits:window.u01Lake,debug:typeof window.debug}));
 assert.equal(data.debug,'undefined');assert.equal(data.through.length,5);
 assert(data.through.every(x=>!x[2]&&!x[3]));assert.equal(data.stations,14);
 assert(!data.bits.errors.length&&!report.errors.length);
 assert(data.bits.touches.some(x=>x.id==='run')&&data.bits.touches.some(x=>x.id==='jump')&&data.bits.touches.every(x=>x.type==='touch'&&x.trusted));
 assert(data.bits.frames.some(x=>x.dust===36)&&data.bits.frames.every(x=>[0,36,52].includes(x.dust)&&x.shafts===0));
 report.state='PASS scoped Mirror Lake touch (enter water, dive, neutral hold, climb, return to bank)';
 report.neutral={samples:5,dy:idle.p[1]-idle0.p[1],depthBeforeY:idle0.p[1],depthAfterY:idle.p[1]};
 report.rise=rise;report.originalSlots=Object.keys(old).length;report.privateSlotWrites=oldStatus.writes;
 report.owners=data.through.length;report.stations=data.stations;report.touches=data.bits.touches;
 report.frameCounts={total:data.bits.frames.length,dust36:data.bits.frames.filter(x=>x.dust===36).length};
 flush();
 await context.close();
}catch(error){report.failure=String(error.message??error).slice(0,360);flush();throw error;}
finally{await chrome.close();}
