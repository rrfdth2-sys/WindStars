export function hookPair(){}
export async function pair({legacy,id}){
 const {r,s,c,sky,grade}=window.__ws119,el=r.domElement,g=r.getContext(),pid=window.__grassPointer;
 const expect=(ok,key)=>{if(!ok)throw Error(key)};
 const next=()=>new Promise(requestAnimationFrame);
 const pointer=(y,x=203)=>el.dispatchEvent(new PointerEvent('pointermove',{pointerType:'mouse',pointerId:pid,buttons:2,bubbles:true,clientX:x,clientY:y}));
 const water=s.getObjectByName('s4/lake-and-river'),u=water.material.uniforms;
 const original=sky.reflect,apply=grade.apply,gate=sky.unused119,raw=r.render,rt=r.setRenderTarget;
 const fields=['serial','draw','tri','steps','solverCalls','ownerSteps','active','pins','fallback','frame','render','sim','fixed','raf','programs','colliders'];
 const state=()=>{
   const f=el.__p0Frames55().at(-1),p=el.c03ReadOnly,z=el.__p0SealedRead(),guard=el.__p0Guard53(),y=JSON.parse(el.dataset.m02UnifiedYard);
   return {...Object.fromEntries(fields.map(k=>[k,f[k]])),ground:p.grounded,atSpawn:Math.hypot(p.p[0],p.p[2]-115)<.25,
     old:legacy.filter(([k,v])=>localStorage.getItem(k)===v).length,
     q:document.querySelector('#quality').selectedIndex,adaptive:document.querySelector('#adaptive').checked,
     safe:z.buffers.length===2&&z.buffers.every(Boolean)&&z.total===7784&&guard.vehicles===5&&guard.lifts===2&&!z.fallback&&!guard.fallbacks&&
       y.receiver.closed&&!y.receiver.authority&&y.receiver.bufferSolid&&y.receiver.bufferEnabled};
 };
 await next();
 for(let i=0;i<20&&el.__p0Warm59?.().state==='active';i++)await next();
 const warm=el.__p0Warm59?.().state??'none';
 expect(el.hasPointerCapture(pid)&&gate&&r.getRenderTarget()===null&&!r.info.autoReset&&['complete','none'].includes(warm),'bad setup '+warm);
 const timing=[],checks=[];
 let frame=null,inside=false;
 r.setRenderTarget=function(...a){
   if(inside)frame.targets.push(a[0]?[a[0].width,a[0].height]:null);
   return rt.apply(this,a);
 };
 r.render=function(sc,eye,...args){
   if(!frame)return raw.call(this,sc,eye,...args);
   const k=sc===s?(eye===c?'main':'mirror'):'grade',info=r.info.render,x=info.calls,y=info.triangles;
   frame.order.push(k);
   const beg=performance.now();
   try{return raw.call(this,sc,eye,...args)}
   finally{frame.ms[k]=performance.now()-beg;frame.draws[k]=[info.calls-x,info.triangles-y]}
 };
 sky.reflect=function(...args){
   if(!frame)return original.apply(this,args);
   const t=u.time.value,rain=u.rain.value,day=u.day.value;
   if(frame.index>=0)performance.mark('ws119-in-'+frame.index);
   const start=performance.now();inside=true;
   try{return original.apply(this,args)}
   finally{
     frame.pass=performance.now()-start;inside=false;
     frame.ok=!!args[2]&&args[0]===r&&args[1]===c&&r.getRenderTarget()===null&&r.shadowMap.autoUpdate&&water.visible&&
       u.time.value===t&&u.rain.value===rain&&u.day.value===day&&u.enabled.value===1;
     frame.time=t;frame.rain=rain;frame.day=day;frame.pitch=c.rotation.x;frame.yaw=c.rotation.y;
   }
 };
 grade.apply=function(...a){
   try{return apply.apply(this,a)}finally{if(frame?.index>=0)performance.mark('ws119-out-'+frame.index)}
 };
 async function sample(path,group,y,block,prime=false){
   sky.unused119=path==='A'?undefined:gate;
   pointer(y);frame={path,group,y,block,index:prime?-1:timing.length,draws:{mirror:[0,0]},ms:{mirror:0},order:[],targets:[]};
   await next();
   const f=frame;frame=null;
   Object.assign(f,state());f.skipped=!f.order.includes('mirror');
   (prime?checks:timing).push(f);
   if(prime||f.index%4===3)console.log('119 frame '+JSON.stringify([f.index,group,path,f.y,f.pitch,f.order,f.draws.mirror,f.pass,f.frame]));
   return f;
 }
 try{
   for(const path of 'ABBA')await sample(path,'warm-away',41,-1,true);
   if(!checks.some(x=>x.skipped)){
     const slots={},unknown=[];s.traverse(o=>{if(o.material)for(const m of [].concat(o.material))slots[m.type]=(slots[m.type]||0)+1;
       if(o!==water&&(o.onBeforeRender!==s.onBeforeRender||o.onAfterRender!==s.onAfterRender||o.customDepthMaterial||o.customDistanceMaterial))unknown.push(o.type)});
     console.log('119 fallback '+JSON.stringify([slots,unknown.slice(0,20),warm,gate(r,c)]));
     throw Error('no skip');
   }
   const short=id.startsWith('complete-short');
   for(const [i,path] of [...(short?'ABBA':'ABBABAAB')].entries())await sample(path,'away',41,Math.floor(i/4));
   const turn=id==='complete-short-window'?[174,41,174]:short?[174,95,41,84,174]:[174,104,54,41,27,84,174];
   for(const y of [100,174])await sample('A','prime',y,-1,true);
   for(const [i,path] of [...'ABBA'].entries())for(const y of turn)await sample(path,'arc',y,i);
 }finally{
   r.render=raw;r.setRenderTarget=rt;sky.reflect=original;sky.unused119=gate;grade.apply=apply;
 }
 return {timing,checks,warm,alive:!g.isContextLost(),error:g.getError()};
}
