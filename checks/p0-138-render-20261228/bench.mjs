// Drive the supplied high-quality launcher. Use only fresh isolated profiles.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {readFileSync as read,writeFileSync as write,mkdirSync} from 'node:fs';
import {freemem} from 'node:os';
import {join,resolve} from 'node:path';
process.umask(0o077);
const [root,dir,tmp,task='track',size='478x237',...opts]=process.argv.slice(2);
const rx=task==='rx',mode=rx?'track':task,pkg=resolve(root),profile=rx?join(dir,'isolated'):tmp;
let watcher,low=false;
if(rx){
 assert.equal(process.platform,'win32','RX 7700S requires Windows, no software fallback');
 assert(tmp==='-'&&size==='1912x948'&&opts.length===1&&opts[0]==='phases');
 assert(freemem()>=6*1024**3,'Less than 6 GiB available before startup');
 mkdirSync(dir,{recursive:false});
}
assert(['track'].includes(mode));
assert(rx||size==='478x237');
const [width,height]=size.split('x').map(Number),viewport={width,height},cx=width===478?110:Math.round(width*.47),cy=Math.round(height*.52);
const save=(k,v)=>write(join(dir,k+'.json'),JSON.stringify(v)+'\n',{flag:'wx'});
const hash=b=>createHash('sha256').update(b).digest('hex');
const boot=join(pkg,'play.mjs'),stock='84b734187b5d1213b64965e5cae3a1ad08b603a232fc51af2a4362e9a13f90cb';
const source=read(boot,'utf8');
const app=await import(pathToFileURL(boot));
assert.equal(hash(source),'98e68d631bb61b172671c55c1fa945e51b446c9d84f1d6cc6c45906b2b49be94');
assert.equal(app.expected,stock);
const args=rx?['--start-maximized','--disable-background-networking']:['--disable-background-networking','--disable-background-timer-throttling','--disable-renderer-backgrounding',
 '--disable-audio-output','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--enable-angle-features=enableParallelCompileAndLink'];
const {chromium}=createRequire(boot)('./runtime/index.js'),launch=chromium.launchPersistentContext;
chromium.launchPersistentContext=async function(...a){
 if(rx){
    assert(a[0]===join(profile,'Profile')&&a[1].offline&&a[1].serviceWorkers==='block');
    a[1].headless=false;a[1].chromiumSandbox=true;
 }
 const ctx=await launch.apply(this,a);
 if(rx){
    watcher=setInterval(()=>{
      if(!low&&freemem()<4*1024**3){low=true;console.error('Below 4 GiB available');void ctx.close().catch(()=>{})}
    },1000);watcher.unref();
 }
 await ctx.addInitScript(({url})=>{
  if(location.href!==url||top!==self)return;
  const w=window.__probe138={input:{down:0,move:0,up:0,key:0,release:0},fresh:localStorage.length===0};
  for(const [name,key] of Object.entries({pointerdown:'down',pointermove:'move',pointerup:'up',keydown:'key',keyup:'release'})){
   document.addEventListener(name,e=>{
    if(!e.isTrusted)return;
    if(name.startsWith('pointer')?(e.target?.id!=='world'||name==='pointermove'&&e.buttons!==2):e.code!=='KeyW')return;
    w.input[key]++;
    if(name==='pointerdown')w.pid=e.pointerId;
   },true);
  }
  const ui=window.__THREE_DEVTOOLS__=new EventTarget();
  ui.addEventListener('observe',event=>{
    const o=event.detail;
    if(o.isWebGLRenderer&&o.domElement.id==='world')w.r=o;

  });
 }, {url:app.entry});
 return ctx;
};
const {page,ctx,errors,seen,fresh}=await app.openWorld({high:true,test:{directory:profile,browser:rx?undefined:process.env.CHROMIUM_BIN,viewport,args}});
chromium.launchPersistentContext=launch;
const metadata={browser:ctx.browser().version(),web:app.expected,launcher:hash(source),size:[width,height],mode};
try{
 assert(fresh&&app.entry===page.url()&&seen.has('liora.glb')&&seen.has('scenery.glb'));
 page.on('console',m=>{if(m.text().startsWith('138 '))console.log(m.text())});
 const init=await page.evaluate(async()=>{
   const w=window.__probe138;

   const $=id=>document.getElementById(id),next=()=>new Promise(requestAnimationFrame);
   $('settings').click();
   if(!document.querySelector('dialog').open||$('quality').selectedIndex!==2)throw Error('high menu');
   for(const key of ['adaptive','flow'])if($(key).checked)$(key).click();
   $('sun').value='9.10';$('sun').dispatchEvent(new Event('input',{bubbles:true}));
   $('weather').selectedIndex=0;$('weather').dispatchEvent(new Event('change',{bubbles:true}));
   $('close').click();
   await next();await next();
   const r=w.r,c=$('world'),gl=c.getContext('webgl2'),ext=gl.getExtension('WEBGL_debug_renderer_info');
   const p=c.c03ReadOnly,s=c.__p0SealedRead(),g=c.__p0Guard53(),t=JSON.parse(c.dataset.m02TideShaft),f=JSON.parse(c.dataset.m02RecoveredForge);
   w.read=()=>{
     const a=c.__p0Frames55().at(-1),p=c.c03ReadOnly,s=c.__p0SealedRead(),g=c.__p0Guard53(),y=JSON.parse(c.dataset.m02UnifiedYard);
     const wat=[$('quality').selectedIndex,!$('adaptive').checked,!$('flow').checked,+$('sun').value,$('weather').selectedIndex,$('shake').checked,$('blur').checked];
     return {f:Object.fromEntries('serial draw tri steps solverCalls ownerSteps active pins fallback frame render sim fixed raf programs colliders cameraHeld cameraMoves queryStepCalls'.split(' ').map(k=>[k,a[k]])),
       at:[...p.p],ground:p.grounded,input:{...w.input},size:[c.width,c.height],settings:wat,
       safe:s.buffers.length===2&&s.buffers.every(Boolean)&&s.total===7784&&g.vehicles===5&&g.lifts===2&&!s.fallback&&!g.fallbacks&&
         y.receiver.closed&&!y.receiver.authority&&y.receiver.bufferSolid&&y.receiver.bufferEnabled};
   };
   return {offline:!navigator.onLine,world:$('name').textContent,fresh:w.fresh,debug:!!window.debug,bodies:p.bodies,colliders:p.colliders,
    gpuTimer:gl.getSupportedExtensions().includes("EXT_disjoint_timer_query_webgl2"),gpu:gl.getParameter(ext?ext.UNMASKED_RENDERER_WEBGL:gl.RENDERER),sample:gl.getParameter(gl.SAMPLES),depth:gl.getParameter(gl.DEPTH_BITS),
    bone:p.bones,clips:p.clips.length,active:s.active,total:s.total,buffers:s.buffers,vehicles:g.vehicles,lifts:g.lifts,prevented:t.noPublicRouting,
    cap:t.closedPort,routable:f.routable,switches:f.endBuffers,layer:$('en').textContent,dpr:devicePixelRatio,renderer:!!r,state:w.read()};
 });
 metadata.init=init;save('init',metadata);console.log('138 spawn',JSON.stringify(metadata));
 assert(init.sample===4&&init.depth===24);
 if(rx){
   assert(/RX\s*7700S/i.test(init.gpu)&&/D3D11|Direct3D11/i.test(init.gpu)&&!/SwiftShader|WARP|software/i.test(init.gpu));
   assert.deepEqual(init.state.settings,[2,true,true,9.1,0,true,false]);
 }else assert(/SwiftShader/i.test(init.gpu));
 assert(init.offline&&init.fresh&&!init.debug&&init.state.ground&&init.renderer&&init.dpr===1);
 assert.deepEqual(init.state.size,metadata.size);assert.deepEqual(init.state.settings.slice(0,5),[2,true,true,9.1,0]);
 assert(init.clips===28&&init.bone===65&&init.total===7784&&init.buffers.every(Boolean)&&init.buffers.length===2);
 assert(init.prevented&&!init.routable&&init.switches>=2&&init.cap==='m02.ridge-link.run.end'&&init.vehicles===5&&init.lifts===2);
 assert(init.state.at.every(Number.isFinite)&&init.layer.includes('L0')&&init.state.safe);
 assert.deepEqual(errors,[]);
 const drive=await import('./'+mode+'.mjs');
 const pick=await page.evaluate(({cx,cy})=>{
   for(const y of [cy,cy-24,cy+18,cy-40,cy-60])
     for(const x of [cx,cx+35,cx+55,cx-25])
       if(x+294<innerWidth&&document.elementFromPoint(x,y)?.id==='world')return {cx:x,cy:y};
   throw Error('no canvas pointer origin');
 },{cx,cy});
 save('origin',pick);
 await drive.run({ctx,page,...pick,width,height,save,metadata,opts,dir});
 const end=await page.evaluate(()=>{
   const w=window.__probe138,gl=w.r.getContext();
   return {state:w.read(),lost:gl.isContextLost(),error:gl.getError()};
 });
 console.log('138 complete',mode,JSON.stringify(end.state.input));assert(!end.lost&&!end.error);assert.deepEqual(errors,[]);
 assert(!low);save('end',{...metadata,end,errors,seen:seen.size});
}finally{if(watcher)clearInterval(watcher);await ctx.close()}
if(rx)save('native-closed',{ok:true});
