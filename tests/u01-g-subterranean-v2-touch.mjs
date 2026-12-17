// From the repository root, using the exact G lake Web directory, not an APK:
// CHROMIUM=/path/to/chromium node tests/u01-g-subterranean-v2-touch.mjs WEB FRESH_DIR
// Only a fresh browser profile, the shipped entry/HUD and native touch events.
// No production save, renderer, game method, frame clock or rail position is injected.
import {chromium} from 'playwright';
import {createHash} from 'node:crypto';
import {readFileSync as read, writeFileSync as write, mkdirSync, mkdtempSync, readdirSync, lstatSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import assert from 'node:assert/strict';

const [web,out]=process.argv.slice(2),sha=b=>createHash('sha256').update(b).digest('hex');
assert(web && out && process.env.CHROMIUM);
const dist=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]));
const world=read('src/cartography/world.json'),prior=read('checks/u01/player-f.json');
assert.equal(sha(world),'1d1a555e5e3470e30f849f63c75c312d689146e6111be237b9433456cb768eb7');
assert.equal(sha(prior),'e4fd690760496a868dcc44bea99680052079480175b97c098555593f4f414c55');
const mine=JSON.parse(prior).runs[0].cases.mine,features=JSON.parse(world).features;
const loop=features.find(f=>f.id==='miners-loop'),ramp=features.find(f=>f.id==='dry-descent');
assert(mine.attempt==='PASS'&&mine.region==='windstars.base.network.'+loop.id&&mine.layer==='L-1');
const origins=new Map([loop,ramp].map(f=>['windstars.base.network.'+f.id,f.points[0].slice(0,3)]));
const worldPoint=p=>p.xyz.map((x,i)=>x+origins.get(p.region)[i]);
const toe=ramp.points[2].slice(0,3);toe[2]-=1.6; // dry floor after the grade break, before the viewing spur.
assert.deepEqual(toe,[-106,-26,-157.6]);assert.equal(mine.angle,0);
const files=new Map(),rows=[];
for(const name of readdirSync(web,{recursive:true}).sort()){
 const f=join(web,name),stat=lstatSync(f);if(stat.isDirectory())continue;assert(stat.isFile());
 const bytes=read(f);files.set(name,bytes);rows.push({name,bytes:bytes.length,sha256:sha(bytes)});
}
const digest=sha(JSON.stringify(rows));
assert.equal(rows.length,85);
assert.equal(digest,'1406b72ef053714a7eb1d6ea58c8b24ca4678bd45fdab80396b5470b6ec18517');
const origin='https://appassets.androidplatform.net',slot='windstars.save.2',prefix='windstars.u01-g-copy-v2.',copy=prefix+slot;
const initial={worldId:'windstars',saveSchemaVersion:2,unlocked:['windstars.base.site.meadow','windstars.base.site.mirror','windstars.base.site.jade'],
 stars:['windstars.base.star.006','windstars.base.star.021'],quests:[],items:[],
 // This historic fork marker is within a 3.16 m pickup sphere of the old starting position.
 visits:['windstars.base.network.fork'],enabled:[],clock:{hour:10.35,elapsed:109,seed:73491,mode:0,wet:0,snow:0,flow:false},
 prefs:{quality:0,volume:0,fps:0,adaptive:false,shake:false,blur:false,flash:false},
 position:{region:mine.region,layer:mine.layer,xyz:mine.start.map((v,i)=>v-origins.get(mine.region)[i]),yaw:mine.angle}};
assert(dist(mine.start,features.find(f=>f.id==='fork').points[0])<Math.sqrt(10));
const original={[slot]:JSON.stringify(initial),'wind-stars-v1':'{"open":[0,1,6],"found":[5,20]}','windstars.backup.pre2':'keep-pre2',
 'windstars.backup.import':'keep-import','windstars.wayfinding.1':'{"target":null,"signs":true}'};
const immutable=x=>Object.fromEntries(Object.entries(x).filter(([k])=>!['position','clock'].includes(k)));
const report={schema:'windstars.u01.g-dry-descent-touch/1',status:'HOLD',base:'08469915d8a11d5e7372347c23b54562144cf6d3',
 harness:sha(read(new URL(import.meta.url))),inputs:{web:digest,files:rows.length,world:sha(world),fStart:sha(prior)},
 scope:'Exact production Web; SwiftShader. Fresh, synthetic v2 only; native touch, original time and movement. Two sequential Chromium processes, one temporary profile.',
 android:'NOT RUN',signing:'NOT RUN',release:'HOLD',viewport:{width:844,height:390},pixelRatio:.6,runs:[],errors:[]};
mkdirSync(out,{mode:0o700});
const profile=mkdtempSync(join(tmpdir(),'ws-g-dry-profile-'));
const flush=()=>write(join(out,'receipt.json'),JSON.stringify(report,null,2)+'\n',{mode:0o600});
const trail=[];let expectedOwners,landing;
const readHUD=()=>{
 const w=document.querySelector('#world'),d=w.dataset;
 return {p:d.m02Player.split(',').map(Number),feet:d.m02Feet==='true',body:d.m02AvatarCollider==='true',
 phase:d.m02RidePhase,name:document.querySelector('#name').textContent,en:document.querySelector('#en').textContent,
 mode:document.querySelector('#run').textContent,trains:JSON.parse(d.m02DualTrains)};
};
async function visit(reopen){
 const stage=reopen?'cold-reload':'walk',record={stage,atlas:[],screens:{}};report.runs.push(record);flush();
 const context=await chromium.launchPersistentContext(profile,{executablePath:process.env.CHROMIUM,viewport:report.viewport,isMobile:true,
 hasTouch:true,deviceScaleFactor:report.pixelRatio,serviceWorkers:'block',args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle',
 '--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-background-timer-throttling','--disable-backgrounding-occluded-windows','--disable-renderer-backgrounding']});
 try{
  const served=new Set();
  await context.route('**/*',q=>{
   const u=new URL(q.request().url()),name=u.pathname.slice(1);
   if(u.origin!==origin||u.search||q.request().method()!=='GET'||name.includes('..')){report.errors.push('unexpected external request');return q.abort();}
   if(name==='observer.html')return q.fulfill({contentType:'text/html',body:'<!doctype html><title>audit</title>'});
   if(name==='__windstars_installed_build.json')return q.fulfill({status:404,body:''});
   if(!files.has(name)){report.errors.push('unknown file '+name);return q.abort();}
   served.add(name);
   return q.fulfill({body:files.get(name),headers:{'Cache-Control':'no-store'},contentType:({html:'text/html',js:'application/javascript',
    css:'text/css',json:'application/json',glb:'model/gltf-binary',png:'image/png',wasm:'application/wasm'})[name.split('.').at(-1)]??'application/octet-stream'});
  });
  const audit=context.pages()[0]??await context.newPage();await audit.goto(origin+'/observer.html');
  record.browser=context.browser()?.version()??await audit.evaluate(()=>navigator.userAgent.match(/Chrome\/([0-9.]+)/)?.[1]??'unknown');
  if(!reopen)await audit.evaluate(obj=>{if(localStorage.length)throw Error('expected a virgin profile');for(const [k,v] of Object.entries(obj))localStorage.setItem(k,v);},original);
  await audit.evaluate(()=>{window.writes=[];window.addEventListener('storage',e=>{if(e.storageArea===localStorage)window.writes.push([e.key,e.newValue]);});});
  const auditState=async()=>{
   const {store,writes}=await audit.evaluate(()=>({store:{...localStorage},writes:window.writes}));
   for(const [k,v] of Object.entries(original))assert.equal(store[k],v,k);
   assert(Object.keys(store).every(k=>Object.hasOwn(original,k)||k.startsWith(prefix)));
   assert(writes.every(([k])=>k?.startsWith(prefix)),'legacy storage mutation');
   record.oldKeysUnchanged=Object.keys(original).length;record.privateWrites=writes.length;
   if(!store[copy])return null;
   const s=JSON.parse(store[copy]);assert.deepEqual(immutable(s),immutable(initial));
   for(const k of ['mode','flow','seed','hour'])assert.equal(s.clock[k],initial.clock[k]);
   return s;
  };
  const before=await auditState();
  if(reopen){assert.equal(before.position.layer,'L-2');assert(dist(worldPoint(before.position),landing.p)<.05);}else assert(!before);
  const p=await context.newPage();p.setDefaultTimeout(60000);p.on('pageerror',e=>report.errors.push(e.message.slice(0,210)));
  const at=Date.now();await p.goto(origin+'/index.html',{waitUntil:'domcontentloaded'});
  await p.waitForFunction(()=>document.body?.dataset.ready==='1'||document.querySelector('#loading')?.textContent.includes('失败'),null,{timeout:150000});
  record.readyMs=Date.now()-at;
  record.boot=await p.evaluate(()=>({ready:document.body.dataset.ready,debug:typeof window.debug,webgl:!!document.querySelector('#world')?.getContext('webgl2'),
    message:document.querySelector('#loading')?.textContent}));
  assert(record.boot.ready==='1'&&record.boot.debug==='undefined'&&record.boot.webgl,record.boot.message);
  assert(served.has('scenery.glb')&&served.has('liora.glb')&&[...served].some(f=>f.startsWith('assets/m02-dual-entry-')));
  record.requested=served.size;
  const snap=async tag=>{record.screens[tag]=sha(await p.screenshot({path:join(out,tag+'.png'),timeout:55000}));flush();};
  const frames=n=>p.evaluate(n=>new Promise(resolve=>{const step=()=>--n<=0?resolve():requestAnimationFrame(step);requestAnimationFrame(step);}),n);
  await frames(7);
  const sample=async()=>{
   const h=await p.evaluate(readHUD);assert(h.p.length===3&&h.p.every(Number.isFinite));assert(h.body&&h.phase==='walk'&&h.mode==='奔跑');
   expectedOwners??=h.trains;assert.equal(expectedOwners.length,5);assert.deepEqual(h.trains,expectedOwners);
   assert(h.trains.every(([,,v])=>v===0));
   return h;
  };
  const first=record.first=await sample(),start=reopen?landing.p:mine.start;
  record.spawnDriftM=dist(first.p,start);assert(first.feet&&record.spawnDriftM<.05,JSON.stringify(first));flush();
  const atlas=async (layer,tag)=>{
   await p.locator('#map').tap();
   const selected=p.locator('#layerNav [data-layer][aria-pressed="true"]');await selected.waitFor({state:'visible'});
   const tab=await selected.getAttribute('data-layer'),title=await p.locator('#title').innerText();
   assert.equal(tab,layer);assert(title.includes(' · '+layer+' · '),title);
   assert.equal(await p.locator('#layerNav [data-layer]').count(),5);
   record.atlas.push({tab,title});if(tag)await snap(tag);
   await p.locator('#close').tap();await frames(6);
   const a=await auditState(),h=await sample();
   assert.equal(a.position.layer,layer);assert(h.en.startsWith(layer)&&h.feet);assert(dist(h.p,worldPoint(a.position))<.05);
   return a;
  };
  if(!reopen){
   assert.equal(first.name,loop.title);assert(first.en.startsWith('L-1'));
   const fork=await atlas('L-1');
   assert.equal(fork.position.region,mine.region);
   record.firstExactCopy=await audit.evaluate(({copy,old})=>window.writes.find(([k])=>k===copy)?.[1]===old,{copy,old:original[slot]});assert(record.firstExactCopy);
   await snap('loop');
   const cdp=await context.newCDPSession(p),box=await p.locator('#stick').boundingBox();assert(box);
   const event=(type,x,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:x===undefined?[]:[{x,y,id:17,radiusX:5,radiusY:5,force:1}]});
   // Observe rendered HUD frames, not the movement function. This records
   // the real layer transition even if CDP polling omits intermediate frames.
   const history=p.evaluate(()=>new Promise(resolve=>{
     const rows=[],stick=document.querySelector('#stick');
     stick.addEventListener('pointerdown',e=>{
       const trusted=e.isTrusted&&e.pointerType==='touch';let done=false;
       stick.addEventListener('lostpointercapture',()=>done=true,{once:true});
       function tick(){
        const d=document.querySelector('#world').dataset;
        rows.push([d.m02Player,d.m02Feet,d.m02AvatarCollider,d.m02RidePhase,document.querySelector('#name').textContent,
          document.querySelector('#en').textContent,document.querySelector('#run').textContent,d.m02DualTrains]);
        if(done||rows.length>=2500)resolve({rows,trusted,done});else requestAnimationFrame(tick);
       }
       requestAnimationFrame(tick);
     },{capture:true,once:true});
   }));
   const deadline=Date.now()+145000;
   let down=false,lastStep=Date.now(),best=Infinity;
   try{for(;;){
    const h=await sample(),dx=toe[0]-h.p[0],dz=toe[2]-h.p[2],d=Math.hypot(dx,dz);
    if(d<.30)break;
    if(d<best-.09){best=d;lastStep=Date.now();}
    assert(Date.now()<deadline&&Date.now()-lastStep<11000,'descent stalled '+JSON.stringify(h.p));
    const gain=(d<.9?8:d<2.1?13:34)/d;
    await event(down?'touchMove':'touchStart',box.x+55+dx*gain,box.y+55+dz*gain);down=true;
    await new Promise(r=>setTimeout(r,d<2.1?95:160));
   }}finally{if(down)await event('touchEnd');}
   const captured=await history;assert(captured.trusted&&captured.done);record.trustedStick=true;
   let previous=first.p,maxStep=0,distance=0,grounded=0;
   const transitions=[];
   for(const [xyz,feet,body,phase,name,en,mode,owners] of captured.rows){
    const pt=xyz.split(',').map(Number),step=dist(pt,previous),layer=en.split(' ')[0];
    if(!transitions.length||transitions.at(-1).layer!==layer||transitions.at(-1).name!==name)transitions.push({layer,name,pt});
    trail.push({pt,feet:feet==='true',layer,name});assert(body==='true'&&phase==='walk'&&mode==='奔跑');
    assert.deepEqual(JSON.parse(owners),expectedOwners);assert(Math.abs(pt[0]-toe[0])<.6&&step<.95,'non-continuous slope traversal');
    maxStep=Math.max(maxStep,step);distance+=step;grounded+=Number(feet==='true');previous=pt;
   }
   record.movement={transitions,samples:trail.length,grounded,maxStepM:maxStep,path3dM:distance};flush();
   assert.deepEqual(transitions.map(t=>[t.name,t.layer]),[[loop.title,'L-1'],[ramp.title,'L-1'],[ramp.title,'L-2']]);
   assert(Math.abs(transitions[2].pt[2]+138)<1&&distance>44&&distance<49);
   await frames(9);
   landing=record.stop=await sample();assert(landing.feet&&dist(landing.p,toe)<.65);
   record.dropM=first.p[1]-landing.p[1];assert(Math.abs(record.dropM-16.3)<.10);
   await snap('ramp-foot');
  }else {
   assert.equal(first.name,ramp.title);assert(first.en.startsWith('L-2'));await snap('reopen');
  }
  const atToe=await atlas('L-2',reopen?null:'atlas-L2');
  assert.equal(atToe.position.region,'windstars.base.network.dry-descent');
  record.saved=atToe.position;record.saveDriftM=dist(worldPoint(atToe.position),landing.p);
  assert(record.saveDriftM<.05);await p.close();await auditState();assert.deepEqual(report.errors,[]);
  record.completed=true;flush();
 }finally{await context.close();}
}
try{
 await visit(false);await visit(true);
 report.status='PASS G exact Web synthetic v2 fork → dry descent L-2, atlas, cold profile relaunch';
}catch(e){report.failure=e.message.slice(0,650);throw e;}
finally{
 const raw=JSON.stringify(trail)+'\n';write(join(out,'trace.json'),raw,{mode:0o600});report.traceSHA256=sha(raw);flush();
}
