try{
 assert(fresh&&host.entry===page.url()&&seen.has('scenery.glb')&&seen.has('liora.glb'));
 page.on('console',m=>{if(m.text().startsWith('105 '))console.log(m.text())});
 const init=await page.evaluate(async({legacy})=>{
  const c=document.querySelector('#world'),p=window.__p104,next=()=>new Promise(requestAnimationFrame);
  const old=()=>legacy.filter(([k,v])=>localStorage.getItem(k)===v).length;
  const key=(code,on)=>window.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code,bubbles:true,cancelable:true}));
  const yard=()=>JSON.parse(c.dataset.m02UnifiedYard),panel=document.querySelector('#m02-unified-yard-controls');
  const button=k=>panel.querySelector('[data-yard="'+k+'"]');
  const raw=JSON.parse(localStorage.getItem('windstars.save.2')),yaw=raw.position.yaw,fx=Math.sin(yaw),fz=-Math.cos(yaw);
  for(let k=0;k<20&&(!c.c03ReadOnly.grounded||c.__p0SealedRead().steps<24);k++)await next();
  const anchor=yard().originalStation;
  const feet=()=>{const [x,y,z]=c.c03ReadOnly.p;return [(x-anchor[0])*fx+(z-anchor[2])*fz,(z-anchor[2])*fx-(x-anchor[0])*fz]};
  const home=feet(),events=[],trust=[],frames=[];let hidden=panel.hidden;
  const trace=()=>{
   const f=c.__p0Frames55().at(-1),s=c.__p0SealedRead(),g=c.__p0Guard53(),a=yard(),r=c.c03ReadOnly;
   if(panel.hidden!==hidden){hidden=panel.hidden;events.push(['panel',s.steps,hidden])}
   if(!f||f.steps!==f.solverCalls||s.fallback||g.fallbacks||s.buffers.length!==2||!s.buffers.every(Boolean)||!s.total||
     !a.receiver.closed||!a.receiver.bufferEnabled||!a.receiver.bufferSolid||a.routeGrant||a.receiver.authority||old()!==8||
     document.querySelector('#quality').selectedIndex!==2||document.querySelector('#adaptive').checked||g.vehicles!==5||g.lifts!==2)throw Error('world proof failed');
   frames.push([f.serial,f.steps,f.solverCalls,s.active,r.grounded,panel.hidden,a.status,a.v,old(),s.steps]);
  };
  for(const type of ['pointerdown','click'])document.addEventListener(type,e=>{
   if(e.target?.closest?.('[data-yard]')?.dataset.yard==='call')trust.push([type,e.isTrusted,c.__p0SealedRead().steps]);
  },true);
  async function axis(i,goal){
   for(let a=0;a<5;a++){
     const error=goal-feet()[i];if(Math.abs(error)<.10)break;
     const code=i?(error>0?'KeyD':'KeyA'):(error>0?'KeyW':'KeyS'),sign=Math.sign(error),fast=Math.abs(error)>3;
     if(!fast)key('ControlLeft',true);key(code,true);let n=0;
     try{do{await next();trace();n++}while((goal-feet()[i])*sign>(fast?.46:.093)&&n<85)}
     finally{key(code,false);if(!fast)key('ControlLeft',false)}
     events.push(['move',i,goal,code,n]);for(let t=0;t<3;t++){await next();trace()}
   }
   if(Math.abs(goal-feet()[i])>.16||!c.c03ReadOnly.grounded)throw Error('approach error '+JSON.stringify(feet()));
   console.log('105 axis '+JSON.stringify([i,goal,feet(),c.__p0SealedRead().steps]));
  }
  if(!panel.hidden||!button('call').disabled||Math.abs(home[0]+12.8)>.25||!p||navigator.onLine||old()!==8)throw Error('bad synthetic start');
  const first=c.__p0SealedRead().steps;
  p.on=true;p.flag='approach';
  await axis(0,-4.1);await axis(1,home[1]);await axis(0,-.25);await axis(1,home[1]-.82);await axis(0,0);
  if(panel.hidden||button('call').disabled||!yard().grounded)throw Error('call unavailable');
  p.flag='request';
  window.__station105={old,trace,trust,events,frames,first};
  return {quality:document.querySelector('#quality').selectedIndex,start:home,feet:feet(),legacy:old(),ground:yard().grounded,first,clickable:!button('call').disabled,
   w:c.width,h:c.height,hidden:panel.hidden,trigger:c.__p0SealedRead().steps};
 },{legacy});
 out('approach',init);
 await page.locator('#m02-unified-yard-controls button[data-yard="call"]').click({timeout:90000});
 const result=await page.evaluate(async()=>{
  const {old,trace,trust,events,frames,first}=window.__station105,c=document.querySelector('#world'),p=window.__p104,next=()=>new Promise(requestAnimationFrame);
  const s=window.__s105(),state=()=>JSON.parse(c.dataset.m02UnifiedYard);
  for(let t=0;t<80&&state().v<=0;t++){await next();trace()}
  const moving=state().v;
  if(!(moving>0))throw Error('no motion '+JSON.stringify([state().status,s.q.state(),p.steps.at(-1).yard]));
  const tiles=s.j.filter(a=>a.zone==='platform').flatMap(a=>a.list);
  const pos=tiles[tiles.length>>1].p,live=s.f.colliders.len(),start=p.steps.length;
  const block=s.f.createCollider(s.ae.ColliderDesc.cuboid(.14,.17,.14).setTranslation(pos.x,pos.y,pos.z));
  const plus=s.f.colliders.len();p.flag='obstacle';
  await next();trace();
  const firstStop=p.steps[start]?.yard;
  for(let n=0;n<24&&state().v>0;n++){await next();trace()}
  const rest=state().v,remove=p.steps.length;
  s.f.removeCollider(block,true);const cleared=s.f.colliders.len();p.flag='clear';await next();trace();
  const firstClear=p.steps[remove]?.yard;p.on=false;
  const last=c.__p0SealedRead().steps;
  return {old:old(),trust,events,frames,first,last,moving,rest,counts:[live,plus,cleared],start,remove,
    firstStop:firstStop?.cmd,blocked:firstStop?.obstacle.platform,unblocked:firstClear?.obstacle.platform===false,
    realSolverDelta:last-first,steps:p.steps.map(r=>({name:r.label,tests:r.yard?.tests,proof:r.yard?.proof,status:r.yard?.cmd?.kind,blocked:r.yard?.obstacle.platform,tick:r.yard?.tick,
      owners:r.yard?.owners,points:r.yard?.points,command:r.yard?.cmd,in:r.in,out:r.out,total:r.total,ms:r.ms})),seen:p.frames.length};
 });
 out('station',{init,...result,errors,browser:ctx.browser().version(),web:host.expected,keys:hash(JSON.stringify(legacy))});
 assert.deepEqual(result.trust.map(e=>e.slice(0,2)),[['pointerdown',true],['click',true]]);
 assert(result.old===8&&result.realSolverDelta===result.steps.length&&result.moving>0&&result.rest===0);
 assert(result.counts[0]===result.counts[2]&&result.counts[0]+1===result.counts[1]);
 assert(result.blocked&&result.unblocked&&result.firstStop.kind==='brake-both'&&result.firstStop.reason==='route-blocked-or-storage-full');
 assert(result.steps.some(x=>x.status==='request-point')&&result.steps.some(x=>x.status==='run')&&result.steps.every(x=>!x.proof));
 assert(!errors.length);
 console.log('105 station pass',result.steps.length,result.firstStop,result.moving,result.rest,result.trust);
}finally{await ctx.close()}

