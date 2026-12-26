// Read actual production bytes through the distributed launcher. No application
// rewriting. Only use the normal UI, keys, mouse and built-in read-only counters.
import assert from 'node:assert/strict';
import {resolve,join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
process.umask(0o077);
const [bundle,out]=process.argv.slice(2).map(x=>resolve(x));
assert.equal(process.argv.length,4,'node launch.mjs BUNDLE NEW_TEST_DIR');
mkdirSync(out);
const path=join(bundle,'play.mjs'),{entry,openWorld,expected}=await import(pathToFileURL(path));
const variant=expected==='8f3adf48df6422f40712a63c67a6c534116b2094d343194d0ff261708391c78e';
assert(variant||expected==='115666963551236a7ffcf549cc7da03f54802e892ca47fbf45fcd213817fca9a');
const sha=b=>createHash('sha256').update(b).digest('hex');
const viewport={width:640,height:360};
const test={directory:out,viewport,browser:process.env.CHROMIUM_BIN||'/usr/bin/chromium',
 args:['--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader',
 '--disable-audio-output','--disable-background-timer-throttling','--disable-renderer-backgrounding']};
const receipt={status:'HOLD',web:expected,launcher:sha(readFileSync(path)),entry,viewport,mode:'offline Chromium / SwiftShader, DPR 1, high, no timing',draws:[]};
const run=await openWorld({high:true,test}),{page,ctx,seen,errors}=run;
try{
 assert(run.fresh&&page.url()===entry);assert.deepEqual(errors,[]);
 receipt.chromium=ctx.browser()?.version();
 await page.evaluate(()=>{
  document.querySelector('#settings').click();
  for(const id of ['adaptive','flow']){
    const q=document.getElementById(id);if(q?.checked)q.click();
  }
  const sun=document.getElementById('sun');sun.value='10.35';sun.dispatchEvent(new Event('input'));
  document.querySelector('#close').click();
 });
 await page.waitForFunction(()=>{const e=document.querySelector('#world'),o=e?.c03ReadOnly;
   return e?.__p0SealedRead?.().steps>=24&&o?.grounded&&o.anim==='idle'&&o.renderer.calls>0&&e.width===640&&e.height===360});
 const start=receipt.start=await page.evaluate(()=>{
   const e=document.getElementById('world'),s=e.__p0SealedRead(),g=e.__p0Guard53(),o=e.c03ReadOnly;
   const fleet=JSON.parse(e.dataset.m02Unified),forge=JSON.parse(e.dataset.m02RecoveredForge),yard=JSON.parse(e.dataset.m02UnifiedYard);
   const v2=JSON.parse(localStorage.getItem('windstars.u01-g-m02-unified-copy-v2.windstars.save.2')),gl=e.getContext('webgl2');
   const ext=gl.getExtension('WEBGL_debug_renderer_info');
   return {position:o.p,grounded:o.grounded,anim:o.anim,bones:o.bones,clips:o.clips.length,ready:document.body.dataset.ready,
     webgl:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER),canvas:[e.width,e.height],dpr:devicePixelRatio,
     active:s.active,total:s.total,retirement:s.retirement,buffers:s.buffers,fallback:s.fallback,owner:g.owned,vehicles:g.vehicles,lifts:g.lifts,
     guard56:typeof e.__p0Query56==='function',steps:s.steps,authority:fleet.authority,services:fleet.owners,forge,
     mine:yard.mine.id,coach:yard.passenger.id,closed:yard.receiver.closed&&yard.receiver.bufferSolid&&!yard.routeGrant,
     hidden:document.querySelector('#m02-unified-yard-controls').hidden,
     quality:document.querySelector('#quality').selectedIndex,adaptive:document.querySelector('#adaptive').checked,
     region:v2.position.region,layer:v2.position.layer,schema:v2.saveSchemaVersion,qualitySaved:v2.prefs.quality,
     oldAbsent:localStorage.getItem('windstars.save.2')===null,serviceWorker:!!navigator.serviceWorker?.controller,online:navigator.onLine};
 });
 console.log('spawn',JSON.stringify(start));
 assert(start.grounded&&start.ready==='1'&&start.region==='windstars.base.site.meadow'&&start.layer==='L0'&&start.schema===2);
 assert(start.quality===2&&start.qualitySaved===2&&!start.adaptive&&start.oldAbsent&&!start.online&&!start.serviceWorker);
 assert(start.active===106&&start.total===7784&&start.owner===7784&&start.retirement&&start.buffers.length===2&&start.buffers.every(Boolean));
 assert(!start.fallback&&start.guard56&&start.vehicles===5&&start.lifts===2&&start.services.length===3&&start.closed&&start.hidden);
 assert(!start.forge.routable&&start.forge.parts===52211&&start.forge.regions===10&&start.forge.endBuffers===2);
 assert(start.bones===65&&start.clips===28&&Math.hypot(start.position[0],start.position[2]-115)<.05);
 assert(seen.has('liora.glb')&&seen.has('scenery.glb')&&seen.has('index.html'));
 receipt.loaded=[...seen].filter(k=>/\/(?:p0-|sealed-cells|m02-render-owner)/.test(k)).sort();
 assert.equal(receipt.loaded.some(k=>k.includes('p0-terrain59')),variant);
 const census=async label=>{
  const result=await page.evaluate(async label=>{
   const e=document.getElementById('world');
   const next=()=>new Promise(done=>requestAnimationFrame(done));
   await next();await next();
   const before=e.dataset.wsRenderOwnerAudit;e.requestRenderOwnerAudit();
   await next();if(e.dataset.wsRenderOwnerAudit===before)await next();
   const report=JSON.parse(e.dataset.wsRenderOwnerAudit),state=e.__p0SealedRead(),o=e.c03ReadOnly;
   const sum=s=>report.owners.filter(x=>x.name.includes(s)).reduce((n,x)=>n+x.draws,0);
   const pools=report.owners.filter(x=>x.name.includes('p0-59/'));
   return {label,frame:o.renderer,main:{calls:report.draws,triangles:report.triangles},
      forgeCalls:sum('m02.forge.recovered.closed-survey'),originalReturnCalls:sum('m02.return-heavy-sample'),
      groupedReturnCalls:sum('p0-59/return/'),groupedForgeCalls:sum('p0-59/m02.forge.visual.'),
      pools:pools.length,steps:state.steps,active:state.active,fallback:state.fallback,
      position:o.p};
  },label);
  console.log(label,JSON.stringify(result));receipt.draws.push(result);
  assert(result.main.calls>0&&result.frame.triangles>0&&result.active===106&&!result.fallback);
  assert.equal(result.pools>0,variant);
 };
 await census('spawn');await page.mouse.move(435,187);await page.mouse.down({button:'right'});
 await page.mouse.move(211,187);await page.mouse.up({button:'right'});await census('right -1.12 rad');
 if(variant){
  await page.mouse.move(211,187);await page.mouse.down({button:'right'});await page.mouse.move(435,187);await page.mouse.up({button:'right'});
  const actual=receipt.actions=await page.evaluate(async()=>{
    const el=document.getElementById('world'),next=()=>new Promise(done=>requestAnimationFrame(done));
    const key=(code,pressed)=>window.dispatchEvent(new KeyboardEvent(pressed?'keydown':'keyup',{code,bubbles:true,cancelable:true}));
    const tap=code=>{key(code,true);key(code,false)};
    const read=()=>{
     const s=el.__p0SealedRead(),g=el.__p0Guard53(),z=el.__p0SolverRead(),o=el.c03ReadOnly;
     return {steps:s.steps,p:o.p,ground:o.grounded,animation:o.anim,action:o.action,active:s.active,selected:g.selected,
      woken:s.wokenHandles,retired:s.retiredHandles,bypass:z.bypass,masked:z.masked,
      buffers:s.buffers,full:s.fullIndexes,fallback:s.fallback,ownerFault:g.reason};
    };
    async function collect(n){
     const rows=[read()];for(let i=0;i<100&&rows.at(-1).steps-rows[0].steps<n;i++){await next();rows.push(read())}
     return rows;
    }
    await next();tap('KeyQ');const dash=await collect(114);
    tap('KeyR');await next();key('Space',true);key('KeyW',true);
    let flight;try{flight=await collect(57)}finally{key('KeyW',false);key('Space',false)}
    return {dash,flight,oldAbsent:localStorage.getItem('windstars.save.2')===null};
  });
  const rows=[...actual.dash,...actual.flight];
  console.log('actions',JSON.stringify({dash:actual.dash.at(-1),flight:actual.flight.at(-1),peak:Math.max(...rows.map(r=>r.active))}));
  assert(actual.oldAbsent&&rows.every(x=>x.active<7784&&!x.fallback&&!x.ownerFault&&x.buffers.every(Boolean)));
  assert(actual.dash.some(x=>x.animation==='lunge'||x.action==='lunge'));
  assert(actual.flight.some(x=>x.animation==='flight'&&!x.ground));
  const distance=(a,b)=>Math.hypot(a.p[0]-b.p[0],a.p[2]-b.p[2]);
  for(const [kind,list] of [['dash',actual.dash],['flight',actual.flight]]){
    const a=list[0],b=list.at(-1);
    const summary={ticks:b.steps-a.steps,samples:list.length,horizontalM:distance(a,b),riseM:b.p[1]-a.p[1],
     peakActive:Math.max(...list.map(x=>x.active)),endActive:b.active,bypassDelta:b.bypass-a.bypass,
     first:a,last:b,animations:[...new Set(list.map(x=>x.animation))],allBuffersSolid:true,fullFallback:false};
    assert(summary.ticks>50&&summary.horizontalM>.6&&summary.bypassDelta===0);
    if(kind==='flight')assert(summary.riseM>.6);
    actual[kind]=summary;
  }
 }
 assert.deepEqual(errors,[]);receipt.errors=errors;receipt.assets=seen.size;receipt.status='PASS_WEB';
}finally{
 await ctx.close().catch(()=>{});
 writeFileSync(join(out,'web-test.json'),JSON.stringify(receipt,null,2)+'\n',{flag:'wx'});
}
