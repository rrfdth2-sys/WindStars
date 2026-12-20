/** L2, Web only. Read *only* public assets of two pinned archives, run the
 * shipping pages plus the trial at one WebView origin in a brand new Chromium
 * profile, close every process between them. No installed user, device, keys,
 * game hooks, virtual clock, replaced world or real saves are used here.
 *
 * CHROMIUM=... node tests/u01-v2-profile.mjs B25_SIGNED F_UNSIGNED TRIAL_DIR
 *              ROLLBACK_DIR NEW_EVIDENCE_DIR [TRIAL_APK TRIAL_PACKAGE_RECEIPT]
 * The optional pair switches all pilot page loads to archive bytes, not
 * the loose Web directory. BUILD_TOOLS_DIR supplies the pinned aapt2.
 */
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {readFileSync as read, writeFileSync, readdirSync, lstatSync, mkdirSync, mkdtempSync, rmSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {chromium} from 'playwright';
import {readBadging} from '../android/r01/policy.mjs';
const [oldFile,unFile,trialDir,rebuildDir,evidence,postFile,postReceipt]=process.argv.slice(2);
assert([7,9].includes(process.argv.length));assert.equal(!!postFile,!!postReceipt);
assert(process.env.CHROMIUM&&oldFile&&unFile&&trialDir&&rebuildDir&&evidence,'5 inputs and CHROMIUM required');
const sha=b=>createHash('sha256').update(b).digest('hex');
const pinned=(f,h)=>{const b=read(f);assert.equal(sha(b),h);return JSON.parse(b);};
const app=pinned("checks/u01/android-f-local.json","8b83d34c847b65a2c6d294546ee4d616a4ce340b4a98301a3dd147002a2abfa7");
const entry='https://appassets.androidplatform.net', url=entry+'/index.html';
const slot='windstars.save.2', prefix='windstars.u01-copy-v2.', copy=prefix+slot, ephemeral='windstars.u01.'+slot;
const legacy='wind-stars-v1', guide='windstars.wayfinding.1', copiedGuide=prefix+'wayfinding.1';
const keys=[slot,legacy,'windstars.backup.pre2','windstars.backup.import',guide];
const mime={html:'text/html',js:'application/javascript',css:'text/css',json:'application/json',glb:'model/gltf-binary',
  wasm:'application/wasm',ktx2:'image/ktx2',jpg:'image/jpeg',png:'image/png',svg:'image/svg+xml'};
const distance=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]));
const describe=assets=>{
 const rows=Array.from(assets,([name,bytes])=>({name,bytes:bytes.length,sha256:sha(bytes)}));
 return {files:rows.length,bytes:rows.reduce((n,f)=>n+f.bytes,0),sha256:sha(JSON.stringify(rows))};
};
function apk(f,hash,web){
 const file=resolve(f);
 assert.equal(sha(read(file)),hash);
 const unzip=(...args)=>execFileSync("unzip",args,{maxBuffer:32*1024*1024});
 const names=unzip("-Z1",file).toString("utf8").trim().split("\n").filter(k=>k.startsWith("assets/")).sort();
 assert.equal(new Set(names).size,names.length);
 const assets=new Map(names.map(name=>{
   assert(!/[?*\[\]\\]/.test(name)&&!name.includes('..'));
   return [name.slice(7),unzip("-p",file,name)];
 }));
 assert.deepEqual(describe(assets),web);return assets;
}
function directory(dir){
 const assets=new Map();
 for(const name of readdirSync(dir,{recursive:true}).sort()){
   const f=join(dir,name),s=lstatSync(f);assert(s.isFile()||s.isDirectory());
   if(s.isFile())assets.set(name,read(f));
 }
 assert.deepEqual(describe(assets),JSON.parse(read(dir+'.receipt.json')).result);return assets;
}
const b25=apk(oldFile,app.reference.signed,app.reference.web),f26=apk(unFile,app.package.sha256,app.web);
const post=postFile?pinned(postReceipt,'af6593eadebfce133d6624b0bd312212374d35e04dd0fdb895b6405c72a8d488'):null;
const pilot=post?apk(postFile,post.package.sha256,post.web):directory(trialDir);
const badging=new Map();
function inspectPackage(){
 assert(post.schema==='windstars.u01.android-v2-inspection/1'&&post.apkbuilt&&!post.readyForUser);
 assert(post.transfer.previous===app.package.sha256&&post.signing==='NOT RUN'&&post.release==='HOLD');
 assert.equal(post.package.signature,'ABSENT, negative verification confirmed');
 const proof=pinned('checks/u01/v2-isolated-profile.json',post.transfer.proofSHA);
 assert.deepEqual(proof.productionWeb.web.trial,describe(pilot));
 assert.deepEqual(describe(directory(trialDir)),describe(pilot));
 const aapt=join(process.env.BUILD_TOOLS_DIR,'aapt2');assert.equal(sha(read(aapt)),post.sdk.tools.aapt2);
 for(const [binary,assets,versionCode] of [[oldFile,b25,25],[unFile,f26,26],[postFile,pilot,26]]){
   const badge=readBadging(execFileSync(aapt,['dump','badging',binary],{encoding:'utf8'}));
   assert.deepEqual(badge,{...app.manifest,versionCode});
   badging.set(assets,{versionName:badge.versionName,versionCode:badge.versionCode});
 }
 for(const [k,v] of Object.entries(post.unchangedNative)){
  for(const binary of [postFile,unFile])assert.equal(sha(execFileSync('unzip',['-p',binary,k],{maxBuffer:16*1024*1024})),v);
 }
 // Vite content hashes also rename import references. Compare all three
 // terrain entry points + every module, substituting only exact emitted
 // JS filenames, not arbitrary text, API names or numbers.
 function behavior(a){
   const names=Array.from(a.keys()).filter(n=>n.startsWith('assets/')&&n.endsWith('.js'));
   const lookup=names.map(name=>[name.slice(7),name.slice(7).replace(/-[A-Za-z0-9_-]{8}\.js$/,'.js')]);
   const result=new Map();
   for(const n of [...names,'index.html']){
     let b=a.get(n).toString('utf8');
     for(const [name,stable] of lookup)b=b.replaceAll(name,stable);
     const id=n.replace(/-[A-Za-z0-9_-]{8}\.js$/,'.js');assert(!result.has(id));
     result.set(id,sha(b));
   }
   return result;
 }
 const stable=behavior(f26),current=behavior(pilot);
 assert.equal(stable.size,current.size);
 const modified=Array.from(current.keys()).filter(k=>current.get(k)!==stable.get(k));
 assert.deepEqual(modified,['assets/index.js']);
 const changes=Array.from(pilot.keys()).filter(k=>!pilot.get(k).equals(f26.get(k)??Buffer.alloc(0)));
 assert.deepEqual(changes,post.transfer.changed.map(e=>e.name));
 return {receiptSha256:sha(read(postReceipt)),archive:post.package,unchangedNative:post.unchangedNative,
   unchangedFiles:pilot.size-changes.length,changedFiles:changes.length,modifiedAfterExactJSLinkNormalization:modified,
   scope:'Unsigned, Web pages served from three hash-pinned archives. Descriptor JSON mirrors real aapt2 badging. Java, Android WebView, installation and upgrade NOT RUN.'};
}
const packaged=post?inspectPackage():null;
assert.deepEqual(describe(directory(rebuildDir)),app.web);
const pred=JSON.parse(read(trialDir+'.receipt.json')), prior=JSON.parse(read(rebuildDir+'.receipt.json'));
const {saveScope,...rest}=pred.source;
assert.equal(saveScope,"read-only-v2-to-sandbox-v1");assert.deepEqual(rest,prior.source);
assert.equal(rest.riderSight,"seat-geometry-v1");assert.equal(rest.regional.at(-1).name,"north-ring");
const stock=a=>Array.from(a).filter(([name])=>name!=='index.html'&&!name.startsWith('assets/')).map(([k,b])=>[k,sha(b)]);
assert.deepEqual(stock(f26),stock(pilot));
assert(!Array.from(f26.values()).some(b=>b.includes(prefix)));
assert(Array.from(pilot.values()).some(b=>b.includes(prefix)));
const seed=pinned('checks/v01-f/private/seam.json','d3f3b1b1e1c83451df68c439e0028be835847cb0575e60113c76aa3bbcfce67f').runs[0].position;
const synthetic={
 worldId:"windstars",saveSchemaVersion:2,unlocked:["windstars.base.site.meadow","windstars.base.site.mirror","windstars.base.site.jade"],
 stars:["windstars.base.star.006","windstars.base.star.021"],quests:[],items:[],visits:[],enabled:[],
 clock:{hour:10.5,elapsed:109,seed:73491,mode:0,wet:0,snow:0,flow:false},
 prefs:{quality:0,volume:0,fps:0,adaptive:false,shake:false,blur:false,flash:false},position:seed
};
const path=resolve(evidence);
mkdirSync(path,{mode:0o700});
const report={schema:'windstars.u01.v2-profile/1',scope:'Production Web, one ephemeral Chromium profile across full browser relaunches, synthetic local v2, no device, no upgrade claim',
 source:sha(read(new URL(import.meta.url))), packages:[app.reference.signed,app.package.sha256],web:{b25:describe(b25),F:describe(f26),trial:describe(pilot)},
 frozenRollbackExact:true, unchangedStock:stock(f26).length,settings: {entry:url,metadata:'simulated package version JSON only; not Android',viewport:[844,390],scale:0.5},
 legacyRoot:keys,trialPrefix:prefix,steps:[],release:'HOLD',signing:'NOT RUN',android:'NOT RUN',status:'INCOMPLETE'};
if(post){
 report.postPackage=packaged;report.packages.push(post.package.sha256);
 report.settings.metadata='aapt2 versionName and versionCode via simulated bridge response; not OS';
 report.settings.scale=1;
}
const flush=()=>writeFileSync(join(path,'profile.json'),JSON.stringify(report,null,2)+'\n',{mode:0o600});
const profile=mkdtempSync(join(path,"throwaway-"));
const initOld={[guide]:JSON.stringify({target:null,signs:true}),[slot]:JSON.stringify(synthetic),[legacy]:JSON.stringify({open:[0,1,6],found:[5,20]}),
  [keys[2]]:JSON.stringify({open:[0,1],found:[5]}),[keys[3]]:JSON.stringify({...synthetic,stars:['windstars.base.star.006']})};
const roots=s=>Object.fromEntries(keys.map(k=>[k,s[k]]));
const fingerprints=s=>Object.fromEntries(Object.entries(s).map(([k,v])=>[k,sha(v)]));
const compare=(a,b)=>{
 for(const id of ['worldId','saveSchemaVersion','unlocked','stars','quests','items','visits','enabled','prefs']) assert.deepEqual(a[id],b[id],id);
 for(const id of ['hour','seed','mode','flow'])assert.equal(a.clock[id],b.clock[id],id);
 assert.equal(a.position.region,b.position.region);assert.equal(a.position.layer,b.position.layer);
 const err=distance(a.position.xyz,b.position.xyz);
 assert(err<.05,'old/new position drift: '+err);return err;
};
const frames=(p,n)=>p.evaluate(n=>new Promise(r=>{const tick=()=>--n<=0?r():requestAnimationFrame(tick);requestAnimationFrame(tick);}),n);
const waitReady=p=>p.waitForFunction(()=>document.body.dataset.ready==='1'||document.querySelector('#loading')?.textContent.includes('加载失败'),null,{timeout:180000});
const observe=p=>p.evaluate(()=>Object.fromEntries(Object.entries(localStorage)));
const saveSettings=async(p,version,toggle=false,step=null)=>{

 await p.tap('#settings');
 await p.waitForFunction(v=>document.querySelector('#installed-build')?.textContent===v,'版本 0.4.0 · B'+version);
 if(step&&post){
   const visible=await p.locator('#installed-build').innerText();assert.equal(visible,'版本 0.4.0 · B'+version);
   step.settingsVersion=visible;
   if(step.name==='first-copy'){
     const img=await p.screenshot({path:join(path,'settings.png')});
     step.settingsScreen=sha(img);
   }
 }
 if(toggle){assert.equal(await p.locator('#shake').isChecked(),false);await p.tap('#shake');assert(await p.locator('#shake').isChecked());}
 await p.tap('#close');await p.waitForFunction(()=>!document.querySelector('dialog').open);await frames(p,2);
};
const touchWalk=async(ctx,p)=>{
 const session=await ctx.newCDPSession(p);
 const box=await p.locator('#stick').boundingBox();assert(box);
 const x=box.x+box.width/2,y=box.y+box.height/2;
 const touch=(type,move)=>session.send('Input.dispatchTouchEvent',{type,touchPoints:move?[{x:move[0],y:move[1],id:12,radiusX:4,radiusY:4,force:1}]:[]});
 await touch('touchStart',[x,y]);
 try{await touch('touchMove',[x+22,y]);await frames(p,11);}finally{await touch('touchEnd');}
 await frames(p,7);
};
const privateWrites=(events,target)=>{
 const allowed=events.every(e=>e.key===copy||e.key===prefix+legacy||e.key===copiedGuide);
 assert(allowed,"unexpected storage event outside isolated slots");
 if(target)assert(events.some(e=>e.key===copy));
};

let oldState,firstState,secondState;
async function run(name,assets,{init,expectedFailure=false,action}={}){
 const ver=assets===b25?25:26, step={name,version:ver,requested:0,status:'STARTED'};
 report.steps.push(step);flush();console.log('Launching',name);
 const ctx=await chromium.launchPersistentContext(profile,{
   executablePath:process.env.CHROMIUM,viewport:{width:844,height:390},isMobile:true,hasTouch:true,deviceScaleFactor:report.settings.scale,
   args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']
 });
 try{
  report.browser=ctx.browser()?.version()??report.browser;
  const failures=[],messages=[],loaded=new Set();let meta=0;
  // Separate inert document audits same-origin storage events. The running
  // game page never receives initialization JS, mocked localStorage or APIs.
  await ctx.route('**/*',async route=>{
    const req=route.request(),u=new URL(req.url()),f=u.pathname.slice(1);
    if(u.origin!==entry||req.method()!=="GET"||u.search||f.includes('..')){failures.push('outside origin');return route.abort();}
    if(f==='fixture-audit.html')return route.fulfill({contentType:'text/html',body:'<!doctype html><title>Observer</title>'});
    if(f==='__windstars_installed_build.json'){meta++;return route.fulfill({json:post?badging.get(assets):{versionName:'0.4.0',versionCode:ver}});}
    if(!assets.has(f)){failures.push('unknown '+f);return route.abort();}
    loaded.add(f);
    return route.fulfill({body:assets.get(f),headers:{'Cache-Control':'no-store'},contentType:mime[f.split('.').at(-1)]??'application/octet-stream'});
  });
  const audit=ctx.pages()[0]??await ctx.newPage();await audit.goto(entry+'/fixture-audit.html');
  report.browser??=await audit.evaluate(()=>navigator.userAgent.match(/Chrome\/([0-9.]+)/)?.[1]??'unknown');
  if(init)await init(audit);
  await audit.evaluate(()=>{
    window.changes=[];
    window.addEventListener('storage',e=>{if(e.storageArea===localStorage)window.changes.push({key:e.key,value:e.newValue});});
  });
  const before=await observe(audit);
  const p=await ctx.newPage();p.setDefaultTimeout(120000);
  p.on('pageerror',e=>failures.push(e.message));
  p.on('console',m=>{if(m.type()==='error')messages.push(m.text());});
  await p.goto(url,{waitUntil:'domcontentloaded'});await waitReady(p);
  const state=await p.evaluate(()=>({
    loaded:document.body.dataset.ready==='1',message:document.querySelector('#loading')?.textContent,
    noHooks:typeof window.debug==='undefined', real:document.body.dataset.ready==='1' && !!document.querySelector('#world')?.getContext('webgl2'),
    position:document.querySelector('#world')?.dataset.m02Player??null,
    trains:JSON.parse(document.querySelector('#world')?.dataset.m02DualTrains??'[]').length
  }));
  assert(state.noHooks);step.requested=loaded.size;
  if(expectedFailure){
    assert(!state.loaded);assert.match(state.message,/存档保护/);
    assert(messages.length===1&&messages[0].includes('存档保护'));
    step.denied=state.message;
  }else{
    assert(state.loaded&&state.real, state.message??'no WebGL2');
    if(ver===26)assert.equal(state.trains,5);
    step.trains=state.trains;
    if(post&&name==='first-copy'){
      const expected='已从旧进度创建体验副本，后续只保存到副本';
      await p.waitForFunction(t=>{
        const e=document.getElementById('toast');
        return e?.textContent===t&&parseFloat(getComputedStyle(e).opacity)>.75;
      },expected,{timeout:10000});
      const box=await p.locator('#toast').boundingBox();
      assert(box&&box.width>0&&box.height>0&&box.x>=0&&box.y>=0&&box.x+box.width<=844&&box.y+box.height<=390);
      const intro=await p.screenshot({path:join(path,'copy-intro.png')});
      step.firstRunNotice={text:expected,box,screen:sha(intro)};
    }
  }
  if(action)await action({audit,ctx,p,before,step,state});
  await p.close();
  const after=await observe(audit),changes=await audit.evaluate(()=>window.changes);
  assert.deepEqual(failures,[]);if(!expectedFailure){assert.deepEqual(messages,[]);assert(meta>0);}
  step.metadataReads=meta;step.writes=changes.map(e=>e.key);
  if(ver===26) {
   assert.deepEqual(roots(after),roots(before));
   assert.deepEqual(roots(after),roots(oldState));
   if(expectedFailure||assets===f26){assert.deepEqual(changes,[]);assert.deepEqual(before,after);}
   else privateWrites(changes,name==='first-copy');
  }
  if(name==='first-copy'){
    assert.equal(changes.find(e=>e.key===copy)?.value,oldState[slot]);step.exactInitialCopy=true;
  }
  if(!expectedFailure&&assets===pilot)step.finalCopy=sha(after[copy]);
  step.oldSlotHashes=fingerprints(roots(after));step.status='PASS';flush();console.log(name,'PASS');return after;
 }finally{await ctx.close();}
}
try{
 oldState=await run("old-package",b25,{
  init:async p=>{assert.deepEqual(await observe(p),{});await p.evaluate(s=>{for(const [k,v] of Object.entries(s))localStorage.setItem(k,v);},initOld);},
  action:async({p,step})=>{await saveSettings(p,25,true,step);const data=JSON.parse((await observe(p))[slot]);
    assert(data.prefs.shake);assert.equal(data.stars.length,2);assert.equal(data.position.region,seed.region);
    step.restoreErrorM=distance(data.position.xyz,seed.xyz);assert(step.restoreErrorM<.05);
  }
 });
 assert.notEqual(oldState[slot],initOld[slot]);assert(!oldState[copy]);
 await run("frozen-F-session-control",f26,{
  action:async({p,before,step})=>{
    assert.deepEqual(before,oldState);await saveSettings(p,26,false,step);
    const local=await p.evaluate(k=>JSON.parse(sessionStorage.getItem(k)),ephemeral);
    assert(local);assert.equal(local.stars.length,0);assert.equal(local.prefs.shake,true);
    step.stars=local.stars.length;step.oldStars=JSON.parse(before[slot]).stars.length;
    step.restoreErrorM=distance(local.position.xyz,JSON.parse(before[slot]).position.xyz);
    assert(step.restoreErrorM>100);step.regression="B25 old slot intact but progress not loaded by frozen F";
  }
 });
 firstState=await run("first-copy",pilot,{
  action:async({ctx,p,before,step})=>{
   assert.deepEqual(before,oldState);
   const old=JSON.parse(before[slot]),opened=JSON.parse((await observe(p))[copy]);
   assert(opened);step.restoreErrorM=compare(old,opened);step.stars=opened.stars.length;
   assert.equal(await p.evaluate(k=>sessionStorage.getItem(k),ephemeral),null);
   await touchWalk(ctx,p);await saveSettings(p,26,false,step);
   await p.tap('#map');await p.waitForSelector('#waySigns');
   assert.equal(await p.getAttribute('#waySigns','aria-pressed'),'true');await p.tap('#waySigns');
   assert.equal(await p.getAttribute('#waySigns','aria-pressed'),'false');await p.tap('#close');
   const prefs=await observe(p);assert.equal(JSON.parse(prefs[copiedGuide]).signs,false);
   assert.equal(prefs[guide],before[guide]);step.guide='changed privately';
   const moved=JSON.parse((await observe(p))[copy]);step.walkedM=distance(opened.position.xyz,moved.position.xyz);
   assert(step.walkedM>.2);assert(moved.prefs.shake);
  }
 });
 assert.notEqual(firstState[copy],oldState[slot]);
 secondState=await run("private-restart",pilot,{
  action:async({p,before,step})=>{
    assert.deepEqual(before,firstState);
    await p.tap('#map');await p.waitForSelector('#waySigns');
    assert.equal(await p.getAttribute('#waySigns','aria-pressed'),'false');await p.tap('#close');
    step.guide='restored privately';
    await saveSettings(p,26,false,step);const data=JSON.parse((await observe(p))[copy]);
    step.restoreErrorM=compare(JSON.parse(before[copy]),data);
    step.distanceFromOldM=distance(data.position.xyz,JSON.parse(before[slot]).position.xyz);
    assert(step.distanceFromOldM>.2);step.stars=data.stars.length;
  }
 });
 await run("broken-private-no-fallback",pilot,{
  init:async p=>{assert.deepEqual(await observe(p),secondState);await p.evaluate(k=>localStorage.setItem(k,'{"broken":'),copy);},
  expectedFailure:true
 });
 // Synthetic destructive fixtures only within the test-owned scratch profile.
 oldState={...oldState,[slot]:'{"broken":'};
 await run("broken-original-no-new-slot",pilot,{
  init:async p=>p.evaluate(({data,ns})=>{for(const k of Object.keys(localStorage))if(k.startsWith(ns))localStorage.removeItem(k);
   for(const [k,v] of Object.entries(data))localStorage.setItem(k,v);},{data:oldState,ns:prefix}),expectedFailure:true,
  action:async({before})=>assert(!Object.hasOwn(before,copy))
 });
 oldState={...oldState,[slot]:JSON.stringify({...synthetic,position:{...seed,region:'windstars.base.network.missing-test'}})};
 await run("unrestorable-original-no-reset",pilot,{
  init:async p=>p.evaluate(({k,raw})=>localStorage.setItem(k,raw),{k:slot,raw:oldState[slot]}),expectedFailure:true,
  action:async({before})=>assert(!Object.hasOwn(before,copy))
 });
 report.status=post?"PASS unsigned archive scoped Web copy and restart; Android NOT RUN":"PASS scoped copy; frozen F confirmed private/session-only HOLD";
}finally{
 flush();rmSync(profile,{force:true,recursive:true});
}
