import {readFileSync as read, writeFileSync as write} from 'node:fs';
import {join,resolve,extname} from 'node:path';
import {createRequire} from 'node:module';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
const [src,web,review]=process.argv.slice(2,5).map(p=>resolve(p));
const {source,webInventory,sha,pin}=await import(pathToFileURL(join(review,'inputs.mjs')));
const base=source(src),inv=webInventory(web);
const original=base.sha256==='a65aaf3c1a03b7e15e2e14ac7092f2194235ae903b382141e3f19d849bbed931';
if(!original)assert.equal(base.sha256,'5f616e9d12c6d5a2fe46bd106fe94762756bbed652a7f3cde575927d0a381ad8');
assert.equal(inv.manifest.sha256,original?'6f2223615d19f01edcb743856b0f5e839c0a575d4c82ff1b991b9e7346570707':'21ca3067338376477ff5ee986e548487e6e620011e3cdf1595ff860c894b91a2');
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
    if(f.name===(original?'assets/index-Di-qE9uI.js':'assets/index-8STH-u3W.js')){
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
assert.equal(state.q,q);assert.deepEqual(state.view,[1280,720]);assert(!state.adaptive&&!state.original&&state.guards.every(Boolean));
const poses=[
 ['meadow'],['right',-1.12],['turn-back'],['left',1.17],['tower-mirror',[-75,34.8,-132],[-96,25,-168.8]],
 ['tower-top',[-89.8,33,-161],[-96,31,-168.8]],['shaft-low',[-94.2,-23.6,-175],[-96,-25.2,-168.8]],
 ['yard',[-62,33,-215],[-58,30.1,-219]],['yard-edge',[-71.5,31,-199],[-60,30,-183]],
 ['below',[-4,-22,-172],[15,-20,-181]],['meadow-end']
];
// The separately verified 62 source and Web have no additional scene pools.
const evidence=original?JSON.parse(read(process.argv[7],'utf8')):null;
if(original)assert.equal(evidence.web,'21ca3067338376477ff5ee986e548487e6e620011e3cdf1595ff860c894b91a2');
const expected=evidence?.modes['Q'+q].cases;
if(original)assert.equal(expected.length,q===1?11:6);
const list=original?expected.map(r=>r.pose):process.argv[7]?JSON.parse(process.argv[7]):q===1?poses.map(([p])=>p):['meadow','tower-mirror','shaft-low','yard','right','meadow-end'];
const check=await page.evaluate(async ({poses,original})=>{
 const {r,scene:s,camera:c,sky,canvas:e,quality:q,grade}=window.__frozen64;
 const gl=r.getContext(),draw=r.renderBufferDirect,begin=c.clone(),steps=e.__p0SealedRead().steps;
 const fail=(ok,k)=>{if(!ok)throw Error(k)};
 const pools=s.children.filter(x=>x.name.startsWith('p0-64/support/'));
 const mats=new Map(pools.map(x=>[x.material,x.material.onBeforeCompile]));
 const src=Array.from(mats.keys()),regular=original?null:Object.getPrototypeOf(src[0]).onBeforeCompile;
 const arrays=pools.flatMap(x=>[x.instanceMatrix,x.geometry.attributes.wsView64,x.geometry.attributes.wsNormal64]);
 const otherArrays=pools.flatMap(x=>[x.geometry.index,x.geometry.attributes.position,x.geometry.attributes.uv,x.geometry.attributes.normal]);
 const bytes=a=>a.reduce((n,x)=>n+x.array.byteLength,0);
 const resource={pools:pools.length,materials:src.length,boxes:pools.reduce((n,x)=>n+x.instanceMatrix.count,0)/2,
  attributes:bytes(arrays),geometry:bytes(otherArrays),maxAttributes:r.capabilities.maxAttributes,glDepth:gl.getParameter(gl.DEPTH_BITS),samples:gl.getParameter(gl.SAMPLES)};
 fail(original?pools.length===0:pools.length>0&&pools.length===src.length*2,'unsupported selection');
 const originals=new Map(),baseVisibility=new Map();
 s.traverse(o=>{baseVisibility.set(o,o.visible);if(!o.isInstancedMesh&&mats.has(o.material))originals.set(o.material,o.geometry)});
 const checkEqual=(x,y,k)=>fail(x.length===y.length&&x.every((v,i)=>Object.is(y[i],v)),k);
 for(const a of pools){
   const g=originals.get(a.material),h=a.geometry;
   checkEqual(g.index.array,h.index.array,'index');
   for(const k of ['position','normal','uv'])checkEqual(g.attributes[k].array,h.attributes[k].array,k);
 }
 const bind=trial=>{for(const [m,fn] of mats){const next=trial?fn:regular;if(m.onBeforeCompile!==next){m.onBeforeCompile=next;m.needsUpdate=true}}};
 const render=()=>{r.info.reset();sky.reflect(r,c,c.position.y>0&&Math.hypot(c.position.x,c.position.z)<163);r.render(s,c);if(q>=2)grade.apply(r,0)};
 const capture=t=>{
  const w=t?.width||e.width,h=t?.height||e.height,bytes=new Uint8Array(w*h*4);
  if(t)r.readRenderTargetPixels(t,0,0,w,h,bytes);else gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,bytes);
  fail(gl.getError()===gl.NO_ERROR,'readPixels');return bytes;
 };
 // Project every source vertex with the actual mirror, expanding screen bounds by
 // two texels. All points behind/intersecting near conservatively cover the image.
 let target,passes,order,uniforms,footprint;
 const project=(cam,g,o)=>{
   const vp=cam.projectionMatrix.clone().multiply(o.modelViewMatrix);
   const p=c.position.clone(),w=target.width,h=target.height,xyz=g.attributes.position;
   let x0=w,x1=0,y0=h,y1=0;
   for(let j=0;j<xyz.count;j++){
     p.fromBufferAttribute(xyz,j).applyMatrix4(vp);
     if(!Number.isFinite(p.x+p.y+p.z)||p.z< -1||p.z>=1){footprint.fill(1);return}
     const x=(p.x+1)*w/2,y=(p.y+1)*h/2;
     x0=Math.min(x0,Math.floor(x)-2);x1=Math.max(x1,Math.ceil(x)+2);
     y0=Math.min(y0,Math.floor(y)-2);y1=Math.max(y1,Math.ceil(y)+2);
   }
   for(let y=Math.max(y0,0);y<Math.min(y1,h);y++)for(let x=Math.max(x0,0);x<Math.min(x1,w);x++)footprint[y*w+x]=1;
 };
 r.renderBufferDirect=function(cam,scene,g,m,o,group){
   const n=r.info.render.calls,t=r.info.render.triangles;
   const z=draw.call(this,cam,scene,g,m,o,group);
   const pass=cam===c?'main':cam===sky.sun.shadow.camera?'shadow':cam===grade.cam?'post':scene===s?'mirror':'post';
   if(pass==='mirror'){target=r.getRenderTarget();footprint??=new Uint8Array(target.width*target.height)}
   const calls=r.info.render.calls-n,tri=r.info.render.triangles-t;
   const a=passes[pass]??={calls:0,tri:0,supportCalls:0,boxes:0};
   a.calls+=calls;a.tri+=tri;
   if(mats.has(m)){
    const inst=o.isInstancedMesh,count=inst?o.count:1;
    fail(!o.receiveShadow&&!o.castShadow&&pass!=='shadow'&&calls===1&&tri===count*12,'target mode '+pass);
    a.supportCalls+=calls;a.boxes+=count;if(!inst&&pass==='mirror')project(cam,g,o);
    for(let i=0;i<count;i++){
      order.push(pass,-m.id,12);
      if(inst){
       for(const b of [o.instanceMatrix,g.attributes.wsView64,g.attributes.wsNormal64])
         for(let j=i*b.itemSize;j<(i+1)*b.itemSize;j++)uniforms.push(b.array[j]);
      }else{
       for(const b of [o.matrixWorld,o.modelViewMatrix,o.normalMatrix])for(const v of b.elements)uniforms.push(Math.fround(v));
      }
    }
   }else order.push(pass,o.id,g.id,m.id,calls,tri);
   return z;
 };
 function shot(trial){
   bind(trial);target=null;passes={};order=[];uniforms=[];footprint=null;
   const snap=arrays.map(x=>x.version);
   c.updateMatrixWorld();const eye=[...c.matrixWorld.elements,...c.projectionMatrix.elements];
   render();
   checkEqual(eye,[...c.matrixWorld.elements,...c.projectionMatrix.elements],'camera moved');
   fail(steps===e.__p0SealedRead().steps,'advanced');
   for(const [o,flag] of baseVisibility)if(mats.has(o.material))fail(flag===o.visible,'mask leaked');
   const stats={calls:r.info.render.calls,tri:r.info.render.triangles,passes,programs:r.info.programs.length,
     changedBytes:arrays.reduce((n,x,i)=>n+(x.version!==snap[i]?x.array.byteLength:0),0)};
   for(const [a,b] of [['calls','calls'],['tri','tri']])fail(Object.values(passes).reduce((n,x)=>n+x[b],0)===stats[a],'unattributed '+a);
   fail(sky.sun.shadow.map.width===(q===1?1024:1536),'shadow size');
   const pixels={main:capture(null),shadow:capture(sky.sun.shadow.map)};
   if(c.position.y>0&&Math.hypot(c.position.x,c.position.z)<163){
      fail(target?.width===(q===1?512:768)&&target?.height===(q===1?320:480),'mirror size');pixels.mirror=capture(target)
   }
   return {stats,order,uniforms,pixels,footprint};
 }
 const digest=async a=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',a)),v=>v.toString(16).padStart(2,'0')).join('');
 function difference(a,b){
   let pixels=0,max=0,l1=0;
   for(let j=0;j<a.length;j+=4){
    let m=0;for(let k=j;k<j+4;k++){let d=Math.abs(a[k]-b[k]);m=Math.max(m,d);l1+=d}
    if(m)pixels++;max=Math.max(max,m);
   }
   return {pixels,max,l1};
 }
 const rows=[];
 try{
  for(const [name,eye,aim] of poses){
   c.copy(begin);
   if(typeof eye==='number')c.rotation.y+=eye;
   else if(Array.isArray(eye)){c.position.set(...eye);c.lookAt(...aim)}
   c.updateMatrixWorld();
   console.log('probe start '+name);
   if(original){
     const x=shot(false);
     rows.push({name,calls:x.stats.calls,tri:x.stats.tri,main:await digest(x.pixels.main),shadow:await digest(x.pixels.shadow),
       passes:Object.fromEntries(Object.entries(x.stats.passes).map(([k,p])=>[k,[p.calls,p.tri]]))});
     continue;
   }
   const a=shot(false),b=shot(false),x=shot(true),y=shot(true);
   for(const other of [a,x,y]){
    checkEqual(b.order,other.order,'sequence '+name);
    checkEqual(b.uniforms,other.uniforms,'uniform bits '+name);
   }
   const px={};
   for(const k in b.pixels){
    const A=a.pixels[k],B=b.pixels[k],X=x.pixels[k],Y=y.pixels[k];
    let stable=0,inside=0;
    const aa=new Uint32Array(A.buffer),bb=new Uint32Array(B.buffer),xx=new Uint32Array(X.buffer),yy=new Uint32Array(Y.buffer);
    for(let i=0;i<aa.length;i++)if(aa[i]===bb[i]&&bb[i]!==xx[i]&&xx[i]===yy[i])stable++;
    if(k==='mirror')for(let i=0;i<aa.length;i++)if(bb[i]!==xx[i]&&b.footprint[i])inside++;
    px[k]={...(k==='mirror'?{inside,footprint:b.footprint.reduce((n,x)=>n+x,0)}:{}),size:B.length/4,colors:new Set(bb).size,base:await digest(B),candidate:await digest(X),
      aa:difference(A,B),ab:difference(B,X),bb:difference(X,Y),stable};
   }
   const row={name,eye:c.position.toArray(),rotation:c.rotation.toArray(),before:b.stats,after:x.stats,repeatBytes:y.stats.changedBytes,
     orderSame:true,matrices:b.uniforms.length/41,floats:b.uniforms.length,px};
   console.log('probe '+JSON.stringify([name,row.before.calls,row.after.calls,row.before.tri,row.matrices,px.main.ab,px.shadow.ab,px.mirror?.ab,px.mirror?.stable,px.mirror?.inside,row.repeatBytes]));
   rows.push(row);
  }
 }finally{r.renderBufferDirect=draw;bind(true);c.copy(begin)}
 return {resource,rows};
},{original,poses:list.map(n=>poses.find(p=>p[0]===n))});
if(original){
 assert.deepEqual(errors,[]);assert.equal(state.hour,'10:21');assert.equal(state.steps,24);assert.equal(state.active,106);
 assert.equal(check.resource.samples,4);assert.equal(check.resource.glDepth,24);assert(state.webgl.includes('SwiftShader'));
 assert.equal(check.rows.length,expected.length);
 for(const [i,v] of check.rows.entries()){
   const e=expected[i];
   assert.equal(v.name,e.pose);assert.equal(v.calls,e.calls[0]);assert.equal(v.tri,e.triangles);
   assert.deepEqual(v.passes,Object.fromEntries(Object.entries(e.passData).map(([k,x])=>[k,[x[0],x[2]]])));
   assert.equal(v.main,e.mainHash,v.name+' main');assert.equal(v.shadow,e.shadowHash,v.name+' shadow');
 }
 const {steps,view,programs,hour,objects}=state;
 write(out,JSON.stringify({q,steps,view,programs,hour,objects,source:base.sha256,web:inv.manifest.sha256,
  comparedTo:evidence.web,assets:seen.size,browser:browser.version(),errors,...check},null,1)+'\n',{flag:'wx'});
}else write(out,JSON.stringify({state,source:base.sha256,web:inv.manifest.sha256,assets:seen.size,browser:browser.version(),errors,...check},null,1)+'\n',{flag:'wx'});
assert.deepEqual(errors,[]);console.log('Done',check.resource);
}finally{await browser.close()}
