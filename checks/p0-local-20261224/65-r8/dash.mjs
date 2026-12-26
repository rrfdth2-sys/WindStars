// Optional high-quality offline action check. No game edits, clock overrides or GL wrapping.
import assert from 'node:assert/strict';
import {readFileSync as read,writeFileSync as write,mkdtempSync} from 'node:fs';
import {dirname,resolve,join} from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
process.umask(0o077);
const here=dirname(fileURLToPath(import.meta.url));
const SHA=x=>createHash('sha256').update(x).digest('hex');
const builds={
 '62':['8ae22b0bbce6292341ffaca78d46b478eeb32b9602977d749f7c7a987f7097a0','6f2223615d19f01edcb743856b0f5e839c0a575d4c82ff1b991b9e7346570707'],
 '65':['78b9ad4ab19c476942c7f3f77e6e0d4daf6fa5ff7978bb62a35db7ace4f185be','d310977ee054925ca7608f2a5bbb91c2ad0ceac30c3ae60be991dc331221b406']
};
export async function check(root,version,{directory,browser,viewport,args,smoke=false,walkBack=!smoke}){
 const f=join(root,'play.mjs'),[launcher,web]=builds[version];assert.equal(SHA(read(f)),launcher,'请指向完整解压的对应版本文件夹');
 const host=await import(pathToFileURL(f));assert.equal(host.expected,web);host.validate();
 const {page,ctx,seen,errors,fresh}=await host.openWorld({high:true,test:{directory,browser,viewport,args}});
 try{
  assert(fresh&&page.url()===host.entry);assert.deepEqual(errors,[]);
  await page.evaluate(()=>{
   const el=k=>document.getElementById(k);el('settings').click();
   for(const k of ['adaptive','flow','shake','blur'])if(el(k).checked)el(k).click();
   el('sun').value='10.35';el('sun').dispatchEvent(new Event('input'));el('close').click();
  });
  await page.waitForFunction(([w,h])=>{
   const e=document.getElementById('world'),o=e.c03ReadOnly;
   return e.__p0SealedRead?.()?.steps>=72&&o?.grounded&&o.anim==='idle'&&e.width===w&&e.height===h;
  },[viewport.width,viewport.height],{timeout:480000});
  if(!smoke)page.on('console',m=>{if(m.text().startsWith('Q2-check '))console.log(m.text())});
  const record=await page.evaluate(async ({smoke,walkBack})=>{
   const el=k=>document.getElementById(k),e=el('world'),gl=e.getContext('webgl2'),ext=gl.getExtension('WEBGL_debug_renderer_info');
   const save=JSON.parse(localStorage.getItem('windstars.u01-g-m02-unified-copy-v2.windstars.save.2'));
   const forge=JSON.parse(e.dataset.m02RecoveredForge),fleet=JSON.parse(e.dataset.m02Unified);
   const safe=()=>{
    const yard=JSON.parse(e.dataset.m02UnifiedYard),g=e.__p0Guard53(),d=e.__p0DockSweepRead(),s=e.__p0SealedRead();
    return !g.reason&&g.owned===7784&&g.bodies===1414&&g.vehicles===5&&g.lifts===2&&s.total===7784&&s.buffers.length===2&&
     s.buffers.every(Boolean)&&s.retirement&&!s.fallback&&s.active<7784&&!e.__p0SolverRead().bypass&&
     d.initial===1182&&d.leaves===1182&&d.remaining===1182&&d.revoked===0&&
     yard.receiver.closed&&yard.receiver.bufferSolid&&!yard.routeGrant&&
     localStorage.getItem('windstars.save.2')===null&&!navigator.onLine&&!navigator.serviceWorker?.controller;
   };
   const ensure=(v,k)=>{if(!v)throw Error('action guard: '+k)};
   const validQuality=()=>el('quality').selectedIndex===2&&!['adaptive','flow','shake','blur'].some(k=>el(k).checked)&&
    +el('sun').value===10.35&&el('weather').selectedIndex===0&&devicePixelRatio===1&&e.width===innerWidth&&e.height===innerHeight;
   ensure(document.body.dataset.ready==='1'&&validQuality()&&safe()&&save.prefs.quality===2&&save.saveSchemaVersion===2&&
    save.position.region==='windstars.base.site.meadow'&&save.position.layer==='L0','start');
   const o=e.c03ReadOnly;
   ensure(fleet.owners.length===3&&forge.parts===52211&&forge.regions===10&&forge.endBuffers===2&&!forge.routable&&o.bones===65&&o.clips.length===28,'world');
   const result={engine:gl.getParameter(ext?ext.UNMASKED_RENDERER_WEBGL:gl.RENDERER),khr:gl.getSupportedExtensions().includes('KHR_parallel_shader_compile'),
     size:[e.width,e.height],dpr:devicePixelRatio,quality:2,weather:el('weather').selectedIndex,sun:+el('sun').value,
     forge:forge.parts,regions:forge.regions,bones:o.bones,clips:o.clips.length,services:fleet.owners.length,
     schema:save.saveSchemaVersion,pins:forge.endBuffers,closed:true,fallback:false,legacyAbsent:true,offline:true,
     walkBack,input:'KeyboardEvent through normal window listeners after animation frame',segments:[],rows:[]};
   const key=(code,on)=>window.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code,bubbles:true,cancelable:true}));
   const tap=code=>{key(code,true);key(code,false)};
   const next=()=>new Promise(done=>requestAnimationFrame(done));
   const round=v=>Math.round(v*1000)/1000;
   function state(){
    const s=e.__p0SealedRead(),o=e.c03ReadOnly,d=e.__p0DockSweepRead();
    return {step:s.steps,active:s.active,scans:s.scans,reused:d.reused,p:[...o.p],ground:o.grounded,anim:o.anim,action:o.action};
   }
   const dist=(a,b)=>Math.hypot(a.p[0]-b.p[0],a.p[2]-b.p[2]);
   await next();
   let prev=state(),last=e.__p0Frames55().at(-1),lastPrograms=last.programs;
   const start=prev;let a,b;
   ensure(last.ownerSteps===prev.step&&prev.ground&&prev.active===106,'alignment');
   const capture=async(label,n,minSteps=0,settle=false,goal=null)=>{
    const from=prev;
    let i=0;
    do{
     await next();
     const rows=e.__p0Frames55(last.serial);ensure(rows.length===1,'frame gap');
     const f=rows[0],now=state();i++;
     ensure(safe()&&validQuality()&&f.ownerSteps===now.step&&now.step-prev.step===f.steps&&f.steps===f.fixed&&
      f.solverCalls===f.steps&&f.raf>0&&f.draw>0&&f.tri>0&&f.pins&&!f.fallback&&now.reused>=prev.reused,'simulation');
     const prior=result.rows.at(-1);if(prior)prior.nextRAF=round(f.raf);
     result.rows.push({label,i,serial:f.serial,steps:f.steps,owner:f.ownerSteps,active:f.active,scan:now.scans-prev.scans,
       reused:now.reused-prev.reused,full:f.fullIndexes,sim:round(f.sim),rapier:round(f.rapier),solver:round(f.solver),
       reads:f.reads,readMs:round(f.readMs),render:round(f.render),cpu:round(f.frame),prevRAF:round(f.raf),nextRAF:null,
       programs:f.programs,added:f.programs-lastPrograms,draw:f.draw,tri:f.tri,ground:now.ground,anim:now.anim,
       action:now.action,metres:round(dist(from,now)),rise:round(now.p[1]-from.p[1])});
     prev=now;last=f;lastPrograms=f.programs;
     ensure(i<=360,'settlement timeout');
    }while(i<n||prev.step-from.step<minSteps||(goal&&!goal())||(settle&&(!prev.ground||prev.anim!=='idle'||prev.active!==106)));
    const segment={label,frames:i,steps:prev.step-from.step,initialActive:from.active,endActive:prev.active,
     startOffset:round(dist(start,from)),metres:round(dist(from,prev)),rise:round(prev.p[1]-from.p[1]),ground:prev.ground};
    result.segments.push(segment);
    if(!smoke)console.info('Q2-check',label,i,segment.steps,segment.endActive);
    return segment;
   };
   // Keep both actions in the same page and context. No reset, warp, artificial waits on KHR or cache flush.
   await capture('idle',smoke?3:8,12,true);
   for(const label of ['first','repeat']){
    ensure(prev.ground&&prev.anim==='idle'&&prev.active===106,'pre-Q');
    const from=prev;
    tap('KeyQ');
    const s=await capture(label,smoke?8:20);
    const action=result.rows.filter(x=>x.label===label);
    ensure(action.some(r=>r.anim==='lunge'||r.action==='lunge')&&s.metres>.5,'lunge');
    if(label==='first'){
     const left=Math.max(0,96-(prev.step-from.step));
     await capture('recover',1,left,true);
     if(walkBack){
      // The direct second dash encounters a different part of the slope.
      // Return on foot, then face forward again. Never set the player position.
      key('KeyS',true);
      try{await capture('back',1,0,false,()=>prev.p[2]>=from.p[2]+1.75)}finally{key('KeyS',false)}
      key('KeyW',true);
      try{await capture('align',1,0,false,()=>prev.p[2]<=from.p[2]+.25)}finally{key('KeyW',false)}
      await capture('rest',3,18,true);
     }
     result.repeatOffset=round(dist(from,prev));result.repeatHeight=round(prev.p[1]-from.p[1]);
     result.betweenSteps=prev.step-from.step;
    }
   }
   await capture('after',1);
   if(smoke){
    await capture('settle',1,36,true);
    key('KeyW',true);
    try{a=await capture('walk',4)}finally{key('KeyW',false)}
    ensure(a.metres>.25&&a.ground,'walk');
    await capture('release',2);
    tap('KeyR');await capture('toggle',1);
    key('Space',true);key('KeyW',true);
    try{b=await capture('flight',4)}finally{key('KeyW',false);key('Space',false)}
    await capture('flightRelease',1);
    ensure(b.metres>.6&&b.rise>.6&&result.rows.some(x=>x.label==='flight'&&!x.ground&&x.anim==='flight'),'flight');
   }
   result.queue=e.__p0Warm59?.()??null;
   return result;
  },{smoke,walkBack});
  assert.deepEqual(errors,[]);assert.deepEqual(record.size,[viewport.width,viewport.height]);
  assert(['liora.glb','scenery.glb','index.html'].every(k=>seen.has(k)));
  const warm=[...seen].some(k=>k.includes('p0-warm59')),terrain=[...seen].some(k=>k.includes('p0-terrain59'));
  assert(terrain);
  if(version==='62'||!record.khr)assert(!warm&&!record.queue);
  const summary=['first','repeat'].map(label=>{
   const rows=record.rows.filter(r=>r.label===label);assert(rows.every(r=>r.nextRAF>0));
   const pick=x=>[x.i,x.programs,x.added,x.active,x.sim,x.rapier,x.render,x.nextRAF];
   return {label,third:pick(rows[2]),maxRender:pick(rows.reduce((a,b)=>a.render>=b.render?a:b)),
    maxGap:Math.max(...rows.map(x=>x.nextRAF)),peakActive:Math.max(...rows.map(x=>x.active)),programDelta:rows.reduce((n,x)=>n+x.added,0)};
  });
  const [first,repeat]=['first','repeat'].map(k=>record.rows.filter(r=>r.label===k).slice(0,3));
  const progression=rows=>rows.map(r=>[r.steps,r.active,r.ground,r.anim]);
  const firstStates=progression(first),repeatStates=progression(repeat);
  const compare={firstStates,repeatStates,samePrefix:JSON.stringify(firstStates)===JSON.stringify(repeatStates),
   thirdDeltaMetres:+Math.abs(first[2].metres-repeat[2].metres).toFixed(3),
   caution:'Repeated on the same page. Spawn offset, elapsed simulation, return movement and program changes must be reviewed. No causal inference.'};
  return {version,web,launcher,compare,entry:host.entry,browser:ctx.browser().version(),smoke,assets:seen.size,warm,terrain,
    summaryColumns:['frame','programs','added','active','sim','rapier','render','nextRAF'],summary,errors,...record};
 }finally{await ctx.close()}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
 assert(process.argv.length<=3,'node dash.mjs [original R8-62 directory]');
 const old=process.argv[2],version=old?'62':'65',root=old?resolve(old):here;
 const directory=mkdtempSync(join(tmpdir(),'WindStars-Q2-'));
 console.log('R8-'+version+' 高画质两次 Q。全新临时目录，不载入玩家存档。');
 const data=await check(root,version,{directory,browser:process.platform==='win32'?undefined:process.env.CHROMIUM_BIN,
  viewport:{width:1280,height:720},args:['--disable-background-networking','--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-audio-output']});
 const name='dash-'+version+'-Q2-'+Date.now()+'.json',report=JSON.stringify(data,null,1)+'\n';
 let saved=join(here,name);
 try{write(saved,report,{flag:'wx',mode:0o600})}catch{saved=join(directory,name);write(saved,report,{flag:'wx',mode:0o600})}
 console.log('浏览器',data.browser,data.engine,'KHR',data.khr,'队列',data.queue?.state??'关闭');
 console.log('步行返回后水平偏差',data.repeatOffset,'米。前三帧步数、活动数、接地及动画相同',data.compare.samePrefix);
 if(!data.compare.samePrefix)console.log('两次条件不同。请分别核对起点、活动量、程序和轨迹，不能直接归因。');
 for(const x of data.summary)console.log(x.label,'第三帧提交、随后间隔（毫秒）、程序变化、活动数',x.third[6],x.third[7],x.third[2],x.third[3]);
 console.log('脱敏报告',saved);
}
