import {readFileSync as read, writeFileSync as write} from 'node:fs';
import {join,resolve,extname} from 'node:path';
import {createRequire} from 'node:module';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
const [src,web,review]=process.argv.slice(2,5).map(p=>resolve(p));
const {source,webInventory,sha,pin}=await import(pathToFileURL(join(review,'inputs.mjs')));
const base=source(src),inv=webInventory(web);
assert.equal(base.sha256,'83ab8ce0e2baeba8e9354da1c91fc58e047a38ee39cafa93eb9aee9488ba7061');
assert.equal(inv.manifest.sha256,'115666963551236a7ffcf549cc7da03f54802e892ca47fbf45fcd213817fca9a');
const files=new Map(inv.files.map(f=>['/'+f.name,f]));
const require=createRequire(join(src,'package.json'));
const {chromium}=require('playwright');
const mode=process.argv[5];assert(['base','trial'].includes(mode));
const ts=require('typescript'),mod=read(new URL('./p0-terrain59.ts',import.meta.url),'utf8');
const structure=read(new URL('./p0-return59.ts',import.meta.url),'utf8');
const emit=code=>ts.transpileModule(code,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS}}).outputText;
const js='const other={};(function(require,exports){'+emit(structure)+'\n})(require,other);(function(require,exports){'+emit(mod)+'\n})(k=>k==="three"?require(k):other,exports);';
process.umask(0o077);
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
    if(mode==='trial'&&f.name==='assets/three-CpCzPNo3.js'){
      // In-memory aliases of the bundled r180 constructors. No second copy of Three.
      body=body.toString()+'\n;{const api={LOD:Th,Mesh:Rt,MeshLambertMaterial:qh,Matrix4:Fe,Vector4:Xe,InstancedMesh:gc,PerspectiveCamera:Tt,Frustum:Os,FrontSide:0,LessEqualDepth:3,DynamicDrawUsage:35048,BufferGeometry:mt,BufferAttribute:bt,VSMShadowMap:3,DoubleSide:2};const out={};(function(require,exports){'+js+'\n})(k=>api,out);window.__install59=out.installTerrain59;}';
    }
    if(f.name==='assets/index-Bi-PeLgw.js'){
      const anchor='v.renderBegin(),y.reflect(s,a,';
      const text=body.toString();assert.equal(text.split(anchor).length,2);
      const hook='.armSealedCells(p,i),requestAnimationFrame(K0)';
      assert.equal(text.split(hook).length,2);
      body=text.replace(anchor,'window.__frame59(s,d,a,y,i,h),'+anchor);
      if(mode==='trial')body=body.replace(hook,'.armSealedCells(p,i),window.__off59=window.__install59(s,d,a),requestAnimationFrame(K0)');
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
assert.equal(state.q,1);assert.deepEqual(state.view,[1280,720]);assert(!state.adaptive&&!state.original);
const turn=await page.evaluate(()=>{
 const {r,scene:s,camera:c,sky,canvas:e}=window.__frozen59;
 const g=r.getContext(),yaw=c.rotation.y,start=e.__p0SealedRead().steps,out=[];
 const restore=[],mark={current:null};
 const wrap=(o,k,fn)=>{const raw=o[k];restore.push(()=>{o[k]=raw});o[k]=function(...args){return fn.call(this,raw,args)}};
 for(const method of ['bufferData','bufferSubData','createProgram','linkProgram','compileShader','texImage2D','compressedTexImage2D']){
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
   const row={name,createProgram:0,linkProgram:0,compileShader:0,bufferData:0,bufferSubData:0,uploadBytes:0,texImage2D:0,compressedTexImage2D:0};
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
 function pose(name,delta){
   console.log('probe '+name);
   c.rotation.y=yaw+delta;c.updateMatrixWorld();
   r.info.reset();
   phase(name+'/mirror',()=>sky.reflect(r,c,true));
   phase(name+'/main',()=>r.render(s,c));
   // Drain between samples outside the timed region. No animation or simulation.
   const px=new Uint8Array(4);g.readPixels(0,0,1,1,g.RGBA,g.UNSIGNED_BYTE,px);
   if(g.getError()!==g.NO_ERROR||e.__p0SealedRead().steps!==start)throw Error('invalid turn');
 }
 try{
   pose('still',0);
   pose('first',-1.12);
   pose('repeat',-1.12);
 }finally{restore.reverse().forEach(f=>f());c.rotation.y=yaw;c.updateMatrixWorld()}
 return out.map(row=>{
   const sh=row.shadow;delete row.shadow;
   if(sh){row.draws-=sh.draws;row.tris-=sh.tris;row.programDelta-=sh.programDelta;row.instrumentedMs=+(row.instrumentedMs-sh.instrumentedMs).toFixed(2)}
   return sh?.draws?[row,{...sh,name:row.name.replace('/main','/shadow')}]:[row];
 }).flat();
});
console.log('Turn',JSON.stringify(turn.map(p=>[p.name,p.draws,p.tris,p.programDelta,p.linkProgram,p.uploadBytes])));
let data;
if(mode==='base'){
const report=await page.evaluate(()=>{
 const {r,scene:s,camera:c,sky,canvas:e}=window.__frozen59,draw=r.renderBufferDirect;
 c.rotation.y-=1.12;c.updateMatrixWorld();const passes={};
 const gather=(n,k,t,b)=>{const a=n[k]??={calls:0,tris:0,sample:b};a.calls++;a.tris+=t};
 r.renderBufferDirect=function(cam,scene,g,m,o,group){
  const before=r.info.render.triangles,prev=r.info.render.calls;
  const z=draw.call(this,cam,scene,g,m,o,group),t=r.info.render.triangles-before;
  const key=cam===c?'main':cam===sky.sun.shadow.camera?'shadow':'mirror';
  const p=passes[key]??={n:0,t:0,roots:{},parents:{},pairs:{},fat:{}};
  if(prev===r.info.render.calls)return z;
  p.n++;p.t+=t;const path=[];for(let x=o;x&&x!==s;x=x.parent)path.unshift(x.name||x.type);
  const sample=[path.join('/').slice(0,190),g.type,m.type,m.name,o.isInstancedMesh?o.count:0,o.castShadow,o.receiveShadow,g.id,m.id];
  gather(p.roots,path[0].split('/')[0],t,sample);gather(p.parents,o.parent?.id,t,sample);
  gather(p.pairs,g.id+'-'+m.id,t,sample);if(t>10000)gather(p.fat,o.id,t,sample);
  return z;
 };
 try{r.info.reset();sky.reflect(r,c,true);r.render(s,c)}finally{r.renderBufferDirect=draw}
 for(const p of Object.values(passes))for(const k of ['roots','parents','pairs','fat']){
   const order=k==='fat'?'tris':'calls';
   p[k]=Object.entries(p[k]).sort((a,b)=>b[1][order]-a[1][order]).slice(0,24).map(([id,a])=>[id,a.calls,a.tris,...a.sample]);
 }
 return {passes,all:{calls:r.info.render.calls,triangles:r.info.render.triangles},steps:e.__p0SealedRead().steps};
});

data={state,turn,owners:Object.fromEntries(Object.entries(report.passes).map(([k,p])=>[k,p.roots.slice(0,2).filter(a=>a[0].startsWith('m02.return')).map(a=>a.slice(0,3))]))};
}else{
const before=await page.evaluate(()=>{const {r,scene:s}=window.__frozen59;
const pools=s.children.filter(x=>x.name.startsWith('p0-59/return/')),forge=s.getObjectByName('m02.forge.recovered.closed-survey').children.filter(x=>x.name.startsWith('p0-59/'));
const bytes=set=>[...new Set(set)].reduce((n,x)=>n+x.array.byteLength,0);
const extra={lanes:pools.length,forge:forge.length,bytes:bytes([...pools.flatMap(m=>[m.geometry.index,m.geometry.attributes.position,m.geometry.attributes.normal]),...forge.map(m=>m.instanceMatrix)])};
if(!pools.length||!window.__off59)throw Error('overlay missing');window.__off59();
return extra});

data={state,source:base.sha256,web:inv.manifest.sha256,version:browser.version(),assets:seen.size,errors,turn,overlay:[sha(mod),sha(structure)],before};
}
assert.deepEqual(errors,[]);
write(process.argv[6],JSON.stringify(data,null,2)+'\n',{flag:'wx'});
}finally{await browser.close()}
