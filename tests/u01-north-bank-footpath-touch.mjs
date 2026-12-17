// Existing composed-production candidate only. No test hooks or rail movement.
// CHROMIUM=/path/to/chromium node tests/u01-north-bank-footpath-touch.mjs exact-web output-dir
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync as read,readdirSync,statSync,mkdirSync,writeFileSync as write} from 'node:fs';
import {join} from 'node:path';
const [web,out]=process.argv.slice(2);assert(out);
const sha=b=>createHash('sha256').update(b).digest('hex'),files=new Map();
const items=readdirSync(web,{recursive:true}).sort().flatMap(name=>{
 const path=join(web,name);if(!statSync(path).isFile())return[];
 const bytes=read(path);files.set(name,bytes);return [{name,bytes:bytes.length,sha256:sha(bytes)}];
});
const hash=sha(JSON.stringify(items));
assert.equal(hash,'1406b72ef053714a7eb1d6ea58c8b24ca4678bd45fdab80396b5470b6ec18517');
const file=n=>read('studio/examples/m02/'+n+'.json'),e=JSON.parse(file('mirror-lake.earthwork')),r=JSON.parse(file('mirror-lake.route'));
assert.equal(sha(file('mirror-lake.earthwork')),'7998abd951289231f86cd5310e8d29a09c944b45cfa069e0f65e66529d965e3c');
const id='m02.mirror-lake.north-bank',deck=r.construction.stops.find(s=>s.id===id).platform.center;
const apron=e.approaches.find(s=>s.stopId===id),rows=e.strips.find(s=>s.stopId===id&&s.kind==='approach').rows;
const oldPath=e.dryGroundLinks.find(s=>s.stopId===id);
assert(oldPath.connectsTo==='OLD_RING_FOOTPATH'&&oldPath.nativePathDistanceM<.2);
const xz=([x,,z])=>[x,z],d2=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]),point=(p,i)=>p.left.map((v,j)=>(v+p.right[j])/2);
const start=oldPath.endXYZ,toe=xz(apron.landAt),origin='https://appassets.androidplatform.net';
const milestones=[...([.2,.4,.6,.8,1].map(u=>xz(start).map((x,i)=>x+(toe[i]-x)*u))),
 ...[.84,.67,.5,.33,.17,.0].map(u=>xz(point(rows[Math.round(u*(rows.length-1))]))),xz(deck)];
const initial={worldId:'windstars',saveSchemaVersion:2,unlocked:['windstars.base.site.meadow','windstars.base.site.mirror'],
 stars:['windstars.base.star.006','windstars.base.star.021'],quests:[],items:[],visits:[],enabled:[],
 clock:{hour:10.35,elapsed:109,seed:73491,mode:0,wet:0,snow:0,flow:false},
 prefs:{quality:0,volume:0,fps:0,adaptive:false,shake:false,blur:false,flash:false},
 position:{region:'windstars.base.site.meadow',layer:'L0',xyz:[start[0],start[1]-18.279682575062147,start[2]-115],yaw:0}};
const slot='windstars.save.2',prefix='windstars.u01-g-copy-v2.';
const keys={[slot]:JSON.stringify(initial),'wind-stars-v1':'keep-synthetic-v1','windstars.backup.pre2':'keep-pre2',
 'windstars.backup.import':'keep-import','windstars.wayfinding.1':'keep-guide'};
const report={schema:'windstars.u01.north-bank-footpath.production/1',result:'HOLD',hash,existingStation:id,originalRoad:start,
 platformCenter:deck,viewport:{width:844,height:390},pixelRatio:.6,error:[],weather:'dry',android:'NOT RUN',release:'NOT RUN'};
mkdirSync(out,{mode:0o700});const flush=()=>write(join(out,'receipt.json'),JSON.stringify(report,null,2)+'\n',{mode:0o600});
const trace=[];const launched=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-background-timer-throttling','--disable-backgrounding-occluded-windows','--disable-renderer-backgrounding']});
try{
 report.browser=launched.version();flush();
 const c=await launched.newContext({viewport:report.viewport,deviceScaleFactor:report.pixelRatio,isMobile:true,hasTouch:true,serviceWorkers:'block'});
 const audit=await c.newPage(),p=await c.newPage(),served=new Set();
 await c.route('**/*',q=>{
   const u=new URL(q.request().url()),n=u.pathname.slice(1);
   if(u.origin!==origin||u.search||q.request().method()!=='GET'||n.includes('..')){report.error.push('not offline');return q.abort();}
   if(n==='fixture.html')return q.fulfill({contentType:'text/html',body:'<!doctype html><title>fixture</title>'});
   if(n==='__windstars_installed_build.json')return q.fulfill({json:{versionName:'0.4.0',versionCode:26}});
   if(!files.has(n)){report.error.push('missing '+n);return q.abort();}
   served.add(n);
   return q.fulfill({body:files.get(n),contentType:({html:'text/html',js:'application/javascript',css:'text/css',json:'application/json',glb:'model/gltf-binary',png:'image/png',wasm:'application/wasm'})[n.split('.').at(-1)]??'application/octet-stream'});
 });
 await audit.goto(origin+'/fixture.html');
 await audit.evaluate(keys=>{for(const [k,v] of Object.entries(keys))localStorage.setItem(k,v);
   window.writes=[];window.addEventListener('storage',e=>{if(e.storageArea===localStorage)window.writes.push(e.key);});},keys);
 p.on('pageerror',e=>report.error.push(e.message));
 await p.goto(origin+'/index.html',{waitUntil:'domcontentloaded'});
 await p.waitForFunction(()=>document.body.dataset.ready==='1'||document.querySelector('#loading')?.textContent.includes('加载失败'),null,{timeout:145000});
 report.ready=await p.evaluate(()=>{const w=document.querySelector('#world'),d=w.dataset;
   return {ready:document.body.dataset.ready,debug:typeof window.debug,webgl:!!w.getContext('webgl2'),
     mirror:d.m02LakeProtectedWater,north:d.m02NorthProtected,foot:d.m02FoothillsProtected,active:d.m02DualActive,error:document.querySelector('#loading')?.textContent};});
 assert(report.ready.ready==='1'&&report.ready.debug==='undefined'&&report.ready.webgl,report.ready.error);
 assert.equal(report.ready.mirror,e.protectedOld.terrainWaterRoadSha256);
 assert(served.has('scenery.glb'));
 const state=()=>p.locator('#world').evaluate(w=>{const d=w.dataset;
   return {p:d.m02Player?.split(',').map(Number)??[],phase:d.m02RidePhase,ground:d.m02Feet==='true',body:d.m02AvatarCollider==='true',
     owners:JSON.parse(d.m02DualTrains??'[]')};});
 await p.waitForFunction(()=>document.querySelector('#world').dataset.m02Feet==='true');
 const home=await state();report.home=home;
 assert(home.ground&&home.body&&home.phase==='walk'&&home.owners.length===5);
 assert(d2(xz(home.p),xz(start))<.08);
 const baseline=await audit.evaluate(key=>JSON.parse(localStorage.getItem(key)),prefix+slot);
 assert(baseline&&baseline.stars&&baseline.position);
 const box=await p.locator('#stick').boundingBox(),cdp=await c.newCDPSession(p);assert(box);
 const event=(type,x,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:x===undefined?[]:[{x,y,id:17,radiusX:6,radiusY:6,force:1}]});
 const check=async goal=>{const q=await state();trace.push({p:q.p,ground:q.ground,body:q.body,goal});
   assert.deepEqual(q.owners,home.owners);assert.equal(q.phase,'walk');assert(q.body);return q;};
 async function walk(goal,label,tolerance=.28){
   const x=box.x+box.width/2,y=box.y+box.height/2,until=Date.now()+55000;
   let down=false;
   try{for(;;){
     const q=await check(goal),dx=goal[0]-q.p[0],dz=goal[1]-q.p[2],d=Math.hypot(dx,dz);
     if(d<=tolerance){assert(q.ground, label+' not physically supported');return q;}
     assert(Date.now()<until,'walk stopped at '+label+' '+JSON.stringify(q.p));
     const f=(d<.8?8:d<1.9?14:25)/d;
     await event(down?'touchMove':'touchStart',x+dx*f,y+dz*f);down=true;
     await new Promise(resolve=>setTimeout(resolve,d<1.9?98:145));
   }}finally{if(down)await event('touchEnd');}
 }
 for(const [i,goal] of milestones.entries()){const q=await walk(goal,'out '+i);report.checkpoint={leg:'out',i,p:q.p};flush();}
 const berth=await check(xz(deck));report.deck=berth;assert(Math.abs(berth.p[1]-deck[1])<.1);
 report.deckPNG=sha(await p.screenshot({path:join(out,'north-bank-station.png'),timeout:35000}));flush();
 for(const [i,goal] of [...milestones.slice(0,-1).reverse(),xz(start)].entries()){const q=await walk(goal,'back '+i);report.checkpoint={leg:'back',i,p:q.p};flush();}
 const end=await check(xz(start));report.return=end;assert(d2(xz(end.p),xz(start))<.28&&end.ground);
 const saved=await audit.evaluate(({keys,slot,prefix})=>({original:Object.keys(keys).every(k=>localStorage.getItem(k)===keys[k]),writes:window.writes,
   replica:JSON.parse(localStorage.getItem(prefix+slot))}),{keys,slot,prefix});
 assert(saved.original&&saved.writes.length&&saved.writes.every(k=>k?.startsWith(prefix)));
 // Old star 014 is within the original 1.8m collection radius of this
 // particular public ring start. Allow that one authored, spatially read
 // pickup only in the candidate slot, not arbitrary progress mutations.
 const northStar=[89*Math.cos(13*Math.PI/8),87*Math.sin(13*Math.PI/8)];
 assert(d2(northStar,xz(home.p))<1.8);
 const moved=trace.some(q=>d2(northStar,xz(q.p))<1.8);
 assert(moved);
 assert.deepEqual(saved.replica.stars,[...initial.stars,'windstars.base.star.014']);
 // Only time and location may advance during ordinary movement. The
 // pre-walk copy already carries the runtime bundle's existing selection.
 const persistent=x=>Object.fromEntries(Object.entries(x).filter(([k])=>!['clock','position','stars'].includes(k)));
 assert.deepEqual(persistent(saved.replica),persistent(baseline));
 for(const key of ['quests','items','unlocked','visits','prefs','worldId','saveSchemaVersion'])
   assert.deepEqual(saved.replica[key],initial[key]);
 assert(saved.replica.clock.elapsed>=baseline.clock.elapsed&&saved.replica.position.layer==='L0');
 report.unchangedNonMovementCopyFields=Object.keys(persistent(baseline)).sort();
 report.syntheticCopyStars={initial:initial.stars,after:saved.replica.stars,observedOldCollectible:northStar};
 assert.deepEqual(report.error,[]);
 const distance=trace.slice(1).reduce((n,v,i)=>n+d2(xz(v.p),xz(trace[i].p)),d2(xz(home.p),xz(trace[0].p)));
 report.result='PASS exact production Web on old ring approach and original north station deck';
 report.walkM=distance;report.samples=trace.length;report.groundedSamples=trace.filter(x=>x.ground).length;
 report.originalSyntheticKeysUnchanged=Object.keys(keys).length;report.privateWrites=saved.writes.length;
}catch(e){report.failure=e.message;throw e;}
finally{
 await launched.close();const raw=JSON.stringify(trace)+'\n';write(join(out,'trace.json'),raw,{mode:0o600});
 report.traceSHA256=sha(raw);flush();
}
