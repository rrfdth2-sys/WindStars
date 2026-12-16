/** Real, unchanged production launcher in two clean Web contexts. Only the
 * offline resource handler and the app-version JSON are provided by the test.
 * The synthetic save frames the existing vine-bearing Silver Forest arch.
 * CHROMIUM=... BUILD_TOOLS_DIR=... node tests/u01-privacy-web.mjs ORIGINAL CLEARED OUT
 */
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {mkdirSync,readFileSync as read,writeFileSync as write} from 'node:fs';
import {join} from 'node:path';
import {chromium} from 'playwright';
import {readBadging} from '../android/r01/policy.mjs';

const [baseline,derivative,out]=process.argv.slice(2);
const sha=b=>createHash('sha256').update(b).digest('hex');
const pin=(f,h)=>{const b=read(f);assert.equal(sha(b),h);return JSON.parse(b)};
const pack=pin('checks/u01/android-v2-privacy-package.json','8fc2f38bef8c85ba5bfb40e727af0267ce53ac9d64f5af627b65762da1237b48');
const model=pin('checks/u01/android-v2-privacy-model.json','a08cad31ac014a7d87d4691bf2f3b1065f5c4e9098fec829e5e7a5514aa3898f');
const old=pin('checks/u01/android-v2-local-unsigned.json','af6593eadebfce133d6624b0bd312212374d35e04dd0fdb895b6405c72a8d488');
const journey=pin('checks/u01/android-v2-journey.json','4dd2e4878451ef39ee2862d0d847bf920fe10e6cd6c0402bd7350d863406c185');
assert(old.package.sha256===pack.upstream&&journey.apk===pack.upstream&&model.images.texturesEqualRGBA===15);
const tool=join(process.env.BUILD_TOOLS_DIR,'aapt2');
assert.equal(sha(read(tool)),old.sdk.tools.aapt2);
const entry='https://appassets.androidplatform.net',main=entry+'/index.html';
const assessment={schema:'windstars.u01.privacy-comparison/1',scope:'Two independent offline Chromium origins with actual archive payloads. Synthetic B25-compatible progress. No OS install, version bridge simulated from aapt2.',
 source:sha(read(new URL(import.meta.url))),entry:main,site:'Silver Forest arch; existing Prop_Vine1 on both sides',
 renderer:'Chromium SwiftShader; not a phone benchmark',scene:[-144,-12],viewport:{width:844,height:390},
 fullVillageRoute:'PASS on original V2 reference only, NOT RUN on derivative',android:'NOT RUN',overlay:'NOT RUN',rollback:'NOT RUN',signing:'NOT RUN',release:'HOLD',status:'HOLD',cases:[]};
const root='windstars.save.2',copy='windstars.u01-copy-v2.'+root;
const fixture=JSON.stringify({
 worldId:'windstars',saveSchemaVersion:2,
 unlocked:['windstars.base.site.meadow','windstars.base.site.mirror','windstars.base.site.silver','windstars.base.site.jade'],
 stars:['windstars.base.star.006','windstars.base.star.021'],quests:[],items:[],visits:[],enabled:[],
 clock:{hour:10.5,elapsed:109,seed:73491,mode:0,wet:0,snow:0,flow:false},
 prefs:{quality:0,volume:0,fps:0,adaptive:false,shake:false,blur:false,flash:false},
 position:{region:'windstars.base.site.silver',layer:'L0',xyz:[0,.012,0],yaw:0}});
assessment.fixtureSHA=sha(fixture);
mkdirSync(out,{mode:0o700});
const flush=()=>write(join(out,'comparison.json'),JSON.stringify(assessment,null,2)+'\n',{mode:0o600});
const types={html:'text/html',js:'application/javascript',css:'text/css',json:'application/json',glb:'model/gltf-binary',gltf:'model/gltf+json',png:'image/png',wasm:'application/wasm',ktx2:'image/ktx2'};
const browser=await chromium.launch({executablePath:process.env.CHROMIUM,
 args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const run=async (name,apk,expected,web)=>{
 assert.equal(sha(read(apk)),expected);
 const badge=readBadging(execFileSync(tool,['dump','badging',apk],{encoding:'utf8'}));
 assert.deepEqual(badge,pack.manifest);
 const files=new Map(),inventory=[];
 for(const key of execFileSync('unzip',['-Z1',apk]).toString().split('\n').filter(k=>k.startsWith('assets/')).sort()){
  const data=execFileSync('unzip',['-p',apk,key],{maxBuffer:16e6});
  files.set(key.slice(7),data);inventory.push({name:key.slice(7),bytes:data.length,sha256:sha(data)});
 }
 assert(files.size===81&&sha(JSON.stringify(inventory))===web.sha256);
 const row={name,sha256:expected,web,versionSource:'aapt2',status:'HOLD'};
 assessment.cases.push(row);flush();
 const ctx=await browser.newContext({viewport:assessment.viewport,deviceScaleFactor:1,isMobile:true,hasTouch:true});
 try{
  const loaded=new Set(),errors=[];let calls=0;const handle='fixture.html';
  await ctx.route('**/*',route=>{
   const req=route.request(),u=new URL(req.url()),path=u.pathname.slice(1);
   if(u.origin!==entry||req.method()!=='GET'||u.search||path.includes('..')){errors.push('off contract');return route.abort();}
   if(path===handle)return route.fulfill({contentType:'text/html',body:'<!doctype html><title>fixture</title>'});
   if(path==='__windstars_installed_build.json'){calls++;return route.fulfill({json:{versionName:badge.versionName,versionCode:badge.versionCode}});}
   if(!files.has(path)){errors.push('missing file');return route.abort();}
   loaded.add(path);return route.fulfill({body:files.get(path),contentType:types[path.split('.').at(-1)]??'application/octet-stream'});
  });
  const audit=await ctx.newPage();await audit.goto(entry+'/'+handle);
  await audit.evaluate(({k,b})=>{localStorage.setItem(k,b);window.writes=[];window.addEventListener('storage',e=>{if(e.storageArea===localStorage)window.writes.push(e.key);});},{k:root,b:fixture});
  const p=await ctx.newPage();p.setDefaultTimeout(120000);
  p.on('pageerror',e=>errors.push(e.message));
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
  await p.goto(main,{waitUntil:'domcontentloaded'});
  await p.waitForFunction(()=>document.body.dataset.ready==='1'||document.querySelector('#loading')?.textContent.includes('加载失败'));
  const state=await p.evaluate(k=>{
   const w=document.getElementById('world'),d=w.dataset;
   return {ready:document.body.dataset.ready,debug:typeof window.debug,webgl:!!w.getContext('webgl2'),position:d.m02Player?.split(',').map(Number),
    grounded:d.m02Feet,mode:d.m02RidePhase,owners:JSON.parse(d.m02DualTrains??'[]').length,save:JSON.parse(localStorage.getItem(k))?.position??null,
    error:document.getElementById('loading')?.textContent?.slice(0,80)};
  },copy);
  if(state.ready!=='1')throw Error('production scene did not open: '+String(state.error).slice(0,68));
  row.initial=state;flush();assert(state.webgl&&state.debug==='undefined'&&state.owners===5&&state.mode==='walk');
  assert(state.save.region==='windstars.base.site.silver'&&state.save.layer==='L0');
  assert(Math.hypot(state.position[0]+144,state.position[2]+12)<.1);
  assert(loaded.has('scenery.glb'));
  const c=await ctx.newCDPSession(p);
  const touch=(type,py)=>c.send('Input.dispatchTouchEvent',{type,touchPoints:py?[{x:476,y:py}]:[]});
  await touch('touchStart',228);await touch('touchMove',184);await touch('touchEnd');await c.detach();
  await p.waitForFunction(()=>parseFloat(getComputedStyle(document.querySelector('#toast')).opacity)<.15,null,{timeout:45000});
  await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))));
  const shot=await p.screenshot({path:join(out,name+'.png')});row.screen=sha(shot);
  await p.tap('#settings');
  await p.waitForFunction(()=>document.querySelector('#installed-build')?.textContent==='版本 0.4.0 · B26');
  row.version=await p.locator('#installed-build').innerText();await p.tap('#close');
  await p.waitForFunction(()=>!document.querySelector('dialog').open);
  await p.close();
  const evidence=await audit.evaluate(({orig,privateKey})=>({old:localStorage.getItem(orig),changes:window.writes,
   position:JSON.parse(localStorage.getItem(privateKey)).position}),{orig:root,privateKey:copy});
  assert.equal(evidence.old,fixture);assert(evidence.changes.length&&evidence.changes.every(k=>k?.startsWith('windstars.u01-copy-v2.')));
  assert.deepEqual(errors,[]);assert(calls>0);
  row.requested=loaded.size;row.originalUnchanged=true;row.lastPosition=evidence.position;
  row.status='PASS scoped cold launch and touch';flush();console.log(name,row.requested,row.initial.position,row.version);
 }finally{await ctx.close()}
};
try{
 await run('control',baseline,pack.upstream,pack.webControl);
 await run('clean',derivative,pack.package.sha256,pack.web);
 const [a,b]=assessment.cases;
 assert.deepEqual(a.initial,b.initial);assert.deepEqual(a.lastPosition,b.lastPosition);
 assessment.sameStartAndGaze=true;
 assessment.imageReadback=JSON.parse(execFileSync('python3',['-c',String.raw`
from PIL import Image,ImageChops,ImageStat
import sys,json
a,b=[Image.open(x).convert('RGB') for x in sys.argv[1:]]
assert a.size==b.size==(844,390) and min(ImageStat.Stat(a).stddev)>5 and min(ImageStat.Stat(b).stddev)>5
delta=ImageChops.difference(a,b)
print(json.dumps({'width':a.width,'height':a.height,'samePixels':delta.getbbox()==None,'maeRGB':ImageStat.Stat(delta).mean,
'notes':'Production animation and weather left live. Descriptive only; exact texture comparison is separate.'}))
`,join(out,'control.png'),join(out,'clean.png')],{encoding:'utf8'}));
 assessment.status='PASS equivalent launcher state and settings on both archive payloads; visual review still required';
 console.log(assessment.status,assessment.imageReadback);
}finally{flush();await browser.close()}
