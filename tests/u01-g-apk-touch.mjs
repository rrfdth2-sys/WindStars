/** Narrow appassets replay directly from one actual unsigned archive.
 * Chromium only: no OS install, no device state, no unsigned delivery.
 * CHROMIUM=... BUILD_TOOLS_DIR=... node tests/u01-g-apk-touch.mjs APK INSPECTION_JSON NEW_OUT
 */
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {mkdirSync,readFileSync as read,writeFileSync as write} from 'node:fs';
import {join} from 'node:path';
import {chromium} from 'playwright';
import {readBadging} from '../android/r01/policy.mjs';
const [apk,inspection,out]=process.argv.slice(2);
const sha=b=>createHash('sha256').update(b).digest('hex'),json=p=>JSON.parse(read(p));
const pack=json(inspection),payloadHash=sha(read(apk));
assert.equal(payloadHash,pack.package.sha256);
assert.equal(pack.source,'896451e9e173e03d2be98baa5baece54d8d03d1e');
assert(pack.package.signing.startsWith('ABSENT')&&!pack.readyForUser&&pack.release==='HOLD');
const aapt=join(process.env.BUILD_TOOLS_DIR,'aapt2');assert.equal(sha(read(aapt)),pack.sdk.tools.aapt2);
const badge=readBadging(execFileSync(aapt,['dump','badging',apk],{encoding:'utf8'}));
assert.deepEqual(badge,pack.manifest);
const packed=new Map(),inventory=[];
const names=execFileSync('unzip',['-Z1',apk],{encoding:'utf8'}).trim().split('\n').sort();
assert(names.length===pack.package.entries&&names.length===new Set(names).size);
for(const n of names.filter(n=>n.startsWith('assets/'))){
 const path=n.slice(7);assert(/^[A-Za-z0-9._/-]+$/.test(path)&&!path.includes('..'));
 const b=execFileSync('unzip',['-p',apk,n],{maxBuffer:32*1024*1024});packed.set(path,b);
 inventory.push({name:path,bytes:b.length,sha256:sha(b)});
}
assert.deepEqual({files:inventory.length,bytes:inventory.reduce((s,r)=>s+r.bytes,0),sha256:sha(JSON.stringify(inventory))},pack.containedWeb);
assert.equal(sha(packed.get('scenery.glb')),pack.privacy.cleanGLB);
const from=n=>json('studio/examples/m02/'+n+'.json'),xz=([x,,z])=>[x,z];
const west=from('jade-west-return.geometry'),jade=from('jade-south.route').construction.stops[0],
  foot=from('silver-foothills.route').construction.stop,earth=from('silver-foothills.earthwork'),
  north=from('north-ring.route').construction.stop;
const probes=[{
 name:'jade',owner:'m02.jade-west-return',first:jade,last:west.construction.stops[0],
 seam:west.measurements.lengthM,direction:-1,region:'windstars.base.network.jade-valley',
 start:jade.platform.center.map((v,i)=>v+[-1.52,.015,0][i]),offset:[0,0,0],
},{
 name:'foothill',owner:'m02.silver-foothills',first:foot,last:north,seam:earth.measuredLengthM,direction:1,
 region:'windstars.base.site.meadow',start:earth.dryGroundLinks[0].endXYZ.slice(0,3),offset:[0,18.279682575062147,115],
}];
const proved=json('checks/u01/g-rail-players.json'),field=json('checks/u01/g-field-margin.json');
assert.deepEqual(field.runtime.candidate,pack.containedWeb);
const origin='https://appassets.androidplatform.net',slot='windstars.save.2',prefix='windstars.u01-g-copy-v2.';
const mime={html:'text/html',js:'application/javascript',css:'text/css',json:'application/json',glb:'model/gltf-binary',
 gltf:'model/gltf+json',png:'image/png',wasm:'application/wasm',ktx2:'image/ktx2'};
const sleep=ms=>new Promise(r=>setTimeout(r,ms)),distance=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
const meta={versionName:badge.versionName,versionCode:badge.versionCode};
const report={schema:'windstars.u01.g-field.apk-contained-touch/1',artifact:payloadHash,manifest:badge,
 hostInspectionSHA256:sha(read(inspection)),containedWeb:pack.containedWeb,renderer:'Chromium SwiftShader on actual APK assets, not Android WebView',
 versionOrigin:'aapt2 manifest -> stand-in appassets bridge, not a PackageManager device call',
 observer:sha(read(new URL(import.meta.url))),entry:origin+'/index.html',viewport:{width:844,height:390},status:'HOLD',cases:{},
 noRouteRetest:'Stop after each verified physical seam; full rides and destination parking are proved only in the earlier exact G and donor tests.',
 android:'NOT RUN',signing:'NOT RUN',overlay:'NOT RUN',readyForUser:false,release:'HOLD'};
mkdirSync(out,{mode:0o700});
const flush=()=>write(join(out,'receipt.json'),JSON.stringify(report,null,2)+'\n',{mode:0o600});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:[
 '--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader',
 '--disable-background-timer-throttling','--disable-backgrounding-occluded-windows','--disable-renderer-backgrounding']});
report.browser=browser.version();flush();

async function pass(t){
 const profile={worldId:'windstars',saveSchemaVersion:2,
   unlocked:['windstars.base.site.meadow','windstars.base.site.mirror','windstars.base.site.jade'],
   stars:['windstars.base.star.006','windstars.base.star.021'],quests:[],items:[],visits:[],enabled:[],
   clock:{hour:10.35,elapsed:109,seed:73491,mode:0,wet:0,snow:0,flow:false},
   prefs:{quality:0,volume:0,fps:0,adaptive:false,shake:false,blur:false,flash:false},
   position:{region:t.region,layer:'L0',xyz:t.start.map((v,i)=>v-t.offset[i]),yaw:0}};
 const original=JSON.stringify(profile);
 const legacy={[slot]:original,'windstars.backup.pre2':'keep-original','windstars.backup.import':'keep-restore',
   'windstars.u01-copy-v2.windstars.save.2':'keep-V2P','windstars.wayfinding.1':'keep-guide'};
 const q=report.cases[t.name]={status:'HOLD',owner:t.owner,target:t.last.id,from:t.first.id,seamExpectedM:t.seam,fixtureSHA256:sha(original),errors:[]};
 const seen=new Set(),trace=[];let versions=0,idle;
 const remember=(k,v)=>{q[k]=v;flush();console.log(t.name,k,JSON.stringify(v).slice(0,230));};
 const ctx=await browser.newContext({viewport:report.viewport,deviceScaleFactor:.6,isMobile:true,hasTouch:true,serviceWorkers:'block'});
 const audit=await ctx.newPage(),p=await ctx.newPage();
 p.setDefaultTimeout(65000);
 const snap=async key=>sha(await p.screenshot({path:join(out,t.name+'-'+key+'.png'),timeout:40000}));
 const state=()=>p.locator('#world').evaluate(c=>{
  const d=c.dataset,vec=k=>d[k]?.split(',').map(Number)??[];
  return {owner:d.m02DualActive,other:JSON.parse(d.m02DualTrains??'[]'),phase:d.m02RidePhase,station:d.m02Station,
   board:d.m02CanBoard==='true',p:vec('m02Player'),s:+d.m02RailS,v:+d.m02Speed,foot:d.m02Feet==='true',body:d.m02AvatarCollider==='true',
   seam:vec('m02SeamWitness'),step:vec('m02RailMotion'),blocker:d.m02Blocker??null,target:d.m02Target??null};
 });
 const measure=async()=>{
  const s=await state();trace.push(s);
  assert(!s.blocker);
  if(idle)assert.deepEqual(s.other.filter(v=>v[0]!==t.owner),idle);
  if(s.phase==='ride'){assert.equal(s.owner,t.owner);assert(!s.body);assert(s.step[1]<.052&&s.v*t.direction>=-.001&&s.v*t.direction<=3.101);}
  return s;
 };
 const until=async (check,why,ms=65000)=>{
  const time=Date.now()+ms;
  for(;;){
   const s=await measure();if(check(s))return s;
   assert(Date.now()<time,why+' '+JSON.stringify(s).slice(0,420));await sleep(145);
  }
 };
 try{
  await ctx.route('**/*',r=>{
   const req=r.request(),u=new URL(req.url()),path=u.pathname.slice(1);
   if(u.origin!==origin||req.method()!=='GET'||u.search||path.includes('..')){q.errors.push('unexpected request');return r.abort();}
   if(path==='fixture.html')return r.fulfill({contentType:'text/html',body:'<!doctype html><title>synthetic test only</title>'});
   if(path==='__windstars_installed_build.json'){versions++;return r.fulfill({json:meta});}
   if(!packed.has(path)){q.errors.push('missing asset '+path.slice(0,70));return r.abort();}
   seen.add(path);return r.fulfill({body:packed.get(path),contentType:mime[path.split('.').at(-1)]??'application/octet-stream'});
  });
  await audit.goto(origin+'/fixture.html');
  await audit.evaluate(({legacy,copyKey})=>{
    for(const [k,v] of Object.entries(legacy))localStorage.setItem(k,v);
    window.writes=[];window.firstCopy=null;window.addEventListener('storage',e=>{
      if(e.storageArea===localStorage){
        window.writes.push(e.key);
        if(e.key===copyKey&&e.oldValue===null&&window.firstCopy===null)window.firstCopy=e.newValue;
      }
    });
  },{legacy,copyKey:prefix+slot});
  p.on('pageerror',e=>q.errors.push(e.message.slice(0,170)));
  p.on('console',m=>{if(m.type()==='error')q.errors.push(m.text().slice(0,190));});
  await p.goto(report.entry,{waitUntil:'domcontentloaded'});
  await p.waitForFunction(()=>document.body.dataset.ready==='1'||document.querySelector('#loading')?.textContent.includes('加载失败'),null,{timeout:145000});
  const ready=await p.evaluate(()=>{
   const c=document.getElementById('world'),d=c.dataset;
   return {ready:document.body.dataset.ready,debug:typeof window.debug,webgl:!!c.getContext('webgl2'),
    lands:[d.m02ProtectedWater,d.m02JadeReturnProtectedWater,d.m02LakeProtectedWater,d.m02NorthProtected,d.m02FoothillsProtected],
    stations:JSON.parse(d.m02GRegions??'[]').flatMap(l=>l.stations),owners:JSON.parse(d.m02GRegions??'[]').map(l=>l.vehicle),
    builtSeams:JSON.parse(d.m02GRegions??'[]').flatMap(l=>l.seams)};
  });
  assert(ready.ready==='1'&&ready.debug==='undefined'&&ready.webgl&&seen.has('scenery.glb'));
  assert.deepEqual(ready.lands,Object.values(proved.field));
  assert.equal(ready.stations.length,14);assert.equal(new Set(ready.owners).size,5);assert.equal(ready.builtSeams.length,4);
  const s=await until(x=>x.foot&&x.body,'not landed after cold copy');
  idle=s.other.filter(v=>v[0]!==t.owner);assert.equal(idle.length,4);
  assert(s.other.every(z=>z[2]===0&&z[3]===0));
  const delta=distance(s.p,t.start);assert(delta<.05);
  const exactCopy=await audit.evaluate(b=>window.firstCopy===b,original);
  assert(exactCopy,'bootstrap did not copy exact eligible old save');
  remember('launch',{restoreErrorM:delta,exactCopy,stationCount:ready.stations.length,workers:ready.owners,hydrology:ready.lands});
  if(t.name==='jade'){
   await p.locator('#settings').tap();
   await p.waitForFunction(v=>document.getElementById('installed-build')?.textContent===v,'版本 '+badge.versionName+' · B'+badge.versionCode);
   remember('version',{visible:await p.locator('#installed-build').innerText(),requests:versions,sha256:await snap('version')});
   await p.locator('#close').tap();
  }
  const cdp=await ctx.newCDPSession(p),k=await p.locator('#stick').boundingBox();assert(k);
  const event=(type,x,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:x===undefined?[]:[{x,y,id:17,radiusX:6,radiusY:6,force:1}]});
  const walk=async (goal,tolerance)=>{
   const deadline=Date.now()+65000,x=k.x+55,y=k.y+55;
   let down=false;
   try{for(;;){
    const state=await measure(),dx=goal[0]-state.p[0],dz=goal[1]-state.p[2],d=Math.hypot(dx,dz);
    if(d<=tolerance)return;assert(Date.now()<deadline,'actual walk did not reach '+goal);
    const f=(d<.9?9:d<2.1?16:27)/d;
    await event(down?'touchMove':'touchStart',x+dx*f,y+dz*f);down=true;await sleep(d<2.1?110:155);
   }}finally{if(down)await event('touchEnd');}
  };
  if(t.name==='foothill'){
   const ramp=earth.approaches[0],toe=xz(ramp.landAt),nose=xz(ramp.platformNose),old=xz(t.start),
     apron=earth.strips.find(e=>e.kind==='approach');
   for(const u of [.92,.75,.5,.25,.055])await walk(toe.map((v,i)=>v+(old[i]-v)*u),.26);
   await walk(toe,.30);
   for(const u of [.90,.70,.48,.26]){
    const r=apron.rows[Math.round(u*(apron.rows.length-1))];await walk(xz(r.left.map((v,i)=>(v+r.right[i])/2)),.30);
   }
   await walk(nose,.30);
  }
  await walk(xz(t.first.platform.center),.30);
  const readyCart=await until(x=>x.board&&x.station===t.first.id&&x.owner===t.owner,'no cart at initial stop');
  assert(readyCart.body&&readyCart.foot);
  const button=k=>p.locator('#m02-rail-controls [data-m02="'+k+'"]');
  await button('board').tap();
  await until(q=>q.phase==='ride'&&q.station===t.first.id,'truly seated');
  await button('auto').tap();await p.locator('#m02-rail-controls [data-m02-mode="AUTO"]').tap();
  await p.locator('#m02-rail-controls [data-m02-destination="'+t.last.id+'"]').tap();
  await until(x=>x.target===t.last.id&&x.v*t.direction>.15,'auto route did not begin');
  const crossed=await until(x=>(x.s-t.seam)*t.direction>.08,'actual new seam was not crossed',440000);
  const ahead=trace.filter(x=>x.phase==='ride'),i=ahead.findIndex(x=>(x.s-t.seam)*t.direction>0);
  assert(i>0&&ahead[i-1].v*t.direction>.1&&ahead[i].v*t.direction>.1);
  assert(ahead[i-1].seam[0]>=12&&ahead[i].seam[0]>=12&&crossed.seam[0]>=12&&crossed.seam[1]<.023);
  remember('crossed',{s:crossed.s,velocity:crossed.v,otherOwnersUnchanged:idle.length,currentRule:crossed.step,
    seam:crossed.seam,previousS:ahead[i-1].s,nextS:ahead[i].s,screenshotSHA256:await snap('seam')});
  const saved=await audit.evaluate(({legacy,prefix,slot})=>({
   changed:Object.keys(legacy).filter(k=>localStorage.getItem(k)!==legacy[k]),
   writes:window.writes,copy:JSON.parse(localStorage.getItem(prefix+slot))
  }),{legacy,prefix,slot});
  assert.deepEqual(saved.changed,[]);assert(saved.writes.length>0&&saved.writes.every(k=>k?.startsWith(prefix)));
  assert.deepEqual(saved.copy.stars,profile.stars);
  assert.deepEqual(q.errors,[]);
  remember('save',{preservedSlots:Object.keys(legacy).length,copyStars:saved.copy.stars.length,privateWrites:saved.writes.length});
  q.assetReads=seen.size;q.status='PASS actual archive: cold copy, ride across new seam';
 }catch(e){q.error=String(e.message??e).slice(0,420);throw e;}
 finally{
  const proof=JSON.stringify(trace)+'\n';write(join(out,t.name+'-trace.json'),proof,{mode:0o600});
  q.trace={samples:trace.length,sha256:sha(proof)};flush();await ctx.close();
 }
}
try{
 for(const t of probes)await pass(t);
 report.status='PASS exact unsigned archive Web: both new seams and eligible old progress copies';
 flush();
}finally{await browser.close();}
