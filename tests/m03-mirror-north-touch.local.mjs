// Future Edge check, separate from the offline plan. Default execution
// never loads Playwright. Keep every capture and original log private.
// --preflight BUILD [NEW_JSON]     no browser
// --run BUILD day|dusk collect|avoid NEW_LABEL     after exclusive release
import assert from 'node:assert/strict';
import {existsSync,mkdirSync,readFileSync as read,readdirSync,realpathSync,writeFileSync as write} from 'node:fs';
import {join,resolve,sep,extname} from 'node:path';
import {url,sha} from './m03-creekwind-host.local.mjs';
import {bank,x,z,radius,history} from './m03-mirror-north-world.local.mjs';
import {runDir,verify} from './m03-mirror-north-build.local.mjs';
import {hours,modes,plan,route,stick} from './m03-mirror-north-plan.local.mjs';

const [cmd='--preflight',tag,time,choice,label]=process.argv.slice(2);
assert(['--preflight','--run'].includes(cmd));
const dir=runDir(tag),raw=read(join(dir,'matrix.json')),matrix=JSON.parse(raw);
assert.equal(matrix.status,'PASS_MIRROR_NORTH_UNIFIED_WEB_MATRIX');
for(const [p,h] of Object.entries(matrix.files))assert.equal(sha(read(p)),h,p);
const receipt={status:'PASS_OFFLINE_UI_CONTRACT',entry:url,build:sha(raw),
  harness:sha(read(new URL(import.meta.url))),modes:{},browser:'NOT RUN',touch:'NOT RUN',
  screenshots:'NOT RUN',device:'NOT RUN',visualReview:'NOT RUN'};
const tokens=['m02Player','m02Station','m02RailS','m02Speed','m02CanBoard','m02DualActive',
  'm02DualTrains','m02Unified','m02AvatarCollider','m02Feet','m02RidePhase','m02RideRevision',
  'm02Destination','m02Mode','m02-rail-controls','windstars.u01-g-m02-unified-copy-v2.'];
for(const mode of modes){
  const checked=verify(dir,mode);
  assert.deepEqual(checked,matrix.runs[mode]);
  const root=join(dir,mode),a=join(root,'assets');
  const js=readdirSync(a).filter(f=>f.endsWith('.js')).map(f=>read(join(a,f),'utf8')).join('\n');
  for(const s of tokens)assert(js.includes(s),s);
  for(const s of ['m03MirrorNorth','m03.mirror-north.moon-arc','m03MirrorNorthLod'])
    assert.equal(js.includes(s),mode==='north',s);
  const html=read(join(root,'index.html'),'utf8');
  for(const id of ['world','stick','photo','back','toast'])assert(new RegExp('id=["\\x27]?'+id+'\\b').test(html),id);
  receipt.modes[mode]={inventory:checked.sha256,tokens,moonArc:!!checked.north};
}
if(cmd==='--preflight'){
  if(time)write(time,JSON.stringify(receipt,null,2)+'\n',{flag:'wx'});
  console.log(receipt.status,receipt.build,'browser NOT RUN');
  process.exit(0);
}
assert.equal(process.env.WS_M02_UNIFIED_CHROME_RELEASED,'1','an exclusive browser slot is required');
assert(Object.hasOwn(hours,time)&&['collect','avoid'].includes(choice)&&/^[a-z][a-z0-9-]{0,24}$/.test(label??''));
const {report,seeds}=await plan(tag);
const out=join(dir,'touch-'+time+'-'+choice+'-'+label);
assert(!existsSync(out));mkdirSync(out);
const tmp=join(out,'tmp');mkdirSync(tmp);
process.env.TMP=process.env.TEMP=process.env.TMPDIR=tmp;
const trial={status:'HOLD',source:receipt,clock:hours[time],choice,passes:[],faults:[],
  android:'NOT RUN',visualReview:'PENDING',scope:'Fresh isolated contexts. The original service, same-car reboarding and the original dry path only.'};
const flush=()=>write(join(out,'receipt.json'),JSON.stringify(trial,null,2)+'\n');
flush();
const mime={'.html':'text/html;charset=utf-8','.js':'text/javascript;charset=utf-8','.css':'text/css',
  '.json':'application/json','.glb':'model/gltf-binary','.gltf':'model/gltf+json','.wasm':'application/wasm',
  '.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.svg':'image/svg+xml','.ktx2':'image/ktx2',
  '.ogg':'audio/ogg','.mp3':'audio/mpeg','.wav':'audio/wav','.woff2':'font/woff2'};
const collect=choice==='collect',origin=new URL(url).origin;
let browser;
async function check(mode){
  const root=realpathSync(join(dir,mode));
  assert.equal(root,join(dir,mode));
  const {old,copy,stars}=seeds[time];
  const pass={mode,stops:[],travel:0,screens:[],minSampledCenterM:Infinity};
  trial.passes.push(pass);flush();
  const ctx=await browser.newContext({viewport:{width:850,height:460},deviceScaleFactor:1,
    hasTouch:true,isMobile:true,serviceWorkers:'block',acceptDownloads:false});
  try{
    await ctx.route('**/*',async r=>{
      const u=new URL(r.request().url());
      if(u.origin!==origin){trial.faults.push('external request');return r.abort()}
      try{
        const file=resolve(root,'.'+decodeURIComponent(u.pathname));
        assert(file.startsWith(root+sep)&&realpathSync(file).startsWith(root+sep));
        return await r.fulfill({body:read(file),contentType:mime[extname(file)]??'application/octet-stream'});
      }catch{
        if(!['/sw.js','/favicon.ico','/__windstars_installed_build.json'].includes(u.pathname))
          trial.faults.push('missing '+u.pathname);
        return r.fulfill({status:404});
      }
    });
    await ctx.addInitScript(({url,old})=>{
      if(window!==window.top||location.href!==url||sessionStorage.getItem('mirror-fixture'))return;
      for(const [k,v] of Object.entries(old))localStorage.setItem(k,v);
      sessionStorage.setItem('mirror-fixture','1');
      window.mirrorInputs=[];
      for(const name of ['pointerdown','pointerup','pointercancel'])addEventListener(name,e=>{
        window.mirrorInputs.push([name,e.isTrusted,e.pointerType,!!e.target.closest?.('#stick')]);
      },true);
    },{url,old});
    const page=await ctx.newPage(),cdp=await ctx.newCDPSession(page);
    page.on('pageerror',e=>trial.faults.push(e.message.slice(0,160)));
    page.on('console',m=>{if(m.type()==='error'&&!m.text().includes('Failed to load resource'))
      trial.faults.push(m.text().slice(0,180))});
    await page.goto(url,{waitUntil:'domcontentloaded',timeout:90000});
    await page.waitForFunction(()=>document.body.dataset.ready==='1',null,{timeout:240000,polling:350});
    await page.evaluate(copy=>{
      window.mirrorPickups=[];
      const t=document.querySelector('#toast'),c=document.querySelector('#world');
      new MutationObserver(()=>{
        if(t.textContent==='星光  +1')window.mirrorPickups.push({p:c.dataset.m02Player,
          phase:c.dataset.m02RidePhase,stars:JSON.parse(localStorage.getItem(copy)??'{}').stars});
      }).observe(t,{characterData:true,childList:true,subtree:true});
    },copy);
    const key=k=>page.locator('#m02-rail-controls [data-m02="'+k+'"]:visible');
    const state=()=>page.locator('#world').evaluate(c=>{
      const d=c.dataset,j=k=>JSON.parse(d[k]??'null');
      return {xyz:d.m02Player?.split(',').map(Number),station:d.m02Station,phase:d.m02RidePhase,
        active:d.m02DualActive,owners:j('m02Unified')?.owners,trains:j('m02DualTrains'),rev:+d.m02RideRevision,
        s:+d.m02RailS,v:+d.m02Speed,board:d.m02CanBoard==='true',ground:d.m02Feet==='true',
        collider:d.m02AvatarCollider==='true',swim:document.querySelector('#run')?.textContent==='潜水',
        marker:j('m03MirrorNorth')?.status??null,lod:d.m03MirrorNorthLod??null};
    });
    async function wait(test,ms=110000){
      const start=Date.now();
      for(;;){
        const s=await state();assert.deepEqual(trial.faults,[]);
        if(test(s))return s;
        if(Date.now()-start>ms){pass.stalled=s;throw Error('route state timeout')}
        await page.waitForTimeout(150);
      }
    }
    async function storage(done){
      const state=await page.evaluate(({keys,copy})=>({old:keys.map(k=>localStorage.getItem(k)),
        value:localStorage.getItem(copy)}),{keys:Object.keys(old),copy});
      assert.deepEqual(state.old,Object.values(old));assert(state.value);
      const current=JSON.parse(state.value),want=[...stars];
      if(done&&collect)want.push(history.controls.starId);
      assert.deepEqual([...current.stars].sort(),want.sort());
      assert.equal(current.clock.hour,hours[time]);
      assert.equal(current.clock.flow,false);
      return {legacy:state.old.map(sha),copy:sha(state.value)};
    }
    pass.before=await wait(s=>s.board&&s.ground&&s.station===report.site);
    const owner=pass.before.active;
    assert(owner&&owner===pass.before.owners[0]&&pass.before.owners.length===3);
    assert(Math.hypot(...pass.before.xyz.map((v,i)=>v-report.start[i]))<.20);
    pass.pre=await storage(false);flush();
    await key('board').tap();
    await wait(s=>s.phase==='ride'&&s.rev===1&&s.active===owner);
    await key('auto').tap();
    await page.locator('#m02-rail-controls [data-m02-mode="AUTO"]:visible').tap();
    await page.locator('#m02-rail-controls [data-m02-destination="'+bank+'"]:visible').tap();
    pass.park=await wait(s=>{
      assert(s.phase==='ride'&&s.active===owner);
      return s.station===bank&&s.v===0&&Math.abs(s.s-report.stationM)<.08;
    },500000);
    await key('exit').tap();
    pass.left=await wait(s=>s.phase==='walk'&&s.collider&&s.ground);
    assert(Math.hypot(...pass.left.xyz.map((v,i)=>v-history.physical.alight[i]))<.30);
    const rect=await page.locator('#stick').boundingBox();assert(rect);
    let last=pass.left.xyz,id=20;
    async function walk(goal,tol=.36){
      const until=Date.now()+110000;
      let held=false;
      try{
        for(;;){
          const s=await state();assert.deepEqual(trial.faults,[]);
          assert(s.collider&&s.xyz?.every(Number.isFinite)&&!s.swim&&s.phase==='walk');
          const step=Math.hypot(...s.xyz.map((v,i)=>v-last[i]));
          assert(step<3);pass.travel+=step;last=s.xyz;
          const clearance=Math.hypot(s.xyz[0]-x,s.xyz[2]-z)-radius;
          pass.minSampledCenterM=Math.min(pass.minSampledCenterM,clearance);
          assert(clearance>.8&&Date.now()<until);
          if(s.ground&&Math.hypot(s.xyz[0]-goal[0],s.xyz[2]-goal[1])<tol)break;
          const d=stick(rect,s.xyz,goal);
          await cdp.send('Input.dispatchTouchEvent',{type:held?'touchMove':'touchStart',
            touchPoints:[{x:d.clientX,y:d.clientY,id}]});
          held=true;await page.waitForTimeout(130);
        }
      }finally{
        if(held){await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});id++}
      }
      await page.waitForTimeout(240);
      const s=await wait(q=>q.ground&&q.collider&&q.phase==='walk');
      assert(Math.hypot(s.xyz[0]-goal[0],s.xyz[2]-goal[1])<.50);
      pass.stops.push({goal,xyz:s.xyz,marker:s.marker,lod:s.lod});flush();
    }
    async function shot(label){
      const s=await state();
      assert(s.ground&&s.collider&&s.phase==='walk'&&!s.swim);
      assert.equal(s.marker,mode==='north'?'VISUAL_ONLY':null);
      if(mode==='north')assert(['0','1'].includes(s.lod));else assert.equal(s.lod,null);
      const file=mode+'-'+label+'.png';
      const bytes=await page.screenshot({path:join(out,file),timeout:45000});
      pass.screens.push({file,xyz:s.xyz,lod:s.lod,sha256:sha(bytes)});flush();
    }
    const targets=route(collect);
    for(const [i,goal] of targets.entries()){
      await walk(goal);
      if(i===5)await shot('approach');
      if(i===6)await shot('seventh');
    }
    if(collect)await shot('dry');
    await page.locator('#photo').tap();
    await page.waitForFunction(()=>document.body.classList.contains('lens'));
    await shot('lens');
    await page.locator('#back').tap();
    await page.waitForFunction(()=>!document.body.classList.contains('lens'));
    pass.outbound=pass.travel;
    for(const goal of targets.slice(0,-1).reverse())await walk(goal);
    await walk([pass.left.xyz[0],pass.left.xyz[2]],.28);
    await wait(s=>s.board&&s.active===owner);
    await key('board').tap();
    pass.back=await wait(s=>s.phase==='ride'&&s.rev===3&&s.active===owner);
    assert.equal(pass.back.station,bank);assert.deepEqual(pass.back.trains,pass.park.trains);
    const {events,pickups}=await page.evaluate(()=>({events:window.mirrorInputs,pickups:window.mirrorPickups}));
    assert(events.length&&events.every(([type,trusted,pointer])=>trusted&&pointer==='touch'&&type!=='pointercancel'));
    pass.stickPresses=events.filter(e=>e[0]==='pointerdown'&&e[3]).length;
    assert(pass.stickPresses>=targets.length);assert.equal(pickups.length,collect?1:0);
    if(collect)assert(pickups[0].phase==='walk'&&pickups[0].stars.includes(history.controls.starId));
    pass.pickups=pickups;pass.after=await storage(true);
    assert.deepEqual(pass.pre.legacy,pass.after.legacy);assert.deepEqual(trial.faults,[]);flush();
  }finally{await ctx.close()}
}
try{
  const {chromium}=await import('playwright');
  browser=await chromium.launch({headless:true,chromiumSandbox:true,channel:'msedge',timeout:60000,
    args:['--mute-audio','--disable-background-networking']});
  trial.browserVersion=browser.version();
  for(const mode of modes)await check(mode);
  const [a,b]=trial.passes;
  assert.equal(a.screens.length,b.screens.length);assert.deepEqual(a.pre.legacy,b.pre.legacy);
  for(const [i,s] of a.screens.entries()){
    assert(Math.hypot(...s.xyz.map((v,j)=>v-b.screens[i].xyz[j]))<.65);
    assert.notEqual(s.sha256,b.screens[i].sha256);
  }
  trial.status='PASS_ENTRY_TOUCH_ONLY';
}catch(e){
  trial.error=String(e.message).replaceAll(process.cwd(),'.').slice(0,400);throw e;
}finally{
  await browser?.close().catch(()=>{});flush();console.log(trial.status);
}
