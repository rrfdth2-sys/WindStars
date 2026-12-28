import assert from 'node:assert/strict';
export async function run({page,ctx,save,cx,cy,metadata,opts}){
 const side=opts[0],B=side==='B';
 assert(['A','B'].includes(side));
 const warm=await page.evaluate(async()=>{
    const w=window.__probe134,r=w.r;
    for(let i=0;i<15&&r.domElement.__p0Warm59?.().state==='active';i++)
      await new Promise(requestAnimationFrame);
    w.late134();return {data:w.inventory134(),warm:r.domElement.__p0Warm59?.()};
 });
 save('warm',warm);console.log('134 warm',side,JSON.stringify({...warm.data,history:undefined,late:undefined}),warm.warm.state);
 assert(warm.data.parts>0&&!!warm.data.control===B&&warm.warm.state==='complete');
 if(B)assert(warm.data.control.active&&warm.data.table>0&&warm.data.control.prepared===warm.data.table);
 const cdp=await ctx.newCDPSession(page),events=[];
 cdp.on('Tracing.dataCollected',({value})=>{for(const e of value){
   if(e.name.startsWith('ws134.')||e.name==='FireAnimationFrame'&&e.ph==='X')
     events.push([e.name,e.ts,e.tts,e.tid,e.tdur??null,e.dur??null]);
 }});
 const rows=[];
 await cdp.send('Tracing.start',{categories:'blink.user_timing,devtools.timeline',transferMode:'ReportEvents'});
 try{
   await page.evaluate(()=>{
     const w=window.__probe134,r=w.r,raw=r.render;
     let sample;
     const mark=t=>performance.mark('ws134.'+sample.index+'.'+t);
     r.render=function(scene,cam,...rest){
       if(!sample)return raw.call(this,scene,cam,...rest);
       const name=cam.isOrthographicCamera?'grade':r.getRenderTarget()?'mirror':'main';
       if(!sample.order.length)mark('in');
       const info=r.info.render,d=info.calls,n=info.triangles;
       sample.order.push(name);
       if(name==='main'){sample.yaw=cam.rotation.y;sample.pitch=cam.rotation.x}
       try{return raw.call(this,scene,cam,...rest)}
       finally{
         sample[name]=[info.calls-d,info.triangles-n];mark(name);
       }
     };
     w.begin=(index,x)=>{sample={index,x,order:[],before:w.read134()}};
     w.done=()=>{
       const row=sample;sample=null;
       row.after=w.read134();row.state=w.read();
       return row;
     };
     w.restore=()=>{r.render=raw};
     w.arm=({cx,points})=>{
       let i=0;
       const trigger=e=>{
         if(!e.isTrusted||e.buttons!==2||e.target.id!=='world'||e.clientX!==cx+points[i])return;
         document.removeEventListener('pointermove',trigger,true);
         w.begin(i+1,points[i]);
         const capture=()=>{
           if(!sample.order.length){requestAnimationFrame(capture);return}
           const row=w.done();row.trusted=e.isTrusted;
           if(++i<points.length)document.addEventListener('pointermove',trigger,true);
           window.__complete134(row);
         };
         requestAnimationFrame(capture);
       };
       document.addEventListener('pointermove',trigger,true);
     };
   });
   const check=row=>{
     const f=row.state.f;
     assert.deepEqual(row.order,['mirror','main','grade']);
     assert.deepEqual(row.state.size,metadata.size);
     assert.deepEqual(row.state.settings,metadata.init.state.settings);
     assert(row.state.safe&&f.steps===f.solverCalls&&f.pins&&!f.fallback);
     assert.equal(f.draw,row.main[0]+row.mirror[0]+row.grade[0]);
     assert.equal(f.tri,row.main[1]+row.mirror[1]+row.grade[1]);
     assert(Math.abs(row.yaw+.005*row.x)<1e-6);
     if(B)assert(row.after.control.active&&row.after.table===row.after.control.prepared);
     save('row-'+row.index,row);rows.push(row);
     console.log('134 frame',side,row.index,row.x,f.serial,f.draw,row.after.new-row.before.new,row.after.sub-row.before.sub,row.after.table-row.before.table);
   };
   check(await page.evaluate(async()=>{
     const w=window.__probe134;w.begin(0,0);await new Promise(requestAnimationFrame);return w.done();
   }));
   const points=[49,147,245,294,245,147,49,0];
   let receive;
   await page.exposeFunction('__complete134',data=>receive(data));
   await page.mouse.move(cx,cy);await page.mouse.down({button:'right'});
   try{
     await page.evaluate(plan=>window.__probe134.arm(plan),{cx,points});
     for(const x of points){
       const data=new Promise(res=>{receive=res});await page.mouse.move(cx+x,cy);
       let timer;
       try{
         const row=await Promise.race([data,new Promise((_,rej)=>timer=setTimeout(()=>rej(Error('input timeout')),45000))]);
         assert(row.trusted&&row.x===x&&row.index===rows.length);check(row);
       }finally{clearTimeout(timer)}
     }
   }finally{await page.mouse.up({button:'right'})}
 }finally{
   const stop=new Promise(res=>cdp.once('Tracing.tracingComplete',res));
   await cdp.send('Tracing.end');await stop;await cdp.detach();save('trace',events);
 }
 const end=await page.evaluate(()=>{
   const w=window.__probe134;w.restore();
   return {meter:w.inventory134(),span:w.r.domElement.__p0Frames55().map(f=>[f.serial,f.steps,f.raf,f.solverCalls,f.draw,f.tri])};
 });
 save('measure',end);
 let ext=0;
 for(const [pixel,count] of end.meter.history){assert.equal(pixel,ext);ext+=count}
 assert.equal(16*ext,end.meter.table);
 if(B)assert.equal(end.meter.control.prepared,end.meter.table);
 for(const row of rows){
   const find=label=>events.find(x=>x[0]==='ws134.'+row.index+'.'+label);
   const a=find('in'),m=find('mirror'),t=find('main'),b=find('grade');
   const frame=events.find(x=>x[0]==='FireAnimationFrame'&&x[3]===a?.[3]&&x[1]<=a[1]&&x[1]+x[5]>=b?.[1]);
   assert(a&&m&&t&&b&&frame&&a[2]&&b[2]&&frame[4]>0);
   row.us={render:b[2]-a[2],callback:frame[4],mirror:m[2]-a[2],main:t[2]-m[2],wall:frame[5]};
 }
 save('timed',rows);
 console.log('134 CPU',side,rows.map(r=>Math.round(r.us.render/1000)));
}
