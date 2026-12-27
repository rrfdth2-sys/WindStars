 await page.locator('#m02-unified-yard-controls button[data-yard="passenger"]').click({timeout:90000});
 const result=await page.evaluate(async()=>{
  const {old,trust,events,first}=window.__station105,c=document.querySelector('#world'),p=window.__p104;
  const next=()=>new Promise(requestAnimationFrame),state=()=>c.dataset.m02Coach&&JSON.parse(c.dataset.m02Coach);
  p.flag='calling';
  for(let t=0;t<180;t++){
   await next();
   const q=state();
   if(!q||q.hold||q.door||!q.receiver||q.donor||q.shaft!==null||!q.same||old()!==8||
     document.querySelector('#quality').selectedIndex!==2||document.querySelector('#adaptive').checked||
     !c.c03ReadOnly.grounded||c.getContext('webgl2').isContextLost())throw Error('coach guard at '+t);
   if(!(t%24))console.log('110 on route',q.tick,q.phase,q.s,q.travel.headChecks,JSON.stringify(q.travel.support110));
   if(q.phase==='docked'&&q.v===0&&q.brake==='brake'&&q.legs===1)break;
  }
  p.on=false;
  const q=state(),s=c.__p0SealedRead(),f=c.__p0Frames55().filter(r=>r.ownerSteps>first),r=c.c03ReadOnly;
  const gl=c.getContext('webgl2'),ext=gl.getExtension('WEBGL_debug_renderer_info');
  return {first,last:s.steps,trust,events,keys:old(),steps:p.steps,frames:p.frames,world:f,
    status:q.phase,brake:q.brake,position:q.s,travel:q.travel,old:old(),bones:r.bones,clips:r.clips.length,
    viewport:[c.width,c.height],high:document.querySelector('#quality').selectedIndex,adaptive:document.querySelector('#adaptive').checked,
    offline:!navigator.onLine,renderer:gl.getParameter(ext?ext.UNMASKED_RENDERER_WEBGL:gl.RENDERER),available:!document.querySelector('[data-yard="deploy"]').disabled};
 });
 out('record',{init,...result,errors,browser:ctx.browser().version(),web:host.expected,keysHash:hash(JSON.stringify(legacy))});
 assert.deepEqual(result.trust.map(e=>e.slice(0,2)),[['pointerdown',true],['click',true]]);
 assert(result.keys===8&&result.status==='docked'&&result.brake==='brake'&&result.available);
 assert(result.last-result.first===result.steps.length&&result.world.every(r=>r.steps===r.solverCalls&&r.pins));
 assert(result.steps.every(r=>r.ok&&r.solves===1&&r.queries>0&&r.in.at(-1)===1/60));
 assert(result.travel.headChecks>0&&!result.travel.lastFault&&result.travel.motion83.surveyMiss===0);
 assert(!errors.length);
 console.log('110 arrival',result.steps.length,result.position,result.travel);
}finally{await ctx.close()}

