// One real production render per RAF. No GL wrappers or readPixels.
// Alternate the freshly built Four switch only, with the camera path
// and approach direction repeated. See TIMING.zh-CN.md for limitations.
import assert from 'node:assert/strict';
function install({cx,plan}){
  const w=window.__p132Four,r=w.r,info=r.info.render,ctrl=r.__p132FourS43;
  const base=r.render,sm=r.shadowMap;
  if(!ctrl?.active||ctrl.batches!==18||ctrl.capacity!==786)throw Error('candidate');
  w.frames=[];
  let seq=0,t=null,world=null,ix=0;
  const mark=name=>performance.mark('four.'+seq+'.'+name);
  const count=()=>[info.calls,info.triangles];
  const diff=a=>[info.calls-a[0],info.triangles-a[1]];
  function observe(scene,lane,call){
    const list=r.renderLists.get(scene,0),before=scene.onBeforeRender;
    const {init,finish,sort}=list,shadow=sm.render;
    const m=x=>mark(lane+'.'+x);
    // The production culler chains the user's pre-render hook before
    // selecting terrain, structures and the switch, then Three calls init.
    scene.onBeforeRender=function(...a){
      try{return before.apply(this,a)}finally{m('select')}
    };
    list.init=function(...a){
      m('selectEnd');const step=init.apply(this,a);m('project');return step;
    };
    list.finish=function(...a){m('projectEnd');return finish.apply(this,a)};
    list.sort=function(...a){
      m('sort');try{return sort.apply(this,a)}finally{m('sortEnd')}
    };
    sm.render=function(lights,...rest){
      const n=count(),light=lights[0]?.shadow;
      m('shadow');
      try{return shadow.call(this,lights,...rest)}
      finally{
        m('shadowEnd');
        t[lane+'Info']={shadow:diff(n),lights:lights.length,auto:sm.autoUpdate,
          map:[light?.map?.width,light?.map?.height],
          list:[list.opaque.length,list.transmissive.length,list.transparent.length]};
      }
    };
    try{return call()}
    finally{
      scene.onBeforeRender=before;list.init=init;list.finish=finish;list.sort=sort;sm.render=shadow;
    }
  }
  r.render=function(scene,cam,...rest){
    const target=r.getRenderTarget();
    const lane=cam.isOrthographicCamera?'grade':target?'mirror':'main';
    if(lane==='mirror'){
      if(t)throw Error('recursion');
      world=scene;t={seq:++seq,order:[],target:[target.width,target.height],side:ctrl.active?'B':'A'};
    }
    if(!t)return base.call(this,scene,cam,...rest);
    mark(lane+'.start');t.order.push(lane);
    if(lane==='main'){
      t.sameWorld=world===scene;t.yaw=cam.rotation.y;t.pitch=cam.rotation.x;
    }
    const n=count(),call=()=>base.call(this,scene,cam,...rest);
    try{return lane==='grade'?call():observe(scene,lane,call)}
    finally{
      mark(lane+'.end');t[lane]=diff(n);
      if(lane==='grade'){w.frames.push(t);t=null}
      else t[lane+'Stats']={...ctrl[lane]};
    }
  };
  const trigger=e=>{
    const p=plan[ix];
    if(!e.isTrusted||!p||e.buttons!==2||e.target.id!=='world'||e.clientX!==cx+p.x)return;
    document.removeEventListener('pointermove',trigger,true);
    const n=w.frames.length;ctrl.active=p.side==='B';
    const capture=()=>{
      if(w.frames.length===n){requestAnimationFrame(capture);return}
      const frame=w.frames.at(-1);
      const row={...frame,state:w.read(),trusted:e.isTrusted,x:p.x,orderId:ix++,skip:p.skip||false};
      if(ix<plan.length)document.addEventListener('pointermove',trigger,true);
      window.__completeFour(row);
    };
    requestAnimationFrame(capture);
  };
  document.addEventListener('pointermove',trigger,true);
  return {sort:r.sortObjects,xr:r.xr.enabled,autoReset:r.info.autoReset};
}
export async function run({ctx,page,cx,cy,save,metadata}){
  const plan=[{x:294,side:'B',skip:true},{x:147,side:'A',skip:true}];
  // Each point is approached from the same previous angle in each round.
  // All four angles have ABBA or BAAB across rounds. First two moves warm
  // both code paths, including the complete 18-buffer allocation.
  for(const schedule of ['ABBA','BAAB','BAAB','ABBA'])
    for(const [j,x] of [196,245,294,147].entries())plan.push({x,side:schedule[j]});
  const cdp=await ctx.newCDPSession(page),events=[],rows=[],main=[];
  let lost=null,receive;
  cdp.on('Tracing.dataCollected',({value})=>{
    for(const e of value){
      if(e.ph==='M'&&e.name==='thread_name'&&e.args?.name==='CrRendererMain')main.push([e.pid,e.tid]);
      if(e.name.startsWith('four.')||e.name==='FireAnimationFrame'||
        /WaitForGetOffset|WaitForAvailableEntries|WaitForCmd/.test(e.name))
        events.push([e.name,e.ts,e.tts??null,e.tid,e.tdur??null,e.dur??null,e.pid,e.ph]);
    }
  });
  cdp.on('Tracing.tracingComplete',e=>{lost=e.dataLossOccurred??null});
  await page.exposeFunction('__completeFour',data=>receive(data));
  await page.mouse.move(cx,cy);await page.mouse.down({button:'right'});
  await cdp.send('Tracing.start',{categories:'blink.user_timing,devtools.timeline,gpu',transferMode:'ReportEvents'});
  try{
    const start=await page.evaluate(install,{cx,plan});save('plan',{start,plan});
    for(const q of plan){
      const result=new Promise(resolve=>{receive=resolve});
      let timer;
      try{
        await page.mouse.move(cx+q.x,cy);
        const row=await Promise.race([result,new Promise((_,reject)=>timer=setTimeout(()=>reject(Error('input timeout')),110000))]);
        const s=row.state,f=s.f;
        save('row-'+rows.length,row);rows.push(row);
        console.log('Four sample',row.orderId,row.side,row.x,row.seq,f.serial,f.draw,f.tri,row.mirrorStats.packed,row.mainStats.packed);
        assert.equal(row.side,q.side);assert.equal(row.x,q.x);assert(row.trusted&&row.sameWorld);
        assert.deepEqual(row.order,['mirror','main','grade']);
        assert.deepEqual(s.size,metadata.size);assert.deepEqual(s.settings,metadata.init.state.settings);
        assert(s.safe&&f.steps===f.solverCalls&&f.pins&&!f.fallback);
        assert.equal(f.draw,row.main[0]+row.mirror[0]+row.grade[0]);
        assert.equal(f.tri,row.main[1]+row.mirror[1]+row.grade[1]);
        assert(Math.abs(row.yaw+.005*row.x)<1e-6);
        assert.equal(f.serial-rows[0].state.f.serial,row.seq-rows[0].seq);
      }finally{clearTimeout(timer)}
    }
    await page.mouse.up({button:'right'});
    const frames=await page.evaluate(async()=>{
      await new Promise(requestAnimationFrame);
      return window.__p132Four.frames;
    });
    save('frames',frames);save('timed',rows);
  }finally{
    const complete=new Promise(res=>cdp.once('Tracing.tracingComplete',res));
    await cdp.send('Tracing.end');await complete;await cdp.detach();
    save('trace',events);save('trace-info',{lost,main});
  }
  console.log('Four trace',events.length,rows.length,lost);
}
