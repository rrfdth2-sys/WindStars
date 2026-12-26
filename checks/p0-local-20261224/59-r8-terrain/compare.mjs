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
    if(f.name==='assets/three-CpCzPNo3.js'){
      // In-memory aliases of the bundled r180 constructors. No second copy of Three.
      body=body.toString()+'\n;{const api={LOD:Th,Mesh:Rt,MeshLambertMaterial:qh,Matrix4:Fe,Vector4:Xe,InstancedMesh:gc,PerspectiveCamera:Tt,Frustum:Os,FrontSide:0,LessEqualDepth:3,DynamicDrawUsage:35048,BufferGeometry:mt,BufferAttribute:bt,VSMShadowMap:3,DoubleSide:2};const out={};(function(require,exports){'+js+'\n})(k=>api,out);window.__install59=out.installTerrain59;}';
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
assert.equal(state.q,1);assert.deepEqual(state.view,[1280,720]);assert(!state.adaptive&&!state.original);
const result=await page.evaluate(async poses=>{
 const {r,scene:s,camera:c,sky,canvas:e}=window.__frozen59,g=r.getContext();
 const root=s.children.find(x=>x.name==='m02.forge.recovered.closed-survey'),source=root.children.slice();
 const fixed=s.children.filter(x=>x.name==='m02.return-heavy-sample').flatMap(x=>x.children);
 const flags=fixed.map(x=>x.visible);
 const begin=c.clone(),start=e.__p0SealedRead().steps;
 const calls=r.renderBufferDirect,baseline=r.render;
 const assert=(ok,msg)=>{if(!ok)throw Error(msg)};
 const active=window.__install59(r,s,c),variant=r.render;
 assert(active&&variant!==baseline,'module did not install');
 const note={lanes:root.children.length-source.length,originals:source.length,depth:g.getParameter(g.DEPTH_BITS),positions:[],geometry:source[0].geometry.type};
 let p,which,target,ordered,rest,track,structure;
 const queries=new Map();
 function beginQuery59(o){
   const q=g.createQuery();g.beginQuery(g.ANY_SAMPLES_PASSED,q);queries.set(o,q);
 }
 async function readQueries(){
   const passed=new Set();
   for(let i=0;i<160&&Array.from(queries.values()).some(q=>!g.getQueryParameter(q,g.QUERY_RESULT_AVAILABLE));i++)
     await new Promise(done=>setTimeout(done,20));
   for(const [obj,q] of queries){
     assert(g.getQueryParameter(q,g.QUERY_RESULT_AVAILABLE),'occlusion query pending');
     if(g.getQueryParameter(q,g.QUERY_RESULT))passed.add(obj);
     g.deleteQuery(q);
   }
   queries.clear();return passed;
 }
 const make=()=>({calls:0,tris:0,forge:0,parts:0,updates:0,structures:0,faces:0,indexUpdates:0});
 r.renderBufferDirect=function(cam,scene,geo,m,o,group){
   const pass=cam===c?'main':cam===sky.sun.shadow.camera?'shadow':'mirror';
   if(pass==='mirror')target=r.getRenderTarget();
   const a=p[pass],n=r.info.render.calls,t=r.info.render.triangles;
   const measuring=track&&cam===c&&o.parent===root;
   if(measuring)beginQuery59(o);
   const z=calls.call(this,cam,scene,geo,m,o,group);
   if(measuring)g.endQuery(g.ANY_SAMPLES_PASSED);
   a.calls+=r.info.render.calls-n;a.tris+=r.info.render.triangles-t;
   if(o.parent===root){
     a.forge++;a.parts+=o.count;
     if(which&&o.name.startsWith('p0-59/'))a.updates+=o.instanceMatrix.version;
     const list=ordered[pass];
     if(!list.has(m))list.set(m,[]);
     list.get(m).push({g:geo,buf:o.instanceMatrix.array.subarray(0,o.count*16),o});
   }else if(o.parent?.name==='m02.return-heavy-sample'||o.name.startsWith('p0-59/return/')){
     assert(o.matrixWorld.elements.every((v,i)=>v===+(i%5===0))&&o.receiveShadow&&!o.castShadow,'static contract');
     const list=structure[pass];
     if(!list.has(m)){list.set(m,[]);rest[pass].push(-1,m.id);}
     list.get(m).push(geo);a.structures++;a.faces+=r.info.render.triangles-t;
     if(o.name.startsWith('p0-59/return/'))a.indexUpdates+=geo.index.version;
   }else rest[pass].push(o.id,geo.id,m.id,r.info.render.triangles-t);
   return z;
 };
 const hash=async bytes=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),v=>v.toString(16).padStart(2,'0')).join('');
 function capture(t){
   const w=t?.width??e.width,h=t?.height??e.height,bytes=new Uint8Array(w*h*4);
   if(t)r.readRenderTargetPixels(t,0,0,w,h,bytes);
   else g.readPixels(0,0,w,h,g.RGBA,g.UNSIGNED_BYTE,bytes);
   assert(g.getError()===g.NO_ERROR,'GL read');
   return bytes;
 }
 function shot(flag,query=false){track=query;
   which=flag;r.render=which?variant:baseline;
   r.info.reset();target=null;
   p={main:make(),mirror:make(),shadow:make()};structure={main:new Map(),mirror:new Map(),shadow:new Map()};ordered={main:new Map(),mirror:new Map(),shadow:new Map()};rest={main:[],mirror:[],shadow:[]};
   const mat=()=>[...c.matrixWorld.elements,...c.projectionMatrix.elements];
   c.updateMatrixWorld();const camera=mat();
   const enable=c.position.y>0&&Math.hypot(c.position.x,c.position.z)<163;
   sky.reflect(r,c,enable);
   r.render(s,c);
   assert(e.__p0SealedRead().steps===start,'stepped');
   assert(JSON.stringify(camera)===JSON.stringify(mat()),'camera moved');
   assert(fixed.every((x,i)=>x.visible===flags[i]),'static visibility not restored');
   assert(root.children.every((x,i)=>i<source.length?x===source[i]&&x.visible:!x.visible),'visibility not restored');
   assert(Object.values(p).reduce((n,a)=>n+a.calls,0)===r.info.render.calls,'unattributed draw');
   assert(Object.values(p).reduce((n,a)=>n+a.tris,0)===r.info.render.triangles,'unattributed triangle');
   const stats={...p,calls:r.info.render.calls,tris:r.info.render.triangles,programs:r.info.programs.length};
   const pixels={main:capture(null),shadow:capture(sky.sun.shadow.map)};
   if(enable){assert(target?.width===512&&target?.height===320,'mirror');pixels.mirror=capture(target)}
   return {stats,pixels,ordered,rest,structure};
 }
 function diff(a,b){
   let changed=0,largest=0;assert(a.length===b.length,'size');
   for(let i=0;i<a.length;i+=4){
     let n=0;
     for(let k=0;k<4;k++)n=Math.max(n,Math.abs(a[i+k]-b[i+k]));
     if(n)changed++;largest=Math.max(n,largest);
   }
   return {changed,largest};
 }
 function verifyStructure(a,b){
   assert(a.size===b.size,'material count');
   let indices=0,batched=0;
   for(const [m,rows] of a){
     const out=b.get(m);assert(out,'other material');
     if(out.length===rows.length&&out.every((geo,i)=>geo===rows[i]))continue;
     assert(out.length===1,'expected a single sorted material run');
     const geo=out[0],idx=geo.index.array;
     let offset=0;
     for(const original of rows){
       for(const i of original.index.array){
         const j=idx[offset++];
         for(const attr of ['position','normal']){
           const old=original.attributes[attr].array,next=geo.attributes[attr].array;
           for(let k=0;k<3;k++)assert(Object.is(old[3*i+k],next[3*j+k]),'changed indexed float '+attr);
         }
       }
     }
     assert(geo.drawRange.start===0&&offset===geo.drawRange.count,'index count');
     indices+=offset;batched+=rows.length;
   }
   return {indices,batched};
 }
 function match(a,b,passed){
   const matched={};
   for(const pass of ['main','mirror','shadow']){
     assert(a.rest[pass].length===b.rest[pass].length&&a.rest[pass].every((v,i)=>v===b.rest[pass][i]),'other draws changed '+pass);
     let kept=0,omitted=0,lost=0;
     const skip=row=>{omitted++;if(pass==='main'&&passed.has(row.o))lost++};
     const src=a.ordered[pass],dst=b.ordered[pass];
     for(const m of dst.keys())assert(src.has(m),'unexpected material');
     for(const [m,rows] of src){
       const out=dst.get(m)??[];
       assert(out.length<=1,'more than one pool for a material');
       if(!out.length){rows.forEach(skip);continue;}
       const {buf,g}=out[0];let j=0;
       for(const row of rows){
         assert(g===row.g,'geometry mismatch');
         if(j+row.buf.length>buf.length||!row.buf.every((v,i)=>Object.is(v,buf[j+i]))){skip(row);continue;}
         kept++;j+=row.buf.length;
       }
       assert(j===buf.length,'foreign or reordered matrix');
     }
     if(pass!=='main')assert(!omitted,'lost non-main tile');
     matched[pass]={kept,omitted,lost,...verifyStructure(a.structure[pass],b.structure[pass])};
     if(pass==='main')matched[pass].passed=passed.size;
   }
   return matched;
 }
 try{
   for(const {name,turn,eye,aim} of poses){
     c.copy(begin);
     if(turn)c.rotation.y+=turn;
     if(eye){c.position.set(...eye);c.lookAt(...aim)}
     if(name==='nearReturn'){
       const g=fixed.find(m=>m.name==='m02.return.fold-approach.cap.7').geometry;
       if(!g.boundingSphere)g.computeBoundingSphere();
       const pt=g.boundingSphere.center;c.position.set(pt.x+6,pt.y+5,pt.z+9);c.lookAt(pt);
     }
     c.updateMatrixWorld();console.log('probe '+name+' start');
     const a=shot(false),repeat=shot(false,true);
     assert(queries.size===repeat.stats.main.forge,'missing occlusion query');
     const passed=await readQueries(),b=shot(true),b2=shot(true);
     const checked=match(repeat,b,passed);match(repeat,b2,passed);
     assert(checked.main.lost===0,'a skipped main tile passed the reference depth test');
     const px={};
     for(const k of Object.keys(a.pixels)){
       const raw=repeat.pixels[k],colors=new Set(new Uint32Array(raw.buffer));
       let stableChange=0;
       const A=new Uint32Array(a.pixels[k].buffer),AA=new Uint32Array(raw.buffer);
       const B=new Uint32Array(b.pixels[k].buffer),BB=new Uint32Array(b2.pixels[k].buffer);
       for(let i=0;i<AA.length;i++)if(AA[i]!==B[i]&&A[i]===AA[i]&&B[i]===BB[i])stableChange++;
       px[k]={stableChange,count:raw.length/4,colors:colors.size,base:await hash(raw),trial:await hash(b.pixels[k]),
         aa:diff(a.pixels[k],raw),ab:diff(raw,b.pixels[k]),bb:diff(b.pixels[k],b2.pixels[k])};
     }
     const row={name,base:repeat.stats,trial:b.stats,repeated:b2.stats,checked,px};
     console.log('probe '+JSON.stringify([name,row.base.calls,row.trial.calls,row.base.tris,row.trial.tris,checked,px.main.ab,px.mirror?.ab,px.shadow.ab]));
     note.positions.push(row);
   }
 }finally{
   r.renderBufferDirect=calls;c.copy(begin);r.render=variant;active();
   assert(r.render===baseline&&root.children.length===source.length&&!s.children.some(x=>x.name.startsWith('p0-59/return/')),'uninstall');
 }
 return note;
},JSON.parse(process.argv[5]));
const report={state,source:base.sha256,web:inv.manifest.sha256,module:sha(mod),structure:sha(structure),version:browser.version(),assets:seen.size,errors,...result};
write(process.argv[6],JSON.stringify(report,null,2)+'\n',{flag:'wx'});
assert.deepEqual(errors,[]);console.log('Finished',report.depth,report.originals,report.lanes);
}finally{await browser.close()}
