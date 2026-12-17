import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync as read,readdirSync,lstatSync,mkdirSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
const [web,out]=process.argv.slice(2),sha=b=>createHash('sha256').update(b).digest('hex'),j=p=>JSON.parse(read(p));
const build=j(web+'.receipt.json'), files=new Map(),data=readdirSync(web,{recursive:true}).sort().flatMap(name=>{
 const f=join(web,name),st=lstatSync(f);assert(!st.isSymbolicLink());
 if(!st.isFile())return [];
 const b=read(f);files.set(name,b);return [{name,bytes:b.length,sha256:sha(b)}];
});
assert.equal(sha(JSON.stringify(data)),build.result.sha256);assert.equal(data.length,build.result.files);
assert.equal(build.source.passenger,'1527778d8bcd11f51ca18e149acbf445e217be8f12ff9bd27f2101db1182a7ea');
assert.equal(build.source.publicRoute,false);
const origin='https://appassets.androidplatform.net';
const report={coldAndroid:"NOT RUN",schema:'windstars.m02.passenger.autocold.touch.v1',status:'HOLD',build:build.result,android:'NOT RUN',authorization:false,stage:'opening',samples:[],errors:[]};
mkdirSync(out,{mode:0o700});const flush=()=>writeFileSync(join(out,'result.json'),JSON.stringify(report,null,2)+'\n',{mode:0o600});
const launch=()=>chromium.launch({executablePath:process.env.CHROMIUM,args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-background-timer-throttling','--disable-backgrounding-occluded-windows','--disable-renderer-backgrounding']});
let browser=await launch();
let ctx=await browser.newContext({viewport:{width:844,height:390},deviceScaleFactor:.6,isMobile:true,hasTouch:true,serviceWorkers:'block'});
let page=await ctx.newPage(),cdp=await ctx.newCDPSession(page);
const MIME={html:'text/html',js:'application/javascript',css:'text/css',json:'application/json',glb:'model/gltf-binary',gltf:'model/gltf+json',png:'image/png',wasm:'application/wasm',ktx2:'image/ktx2'};
const routeExact=ctx=>ctx.route('**/*',route=>{
 const req=route.request(),u=new URL(req.url()),path=u.pathname.slice(1);
 if(u.origin!==origin||u.search||req.method()!=='GET')return route.abort();
 if(path==='__windstars_installed_build.json')return route.fulfill({json:{versionName:'0.4.0',versionCode:26}});
 if(!files.has(path))return route.abort();
 return route.fulfill({body:files.get(path),contentType:MIME[path.split('.').at(-1)]??'application/octet-stream'});
});
await routeExact(ctx);
await page.addInitScript(()=>{
 const dummy={fixture:'real user save must never be read or modified'};
 localStorage.setItem("windstars.save.2",JSON.stringify(dummy));localStorage.setItem("windstars.u01-g-copy-v2.windstars.save.2","preserve");
});
const capture=()=>{page.on('pageerror',e=>{report.errors.push(e.message);flush();});
page.on('console',e=>{if(e.type()==='error'&&!e.text().includes("ERR_FAILED")){report.errors.push(e.text().slice(0,400));flush();}});};capture();
const state=()=>page.evaluate(()=>JSON.parse(document.getElementById('world').dataset.m02PassengerLong??'null'));
const ok=async(fn,stage,limit=145000)=>{
 report.stage=stage;flush();const until=Date.now()+limit;
 for(let n=0;;n++){
  const r=await state();
  if(r&&n%6===0){report.samples.push(r);flush();}
  if(r&&fn(r)){report.samples.push(r);flush();return r;}
  if(Date.now()>until)throw Error(stage+' '+JSON.stringify(r));
  await page.waitForTimeout(140);
 }
};
const touch=(type,p)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:p?[p]:[]});
const center=async id=>{const a=await page.locator(id).boundingBox();assert(a,id);return {x:a.x+a.width/2,y:a.y+a.height/2,id:1};};
const tap=async id=>{await touch('touchStart',await center(id));await touch('touchEnd');};
const shot=async n=>page.screenshot({path:join(out,n+'.png')});
async function boot(){
 await page.goto(origin+'/index.html',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>document.body.dataset.ready==='1'||document.querySelector('#loading')?.textContent.includes('加载失败'),null,{timeout:145000});
 const boot=await page.evaluate(()=>({ready:document.body.dataset.ready,error:document.querySelector('#loading')?.textContent,webgl:!!document.querySelector('#world')?.getContext('webgl2'),debug:typeof window.debug,hold:JSON.parse(document.querySelector("#world")?.dataset.m02PassengerLongHold??"null")}));
 assert.equal(boot.ready,'1',boot.error);assert(boot.webgl&&boot.debug==='undefined');return boot;
}
async function walkAndBoard(side){
 const arrival=await ok(s=>s.rider==='walk'&&s.station?.endsWith('.'+side),'actual '+side+' dry ground entrance');
 assert.equal(arrival.floor,false);
 await shot(side+'-natural-ground');
 const access=j('studio/examples/m02/passenger-long-lab.approaches.json')[side==='west'?0:1];
 const groundYaw=Math.atan2(-access.vector[0],access.vector[1]);
 const stick=await center('#stick');
 async function walkTo([X,Z],done,label,precision=false){
    report.stage=label;flush();const until=Date.now()+95000;
    await touch('touchStart',stick);
    try {
      for(let n=0;;n++){
       const a=await state();if(done(a))return a;
       if(Date.now()>until)throw Error(label+' '+JSON.stringify(a));
       const dx=X-a.pose[0],dz=Z-a.pose[2],distance=Math.hypot(dx,dz)||1;
       const strength=precision?Math.min(20,Math.max(5,distance*14)):Math.min(39,Math.max(8,distance*23));
       const x=(dx*Math.cos(groundYaw)+dz*Math.sin(groundYaw))/distance;
       const y=(dx*Math.sin(groundYaw)-dz*Math.cos(groundYaw))/distance;
       await touch('touchMove',{...stick,x:stick.x+strength*x,y:stick.y-strength*y});
       if(n%6===0){report.samples.push(a);flush();}
       await page.waitForTimeout(155);
      }
    } finally {await touch('touchEnd');}
 }
 const [hx,hz]=access.begin,deckM=[hx-access.vector[0]*.50,hz-access.vector[1]*.50];
  const deck=await walkTo(deckM,q=>Math.hypot(q.pose[0]-deckM[0],q.pose[2]-deckM[1])<.46&&q.pose[1]>access.top-.12,'walk actual '+side+' ramp and onto connected station deck');
 const [X,,Z]=side==='west'?deck.westDoorFoot:deck.eastDoorFoot;
 let approached;
 for(let i=0;i<3;i++){
   await walkTo([X,Z],q=>q.floor&&q.rider==='walk'&&Math.hypot(q.pose[0]-X,q.pose[2]-Z)<.15,'walk along actual west platform to coach door',true);
   // Let the real controller settle after touchEnd, rather than click while its
   // joystick velocity carries the player out of the interaction radius.
   await page.waitForTimeout(450);
   const settled=await state();
   if(settled.floor&&settled.rider==='walk'&&Math.hypot(settled.pose[0]-X,settled.pose[2]-Z)<.32){approached=settled;break;}
 }
 assert(approached,side+' player failed to settle inside real boarding ownership');
 await tap('#m02-p-board');await ok(p=>p.rider==='ride','real boarding transition');
 await shot(side+'-aboard');
 return {arrival,deck,approached};
}
try{
 report.boot=await boot();
 report.west=await walkAndBoard('west');
 await page.locator('#m02-p-auto').isEnabled().then(x=>assert(x,'automatic command unavailable'));
 await tap('#m02-p-auto');
 report.arrived=await ok(s=>s.auto?.status==='arrived'&&s.v===0&&s.station?.endsWith('.east'),'actual auto east berth',650000);
 assert.equal(report.arrived.s,152.69659390442672);
 await tap('#m02-p-exit');await ok(s=>s.rider==='walk'&&s.floor&&s.coldSaved==='east','real dismount and checkpoint at east berth');
 await shot('auto-east-validated-dismount');
 const legacy=await page.evaluate(()=>[localStorage.getItem('windstars.save.2'),localStorage.getItem('windstars.u01-g-copy-v2.windstars.save.2')]);
 assert.deepEqual(legacy,['{"fixture":"real user save must never be read or modified"}','preserve']);
 report.oldSlotsUnchanged=2;
 const storage=await ctx.storageState(),source=storage.origins.find(x=>x.origin===origin);
 const checkpoint=source?.localStorage.find(x=>x.name==='windstars.m02-passenger-long-autocold.berth.1');
 assert(checkpoint);const d=JSON.parse(checkpoint.value);assert.equal(d.berth,'east');assert.deepEqual(Object.keys(d).sort(),['berth','catalog','schema','train']); 
 // Close the browser process; only one normal on-disk checkpoint equivalent
 // crosses into a new process. No session data, player position or save fixture.
 await ctx.close();await browser.close();
 browser=await launch();
 ctx=await browser.newContext({viewport:{width:844,height:390},deviceScaleFactor:.6,isMobile:true,hasTouch:true,serviceWorkers:'block',
 storageState:{cookies:[],origins:[{origin,localStorage:[checkpoint]}]}});
 await routeExact(ctx);page=await ctx.newPage();cdp=await ctx.newCDPSession(page);capture();
 report.coldBoot=await boot();
 report.cold=await ok(s=>s.cold==='east'&&s.rider==='walk'&&s.station?.endsWith('.east')&&s.v===0,'different process, east parked and player on original terrain');
 assert.equal(report.cold.floor,false);assert.equal(report.cold.s,report.arrived.s);assert.equal(report.cold.riderLeg,0);assert.equal(report.cold.auto.status,'idle');
 report.east=await walkAndBoard('east');
 await tap('#m02-p-test-block');await ok(s=>s.obstacle===true,'test collider in actual Rapier host');
 await tap('#m02-p-auto');
 report.blocked=await ok(s=>s.auto?.status==='held'&&s.v===0&&s.s<report.cold.s-2,'reverse physical obstacle stop',650000);
 assert.equal(report.blocked.auto.reason,'m02.passenger.physical-obstruction');
 assert(report.blocked.s>79&&report.blocked.s<87);
 assert(report.blocked.nativeSweeps>100&&report.blocked.headChecks>100);
 await page.waitForTimeout(1300);
 const after=await state();assert.equal(after.s,report.blocked.s);assert.equal(after.v,0);assert.equal(after.auto.status,'held');
 assert.equal(after.routeGrant,false);report.status='PASS';flush();await shot('blocked-real-obstacle');
}catch(e){report.error=String(e);flush();throw e;}
finally{await ctx.close();await browser.close();}
