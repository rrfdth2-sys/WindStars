// No draw hooks or pixel readback. Measure CPU across the renderer via Chromium
// thread timestamps. The in-game wall timer remains intact.
import assert from 'node:assert/strict';
export async function run({page,ctx,save,cx,cy,width,height,metadata,opts}){
 const [schedule='ABBABAAB',poses='still,turn,walk',sweep='48',verbosity='normal']=opts;
 assert(/^[ABC]+$/.test(schedule));
 const warm=await page.evaluate(async()=>{
   const w=window.__draw129,r=w.r,control=r.__p0Draw129,c=r.domElement;
   const next=()=>new Promise(requestAnimationFrame);
   for(let i=0;i<16&&c.__p0Warm59?.().state==='active';i++)await next();
   if(!control)return {warm:c.__p0Warm59?.().state??'none',available:false};
   for(const path of 'ABBA'){
      control.active=path==='B';await next();
   }
   return {warm:c.__p0Warm59?.().state??'none',...control,available:true};
 });
 console.log('129 warm',JSON.stringify(warm));save('warm',warm);
 assert(warm.available||!/[BC]/.test(schedule)&&!poses.includes('sweep'));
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
      const list=r.renderLists.get(scene,0),sort=list.sort,update=scene.updateMatrixWorld,original=scene.onBeforeRender;
      const shadow=r.shadowMap.render,log=k=>mark(name+'-'+k);
      scene.updateMatrixWorld=function(...a){
        log('world');update.apply(this,a);log('updated');
        const p=this.onBeforeRender;
        this.onBeforeRender=function(...a){
          log('pre');try{return p.apply(this,a)}finally{log('prepared')}
        };
      };
      list.sort=function(...a){log('sort');try{return sort.apply(this,a)}finally{log('sorted')}};
      r.shadowMap.render=function(...a){log('shadow');try{return shadow.apply(this,a)}finally{log('shadowed')}};
      try{return draw()}
      finally{scene.updateMatrixWorld=update;scene.onBeforeRender=original;list.sort=sort;r.shadowMap.render=shadow}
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
      if(ctrl){ctrl.active=path!=='A';ctrl.fine=path==='B'}
      sample={index,path,phase,order:[]};
    };
    w.finish=()=>{
      const s=sample;sample=null;
      const state=w.read();
      s.state=state;
      if(ctrl&&ctrl.active)s.batches=[{...ctrl.mirror},{...ctrl.main}];
      return s;
    };
    w.arm=(index,path,phase,x)=>{
      let fire;
      w.moved=new Promise(resolve=>{fire=resolve});
      const trigger=e=>{
        if(!e.isTrusted||e.buttons!==2||e.target.id!=='world'||e.clientX!==x)return;
        document.removeEventListener('pointermove',trigger,true);
        w.begin(index,path,phase);
        const capture=()=>{
          if(!sample.order.length){requestAnimationFrame(capture);return}
          fire({...w.finish(),x,buttons:e.buttons,trusted:e.isTrusted});
        };
        requestAnimationFrame(capture);
      };
      document.addEventListener('pointermove',trigger,true);
    };
    w.clear=()=>{sample=null;r.render=raw;if(ctrl){ctrl.active=true;ctrl.fine=true}};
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
     const inverse={A:'B',B:'A'};
     const at=i=>cx+Math.round(extent*(i+1)/(n+1));
     const move=async(phase,x,path)=>{
       await page.evaluate(p=>window.__draw129.arm(...p),[rows.length,path,phase,x]);
       await page.mouse.move(x,cy);
       const row=await page.evaluate(async()=>{
         const timeout=new Promise((_,reject)=>setTimeout(()=>reject(Error('missing input')),30000));
         return Promise.race([window.__draw129.moved,timeout]);
       });
       assert(row.trusted&&row.x===x&&row.buttons===2&&row.index===rows.length);
       rows.push(row);
       if(rows.length%4===0)console.log('129 rotate',phase,rows.length,row.x,row.yaw,row.state.input.move);
     };
     await page.mouse.move(cx,cy);await page.mouse.down({button:'right'});
     try{
       for(let i=0;i<n;i++)await move('right',at(i),half[i]);
       await page.mouse.move(cx+extent,cy);
       for(let i=n-1;i>=0;i--)await move('left',at(i),inverse[half[i]]);
       await page.mouse.move(cx,cy);
     }finally{await page.mouse.up({button:'right'})}
   }
   if(poses.includes('walk')){
     await page.keyboard.down('w');
     try{await next('walk')}finally{await page.keyboard.up('w')}
   }
   const nextIntervals=await page.evaluate(async()=>{
     const w=window.__draw129;
     w.clear();
     await new Promise(requestAnimationFrame);
     return Object.fromEntries(w.r.domElement.__p0Frames55().map(f=>[f.serial-1,f.raf]));
   });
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
