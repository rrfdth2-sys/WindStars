// Offline diagnostics only. Adapted from P0-138's public bench.mjs to
// the verified Four private launcher. No player profile or clock edits.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {readFileSync as read,writeFileSync as write} from 'node:fs';
import {join,resolve} from 'node:path';
process.umask(0o077);
const [root,dir,profile,mode='survey',...opts]=process.argv.slice(2);
assert(['survey','visual','tail'].includes(mode)&&process.platform==='linux');
const pkg=resolve(root),width=478,height=237,cx=110,cy=123,viewport={width,height};
const save=(k,v)=>write(join(dir,k+'.json'),JSON.stringify(v)+'\n',{flag:'wx'});
const hash=b=>createHash('sha256').update(b).digest('hex');
const boot=join(pkg,'play.mjs'),stock='c1c06468ed700c272cf44f0e40394842025030c29c1a4ad5dbe8eb8e4fd59e06';
const source=read(boot,'utf8'),app=await import(pathToFileURL(boot));
assert.equal(hash(source.replace(app.expected,stock)),'647b797d0bbc33dfe15cd4480c93fc97de7715c207150233fbe2c34b4179c749');
if(mode==='survey') assert.equal(app.expected,stock);
const args=['--disable-background-networking','--disable-background-timer-throttling','--disable-renderer-backgrounding',
 '--disable-audio-output','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--enable-angle-features=enableParallelCompileAndLink'];
const {chromium}=createRequire(boot)('./runtime/index.js'),launch=chromium.launchPersistentContext;
chromium.launchPersistentContext=async function(...a){
 assert(a[0]===join(profile,'Profile')&&a[1].offline&&a[1].serviceWorkers==='block');
 const ctx=await launch.apply(this,a);
 const initObserver=({url})=>{
  if(location.href!==url||top!==self)return;
  const w=window.__p132Four={input:{down:0,move:0,up:0,key:0,release:0},fresh:localStorage.length===0};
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
 };
 if(mode==='visual'){
   const {watchBuffers}=await import('./buffers.mjs');
   await ctx.addInitScript({content:'('+initObserver.toString()+')('+JSON.stringify({url:app.entry})+');('+watchBuffers.toString()+')();'});
 }else await ctx.addInitScript(initObserver,{url:app.entry});
 return ctx;
};

const {page,ctx,errors,seen,fresh}=await app.openWorld({high:true,test:{directory:profile,browser:process.env.CHROMIUM_BIN,viewport,args}});
chromium.launchPersistentContext=launch;
const metadata={browser:ctx.browser().version(),web:app.expected,launcher:hash(source),size:[width,height],mode};
try{
 assert(fresh&&app.entry===page.url()&&seen.has('liora.glb')&&seen.has('scenery.glb'));
 page.on('console',m=>{if(m.text().startsWith('s43 '))console.log(m.text())});
 const init=await page.evaluate(async()=>{
   const w=window.__p132Four;

   if(w.proto){w.proto.add=w.add;w.ready132()}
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

 metadata.init=init;save('init',metadata);
 console.log('Four high',metadata.browser,metadata.mode,init.sample,init.depth,init.bodies,init.colliders,init.total,init.state.safe,init.state.settings);
 assert(/SwiftShader/i.test(init.gpu)&&init.sample===4&&init.depth===24&&init.dpr===1&&init.offline&&init.fresh&&!init.debug&&init.renderer);
 assert.deepEqual(init.state.size,metadata.size);assert.deepEqual(init.state.settings,[2,true,true,9.1,0,true,false]);
 assert(init.prevented&&!init.routable&&init.switches>=2&&init.cap==='m02.ridge-link.run.end'&&init.vehicles===5&&init.lifts===2);
 assert(init.clips===28&&init.bone===65&&init.total===7784&&init.buffers.every(Boolean)&&init.buffers.length===2&&init.state.safe);
 assert.deepEqual(errors,[]);
 const warm=await page.evaluate(async()=>{
   const c=window.__p132Four.r.domElement;
   for(let i=0;i<18&&c.__p0Warm59?.().state==='active';i++)await new Promise(requestAnimationFrame);
   return c.__p0Warm59?.().state;
 });
 console.log('Four warm',warm);assert.equal(warm,'complete');
 const pick=await page.evaluate(({cx,cy})=>{
   for(const y of [cy,cy-24,cy+18,cy-40,cy-60])
     for(const x of [cx,cx+35,cx+55,cx-25])
       if(x+294<innerWidth&&document.elementFromPoint(x,y)?.id==='world')return {cx:x,cy:y};
   throw Error('no canvas pointer origin');
 },{cx,cy});

 const drive=await import('./'+mode+'.mjs');
 await drive.run({ctx,page,...pick,width,height,save,metadata,opts,dir});
 const end=await page.evaluate(()=>{
   const w=window.__p132Four,gl=w.r.getContext();
   return {state:w.read(),lost:gl.isContextLost(),error:gl.getError()};
 });
 assert(!end.lost&&!end.error);assert.deepEqual(errors,[]);
 const span=await page.evaluate(()=>window.__p132Four.r.domElement.__p0Frames55());
 save('span',span);save('end',{...metadata,end,errors,seen:seen.size,warm});
 console.log('Four complete',mode,JSON.stringify(end.state.input),span.length);
}finally{await ctx.close()}
