/** Drop-in offline Web comparison. Open the same public app entry as the
 * native wrapper, but in disposable Chromium contexts. No DEV, game hooks,
 * clock changes or vehicle/hero APIs; input is the live touch surface.
 * Fixtures are synthetic v2 slots. Real Android/physical haptics NOT RUN. */
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync as read, writeFileSync as write, mkdirSync, lstatSync, readdirSync } from 'node:fs';
import { resolve, join, extname, sep } from 'node:path';
import { chromium } from 'playwright';

const [control, candidate, districtFile, output, cases = 'before,ravine,river,mine'] = process.argv.slice(2);
assert(output,'usage: node tests/u01-world-production.mjs OLD_DUAL_WEB U01_WEB FIELD_JSON NEW_OUT [before,ravine,river,mine]');
const entry='https://appassets.androidplatform.net', base='windstars.save.2', slot='windstars.u01.'+base, dual='windstars.m02-dual.'+base;
const hash=b=>createHash('sha256').update(b).digest('hex');
const inventory=path=>readdirSync(path,{recursive:true}).sort().flatMap(name=>{
 const p=join(path,name),s=lstatSync(p);
 assert(!s.isSymbolicLink());
 return s.isFile()?[{name,bytes:s.size,sha256:hash(read(p))}]:[];
});
const original=inventory(control),joint=inventory(candidate);
const stock=rows=>rows.filter(f=>f.name!=='index.html'&&!f.name.startsWith('assets/'));
assert.equal(hash(JSON.stringify(original)),'723648a28903c94410a15db8407e0b274967083a78010213d8d3575bcf7283ca');
const receipt=JSON.parse(read(candidate+'.receipt.json'));
assert.equal(hash(JSON.stringify(joint)),receipt.result.sha256);
const regional=Array.isArray(receipt.source.regional);
const north=regional&&receipt.source.regional.at(-1)?.name==='north-ring';
if(regional)assert.deepEqual(receipt.source.regional.map(q=>q.name),
  ['silver-ridge','tide-ledge','mirror-lake',...(north?['north-ring']:[])]);
const idle=[['m02.creekwind-south',3.6,0,0],['m02.jade-south',3.6,0,0]];
const extra=[['m02.silver-ridge',3.6,0,0],['m02.tide-ledge',1.8,0,0],[north?'m02.north-ring':'m02.mirror-lake',3.6,0,0]];
assert.deepEqual(stock(original),stock(joint));
const field=read(districtFile);
assert.equal(hash(field),'5f8dda3f718691496ee73b17378a9d4e8ba35e2ba39e227682b01fe52da21fd4');
const river=JSON.parse(field).find(q=>q.id==='creekwind').exterior.tributary.points;
const yaw=Math.atan2(river[1][0]-river[0][0],river[0][2]-river[1][2]);
const jade=[107,4.1,34.973662306992555];
const bank=[[161.29,9.671,10.428371151722928], 'windstars.base.site.jade', 'L0',1.78,jade];
// Existing V01 dry survey; same camera as the isolated short-grass proof.
const shelf=[[163.03700600169793,21.89069443396159,-22.288740822568005],'windstars.base.site.jade','L0',1.929203673205104,jade];
// WorldCore.locate stores each historic tunnel relative to point 0,
// not global XYZ like the Creekwind exterior. Preserve the old seam pose.
const mineID='miners-loop',mineOrigin=JSON.parse(read('src/cartography/world.json')).features.find(f=>f.id===mineID).points[0];
assert.deepEqual(mineOrigin,[-122,-9.7,-91,'L-1']);
const locations={
 shelfBefore:shelf,shelf,
 before:bank,ravine:bank,
 river:[[350,15.30,72],'windstars.base.network.creekwind','L0',yaw,[0,0,0]],
 mine:[[-106,-9.687898025512695,-115],'windstars.base.network.'+mineID,'L-1',0,mineOrigin.slice(0,3)]
};
const distance=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]));
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.wasm':'application/wasm',
 '.png':'image/png','.gltf':'model/gltf+json','.glb':'model/gltf-binary','.jpg':'image/jpeg','.txt':'text/plain'};
const out=resolve(output);mkdirSync(out,{mode:0o700});
const report={schema:'windstars.u01.offline-player/1',harness:hash(read(new URL(import.meta.url))),entry:entry+'/index.html',control:hash(JSON.stringify(original)),joint:hash(JSON.stringify(joint)),
 district:hash(field),unchangedNonbundledFiles:stock(joint).length,scope:'Production Chromium SwiftShader, synthetic v2 slots, touch input, original clock. Independent cold starts, not a continuous line or device benchmark.',
 android:'NOT RUN',hapticDevice:'NOT RUN',signing:'NOT RUN',admission:'HOLD',cases:{}};
const flush=()=>write(join(out,'receipt.json'),JSON.stringify(report,null,2)+'\n',{mode:0o600});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN??'/usr/bin/chromium',headless:true,args:[
 '--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader',
 '--disable-background-timer-throttling','--disable-backgrounding-occluded-windows','--disable-renderer-backgrounding'
]});
report.browser=browser.version();
const run=async key=>{
 const [start,region,layer,angle,offset]=locations[key], old=key==='before'||key==='shelfBefore', own=old?dual:slot;
 const fixture={worldId:'windstars',saveSchemaVersion:2,
  unlocked:['windstars.base.site.meadow','windstars.base.site.mirror','windstars.base.site.jade'],
  stars:['windstars.base.star.006','windstars.base.star.021'],quests:[],items:[],visits:[],enabled:[],
  clock:{hour:10+10/60,elapsed:109,seed:73491,mode:0,wet:0,snow:0,flow:false},
  prefs:{quality:0,volume:0,fps:0,adaptive:false,shake:false,blur:false,flash:false},
  position:{region,layer,xyz:start.map((v,i)=>v-offset[i]),yaw:angle}};
 const web=resolve(old?control:candidate), served=new Set();
 const row=report.cases[key]={attempt:'RUNNING',region,layer,start,angle,errors:[],screens:{},observations:[]};flush();
 const ctx=await browser.newContext({viewport:{width:844,height:390},deviceScaleFactor:1,hasTouch:true,isMobile:true,serviceWorkers:'block'});
 const page=await ctx.newPage(),cdp=await ctx.newCDPSession(page);
 const touch=(type,p)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:p?[{x:p[0],y:p[1],id:19,radiusX:4,radiusY:4,force:1}]:[]});
 const spot=async selector=>{const b=await page.locator(selector).boundingBox();assert(b,selector);return [b.x+b.width/2,b.y+b.height/2];};
 const hold=async(selector,f)=>{const p=await spot(selector);await touch('touchStart',p);try{return await f(p);}finally{await touch('touchEnd');}};
 const frames=n=>page.evaluate(n=>new Promise(r=>{const step=()=>--n<=0?r():requestAnimationFrame(step);requestAnimationFrame(step);}),n);
 const readState=()=>page.evaluate(()=>{
  const w=document.getElementById('world'),s=id=>document.getElementById(id).textContent,d=w.dataset;
  return {p:d.m02Player.split(',').map(Number),rail:d.m02DualActive,phase:d.m02RidePhase,
   touchable:d.m02AvatarCollider==='true',grounded:d.m02Feet==='true',trains:JSON.parse(d.m02DualTrains),
   name:s('name'),height:s('en'),mode:s('run'),jump:s('jump'),charged:document.getElementById('attack').classList.contains('sword-ready'),
   riderSight:w.dataset.u01RiderSight??null,perf:s('perf'),ready:document.body.dataset.ready,dev:typeof window.debug,webgl:!!w.getContext('webgl2'),canvas:[w.width,w.height]};
 });
 const observe=async label=>{
  const r=await readState();assert.equal(r.dev,'undefined');assert.equal(r.ready,'1');assert(r.webgl&&r.touchable&&r.phase==='walk');
  assert.equal(r.rail,'');assert.equal(r.riderSight,null);assert.deepEqual(r.trains,regional&&!old?[...idle,...extra]:idle);
  row.observations.push({label,...r});flush();console.log(key,label,r.p,r.mode,r.height);return r;
 };
 const snap=async label=>{
  const f=key+'-'+label+'.png',p=join(out,f);
  row.screens[f]=hash(await page.screenshot({path:p,timeout:80000}));flush();
 };
 const stateCheck=async()=>{
  const record=await page.evaluate(({base,own,dual})=>({save:JSON.parse(sessionStorage.getItem(own)),prior:sessionStorage.getItem(dual),first:sessionStorage.getItem(base),
    official:localStorage.getItem(base),old:localStorage.getItem('wind-stars-v1')}),{base,own,dual});
  assert.equal(record.official,JSON.stringify({...fixture,visits:['windstars.fixture.formal']}));
  assert.equal(record.old,JSON.stringify({open:[0],found:[]}));
  assert.equal(record.first,JSON.stringify({...fixture,visits:['windstars.fixture.initial']}));
  if(!old)assert.equal(record.prior,JSON.stringify({...fixture,visits:['windstars.fixture.prior']}));
  assert.equal(record.save.position.region,region);assert.equal(record.save.position.layer,layer);
  assert.equal(record.save.saveSchemaVersion,2);assert.equal(record.save.worldId,fixture.worldId);
  for(const k of ['unlocked','stars'])for(const id of fixture[k])assert(record.save[k].includes(id));
  return record.save;
 };
 const settings=async q=>{
  await page.locator('#settings').tap();
  // This offline Web build is not an APK. Never fabricate a native version.
  await page.waitForFunction(()=>document.getElementById('installed-build').textContent==='安装版本不可用',null,{timeout:15000});
  row.webVersionLabel=await page.locator('#installed-build').textContent();
  assert(row.noApkEndpoint404>0);
  if(q!==undefined)await page.locator('#quality').selectOption({index:q});
  await page.locator('#close').tap();await frames(6);const r=await stateCheck();
  if(q!==undefined)assert.equal(r.prefs.quality,q);
  return r.position.xyz.map((x,i)=>x+offset[i]);
 };
 const boot=async reload=>{
  const t=Date.now();if(reload)await page.reload({waitUntil:'domcontentloaded'});else await page.goto(report.entry,{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>document.body?.dataset.ready==='1'||document.getElementById('loading')?.textContent?.includes('加载失败'),null,{timeout:180000});
  assert.equal(await page.getAttribute('body','data-ready'),'1');row[reload?'reloadMs':'initialReadyMs']=Date.now()-t;
  await frames(9);return observe(reload?'reload':'initial');
 };
 try{
  await ctx.route('**/*',async r=>{
   const u=new URL(r.request().url());if(u.protocol==='data:'||u.protocol==='blob:')return r.continue();
   if(u.origin!==entry){row.errors.push('off-origin request');return r.abort();}
   const name=decodeURIComponent(u.pathname).slice(1),f=join(web,name);
   if(name==='__windstars_installed_build.json'){
    row.noApkEndpoint404=(row.noApkEndpoint404??0)+1;
    return r.fulfill({status:404,body:''});
   }
   if(['sw.js','favicon.ico'].includes(name))return r.fulfill({status:404,body:''});
   assert(f.startsWith(web+sep));try{const body=read(f);await r.fulfill({status:200,contentType:types[extname(f)]??'application/octet-stream',body});served.add(name);}
   catch{row.errors.push('unavailable: '+name);await r.abort().catch(()=>{});}
  });
  page.on('pageerror',e=>row.errors.push(String(e).slice(0,600)));
  page.on('console',e=>{if(e.type()==='error'&&!e.text().includes('Failed to load resource'))row.errors.push(e.text().slice(0,600));});
  await page.addInitScript(({fixture,base,own,dual})=>{
    if(location.origin!=='https://appassets.androidplatform.net'||sessionStorage.getItem(own))return;
    localStorage.setItem(base,JSON.stringify({...fixture,visits:['windstars.fixture.formal']}));
    localStorage.setItem('wind-stars-v1',JSON.stringify({open:[0],found:[]}));
    sessionStorage.setItem(base,JSON.stringify({...fixture,visits:['windstars.fixture.initial']}));
    if(own!==dual)sessionStorage.setItem(dual,JSON.stringify({...fixture,visits:['windstars.fixture.prior']}));
    sessionStorage.setItem(own,JSON.stringify(fixture));
  },{fixture,base,own,dual});
  const initial=await boot(false);await stateCheck();
  if(key==='river'){
   assert(initial.mode==='潜水'&&initial.height.includes('潜深'));await snap('under-bridge');
   await hold('#stick',async ([x,y])=>{await touch('touchMove',[x,y-23]);await frames(10);});await frames(5);
   const moved=await observe('swim');row.travelM=Math.hypot(moved.p[0]-initial.p[0],moved.p[2]-initial.p[2]);
   assert(moved.mode==='潜水'&&moved.height.includes('潜深')&&row.travelM>.30&&row.travelM<9);
   await settings();await snap('swim');
  }else if(key==='shelf'||key==='shelfBefore'){
   row.settledDeltaM=distance(initial.p,start);assert(row.settledDeltaM<.05,JSON.stringify(initial));
   assert.equal(await page.evaluate(()=>document.elementFromPoint(506,312)?.id),'world');
   await touch('touchStart',[506,312]);try{await touch('touchMove',[506,349]);}finally{await touch('touchEnd');}
   await frames(9);await observe('shelf');await snap('shelf');
  }else{
   row.settledDeltaM=distance(initial.p,start);assert(row.settledDeltaM<.05,JSON.stringify(initial));
   if(key==='mine'){
    assert(initial.height.includes('L-1')&&initial.grounded);await snap('gallery');
    // Follow the original east–west corridor. The north branch crosses
    // into dry-descent and is a different identifier.
    await hold('#stick',async ([x,y])=>{await touch('touchMove',[x+19,y]);await frames(6);});await frames(6);
    const moved=await observe('walk');row.travelM=distance(moved.p,initial.p);assert(row.travelM>.15&&moved.height.includes('L-1'));
    await snap('walk');
   }else{
    assert.equal(await page.evaluate(()=>document.elementFromPoint(506,312)?.id),'world');
    await touch('touchStart',[506,312]);try{await touch('touchMove',[506,132]);}finally{await touch('touchEnd');}
    await frames(9);const low=await observe('low');await snap('bank');
    if(!old){
     const med=await settings(1);await observe('medium');await snap('medium');const again=await settings(0);
     row.qualityMaxDriftM=Math.max(distance(med,low.p),distance(again,low.p));assert(row.qualityMaxDriftM<.05);
     await observe('low-return');
    }
   }
   const saved=await settings();const after=await boot(true);row.reloadDeltaM=distance(after.p,saved);
   assert(row.reloadDeltaM<.05,'restore failed '+row.reloadDeltaM);await stateCheck();
   if(key==='ravine'){
    await hold('#attack',async()=>{await page.waitForSelector('#attack.sword-ready',{timeout:30000});await observe('charge-ready');});
    await frames(5);assert(!(await observe('charge-released')).charged);await frames(15);
    const p=(await readState()).p;await page.locator('#R').tap();
    await page.waitForFunction(()=>document.getElementById('run').textContent==='俯冲',null,{timeout:30000});
    await hold('#jump',async()=>{await page.waitForFunction(y=>Number(document.getElementById('world').dataset.m02Player.split(',')[1])>y+4,p[1],{timeout:30000});});
    const airborne=await observe('flying');assert(!airborne.grounded&&airborne.mode==='俯冲');await snap('flight');
    // The hero keeps rising while Chromium reads the previous screenshot.
    // Sample the HUD at the actual trusted input, not at an older camera pose.
    const readAction=page.evaluate(()=>new Promise((resolve,reject)=>{
      const timer=setTimeout(()=>reject(Error('No complete trusted attack trace')),45000);
      const sample=()=>{
        const d=document.querySelector('#world').dataset;
        return {p:d.m02Player.split(',').map(Number),flight:document.querySelector('#run').textContent==='俯冲',
          grounded:d.m02Feet==='true'};
      };
      document.querySelector('#attack').addEventListener('pointerdown',ev=>{
        const pressed={...sample(),touch:ev.isTrusted&&ev.pointerType==='touch'},trace=[];
        const frame=()=>{
          const r=sample();
          trace.push([r.p[1],r.flight,r.grounded]);
          if(!r.flight&&r.grounded){clearTimeout(timer);resolve({pressed,trace});}
          else if(trace.length>300){clearTimeout(timer);reject(Error('No landing in 300 actual frames'));}
          else requestAnimationFrame(frame);
        };
        requestAnimationFrame(frame);
      },{capture:true,once:true});
    }));
    const [{pressed,trace}]=await Promise.all([readAction,page.locator('#attack').tap({timeout:30000})]);
    row.attackInput=pressed;row.descentTrace=trace;
    assert(pressed.flight&&pressed.touch&&!pressed.grounded);
    const landed=await observe('ground-contact');row.descentM=pressed.p[1]-landed.p[1];
    assert(trace.some(([y,flight,grounded])=>!grounded&&!flight&&y<pressed.p[1]&&y>landed.p[1]),'No actual intermediate descent');
    assert(row.descentM>2.5&&landed.grounded&&landed.mode==='奔跑');await snap('land');
   }
  }
  await stateCheck();row.legacyUnchanged=true;
  assert(served.has('scenery.glb')&&served.has('liora.glb'));assert.deepEqual(row.errors,[]);row.attempt='PASS';
 }catch(e){row.attempt='HOLD';row.why=String(e).slice(0,600);row.loc=String(e.stack).match(/u01-world-production\.mjs:(\d+):(\d+)/)?.[0];console.log(key,'HOLD',row.why,row.loc);}
 finally{row.served=[...served].sort();flush();await ctx.close();}
};
try{
 for(const key of cases.split(',')){assert(Object.hasOwn(locations,key));await run(key);}
 if(report.cases.before?.attempt==='PASS'&&report.cases.ravine?.attempt==='PASS'){
  const q=name=>report.cases[name].observations.find(x=>x.label==='low');
  report.matchedFootingM=distance(q('before').p,q('ravine').p);assert(report.matchedFootingM<.05);
 }
 if(report.cases.shelfBefore?.attempt==='PASS'&&report.cases.shelf?.attempt==='PASS'){
  const end=k=>report.cases[k].observations.at(-1).p;
  report.shelfMatchedFootingM=distance(end('shelf'),end('shelfBefore'));assert(report.shelfMatchedFootingM<.05);
 }
 report.result=Object.values(report.cases).every(q=>q.attempt==='PASS')?'PASS scoped production inputs':'HOLD retain failing cases';
 flush();console.log(report.result);if(report.result.startsWith('HOLD'))process.exitCode=1;
}finally{await browser.close();}
