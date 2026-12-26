// Production R8-69 launcher, new offline profile. Only a pinned synthetic save is restored.
import assert from 'node:assert/strict';
import {readFileSync as read,writeFileSync as write,mkdirSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
process.umask(0o077);
const [pkg,prior,out]=process.argv.slice(2,5).map(k=>resolve(k));
const sha=b=>createHash('sha256').update(b).digest('hex');
const boot=join(pkg,'play.mjs'),src=read(join(prior,'path2/input.json'));
assert.equal(sha(src),'490c5db22ec7ac2588ca9def9423b325d71fcd6d05c278e2fe74b3f579d719a6');
assert.equal(sha(read(boot)),'11c6d12218c56e7f099212fec4e8a83f5a68027f91b05cb335af961a727a3f33');
const host=await import(pathToFileURL(boot));
assert.equal(host.expected,'9a43a5d74df3535466b55ed3c8d663097bfe1a7f68b3aedd538aaba24b545c10');
const seed=JSON.stringify(JSON.parse(src)),slot='windstars.save.2';
const pairs=[[slot,seed],['wind-stars-v1','{"open":[0,1],"found":[5,20]}'],['windstars.backup.pre2','{"open":[0],"found":[5]}'],['windstars.backup.import',seed],
 ...['windstars.u01-g-copy-v2.','windstars.u01-g-ridge-link-copy-v2.','windstars.m02-coach47.windstars.u01-g-m02-unified-copy-v2.','windstars.u01-g-jade-mirror-copy-v2.'].map(p=>[p+slot,seed])];
const {chromium}=createRequire(boot)('./runtime/index.js'),launch=chromium.launchPersistentContext;
mkdirSync(out);
chromium.launchPersistentContext=async function(...a){
 const ctx=await launch.apply(this,a);
 await ctx.addInitScript(({url,pairs})=>{
   if(location.href!==url||window!==top)return;
   if(localStorage.length)throw Error('expected blank diagnostic profile');
   for(const [k,v] of pairs)localStorage.setItem(k,v);
 },{url:host.entry,pairs});
 return ctx;
};
const viewport={width:480,height:300};
const args=['--disable-background-networking','--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-audio-output',
 '--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--enable-angle-features=enableParallelCompileAndLink'];
const report={state:'HOLD',entry:host.entry,web:host.expected,driver:sha(read(new URL(import.meta.url))),viewport,origin:'M02-48 isolated exterior V2',events:[],input:'Window keyboard movement, Playwright pointer clicks and held Space'};
const save=()=>write(join(out,'web.json'),JSON.stringify(report,null,2)+'\n');
const log=(name,v)=>{report.events.push({name,...v});save();console.log(new Date().toISOString(),name,JSON.stringify(v))};
save();
const {page,ctx,seen,errors,fresh}=await host.openWorld({high:true,test:{directory:out,browser:process.env.CHROMIUM_BIN,viewport,args}});
chromium.launchPersistentContext=launch;
try{
 report.browser=ctx.browser().version();report.fresh=fresh;
 assert(fresh&&page.url()===host.entry);
 page.on('console',m=>{if(m.text().startsWith('M02QA'))console.log(m.text())});
 const before=await page.evaluate(async pairs=>{
   const e=document.querySelector('#world'),next=()=>new Promise(ok=>requestAnimationFrame(ok));
   const key=(code,on)=>window.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code,bubbles:true,cancelable:true}));
   const quality=()=>document.querySelector('#quality').selectedIndex;
   const stat={frames:0,steps:0,solves:0,walkFrames:0,airFrames:0,climbFrames:0,bad:0,fallbacks:0,peak:0,clicks:[],presses:[],minQuality:quality()};
   const button=name=>document.querySelector('#m02-unified-yard-controls button[data-yard="'+name+'"]');
   const live=name=>{const b=button(name);return !!b&&!b.disabled&&!!b.getClientRects().length};
   const coach=()=>JSON.parse(e.dataset.m02Coach??'null');
   const state=()=>{
     const q=coach(),s=e.__p0SealedRead(),p=e.c03ReadOnly,y=JSON.parse(e.dataset.m02UnifiedYard??'null');
     return {tick:s.steps,ground:p.grounded,anim:p.anim,quality:quality(),phase:q?.phase??'yard',door:q?.door,fixed:q?.fixed,seat:q?.seat.phase,
       capsule:q?.seat.capsule,cabin:q?.coachFloor,deck:q?.deck??y?.grounded,blocked:q?.blocked,queued:q?.queued,active:s.active,fallback:s.fallback||'',speed:q?.v,legs:q?.legs,
       distance:q?.s,brake:q?.brake,hidden:document.querySelector('#m02-unified-yard-controls')?.hidden};
   };
   let locked,walking=false;
   const sample=()=>{
     const q=coach(),s=e.__p0SealedRead(),g=e.__p0Guard53(),f=e.__p0Frames55().at(-1),p=e.c03ReadOnly;
     stat.frames++;stat.steps+=f.steps;stat.solves+=f.solverCalls;stat.minQuality=Math.min(stat.minQuality,quality());
     if(s.fallback)stat.fallbacks++;
     if(g.vehicles!==5||g.lifts!==2||s.total!==7784||!s.buffers.every(Boolean)||s.buffers.length!==2||f.solverCalls!==f.steps)stat.bad++;
     if(q){
       const identity=JSON.stringify([q.id,q.handles,q.mine]);locked??=identity;
       if(locked!==identity||!q.same||q.hold||!q.receiver||q.shaft!==null||q.donor||q.door&&(!q.fixed||q.v!==0))stat.bad++;
       stat.peak=Math.max(stat.peak,q.v);
     }
     if(walking){stat.walkFrames++;stat.airFrames+=+!p.grounded;stat.climbFrames+=+(p.anim==='climb')}
     if(stat.frames%30===0)console.log('M02QA',stat.frames,s.steps,q?.phase??'yard',p.anim,stat.bad);
     requestAnimationFrame(sample);
   };
   for(const type of ['pointerdown','click'])document.addEventListener(type,ev=>{
     const name=ev.target?.closest?.('[data-yard]')?.dataset.yard;if(name)(type==='click'?stat.clicks:stat.presses).push([name,ev.isTrusted]);
   },true);
   for(let n=0;n<24&&(!e.dataset.m02UnifiedYard||!e.c03ReadOnly.grounded||e.__p0SealedRead().steps<24);n++)await next();
   const raw=JSON.parse(localStorage.getItem('windstars.save.2')),yaw=raw.position.yaw;
   const yard=JSON.parse(e.dataset.m02UnifiedYard),p0=e.c03ReadOnly.p;
   const anchor=yard.originalStation;
   const fx=Math.sin(yaw),fz=-Math.cos(yaw),rx=-fz,rz=fx;
   const project=p=>[(p[0]-anchor[0])*fx+(p[2]-anchor[2])*fz,(p[0]-anchor[0])*rx+(p[2]-anchor[2])*rz];
   const feet=()=>project(e.c03ReadOnly.p),start=feet(),gate=start[1];
   const atCoach=gate-.82;
   async function axis(i,goal,label,limit=85){
     const from=feet(),t0=state().tick,pushes=[];
     walking=true;
     try{
       for(let attempt=0;attempt<5;attempt++){
         const error=goal-feet()[i];if(Math.abs(error)<.1)break;
         const k=i?(error>0?'KeyD':'KeyA'):(error>0?'KeyW':'KeyS'),sign=Math.sign(error);
         const fast=Math.abs(error)>3.0;
         if(!fast)key('ControlLeft',true);key(k,true);
         let n=0;
         try{
           do{await next();n++}while((goal-feet()[i])*sign>(fast ? .46 : .093)&&n<limit);
         }finally{key(k,false);if(!fast)key('ControlLeft',false)}
         pushes.push([k,n]);for(let j=0;j<3;j++)await next();
         if(n===limit)break;
       }
     }finally{walking=false}
     return {label,steps:state().tick-t0,pushes,delta:+(feet()[i]-from[i]).toFixed(3),error:+Math.abs(feet()[i]-goal).toFixed(3),...state()};
   }
   window.m02Read50={stat,next,state,live,coach,axis,feet,project,gate,atCoach};
   requestAnimationFrame(sample);
   for(let n=0;n<16&&(!e.c03ReadOnly.grounded||e.__p0SealedRead().steps<24);n++)await next();
   const gl=e.getContext('webgl2'),debug=gl.getExtension('WEBGL_debug_renderer_info');
   return {...state(),station:!!anchor,start:start.map(n=>+n.toFixed(3)),yaw,old:pairs.filter(([k,v])=>localStorage.getItem(k)===v).length,
     offline:!navigator.onLine&&!navigator.serviceWorker?.controller,cannotCall:!live('passenger'),receiver:yard.receiver.closed&&yard.receiver.bufferSolid&&!yard.receiver.authority,
     engine:gl.getParameter(debug?debug.UNMASKED_RENDERER_WEBGL:gl.RENDERER)};
 },pairs);
 log('start',before);assert(before.quality===2&&before.ground&&before.offline&&before.receiver&&before.old===8&&before.cannotCall&&Math.abs(before.start[0]+12.8)<.2);
 const walk=async(label,i,goal)=>{
   const res=await page.evaluate(async([label,i,goal])=>{
     const {axis,project,coach,gate,atCoach}=window.m02Read50,q=coach();
     const dest=typeof goal==='number'?goal:goal==='gate'?gate:goal==='anchor'?atCoach:project(q[goal])[i];
     return axis(i,dest,label);
   },[label,i,goal]);log(label,res);assert(res.ground&&res.error<.16,label);
 };
 const wait=async(name,test,frames=50)=>{
   const s=await page.evaluate(async([test,frames])=>{
     const {next,live,state,coach}=window.m02Read50;
     for(let n=0;n<frames;n++){
       await next();const a=state(),q=coach();
       if(q?.hold)throw Error('interlock '+q.hold);
       if(test==='stood'?a.seat==='walk'&&a.capsule&&a.ground:test==='closed'?!a.door&&!a.fixed:
          test==='blocked1'?a.blocked===1:test==='blocked2'?a.blocked===2:test==='clear'?!a.queued&&a.seat==='seated':live(test))return a;
     }
     throw Error('timeout '+test+' '+JSON.stringify(state()));
   },[test,frames]);log(name,s);return s;
 };
 const press=async k=>{
   const b=page.locator('#m02-unified-yard-controls button[data-yard="'+k+'"]');
   await b.click({timeout:95000});
 };
 await walk('foot',0,-4.1);await walk('align',1,'gate');
 await walk('up',0,-.25);await walk('berth',1,'anchor');await walk('platform',0,0);
 await wait('choose','passenger');await press('passenger');
 const stopped=await wait('arrived','deploy',155);assert(stopped.speed===0&&stopped.brake==='brake'&&stopped.deck&&stopped.legs===1);
 await press('deploy');const on=await wait('open','retract');assert(on.door&&on.fixed);
 await walk('aisle',0,'stand');await press('retract');const lock=await wait('inside-refused','blocked1');assert(lock.door&&lock.cabin);
 await walk('window',1,'stand');await wait('ready','sit');await press('sit');const seated=await wait('seated','stand');assert(!seated.capsule&&seated.seat==='seated');
 await press('vista');await press('vista');
 await page.keyboard.down('Space');await page.keyboard.down('Space');await page.keyboard.down('Space');await page.keyboard.up('Space');
 await wait('space-clear','clear');await press('stand');const up=await wait('standing','stood');assert(up.cabin&&up.ground);
 await walk('doorway',1,'foot');
 const edge=await page.evaluate(()=>{const {project,coach}=window.m02Read50;return project(coach().edge)[0]});
 await walk('plate',0,edge-.17);await press('retract');await wait('plate-refused','blocked2');
 await walk('deck',0,edge-.92);await press('retract');await wait('closed','closed');
 await walk('return-gate',1,'gate');await walk('down',0,-4.1);await walk('world',0,-12.8);
 const done=await page.evaluate(()=>window.m02Read50.state());
 assert(done.hidden&&done.ground);
 report.state='PASS';
}catch(e){report.error=String(e.message).split('\n')[0].slice(0,220);console.error(report.error);process.exitCode=1}
finally{
 try{
   const stats=await page.evaluate(pairs=>({...window.m02Read50?.stat,legacy:pairs.filter(([k,v])=>localStorage.getItem(k)===v).length}),pairs);
   report.stats=stats;report.errors=errors;report.assets=seen.size;
   if(!(stats.legacy===8&&!errors.length&&stats.bad===0&&stats.minQuality===2&&stats.solves===stats.steps&&stats.climbFrames===0&&
     stats.clicks.every(v=>v[1])&&stats.clicks.filter(([k])=>k==='vista').length===2))report.state='HOLD';
   log('end',{state:report.state,frames:stats.frames,steps:stats.steps,airFrames:stats.airFrames,climbFrames:stats.climbFrames,errors:errors.length});
 }finally{save();await ctx.close()}
}
