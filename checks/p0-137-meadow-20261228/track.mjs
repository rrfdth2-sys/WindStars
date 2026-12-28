import assert from 'node:assert/strict';
export async function run({page,ctx,save,cx,cy,metadata,opts}){
 const side=opts[0];
 assert(['A','B'].includes(side));
 const warm=await page.evaluate(async()=>{
    const w=window.__probe137,r=w.r;
    for(let i=0;i<15&&r.domElement.__p0Warm59?.().state==='active';i++)
      await new Promise(requestAnimationFrame);
    return {warm:r.domElement.__p0Warm59?.(),grass:w.maps.grass?.size,eco:w.maps.eco?.size};
 });
 save('warm',warm);console.log('137 warm',side,JSON.stringify(warm));
 assert(warm.grass===49&&warm.eco===25&&warm.warm.state==='complete');
 const cdp=await ctx.newCDPSession(page),events=[],rows=[];
 cdp.on('Tracing.dataCollected',({value})=>{for(const e of value){
   if(e.name.startsWith('meadow137.')||e.name==='FireAnimationFrame'&&e.ph==='X')
     events.push([e.name,e.ts,e.tts,e.tid,e.tdur??null,e.dur??null]);
 }});
 let receive;
 await page.exposeFunction('__complete137',data=>receive(data));
 const points=[49,147,49,147,49,147,49,0];
 await page.mouse.move(cx,cy);await page.mouse.down({button:'right'});
 await cdp.send('Tracing.start',{categories:'blink.user_timing,devtools.timeline',transferMode:'ReportEvents'});
 const record=row=>{
   rows.push(row);save('row-'+rows.length,row);
   console.log('137',side,rows.length,row.x,row.state.f.serial,row.seq,row.add.length,row.drop.length,row.disposed.length,row.uploads.length,row.del.length,
     Math.round(row.state.f.frame-row.state.f.sim-row.state.f.render));
 };
 const next=async input=>{
   const result=new Promise(resolve=>{receive=resolve});
   let timer;
   try{
     await input();
     return await Promise.race([result,new Promise((_,rej)=>timer=setTimeout(()=>rej(Error('input timeout')),110000))]);
   }finally{clearTimeout(timer)}
 };
 try{
   const init=await page.evaluate(async({cx,points})=>{
     const w=window.__probe137,initial=w.begin137();
     let ix=0;
     const trigger=e=>{
       if(!e.isTrusted||e.buttons!==2||e.target.id!=='world'||e.clientX!==cx+points[ix])return;
       document.removeEventListener('pointermove',trigger,true);
       const n=w.frames.length;
       const capture=()=>{
         if(w.frames.length===n){requestAnimationFrame(capture);return}
         const t=w.frames.at(-1);
         const row={...t,state:w.read(),trusted:e.isTrusted,x:points[ix++]};
         if(ix<points.length)document.addEventListener('pointermove',trigger,true);
         window.__complete137(row);
       };
       requestAnimationFrame(capture);
     };
     const walk=e=>{
       if(!e.isTrusted||e.code!=='KeyW'||e.repeat)return;
       document.removeEventListener('keydown',walk,true);
       const rows=[];
       let prior=w.frames.length;
       const capture=()=>{
         if(w.frames.length!==prior){
           rows.push({...w.frames.at(-1),state:w.read(),trusted:e.isTrusted,walk:rows.length+1,x:0});
           prior=w.frames.length;
         }
         if(rows.length===7)window.__complete137(rows);
         else requestAnimationFrame(capture);
       };requestAnimationFrame(capture);
     };
     document.addEventListener('keydown',walk,true);
     document.addEventListener('pointermove',trigger,true);
     await new Promise(requestAnimationFrame);
     return {initial,origin:{...w.frames.at(-1),x:0,state:w.read()}};
   },{cx,points});
   save('start',init);record(init.origin);
   for(const x of points)record(await next(()=>page.mouse.move(cx+x,cy)));
   await page.mouse.up({button:'right'});
   try{
     const walk=await next(()=>page.keyboard.down('w'));
     for(const row of walk)record(row);
   }finally{await page.keyboard.up('w')}
 }finally{
   const stop=new Promise(res=>cdp.once('Tracing.tracingComplete',res));
   await cdp.send('Tracing.end');await stop;await cdp.detach();save('trace',events);
 }
 const end=await page.evaluate(()=>{
   const w=window.__probe137;
   return {frames:w.frames,span:w.r.domElement.__p0Frames55().map(f=>[f.serial,f.steps,f.raf,f.solverCalls,f.draw,f.tri,f.frame,f.sim,f.render])};
 });
 save('measure',end);
 for(const row of rows){
   const f=row.state.f;
   assert.deepEqual(row.order,['mirror','main','grade']);
   assert.deepEqual(row.state.size,metadata.size);
   assert.deepEqual(row.state.settings,metadata.init.state.settings);
   assert(row.state.safe&&f.steps===f.solverCalls&&f.pins&&!f.fallback);
   assert.equal(f.draw,row.main[0]+row.mirror[0]+row.grade[0]);
   assert.equal(f.tri,row.main[1]+row.mirror[1]+row.grade[1]);
   if(!row.walk)assert(Math.abs(row.yaw+.005*row.x)<1e-6);
   assert.equal(f.serial-rows[0].state.f.serial,row.seq-rows[0].seq);
 }
 save('timed',rows);
 console.log('137 measured',side,events.length,rows.length);
}
