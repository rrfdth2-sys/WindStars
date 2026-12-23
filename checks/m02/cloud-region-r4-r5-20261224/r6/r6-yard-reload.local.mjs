import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {chromium} from '../windstars-forge-continuous/node_modules/playwright/index.mjs';
import {readFileSync as read,writeFileSync as write,readdirSync,statSync,mkdirSync} from 'node:fs';
import {extname,join,resolve} from 'node:path';
const mode=process.argv[2]??'world',web=resolve('c03-composite-r6-on'),out=resolve('c03-composite-r6-seated-reload'),origin='https://appassets.androidplatform.net';
mkdirSync(out,{recursive:true});
const hash=b=>createHash('sha256').update(b).digest('hex'),files=readdirSync(web,{recursive:true}).sort().flatMap(name=>{const p=join(web,name),s=statSync(p);return s.isFile()?[{name,bytes:s.size,sha256:hash(read(p))}]:[]});
const manifest=JSON.parse(read(web+'.receipt.json')).result.sha256;assert.equal(hash(JSON.stringify(files)),manifest);
assert.equal(hash(read(join(web,'liora.glb'))),'c2b450c4da6da32c73ddd0527d7e95f69133e4d8b05be9b4452778aa74aa4588');
let obj=JSON.parse(read('yard-synthetic-save.json','utf8'));if(mode==='world')obj.position=null;
const seed=JSON.stringify(obj);
const browser=await chromium.launch({executablePath:resolve('../windstars-s6b/.studio-build/tmp/chromium'),headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-background-timer-throttling','--disable-renderer-backgrounding']});
const ctx=await browser.newContext({viewport:{width:850,height:470},deviceScaleFactor:.42,isMobile:true,hasTouch:true,serviceWorkers:'block'});
const receipt={status:'HOLD',assetManifest:manifest,android:'NOT RUN',mode,records:[],errors:[],networkFailures:[]};
const flush=()=>write(join(out,'receipt.json'),JSON.stringify(receipt,null,2)+'\n');
await ctx.addInitScript(({origin,seed})=>{if(location.origin!==origin)return;
 const key='windstars.save.2',old={[key]:seed,'wind-stars-v1':JSON.stringify({open:[0,1],found:[5,20]}),'windstars.backup.pre2':JSON.stringify({open:[0],found:[5]}),'windstars.backup.import':seed,['windstars.u01-g-copy-v2.'+key]:seed,['windstars.u01-g-ridge-link-copy-v2.'+key]:seed};
 if(!sessionStorage.getItem('c03-seed')){for(const [k,v] of Object.entries(old))localStorage.setItem(k,v);sessionStorage.setItem('c03-seed','1');}
 window.__old=old;window.__actions=[];window.__inputs=[];
 const tick=()=>{const v=document.querySelector('#world')?.c03ReadOnly;if(v){const prev=window.__actions.at(-1);if(!prev||prev.action!==v.action||prev.pose!==v.pose||prev.charge!==v.charge)window.__actions.push({time:performance.now(),...v});}requestAnimationFrame(tick);};requestAnimationFrame(tick);
 for(const name of ['pointerdown','pointerup'])document.addEventListener(name,e=>window.__inputs.push({name,trusted:e.isTrusted,target:e.target.closest('button')?.id??e.target.closest('[data-yard]')?.dataset.yard??e.target.id}),true);
},{origin,seed});
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.wasm':'application/wasm','.png':'image/png','.glb':'model/gltf-binary'};
await ctx.route('**/*',r=>{const u=new URL(r.request().url());if(u.origin!==origin)return r.abort();const p=join(web,decodeURIComponent(u.pathname));if(!p.startsWith(web+'/'))return r.abort();try{return r.fulfill({body:read(p),contentType:mime[extname(p)]??'application/octet-stream'});}catch{return r.fulfill({status:404});}});
const page=await ctx.newPage(),cdp=await ctx.newCDPSession(page);page.setDefaultTimeout(120000);page.on('pageerror',e=>receipt.errors.push(String(e)));page.on('response',r=>{if(r.status()>=400)receipt.networkFailures.push([r.url(),r.status()]);});
const wait=(fn,arg,timeout=180000)=>page.waitForFunction(fn,arg,{timeout,polling:150});
const get=()=>page.evaluate(()=>{const c=document.querySelector('#world');return ({hero:c.c03ReadOnly,cold:c.forgeColdReadOnly?.()??null,yard:JSON.parse(c.dataset.m02UnifiedYard??'null'),shaft:JSON.parse(c.dataset.m02TideShaft??'null'),caps:JSON.parse(c.dataset.m02RecoveredForge??'null'),rail:c.dataset.m02RidePhase,labels:[document.querySelector('#Q').title,document.querySelector('#E').title],name:document.querySelector('#name').textContent});});
const record=async(label,shot=false)=>{const x={label,...await get()};receipt.records.push(x);flush();console.log(label,x.hero?.action,x.hero?.p);return x;};
const tap=async id=>{const r=await page.evaluate(id=>{const e=document.querySelector(id);if(!e)return null;const b=e.getBoundingClientRect(),x=b.x+b.width/2,y=b.y+b.height/2;return {x,y,hit:e.contains(document.elementFromPoint(x,y)),disabled:!!e.disabled}},id);assert(r?.hit&&!r.disabled,JSON.stringify({id,r}));await touch('touchStart',r.x,r.y);await touch('touchEnd',r.x,r.y);};
const touch=(type,x,y,id=1)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y,id}]});
async function ready(){await wait(()=>document.body.dataset.ready==='1'||document.querySelector('#loading')?.textContent.includes('加载失败'),null,240000);const status=await page.evaluate(()=>({ready:document.body.dataset.ready||null,loading:document.querySelector('#loading')?.textContent||null}));assert.equal(status.ready,'1',JSON.stringify(status));}
try{
 await page.goto(origin+'/index.html',{waitUntil:'domcontentloaded'});await ready();
 const startup=await record('boot-new-model',true);assert(startup.cold?.retained===52211&&startup.cold.buffersEnabled);assert(startup.hero.bones>30&&startup.hero.clips.length===28&&startup.hero.courtSkills);assert(!startup.hero.busy);
 assert(!await page.evaluate(()=>document.querySelector('#c03-skill-mode').disabled));
 if(mode==='world'){
   const step=async(label,work)=>{try{await work();receipt.records.push({label,status:'PASS'});}catch(e){receipt.records.push({label,status:'HOLD',error:String(e)});}flush();};
   const idle=()=>wait(()=>{const o=document.querySelector('#world').c03ReadOnly;return o.grounded&&o.anim==='idle'},null,90000);
   await step('actual-grounded-stick-movement',async()=>{
     await idle();const before=await record('before-movement'),p=before.hero.p;
     assert(before.hero.grounded&&before.cold.cold&&before.cold.activeForge===2);
     const stick=await page.evaluate(()=>{const e=document.querySelector('#stick'),b=e.getBoundingClientRect(),x=b.x+b.width/2,y=b.y+b.height*.25;return {x,y,hit:e.contains(document.elementFromPoint(x,y))};});assert(stick.hit);
     await touch('touchStart',stick.x,stick.y,12);
     try{
       await wait(p=>{const c=document.querySelector('#world').c03ReadOnly;return c.grounded&&Math.hypot(c.p[0]-p[0],c.p[2]-p[2])>=1;},p,240000);
       const moving=await record('moving-grounded');assert(moving.cold.cold&&moving.cold.activeForge===2&&moving.cold.buffersEnabled);
       receipt.movedM=Math.hypot(moving.hero.p[0]-p[0],moving.hero.p[2]-p[2]);
     }finally{await touch('touchEnd',stick.x,stick.y,12);}
     await idle();const stopped=await record('stopped-grounded');
     assert(stopped.cold.cold&&stopped.cold.activeForge===2&&stopped.cold.buffersEnabled);
     assert(stopped.cold.checks>before.cold.checks&&stopped.cold.queries>before.cold.queries);
   });
   await step('normal-attack',async()=>{await idle();const n=await page.evaluate(()=>window.__actions.length);await tap('#attack');await wait(n=>window.__actions.slice(n).some(x=>x.action==='slash1'),n,45000);await record('slash');});
 }else{
   const yard=()=>page.locator('#world').evaluate(c=>JSON.parse(c.dataset.m02UnifiedYard??'null'));
   const awaitYard=async(label,predicate,ms=180000)=>{const t=Date.now();for(;;){const q=await yard();assert.deepEqual(receipt.errors,[]);if(q&&predicate(q))return q;if(Date.now()-t>ms)throw Error(label);await new Promise(r=>setTimeout(r,220));}};
   const a=await awaitYard('yard ground',q=>q.grounded&&!q.mine.moving);assert(a.receiver.bufferEnabled&&a.receiver.bufferSolid&&!a.routeGrant);
   const tapY=n=>tap('#m02-unified-yard-controls [data-yard="'+n+'"]');
   await tapY('call');const arrived=await awaitYard('arrival',q=>q.status==='rider-confirmation'&&q.v===0&&!q.mine.moving,480000);assert.equal(arrived.mine.id,a.mine.id);await record('summoned',true);
   await tapY('deploy');const opened=await awaitYard('ramp',q=>q.dock.open&&q.dock.physicalPlate&&q.dock.bodyFixed);const ramp=await record('ramp-open');assert(ramp.cold.cold&&ramp.cold.activeForge===2&&ramp.cold.buffersEnabled&&ramp.cold.addedFar>0);
   const {edge,sill}=opened.dock,leg=sill.map((v,i)=>v-edge[i]),l=Math.hypot(leg[0],leg[2]),dir=[leg[0]/l,leg[2]/l];
   const b=await page.evaluate(()=>document.querySelector('#stick').getBoundingClientRect().toJSON()),x=b.x+b.width/2+dir[0]*16,y=b.y+b.height/2+dir[1]*16;
   await touch('touchStart',x,y,12);try{await awaitYard('board',q=>q.dock.grounded&&(q.dock.player[0]-edge[0])*dir[0]+(q.dock.player[2]-edge[2])*dir[1]>l+.22&&Math.abs(q.dock.player[1]-sill[1])<.08,240000);}finally{await touch('touchEnd',x,y,12)}
   const walked=await record('walk-in',true);assert(walked.cold.cold&&walked.cold.activeForge===2&&walked.cold.buffersEnabled);await tapY('sit');const seated=await awaitYard('seat',q=>q.dock.seat.phase==='seated'&&q.occupiedAvatar);assert.deepEqual(seated.mine,arrived.mine);const seat=await record('seated-new-character',true);assert(seat.cold.cold&&seat.cold.activeForge===2&&seat.cold.buffersEnabled);
   const saved=()=>page.evaluate(()=>({legacy:Object.fromEntries(Object.keys(window.__old).map(k=>[k,localStorage.getItem(k)])),copy:localStorage.getItem('windstars.u01-g-m02-unified-copy-v2.windstars.save.2'),park:localStorage.getItem('windstars.m02-unified-yard.park.v1'),vehicles:JSON.parse(document.querySelector('#world').dataset.m02DualTrains??'null')}));
   const before=await saved();assert(before.copy);assert.equal(before.park,null);receipt.beforeReload=before;flush();
   await page.reload({waitUntil:'domcontentloaded'});await ready();
   const after=await awaitYard('safe original floor after seated reload',q=>q.grounded&&q.dock.grounded&&q.recovery?.landing,120000);const floor=after.recovery.landing;
   assert(floor.dry&&Math.abs(floor.gapM)<.055&&floor.normalY>=.96&&floor.support==='m02.ridge-tide.exchange.board');assert(!after.occupiedAvatar&&!after.dock.open&&!after.dock.physicalPlate&&!after.dock.bodyFixed);assert.equal(after.mine.id,a.mine.id);assert(!after.routeGrant&&after.receiver.closed&&after.receiver.bufferEnabled);
   const post=await saved();assert.deepEqual(post.legacy,before.legacy);assert.equal(post.park,before.park);assert.deepEqual(post.vehicles,before.vehicles);const reloaded=await record('seated-real-reload-safe-floor');assert(reloaded.cold.cold&&reloaded.cold.activeForge===2&&reloaded.cold.buffersEnabled);receipt.afterReload={floor,save:post};flush();

 }
 receipt.actions=await page.evaluate(()=>window.__actions);receipt.inputs=await page.evaluate(()=>window.__inputs);receipt.keys=await page.evaluate(()=>Object.fromEntries(Object.entries(window.__old).map(([k,v])=>[k,localStorage.getItem(k)===v])));assert(Object.values(receipt.keys).every(Boolean));assert.deepEqual(receipt.errors,[]);assert.deepEqual(receipt.networkFailures,[]);receipt.status=receipt.records.some(x=>x.status==='HOLD')?'HOLD_PARTIAL_ACTUAL_SKILLS':'PASS_COMPOSITE_REAL_SEATED_RELOAD_'+mode.toUpperCase();flush();
}catch(e){receipt.error=String(e.stack??e);try{receipt.actions=await page.evaluate(()=>window.__actions);receipt.inputs=await page.evaluate(()=>window.__inputs);await record('last-state',true);}catch{}flush();throw e;}
finally{await browser.close();}
