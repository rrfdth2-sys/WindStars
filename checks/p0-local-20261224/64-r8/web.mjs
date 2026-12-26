// R8-62 vs R8-64. Offline production launch. The distributed launcher serves the original
// manifest. No injection into the game, WebGL, input handlers or clocks.
import {strict as assert} from 'node:assert';
import {join,resolve} from 'node:path';
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
process.umask(0o077);
const [a,b,output]=process.argv.slice(2).map(p=>resolve(p));
assert.equal(process.argv.length,5,'node web.mjs BUNDLE62 BUNDLE64 NEW_WEB_DIR');
const web={A:'6f2223615d19f01edcb743856b0f5e839c0a575d4c82ff1b991b9e7346570707',
 B:'21ca3067338376477ff5ee986e548487e6e620011e3cdf1595ff860c894b91a2'};
const sha=x=>createHash('sha256').update(x).digest('hex');
const trials=['A1','B1'],viewport={width:1280,height:720};
mkdirSync(output);
for(const trial of trials){
 const variant=trial[0],name=join(variant==='A'?a:b,'play.mjs'),directory=join(output,trial);
 const {openWorld,entry,expected}=await import(pathToFileURL(name));assert.equal(expected,web[variant]);
 mkdirSync(directory);
 const test={directory,viewport,browser:process.env.CHROMIUM_BIN||'/usr/bin/chromium',
   args:['--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader',
     '--disable-audio-output','--disable-background-timer-throttling','--disable-renderer-backgrounding']};
 const proof={trial,entry,expected,launcher:sha(readFileSync(name)),viewport,status:'HOLD'};
 console.log('launch',trial);
 const {fresh,page,ctx,errors,seen}=await openWorld({high:true,test});
 try{
   assert(fresh&&page.url()===entry);assert.deepEqual(errors,[]);
   proof.browser=ctx.browser()?.version();
   await page.evaluate(()=>{
     document.querySelector('#settings').click();
     for(const id of ['adaptive','flow']){
       const ctrl=document.getElementById(id);if(ctrl.checked)ctrl.click();
     }
     const sun=document.getElementById('sun');sun.value='10.35';sun.dispatchEvent(new Event('input'));
     document.querySelector('#close').click();
   });
   await page.waitForFunction(()=>{
     const e=document.querySelector('#world'),s=e?.__p0SealedRead?.(),o=e?.c03ReadOnly;
     return s?.steps>=72&&o?.grounded&&o.anim==='idle'&&o.renderer.calls>0&&e.width===1280&&e.height===720;
   });
   const start=proof.start=await page.evaluate(()=>{
     const e=document.getElementById('world'),s=e.__p0SealedRead(),g=e.__p0Guard53(),o=e.c03ReadOnly;
     const fleet=JSON.parse(e.dataset.m02Unified),forge=JSON.parse(e.dataset.m02RecoveredForge),yard=JSON.parse(e.dataset.m02UnifiedYard);
     const save=JSON.parse(localStorage.getItem('windstars.u01-g-m02-unified-copy-v2.windstars.save.2'));
     const gl=e.getContext('webgl2'),ext=gl.getExtension('WEBGL_debug_renderer_info');
     return {steps:s.steps,active:s.active,total:s.total,guard:g.owned,vehicles:g.vehicles,lifts:g.lifts,bodies:g.bodies,
       fallback:s.fallback,buffers:s.buffers,retirement:s.retirement,services:fleet.owners.length,
       dock:e.__p0DockSweepRead?.()??null,query:typeof e.__p0Query56==='function',
       receiver:yard.receiver.closed&&yard.receiver.bufferSolid&&!yard.routeGrant,hidden:document.querySelector('#m02-unified-yard-controls').hidden,
       parts:forge.parts,regions:forge.regions,endBuffers:forge.endBuffers,routable:forge.routable,
       bones:o.bones,clips:o.clips.length,ready:document.body.dataset.ready,ground:o.grounded,region:save.position.region,
       layer:save.position.layer,quality:document.querySelector('#quality').selectedIndex,saved:save.prefs.quality,schema:save.saveSchemaVersion,
       adaptive:document.querySelector('#adaptive').checked,flow:document.querySelector('#flow').checked,
       webgl:gl.getParameter(ext?ext.UNMASKED_RENDERER_WEBGL:gl.RENDERER),canvas:[e.width,e.height],dpr:devicePixelRatio,
       offline:!navigator.onLine&&!navigator.serviceWorker?.controller,oldAbsent:localStorage.getItem('windstars.save.2')===null};
   });
   console.log(trial,'steps',start.steps,'dock',start.dock?.initial??0);
   assert(start.ground&&start.ready==='1'&&start.region==='windstars.base.site.meadow'&&start.layer==='L0'&&start.schema===2);
   assert(start.quality===2&&start.saved===2&&!start.adaptive&&!start.flow&&start.oldAbsent&&start.offline&&start.dpr===1);
   assert(start.active===106&&start.total===7784&&start.guard===7784&&start.retirement&&start.buffers.length===2&&start.buffers.every(Boolean));
   assert(!start.fallback&&start.query&&start.vehicles===5&&start.lifts===2&&start.services===3&&start.receiver&&start.hidden);
   assert(!start.routable&&start.parts===52211&&start.regions===10&&start.endBuffers===2&&start.bones===65&&start.clips===28);
   assert(start.bodies===1414);assert(start.dock);
   assert(start.dock.initial===1182&&start.dock.leaves===1182);
   assert(['liora.glb','scenery.glb','index.html'].every(k=>seen.has(k))&&[...seen].some(k=>k.includes('p0-terrain59')));
   const data=proof.data=await page.evaluate(async()=>{
     const e=document.getElementById('world'),next=()=>new Promise(done=>requestAnimationFrame(done));
     const key=(code,on)=>window.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code,bubbles:true,cancelable:true}));
     const tap=code=>{key(code,true);key(code,false)};
     const state=()=>{
       const s=e.__p0SealedRead(),z=e.__p0SolverRead(),o=e.c03ReadOnly,g=e.__p0Guard53();
       return {step:s.steps,bypass:z.bypass,active:s.active,masked:z.masked,buffers:s.buffers,
         fallback:s.fallback,reason:g.reason,animation:o.anim,action:o.action,ground:o.grounded,p:[...o.p],
         dock:e.__p0DockSweepRead?.()??null};
     };
     await next();
     while(state().step<108)await next();
     let last=e.__p0Frames55().at(-1).serial;
     const capture=async(label,frames)=>{
       const start=state(),rows=[];
       for(let i=0;i<frames;i++){
         await next();const more=e.__p0Frames55(last);
         if(more.length!==1)throw Error('frame gap '+more.length);
         const sample=more[0];last=sample.serial;
         rows.push({sample,after:state()});
       }
       return {label,start,rows};
     };
     const idle=await capture('idle',10);tap('KeyQ');
     const dash=await capture('dash',12);tap('KeyR');
     const toggle=await capture('toggle',1);
     key('Space',true);key('KeyW',true);
     let flight;try{flight=await capture('flight',6)}finally{key('KeyW',false);key('Space',false)}
     const tail=await capture('release',1);
     return {phases:[idle,dash,toggle,flight,tail],oldAbsent:localStorage.getItem('windstars.save.2')===null,
       canvas:[e.width,e.height],high:document.querySelector('#quality').selectedIndex===2&&!document.querySelector('#adaptive').checked};
   });
   assert(data.oldAbsent&&data.high);assert.deepEqual(data.canvas,[1280,720]);
   for(const {label,start:s,rows} of data.phases){
     let prev=s;
     for(const {sample:f,after:o} of rows){
       assert(f.ownerSteps===o.step&&o.step-prev.step===f.steps&&f.steps===f.fixed&&f.solverCalls===f.steps);
       assert(f.raf>0&&f.draw>0&&f.tri>0&&f.sim>0&&f.rapier>0&&f.reads>0);
       assert(f.pins&&!f.fallback&&f.active<7784&&!o.reason&&o.bypass===0&&o.buffers.length===2&&o.buffers.every(Boolean));
       assert(o.dock.remaining===1182&&o.dock.leaves===1182&&o.dock.reused>prev.dock.reused);
       prev=o;
     }
     const distance=Math.hypot(prev.p[0]-s.p[0],prev.p[2]-s.p[2]),rise=prev.p[1]-s.p[1];
     const any=fn=>rows.some(x=>fn(x.after));
     if(label==='idle')assert(distance<.04&&prev.ground&&prev.active===106);
     if(label==='dash')assert(distance>.6&&any(x=>x.action==='lunge'||x.animation==='lunge'));
     if(label==='flight')assert(distance>.6&&rise>.6&&any(x=>!x.ground&&x.animation==='flight'));
     console.log(trial,label,rows.length,prev.step-s.step,'steps',Math.max(...rows.map(x=>x.sample.active)),'active',rows.map(x=>x.sample.draw).join('/'));
   }
   assert.deepEqual(errors,[]);proof.assets=seen.size;proof.errors=errors;proof.status='PASS';
 }finally{
   await ctx.close();
   writeFileSync(join(directory,'private.json'),JSON.stringify(proof)+'\n',{flag:'wx'});
 }
}
