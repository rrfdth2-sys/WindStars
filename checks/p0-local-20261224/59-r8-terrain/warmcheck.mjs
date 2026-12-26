import {readFileSync as read, writeFileSync as write} from 'node:fs';
import {join,resolve,extname} from 'node:path';
import {createRequire} from 'node:module';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
process.umask(0o077);
const [src,web,review]=process.argv.slice(2,5).map(p=>resolve(p));
const {source,webInventory,sha,pin}=await import(pathToFileURL(join(review,'inputs.mjs')));
const base=source(src),inv=webInventory(web);
assert.equal(base.sha256,'83ab8ce0e2baeba8e9354da1c91fc58e047a38ee39cafa93eb9aee9488ba7061');
assert.equal(inv.manifest.sha256,'115666963551236a7ffcf549cc7da03f54802e892ca47fbf45fcd213817fca9a');
const files=new Map(inv.files.map(f=>['/'+f.name,f]));
const require=createRequire(join(src,'package.json'));
const {chromium}=require('playwright');
const module=read(new URL('p0-warm59.ts',import.meta.url),'utf8');
const ts=require('typescript');
const js=ts.transpileModule(module,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS}}).outputText;
const warm=process.argv[6]==='warm';assert(warm||process.argv[6]==='base');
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
    if(warm&&f.name==='assets/three-CpCzPNo3.js'){
      body=body.toString()+'\n;{const out={};(function(require,exports){'+js+'\n})(k=>({Group:yn,Mesh:Rt}),out);window.__warm59=out.queueSurface59;}';
    }
    if(f.name==='assets/index-Bi-PeLgw.js'){
      const anchor='v.renderBegin(),y.reflect(s,a,';
      const text=body.toString();assert.equal(text.split(anchor).length,2);
      body=text.replace(anchor,'window.__frame59(s,d,a,y,i,h),'+anchor);
    }
    await route.fulfill({body,status:200,contentType:mime[extname(f.name)]??'application/octet-stream'});
  }catch(e){fail(e.message);await route.abort().catch(()=>{})}
});
await page.addInitScript(()=>{
  const raf=window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame=fn=>window.__frozen59?0:raf(fn);
  let n=0;
  window.__frame59=(r,scene,camera,sky,canvas,quality)=>{
    n++;if(n===1){
      const sun=document.getElementById('sun');sun.value='10.35';sun.dispatchEvent(new Event('input'));
      for(const id of ['adaptive','flow','shake','blur']){
        const node=document.getElementById(id);
        if(node?.checked) node.click();
      }
    }
    if(n===3){
      window.__frozen59={r,scene,camera,sky,canvas,quality};
    }
  };
});
await page.goto(entry,{waitUntil:'domcontentloaded',timeout:240000});
await page.waitForFunction(()=>window.__frozen59&&document.body.dataset.ready==='1'||document.querySelector('#loading')?.textContent?.includes('失败'),null,{timeout:300000,polling:300});
assert.deepEqual(errors,[]);console.log('Ready',browser.version(),seen.size);
const state=await page.evaluate(()=>{
  const {r,camera:c,canvas:e,quality:q,scene:s}=window.__frozen59;
  const g=r.getContext(),ext=g.getExtension('WEBGL_debug_renderer_info'),p=e.__p0SealedRead();
  let count=0;s.traverse(()=>count++);
  return {q,view:[e.width,e.height],steps:p.steps,guards:p.buffers,active:p.active,
    programs:r.info.programs.length,webgl:ext?g.getParameter(ext.UNMASKED_RENDERER_WEBGL):'unknown',
    hour:document.getElementById('hour').textContent,adaptive:document.getElementById('adaptive').checked,
    objects:count,original:localStorage.getItem('windstars.save.2')!==null};
});
console.log(state);assert.equal(state.q,1);assert.deepEqual(state.view,[1280,720]);assert(!state.adaptive&&!state.original);
const diagnostic=await page.evaluate(async warm=>{
 const {r,scene:s,camera:c,sky,canvas:e}=window.__frozen59;
 const g=r.getContext(),yaw=c.rotation.y,start=e.__p0SealedRead().steps,out=[];
 const restore=[],mark={current:null,draw:null},owners=[],ext=!!g.getExtension("KHR_parallel_shader_compile");
 c.position.set(0,20.47549,121.20857);c.updateMatrixWorld();
 if(!r.debug.checkShaderErrors)throw Error('debug checker absent');
 const wrap=(o,k,fn)=>{const raw=o[k];restore.push(()=>{o[k]=raw});o[k]=function(...args){return fn.call(this,raw,args)}};
 wrap(r,'renderBufferDirect',function(raw,args){
   mark.draw=[args[3],args[4]];
   try{return raw.apply(this,args)}finally{mark.draw=null}
 });
 wrap(g,'getProgramInfoLog',function(raw,args){
   const p=mark.current,t=performance.now(),v=raw.apply(this,args);
   if(p){
     p.logs++;p.logMs+=performance.now()-t;
     if(mark.draw){
       const [m,o]=mark.draw;let root=o;while(root.parent&&root.parent!==s)root=root.parent;
       owners.push([p.name,root.name||root.type,m.type,m.id,m.name,o.name,o.type,o.geometry.type,
         !!m.map,!!m.normalMap,m.side,m.transparent,m.onBeforeCompile===m.constructor.prototype.onBeforeCompile]);
     }
   }
   return v;
 });
 for(const method of ['getShaderInfoLog','bufferData','bufferSubData','createProgram','linkProgram','compileShader','texImage2D','compressedTexImage2D']){
   wrap(g,method,function(raw,args){
     const p=mark.current;
     if(p){
       p[method]++;
       if(method==='bufferData'||method==='bufferSubData'){
         const arg=args[method==='bufferData'?1:2];
         const count=args[4];
         p.uploadBytes+=typeof arg==='number'?arg:count?count*arg.BYTES_PER_ELEMENT:arg?.byteLength??0;
       }
     }
     return raw.apply(this,args);
   });
 }
 const now=()=>performance.now();
 function phase(name,fn){
   const parent=mark.current,programs=r.info.programs.length,b=r.info.render,calls=b.calls,tris=b.triangles;
   const row={name,logs:0,logMs:0,getShaderInfoLog:0,createProgram:0,linkProgram:0,compileShader:0,bufferData:0,bufferSubData:0,uploadBytes:0,texImage2D:0,compressedTexImage2D:0};
   mark.current=row;const t=now();
   try{return fn()}finally{
     row.instrumentedMs=+(now()-t).toFixed(2);
     row.programDelta=r.info.programs.length-programs;
     row.draws=b.calls-calls;row.tris=b.triangles-tris;
     if(parent){parent.shadow=row}else out.push(row);
     mark.current=parent;
   }
 }
 wrap(r.shadowMap,'render',function(raw,args){return phase('shadow',()=>raw.apply(this,args))});
 const rawRender=r.render,compile=[],pixel={},timing=[];
 wrap(r,'compile',function(fn,args){
   const before=now(),count=r.info.programs.length,logs=mark.current.logs;
   const materials=fn.apply(this,args);
   compile.push({pass:mark.current.name,materials:materials.size,programs:r.info.programs.length-count,logs:mark.current.logs-logs,ms:+(now()-before).toFixed(2)});
   return materials;
 });
 let target=null;
 wrap(r,'setRenderTarget',function(fn,args){
  if(args[0]?.width===512&&args[0]?.height===320)target=args[0];
  return fn.apply(this,args);
 });
 function capture(t){
    const b=new Uint8Array((t?.width??e.width)*(t?.height??e.height)*4);
    if(t)r.readRenderTargetPixels(t,0,0,t.width,t.height,b);
    else g.readPixels(0,0,e.width,e.height,g.RGBA,g.UNSIGNED_BYTE,b);
    return b;
 }
 function pose(name,delta){
   console.log('probe '+name);
   c.rotation.y=yaw+delta;c.updateMatrixWorld();
   r.info.reset();
   const t0=now();
   phase(name+'/mirror',()=>sky.reflect(r,c,true));
   phase(name+'/main',()=>r.render(s,c));
   // Drain between samples outside the timed region. No animation or simulation.
   const t=now();pixel[name]=[capture(null),capture(target),capture(sky.sun.shadow.map)];timing.push([name,+(t-t0).toFixed(2),+(now()-t).toFixed(2)]);
   if(g.getError()!==g.NO_ERROR||e.__p0SealedRead().steps!==start)throw Error('invalid turn');
 }
 try{
   if(warm)window.__warm59(r,s,c);
   pose('still',0);
   if(r.render!==rawRender||!r.debug.checkShaderErrors)throw Error('restore failed');
   pose('ready',0);
   pose('first',-1.12);
   pose('repeat',-1.12);
 }finally{restore.reverse().forEach(f=>f());c.rotation.y=yaw;c.updateMatrixWorld()}
 const turn=out.map(row=>{
   row.logMs=+row.logMs.toFixed(2);
   const sh=row.shadow;delete row.shadow;
   if(sh){row.draws-=sh.draws;row.tris-=sh.tris;row.programDelta-=sh.programDelta;row.instrumentedMs=+(row.instrumentedMs-sh.instrumentedMs).toFixed(2)}
   return sh?.draws?[row,{...sh,name:row.name.replace('/main','/shadow')}]:[row];
 }).flat();
 const delta=(a,b)=>a.map((u,k)=>{
   const v=b[k];let changed=0,largest=0;
   for(let i=0;i<u.length;i+=4){
     let n=0;for(let j=0;j<4;j++)n=Math.max(n,Math.abs(u[i+j]-v[i+j]));
     if(n)changed++;largest=Math.max(largest,n);
   }
   return {changed,largest};
 });
 const diff={still:delta(pixel.still,pixel.ready),turn:delta(pixel.first,pixel.repeat)};
 const hash=async bytes=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),v=>v.toString(16).padStart(2,'0')).join('');
 const hashes={};for(const [k,b] of Object.entries(pixel))hashes[k]=await Promise.all(b.map(hash));
 return {turn,owners:owners.map(x=>[x[0],x[2],x[10],x[11]]),ext,compile,diff,hashes,timing};
},warm);
console.log('Turn',JSON.stringify(diagnostic.turn.map(p=>[p.name,p.draws,p.tris,p.programDelta,p.linkProgram,p.uploadBytes])));

const report={state,mode:process.argv[6],overlay:sha(module),source:base.sha256,web:inv.manifest.sha256,version:browser.version(),assets:seen.size,errors,...diagnostic};
write(process.argv[5],JSON.stringify(report,null,2)+'\n',{flag:'wx'});console.log(report.ext);
assert.deepEqual(errors,[]);
}finally{await browser.close()}
