// Runs in the original page. Observe the game's existing frame records without changing the clock or game loop.
export function inspect(pairs){
 const c=document.querySelector('#world'),d=c.dataset,p=c.c03ReadOnly,gl=c.getContext('webgl2');
 const g=c.__p0Guard53(),s=c.__p0SealedRead(),yard=JSON.parse(d.m02UnifiedYard||'null');
 const forge=JSON.parse(d.m02RecoveredForge),api=JSON.parse(d.m02Unified);
 const ui=k=>document.querySelector('#'+k),b=document.querySelector('[data-yard="passenger"]');
 const r=gl.getExtension('WEBGL_debug_renderer_info');
 return {engine:r?gl.getParameter(r.UNMASKED_RENDERER_WEBGL):null,viewport:[innerWidth,innerHeight],size:[c.width,c.height],
   dpr:devicePixelRatio,quality:ui('quality').selectedIndex,adaptive:ui('adaptive').checked,shake:ui('shake').checked,
   flow:ui('flow').checked,blur:ui('blur').checked,sun:+ui('sun').value,weather:ui('weather').selectedIndex,
   khr:gl.getSupportedExtensions().includes('KHR_parallel_shader_compile'),offline:!navigator.onLine&&!navigator.serviceWorker?.controller,
   visible:!document.hidden,context:!gl.isContextLost(),legacy:pairs.filter(([k,v])=>localStorage.getItem(k)===v).length,
   copy:localStorage.length>pairs.length,canCall:!!b&&!b.disabled&&!b.closest('[hidden]')&&!!b.getClientRects().length&&b.textContent==='召唤客车',
   platform:!!yard?.grounded,receiver:!!(yard?.receiver?.closed&&yard.receiver.bufferSolid&&!yard.receiver.authority&&!yard.routeGrant),
   unselected:!d.m02Coach,ground:p.grounded,active:s.active,total:s.total,step:s.steps,vehicles:g.vehicles,lifts:g.lifts,
   pins:s.buffers.length===2&&s.buffers.every(Boolean),parts:forge.parts,regions:forge.regions,clips:p.clips.length,bones:p.bones,
   owners:new Set(api.owners).size,native:api.authority==='native-services-only',hasCoachGuard:typeof c.__p0Coach67==='function'};
}
export function watch(){
 const c=document.querySelector('#world'),next=()=>new Promise(done=>requestAnimationFrame(done));
 const key=(code,on)=>window.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code,bubbles:true,cancelable:true}));
 let last=c.__p0Frames55().at(-1).serial;
 const samples=[],events=[],keys=[];
 const button=name=>document.querySelector('#m02-unified-yard-controls button[data-yard="'+name+'"]');
 const enabled=name=>{const b=button(name);return !!b&&!b.disabled&&!b.hidden&&!!b.getClientRects().length};
 const qa=window.__station69QA={samples,events,keys,next,key,segment:'before',done:false};
 const frame=()=>c.__p0Frames55(last-1).at(-1);
 const read=qa.read=()=>{
   const f=frame(),q=JSON.parse(c.dataset.m02Coach||'null'),o=c.c03ReadOnly,s=c.__p0SealedRead(),g=c.__p0Guard53(),d=c.__p0Coach67?.();
   return {...f,segment:qa.segment,step:s.steps,phase:q?.phase??'unselected',seat:q?.seat.phase??'',capsule:q?.seat.capsule??true,
    deck:q?.deck??true,cabin:q?.coachFloor??false,door:!!q?.door,fixedBody:!!q?.fixed,ground:o.grounded,
    reason:s.fallback||g.reason||'',blocked:q?.blocked??0,queue:q?.queued??0,parts:o.colliders,bodies:o.bodies,opens:d?.opens,
    closes:d?.closes,rebinds:d?.rebinds,coachEpoch:d?.epoch,coachCount:d?.count,refusals:d?.refusals,mineEpoch:c.__p0Dock55().epoch,
    tick:q?.tick,peakGap:q?.peakGap,permitted:q?.permitted,legs:q?.legs,zone:q?.berth,brake:q?.brake,speed:q?.v,lock:q?.lock,
    bypass:c.__p0SolverRead().bypass,identity:!!q?.same,receiver:!!q?.receiver,donor:!!q?.donor,authority:q?.shaft!=null,vehicles:g.vehicles,lifts:g.lifts,hold:!!q?.hold,queries:s.queries,updates:s.updates,backs:g.fallbacks,deckCount:s.total,
    pinned:s.buffers.length===2&&s.buffers.every(Boolean)&&s.total===7784&&g.vehicles===5&&g.lifts===2&&
      (!q||(!q.hold&&q.same&&q.receiver&&!q.donor&&q.shaft===null))&&!document.hidden};
 };
 const log=t=>{
   if(qa.done)return;
   const started=performance.now(),r=read();
   if(r.serial!==last){
     last=r.serial;r.listenerLag=started-t;r.observerMs=performance.now()-started;samples.push(r);
   }
   if(samples.length>=2400){qa.limit=true;return}
   requestAnimationFrame(log);
 };
 requestAnimationFrame(log);
 for(const type of ['keydown','keyup'])window.addEventListener(type,ev=>{
   if(['ControlLeft','KeyW','KeyS','KeyA','KeyD','KeyQ','KeyR','Space'].includes(ev.code))
     keys.push([type,ev.code,ev.isTrusted,frame().serial,c.__p0SealedRead().steps]);
 },true);
 qa.arm=({name,label})=>{
  const b=button(name);
  if(!enabled(name))throw Error('unavailable '+name);
  const t={name,label};events.push(t);
  let zero=0;
  const rel=v=>+(v-zero).toFixed(3);
  b.addEventListener('pointerdown',ev=>{
    zero=ev.timeStamp;t.downTrusted=ev.isTrusted;t.downHandler=rel(performance.now());
    t.initialStep=c.__p0SealedRead().steps;t.initialSerial=frame().serial;
    t.initialTree=c.__p0SealedRead().fullIndexes;
  },{capture:true,once:true});
  b.addEventListener('click',ev=>{
    t.clickTrusted=ev.isTrusted;t.clickEvent=rel(ev.timeStamp);qa.segment=label;
    requestAnimationFrame(()=>{
      t.nextRAF=rel(performance.now());const f=frame();
      t.nextSerial=f.serial;t.nextSteps=f.steps;t.nextSim=f.sim;t.nextRapier=f.rapier;t.nextCPU=f.frame;t.nextRender=f.render;
      t.nextActive=f.active;t.nextStep=c.__p0SealedRead().steps;t.nextTree=f.fullIndexes;
      const check=()=>{
        const q=JSON.parse(c.dataset.m02Coach||'null');
        const yes=name==='deploy'?q?.door&&q.fixed&&enabled('retract'):name==='passenger'?q?.phase==='docked'&&enabled('deploy'):
           name==='sit'?q?.seat.phase==='seated'&&enabled('stand'):name==='stand'?q?.seat.phase==='walk'&&q.seat.capsule:
           name==='depart'?q?.phase==='outbound'&&q.lock:label==='retract'?!q?.door&&enabled('deploy'):q?.door&&enabled('retract');
        if(yes){t.enabledAt=rel(performance.now());t.enabledSerial=frame().serial}
        else if(!qa.done&&rel(performance.now())<120000)requestAnimationFrame(check);
      };
      check();requestAnimationFrame(()=>{t.followingRAF=rel(performance.now())});
    });
    t.clickStart=rel(performance.now());
  },{capture:true,once:true});
  b.addEventListener('click',()=>{
    t.clickEnd=rel(performance.now());t.afterHandlerActive=c.__p0SealedRead().active;
    t.afterHandlerTree=c.__p0SealedRead().fullIndexes;t.afterHandlerStep=c.__p0SealedRead().steps;
  },{once:true});
 };
}
