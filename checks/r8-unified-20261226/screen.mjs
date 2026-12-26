// Boot the unpacked private ZIP in Chromium. The only input outside the
// launcher comes from normal keyboard and settings interactions.
import assert from 'node:assert/strict';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {mkdirSync,writeFileSync,readFileSync,existsSync} from 'node:fs';
import {pin,sha,json,save,here,slot} from './inputs.mjs';
const [bundle,directory]=process.argv.slice(2).map(p=>resolve(p));
assert.equal(process.argv.length,4,'node screen.mjs EXTRACTED_BUNDLE PRIVATE_NEW_DIRECTORY');
process.umask(0o077);mkdirSync(directory);
const path=join(bundle,'play.mjs');
assert.equal(sha(readFileSync(path)),sha(readFileSync(join(here,'play.mjs'))));
const {entry,openWorld,expected}=await import(pathToFileURL(path));
const proof=json(join(here,'web-coach.json'));
assert.equal(expected,proof.manifest.sha256);assert.equal(entry,pin.origin);
const viewport={width:640,height:360};
const test={directory,viewport,browser:process.env.CHROMIUM_BIN,args:['--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader',
  '--enable-unsafe-swiftshader','--disable-audio-output','--disable-background-timer-throttling','--disable-renderer-backgrounding']};
const report={status:'HOLD',entry,web:expected,launcher:sha(readFileSync(path)),game:proof.source,
  host:'Private Linux headless Chromium / ANGLE SwiftShader, DPR 1. Diagnostic only. Audio disabled.',
  test:sha(readFileSync(new URL(import.meta.url))),viewport,events:[]};
const log=(label,data)=>{report.events.push({label,...data});console.log(label,JSON.stringify(data).slice(0,310))};
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[2]-b[2]);
let run,context,page;
const state=()=>page.evaluate(slot=>{
  const e=document.getElementById('world'),s=e.__p0SealedRead(),guard=e.__p0Guard53(),o=e.c03ReadOnly;
  const fleet=JSON.parse(e.dataset.m02Unified),forge=JSON.parse(e.dataset.m02RecoveredForge);
  const yard=JSON.parse(e.dataset.m02UnifiedYard);
  const v2=JSON.parse(localStorage.getItem(slot)),g=e.getContext('webgl2');
  const ext=g.getExtension('WEBGL_debug_renderer_info');
  return {grounded:o.grounded,position:o.p,anim:o.anim,busy:o.busy,actor:o.actor,bones:o.bones,clips:o.clips.length,
    renderer:o.renderer,webgl:ext?g.getParameter(ext.UNMASKED_RENDERER_WEBGL):g.getParameter(g.RENDERER),
    ready:document.body.dataset.ready,canvas:[e.width,e.height],dpr:devicePixelRatio,steps:s.steps,active:s.active,
    total:s.total,retirement:s.retirement,guards:s.buffers,guarded56:typeof e.__p0Query56==='function',
    owner:guard.owned,vehicles:guard.vehicles,lifts:guard.lifts,proof:e.__p0Query56().covered,
    fallback:s.fallback,legacy:!!e.dataset.m02ForgeCold,authority:fleet.authority,services:fleet.owners,forge,
    mine:yard.mine.id,coach:yard.passenger.id,closed:yard.receiver.closed&&yard.receiver.bufferSolid&&!yard.routeGrant,
    hidden:document.querySelector('#m02-unified-yard-controls').hidden,
    quality:document.querySelector('#quality').selectedIndex,adaptive:document.querySelector('#adaptive').checked,
    prefs:v2.prefs.quality,region:v2.position.region,layer:v2.position.layer,savedXZ:[v2.position.xyz[0],v2.position.xyz[2]+115],schema:v2.saveSchemaVersion,noOriginal:localStorage.getItem('windstars.save.2')===null,
    serviceWorker:!!navigator.serviceWorker?.controller,online:navigator.onLine,androidMetadata:document.querySelector('#installed-build')?.dataset.ready==='1'};
},slot);
// V2 positions are relative to the meadow site at (0,115). Compare XZ only after checking that identity.
const savedError=a=>{assert.equal(a.region,"windstars.base.site.meadow");assert.equal(a.layer,"L0");
  return Math.hypot(a.position[0]-a.savedXZ[0],a.position[2]-a.savedXZ[1])};
const wait=async n=>page.waitForFunction(n=>{const e=document.getElementById('world'),o=e?.c03ReadOnly;
  return e?.__p0SealedRead?.().steps>=n&&o?.grounded&&o.anim==='idle'&&!o.busy&&o.renderer.calls>0},n,{timeout:360000});
async function begin(fresh){
  run=await openWorld({high:true,test});context=run.ctx;page=run.page;
  assert.equal(run.fresh,fresh);assert.equal(page.url(),entry);assert.deepEqual(run.errors,[]);
  await wait(10);
  const a=await state();console.log("ready",JSON.stringify(a).slice(0,1500));assert(!a.androidMetadata);assert(a.guarded56&&a.retirement&&!a.fallback&&a.guards.every(Boolean));
  assert(a.owner===7784&&a.total===7784&&a.active===106&&a.vehicles===5&&a.lifts===2&&a.services.length===3);
  assert(a.quality===2&&a.prefs===2&&a.schema===2&&a.noOriginal&&!a.online&&!a.serviceWorker);
  assert(!a.legacy&&a.forge.parts===52211&&a.forge.regions===10&&!a.forge.routable&&a.closed&&a.hidden);
  assert(a.bones===65&&a.clips===28&&a.renderer.triangles>0);
  assert(a.mine.endsWith('.car.mine')&&a.coach.endsWith('.car.passenger'));
  assert(run.seen.has('liora.glb')&&run.seen.has('scenery.glb')&&run.seen.has('index.html'));
  log(fresh?'clean-high':'reopened-high',{...a,assets:run.seen.size,version:context.browser()?.version()});
  return a;
}
const snap=async()=>{
  const result=await page.evaluate(()=>{
    const el=document.getElementById('world'),c=document.createElement('canvas');c.width=80;c.height=45;
    const g=c.getContext('2d');g.drawImage(el,0,0,c.width,c.height);
    const px=g.getImageData(0,0,c.width,c.height).data;
    let min=255,max=0,visible=0;const colors=new Set();
    for(let i=0;i<px.length;i+=4){const rgb=(px[i]<<16)|(px[i+1]<<8)|px[i+2];colors.add(rgb);
      const l=(px[i]+px[i+1]+px[i+2])/3;min=Math.min(min,l);max=Math.max(max,l);if(px[i+3]>0)visible++}
    return {min,max,visible,distinct:colors.size};
  });
  assert(result.visible>3000&&result.distinct>300&&result.max-result.min>60);
  const png=await page.screenshot({path:join(directory,'world-high.png'),timeout:240000});
  log('pixels',{...result,hash:sha(png),width:png.readUInt32BE(16),height:png.readUInt32BE(20)});
};
try{
  const a=await begin(true);assert(distance(a.position,[0,0,115])<.05);
  await page.keyboard.down('w');
  try{await page.waitForFunction(p=>{const q=document.getElementById('world').c03ReadOnly.p;
    return Math.hypot(p[0]-q[0],p[2]-q[2])>.22},a.position,{timeout:240000})}
  finally{await page.keyboard.up('w')}
  await wait((await state()).steps+23);
  const after=await state();assert(distance(a.position,after.position)>.22);console.log("Moved",distance(a.position,after.position));
  await page.evaluate(()=>{
    document.querySelector('#settings').click();
    const a=document.querySelector('#adaptive');
    if(a.checked)a.click();
    document.querySelector('#close').click();
  });
  await wait(after.steps+12);
  const b=await state();assert(!b.adaptive&&b.quality===2&&b.prefs===2&&b.grounded);
  assert.deepEqual(b.canvas,[viewport.width,viewport.height]);assert(savedError(b)<.02);
  log('move-and-save',{metres:distance(a.position,b.position),canvas:b.canvas,quality:b.quality,adaptive:b.adaptive,active:b.active,
    steps:b.steps,delta:savedError(b),grounded:b.grounded,proof:b.proof,openErrors:run.errors});
  await snap();assert.deepEqual(run.errors,[]);console.log("Reopening the same private browser profile");
  await page.close();await context.close().catch(e=>{if(!String(e).includes('has been closed'))throw e});context=null;
  const c=await begin(false);assert(!c.adaptive);const residualM=distance(c.position,b.position);
  assert(residualM<.04&&distance(c.position,a.position)>.2);assert.deepEqual(run.errors,[]);
  log('persistence',{residualM,originalAbsent:c.noOriginal,oldProfileUsed:false,errors:run.errors});
  report.status='PASS_DESKTOP_WEB_SMOKE';
}finally{
  if(context)await context.close().catch(()=>{});
  save(join(directory,'receipt.json'),report);
}
