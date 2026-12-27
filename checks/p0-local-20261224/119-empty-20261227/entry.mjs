// Derived from the pinned R8-96 offline grass entry. Fresh synthetic storage only.
import {createRequire} from 'node:module';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {readFileSync as read,writeFileSync as write,mkdirSync} from 'node:fs';
import {resolve,join} from 'node:path';
import assert from 'node:assert/strict';
process.umask(0o077);
const [root,variant,id]=process.argv.slice(2),dir=resolve(root,id),pkg=resolve(root,variant);
const hash=b=>createHash('sha256').update(b).digest('hex');
const boot=join(pkg,'play.mjs'),host=await import(pathToFileURL(boot));
const stock=variant==='stock';
const pins=stock?{web:'c16f9b67457dad59685f276dfc8d808086eacafcf01af9d2230f3d2b188ce83a',launcher:'09930fff680975cba6780c086d761d1e64b0193fe6a87fdc250abeb40d4f237d'}:JSON.parse(read(join(pkg,'candidate.json')));
assert.equal(host.expected,pins.web);
assert.equal(hash(read(boot)),pins.launcher);
const testSeed=JSON.stringify({worldId:'windstars',saveSchemaVersion:2,unlocked:['windstars.base.site.meadow'],
 stars:[],quests:[],visits:[],items:[],enabled:[],position:null,clock:{hour:9.1,elapsed:0,seed:73491,mode:0,wet:0,snow:0,flow:true},
 prefs:{quality:2,adaptive:false,volume:.42,fps:0,shake:true,blur:false,flash:false}});
const k='windstars.save.2',legacy=[[k,testSeed],['wind-stars-v1','{"open":[0],"found":[]}'],['windstars.backup.pre2','{"open":[0],"found":[]}'],['windstars.backup.import',testSeed],
 ...['windstars.u01-g-copy-v2.','windstars.u01-g-ridge-link-copy-v2.','windstars.m02-coach47.windstars.u01-g-m02-unified-copy-v2.','windstars.u01-g-jade-mirror-copy-v2.'].map(p=>[p+k,testSeed])];
const {chromium}=createRequire(boot)('./runtime/index.js'),launch=chromium.launchPersistentContext;
chromium.launchPersistentContext=async function(...a){
 const ctx=await launch.apply(this,a);
 if(stock)await ctx.addInitScript(prime);
 else await ctx.addInitScript((await import('./pair.mjs')).hookPair);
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
 page.on('console',m=>{if(m.text().startsWith('119 '))console.log(m.text())});
 const init=await page.evaluate(async ({legacy,variant})=>{
  for(let n=0;n<2;n++)await new Promise(requestAnimationFrame);
  const c=document.querySelector('#world'),gl=c.getContext('webgl2'),ext=gl.getExtension('WEBGL_debug_renderer_info');
  const p=c.c03ReadOnly,s=c.__p0SealedRead(),g=c.__p0Guard53(),t=JSON.parse(c.dataset.m02TideShaft),f=JSON.parse(c.dataset.m02RecoveredForge);
  return {offline:!navigator.onLine,world:document.querySelector('#name').textContent,avatar:p.p,ground:p.grounded,bodies:p.bodies,
   colliders:p.colliders,gpu:gl.getParameter(ext?ext.UNMASKED_RENDERER_WEBGL:gl.RENDERER),size:[c.width,c.height],quality:document.querySelector('#quality').selectedIndex,
   adaptive:document.querySelector('#adaptive').checked,bones:p.bones,clips:p.clips.length,old:legacy.filter(([k,v])=>localStorage.getItem(k)===v).length,
   counter:s.steps,active:s.active,total:s.total,buffers:s.buffers,vehicles:g.vehicles,lifts:g.lifts,prevented:t.noPublicRouting,cap:t.closedPort,
   routable:f.routable,switches:f.endBuffers,layer:document.querySelector('#en').textContent,probe:!!window.__p104,debug:!!window.debug};
 },{legacy,variant});
 console.log('119 spawn',JSON.stringify(init));out('spawn',init);
 assert(init.offline&&!init.debug&&init.ground&&init.old===8&&init.quality===2&&!init.adaptive&&!init.probe);
 assert(init.clips===28&&init.bones===65&&init.total===7784&&init.buffers.every(Boolean)&&init.buffers.length===2);
 assert(init.prevented&&!init.routable&&init.switches>=2&&init.cap==='m02.ridge-link.run.end'&&init.vehicles===5&&init.lifts===2);
 assert(Math.hypot(init.avatar[0],init.avatar[2]-115)<.25&&init.layer.includes('L0'));
 await page.mouse.move(203,174);await page.mouse.down({button:'right'});

 const count=id.startsWith('pixels');
 const times=[],cdp=stock||count?null:await ctx.newCDPSession(page);
 if(cdp){
   cdp.on('Tracing.dataCollected',({value})=>{for(const e of value){
     if(e.name.startsWith('ws119-')||e.name==='FireAnimationFrame'&&e.ph==='X')
       times.push({name:e.name,ts:e.ts,tts:e.tts,tdur:e.tdur,dur:e.dur,tid:e.tid});
   }});
   await cdp.send('Tracing.start',{categories:'blink.user_timing,devtools.timeline',transferMode:'ReportEvents'});
 }
 const result=stock?await page.evaluate(census,{legacy}):count?await page.evaluate((await import('./pixels.mjs')).pixels,{legacy,id}):await page.evaluate((await import('./pair.mjs')).pair,{legacy,id});
 if(cdp){
   const stop=new Promise(resolve=>cdp.once('Tracing.tracingComplete',resolve));
   await cdp.send('Tracing.end');await stop;await cdp.detach();
   out('trace',times);
   for(const row of result.timing){
     const a=times.find(x=>x.name==='ws119-in-'+row.index),b=times.find(x=>x.name==='ws119-out-'+row.index);
     const f=times.find(x=>x.name==='FireAnimationFrame'&&x.tid===a?.tid&&x.ts<=a.ts&&x.ts+x.dur>=b?.ts);
     row.trace={renderCPU:a&&b&&b.tts>=a.tts?(b.tts-a.tts)/1000:null,callbackCPU:f?.tdur>0?f.tdur/1000:null,callbackWall:f?.dur>0?f.dur/1000:null};
   }
 }

 out('record',{browser:ctx.browser().version(),init,errors,digest:host.expected,oldHash:hash(JSON.stringify(legacy)),...result});
 assert.equal(errors.length,0);assert(result.alive&&!result.error);
 if(id.startsWith('complete')){
   console.log('119 timing retained',result.timing.length);
   const qa=await page.evaluate((await import('./pixels.mjs')).pixels,{legacy,id});
   out('pixels',{browser:ctx.browser().version(),init,errors,digest:host.expected,oldHash:hash(JSON.stringify(legacy)),...qa});
   assert.equal(errors.length,0);assert(qa.alive&&!qa.error);
 }
 await page.mouse.up({button:'right'});
 console.log('119 complete',variant);
}finally{await ctx.close()}
import {prime,census} from './survey.mjs';
