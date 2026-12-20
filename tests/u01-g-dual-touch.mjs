/** U01 G launch/drive proof; use a fresh Web build, never a live device or save.
 * CHROMIUM=... node tests/u01-g-dual-touch.mjs <web> <new evidence dir> [jade] [foothill] [trunk] [ridge-west] [ridge-link]
 * Synthetic schema-2 position at old Jade platform or the west hillside footpath.
 * Only the offline version endpoint is stubbed. The actual game sees no debug URL,
 * scene hooks, motion injection, time acceleration, teleport or physics overrides.
 */
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdirSync,readFileSync as read,readdirSync,lstatSync,writeFileSync as write} from 'node:fs';
import {join} from 'node:path';
const [web,out,...spec]=process.argv.slice(2);
const cases=spec.length?spec:['jade','foothill'];
assert(cases.length===new Set(cases).size&&cases.every(k=>['jade','foothill','trunk','silver-west','both-ends','ridge-west','ridge-link'].includes(k)));
const json=f=>JSON.parse(read(f)),sha=b=>createHash('sha256').update(b).digest('hex');
const build=json(web+'.receipt.json'),files=new Map();
const inventory=readdirSync(web,{recursive:true}).sort().flatMap(name=>{
  const fp=join(web,name),info=lstatSync(fp);assert(!info.isSymbolicLink());
  if(!info.isFile())return [];
  const bytes=read(fp);files.set(name,bytes);
  return [{name,bytes:bytes.length,sha256:sha(bytes)}];
});
assert.equal(sha(JSON.stringify(inventory)),build.result.sha256);
assert.equal(inventory.length,build.result.files);
const link=cases.includes('ridge-link'),ridge=link||cases.includes('ridge-west');
const bothEnds=cases.includes('both-ends'),trunkRun=cases.includes('trunk')||bothEnds,silverWest=cases.includes('silver-west')||bothEnds;
assert(!(trunkRun||silverWest||ridge)||cases.length===1);
assert.equal(build.source.saveScope,link?'read-only-v2-to-u01-g-ridge-link':ridge?'read-only-v2-to-u01-g-ridge-west':bothEnds?'read-only-v2-to-u01-g-dual-end':silverWest?'read-only-v2-to-u01-g-silver-west':trunkRun?'read-only-v2-to-u01-g-mirror-trunk':'read-only-v2-to-u01-g-v1');
assert.equal(build.source.surfaceFlora,'6dfcb5e33583a30bc7e730e3010c4a9a2188f3e94e620caf76ce272f26685b5c');
assert.equal(sha(files.get('scenery.glb')),'b5de759d07ade14caf8d92b6ad65337afbaf355716fd659b2b14836ff75a6ed7');
const input=n=>json('studio/examples/m02/'+n+'.json');
const donorRidge=ridge?input('ridge-west.candidate'):null;
const ridgeRoute=link?input('ridge-link.candidate'):donorRidge;
if(link)assert.equal(sha(read('studio/examples/m02/ridge-link.candidate.json')),build.source.ridgeLink);
if(ridge)assert.equal(sha(read('studio/examples/m02/ridge-west.candidate.json')),build.source.ridgeWest);
const west=input('jade-west-return.geometry'),jade=input('jade-south.route').construction.stops[0],
 foot=ridge?input('silver-ridge.route').construction.stops[0]:input('silver-foothills.route').construction.stop,
 footEarth=input(ridge?'silver-ridge.earthwork':'silver-foothills.earthwork'),
 north=input('north-ring.route').construction.stop,
 mirror=input('mirror-lake.route').construction.stops.at(-1);
const m=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i])),xz=([x,,z])=>[x,z];
const origin='https://appassets.androidplatform.net';
const types={html:'text/html',js:'application/javascript',css:'text/css',json:'application/json',glb:'model/gltf-binary',gltf:'model/gltf+json',png:'image/png',wasm:'application/wasm',ktx2:'image/ktx2'};
const root='windstars.save.2',prefix=link?'windstars.u01-g-ridge-link-copy-v2.':ridge?'windstars.u01-g-ridge-west-copy-v2.':bothEnds?'windstars.u01-g-dual-end-copy-v2.':silverWest?'windstars.u01-g-silver-west-copy-v2.':trunkRun?'windstars.u01-g-mirror-trunk-copy-v2.':'windstars.u01-g-copy-v2.',own=prefix+root;
const ids=['m02.creekwind-south','m02.jade-west-return','m02.silver-ridge','m02.tide-ledge','m02.silver-foothills'];
const report={schema:'windstars.u01.g-dual-touch.v1',status:'HOLD',
 scope:link?'G L0, one vehicle from original southern station through two physical joins to the new saddle. Manual reverse only to the preceding west station. Not the foothill service or a loop.':'Same pinned production Web, sequential separate synthetic cold starts. Not a transfer between the two services. No lift, through inter-service transfer or loop claimed.',
 web:build.result,scene:build.source.world,script:sha(read(new URL(import.meta.url))),viewport:{width:844,height:390},pixelRatio:.6,
 version:'simulated appassets 0.4.0 / 26',renderer:'Chromium SwiftShader; not Android performance',
 signing:'NOT RUN',android:'NOT RUN',release:'HOLD',cases:{}};
mkdirSync(out,{mode:0o700});
const flush=()=>write(join(out,'result.json'),JSON.stringify(report,null,2)+'\n',{mode:0o600});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:[
 '--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader',
 '--disable-background-timer-throttling','--disable-backgrounding-occluded-windows','--disable-renderer-backgrounding']});
report.browser=browser.version();flush();
async function run(key){
 const isJ=key==='jade',id=ids[isJ?1:ridge?2:4],dir=isJ?-1:1,first=isJ?jade:foot,
   last=ridge?ridgeRoute.stop:isJ?west.construction.stops[0]:trunkRun?mirror:silverWest?foot:north, seam=ridge?ridgeRoute.oldM:isJ?west.measurements.lengthM:footEarth.measuredLengthM,
   goal=ridge?seam+last.sM:trunkRun?seam+input('north-ring.earthwork').measuredLengthM+mirror.sM:seam+dir*(isJ?west.map.stops[0].sM:north.sM),
   start=isJ?jade.platform.center.map((v,i)=>v+[-1.52,.015,0][i]):footEarth.dryGroundLinks[0].endXYZ.slice(0,3),
   offset=isJ?[0,0,0]:[0,18.279682575062147,115];
 const exitStop=link?{...donorRidge.stop,sM:donorRidge.oldM+donorRidge.stop.sM}:ridge||bothEnds?first:last;
 if(bothEnds)assert.equal(exitStop.id,'m02.silver-foothills.foot');
 const fixture={worldId:'windstars',saveSchemaVersion:2,
   unlocked:['windstars.base.site.meadow','windstars.base.site.mirror','windstars.base.site.jade'],
   stars:['windstars.base.star.006','windstars.base.star.021'],quests:[],items:[],visits:[],enabled:[],
   clock:{hour:10.35,elapsed:109,seed:73491,mode:0,wet:0,snow:0,flow:false},
   prefs:{quality:0,volume:0,fps:0,adaptive:false,shake:false,blur:false,flash:false},
   position:{region:isJ?'windstars.base.network.jade-valley':'windstars.base.site.meadow',layer:'L0',xyz:start.map((v,i)=>v-offset[i]),yaw:0}};
 const original=JSON.stringify(fixture),legacy=Object.fromEntries([root,'windstars.u01-copy-v2.'+root,'windstars.u01-copy-v2.wayfinding.1','windstars.wayfinding.1',...(link?['windstars.u01-g-ridge-west-copy-v2.'+root,'windstars.u01-g-ridge-west-copy-v2.wayfinding.1']:[]),...(ridge?['windstars.u01-g-dual-end-copy-v2.'+root,'windstars.u01-g-dual-end-copy-v2.wayfinding.1']:[]),...(ridge||trunkRun||silverWest?['windstars.u01-g-copy-v2.'+root,'windstars.u01-g-copy-v2.wayfinding.1']:[])].map((k,i)=>[k,i?'preserve-'+i:original]));
 const r=report.cases[key]={status:'HOLD',id,initialPosition:start,fixture:sha(original),startStop:first.id,goalStop:last.id,seamM:seam,goalM:goal,errors:[],shots:{}};
 const ctx=await browser.newContext({viewport:report.viewport,deviceScaleFactor:report.pixelRatio,isMobile:true,hasTouch:true,serviceWorkers:'block'});
 const record=(k,v)=>{r[k]=v;flush();console.log(key,k,JSON.stringify(v).slice(0,210));};
 const loaded=new Set();let version=0;
 const audit=await ctx.newPage(),p=await ctx.newPage();p.setDefaultTimeout(55000);
 const trace=[];
 const snap=async n=>{r.shots[n]=sha(await p.screenshot({path:join(out,key+'-'+n+'.png'),timeout:30000}));flush()};
 const state=()=>p.locator('#world').evaluate(c=>{
   const d=c.dataset,vec=k=>d[k]?.split(',').map(Number)??[];
   return {active:d.m02DualActive,owners:JSON.parse(d.m02DualTrains??'[]'),phase:d.m02RidePhase,
     station:d.m02Station,board:d.m02CanBoard==='true',p:vec('m02Player'),cart:vec('m02Cart'),s:+d.m02RailS,v:+d.m02Speed,
     heads:JSON.parse(d.m02RidgeHeads??'null'),target:d.m02Target??null,blocker:d.m02Blocker??null,seam:vec('m02SeamWitness'),steps:vec('m02RailMotion'),
     trunkObstacle:JSON.parse(d.m02MirrorTrunkObstacle??'null'),silver:JSON.parse(d.m02SilverWest??'null'),silverExitDenied:d.m02SilverWestExitRefused,pocket:JSON.parse(d.m02MirrorTrunk??'null'),trunkLive:JSON.parse(d.m02MirrorTrunkLive??'null'),queries:+d.m02Queries,ground:d.m02Feet==='true',body:d.m02AvatarCollider==='true'};
 });
 let idle;
 const others=q=>q.owners.filter(v=>v[0]!==id);
 const observe=async()=>{
   const q=await state();trace.push(q);
   if(idle)assert.deepEqual(others(q),idle);
   assert(!q.blocker||silverWest&&q.blocker==='m02.silver-west.true-end-buffer'&&q.s<4&&
     q.silver?.contact?.name==='m02.trunk.silver.foothill-west.01.closed-southwest'&&q.silver.contact.lookahead[1]<2.15||trunkRun&&q.blocker==='m02.mirror-trunk.true-end-buffer'&&q.s>q.pocket.portM+6,'unexpected blockage '+q.blocker);
   if(q.active)assert.equal(q.active,id);
   if(q.phase==='ride'){assert.equal(q.active,id);assert(!q.body);assert(q.steps[1]<=.052);assert(Math.abs(q.v)<=3.101);}
   return q;
 };
 const wait=async (f,label,limit=55000)=>{
   const until=Date.now()+((trunkRun||link)&&limit>=180000?Math.max(limit,1150000):limit);
   let mark=0;
   for(;;){const q=await observe();if(f(q))return q;
    if((trunkRun||ridge)&&q.phase==='ride'&&Date.now()-mark>20000){r.liveCheckpoint={label,s:q.s,v:q.v,blocker:q.blocker,trunkLive:q.trunkLive};mark=Date.now();flush();}
    if(Date.now()>until)throw Error(label+' '+JSON.stringify(q));
    await new Promise(resolve=>setTimeout(resolve,125));}
 };
 try{
  await ctx.route('**/*',route=>{
   const req=route.request(),u=new URL(req.url()),path=u.pathname.slice(1);
   if(u.origin!==origin||req.method()!=='GET'||u.search||path.includes('..')){r.errors.push('off contract');return route.abort();}
   if(path==='fixture.html')return route.fulfill({contentType:'text/html',body:'<!doctype html><title>fixture</title>'});
   if(path==='__windstars_installed_build.json'){version++;return route.fulfill({json:{versionName:'0.4.0',versionCode:26}});}
   if(!files.has(path)){r.errors.push('missing '+path.slice(0,70));return route.abort();}
   loaded.add(path);return route.fulfill({body:files.get(path),contentType:types[path.split('.').at(-1)]??'application/octet-stream'});
  });
  await audit.goto(origin+'/fixture.html');
  await audit.evaluate(o=>{
    for(const [k,v]of Object.entries(o))localStorage.setItem(k,v);
    window.writes=[];window.addEventListener('storage',e=>{if(e.storageArea===localStorage)window.writes.push(e.key);});
  },legacy);
  p.on('pageerror',e=>r.errors.push(e.message.slice(0,200)));
  p.on('console',msg=>{if(msg.type()==='error')r.errors.push(msg.text().slice(0,240))});
  await p.goto(origin+'/index.html',{waitUntil:'domcontentloaded'});
  await p.waitForFunction(()=>document.body.dataset.ready==='1'||document.querySelector('#loading')?.textContent.includes('加载失败'),null,{timeout:145000});
  const boot=await p.evaluate(()=>{
    const w=document.querySelector('#world'),d=w.dataset;
    return {link:JSON.parse(d.m02RidgeLink??'null'),ridge:JSON.parse(d.m02RidgeWest??'null'),branches:JSON.parse(d.m02Branches??'null'),ready:document.body.dataset.ready,debug:typeof window.debug,webgl:!!w.getContext('webgl2'),
     error:document.querySelector('#loading')?.textContent?.slice(0,110),lines:JSON.parse(d.m02GRegions??'[]'),
     west:d.m02JadeReturnProtectedWater,oldJade:d.m02ProtectedWater,shore:d.m02LakeProtectedWater,
     north:d.m02NorthProtected,foot:d.m02FoothillsProtected,closed:d.m02ClosedOuterPort};
  });
  record('boot',boot);
  assert(boot.ready==='1'&&boot.debug==='undefined'&&boot.webgl&&loaded.has('scenery.glb'),boot.error);
  assert.equal(boot.west,'8b1d6f210044e50b3dde0d760ab8f803b54a84dc8e8ab0c0c712d799d07d1645');
  assert.equal(boot.oldJade,'86fd3ed444e27c5d9d36268a3f5f31801be7600c9569ed321f056aeb6d4a1e6f');
  for(const [k,v] of [['shore','mirror-lake'],['north','north-ring'],['foot','silver-foothills']])
    assert.equal(boot[k],input(v+'.earthwork').protectedOld.terrainWaterRoadSha256);
  assert.equal(boot.closed,'m02.jade-west-return.future-west');
  assert.deepEqual(boot.lines.map(q=>q.owner),ids);
  assert.equal(boot.lines[1].vehicle,'m02.jade-south.cart');assert.equal(boot.lines[4].vehicle,'m02.north-ring.cart');
  assert.equal(new Set(boot.lines.flatMap(q=>q.stations)).size,link?16:ridge?15:14);
  assert.equal(boot.lines.flatMap(q=>q.seams).length,link?6:ridge?5:4);
  const spans=boot.lines.flatMap(q=>q.runs);assert.equal(new Set(spans.map(q=>q[0])).size,link?11:ridge?10:9);
  const total=spans.reduce((s,q)=>s+q[1],0);record('totalM',total);assert(Math.abs(total-323.76632-(ridge?donorRidge.additionM:0)-(link?ridgeRoute.additionM:0))<.001);
  if(ridge){
    assert.equal(boot.lines[2].vehicle,id+'.cart');
    assert.equal(boot.ridge.externalClosed,link?null:'m02.ridge-west.run.end');
    if(link){
      assert.equal(boot.link.externalClosed,'m02.ridge-link.run.end');
      assert.equal(boot.link.terrainSeal,ridgeRoute.guard.sha256);
      assert.equal(boot.link.seam,donorRidge.fullM);
      assert(boot.link.closure.faces===8&&boot.link.closure.rays===48&&boot.link.closure.driftM<.0003);
      assert.deepEqual(boot.link.bearing.map(c=>c.checks),[522,396]);
      assert(boot.link.bearing.every(c=>c.minEmbedM>.017&&c.maxEmbedM<.031));
      assert(boot.link.stop.hit>0&&boot.link.stop.hit<1&&boot.link.stop.contact.every(q=>Math.abs(q-.206)<.001));
      assert.equal(boot.lines[2].runs.length,3);
      assert.equal(boot.lines[2].seams.length,2);
      assert(boot.lines[2].seams.every(([id,gap,dot])=>gap<.001&&dot>.99985));
    }
    assert.equal(boot.ridge.terrainSeal,donorRidge.guard.sha256);
    assert.deepEqual(boot.lines[2].stations,['m02.silver-ridge.a','m02.silver-ridge.b',...(link?[donorRidge.stop.id]:[]),last.id]);
    assert(boot.branches[id].newFloorAndSupportBodies===(link?26:16)&&boot.branches[id].maxGroundErrorM<=.013);
  }
  const a=await wait(q=>q.ground&&q.body,'grounded cold entry');
  idle=others(a);record('start',a);assert.equal(idle.length,4);assert(a.owners.every(z=>z[2]===0&&z[3]===0));
  assert.equal(await p.locator('#m02-rail-controls').count(),1);
  record('restoreM',m(a.p,start));assert(r.restoreM<=.05);
  const cdp=await ctx.newCDPSession(p),box=await p.locator('#stick').boundingBox();assert(box);
  const event=(type,x,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:x===undefined?[]:[{x,y,id:17,radiusX:6,radiusY:6,force:1}]});
  async function walk(goal,tolerance){
    const x=box.x+55,y=box.y+55,until=Date.now()+60000;
    let down=false;
    try{for(;;){
      const q=await observe(),dx=goal[0]-q.p[0],dz=goal[1]-q.p[2],d=Math.hypot(dx,dz);
      if(d<=tolerance)return;assert(Date.now()<until,'walk timed out '+goal);
      const f=(d<.9?9:d<2.1?16:27)/d;
      await event(down?'touchMove':'touchStart',x+dx*f,y+dz*f);down=true;
      await new Promise(resolve=>setTimeout(resolve,d<2.1?110:155));
    }} finally{if(down)await event('touchEnd');}
  }
  if(!isJ){
    const apron=footEarth.strips.find(s=>s.kind==='approach'),access=footEarth.approaches[0],
      toe=xz(access.landAt),nose=xz(access.platformNose),old=xz(start);
    for(const u of [.92,.75,.5,.25,.055])await walk(toe.map((x,i)=>x+(old[i]-x)*u),.26);
    await walk(toe,.30);
    for(const u of [.90,.70,.48,.26]){
      const t=apron.rows[Math.round(u*(apron.rows.length-1))];await walk(xz(t.left.map((v,i)=>(v+t.right[i])/2)),.30);
    }
    await walk(nose,.30);
  }
  await walk(xz(first.platform.center),.30);
  const near=await wait(q=>q.board&&q.station===first.id&&q.active===id,'near cart');
  record('board',near);assert(near.body&&near.ground);
  const button=k=>p.locator('#m02-rail-controls [data-m02="'+k+'"]');
  await button('board').tap();
  await wait(q=>q.phase==='ride'&&q.station===first.id,'properly seated');
  let westShift=0;
  if(silverWest){
    const parked=await observe();
    assert(parked.silver.admitted&&parked.silver.innerPhysical&&parked.silver.farPhysical&&parked.silver.bearings===16);
    if(bothEnds)assert(parked.pocket?.shore&&parked.pocket.shore.bearings===4&&parked.pocket.shore.oldUnchanged);
    else assert.equal(parked.pocket,null,'no eastern construction in west candidate');
    const shift=westShift=parked.silver.shift;
    assert(Math.abs(parked.s-shift-foot.sM)<.03);
    async function hold(k,expect,title){
      const b=await button(k).boundingBox();assert(b);
      await event('touchStart',b.x+b.width/2,b.y+b.height/2);
      try{return await wait(expect,title,270000);}finally{await event('touchEnd');}
    }
    const end=await hold('back',q=>q.s<2.2&&q.v===0&&q.blocker==='m02.silver-west.true-end-buffer','real silver west terminal');
    record(bothEnds?'westEndStop':'endStop',end);
    assert(end.silver.windows[0].reverse>0&&end.silver.wheels>0);
    assert.equal(end.silver.contact.name,'m02.trunk.silver.foothill-west.01.closed-southwest');
    await button('exit').tap();
    const denied=await observe();assert.equal(denied.phase,'ride');assert.equal(denied.silverExitDenied,'closed');
    await button('auto').tap();await p.locator('#m02-rail-controls [data-m02-mode="MANUAL"]').tap();
    const dest=p.locator('#m02-rail-controls [data-m02-destination="'+first.id+'"]');await dest.tap();
    const back=await hold('forward',q=>q.station===first.id&&q.v===0&&q.s>shift+.2,'return at original foothills berth');
    record(bothEnds?'westReturnStop':'returnStop',back);
    assert(back.silver.windows[0].forward>0);
    assert(Math.abs(back.s-parked.s)<.05);
  }
  if(!silverWest||bothEnds){
  await button('auto').tap();await p.locator('#m02-rail-controls [data-m02-mode="AUTO"]').tap();
  const dest=await p.locator('#m02-rail-controls [data-m02-destination]').evaluateAll(btns=>btns.map(b=>b.dataset.m02Destination));
  assert(!dest.some(k=>k.endsWith('.future-west')||k==='m02.silver-foothills.west'));record('destinations',dest);
  await p.locator('#m02-rail-controls [data-m02-destination="'+last.id+'"]').tap();
  const live=await wait(q=>q.target===last.id&&q.v*dir>.15,'automatic control took up route');
  record('live',live);assert(live.owners.find(z=>z[0]===id)[3]>=1);
  if(!isJ&&!trunkRun){
    await p.locator('#map').tap();await p.locator('#chartIndex').tap();
    const all=p.locator('#chartAll');await all.waitFor({state:'visible'});
    if(await all.getAttribute('aria-pressed')!=='true')await all.tap();
    await p.waitForFunction(()=>document.querySelector('#chartAll')?.getAttribute('aria-pressed')==='true');
    const atlas=p.locator('canvas[data-m02-rail]');await atlas.waitFor({state:'visible'});
    const count=await atlas.getAttribute('data-m02-rail'),owner=JSON.parse(await atlas.getAttribute('data-m02-selected-atlases'));
    const paused=await observe();await snap('map');const still=await observe();
    record('map',{count,owner,heldS:paused.s});assert.equal(count,link?'14/60/4':ridge?'13/42/4':'12/32/4');assert.deepEqual(owner,[id]);assert.equal(paused.s,still.s);
    await p.locator('#close').tap();
  }
  if(link){
    const at=await wait(q=>q.s>donorRidge.oldM+.15&&q.v>.1,'old seam inside new through route',440000);
    assert(at.seam[0]>=12&&at.seam[1]<=.023);record('firstSeam',at);
  }
  const crossed=await wait(q=>(q.s-seam-westShift)*dir>.08,'physical crossing',440000);
  record('crossing',crossed);assert(crossed.v*dir>.1&&crossed.seam[0]>=12&&crossed.seam[1]<=.023);
  if(!trunkRun)await snap('crossed');
  if(link){
    assert(crossed.seam[0]>r.firstSeam.seam[0]);
    await wait(q=>q.s>=seam+6&&q.v>0,'first bearing');await snap('stone-curve');
    // Keep the existing 55s hang watchdog per waypoint, not for a 62 m
    // intervening SwiftShader leg. No game, target, speed or time-step override.
    for(const off of [16,26,36,46,56,66,68])
      await wait(q=>q.s>=seam+off&&q.v>0,'second bearing approach +'+off);
    await snap('forest-bank');
  }
  const there=await wait(q=>q.v===0&&q.station===last.id,'destination parking',380000);
  record('arrival',there);
  assert(Math.abs(there.s-goal-westShift)<.045&&there.queries>live.queries&&there.seam[1]<=.023);
  if(ridge){
    assert(there.heads.colliders===(link?31:13)&&there.heads.inMotion>0&&there.heads.maxErrorM<=.024);
    assert.deepEqual(dest,['m02.silver-ridge.a','m02.silver-ridge.b',...(link?[donorRidge.stop.id]:[]),last.id]);
  }
  const passage=trace.slice(trace.indexOf(live));
  assert(passage.every((q,i)=>q.active===id&&q.phase==='ride'&&q.v*dir>=-.001&&(!i||(q.s-passage[i-1].s)*dir>=-.015)));
  if(isJ)assert(passage.every(q=>q.v>=-1.251));
  if(trunkRun){
    assert.equal(there.pocket.commissioned,false);
    assert(there.s<there.pocket.portM);
    async function hold(name,until,label){
      const b=await button(name).boundingBox();assert(b);
      await event('touchStart',b.x+b.width/2,b.y+b.height/2);
      try{return await wait(until,label,180000);}finally{await event('touchEnd');}
    }
    const cap=await hold('forward',q=>q.s>(bothEnds?there.pocket.shore.m+4:there.pocket.portM+7)&&q.v===0,'physical pocket endpoint');
    record('endStop',cap);assert(cap.s<=there.pocket.endM+.03&&cap.trunkLive.forward>0&&cap.trunkLive.wheels>0);
    if(bothEnds){
      // Runtime assigns this blocker ID ONLY by equality with the actual
      // mounted shore cap handle, not by a generic scene obstacle name.
      assert(cap.trunkLive.shoreForward>0&&cap.blocker==="m02.mirror-trunk.true-end-buffer"&&cap.trunkLive.cap>0);
    }
    await button('exit').tap();
    const denied=await observe();assert.equal(denied.phase,'ride');assert(!denied.station);
    await button('auto').tap();await p.locator('#m02-rail-controls [data-m02-mode="AUTO"]').tap();
    await p.locator('#m02-rail-controls [data-m02-destination="'+exitStop.id+'"]').tap();
    if(bothEnds)record('returnTarget',await wait(q=>q.target===exitStop.id,'named original Silver berth accepted',30000));
    const back=await wait(q=>q.s<there.pocket.portM-.15&&q.v<-.1,'same cart return across physical join',180000);
    record('backAcross',back);assert(back.trunkLive.reverse>0);if(bothEnds)assert(back.trunkLive.shoreReverse>0);
    const returnStop=await wait(q=>q.v===0&&q.station===exitStop.id,'return to the original audited berth',bothEnds?900000:180000);
    record('returnStop',returnStop);assert(Math.abs(returnStop.s-(bothEnds?westShift+first.sM:there.s))<.05);
    await snap('return');
  }
  if(ridge){
    await button('exit').tap();
    const step=await wait(q=>q.phase==='walk'&&q.ground&&q.body&&q.station===last.id,'new ridge platform');
    assert(m(xz(step.p),xz(last.platform.center))<.15);record('newPlatform',step);await snap(link?'saddle':'west');
    await button('board').tap();
    await wait(q=>q.phase==='ride'&&q.station===last.id,'west berth reboard');
    await button('auto').tap();await p.locator('#m02-rail-controls [data-m02-mode="MANUAL"]').tap();
    await p.locator('#m02-rail-controls [data-m02-destination="'+exitStop.id+'"]').tap();
    const backStart=trace.length,b=await button('back').boundingBox();assert(b);
    await event('touchStart',b.x+b.width/2,b.y+b.height/2);
    try{
      const returned=await wait(q=>q.s<seam-.12&&q.v<-.1,'manual across ridge boundary',800000);
      assert(returned.seam[0]>there.seam[0]&&returned.seam[1]<=.023);record('backAcross',returned);
      const stop=await wait(q=>q.station===exitStop.id&&q.v===0,'named return berth',480000);
      assert(Math.abs(stop.s-exitStop.sM)<.045&&stop.heads.inMotion>there.heads.inMotion&&stop.heads.maxErrorM<=.024);
      record('returnStop',stop);
      if(link){
         const back=trace.slice(backStart);
         assert(back.every((q,i)=>q.phase==='ride'&&q.active===id&&q.v<=.001&&q.v>=-1.251&&(!i||q.s<=back[i-1].s+.015)));
         record('drivenM',{automatic:there.s-near.s,manual:there.s-stop.s,extensionEachPass:there.s-seam,
           oldWestDepartureM:seam-stop.s,unriddenOverrun:ridgeRoute.fullM-there.s});
      }
    }finally{await event('touchEnd');}
  }
  }
  await button('exit').tap();
  const landed=await wait(q=>q.phase==='walk'&&q.ground&&q.body&&q.station===exitStop.id,'supported exit');
  record('landed',landed);assert(m(xz(landed.p),xz(exitStop.platform.center))<.15);
  await snap('exit');
  const auditRecord=await audit.evaluate(({legacy,key})=>({changed:Object.keys(legacy).filter(k=>localStorage.getItem(k)!==legacy[k]),
    writes:window.writes,copy:JSON.parse(localStorage.getItem(key))}),{legacy,key:own});
  assert.deepEqual(auditRecord.changed,[]);assert(auditRecord.writes.length&&auditRecord.writes.every(k=>k?.startsWith(prefix)));
  assert.deepEqual(auditRecord.copy.stars,fixture.stars);
  record('oldSlots',{unchanged:Object.keys(legacy).length,privateWrites:auditRecord.writes.length,copyStars:auditRecord.copy.stars.length,versionRequests:version});
  assert.deepEqual(r.errors,[]);r.status='PASS Web joint berth-to-berth, grounded exit, original unchanged';
 }catch(e){
  r.error=e.message.slice(0,360);r.last=trace.at(-1)??null;await snap('hold').catch(()=>{});
  throw e;
 }finally{
   const data=JSON.stringify(trace)+'\n';write(join(out,key+'-trace.json'),data,{mode:0o600});
   r.trace={samples:trace.length,sha256:sha(data),otherCartsHeld:idle?.length??0};
   flush();await ctx.close();
 }
}
try{for(const key of cases)await run(key);report.status=link?'PASS Web automatic through both ridge joins, manual back to Ridge West; no release':ridge?'PASS Web automatic ridge-west and manual reverse; no release':bothEnds?'PASS both constructions in one same-cart run; no release':silverWest?'PASS Web silver west engineering pocket, no external release':trunkRun?'PASS Web engineering pocket only, no external release':cases.length===2?'PASS Web G, two independent seams':'PASS Web G only listed seam';flush();}
finally{await browser.close();}
