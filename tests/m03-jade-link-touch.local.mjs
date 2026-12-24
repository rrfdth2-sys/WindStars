// Planned Edge acceptance, isolated synthetic profiles. Preflight does not
// load Playwright. Do not launch until a browser slot is explicitly released.
// --preflight BUILD [NEW_JSON]   or   --run BUILD day|night NEW_LABEL
import assert from 'node:assert/strict';
import {existsSync,mkdirSync,readFileSync as read,readdirSync,realpathSync,writeFileSync as write} from 'node:fs';
import {join,resolve,sep,extname} from 'node:path';
import {build} from 'esbuild';
import {createRequire} from 'node:module';
import {url,sha,saves} from './m03-creekwind-host.local.mjs';
import {runDir,verify} from './m03-jade-link-build.local.mjs';
import {targets,labels} from './m03-jade-link-route.local.mjs';
const [cmd='--preflight',tag,time,label]=process.argv.slice(2);
const modes=['off','jade'],hours={day:10.35,night:21.25};
const station=JSON.parse(read('studio/examples/m02/jade-west-return.geometry.json')).construction.stops[0];
const owner='m02.jade-mirror.intertie.passage';
const entry=read('src/main.ts','utf8'),radial=entry.includes('const k=gain(x,y,.12)');
assert(radial?entry.includes('rect.width*.355'):entry.includes('r = Math.max(39, hypot(x, y))'));
function stick(box,p,goal){
  const dx=goal[0]-p[0],dz=goal[1]-p[2],d=Math.hypot(dx,dz);
  assert(d>0);
  const r=(d<.45?12:d<.9?16:d<2?20:25)/39;
  const x=r*dx/d,y=r*dz/d;
  return {clientX:box.x+(radial?box.width*(.5+x*.355):55+x*39),
    clientY:box.y+(radial?box.height*(.5+y*.355):55+y*39)};
}
async function synthetic(){
  const compiled=await build({stdin:{contents:`
    export {migrate,OLD,ORIGINAL,RESTORE,SLOT} from "./src/core/save";
    export {copyPrefix,prepareV2Copy} from "./src/core/u01-v2-copy";`,
    loader:'ts',resolveDir:process.cwd()},bundle:true,write:false,format:'cjs',platform:'node',
    define:{'import.meta.env':'{"VITE_WS_M02_UNIFIED":"1"}'},logLevel:'silent'});
  const mod={exports:{}};
  new Function('module','exports','require',compiled.outputFiles[0].text)(mod,mod.exports,createRequire(import.meta.url));
  const m=mod.exports,keys={},inputs={},copy=m.copyPrefix+m.SLOT;
  for(const [label,hour] of Object.entries(hours)){
    const old=saves(m,station.platform.center.map((v,i)=>v+(i===1?.015:0)),0,hour);
    const s=JSON.parse(old[m.SLOT]);s.position.region='windstars.base.network.jade-valley';
    old[m.SLOT]=JSON.stringify(s);
    old['windstars.u01-g-jade-mirror-copy-v2.'+m.SLOT]=JSON.stringify({...s,visits:['windstars.test.previous']});
    const map=new Map(Object.entries(old)),memory={get length(){return map.size},key:i=>[...map.keys()][i]??null,
      getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,String(v)),removeItem:()=>assert.fail(),clear:()=>assert.fail()};
    const test=m.prepareV2Copy(memory,url);test.confirm(true,[],test.book.data.position);
    assert.equal(map.get(copy),old[m.SLOT]);for(const [k,v] of Object.entries(old))assert.equal(map.get(k),v);
    keys[label]=Object.values(old).map(sha);inputs[label]={old,copy,stars:s.stars};
  }
  return {keys,inputs};
}
const {keys,inputs}=await synthetic();
assert(['--preflight','--run'].includes(cmd));
const dir=runDir(tag),raw=read(join(dir,'matrix.json')),matrix=JSON.parse(raw);
assert.equal(matrix.status,'PASS_JADE_LINK_BUILD_MATRIX');
for(const [p,h] of Object.entries(matrix.files))assert.equal(sha(read(p)),h,p);
const receipt={status:'PASS_JADE_OFFLINE_UI_CONTRACT',entry:url,build:sha(raw),
  harness:sha(read(new URL(import.meta.url))),modes:{},keys,hours,targets,stick:radial?"radial":"linear",browser:'NOT RUN',touch:'NOT RUN',
  screenshots:'NOT RUN',device:'NOT RUN',visualReview:'NOT RUN'};
const tokens=['m02Player','m02Station','m02RailS','m02Speed','m02CanBoard','m02DualActive',
  'm02DualTrains','m02Unified','m02AvatarCollider','m02Feet','m02RidePhase','m02RideRevision',
  'm02JadeMirror','m02Cart','m02-rail-controls','windstars.u01-g-m02-unified-copy-v2.'];
for(const mode of modes){
  const checked=verify(dir,mode);
  assert.deepEqual(checked,matrix.runs[mode]);
  const root=join(dir,mode),a=join(root,'assets');
  const js=readdirSync(a).filter(f=>f.endsWith('.js')).map(f=>read(join(a,f),'utf8')).join('\n');
  for(const s of tokens)assert(js.includes(s),s);
  assert.equal(js.includes('141.03000,8.62000,203.62000'),mode==='jade');
  const html=read(join(root,'index.html'),'utf8');
  for(const id of ['world','stick','photo','back','route','en'])assert(new RegExp('id=["\\x27]?'+id+'\\b').test(html),id);
  receipt.modes[mode]={inventory:checked.sha256,tokens,captions:!!checked.jade};
}
if(cmd==='--preflight'){
  if(time)write(time,JSON.stringify(receipt,null,2)+'\n',{flag:'wx'});
  console.log(receipt.status,receipt.build,'browser NOT RUN');
  process.exit(0);
}
assert.equal(process.env.WS_M02_UNIFIED_CHROME_RELEASED,'1','an exclusive browser slot is required');
assert(Object.hasOwn(hours,time)&&/^[a-z][a-z0-9-]{0,24}$/.test(label??''));
const out=join(dir,'touch-'+time+'-'+label);
assert(!existsSync(out));mkdirSync(out);
const tmp=join(out,'tmp');mkdirSync(tmp);
process.env.TMP=process.env.TEMP=process.env.TMPDIR=tmp;
const trial={status:'HOLD',source:receipt,clock:hours[time],passes:[],faults:[],
  android:'NOT RUN',visualReview:'PENDING',scope:'Fresh isolated contexts. The original service, same-car reboarding and the original dry path only.'};
const flush=()=>write(join(out,'receipt.json'),JSON.stringify(trial,null,2)+'\n');
flush();
const mime={'.html':'text/html;charset=utf-8','.js':'text/javascript;charset=utf-8','.css':'text/css',
  '.json':'application/json','.glb':'model/gltf-binary','.gltf':'model/gltf+json','.wasm':'application/wasm',
  '.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.svg':'image/svg+xml','.ktx2':'image/ktx2',
  '.ogg':'audio/ogg','.mp3':'audio/mpeg','.wav':'audio/wav','.woff2':'font/woff2'};
const origin=new URL(url).origin;
let browser;
async function check(mode){
  const root=realpathSync(join(dir,mode));
  assert.equal(root,join(dir,mode));
  const {old,copy,stars}=inputs[time];
  const pass={mode,stops:[],travel:0,screens:[],hud:[]};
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
      if(window!==window.top||location.href!==url||sessionStorage.getItem('jade-fixture'))return;
      for(const [k,v] of Object.entries(old))localStorage.setItem(k,v);
      sessionStorage.setItem('jade-fixture','1');
      window.jadeInputs=[];
      for(const name of ['pointerdown','pointerup','pointercancel'])addEventListener(name,e=>{
        window.jadeInputs.push([name,e.isTrusted,e.pointerType,!!e.target.closest?.('#stick')]);
      },true);
    },{url,old});
    const page=await ctx.newPage(),cdp=await ctx.newCDPSession(page);
    page.on('pageerror',e=>trial.faults.push(e.message.slice(0,160)));
    page.on('console',m=>{if(m.type()==='error'&&!m.text().includes('Failed to load resource'))
      trial.faults.push(m.text().slice(0,180))});
    await page.goto(url,{waitUntil:'domcontentloaded',timeout:90000});
    await page.waitForFunction(()=>document.body.dataset.ready==='1',null,{timeout:240000,polling:350});
    const key=k=>page.locator('#m02-rail-controls [data-m02="'+k+'"]:visible');
    const state=()=>page.locator('#world').evaluate(c=>{
      const d=c.dataset,j=k=>JSON.parse(d[k]??'null');
      return {xyz:d.m02Player?.split(',').map(Number),station:d.m02Station,phase:d.m02RidePhase,
        active:d.m02DualActive,owners:j('m02Unified')?.owners,trains:j('m02DualTrains'),rev:+d.m02RideRevision,
        s:+d.m02RailS,v:+d.m02Speed,board:d.m02CanBoard==='true',ground:d.m02Feet==='true',
        collider:d.m02AvatarCollider==='true',swim:document.querySelector('#run')?.textContent==='潜水',
        caption:document.querySelector('#route')?.textContent,layer:document.querySelector('#en')?.textContent?.split(' ')[0],
        cart:d.m02Cart,jade:j('m02JadeMirror'),lens:document.body.classList.contains('lens')};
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
    async function storage(){
      const state=await page.evaluate(({keys,copy})=>({old:keys.map(k=>localStorage.getItem(k)),
        value:localStorage.getItem(copy)}),{keys:Object.keys(old),copy});
      assert.deepEqual(state.old,Object.values(old));assert(state.value);
      const current=JSON.parse(state.value),want=[...stars];
      assert.deepEqual([...current.stars].sort(),want.sort());
      assert.equal(current.clock.hour,hours[time]);
      assert.equal(current.clock.flow,false);
      return {legacy:state.old.map(sha),copy:sha(state.value)};
    }
    pass.before=await wait(s=>s.board&&s.ground&&s.station===station.id);
    assert.equal(pass.before.active,owner);assert.equal(pass.before.owners.length,3);
    assert(Math.hypot(...pass.before.xyz.map((v,i)=>v-station.platform.center[i]))<.20);
    pass.pre=await storage();flush();
    function still(s){
      assert.deepEqual(s.trains,pass.before.trains);assert.equal(s.cart,pass.before.cart);
      assert.equal(s.station,station.id);assert.equal(s.s,pass.before.s);assert.equal(s.v,0);
      assert(s.jade.held&&!s.jade.authorized&&!s.jade.handed&&!s.jade.ready&&s.jade.retired===0);
      assert(s.jade.device.phase==='closed'&&s.jade.device.readings.every(t=>t.locked&&!t.steel));
    }
    await key('board').tap();
    pass.park=await wait(s=>s.phase==='ride'&&s.rev===1&&s.active===owner);
    still(pass.park);await key('exit').tap();
    pass.left=await wait(s=>s.phase==='walk'&&s.rev===2&&s.collider&&s.ground);
    still(pass.left);assert(Math.hypot(...pass.left.xyz.map((v,i)=>v-station.platform.center[i]))<.20);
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
          still(s);assert(Date.now()<until);
          if(s.xyz[2]<=197.25)assert(Math.hypot(s.xyz[0]-176,s.xyz[2]-194)-.633-.3>.8);
          if(s.caption!==pass.hud.at(-1)?.caption)pass.hud.push({xyz:s.xyz,caption:s.caption,layer:s.layer});
          const gap=Math.hypot(s.xyz[0]-goal[0],s.xyz[2]-goal[1]);
          if(s.ground&&gap<tol)break;
          if(gap<.04){await page.waitForTimeout(50);continue}
          const d=stick(rect,s.xyz,goal);
          await cdp.send('Input.dispatchTouchEvent',{type:held?'touchMove':'touchStart',
            touchPoints:[{x:d.clientX,y:d.clientY,id}]});
          held=true;await page.waitForTimeout(gap<.85?70:120);
        }
      }finally{
        if(held){await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});id++}
      }
      await page.waitForTimeout(240);
      const s=await wait(q=>q.ground&&q.collider&&q.phase==='walk');
      assert(Math.hypot(s.xyz[0]-goal[0],s.xyz[2]-goal[1])<.50);
      still(s);pass.stops.push({goal,xyz:s.xyz,caption:s.caption,layer:s.layer});flush();
    }
    async function shot(label){
      const s=await state();
      assert(s.ground&&s.collider&&s.phase==='walk'&&!s.swim);
      still(s);
      const file=mode+'-'+label+'.png';
      const bytes=await page.screenshot({path:join(out,file),timeout:45000});
      pass.screens.push({file,xyz:s.xyz,caption:s.caption,lens:s.lens,sha256:sha(bytes)});flush();
    }
    for(const [i,goal] of targets.entries()){
      const tag=labels[i];
      await walk(goal,goal[1]>199 ? .145 : .26);
      const s=await state();
      if(tag==='crest'||tag==='back-crest'){
        assert.equal(s.layer,'L0');assert.equal(s.caption.includes('栖月桥'),mode==='jade');
        await shot(tag);
      }
      if(tag==='entrance'){assert.equal(s.layer,'L0');await shot(tag)}
      if(tag==='photo'){
        assert.equal(s.layer,'L-1');assert(s.xyz[2]>=173.55&&s.xyz[2]<174.65);
        assert.equal(s.caption.includes('听水洞摄影点'),mode==='jade');
        await shot('covered');pass.outbound=pass.travel;
        await page.locator('#photo').tap();
        await wait(q=>q.lens&&!q.caption.includes('听水洞摄影点'));
        await shot('lens');await page.locator('#back').tap();
        await wait(q=>!q.lens&&q.ground&&q.caption.includes('听水洞摄影点')===(mode==='jade'));
      }
    }
    await wait(s=>s.board&&s.active===owner);
    await key('board').tap();
    pass.back=await wait(s=>s.phase==='ride'&&s.rev===3&&s.active===owner);
    still(pass.back);
    const events=await page.evaluate(()=>window.jadeInputs);
    assert(events.length&&events.every(([type,trusted,pointer])=>trusted&&pointer==='touch'&&type!=='pointercancel'));
    pass.stickPresses=events.filter(e=>e[0]==='pointerdown'&&e[3]).length;
    assert(pass.stickPresses>=targets.length-2);
    pass.after=await storage();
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
  }
  trial.status='PASS_ENTRY_TOUCH_ONLY';
}catch(e){
  trial.error=String(e.message).replaceAll(process.cwd(),'.').slice(0,400);throw e;
}finally{
  await browser?.close().catch(()=>{});flush();console.log(trial.status);
}
