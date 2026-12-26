import {readFileSync as read, writeFileSync as write} from 'node:fs';
import {join,resolve,extname} from 'node:path';
import {createRequire} from 'node:module';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
const [src,web,review]=process.argv.slice(2,5).map(p=>resolve(p));
const {source,webInventory,sha,pin}=await import(pathToFileURL(join(review,'inputs.mjs')));
const base=source(src),inv=webInventory(web);
assert.equal(base.sha256,'5f616e9d12c6d5a2fe46bd106fe94762756bbed652a7f3cde575927d0a381ad8');
assert.equal(inv.manifest.sha256,'21ca3067338376477ff5ee986e548487e6e620011e3cdf1595ff860c894b91a2');
const files=new Map(inv.files.map(f=>['/'+f.name,f]));
const require=createRequire(join(src,'package.json'));
const {chromium}=require('playwright');
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8',
'.png':'image/png','.jpg':'image/jpeg','.json':'application/json','.glb':'model/gltf-binary','.wasm':'application/wasm','.ktx2':'image/ktx2','.txt':'text/plain; charset=utf-8'};
const entry=pin.origin,errors=[],seen=new Set();
const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',headless:true,
 args:['--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-audio-output',
 '--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-background-networking']});
try{
const ctx=await browser.newContext({serviceWorkers:'block',offline:true,deviceScaleFactor:1,viewport:{width:1280,height:720}});
const page=await ctx.newPage();
const fail=msg=>{errors.push(String(msg).slice(0,300));console.error(errors.at(-1))};
page.on('pageerror',e=>fail(e.message));page.on('crash',()=>fail('crash'));
page.on('console',c=>{if(c.type()==='error')fail(c.text());else if(c.text().startsWith('probe'))console.log(c.text())});
await ctx.route('**/*',async route=>{
  try{
    const req=route.request(),u=new URL(req.url());
    if(u.origin!==new URL(entry).origin||req.method()!=='GET'||u.username||u.password||(req.isNavigationRequest()&&u.href!==entry))throw Error('forbidden request');
    if(['/favicon.ico','/__windstars_installed_build.json'].includes(u.pathname))return route.fulfill({status:204});
    const f=files.get(decodeURIComponent(u.pathname));assert(f,u.pathname);
    let body=read(join(web,f.name));assert.equal(sha(body),f.sha256);seen.add(f.name);
    if(f.name==='assets/index-8STH-u3W.js'){
      const anchor='v.renderBegin(),';
      const text=body.toString();assert.equal(text.split(anchor).length,2);
      body=text.replace(anchor,'window.__frame64(s,d,a,y,i,h,b),'+anchor);
    }
    await route.fulfill({body,status:200,contentType:mime[extname(f.name)]??'application/octet-stream'});
  }catch(e){fail(e.message);await route.abort().catch(()=>{})}
});
const q=+process.argv[5],out=process.argv[6];assert(q===1||q===2);
await page.addInitScript(q=>{
  const raf=window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame=fn=>window.__frozen64?0:raf(fn);
  let n=0;
  window.__frame64=(r,scene,camera,sky,canvas,quality,grade)=>{
    n++;if(n===1){
      const sun=document.getElementById('sun');sun.value='10.35';sun.dispatchEvent(new Event('input'));
      const quality=document.getElementById('quality');if(quality.selectedIndex!==q){quality.selectedIndex=q;quality.dispatchEvent(new Event('change',{bubbles:true}))}
      for(const id of ['adaptive','flow','shake','blur']){
        const node=document.getElementById(id);
        if(node?.checked) node.click();
      }
    }
    if(n===4){
      window.__frozen64={r,scene,camera,sky,canvas,quality,grade};
    }
  };
},q);
await page.goto(entry,{waitUntil:'domcontentloaded',timeout:240000});
await page.waitForFunction(()=>window.__frozen64&&document.body.dataset.ready==='1'||document.querySelector('#loading')?.textContent?.includes('失败'),null,{timeout:300000,polling:300});
assert.deepEqual(errors,[]);console.log('Ready',browser.version(),seen.size);
const state=await page.evaluate(()=>{
  const {r,camera:c,canvas:e,quality:q,scene:s}=window.__frozen64;
  const g=r.getContext(),ext=g.getExtension('WEBGL_debug_renderer_info'),p=e.__p0SealedRead();
  let count=0;s.traverse(()=>count++);
  return {q,view:[e.width,e.height],steps:p.steps,guards:p.buffers,active:p.active,
    programs:r.info.programs.length,webgl:ext?g.getParameter(ext.UNMASKED_RENDERER_WEBGL):'unknown',
    hour:document.getElementById('hour').textContent,adaptive:document.getElementById('adaptive').checked,
    objects:count,pos:c.position.toArray(),angle:c.rotation.toArray(),hero:e.c03ReadOnly.p,original:localStorage.getItem('windstars.save.2')!==null};
});
assert.equal(state.q,1);assert.deepEqual(state.view,[1280,720]);assert(!state.adaptive&&!state.original&&state.guards.every(Boolean));
// One immutable mounted scene. A restores ordinary material callbacks,
// taking the production guard's original-draw fallback. B enables the groups.
// The true unmodified A & B launch tests are separate.
const session=await ctx.newCDPSession(page);
await session.send('Performance.enable',{timeDomain:'threadTicks'});
const metric=async()=>Object.fromEntries((await session.send('Performance.getMetrics')).metrics.map(x=>[x.name,x.value]));
const startMetrics=await metric();console.log('metrics',Object.keys(startMetrics).filter(s=>/Time|Duration/.test(s)));
const initial=await page.evaluate(()=>{
 const {r,scene:s,camera:c,sky,canvas:e}=window.__frozen64,gl=r.getContext(),px=new Uint8Array(4);
 const pools=s.children.filter(x=>x.name.startsWith('p0-64/support/'));
 const mats=new Map(pools.map(x=>[x.material,x.material.onBeforeCompile]));
 if(pools.length!==18||mats.size!==9)throw Error('missing pools');
 const regular=Object.getPrototypeOf([...mats.keys()][0]).onBeforeCompile,base=c.clone(),step=e.__p0SealedRead().steps;
 window.__select64=([flag,turn])=>{
   for(const [m,fn] of mats){
     const next=flag?fn:regular;if(m.onBeforeCompile!==next){m.onBeforeCompile=next;m.needsUpdate=true}
   }
   c.copy(base);c.rotation.y+=turn;c.updateMatrixWorld();
 };
 window.__drain64=()=>{
   r.readRenderTargetPixels(sky.sun.shadow.map,0,0,1,1,px);
   if(gl.getError()!==gl.NO_ERROR||step!==e.__p0SealedRead().steps)throw Error('GL or simulation change')
 };
 window.__submit64=()=>{
   r.info.reset();
   const t0=performance.now();sky.reflect(r,c,true);
   const t1=performance.now();r.render(s,c);
   const t2=performance.now();
   return {mirror:+(t1-t0).toFixed(3),mainShadow:+(t2-t1).toFixed(3),submit:+(t2-t0).toFixed(3),
     calls:r.info.render.calls,tri:r.info.render.triangles,programs:r.info.programs.length};
 };
 window.__drain64();return {step,materials:mats.size,programs:r.info.programs.length};
});
const samples=[];
async function frame(k,turn,flag,phase){
 const trial=flag==='B';
 await page.evaluate(args=>window.__select64(args),[trial,turn]);
 const before=await metric();
 const result=await page.evaluate(()=>window.__submit64());
 const after=await metric();
 await page.evaluate(()=>window.__drain64());
 const ms=key=>Number.isFinite(after[key]-before[key])?+((after[key]-before[key])*1000).toFixed(4):null;
 const row={k,phase,turn,flag,...result,cpu:ms('ThreadTime'),task:ms('TaskDuration'),script:ms('ScriptDuration')};
 samples.push(row);console.log('sample',k,phase,turn,flag,row.calls,row.tri,row.submit,row.cpu);
}
for(const flag of 'ABBA')await frame(-1,0,flag,'warmup');
let round=0;
for(const turn of [0,0,0,0,0,0,.008,-.008]){
 for(const flag of round%2?'BAAB':'ABBA')await frame(round,turn,flag,turn===0?'idle':'turn');
 const rows=samples.slice(-4);
 assert(rows.every(r=>r.tri===rows[0].tri&&r.programs===rows[0].programs));
 assert.equal(rows.find(x=>x.flag==='A').calls-rows.find(x=>x.flag==='B').calls,1022);
 round++;
}
await session.send('Performance.disable');
assert.deepEqual(errors,[]);
const summary={};
for(const phase of ['idle','turn'])for(const flag of 'AB'){
 const rows=samples.filter(x=>x.phase===phase&&x.flag===flag);
 const stats=summary[phase+flag]={frames:rows.length};
 for(const key of ['cpu','submit','mirror','mainShadow','task','script']){
   const v=rows.map(x=>x[key]).filter(Number.isFinite).sort((a,b)=>a-b);
   if(v.length)stats[key]=[.5,.95].map(p=>v[Math.ceil(v.length*p)-1]).concat(+(v.reduce((n,x)=>n+x,0)/v.length).toFixed(4));
 }
}
console.log(summary);
write(out,JSON.stringify({source:base.sha256,web:inv.manifest.sha256,version:browser.version(),state,initial,errors,
 method:'Single mounted scene. A group guard fallback vs B enabled. r180 simulation stopped at matched frame only for isolated submit timing. ThreadTime from CDP around one evaluation, includes evaluation overhead. GPU readback outside timing. No FPS estimate.', 
 units:'ms [p50,p95,mean]',summary,samples},null,1)+'\n',{flag:'wx'});
}finally{await browser.close()}
