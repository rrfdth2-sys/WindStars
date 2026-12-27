// Restore only the original synthetic exterior input. Honor all real movement and UI guards.
import assert from 'node:assert/strict';
import {readFileSync as read,writeFileSync as write,mkdirSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
process.umask(0o077);
const [version,base,input,out]=process.argv.slice(2);
assert(['83','85'].includes(version)&&out);
const root=resolve(base,version,'WindStars-R8-'+version);
const sha=b=>createHash('sha256').update(b).digest('hex');
const launch=join(root,'play.mjs');
const pin=version==='85'?['74636e77a3f098b42e6fe417f2eec1a813604585810327d8b762460331e9a5b8','c38473ffcd8e8e2d63ac82e57908296b4c81cf4928c32fff820eec01b61f9754']:['cc910f7a4ddcfb309dc9e33370ec793102057cbf6a648fa16e1fba5c45c0c090','21f94fd8d7e279ea0140755b1c459b9f6f659c8ec830a925b1d45ca50d484484'];
assert.equal(sha(read(launch)),pin[0]);
const h=await import(pathToFileURL(launch));
assert.equal(h.expected,pin[1]);assert.equal(h.validate().length,100);
const raw=read(input);
assert.equal(sha(raw),'490c5db22ec7ac2588ca9def9423b325d71fcd6d05c278e2fe74b3f579d719a6');
const d=JSON.parse(raw);assert.equal(d.prefs.quality,0);d.prefs.quality=1;
const seed=JSON.stringify(d),slot='windstars.save.2';
const pairs=[[slot,seed],['wind-stars-v1','{"open":[0,1],"found":[5,20]}'],['windstars.backup.pre2','{"open":[0],"found":[5]}'],['windstars.backup.import',seed],
 ...['windstars.u01-g-copy-v2.','windstars.u01-g-ridge-link-copy-v2.','windstars.m02-coach47.windstars.u01-g-m02-unified-copy-v2.','windstars.u01-g-jade-mirror-copy-v2.'].map(p=>[p+slot,seed])];
const {chromium}=createRequire(launch)('./runtime/index.js'),boot=chromium.launchPersistentContext;
chromium.launchPersistentContext=async function(...a){
 const ctx=await boot.apply(this,a);
 await ctx.addInitScript(({url,pairs})=>{
  if(location.href!==url||window!==top)return;
  if(localStorage.length)throw Error('expected clean profile');
  for(const [k,v] of pairs)localStorage.setItem(k,v);
 },{url:h.entry,pairs});
 return ctx;
};
const viewport={width:1280,height:720};
const args=['--disable-background-networking','--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-audio-output','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--enable-angle-features=enableParallelCompileAndLink'];
mkdirSync(out);
const report={version,viewport,web:pin[1],launcher:pin[0],input:sha(raw),startUTC:new Date().toISOString(),events:[],status:'HOLD'};
const save=()=>write(join(out,'run.json'),JSON.stringify(report)+'\n');
const log=(name,v)=>{report.events.push({name,...v});save();console.log(new Date().toISOString(),name,JSON.stringify(v).slice(0,560))};
save();
const {page,ctx,seen,errors,fresh}=await h.openWorld({test:{directory:out,browser:process.env.CHROMIUM_BIN||'/usr/bin/chromium',viewport,args}});
chromium.launchPersistentContext=boot;
let stop,recording=false;
 const until=Number(process.env.P89_END||0);
 if(until)stop=setTimeout(async()=>{
   if(recording)return;
   try{
    const r=await page.evaluate(()=>{const {ticks,frames,keys,clicks,status,settings}=window.qa89;return {ticks,frames,keys,clicks,last:status(),settings:settings()}});
    write(join(out,'partial.json'),JSON.stringify(r),{flag:'wx'});console.log('time limit',r.last.step,r.last.phase);
   }catch(e){console.error(e.message)}finally{await ctx.close()}
 },Math.max(0,until-Date.now()));
try{
 report.entry=page.url();report.fresh=fresh;report.browser=ctx.browser().version();
 assert(fresh&&report.entry===h.entry&&seen.has('liora.glb')&&seen.has('scenery.glb')&&!errors.length);
 page.on('console',m=>{if(m.text().startsWith('P89'))console.log(new Date().toISOString(),m.text())});
 await page.evaluate(()=>{
   document.getElementById('settings').click();
   if(!document.querySelector('dialog').open)throw Error('settings did not open');
   document.getElementById('close').click();
 });
 const before=await page.evaluate(async pairs=>{
   const c=document.querySelector('#world'),q=()=>JSON.parse(c.dataset.m02Coach||'null'),y=()=>JSON.parse(c.dataset.m02UnifiedYard||'null');
   const s=()=>c.__p0SealedRead(),p=()=>c.c03ReadOnly,sol=()=>c.__p0SolverRead();
   const next=()=>new Promise(done=>requestAnimationFrame(done));
   const key=(code,on)=>window.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code,bubbles:true,cancelable:true}));
   const buttons=()=>[...document.querySelectorAll('#m02-unified-yard-controls button[data-yard]')].filter(b=>!b.disabled&&b.getClientRects().length).map(b=>b.dataset.yard);
   const settings=()=>[document.querySelector('#quality').selectedIndex,...['adaptive','shake','flow','blur'].map(k=>document.getElementById(k).checked),+document.querySelector('#sun').value,document.querySelector('#weather').selectedIndex];
   const old=()=>pairs.filter(([k,v])=>localStorage.getItem(k)===v).length;
   for(let n=0;n<40&&(!y()||!p().grounded||s().steps<36);n++)await next();
   const anchor=y().originalStation,yaw=JSON.parse(pairs[0][1]).position.yaw,fx=Math.sin(yaw),fz=-Math.cos(yaw),rx=-fz,rz=fx;
   const project=v=>[(v[0]-anchor[0])*fx+(v[2]-anchor[2])*fz,(v[0]-anchor[0])*rx+(v[2]-anchor[2])*rz];
   const feet=()=>project(p().p),start=feet(),gate=start[1],atCoach=gate-.82;
   const status=()=>{const t=q(),u=s(),r=sol(),g=c.__p0Guard53(),a=p(),b=c.__p0Coach67(),e=c.__p0Cabin85?.(),m=c.__p0Motion83();
     return {step:u.steps,phase:t?.phase??'yard',seat:t?.seat.phase,ground:a.grounded,deck:t?.deck??y()?.grounded,cabin:t?.coachFloor,cap:t?.seat.capsule,
     lock:t?.lock,door:t?.door,fixed:t?.fixed,blocked:t?.blocked,legs:t?.legs,v:t?.v,dist:t?.travel.totalM,active:u.active,total:u.total,reason:u.fallback,
     parts:a.colliders,bodies:a.bodies,masked:r.masked,bypass:r.bypass,restored:r.restored,solves:r.steps,trees:u.fullIndexes,changes:u.changes,woken:u.wokenHandles,retired:u.retiredHandles,
     guardEpoch:g.epoch,selected:g.selected,checks:g.checks,cohort:b.epoch,members:b.count,live:b.open,leaves:m.leaves,coach:e,buttons:buttons(),old:old(),feet:feet()}};
   const clicks=[],frames=[],ticks=[],keys=[];let serial=c.__p0Frames55().at(-1).serial,trees=s().fullIndexes;
   const add=value=>{if(!value)return;const t=JSON.parse(value);if(ticks.at(-1)?.tick===t.tick)return;
     ticks.push({tick:t.tick,phase:t.phase,seat:t.seat.phase,s:t.s,v:t.v,body:t.body,p:t.player,ground:t.ground,deck:t.deck,cabin:t.coachFloor,
      cap:t.seat.capsule,leg:t.legs,permitted:t.permitted,lock:t.lock,door:t.door,fixed:t.fixed,gap:t.peakGap,point:t.point,hold:t.hold,
      heads:t.travel.headChecks,shapes:t.travel.shapeChecks,travel:t.travel.totalM,safe:t.same&&t.receiver&&!t.donor&&t.shaft===null&&t.id==='m02.ridge-tide.exchange.car.passenger'&&!t.hold})};
   const observer=new MutationObserver(records=>{for(const m of records)add(m.oldValue);add(c.dataset.m02Coach)});
   observer.observe(c,{attributes:true,attributeOldValue:true,attributeFilter:['data-m02-coach']});
   const record=()=>{const f=c.__p0Frames55(serial).at(-1);if(f){
      const a=status(),g=c.__p0Guard53(),u=s();
      frames.push({...a,serial:f.serial,draw:f.draw,tri:f.tri,steps:f.steps,calls:f.solverCalls,reads:f.reads,rebuilt:u.fullIndexes-trees,raf:f.raf,work:f.frame,sim:f.sim,rapier:f.rapier,render:f.render,
        safe:f.serial===serial+1&&u.buffers.length===2&&u.buffers.every(Boolean)&&u.total===7784&&g.vehicles===5&&g.lifts===2&&a.bodies===1414&&f.steps===f.solverCalls&&
          !document.hidden&&!c.__p0Trip72&&settings().join()=== '1,false,false,false,false,10.35,0'&&c.width===1280&&c.height===720&&devicePixelRatio===1});
      serial=f.serial;trees=u.fullIndexes;
      if(frames.length%30===0)console.info('P89',frames.length,a.step,a.phase,a.seat,a.ground,a.active,a.reason,a.parts,a.masked,a.bypass,a.leaves,a.old,frames.at(-1).safe);
   }requestAnimationFrame(record)};
   requestAnimationFrame(record);
   for(const type of ['keydown','keyup'])window.addEventListener(type,e=>keys.push({code:e.code,on:type==='keydown',at:s().steps}),true);
   const name=e=>e.target.closest('button[data-yard]')?.dataset.yard;let down;
   document.addEventListener('pointerdown',e=>{down=e.isTrusted&&name(e)},true);
   document.addEventListener('click',e=>{const action=name(e);if(action)clicks.push({action,trusted:e.isTrusted&&down===action,at:s().steps,before:status()});down=null},true);
   document.addEventListener('click',e=>{if(name(e))clicks.at(-1).after=status()});
   async function axis(i,goal,label,limit=85){
     const from=feet(),t0=s().steps,pushes=[];
     for(let attempt=0;attempt<5;attempt++){
       const error=goal-feet()[i];if(Math.abs(error)<.1)break;
       const k=i?(error>0?'KeyD':'KeyA'):(error>0?'KeyW':'KeyS'),sign=Math.sign(error),fast=Math.abs(error)>3;
       if(!fast)key('ControlLeft',true);key(k,true);let n=0;
       try{do{await next();n++}while((goal-feet()[i])*sign>(fast?.46:.093)&&n<limit)}
       finally{key(k,false);if(!fast)key('ControlLeft',false)}
       pushes.push([k,n]);for(let j=0;j<3;j++)await next();if(n===limit)break;
     }
     return {label,steps:s().steps-t0,pushes,delta:feet()[i]-from[i],error:Math.abs(feet()[i]-goal),...status()};
   }
   window.qa89={c,q,s,p,next,key,buttons,status,frames,ticks,keys,clicks,axis,project,feet,gate,atCoach,settings};
   const gl=c.getContext('webgl2'),ext=gl.getExtension('WEBGL_debug_renderer_info');
   return {...status(),settings:settings(),start,receiver:y().receiver.closed&&y().receiver.bufferSolid&&!y().receiver.authority,offline:!navigator.onLine&&!navigator.serviceWorker?.controller,
    engine:gl.getParameter(ext?ext.UNMASKED_RENDERER_WEBGL:gl.RENDERER)};
 },pairs);
 log('start',before);assert(before.ground&&before.offline&&before.receiver&&before.old===8&&Math.abs(before.start[0]+12.8)<.2);
 assert.deepEqual(before.settings,[1,false,false,false,false,10.35,0]);
 const walk=async(label,i,goal)=>{
   const res=await page.evaluate(async([label,i,goal])=>{const a=window.qa89;return a.axis(i,typeof goal==='number'?goal:a[goal],label)},[label,i,goal]);
   log(label,res);assert(res.ground&&res.error<.16,label);
 };
 const press=async k=>page.locator('#m02-unified-yard-controls button[data-yard="'+k+'"]').click({timeout:120000});
 await walk('foot',0,-4.1);await walk('align',1,'gate');
 await walk('up',0,-.25);await walk('berth',1,'atCoach');await walk('platform',0,0);
 const at=await page.evaluate(()=>window.qa89.status());
 assert(at.buttons.includes('passenger')&&at.active===106&&!at.reason&&at.ground&&at.deck);
 await press('passenger');
 const home=await page.evaluate(async()=>{const a=window.qa89;for(let i=0;i<1200;i++){
  await a.next();if(a.q()?.hold)throw Error(a.q().hold);if(a.buttons().includes('deploy'))return a.status()
 }throw Error('arrival timeout')});
 log('arrived',home);
 assert(home.v===0&&home.phase==='docked'&&home.deck&&home.legs===1&&home.active===106&&home.parts===21793);
 const {trip}=await import('./trip.mjs');
 await trip({version,page,press,walk,log,report,out});
 report.status='FINISHED';
}catch(e){report.error=String(e.stack).slice(0,800);console.error(report.error);process.exitCode=1}
finally{
 clearTimeout(stop);recording=true;
 try{report.trace=await page.evaluate(()=>{const {ticks,frames,keys,clicks,status,settings}=window.qa89;return {ticks,frames,keys,clicks,last:status(),settings:settings()}});
 report.errors=errors;report.seen=seen.size;report.endUTC=new Date().toISOString();save();console.log('end',report.status,report.trace.frames.length,report.trace.ticks.length)}
 finally{await ctx.close()}
}

