// Drive the supplied high-quality launcher. Use only fresh isolated profiles.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {readFileSync as read,writeFileSync as write,mkdirSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {freemem} from 'node:os';
process.umask(0o077);
const [root,dir,tmp,task='census',size='1912x948',...opts]=process.argv.slice(2);
const separate=task==='rxblock',rx=task==='rxclock'||separate,mode=rx?'clock':task,pkg=resolve(root);
const profile=rx?join(dir,'isolated'):tmp;
assert(['clock','census','pixels'].includes(mode));
let watcher,stopped=false;
const free=()=>Math.floor(freemem()/1048576);
let minimum=free();
if(rx){
 assert.equal(process.platform,'win32','RX 7700S checks run on Windows only');
 assert(tmp==='-'&&size==='1912x948'&&minimum>=6144);
 assert(opts.length===2&&opts[0].length<=64);
 if(separate){
   assert(/^(A+|B+)$/.test(opts[0])&&opts[0].length>=4&&opts[1]==='still,sweep,walk');
   opts.push('48','isolated');
 }else{
   assert(/^(AB|BA)+$/.test(opts[0])&&opts[0].includes('B'));
   assert(opts[1].split(',').every(k=>['still','sweep','walk'].includes(k)));
 }
}
const [width,height]=size.split('x').map(Number),viewport={width,height},cx=Math.round(width*.47),cy=Math.round(height*.52);
const save=(k,v)=>write(join(dir,k+'.json'),JSON.stringify(v)+'\n',{flag:'wx'});
const hash=b=>createHash('sha256').update(b).digest('hex');
const boot=join(pkg,'play.mjs'),stock='84b734187b5d1213b64965e5cae3a1ad08b603a232fc51af2a4362e9a13f90cb';
const source=read(boot,'utf8');
if(rx){
 const report=separate&&opts[0][0]==='A'?'off.json':'on.json';
 const check=JSON.parse(read(new URL(report,import.meta.url),'utf8'));
 assert.equal(hash(source),check.launcher);
 assert.equal(hash(read(new URL('candidate.patch',import.meta.url))),check.patch);
 mkdirSync(dir,{recursive:false});
}
const app=await import(pathToFileURL(boot));
assert.equal(hash(source.replace(app.expected,stock)),'98e68d631bb61b172671c55c1fa945e51b446c9d84f1d6cc6c45906b2b49be94');
if(mode==='census')assert.equal(app.expected,stock);
const args=rx?['--start-maximized','--disable-background-networking']:['--disable-background-networking','--disable-background-timer-throttling','--disable-renderer-backgrounding',
 '--disable-audio-output','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--enable-angle-features=enableParallelCompileAndLink'];
const {chromium}=createRequire(boot)('./runtime/index.js'),launch=chromium.launchPersistentContext;
chromium.launchPersistentContext=async function(...a){
 if(rx){
   assert(a[0]===join(profile,'Profile')&&a[1].offline&&a[1].serviceWorkers==='block');
   // Retain the fresh directory and fixed viewport. Use normal desktop
   // sandboxing and a visible window on the launcher-selected browser.
   a[1].headless=false;a[1].chromiumSandbox=true;
 }
 const ctx=await launch.apply(this,a);
 if(rx){
   watcher=setInterval(()=>{
     minimum=Math.min(minimum,free());
     if(minimum<4096&&!stopped){
       stopped=true;console.error('Stopping below 4 GiB available memory');
       ctx.close().catch(()=>{});
     }
   },1000);
   watcher.unref();
 }
 await ctx.addInitScript(({mode,url})=>{
  if(location.href!==url||top!==self)return;
  const w=window.__draw129={input:{down:0,move:0,up:0,key:0,release:0},fresh:localStorage.length===0};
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
    if(mode==='census'&&o.isScene&&!w.proto){
     const p=w.proto=Object.getPrototypeOf(Object.getPrototypeOf(o)),add=w.add=p.add;
     w.sites=new WeakMap();
     p.add=function(...args){
      if(args.length===1&&args[0]?.isMesh){
       const frames=String(new Error().stack).split('\n').map(x=>x.match(/assets\/([^:/]+\.js):(\d+):(\d+)/)).filter(x=>x&&!x[1].startsWith('three-'));
       if(frames.length)w.sites.set(args[0],frames.slice(0,4).map(a=>a.slice(1).join(':')));
      }
      return add.apply(this,args);
     };
    }
  });
 },{mode,url:app.entry});
 return ctx;
};
const {page,ctx,errors,seen,fresh}=await app.openWorld({high:true,test:{directory:profile,browser:rx?undefined:process.env.CHROMIUM_BIN,viewport,args}});
chromium.launchPersistentContext=launch;
const metadata={browser:ctx.browser().version(),web:app.expected,launcher:hash(source),size:[width,height],mode,...(rx?{device:'RX7700S',visible:true,sandbox:true,platform:process.platform}:{})};
try{
 assert(fresh&&app.entry===page.url()&&seen.has('liora.glb')&&seen.has('scenery.glb'));
 page.on('console',m=>{if(m.text().startsWith('129 '))console.log(m.text())});
 const init=await page.evaluate(async()=>{
   const w=window.__draw129;
   if(w.proto)w.proto.add=w.add;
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
     return {f:Object.fromEntries('serial draw tri steps solverCalls ownerSteps active pins fallback frame render sim fixed raf programs colliders'.split(' ').map(k=>[k,a[k]])),
       at:[...p.p],ground:p.grounded,input:{...w.input},size:[c.width,c.height],settings:wat,
       safe:s.buffers.length===2&&s.buffers.every(Boolean)&&s.total===7784&&g.vehicles===5&&g.lifts===2&&!s.fallback&&!g.fallbacks&&
         y.receiver.closed&&!y.receiver.authority&&y.receiver.bufferSolid&&y.receiver.bufferEnabled};
   };
   return {offline:!navigator.onLine,world:$('name').textContent,fresh:w.fresh,debug:!!window.debug,bodies:p.bodies,colliders:p.colliders,
    gpu:gl.getParameter(ext?ext.UNMASKED_RENDERER_WEBGL:gl.RENDERER),sample:gl.getParameter(gl.SAMPLES),depth:gl.getParameter(gl.DEPTH_BITS),
    bone:p.bones,clips:p.clips.length,active:s.active,total:s.total,buffers:s.buffers,vehicles:g.vehicles,lifts:g.lifts,prevented:t.noPublicRouting,
    cap:t.closedPort,routable:f.routable,switches:f.endBuffers,layer:$('en').textContent,dpr:devicePixelRatio,renderer:!!r,state:w.read()};
 });
 if(rx){
   assert(/RX\s*7700S/i.test(init.gpu)&&/D3D11|Direct3D11/i.test(init.gpu)&&!/swiftshader|llvmpipe|software|warp/i.test(init.gpu));
   assert(init.sample===4&&init.depth===24&&!stopped);
 }
 metadata.init=init;save('init',metadata);console.log('129 spawn',JSON.stringify(metadata));
 assert(init.offline&&init.fresh&&!init.debug&&init.state.ground&&init.renderer&&init.dpr===1);
 assert.deepEqual(init.state.size,metadata.size);assert.deepEqual(init.state.settings.slice(0,5),[2,true,true,9.1,0]);
 assert(init.clips===28&&init.bone===65&&init.total===7784&&init.buffers.every(Boolean)&&init.buffers.length===2);
 assert(init.prevented&&!init.routable&&init.switches>=2&&init.cap==='m02.ridge-link.run.end'&&init.vehicles===5&&init.lifts===2);
 assert(Math.hypot(init.state.at[0],init.state.at[2]-115)<.25&&init.layer.includes('L0')&&init.state.safe);
 const drive=await import('./'+mode+'.mjs');
 await drive.run({ctx,page,cx,cy,width,height,save,metadata,opts});
 const end=await page.evaluate(()=>{
   const w=window.__draw129,gl=w.r.getContext();
   return {state:w.read(),lost:gl.isContextLost(),error:gl.getError()};
 });
 console.log('129 complete',mode,JSON.stringify(end.state.input));assert(!end.lost&&!end.error);assert.deepEqual(errors,[]);
 if(rx){assert(!stopped&&minimum>=4096);metadata.minimumAvailableMiB=minimum}
 save('end',{...metadata,end,errors,seen:seen.size});
}finally{clearInterval(watcher);await ctx.close()}
