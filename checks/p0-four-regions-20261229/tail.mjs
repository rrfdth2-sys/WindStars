// Timings use actual RAFs. No pixel or GL instrumentation before trace end.
// The same exclusive session then runs separate same-frame pixel checks.
import {tracing} from './survey.mjs';
import assert from 'node:assert/strict';
function install({cx,plan}){
  const w=window.__regionsFour,r=w.r,info=r.info.render,ctrl=r.__fourReturnRegions;
  const base=r.render,sm=r.shadowMap;
  if(!ctrl?.active||ctrl.roots!==44||ctrl.capacity!==6495)throw Error('candidate');
  w.frames=[];
  let seq=0,t=null,world=null,ix=0;
  const mark=name=>performance.mark('region.'+seq+'.'+name);
  const count=()=>[info.calls,info.triangles];
  const diff=a=>[info.calls-a[0],info.triangles-a[1]];
  const select=ctrl.select,restore=ctrl.restore;
  ctrl.select=function(f,isMain){
    const k=(isMain?'main':'mirror')+'.region';
    mark(k);try{return select(f,isMain)}finally{mark(k+'End')}
  };
  ctrl.restore=function(){
    const k=t?.order.at(-1)+'.restore';
    mark(k);try{return restore()}finally{mark(k+'End')}
  };
  function observe(scene,lane,call){
    const list=r.renderLists.get(scene,0),before=scene.onBeforeRender;
    const {init,finish,sort}=list,shadow=sm.render;
    const update=scene.updateMatrixWorld,own=Object.hasOwn(scene,'updateMatrixWorld');
    const m=x=>mark(lane+'.'+x);
    scene.updateMatrixWorld=function(...a){
      m('matrix');try{return update.apply(this,a)}finally{m('matrixEnd')}
    };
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
      if(own)scene.updateMatrixWorld=update;else delete scene.updateMatrixWorld;
      scene.onBeforeRender=before;list.init=init;list.finish=finish;list.sort=sort;sm.render=shadow;
    }
  }
  r.render=function(scene,cam,...rest){
    const target=r.getRenderTarget();
    const lane=cam.isOrthographicCamera?'grade':target?'mirror':'main';
    if(lane==='mirror'){
      if(t)throw Error('recursion');
      world=scene;t={serial:++seq,sample:false,order:[],target:[target.width,target.height],side:ctrl.active?'B':'A'};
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
  w.endTrace=()=>{
    document.removeEventListener('pointermove',trigger,true);
    r.render=base;ctrl.select=select;ctrl.restore=restore;ctrl.active=true;
    return w.frames;
  };
  return {sort:r.sortObjects,xr:r.xr.enabled,autoReset:r.info.autoReset,
    roots:ctrl.roots,leaves:ctrl.capacity,buildMs:ctrl.buildMs};

}
export async function run({ctx,page,cx,cy,save,metadata}){
  const plan=[{x:288,side:'B',skip:true},{x:-75,side:'A',skip:true}];
  // Same approach direction in all four rounds. Both sides at each angle twice.
  for(const schedule of ['ABBA','BAAB','BAAB','ABBA'])
    for(const [j,x] of [0,115,288,-75].entries())plan.push({x,side:schedule[j]});
  const rows=[];let receive;
  await page.exposeFunction('__completeFour',data=>receive(data));
  await page.mouse.move(cx,cy);await page.mouse.down({button:'right'});
  const stop=await tracing(ctx,page,save);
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
        console.log('Four sample',row.orderId,row.side,row.x,row.serial,f.serial,f.draw,f.tri,row.mirrorStats.skipped,row.mainStats.skipped);
        assert.equal(row.side,q.side);assert.equal(row.x,q.x);assert(row.trusted&&row.sameWorld);
        assert.deepEqual(row.order,['mirror','main','grade']);
        assert.deepEqual(s.size,metadata.size);assert.deepEqual(s.settings,metadata.init.state.settings);
        assert(s.safe&&f.steps===f.solverCalls&&f.pins&&!f.fallback);
        assert.equal(f.draw,row.main[0]+row.mirror[0]+row.grade[0]);
        assert.equal(f.tri,row.main[1]+row.mirror[1]+row.grade[1]);
        assert(Math.abs(row.yaw+.005*row.x)<1e-6);
        assert.equal(f.serial-rows[0].state.f.serial,row.serial-rows[0].serial);
      }finally{clearTimeout(timer)}
    }
    const frames=await page.evaluate(async()=>{
      await new Promise(requestAnimationFrame);
      return window.__regionsFour.endTrace();
    });
    save('frames',frames);save('timed',rows);
  }finally{
    await stop();
  }
  const span=await page.evaluate(()=>window.__regionsFour.r.domElement.__p0Frames55());
  save('timing-span',span);
  console.log('Four regions trace complete',rows.length);
  const check=await import('./pixels.mjs');
  await check.run({page,cx,cy,save,metadata});
}
