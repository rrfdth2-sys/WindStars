import assert from 'node:assert/strict';
export async function run({page,ctx,save,cx,cy,metadata,opts}){
 const side=opts[0],B=side==='B';
 assert(['A','B'].includes(side));
 const warm=await page.evaluate(async()=>{
    const w=window.__probe136,r=w.r;
    for(let i=0;i<15&&r.domElement.__p0Warm59?.().state==='active';i++)
      await new Promise(requestAnimationFrame);
    return {data:w.inventory136(),warm:r.domElement.__p0Warm59?.()};
 });
 save('warm',warm);console.log('136 warm',side,JSON.stringify(warm.data.stats),warm.warm.state);
 assert(warm.data.cells.length>=39&&warm.warm.state==='complete');
 assert.equal(warm.data.cells.some(x=>x.index>0),B);
 const cdp=await ctx.newCDPSession(page),events=[];
 cdp.on('Tracing.dataCollected',({value})=>{for(const e of value){
   if(e.name.startsWith('ws136.')||e.name==='FireAnimationFrame'&&e.ph==='X')
     events.push([e.name,e.ts,e.tts,e.tid,e.tdur??null,e.dur??null]);
 }});
 const rows=[];
 await cdp.send('Tracing.start',{categories:'blink.user_timing,devtools.timeline',transferMode:'ReportEvents'});
 try{
   await page.evaluate(()=>{
     const w=window.__probe136,r=w.r,raw=r.render;
     let sample;
     const mark=t=>performance.mark('ws136.'+sample.index+'.'+t);
     r.render=function(scene,cam,...rest){
       if(!sample)return raw.call(this,scene,cam,...rest);
       const name=cam.isOrthographicCamera?'grade':r.getRenderTarget()?'mirror':'main';
       if(!sample.order.length)mark('in');
       const info=r.info.render,d=info.calls,n=info.triangles;
       sample.order.push(name);w.pass=name;
       if(name==='main'){sample.yaw=cam.rotation.y;sample.pitch=cam.rotation.x}
       try{return raw.call(this,scene,cam,...rest)}
       finally{
         sample[name]=[info.calls-d,info.triangles-n];mark(name);w.pass=null;
       }
     };
     w.begin=(index,x)=>{w.point=index;sample={index,x,order:[],before:w.read136()}};
     w.done=()=>{
       const row=sample;sample=null;w.point=null;
       row.after=w.read136();row.state=w.read();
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
           window.__complete136(row);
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
     if(!row.walk)assert(Math.abs(row.yaw+.005*row.x)<1e-6);
     assert.equal(row.after.bakedSub,0);
     save('row-'+row.index,row);rows.push(row);
     console.log('136 frame',side,row.index,row.x,f.serial,f.draw,row.after.new-row.before.new,row.after.sub-row.before.sub,row.after.baked-row.before.baked);
   };
   check(await page.evaluate(async()=>{
     const w=window.__probe136;w.begin(0,0);await new Promise(requestAnimationFrame);return w.done();
   }));
   const points=[49,147,245,294,245,147,49,0];
   let receive;
   await page.exposeFunction('__complete136',data=>receive(data));
   await page.mouse.move(cx,cy);await page.mouse.down({button:'right'});
   try{
     await page.evaluate(plan=>window.__probe136.arm(plan),{cx,points});
     for(const x of points){
       const data=new Promise(res=>{receive=res});await page.mouse.move(cx+x,cy);
       let timer;
       try{
         const row=await Promise.race([data,new Promise((_,rej)=>timer=setTimeout(()=>rej(Error('input timeout')),45000))]);
         assert(row.trusted&&row.x===x&&row.index===rows.length);check(row);
       }finally{clearTimeout(timer)}
     }
   }finally{await page.mouse.up({button:'right'})}
   // A separate trusted walking input, after the original eight turn samples.
   await page.evaluate(()=>{
      const w=window.__probe136;
      const start=e=>{
        if(!e.isTrusted||e.code!=='KeyW'||e.repeat)return;
        document.removeEventListener('keydown',start,true);
        w.begin(9,0);
        const done=()=>{
           const row=w.done();row.trusted=e.isTrusted;row.walk=true;
           window.__complete136(row);
        };
        requestAnimationFrame(done);
      };
      document.addEventListener('keydown',start,true);
   });
   const moved=new Promise(res=>{receive=res});
   await page.keyboard.down('w');
   try{
     const walk=await moved;
     assert(walk.trusted&&walk.state.input.key===1);check(walk);
   }finally{await page.keyboard.up('w')}
 }finally{
   const stop=new Promise(res=>cdp.once('Tracing.tracingComplete',res));
   await cdp.send('Tracing.end');await stop;await cdp.detach();save('trace',events);
 }
 const end=await page.evaluate(()=>{
   const w=window.__probe136;w.restore();
   return {meter:w.inventory136(),span:w.r.domElement.__p0Frames55().map(f=>[f.serial,f.steps,f.raf,f.solverCalls,f.draw,f.tri])};
 });
 save('measure',end);
 for(const row of rows){
   const find=label=>events.find(x=>x[0]==='ws136.'+row.index+'.'+label);
   const a=find('in'),m=find('mirror'),t=find('main'),b=find('grade');
   const frame=events.find(x=>x[0]==='FireAnimationFrame'&&x[3]===a?.[3]&&x[1]<=a[1]&&x[1]+x[5]>=b?.[1]);
   assert(a&&m&&t&&b&&frame&&a[2]&&b[2]&&frame[4]>0);
   row.us={render:b[2]-a[2],callback:frame[4],mirror:m[2]-a[2],main:t[2]-m[2],wall:frame[5]};
 }
 save('timed',rows);
 save('hashes',await page.evaluate(()=>window.__probe136.hash136()));
 console.log('136 CPU',side,rows.map(r=>Math.round(r.us.render/1000)));
}
