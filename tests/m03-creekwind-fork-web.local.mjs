// Offline Edge/Chromium QA. Run one pair only after the performance lane is idle.
// node tests/m03-creekwind-fork-web.local.mjs --plan
// node tests/m03-creekwind-fork-web.local.mjs --run <build-label> <day|dusk> <new-capture-label>
import assert from 'node:assert/strict';
import {resolve,join,sep,extname} from 'node:path';
import {readFileSync as read,writeFileSync as write,existsSync,mkdirSync,realpathSync} from 'node:fs';
import {host,fixture,T,saves,sha,url} from './m03-creekwind-host.local.mjs';
import {runDir,pair} from './m03-creekwind-web-build.local.mjs';
const [cmd='--plan',tag,time='day',capture]=process.argv.slice(2);
assert(['--plan','--run'].includes(cmd)&&['day','dusk'].includes(time));
const inputs=resolve(process.env.M03_INPUTS??'../../inputs');
// The recovery host has a radial dead zone. The verified public parent
// uses a fixed 55 px center and a linear 39 px reach.
const entry=read('src/main.ts','utf8');
const radial=entry.includes('const k=gain(x,y,.12)');
assert(radial||entry.includes('r = Math.max(39, hypot(x, y))'),'unknown stick transform');
const m=await host(inputs),f=fixture(m),{cw,phys,game}=f;
const main=cw.ways.find(w=>w.id==='cw-main'),west=cw.ways.find(w=>w.id==='cw-west');
assert.deepEqual(main.points[80],west.points[0]);
const start=main.points[74].slice(0,3);
start[1]+=.015;
const yaw=-.67, hour=time==='day'?10.35:19.25;
const waypoints=[main.points[80],west.points[7],main.points[80],start].map(p=>p.slice(0,3));
const old=saves(m,start,yaw,hour),copy=m.copyPrefix+m.SLOT;
const gap=(p,target)=>Math.hypot(p[0]-target[0],p[2]-target[2]);
function joystick(p,target) {
  const x=target[0]-p[0],z=target[2]-p[2],d=Math.hypot(x,z);
  const r=d<.75?.47:.65;
  return {x:(x*Math.cos(yaw)+z*Math.sin(yaw))*r/d,
    y:(z*Math.cos(yaw)-x*Math.sin(yaw))*r/d};
}
// Mirror src/main.ts default boom and two-finger sensitivity only for
// planning. The actual boom may shorten near scenery or solid geometry.
const spread=128, closeBoom=6.25-spread*.019;
function framing(xyz,boom=6.25) {
  const cam=new T.PerspectiveCamera(53,1000/650,.05,1000);
  cam.rotation.set(-.115,-yaw,0,'YXZ');
  cam.position.set(...xyz).add(new T.Vector3(0,1.46,0)).addScaledVector(cam.getWorldDirection(new T.Vector3()),-boom);
  cam.updateMatrixWorld();
  const at=new T.Vector3(293.55,21.12242,111.42),d=cam.position.distanceTo(at);
  const center=at.add(new T.Vector3(0,.78,0)).project(cam);
  assert(Math.abs(center.x)<1&&Math.abs(center.y)<1&&Math.abs(center.z)<1);
  return {boom,distanceM:d,nominalLensNdc:center.toArray()};
}
const views={approach:framing(start),fork:framing(waypoints[0]),
  close:framing(waypoints[0],closeBoom),cliff:framing(waypoints[1])};
assert(views.close.distanceM<9&&views.approach.distanceM<20);
const walkPlan={scope:'Native Adventure and unobstructed camera projections only, no browser events or occlusion test',
  start,yaw,hour,waypoints,views,stick:radial?'radial':'linear'};
try {
  game.warp(...start,-yaw);
  const d=new T.Vector3();
  for(let i=0;i<24;i++)game.tick(d,false,false,yaw);
  let ticks=0,distance=0;
  for(const target of waypoints) {
    while(gap(game.p.toArray(),target)>.22) {
      const a=joystick(game.p.toArray(),target),r=Math.hypot(a.x,a.y);
      const u=Math.min(1,(r-.12)/.88),gain=radial?u*(.74+.26*u)/r:1;
      d.set(a.x*Math.cos(yaw)-a.y*Math.sin(yaw),0,a.x*Math.sin(yaw)+a.y*Math.cos(yaw)).multiplyScalar(gain);
      const last=game.p.clone();game.tick(d,false,false,yaw);
      distance+=last.distanceTo(game.p);
      assert(++ticks<1800&&phys.grounded&&!phys.wall&&!game.swim);
    }
    d.setScalar(0);
    for(let i=0;i<20;i++)game.tick(d,false,false,yaw);
    assert(gap(game.p.toArray(),target)<.33);
  }
  Object.assign(walkPlan,{movingTicks:ticks,movingM:distance,end:game.p.toArray()});
} finally {phys.world.free()}
if(cmd==='--plan'){
  console.log(JSON.stringify({status:'PASS_NATIVE_INPUT_PLAN',walkPlan,browser:'NOT RUN'}));
  process.exit(0);
}

const dir=runDir(tag),manifest=pair(dir);
assert(/^[a-z0-9][a-z0-9-]{0,32}$/.test(capture??''));
const out=join(dir,'capture-'+time+'-'+capture);
assert(!existsSync(out));mkdirSync(out);
const scratch=join(out,'tmp');mkdirSync(scratch);
process.env.TMPDIR=process.env.TEMP=process.env.TMP=scratch;
const {chromium}=await import('playwright');
const origin=new URL(url).origin;
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css',
  '.json':'application/json','.wasm':'application/wasm','.glb':'model/gltf-binary','.png':'image/png',
  '.jpg':'image/jpeg','.webp':'image/webp','.mp3':'audio/mpeg','.ogg':'audio/ogg','.wav':'audio/wav',
  '.ktx2':'image/ktx2','.svg':'image/svg+xml','.gltf':'model/gltf+json'};
const report={status:'HOLD',entry:url,scope:'Private isolated Web, synthetic save at existing fork, trusted touch. No train ride or Android test.',
  manifest,walkPlan,passes:[],faults:[]};
const flush=()=>write(join(out,'receipt.json'),JSON.stringify(report,null,2)+'\n');
flush();
const exe=process.env.CHROMIUM_BIN??(process.platform==='win32'?'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe':undefined);
let browser;
async function check(mode) {
  const web=realpathSync(join(dir,mode));
  assert(web.startsWith(dir+sep));
  const cx=await browser.newContext({viewport:{width:1000,height:650},deviceScaleFactor:1,
    hasTouch:true,isMobile:true,serviceWorkers:'block',acceptDownloads:false});
  try {
    const pass={mode,frames:[],shots:[],keys:[],events:[]};
    report.passes.push(pass);flush();
    await cx.route('**/*',async route=>{
      const u=new URL(route.request().url());
      if(u.origin!==origin){report.faults.push('external request blocked');return route.abort()}
      try {
        const path=resolve(web,'.'+decodeURIComponent(u.pathname));
        if(!path.startsWith(web+sep)||!realpathSync(path).startsWith(web+sep))throw Error('outside build');
        return await route.fulfill({body:read(path),contentType:mime[extname(path)]??'application/octet-stream'});
      } catch {
        if(!['/favicon.ico','/sw.js','/__windstars_installed_build.json'].includes(u.pathname))
          report.faults.push('missing '+u.pathname);
        return route.fulfill({status:404});
      }
    });
    await cx.addInitScript(({url,old})=>{
      if(location.href!==url||window!==window.top)return;
      if(!sessionStorage.getItem('fork-seeded')){
        for(const [k,v] of Object.entries(old))localStorage.setItem(k,v);
        sessionStorage.setItem('fork-seeded','1');
      }
      window.forkPointerLog=[];
      for(const type of ['pointerdown','pointerup','pointercancel'])
        addEventListener(type,e=>window.forkPointerLog.push({type,trusted:e.isTrusted,
          touch:e.pointerType==='touch',stick:!!e.target.closest?.('#stick')}),true);
    },{url,old});
    const page=await cx.newPage(),cdp=await cx.newCDPSession(page);
    page.on('pageerror',e=>report.faults.push(String(e.message).slice(0,180)));
    await page.goto(url,{waitUntil:'domcontentloaded',timeout:90000});
    await page.waitForFunction(()=>document.body.dataset.ready==='1'||
      document.querySelector('#loading')?.textContent?.includes('加载失败'),null,{timeout:240000,polling:350});
    assert.equal(await page.locator('body').getAttribute('data-ready'),'1');
    const state=()=>page.locator('#world').evaluate(c=>{
      const hero=c.c03ReadOnly,yard=JSON.parse(c.dataset.m02UnifiedYard??'null');
      return {p:hero?.p??yard?.dock?.player,grounded:hero?.grounded??yard?.dock?.grounded,
        busy:hero?.busy??yard?.occupiedAvatar,action:hero?.action??null,
        renderer:hero?.renderer??null,colliders:hero?.colliders??null,bodies:hero?.bodies??null,
        lod:c.dataset.m03CreekwindForkLod??null,
        fork:JSON.parse(c.dataset.m03CreekwindFork??'null')?.status??null};
    });
    async function settle(){
      const deadline=Date.now()+40000;
      for(;;){
        const s=await state();
        if(s.p?.every(Number.isFinite)&&s.grounded&&!s.busy&&(s.action===null||s.action==='idle'))return s;
        assert(Date.now()<deadline,'could not establish ordinary idle footing');
        await page.waitForTimeout(180);
      }
    }
    async function shot(label) {
      const s=await settle();
      assert.equal(s.fork,mode==='on'?'MOUNTED_VISUAL_ONLY':null);
      if(mode==='off')assert.equal(s.lod,null);
      else if(label==='close')assert.equal(s.lod,'0','near detail missing at zoom');
      else assert(['0','1'].includes(s.lod),'fork disappeared in viewing range');
      assert.equal(report.faults.length,0);
      const filename=mode+'-'+label+'.png';
      const data=await page.screenshot({path:join(out,filename),timeout:45000});
      pass.shots.push({label,filename,sha256:sha(data),...s});flush();
      return s;
    }
    const first=await shot('approach');
    assert(gap(first.p,start)<.15&&Math.abs(first.p[1]-start[1])<.12,'save resolved to different location');
    const bearing=await page.locator('#world').evaluate(c=>JSON.parse(c.dataset.m03CreekwindFork??'null'));
    if(mode==='on'){
      assert.deepEqual(bearing.before,bearing.after);
      assert.equal(bearing.bearings.length,3);
      assert(bearing.bearings.every(b=>b.hits.length===13&&b.edge>=1&&b.hits.every(h=>h.normalY>=.94)));
      pass.bearing=bearing;
    }else assert.equal(bearing,null);
    const stick=await page.locator('#stick').boundingBox();
    assert(stick?.width>30&&stick.height>30);
    const send=(type,q)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:q?[{
      x:stick.x+(radial?stick.width*(.5+q.x*.355):55+q.x*39),
      y:stick.y+(radial?stick.height*(.5+q.y*.355):55+q.y*39),id:1}]:[]});
    async function pinch(open) {
      const width=open?0:spread;
      const points=w=>[1,-1].map((sign,i)=>({id:10+i,x:500+sign*(55+w*.5),y:320}));
      const onCanvas=await page.evaluate(pts=>pts.every(({x,y})=>
        document.elementFromPoint(x,y)?.id==='world'),[...points(0),...points(spread)]);
      assert(onCanvas,'camera gesture would hit a control');
      const touch=(type,touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints});
      await touch('touchStart',points(width));
      try {
        for(let i=1;i<=4;i++)await touch('touchMove',points(width+(open?1:-1)*i*spread/4));
      } finally {await touch('touchEnd',[])}
      await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(null)))));
    }
    for(const [i,target] of waypoints.entries()){
      const deadline=Date.now()+130000;
      let held=false,s=await state(),best=gap(s.p,target),movingAt=Date.now();
      try {
        while(gap(s.p,target)>.25){
          assert(Date.now()<deadline,'walking timed out');
          assert(!s.busy&&s.p.every(Number.isFinite)&&Math.abs(s.p[1]-target[1])<1.15);
          assert(!report.faults.length);
          if(!held)await send('touchStart',joystick(s.p,target));
          else await send('touchMove',joystick(s.p,target));
          held=true;
          await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>r(null))));
          const last=s;
          s=await state();pass.frames.push({leg:i,p:s.p,grounded:s.grounded});
          assert(gap(last.p,s.p)<1,'unexpected displacement');
          const d=gap(s.p,target);
          if(d<best-.03){movingAt=Date.now();best=d}
          assert(Date.now()-movingAt<24000,'no walking progress');
        }
      } finally {if(held)await send('touchEnd')}
      const stop=await shot(['fork','cliff-path','back-at-fork','return'][i]);
      assert(gap(stop.p,target)<.50);
      if(i===0){
        await pinch(true);
        const detail=await shot('close');
        assert(gap(detail.p,stop.p)<.055,'zoom moved avatar');
        await pinch(false);
      }
    }
    pass.events=await page.evaluate(()=>window.forkPointerLog);
    assert(pass.events.every(e=>e.trusted&&e.touch&&e.type!=='pointercancel'));
    for(const type of ['pointerdown','pointerup']){
      assert.equal(pass.events.filter(e=>e.type===type&&e.stick).length,waypoints.length);
      assert.equal(pass.events.filter(e=>e.type===type&&!e.stick).length,4);
    }
    const storage=await page.evaluate(({old,copy})=>({keys:Object.fromEntries(
      Object.entries(old).map(([k,v])=>[k,localStorage.getItem(k)===v])),
      hasCopy:!!localStorage.getItem(copy)}),{old,copy});
    assert(Object.values(storage.keys).every(Boolean)&&storage.hasCopy);
    pass.keys=storage.keys;
    pass.hasCopy=storage.hasCopy;
    pass.returnGapM=gap(first.p,pass.shots.at(-1).p);
    pass.sampledWalkM=pass.frames.reduce((s,r,i,a)=>s+gap(r.p,i?a[i-1].p:first.p),0);
    assert(pass.sampledWalkM>12&&pass.returnGapM<.5);
    flush();
  } finally {await cx.close()}
}
try {
  browser=await chromium.launch({headless:true,executablePath:exe,timeout:60000});
  for(const mode of ['off','on'])await check(mode);
  const [a,b]=report.passes.map(p=>p.shots[0]);
  assert(gap(a.p,b.p)<.055&&Math.abs(a.p[1]-b.p[1])<.035);
  assert.notEqual(a.sha256,b.sha256);
  if(a.colliders!==null||b.colliders!==null) {
    assert.equal(a.colliders,b.colliders);assert.equal(a.bodies,b.bodies);
  }
  assert.equal(report.faults.length,0);
  report.status='PASS_WEB_ENTRY_AND_TOUCH_ONLY';
  report.visualReview='PENDING: compare raw frames for contact, occlusion, LOD and color';
} catch(e) {
  report.error=String(e.message).replaceAll(process.cwd(),'.').slice(0,420);
  throw e;
} finally {
  await browser?.close().catch(()=>{});
  flush();console.log(report.status);
}
