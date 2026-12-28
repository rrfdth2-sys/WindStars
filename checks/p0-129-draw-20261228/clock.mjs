// No draw hooks or pixel readback. Measure CPU across the renderer via Chromium
// thread timestamps. The in-game wall timer remains intact.
import assert from 'node:assert/strict';
export async function run({page,ctx,save,cx,cy,width,height,metadata,opts}){
 const [schedule='ABBABAAB',poses='still,turn,walk',sweep='48',verbosity='normal']=opts;
 assert(/^[ABC]+$/.test(schedule)&&['normal','profile','isolated'].includes(verbosity));
 const isolated=verbosity==='isolated';
 if(isolated)assert(/^(A+|B+)$/.test(schedule)&&schedule.length>=4&&schedule.length<=64&&poses==='still,sweep,walk');
 const warm=await page.evaluate(async isolated=>{
   const w=window.__draw129,r=w.r,control=r.__p0Draw129,c=r.domElement;
   const next=()=>new Promise(requestAnimationFrame);
   for(let i=0;i<16&&c.__p0Warm59?.().state==='active';i++)await next();
   if(isolated)for(let i=0;i<4;i++)await next();
   if(!control||isolated)return {warm:c.__p0Warm59?.().state??'none',...(control??{}),available:!!control};
   for(const path of 'ABBA'){
      control.active=path==='B';await next();
   }
   return {warm:c.__p0Warm59?.().state??'none',...control,available:true};
 },isolated);
 console.log('129 warm',JSON.stringify(warm));save('warm',warm);
 if(isolated){
   assert(schedule[0]==='A'?!warm.available:warm.available&&warm.active&&warm.fine&&warm.pair);
 }else assert(warm.available||!/[BC]/.test(schedule)&&!poses.includes('sweep'));
 save('protocol',{schedule,poses,verbosity,isolated,web:metadata.web,launcher:metadata.launcher});
 const cdp=await ctx.newCDPSession(page),events=[];
 cdp.on('Tracing.dataCollected',({value})=>{for(const e of value){
   if(e.name.startsWith('ws129.')||e.name==='FireAnimationFrame'&&e.ph==='X')
     events.push([e.name,e.ts,e.tts,e.tid,e.tdur??null,e.dur??null]);
 }});
 await cdp.send('Tracing.start',{categories:'blink.user_timing,devtools.timeline',transferMode:'ReportEvents'});
 await page.evaluate(verbosity=>{
    const w=window.__draw129,r=w.r,ctrl=r.__p0Draw129;
    let sample=null;
    const raw=r.render,mark=t=>performance.mark('ws129.'+sample.index+'.'+t);
    function profile(scene,cam,name,draw){
      const list=r.renderLists.get(scene,0),sort=list.sort,init=list.init,update=scene.updateMatrixWorld,original=scene.onBeforeRender;
      const shadow=r.shadowMap.render,log=k=>mark(name+'-'+k);
      let updated=false;
      scene.updateMatrixWorld=function(...a){
        log('world');update.apply(this,a);log('updated');updated=true;
      };
      scene.onBeforeRender=function(...a){
        if(!updated){log('world');log('updated')}
        log('pre');return original.apply(this,a);
      };
      list.init=function(...a){log('prepared');return init.apply(this,a)};
      list.sort=function(...a){log('sort');try{return sort.apply(this,a)}finally{log('sorted')}};
      r.shadowMap.render=function(...a){log('shadow');try{return shadow.apply(this,a)}finally{log('shadowed')}};
      try{return draw()}
      finally{scene.updateMatrixWorld=update;scene.onBeforeRender=original;list.init=init;list.sort=sort;r.shadowMap.render=shadow}
    }
    r.render=function(scene,cam,...rest){
      if(!sample)return raw.call(this,scene,cam,...rest);
      const k=cam.isOrthographicCamera?'grade':r.getRenderTarget()?'mirror':'main';
      if(!sample.order.length)mark('in');
      const info=r.info.render,d=info.calls,n=info.triangles;
      sample.order.push(k);
      const stamp=performance.now();
      if(k==='main'){sample.yaw=cam.rotation.y;sample.pitch=cam.rotation.x}
      try{
        if(verbosity==='profile'&&k!=='grade')return profile(scene,cam,k,()=>raw.call(this,scene,cam,...rest));
        return raw.call(this,scene,cam,...rest)
      }finally{
        sample[k]=[info.calls-d,info.triangles-n,performance.now()-stamp];
        if(k==='grade')mark('out');
        else mark(k);
      }
    };
    w.begin=(index,path,phase)=>{
      if(ctrl&&verbosity!=='isolated'){ctrl.active=path!=='A';ctrl.fine=path==='B'}
      sample={index,path,phase,order:[]};
    };
    w.finish=()=>{
      const s=sample;sample=null;
      const state=w.read();
      s.state=state;
      if(ctrl&&ctrl.active)s.batches=[{...ctrl.mirror},{...ctrl.main}];
      return s;
    };
    w.arm=points=>{
      let i=0;
      const trigger=e=>{
        const [index,path,phase,x]=points[i];
        if(!e.isTrusted||e.buttons!==2||e.target.id!=='world'||e.clientX!==x)return;
        document.removeEventListener('pointermove',trigger,true);
        w.begin(index,path,phase);
        const capture=()=>{
          if(!sample.order.length){requestAnimationFrame(capture);return}
          const row={...w.finish(),x,buttons:e.buttons,trusted:e.isTrusted};
          if(++i<points.length)document.addEventListener('pointermove',trigger,true);
          window.__ws129Captured(row);
        };
        requestAnimationFrame(capture);
      };
      document.addEventListener('pointermove',trigger,true);
    };
    w.clear=()=>{sample=null;r.render=raw;if(ctrl&&verbosity!=='isolated'){ctrl.active=true;ctrl.fine=true}};
 },verbosity);
 const rows=[];
 const next=async(phase,sched=schedule)=>{
   const block=await page.evaluate(async({phase,sched,index})=>{
     const w=window.__draw129,block=[];
     for(const path of sched){
       w.begin(index++,path,phase);
       await new Promise(requestAnimationFrame);
       block.push(w.finish());
     }
     return block;
   },{phase,sched,index:rows.length});
   rows.push(...block);
   console.log('129 timed',phase,rows.length,JSON.stringify(block.map(s=>[s.path,s.state.f.serial,s.state.f.draw,Math.round(s.state.f.render)])));
 };
 try{
   if(poses.includes('still'))await next('still');
   if(poses.includes('turn')){
     await page.mouse.move(cx,cy);await page.mouse.down({button:'right'});
     try{
       const step=+sweep;
       for(const [label,x] of [['edge',step],['east',Math.min(294,Math.floor(width*.44))],['return',0]]){
         await page.mouse.move(cx+x,cy);
         await next(label);
       }
     }finally{await page.mouse.up({button:'right'})}
   }
   if(poses.includes('sweep')){
     const half=[...schedule],n=half.length,extent=Math.min(294,Math.floor(width*.44));
     assert(n<=extent/2&&half.every(s=>s==='A'||s==='B'));
     const inverse=isolated?{A:'A',B:'B'}:{A:'B',B:'A'};
     const at=i=>cx+Math.round(extent*(i+1)/(n+1));
     const plan=[];
     for(let i=0;i<n;i++)plan.push([rows.length+plan.length,half[i],'right',at(i)]);
     for(let i=n-1;i>=0;i--)plan.push([rows.length+plan.length,inverse[half[i]],'left',at(i)]);
     let received;
     await page.exposeFunction('__ws129Captured',row=>received(row));
     await page.mouse.move(cx,cy);await page.mouse.down({button:'right'});
     try{
       await page.evaluate(data=>window.__draw129.arm(data),plan);
       for(let i=0;i<plan.length;i++){
         if(i===n)await page.mouse.move(cx+extent,cy);
         const [index,path,phase,x]=plan[i];
         const done=new Promise(res=>{received=res});
         await page.mouse.move(x,cy);
         let timer,row;
         try{
           const fail=new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('missing trusted input at '+index)),240000)});
           row=await Promise.race([done,fail]);
         }finally{clearTimeout(timer)}
         assert(row.trusted&&row.x===x&&row.buttons===2&&row.index===rows.length&&row.path===path);
         rows.push(row);
         console.log('129 rotate',phase,rows.length,row.state.f.serial,Math.round(row.yaw*1000),row.state.input.move);
       }
       await page.mouse.move(cx,cy);
     }finally{await page.mouse.up({button:'right'})}
   }
   if(poses.includes('walk')){
     await page.keyboard.down('w');
     try{await next('walk')}finally{await page.keyboard.up('w')}
   }
   const {nextIntervals,span}=await page.evaluate(async isolated=>{
     const w=window.__draw129;
     w.clear();
     await new Promise(requestAnimationFrame);
     const frames=w.r.domElement.__p0Frames55();
     const nextIntervals=Object.fromEntries(frames.map(f=>[f.serial-1,f.raf]));
     const span=frames.map(f=>Object.fromEntries(
       'serial draw tri render frame sim raf programs steps solverCalls colliders pins fallback active'.split(' ').map(k=>[k,f[k]])));
     return {nextIntervals,span};
   },isolated);
   save('span',span);
   for(const row of rows){
     row.nextRaf=nextIntervals[row.state.f.serial];
     assert(row.nextRaf>0);
   }
 }finally{
   const stop=new Promise(res=>cdp.once('Tracing.tracingComplete',res));
   await cdp.send('Tracing.end');await stop;await cdp.detach();
   save('trace',events);save('frames',rows);
 }
 const reduced=[];
 for(const row of rows){
    const find=label=>events.find(x=>x[0]==='ws129.'+row.index+'.'+label);
    const a=find('in'),m=find('mirror'),t=find('main'),b=find('out');
    const frame=events.find(x=>x[0]==='FireAnimationFrame'&&x[3]===a?.[3]&&x[1]<=a[1]&&x[1]+x[5]>=b?.[1]);
    assert(a&&m&&t&&b&&frame&&a[2]&&b[2]&&frame[4]>0);
    assert.deepEqual(row.order,['mirror','main','grade']);
    assert.deepEqual(row.state.size,metadata.size);
    assert.deepEqual(row.state.settings,metadata.init.state.settings);
    const q=row.state.f;
    assert(row.state.safe&&q.steps===q.solverCalls&&q.pins&&!q.fallback);
    assert.equal(q.draw,row.main[0]+row.mirror[0]+row.grade[0]);
    assert.equal(q.tri,row.main[1]+row.mirror[1]+row.grade[1]);
    row.us=[a[1]-frame[1],b[1]-frame[1],frame[5],a[2]-frame[2],m[2]-frame[2],t[2]-frame[2],b[2]-frame[2],frame[4]];
    reduced.push(row);
 }
 save('timed',reduced);
 console.log('129 cpu ms',reduced.map(d=>d.path+Math.round((d.us[6]-d.us[3])/1000)).join(' '));
}
