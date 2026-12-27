// Wrap only the two functions installed by 59 and the private opt-in batch.
// The subsequent warmup wrapper remains in place. Neither code nor assets
// are substituted at runtime. No change to the clock, user camera or RAF.
export function hookPair(){
 const ui=window.__THREE_DEVTOOLS__=new EventTarget();
 const w=window.__ws112={chain:[]};
 ui.addEventListener('observe',ev=>{
   const r=ev.detail;
   if(!r.isWebGLRenderer||r.domElement.id!=='world')return;
   w.r=r;
   const desc=Object.getOwnPropertyDescriptor(r,'render');
   let saved=r.render;
   Object.defineProperty(r,'render',{configurable:true,enumerable:desc.enumerable,get(){return saved},set(fn){
     const src=Function.prototype.toString.call(fn);
     const batch=src.includes('.renderLists.get(')&&src.includes('.transmissive.length');
     w.chain.push([batch?'batch':src.includes('.onBeforeRender')&&src.includes('.getRenderTarget(')?'terrain':'other',src.length]);
     if(batch){
       w.A=saved;w.B=fn;
       function route(sc,cam,...args){
         if(sc.isScene&&cam.isPerspectiveCamera&&sc.children.length>200){
           w.s=sc;if(!r.getRenderTarget())w.c=cam;
         }
         if(w.dispatch)return w.dispatch(sc,cam,...args);
         return w.B.call(r,sc,cam,...args);
       }
       Object.defineProperty(r,'render',{...desc,value:route});
     }
     saved=fn;
   }});
 });
}
export async function pair({legacy}){
 const w=window.__ws112,{r,s,c}=w,el=r.domElement,g=r.getContext(),next=()=>new Promise(requestAnimationFrame);
 const assert=(ok,name)=>{if(!ok)throw Error(name)};
 assert(w.A&&w.B&&s&&c&&!r.info.autoReset&&r.autoClear&&r.autoClearColor&&r.autoClearDepth,'route '+JSON.stringify(w.chain));
 const water=s.getObjectByName('s4/lake-and-river'),sun=s.children.find(o=>o.isDirectionalLight&&o.castShadow);
 const reflection=water.material.uniforms.reflection;
 const original={draw:r.renderBufferDirect,shadow:r.shadowMap.render,u4:g.uniformMatrix4fv,u3:g.uniformMatrix3fv,inst:g.drawElementsInstanced};
 const fields=['serial','draw','tri','steps','solverCalls','ownerSteps','active','pins','fallback','frame','render','sim','fixed','raf','programs','colliders'];
 function state(){
   const f=el.__p0Frames55().at(-1),p=el.c03ReadOnly,z=el.__p0SealedRead(),guard=el.__p0Guard53(),y=JSON.parse(el.dataset.m02UnifiedYard);
   return {...Object.fromEntries(fields.map(k=>[k,f[k]])),pose:p.p,ground:p.grounded,
     old:legacy.filter(([k,v])=>localStorage.getItem(k)===v).length,
     q:document.querySelector('#quality').selectedIndex,adaptive:document.querySelector('#adaptive').checked,
     safe:z.buffers.length===2&&z.buffers.every(Boolean)&&z.total===7784&&guard.vehicles===5&&guard.lifts===2&&!z.fallback&&!guard.fallbacks&&
       y.receiver.closed&&!y.receiver.authority&&y.receiver.bufferSolid&&y.receiver.bufferEnabled};
 }
 const read=t=>{
   const width=t?.width??g.drawingBufferWidth,height=t?.height??g.drawingBufferHeight,b=new Uint8Array(width*height*4);
   if(t)r.readRenderTargetPixels(t,0,0,width,height,b);
   else g.readPixels(0,0,width,height,g.RGBA,g.UNSIGNED_BYTE,b);
   return {width,height,b};
 };
 function diff(x,y){
   assert(x.width===y.width&&x.height===y.height,'dimensions');
   let pixels=0,sum=0,peak=0,over1=0,alpha=0,components=0;
   for(let i=0;i<x.b.length;i+=4){
     let high=0;
     for(let j=i;j<i+4;j++){
       const d=Math.abs(x.b[j]-y.b[j]);
       if(d){sum+=d;components++;if(j%4===3)alpha++;if(d>high)high=d}
     }
     if(high)pixels++;if(high>1)over1++;if(high>peak)peak=high;
   }
   return {pixels,components,peak,sum,alpha,over1};
 }
 function lane(name){return {name,draw:0,tri:0,rows:[],groups:0,instances:0,transparent:0,water:0,checked:0,gl:[0,0,0,0],errors:[],sizes:{}}}
 const paths=['A','B','A'],lanes=['reflection','main','shadow','grade'];
 const sides=paths.map(()=>Object.fromEntries(lanes.map(k=>[k,lane(k)])));
 const mv=c.matrix.clone(),nm=c.normalMatrix.clone();
 let current=0,L=null,audit=null,targets,history,retained,originalTarget;
 const test=(ok,n)=>{if(!ok&&L.errors.length<12)L.errors.push(n)};
 const same=(a,b)=>a===b||(a.array.constructor===b.array.constructor&&a.array.length===b.array.length&&a.array.every((x,i)=>Object.is(x,b.array[i])));
 const matrix=(m,a,i)=>{
   const n=m.elements.length;L.checked+=n;
   return m.elements.every((x,j)=>Object.is(Math.fround(x),a.value[i*n+j]));
 };
 function trace(cam,geo,m,o,group,calls,tri){
   const pack=o.__transit112,rows=pack?.rows??[o],src=pack?.source??m;
   L.draw+=calls;L.tri+=tri;
   if(!L.cam)L.cam=[...cam.matrixWorld.elements,...cam.matrixWorldInverse.elements,...cam.projectionMatrix.elements,cam.layers.mask,cam.near,cam.far];
   if(pack){
     L.groups++;L.instances+=rows.length;
     const key=geo.type+'/'+rows.length;L.sizes[key]=(L.sizes[key]||0)+1;
     test(calls===1&&geo.isInstancedBufferGeometry&&geo.instanceCount===rows.length&&rows.length>1&&rows.length<=16&&tri*3===geo.index.count*rows.length,'draw');
     test(m.color.equals(src.color)&&m.emissive.equals(src.emissive)&&!m.transparent&&!src.transparent&&m.opacity===src.opacity&&m.depthWrite===src.depthWrite&&
       m.depthTest===src.depthTest&&m.side===src.side&&m.roughness===src.roughness&&m.metalness===src.metalness&&m.map===src.map&&
       m.customProgramCacheKey()===src.customProgramCacheKey()+'/transit112/16','material');
   }
   if(o===water){L.water++;test(reflection.value===targets[current].texture,'wrong reflection')}
   if(m.transparent)L.transparent+=calls;
   for(let i=0;i<rows.length;i++){
     const x=rows[i],shape=pack?x.geometry:geo;
     if(pack){
       const d=pack.data;
       mv.multiplyMatrices(cam.matrixWorldInverse,x.matrixWorld);nm.getNormalMatrix(mv);
       test(matrix(x.matrixWorld,d.ws112World,i)&&matrix(mv,d.ws112MV,i)&&matrix(nm,d.ws112N,i),'matrix');
       test(x.material===src&&same(shape.index,geo.index)&&['position','normal','uv'].every(k=>same(shape.attributes[k],geo.attributes[k])),'shape');
     }
     L.rows.push([x.id,shape.id,src.id,m.side,m.transparent,m.depthWrite,m.opacity,x.layers.mask,x.renderOrder,x.castShadow,x.receiveShadow,
       group?.materialIndex??-1,x.count??1,tri/rows.length,...x.matrixWorld.elements]);
   }
 }
 function install(){
   r.shadowMap.render=function(...a){
     const prior=L;if(L?.name==='main')L=sides[current].shadow;
     try{return original.shadow.apply(this,a)}finally{L=prior}
   };
   r.renderBufferDirect=function(...a){
     const [cam,sc,geo,m,o,group]=a,info=r.info.render,calls=info.calls,tri=info.triangles;
     if(!L)return original.draw.apply(this,a);
     const pack=o.__transit112;
     if(pack)audit={data:pack.data,count:geo.index.count,n:pack.rows.length};
     let ret;try{ret=original.draw.apply(this,a)}finally{audit=null}
     if(info.calls!==calls)trace(cam,geo,m,o,group,info.calls-calls,info.triangles-tri);
     return ret;
   };
   g.uniformMatrix4fv=function(loc,t,v,...rest){
     if(audit&&!t){if(v===audit.data.ws112World.value)L.gl[1]++;if(v===audit.data.ws112MV.value)L.gl[2]++}
     return original.u4.call(this,loc,t,v,...rest);
   };
   g.uniformMatrix3fv=function(loc,t,v,...rest){
     if(audit&&!t&&v===audit.data.ws112N.value)L.gl[3]++;
     return original.u3.call(this,loc,t,v,...rest);
   };
   g.drawElementsInstanced=function(mode,count,type,offset,n){
     if(audit){L.gl[0]++;test(mode===g.TRIANGLES&&count===audit.count&&type===g.UNSIGNED_SHORT&&!offset&&n===audit.n,'instanced submission')}
     return original.inst.call(this,mode,count,type,offset,n);
   };
 }
 function restore(){
   w.dispatch=null;L=null;
   r.renderBufferDirect=original.draw;r.shadowMap.render=original.shadow;
   g.uniformMatrix4fv=original.u4;g.uniformMatrix3fv=original.u3;g.drawElementsInstanced=original.inst;
   if(targets){reflection.value=originalTarget.texture;targets[0].dispose();targets[2].dispose()}
 }
 function draw(i,k,sc,cam){
   current=i;L=sides[i][k];
   const t=r.getRenderTarget();
   w[paths[i]].call(r,sc,cam);
   test(r.getRenderTarget()===t,'target');
   L.px=read(t);
   if(k==='main')sides[i].shadow.px=read(sun.shadow.map);
   L=null;
 }
 const visits=[],issues=[];
 function dispatch(sc,cam){
   if(sc===s&&cam!==c){
     visits.push('reflection');
     originalTarget=r.getRenderTarget();
     if(!originalTarget||water.visible||r.shadowMap.autoUpdate||reflection.value!==originalTarget.texture)issues.push('reflection setup');
     const previous=sun.shadow.map;
     history=read(previous);
     targets=[originalTarget.clone(),originalTarget,originalTarget.clone()];
     try{
       for(let i=0;i<3;i++){
         r.setRenderTarget(targets[i]);draw(i,'reflection',sc,cam);
       }
     }finally{r.setRenderTarget(originalTarget)}
     if(sun.shadow.map!==previous)issues.push('sun changed');
     retained=read(previous);
   }else if(sc===s){
     visits.push('main');
     if(!water.visible||!r.shadowMap.autoUpdate||r.getRenderTarget())issues.push('main setup');
     reflection.value=targets[0].texture;
     draw(0,'main',sc,cam);
   }else{
     visits.push('grade');
     const tex=sc.children[0].material.uniforms.image.value;
     if(!tex.isFramebufferTexture||!cam.isOrthographicCamera)issues.push('grade input');
     // Grade.apply copied A1 already. Refresh *its* input with each real
     // pre-grade draw, using the image of that side's independent mirror.
     for(let i=0;i<3;i++){
       if(i){
         reflection.value=targets[i].texture;
         draw(i,'main',s,c);r.copyFramebufferToTexture(tex);
       }
       draw(i,'grade',sc,cam);
     }
     reflection.value=originalTarget.texture;
   }
 }
 await next();
 const before=state();
 install();w.dispatch=(sc,cam)=>{try{return dispatch(sc,cam)}catch(e){issues.push(String(e));throw e}};
 try{await next()}finally{restore()}
 const after=state(),pixelError=g.getError();
 console.log('112 triplet '+JSON.stringify([visits,issues,pixelError,sides.map(x=>lanes.map(k=>[x[k].draw,x[k].tri,x[k].groups,x[k].gl,x[k].errors]))]));
 const timing=[];
 await next();await next();
 const warmed=state();
 // Natural RAF, no changes to time or updates. Per-draw and pixel probes gone.
 try{
   for(const path of 'ABBABAABBAABABBA'){
     const ms={},order=[];
     w.dispatch=(sc,cam)=>{
       const k=sc===s?(cam===c?'main':'reflection'):'grade';
       order.push(k);
       const t=performance.now();
       try{return w[path].call(r,sc,cam)}finally{ms[k]=performance.now()-t}
     };
     await next();w.dispatch=null;
     const f=state();
     timing.push({path,order,ms,submit:Object.values(ms).reduce((a,b)=>a+b,0),...f});
     if(timing.length%4===0)console.log('112 timed '+timing.length+' '+JSON.stringify([f.serial,f.draw,f.tri,f.render,f.frame]));
   }
 }finally{w.dispatch=null}
 const sha=async a=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',a)),x=>x.toString(16).padStart(2,'0')).join('');
 const digest=a=>sha(new TextEncoder().encode(JSON.stringify(a)));
 const compares={};
 for(const k of lanes){
   const [a,b,c]=sides.map(x=>x[k]);
   if(!a.px||!b.px||!c.px){issues.push('missing '+k);continue}
   compares[k]={size:[a.px.width,a.px.height],A1B:diff(a.px,b.px),A1A2:diff(a.px,c.px),BA2:diff(b.px,c.px)};
   for(const t of [a,b,c]){
     t.count=t.rows.length;t.rowHash=await digest(t.rows);t.viewHash=await digest(t.cam);
     t.pixelHash=await sha(t.px.b);delete t.rows;delete t.cam;delete t.px;
   }
 }
 const previous=history&&retained?diff(history,retained):null;
 return {chain:w.chain,paths,before,after,pixelError,issues,visits,sides,compares,previous,warmed,timing,alive:!g.isContextLost(),error:g.getError()};
}
