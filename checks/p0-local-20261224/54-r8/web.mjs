// Production build only, real touch dispatch, offline synthetic profile.
// Read existing canvas observers only. No debug transports or game methods.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync as read, readdirSync, lstatSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, resolve, extname, sep } from 'node:path';
const [root,clean,web,fixture]=process.argv.slice(2).map(x=>resolve(x));
assert(fixture&&process.env.CHROMIUM_BIN,'CHROMIUM_BIN=... node web.mjs SOURCE CLEAN_WEB TEST_WEB SYNTHETIC_SEED');
const req=createRequire(join(root,'package.json'));
const sha=x=>createHash('sha256').update(x).digest('hex');
const seed=read(fixture,'utf8');
assert.equal(sha(seed),'c64ae69d60628d943c991247f6f513e050419756c9abcebb6309933e3f856ed0');
function inspect(dir){
  const receipt=JSON.parse(read(dir+'.receipt.json'));
  const files=readdirSync(dir,{recursive:true}).map(n=>n.replaceAll('\\','/')).sort().flatMap(name=>{
    const stat=lstatSync(join(dir,name));assert(!stat.isSymbolicLink());
    return stat.isFile()?[{name,bytes:stat.size,sha256:sha(read(join(dir,name)))}]:[];
  });
  const manifest={files:files.length,bytes:files.reduce((v,n)=>v+n.bytes,0),sha256:sha(JSON.stringify(files))};
  assert.deepEqual(manifest,receipt.result);
  assert.equal(receipt.android,'NOT RUN');assert.equal(receipt.signing,'NOT RUN');
  const fixed=files.filter(v=>!v.name.startsWith('assets/')&&v.name!=='index.html');
  assert.equal(fixed.length,70);
  assert.equal(fixed.find(v=>v.name==='liora.glb')?.sha256,'c2b450c4da6da32c73ddd0527d7e95f69133e4d8b05be9b4452778aa74aa4588');
  const html=read(join(dir,'index.html'),'utf8');
  const entry=html.match(/<script\b[^>]*\bsrc=["'](?:\.\/|\/)?(assets\/index-[\w-]+\.js)["']/)?.[1];
  const graph=new Set([entry]);
  for(const file of graph){
    assert(files.some(v=>v.name===file));
    const code=read(join(dir,file),'utf8');
    for(const [,name] of code.matchAll(/(?:\bfrom\s*|\bimport\s*(?:\(\s*)?)["']\.\/([\w.-]+\.js)["']/g))graph.add('assets/'+name);
  }
  const has=prefix=>[...graph].some(n=>n.startsWith('assets/'+prefix+'-'));
  for(const prefix of ['three','rapier-wasm','m02-dual-entry','m02-unified-yard.local'])assert(has(prefix),prefix);
  const p0=has('sealed-cells');
  for(const prefix of ['m02-forge-p054.local','p0-owner53'])assert.equal(has(prefix),p0,prefix);
  for(const prefix of ['m02-forge-cold-cohort.local','m02-forge-co-install-recovery.local'])assert.equal(has(prefix),!p0,prefix);
  return {manifest,receipt:sha(read(dir+'.receipt.json')),source:receipt.source,assets:fixed,graph:[...graph],p0};
}
const baseline=inspect(clean),target=inspect(web);
assert.equal(baseline.manifest.sha256,'72eaf861ab7037f0e7b4f7d47fc77b2d1f3f3343cebc7b6fa0c3bdb29be5e98d');
assert.equal(baseline.receipt,'a8c1cb7be2638c58e3bb702caac384c4a49987b14025580dc7ff7218e7de7c8a');
assert.deepEqual(target.source,baseline.source);assert.deepEqual(target.assets,baseline.assets);
const legacy={
  'windstars.save.2':seed, 'wind-stars-v1':'{"open":[0,1],"found":[5,20]}',
  'windstars.backup.pre2':'{"open":[0],"found":[5]}','windstars.backup.import':seed,
  'windstars.u01-g-copy-v2.windstars.save.2':seed,'windstars.u01-g-ridge-link-copy-v2.windstars.save.2':seed,
};
const origin='https://appassets.androidplatform.net', seen=new Set();
const viewport={width:1280,height:840},deviceScaleFactor=.36;
const result={scope:'R8 private production Web, synthetic yard, software render, functional checks only',
  state:'HOLD',harness:sha(read(new URL(import.meta.url))),seed:sha(seed),playwright:req('playwright/package.json').version,
  baseline:baseline.manifest,manifest:target.manifest,receipt:target.receipt,staticIdentical:target.assets.length,
  moduleGraph:[baseline.graph.length,target.graph.length],owner:target.p0?'sealed-cells':'cold-cohort',viewport,
  deviceScaleFactor,observations:[],faults:[],blocked:0};
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json',
  '.wasm':'application/wasm','.png':'image/png','.jpg':'image/jpeg','.gltf':'model/gltf+json','.glb':'model/gltf-binary'};
const browser=await req('playwright').chromium.launch({executablePath:resolve(process.env.CHROMIUM_BIN),headless:true,
  args:['--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader',
    '--disable-background-timer-throttling','--disable-renderer-backgrounding']});
try{
  result.chromium=browser.version();
  const context=await browser.newContext({viewport,deviceScaleFactor,isMobile:true,hasTouch:true,serviceWorkers:'block'});
  await context.addInitScript(({origin,legacy})=>{
    if(location.origin===origin)for(const [k,v] of Object.entries(legacy))localStorage.setItem(k,v);
  },{origin,legacy});
  await context.route('**/*',async route=>{
    const u=new URL(route.request().url());
    if(u.origin!==origin){result.blocked++;return route.abort()}
    const path=decodeURIComponent(u.pathname),file=resolve(web,'.'+path);assert(file.startsWith(web+sep));
    if(['/favicon.ico','/sw.js','/__windstars_installed_build.json'].includes(path))return route.fulfill({status:404});
    try{
      const body=read(file);seen.add(path.slice(1));
      await route.fulfill({status:200,body,contentType:mime[extname(file)]??'application/octet-stream'});
    }catch{result.faults.push('local-file');await route.fulfill({status:404})}
  });
  const page=await context.newPage(),cdp=await context.newCDPSession(page);
  page.on('pageerror',e=>{console.error(e.message.slice(0,180));result.faults.push('pageerror')});
  page.on('crash',()=>result.faults.push('renderer crash'));
  page.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(0,130))});
  await page.goto(origin+'/index.html',{waitUntil:'domcontentloaded',timeout:120000});
  await page.waitForFunction(()=>document.body.dataset.ready==='1'||document.querySelector('#loading')?.textContent.includes('失败'),null,{timeout:360000});
  assert(await page.evaluate(()=>document.body.dataset.ready==='1'),'boot failed');
  result.gpu=await page.evaluate(()=>{
    const gl=document.querySelector('#world').getContext('webgl2'),info=gl.getExtension('WEBGL_debug_renderer_info');
    return info?gl.getParameter(info.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER);
  });
  const idle=async()=>{const h=await page.waitForFunction(()=>{
    const o=document.querySelector('#world').c03ReadOnly;return !o.busy&&o.grounded&&o.anim==='idle';
  },null,{timeout:120000});await h.dispose()};
  const frames=n=>page.evaluate(async k=>{while(k-->0)await new Promise(requestAnimationFrame)},n);
  const sample=async name=>{
    const {p,...q}=await page.evaluate(legacy=>{
      const c=document.querySelector('#world'),o=c.c03ReadOnly,d=c.dataset;
      const yard=JSON.parse(d.m02UnifiedYard),receiver=yard.receiver,rail=JSON.parse(d.m02Unified);
      const installed=JSON.parse(d.m02RecoveredForge);
      const cold=JSON.parse(d.m02ForgeCold??'null');
      const sealed=c.__p0SealedRead?.(),guard=c.__p0Guard53?.(),index=c.__p0LocalRead?.();
      return {p:o.p,anim:o.anim,grounded:o.grounded,busy:o.busy,bones:o.bones,clips:o.clips.length,
        rendered:o.renderer.calls>0&&o.renderer.triangles>0,colliders:o.colliders,bodies:o.bodies,
        owners:new Set(rail.owners).size,nativeOnly:rail.authority==='native-services-only',
        seated:!!yard.occupiedAvatar,closed:!yard.routeGrant&&receiver.closed&&receiver.bufferEnabled&&receiver.bufferSolid&&
          !receiver.authority&&!receiver.donorMounted,parts:installed.parts,buffers:installed.endBuffers,regions:installed.regions,
        routable:installed.routable,protectedKeys:Object.keys(legacy).filter(k=>localStorage.getItem(k)===legacy[k]).length,
        legacyOwner:cold&&{armed:cold.armed,cold:cold.cold,total:cold.retained,active:cold.activeForge,reason:cold.hotReason},
        sealed,guard,index};
    },legacy);
    result.observations.push({name,...q});
    console.error(name,q.anim,q.grounded,q.colliders,q.sealed?.steps,q.sealed?.active,q.sealed?.fallback,q.guard?.reason);
    return p;
  };
  await idle();const initial=await sample('ready');
  const b=await page.locator('#stick').boundingBox();assert(b&&b.width>0&&b.height>0);
  const p={id:1,x:b.x+b.width*(.5+.355*.46),y:b.y+b.height/2};
  assert(await page.evaluate(p=>!!document.elementFromPoint(p.x,p.y)?.closest('#stick'),p));
  const touch=(type,touchPoints=[])=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints});
  await touch('touchStart',[p]);await frames(8);const moved=await sample('stick');
  await touch('touchEnd');await idle();await frames(24);const end=await sample('settled');
  result.movedM=+Math.hypot(moved[0]-initial[0],moved[2]-initial[2]).toFixed(6);
  result.deltaHeightM=+(end[1]-initial[1]).toFixed(6);
  result.localFiles=seen.size;result.loadedModel=seen.has('liora.glb');
  result.loadedOwner=target.graph.filter(k=>k.startsWith('assets/'+(target.p0?'sealed-cells':'m02-forge-cold-cohort.local')+'-')&&seen.has(k)).length;
  assert(!result.blocked&&!result.faults.length&&result.loadedModel&&result.loadedOwner===1);
  assert(result.movedM>.02&&Math.abs(result.deltaHeightM)<.12,'expected a short move on the deck');
  for(const q of result.observations){
    assert(q.grounded&&!q.busy&&!q.seated&&q.rendered&&q.closed&&q.nativeOnly&&q.owners===3);
    assert(q.bones===65&&q.clips===28&&q.protectedKeys===6&&q.parts===52211&&q.buffers===2&&q.regions===10&&!q.routable);
    if(target.p0){
      assert(!q.legacyOwner&&q.sealed?.total===7784&&q.guard?.owned===7784);
      assert.equal(q.colliders,66220-52211+7784);
      assert(q.sealed.buffers.length===2&&q.sealed.buffers.every(Boolean));
      assert(q.guard.vehicles===5&&q.guard.lifts===2&&q.guard.bodies===1+q.guard.kinematic+q.guard.dynamics);
      assert(!q.sealed.fallback&&!q.guard.fallbacks&&q.sealed.active<7784,'P0 owner not active');
    }else{
      assert(q.legacyOwner?.armed&&q.legacyOwner.total===52211&&!q.sealed&&!q.guard&&q.colliders===66220);
    }
  }
  if(target.p0){
    const [first,,last]=result.observations;
    assert(last.sealed.steps>first.sealed.steps&&last.sealed.controllers>first.sealed.controllers&&last.sealed.queries>first.sealed.queries);
    assert(last.guard.checks>=last.sealed.steps&&last.index.steps>0);
  }
  result.state='PASS_R8_WEB';
}catch(e){
  console.error(e.stack?.slice(0,800));result.state='HOLD_R8_WEB';process.exitCode=1;
}finally{
  await browser.close();
  console.log(JSON.stringify(result,null,2));
}
