// Offline R8-96 high-quality entry, fresh profile, synthetic legacy records only.
import {createRequire} from 'node:module';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {readFileSync as read,writeFileSync as write,mkdirSync} from 'node:fs';
import {resolve,join} from 'node:path';
import assert from 'node:assert/strict';
process.umask(0o077);
const [root,variant,id]=process.argv.slice(2),dir=resolve(root,id),pkg=resolve(root,variant);
const hash=b=>createHash('sha256').update(b).digest('hex');
const identity=JSON.parse(read(resolve(root,variant==='after'?'after-identity.json':'identity.json')));
const boot=join(pkg,'play.mjs'),host=await import(pathToFileURL(boot));
assert.equal(host.expected,variant==='stock'?identity.web:identity[variant]);
assert.equal(hash(read(boot)),identity[variant+'Launcher']);
const testSeed=JSON.stringify({worldId:'windstars',saveSchemaVersion:2,unlocked:['windstars.base.site.meadow'],
 stars:[],quests:[],visits:[],items:[],enabled:[],position:null,clock:{hour:9.1,elapsed:0,seed:73491,mode:0,wet:0,snow:0,flow:true},
 prefs:{quality:2,adaptive:false,volume:.42,fps:0,shake:true,blur:false,flash:false}});
const k='windstars.save.2',legacy=[[k,testSeed],['wind-stars-v1','{"open":[0],"found":[]}'],['windstars.backup.pre2','{"open":[0],"found":[]}'],['windstars.backup.import',testSeed],
 ...['windstars.u01-g-copy-v2.','windstars.u01-g-ridge-link-copy-v2.','windstars.m02-coach47.windstars.u01-g-m02-unified-copy-v2.','windstars.u01-g-jade-mirror-copy-v2.'].map(p=>[p+k,testSeed])];
const {chromium}=createRequire(boot)('./runtime/index.js'),launch=chromium.launchPersistentContext;
chromium.launchPersistentContext=async function(...a){
 const ctx=await launch.apply(this,a);
 await ctx.addInitScript(({url,legacy})=>{
  if(location.href!==url||top!==self)return;
  if(localStorage.length)throw Error("Expected fresh temporary profile");
  for(const [k,v] of legacy)localStorage.setItem(k,v);
  document.addEventListener('pointerdown',e=>{if(e.target?.id==='world'&&e.isTrusted)window.__grassPointer=e.pointerId},true);
 },{url:host.entry,legacy});
 return ctx;
};
const viewport={width:480,height:300};
const args=['--disable-background-networking','--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-audio-output',
 '--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--enable-angle-features=enableParallelCompileAndLink'];
const out=(name,obj)=>write(join(dir,name+'.json'),JSON.stringify(obj,null,2)+'\n',{flag:'wx'});
mkdirSync(dir);
const {page,ctx,errors,seen,fresh}=await host.openWorld({high:true,test:{directory:dir,browser:process.env.CHROMIUM_BIN,viewport,args}});
chromium.launchPersistentContext=launch;
try{
 assert(fresh&&host.entry===page.url()&&seen.has('scenery.glb')&&seen.has('liora.glb'));
 page.on('console',m=>{if(m.text().startsWith('104 '))console.log(m.text())});
 const init=await page.evaluate(async ({legacy,variant})=>{
  for(let n=0;n<(variant==="after"?1:4);n++)await new Promise(requestAnimationFrame);
  const c=document.querySelector('#world'),gl=c.getContext('webgl2'),ext=gl.getExtension('WEBGL_debug_renderer_info');
  const p=c.c03ReadOnly,s=c.__p0SealedRead(),g=c.__p0Guard53(),t=JSON.parse(c.dataset.m02TideShaft),f=JSON.parse(c.dataset.m02RecoveredForge);
  return {offline:!navigator.onLine,world:document.querySelector('#name').textContent,avatar:p.p,ground:p.grounded,bodies:p.bodies,
   colliders:p.colliders,gpu:gl.getParameter(ext?ext.UNMASKED_RENDERER_WEBGL:gl.RENDERER),size:[c.width,c.height],quality:document.querySelector('#quality').selectedIndex,
   adaptive:document.querySelector('#adaptive').checked,bones:p.bones,clips:p.clips.length,old:legacy.filter(([k,v])=>localStorage.getItem(k)===v).length,
   counter:s.steps,active:s.active,total:s.total,buffers:s.buffers,vehicles:g.vehicles,lifts:g.lifts,prevented:t.noPublicRouting,cap:t.closedPort,
   routable:f.routable,switches:f.endBuffers,layer:document.querySelector('#en').textContent,probe:!!window.__p104,debug:!!window.debug};
 },{legacy,variant});
 console.log('104 spawn',JSON.stringify(init));out('spawn',init);
 assert(init.offline&&!init.debug&&init.ground&&init.old===8&&init.quality===2&&!init.adaptive&&init.probe===(variant!=='stock'));
 assert(init.clips===28&&init.bones===65&&init.total===7784&&init.buffers.every(Boolean)&&init.buffers.length===2);
 assert(init.prevented&&!init.routable&&init.switches>=2&&init.cap==='m02.ridge-link.run.end'&&init.vehicles===5&&init.lifts===2);
 assert(Math.hypot(init.avatar[0],init.avatar[2]-115)<.25&&init.layer.includes('L0'));
 await page.mouse.move(203,174);await page.mouse.down({button:'right'});
 const data=await page.evaluate(async({legacy,variant})=>{
  const c=document.querySelector('#world'),p=window.__p104,plan=[['idle',8],['walk',12],['turn',8],['stop',8]],rows=[],shots=[];
  const next=()=>new Promise(requestAnimationFrame),key=(code,on)=>window.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code,bubbles:true,cancelable:true}));
  const pid=window.__grassPointer;
  if(!Number.isInteger(pid)||!c.hasPointerCapture(pid))throw Error('Missing canvas pointer capture');
  const pointer=(x,y)=>c.dispatchEvent(new PointerEvent('pointermove',{pointerId:pid,pointerType:'mouse',buttons:2,bubbles:true,clientX:x,clientY:y}));
  await next();
  // Reach the same unmodified fixed-step count as profile1 by waiting on real frames.
  if(variant==='after')while(c.__p0SealedRead().steps<84)await next();
  const start=c.__p0Frames55().at(-1),p0=c.c03ReadOnly.p;
  if(p)p.on=true;
  for(const [label,n] of plan){
   if(p)p.flag=label;
   if(label==='walk')key('KeyW',true);
   if(label==='turn')key('KeyW',false);
   for(let j=0;j<n;j++){
    if(label==='turn')pointer(203+26*(j+1),174+2*(j+1));
    await next();
    const f=c.__p0Frames55().at(-1),s=c.__p0SealedRead(),g=c.__p0Guard53(),r=c.c03ReadOnly;
    const y=JSON.parse(c.dataset.m02UnifiedYard);
    rows.push({label,frame:f,readbackPose:y.dock.player,readbackStatus:y.status,pose:r.p,anim:r.anim,ground:r.grounded,old:legacy.filter(([k,v])=>localStorage.getItem(k)===v).length,
      yardHidden:document.querySelector('#m02-unified-yard-controls').hidden,receiver:y.receiver.closed&&!y.receiver.authority&&y.receiver.bufferSolid&&y.receiver.bufferEnabled,
      guard:s.buffers.length===2&&s.buffers.every(Boolean)&&s.total===7784&&g.vehicles===5&&g.lifts===2&&!s.fallback&&!g.fallbacks,
      quality:document.querySelector('#quality').selectedIndex,scale:[c.width,c.height],alive:!c.getContext('webgl2').isContextLost()});
    if(j===n-1){
     shots.push([label,c.toDataURL('image/png').split(',')[1]]);
     console.log('104 '+label+' '+JSON.stringify([f.serial,f.steps,f.sim,r.p,r.anim]));
    }
   }
  }
  if(p)p.on=false;
  let extras;
  if(variant==='after'){
   const layers=p.reportLayers(),origin=c.c03ReadOnly.p,poses=[];
   key("ControlLeft",true);key('KeyW',true);
   for(let j=0;j<8;j++){
    await next();const r=c.c03ReadOnly,f=c.__p0Frames55().at(-1),s=c.__p0SealedRead();
    poses.push({anim:r.anim,p:r.p,ground:r.grounded,steps:f.steps,solves:f.solverCalls,
       pins:f.pins,active:s.active,fallback:s.fallback,quality:document.querySelector('#quality').selectedIndex});
   }
   key("KeyW",false);key("ControlLeft",false);
   extras={layers,origin,poses,old:legacy.filter(([k,v])=>localStorage.getItem(k)===v).length};
  }
  return {extras,startSerial:start.serial,startSteps:start.ownerSteps,p0,rows,shots,steps:p?.steps,frames:p?.frames,plan,variant};
 },{legacy,variant});
 await page.mouse.up({button:'right'});
 const images=data.shots.map(([pose,png])=>{const b=Buffer.from(png,'base64');write(join(dir,pose+'.png'),b);return [pose,hash(b)]});
 delete data.shots;
 const report={browser:ctx.browser().version(),entry:host.entry,digest:host.expected,oldHash:hash(JSON.stringify(legacy)),viewport,errors,init,...data,images};
 out('record',report);
 assert.equal(errors.length,0);
 for(const [n,r] of data.rows.entries()){
   assert(r.old===8&&r.guard&&r.receiver&&r.yardHidden&&r.alive&&r.quality===2&&r.ground);
   assert(r.frame.serial===data.startSerial+n+1&&r.frame.fixed===r.frame.solverCalls&&r.frame.steps===r.frame.fixed&&r.frame.pins);
 }
 const solved=data.rows.reduce((s,r)=>s+r.frame.solverCalls,0);
 assert.equal(solved,data.rows.at(-1).frame.ownerSteps-data.startSteps);
 if(variant!=='stock'){assert.equal(solved,data.steps.length);assert.equal(data.frames.length,data.rows.length)}
 console.log('104 completed',variant,data.rows.length,solved);
}finally{await ctx.close()}
