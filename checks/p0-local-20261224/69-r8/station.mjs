// Production launcher, original DOM controls, synthetic 65 fixture in a fresh disposable profile.
// Never load this diagnostic from play.mjs. Neither a player save nor a seeded train is used.
import assert from 'node:assert/strict';
import {resolve,join} from 'node:path';
import {readFileSync as read,writeFileSync as write,mkdirSync} from 'node:fs';
import {createRequire} from 'node:module';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
process.umask(0o077);
const [root,native,folder]=process.argv.slice(2).map(x=>resolve(x));
assert(process.argv.length===5&&process.env.CHROMIUM_BIN,'node station.mjs BUNDLE69 NATIVE65 NEW_SCRATCH');
const sha=b=>createHash('sha256').update(b).digest('hex');
const launcher=join(root,'play.mjs'),proof=JSON.parse(read(new URL('package-proof.json',import.meta.url)));
assert.equal(sha(read(launcher)),proof.launcherSHA);
const host=await import(pathToFileURL(launcher));
assert.equal(host.expected,proof.build);host.validate();
const old=JSON.parse(read(join(native,'65-ride/private.json')));
const seed=JSON.stringify(old.privateFixture);
assert.equal(sha(seed),'13062746e398e4bec6e12f01c24413609df137763647fd58ed1639920dc4b91a');
assert.equal(old.fixture,sha(seed));assert.equal(old.state,'PASS_RIDE');
assert.equal(old.privateFixture.prefs.quality,0);
const slot='windstars.save.2';
const fixtures=[[slot,seed],['wind-stars-v1','{"open":[0,1],"found":[5,20]}'],['windstars.backup.pre2','{"open":[0],"found":[5]}'],
 ['windstars.backup.import',seed],...['windstars.u01-g-copy-v2.','windstars.u01-g-ridge-link-copy-v2.',
 'windstars.m02-coach47.windstars.u01-g-m02-unified-copy-v2.','windstars.u01-g-jade-mirror-copy-v2.'].map(s=>[s+slot,seed])];
const {chromium}=createRequire(launcher)('./runtime/index.js');
const launch=chromium.launchPersistentContext;
mkdirSync(folder);
chromium.launchPersistentContext=async function(...a){
 const ctx=await launch.apply(this,a);
 await ctx.addInitScript(({url,pairs})=>{
  if(location.href!==url||window!==top)return;
  if(localStorage.length!==0)throw Error('fixture requires empty storage');
  for(const [key,v] of pairs)localStorage.setItem(key,v);
 },{url:host.entry,pairs:fixtures});
 return ctx;
};
const viewport={width:480,height:300};
const args=['--disable-background-networking','--disable-background-timer-throttling','--disable-renderer-backgrounding',
 '--disable-audio-output','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'];
const {page,ctx,seen,errors,fresh}=await host.openWorld({test:{directory:folder,browser:process.env.CHROMIUM_BIN,viewport,args}});
chromium.launchPersistentContext=launch;
try{
 assert(fresh&&page.url()===host.entry);assert.deepEqual(errors,[]);
 page.on('console',m=>{if(m.text().startsWith('station69'))console.log(m.text())});
 const start=await page.evaluate(async pairs=>{
  const e=document.querySelector('#world'),gl=e.getContext('webgl2'),debug=gl.getExtension('WEBGL_debug_renderer_info');
  const next=()=>new Promise(done=>requestAnimationFrame(done));
  for(let n=0;n<25&&(!e.c03ReadOnly.grounded||e.__p0SealedRead().steps<36);n++)await next();
  const y=JSON.parse(e.dataset.m02UnifiedYard),z=e.__p0SealedRead(),p=e.c03ReadOnly;
  const action=document.querySelector('[data-yard="passenger"]');
  return {engine:gl.getParameter(debug?debug.UNMASKED_RENDERER_WEBGL:gl.RENDERER),quality:document.querySelector('#quality').selectedIndex,
    khr:gl.getSupportedExtensions().includes('KHR_parallel_shader_compile'),offline:!navigator.onLine&&!navigator.serviceWorker?.controller,
    legacy:pairs.filter(([k,v])=>localStorage.getItem(k)===v).length,copy:!!localStorage.getItem('windstars.u01-g-m02-unified-copy-v2.windstars.save.2'),
    active:z.active,step:z.steps,ground:p.grounded,receiver:y.receiver.closed&&y.receiver.bufferSolid&&!y.receiver.authority,
    canCall:!!action&&!action.disabled&&!action.closest('[hidden]')&&action.textContent==='召唤客车',unselected:!e.dataset.m02Coach,
    platform:y.grounded,visible:!!action?.getClientRects().length};
 },fixtures);
 console.log('start',start);
 assert(start.legacy===8&&start.copy&&start.offline&&start.ground&&start.receiver&&start.canCall&&start.unselected&&start.visible&&start.platform&&start.quality===0);
 const press=async(name)=>{const b=page.locator('#m02-unified-yard-controls button[data-yard="'+name+'"]');await b.click({timeout:120000});};
 await press('passenger');
 const arrive=await page.evaluate(async()=>{
  const e=document.querySelector('#world'),next=()=>new Promise(done=>requestAnimationFrame(done));
  let n=0,first,peak=0,frames=0,steps=0;
  do{
   await next();const q=JSON.parse(e.dataset.m02Coach),s=e.__p0SealedRead();const f=e.__p0Frames55().at(-1);
   if(!q.same||!q.receiver||q.donor||q.shaft!==null||q.door||!q.deck||q.hold||s.fallback||s.buffers.some(x=>!x)||f.solverCalls!==f.steps||!f.draw)throw Error('arrival guard '+JSON.stringify([q.phase,q.hold,s.fallback,f.steps]));
   if(!first)first=q.phase;
   if(n++%24===0)console.info('station69 recall',n,q.tick,q.phase,q.v,s.active);
   frames++;steps+=f.steps;peak=Math.max(peak,q.v);
   if(q.phase==='docked')return {first,frames,steps,tick:q.tick,peak,permitted:q.permitted,legs:q.legs,zone:q.berth,brake:q.brake,
     speed:q.v,active:s.active,ready:!document.querySelector('[data-yard="deploy"]').disabled};
  }while(n<1250);
  throw Error('no arrival');
 });
 console.log('arrival',arrive);
 assert(arrive.first==='calling'&&arrive.ready&&arrive.zone==='platform'&&arrive.legs===1&&arrive.speed===0&&arrive.brake==='brake'&&arrive.peak>0);
 const {ride}=await import('./ride.mjs');
 const result=await ride(page,press);
 const protectedKeys=await page.evaluate(pairs=>pairs.filter(([k,v])=>localStorage.getItem(k)===v).length,fixtures);
 assert.equal(protectedKeys,8);assert.deepEqual(errors,[]);
 assert(['liora.glb','scenery.glb','index.html'].every(k=>seen.has(k)));
 const summary={version:'69',web:host.expected,launcher:proof.launcherSHA,entry:host.entry,browser:ctx.browser().version(),viewport,
   syntheticPlatformFrom:'65-ride',fresh,assets:seen.size,start,arrive,...result,protectedKeys,errors};
 write(join(folder,'station.json'),JSON.stringify(summary,null,2)+'\n',{flag:'wx'});
 console.log('PASS real production Web station',result.checks);
}finally{await ctx.close()}
