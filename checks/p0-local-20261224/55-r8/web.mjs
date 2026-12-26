// Production build only, real touch and camera dispatch, offline synthetic profile.
// Read existing canvas observers only. No debug transports or game methods.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync as read, readdirSync, lstatSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, resolve, extname, sep } from 'node:path';
const mode=process.argv[2];assert(["53","54","55"].includes(mode));
const [root,clean,web,fixture]=process.argv.slice(3).map(x=>resolve(x));
assert(fixture&&process.env.CHROMIUM_BIN,'CHROMIUM_BIN=... node web.mjs 53|54|55 SOURCE CLEAN_WEB TEST_WEB SYNTHETIC_SEED');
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
const result={scope:'R8 private production Web, synthetic yard, SwiftShader timings in ms, no device inference',
  state:'HOLD',mode,phases:[],harness:sha(read(new URL(import.meta.url))),seed:sha(seed),playwright:req('playwright/package.json').version,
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
  await page.goto(origin+'/index.html',{waitUntil:'domcontentloaded',timeout:360000});
  await page.waitForFunction(()=>document.body.dataset.ready==='1'||document.querySelector('#loading')?.textContent.includes('失败'),null,{timeout:900000});
  assert(await page.evaluate(()=>document.body.dataset.ready==='1'),'boot failed');
  result.gpu=await page.evaluate(()=>{
    const gl=document.querySelector('#world').getContext('webgl2'),info=gl.getExtension('WEBGL_debug_renderer_info');
    return info?gl.getParameter(info.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER);
  });
  const idle=async()=>{const h=await page.waitForFunction(()=>{
    const o=document.querySelector('#world').c03ReadOnly;return !o.busy&&o.grounded&&o.anim==='idle';
  },null,{timeout:120000});await h.dispose()};
  const frames=n=>page.evaluate(async k=>{while(k-->0)await new Promise(requestAnimationFrame)},n);
  const owner=Number(mode),n=24;
  const readRows=after=>page.evaluate(last=>document.querySelector('#world').__p0Frames55(last),after);
  const last=async()=>{const row=await page.evaluate(()=>document.querySelector('#world').__p0Frames55?.().at(-1));assert(row,'missing diagnostic frames');return row};
  const stamp=async(name,opened=false,latched=false)=>{
    const q=await page.evaluate(legacy=>{
      const c=document.querySelector('#world'),o=c.c03ReadOnly,d=c.dataset;
      const y=JSON.parse(d.m02UnifiedYard),r=y.receiver,rail=JSON.parse(d.m02Unified);
      const f=JSON.parse(d.m02RecoveredForge),s=c.__p0SealedRead(),g=c.__p0Guard53(),i=c.__p0LocalRead(),m=c.__p0Dock55?.();
      return {quality:document.querySelector('#quality').selectedIndex,adaptive:document.querySelector('#adaptive').checked,
        size:[c.width,c.height],grounded:o.grounded,anim:o.anim,busy:o.busy,bones:o.bones,clips:o.clips.length,
        rendered:o.renderer.calls>0&&o.renderer.triangles>0,colliders:o.colliders,bodies:o.bodies,
        owners:new Set(rail.owners).size,nativeOnly:rail.authority==='native-services-only',legacy:!!d.m02ForgeCold,
        closed:!y.routeGrant&&r.closed&&r.bufferEnabled&&r.bufferSolid&&!r.authority&&!r.donorMounted,
        parts:f.parts,buffers:f.endBuffers,regions:f.regions,routable:f.routable,
        protectedKeys:Object.keys(legacy).filter(k=>localStorage.getItem(k)===legacy[k]).length,
        yard:{s:+y.s.toFixed(6),v:y.v,moving:y.mine.moving,open:y.dock.open,solid:y.dock.physicalPlate,
          fixed:y.dock.bodyFixed,blocked:y.dock.blockedRetraction,seated:y.occupiedAvatar,
          bench:y.dock.bench?.benchSupported,standingClear:y.dock.bench?.standingClear,
          parkDisabled:document.querySelector('[data-yard="park"]').disabled},
        mode:s.dockMode?55:s.retirement?54:53,active:s.active,total:s.total,pins:s.buffers,
        fallback:s.fallback,retirement:s.retirement,steps:s.steps,fullIndexes:s.fullIndexes,refresh:s.updates,
        wakeReuse:s.reusedWakeIndexes,guard:{total:g.owned,bodies:g.bodies,checks:g.checks,vehicles:g.vehicles,lifts:g.lifts,
          fallbacks:g.fallbacks,reason:g.reason,epoch:g.epoch},deferred:i.deferred,dock:m};
    },legacy);
    result.observations.push({name,...q});
    console.error(name,q.steps,q.active,q.fallback||'-',q.fullIndexes,q.yard.open,q.yard.s,q.dock?.epoch);
    assert.equal(q.mode,owner);assert.equal(q.retirement,owner!==53);
    assert.equal(q.quality,0);assert.equal(q.adaptive,false);assert.deepEqual(q.size,result.observations[0].size);
    assert(q.grounded&&!q.busy&&!q.yard.seated&&q.rendered&&q.closed&&q.nativeOnly&&q.owners===3);
    assert(q.bones===65&&q.clips===28&&q.protectedKeys===6&&q.parts===52211&&q.buffers===2&&q.regions===10&&!q.routable);
    assert(!q.legacy&&q.total===7784&&q.guard.total===7784&&q.guard.vehicles===5&&q.guard.lifts===2);
    assert(q.pins.length===2&&q.pins.every(Boolean));assert.equal(q.bodies,q.guard.bodies);
    assert.equal(q.colliders,21793+(opened?9:0));
    assert(!q.yard.moving&&q.yard.v===0&&q.yard.solid===opened&&q.yard.open===opened&&q.yard.fixed===opened);
    if(opened)assert(q.yard.bench&&q.yard.standingClear&&q.yard.parkDisabled);
    if(latched&&owner!==55)assert(q.fallback==='shape-change:setShape'&&q.active===7784);
    else assert(!q.fallback&&!q.guard.fallbacks&&q.active<7784);
    if(owner===55)assert(q.dock&&q.dock.open===opened&&q.dock.parts===(opened?8:0)&&q.dock.count===(opened?9:1));
    else assert(!q.dock);
    return q;
  };
  const cols=result.columns=['serial','raf','frame','sim','rapier','solver','queryStep','queryOther','readMs','reads',
    'queryStepCalls','queryOtherCalls','render','fixed','steps','draw','tri','colliders','cameraMoves','active',
    'fullIndexes','ownerSteps','wakeRefresh','wakeReuse','retired','woken'];
  const quant=(a,f)=>[...a].sort((a,b)=>a-b)[Math.ceil(a.length*f)-1];
  const phase=(label,begin,rows,open=false,latched=false)=>{
    assert.equal(rows.length,n);
    const camera=label==='turn';
    for(const r of rows){
      assert(r.pins&&r.raf>0&&r.frame>0&&r.sim>0&&r.fixed===r.steps&&r.steps>0&&r.reads>0&&r.draw>0&&r.tri>0);
      assert.equal(r.colliders,21793+(open?9:0));
      assert(camera?r.cameraHeld&&r.cameraMoves>0:!r.cameraHeld&&r.cameraMoves===0);
      if(latched&&owner!==55)assert(r.active===7784&&r.fallback==='shape-change:setShape');
      else assert(!r.fallback&&r.active<7784);
    }
    const end=rows.at(-1);
    const fields=['raf','frame','sim','rapier','solver','refresh','readMs','render','fixed','reads','draw','tri'];
    const pairs=Object.fromEntries(fields.map(k=>{
      const vals=rows.map(r=>k==='refresh'?r.queryStep+r.queryOther:r[k]);
      return [k,[.5,.95].map(f=>+quant(vals,f).toFixed(3))];
    }));
    const samples=rows.map(r=>cols.map(k=>{assert(Number.isFinite(r[k]),k);return +r[k].toFixed(3)}));
    const delta=k=>end[k]-begin[k],summary={label,n,fromSerial:begin.serial,span:delta('serial'),steps:delta('ownerSteps'),
      fullIndexes:delta('fullIndexes'),active:[begin.active,end.active],fallback:end.fallback,epoch:end.epoch,pairs,samples};
    result.phases.push(summary);console.error('phase',label,JSON.stringify(pairs),summary.steps,summary.fullIndexes);
  };
  const steady=async(label,opened=false,latched=false)=>{
    await frames(4);const begin=await last();
    await page.waitForFunction(({serial,n})=>document.querySelector('#world').__p0Frames55(serial).length>=n,
      {serial:begin.serial,n},{timeout:1200000});
    const rows=(await readRows(begin.serial)).slice(0,n);
    phase(label,begin,rows,opened,latched);
    assert.equal(rows.at(-1).serial-begin.serial,n);
    assert.equal(rows.at(-1).fullIndexes-begin.fullIndexes,rows.reduce((v,r)=>v+r.queryStepCalls+r.queryOtherCalls,0));
    return await stamp(label,opened,latched);
  };
  const tap=async k=>{
    const locator=page.locator('[data-yard="'+k+'"]');
    assert.equal(await locator.count(),1);assert(await locator.isEnabled(),k);
    await locator.tap({timeout:180000});
  };
  const ready=async(k)=>{await page.waitForFunction(k=>{
    const b=document.querySelector('[data-yard="'+k+'"]');return b&&!b.disabled&&!!b.offsetWidth;
  },k,{timeout:4500000})};
  await idle();await frames(4);
  const boot=await stamp('boot');assert.equal(boot.active,106);
  assert(result.gpu.includes('SwiftShader'));assert(target.p0);
  await steady('idle');
  const center=await page.evaluate(()=>{
    const c=document.querySelector('#world');
    for(const f of [.52,.58,.62,.42]){const x=innerWidth*.5,y=innerHeight*f;
      if(document.elementFromPoint(x,y)===c)return {x,y}}
    return null;
  });
  assert(center);
  // Real right-button camera drags. Exactly one trusted motion frame for
  // each waypoint. Count the unselected interval separately from these rows.
  const moves=result.waypoints=Array.from({length:n},(_,i)=>{
    const t=(i+1)%12;return (t<=3?t:t<=9?6-t:t-12)*36;
  });
  await page.mouse.move(center.x,center.y);
  await page.mouse.down({button:'right'});
  let begin=await last(),cursor=begin.serial;
  const rotating=[];
  for(const dx of moves){
    await page.mouse.move(center.x+dx,center.y);
    const h=await page.waitForFunction(s=>document.querySelector('#world').__p0Frames55(s).find(r=>r.cameraHeld&&r.cameraMoves>0),
      cursor,{timeout:180000});
    const r=await h.jsonValue();await h.dispose();rotating.push(r);cursor=r.serial;
  }
  await page.mouse.up({button:'right'});
  phase('turn',begin,rotating);
  await frames(4);await stamp('turn');
  await ready('call');await tap('call');console.error('calling');
  await ready('deploy');const arrived=await stamp('arrived');
  result.callMetres=+Math.abs(arrived.yard.s-boot.yard.s).toFixed(6);
  assert(Math.abs(result.callMetres-16.886921)<.001);
  for(let i=1;i<=2;i++){
    await ready('deploy');await tap('deploy');await ready('retract');await frames(2);
    const opened=await stamp('open-'+i,true,true);
    if(owner===55)assert.equal(opened.dock.epoch,2*i-1);
    if(i===1)await steady('open-idle',true,true);
    await tap('retract');await ready('park');await frames(2);
    const closed=await stamp('close-'+i,false,true);
    assert(!closed.yard.parkDisabled&&!closed.yard.blocked);
    if(owner===55)assert.equal(closed.dock.epoch,2*i);
    if(i===1)await steady('closed-idle',false,true);
  }
  await frames(4);const end=await stamp('final',false,true);
  assert(end.steps>arrived.steps+110);
  result.localFiles=seen.size;result.loadedModel=seen.has('liora.glb');
  result.loadedOwner=target.graph.filter(k=>k.startsWith('assets/sealed-cells-')&&seen.has(k)).length;
  assert(!result.blocked&&!result.faults.length&&result.loadedModel&&result.loadedOwner===1);
  if(owner===55)assert(end.guard.checks>end.steps&&end.dock.epoch===4&&end.dock.rebinds===4);
  result.state='PASS_R8_WEB_'+mode;
}catch(e){
  console.error(e.stack?.slice(0,800));result.state='HOLD_R8_WEB';process.exitCode=1;
}finally{
  await browser.close();
  console.log(JSON.stringify(result,null,2));
}
