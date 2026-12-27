// Wrap only the two functions installed by 59 and the private opt-in water boundary.
// The subsequent warmup wrapper remains in place. Neither code nor assets
// are substituted at runtime. No change to the clock, user camera or RAF.
export function hookPair(){
 const ui=window.__THREE_DEVTOOLS__=new EventTarget();
 const w=window.__ws118={chain:[]};
 ui.addEventListener('observe',ev=>{
   const r=ev.detail;
   if(!r.isWebGLRenderer||r.domElement.id!=='world')return;
   w.r=r;
   const desc=Object.getOwnPropertyDescriptor(r,'render');
   let saved=r.render;
   Object.defineProperty(r,'render',{configurable:true,enumerable:desc.enumerable,get(){return saved},set(fn){
     const src=Function.prototype.toString.call(fn);
     const batch=typeof fn.__water118==='function';
     w.chain.push([batch?'footprint':src.includes('.onBeforeRender')&&src.includes('.getRenderTarget(')?'terrain':'other',src.length]);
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
export async function pair({legacy,id}){
 const w=window.__ws118,{r,s,c}=w,el=r.domElement,g=r.getContext(),next=()=>new Promise(requestAnimationFrame);
 const assert=(ok,name)=>{if(!ok)throw Error(name)};
 assert(w.A&&w.B&&s&&c&&!r.info.autoReset&&r.autoClear&&r.autoClearColor&&r.autoClearDepth,'route '+JSON.stringify(w.chain));
 const water=s.getObjectByName('s4/lake-and-river'),sun=s.children.find(o=>o.isDirectionalLight&&o.castShadow);
 const reflection=water.material.uniforms.reflection;
 const original={draw:r.renderBufferDirect,shadow:r.shadowMap.render};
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
 const sha=async a=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',a)),v=>v.toString(16).padStart(2,'0')).join('');
 const digest=a=>sha(new TextEncoder().encode(JSON.stringify(a)));
 const pid=window.__grassPointer,paths=['A','B','A'],lanes=['reflection','main','shadow','grade'];
 const pointer=(x,y)=>el.dispatchEvent(new PointerEvent('pointermove',{pointerId:pid,pointerType:'mouse',buttons:2,bubbles:true,clientX:x,clientY:y}));
 function diff(a,b,lo=0,hi=a.height){
   assert(a.width===b.width&&a.height===b.height&&lo>=0&&lo<=hi&&hi<=a.height,'size');
   let pixels=0,peak=0,components=0,alpha=0,minY=hi,maxY=-1;
   for(let i=lo*a.width*4;i<hi*a.width*4;i+=4){
     let high=0;
     for(let j=i;j<i+4;j++){
       const d=Math.abs(a.b[j]-b.b[j]);
       if(d){components++;if(j%4===3)alpha++;high=Math.max(high,d)}
     }
     if(high){pixels++;peak=Math.max(peak,high);const y=Math.floor(i/(4*a.width));minY=Math.min(minY,y);maxY=y}
   }
   return {pixels,peak,components,alpha,rows:pixels?[minY,maxY]:null};
 }
 const compare=(s,lo=0,hi=s[0].height)=>({texels:s[0].width*(hi-lo),A1B:diff(s[0],s[1],lo,hi),A1A2:diff(s[0],s[2],lo,hi),BA2:diff(s[1],s[2],lo,hi)});
 async function triplet(label){
   const init=state(),issues=[],visits=[],proof=[],sides=paths.map(()=>Object.fromEntries(lanes.map(k=>[k,{calls:0,tri:0,water:0,rows:[]}])));
   let j=0,L=null,originalTarget,targets,prior,retained,plan,mainCam,mirrorCam,quad,step;
   const base=water.geometry.attributes.position,ix=water.geometry.index;
   r.shadowMap.render=function(...a){
     const prev=L;if(L===sides[j].main)L=sides[j].shadow;
     try{return original.shadow.apply(this,a)}finally{L=prev}
   };
   r.renderBufferDirect=function(...a){
     const [cam,world,geo,m,o,group]=a,t=r.info.render,x=t.calls,y=t.triangles;
     const ret=original.draw.apply(this,a);
     if(!L||x===t.calls)return ret;
     L.calls+=t.calls-x;L.tri+=t.triangles-y;
     if(o===water){L.water++;if(reflection.value!==targets[j].texture)issues.push('shared mirror')}
     const rec=[o.id,geo.id,m.id,t.calls-x,t.triangles-y,group?.materialIndex??-1,o.count??1,m.side,...o.matrixWorld.elements];
     if(L===sides[j].reflection&&j===0){
       let top=Infinity;
       if(geo.type==='BoxGeometry'&&!o.isInstancedMesh&&geo.attributes.position.count===24){
         top=-Infinity;
         const a=geo.attributes.position,e=o.modelViewMatrix.elements.map(Math.fround),p=Math.fround(cam.projectionMatrix.elements[5]);
         for(let n=0;n<a.count;n++){
           const x=a.getX(n),y=a.getY(n),z=a.getZ(n),d=-(e[2]*x+e[6]*y+e[10]*z+e[14]);
           top=Math.max(top,d>0?(1+p*(e[1]*x+e[5]*y+e[9]*z+e[13])/d)*240:Infinity);
         }
       }
       proof.push(top);
     }
     L.rows.push(JSON.stringify(rec));
     return ret;
   };
   function draw(i,l,sc,cam){
     j=i;L=sides[i][l];
     const target=r.getRenderTarget();
     const z=el.__p0SealedRead().steps;
     if(step===undefined)step=z;
     if(z!==step)issues.push('step changed');
     const time=water.material.uniforms.time.value;
     w[paths[i]].call(r,sc,cam);
     if(z!==el.__p0SealedRead().steps||water.material.uniforms.time.value!==time||target!==r.getRenderTarget())issues.push('state');
     if(l==='reflection'&&i===1)plan=w.B.__water118();
     L.cam=[...cam.matrixWorld.elements,...cam.matrixWorldInverse.elements,...cam.projectionMatrix.elements,cam.layers.mask,time,water.material.uniforms.rain.value];
     L.px=read(target);
     if(l==='main')sides[i].shadow.px=read(sun.shadow.map);
     L=null;
   }
   w.dispatch=(sc,cam)=>{
     if(sc===s&&cam!==c){
       visits.push('reflection');
       originalTarget=r.getRenderTarget();
       if(!originalTarget||water.visible||r.shadowMap.autoUpdate||reflection.value!==originalTarget.texture)issues.push('target');
       const hist=sun.shadow.map;
       prior=read(hist);
       targets=[originalTarget.clone(),originalTarget,originalTarget.clone()];
       mirrorCam=water.material.uniforms.vp.value.clone();
       try{for(let i=0;i<3;i++){r.setRenderTarget(targets[i]);draw(i,'reflection',sc,cam)}}
       finally{r.setRenderTarget(originalTarget)}
       if(sun.shadow.map!==hist)issues.push('sun replaced');
       retained=read(hist);
     }else if(sc===s){
       visits.push('main');
       if(!water.visible||!r.shadowMap.autoUpdate||r.getRenderTarget())issues.push('main setup');
       reflection.value=targets[0].texture;draw(0,'main',s,c);
       mainCam=c.projectionMatrix.clone().multiply(c.matrixWorldInverse);
     }else{
       visits.push('grade');
       const tex=sc.children[0].material.uniforms.image.value;
       if(!tex.isFramebufferTexture||!cam.isOrthographicCamera)issues.push('post');
       for(let i=0;i<3;i++){
         if(i){reflection.value=targets[i].texture;draw(i,'main',s,c);r.copyFramebufferToTexture(tex)}
         draw(i,'grade',sc,cam);
       }
       reflection.value=originalTarget.texture;
     }
   };
   try{await next()}finally{
     w.dispatch=null;r.shadowMap.render=original.shadow;r.renderBufferDirect=original.draw;
     if(targets){reflection.value=originalTarget.texture;targets[0].dispose();targets[2].dispose()}
   }
   const end=state(),error=g.getError(),row=plan.row;
   // Independent verification over every index of the real mesh, using the
   // actual main camera after Three updated it. All X columns are retained.
   const margins=[Infinity,Infinity,Infinity,Infinity];let emptyGap=Infinity,lowerGap=Infinity,baseCount=0;
   for(let t=0;t<ix.count;t++){
     const k=ix.getX(t),x=base.getX(k),y=base.getY(k),z=base.getZ(k);
     function coord(mat,a){const e=mat.elements;return e[a]*x+e[4+a]*y+e[8+a]*z+e[12+a]}
     const [X,Y,W]=[0,1,3].map(i=>coord(mainCam,i));
     if(t>=30){for(const [i,d] of [X-W,-X-W,Y-W,-Y-W].entries())margins[i]=Math.min(margins[i],d);continue}
     baseCount++;emptyGap=Math.min(emptyGap,-Y-W);
     if(y!==0)issues.push('datum');
     const v=coord(mirrorCam,1),w0=coord(mirrorCam,3);
     if(Math.abs(v+Y)>1e-5||Math.abs(w0-W)>1e-5)issues.push('parity');
     if(w0>0)lowerGap=Math.min(lowerGap,(.5+.5*v/w0-.051)*480-row);
   }
   if(row&&Math.max(...margins)<=.49)issues.push('channel');
   if(row===480&&emptyGap<=.49)issues.push('not empty');
   if(row>0&&row<480&&lowerGap<3)issues.push('filter guard');
   const a=sides[0].reflection.rows,b=sides[1].reflection.rows,d=sides[2].reflection.rows;
   let index=0,skipped=0,maxTop=null;
   for(let k=0;k<a.length;k++){
     if(a[k]!==d[k])issues.push('A repeat');
     if(a[k]===b[index]){index++;continue}
     skipped++;
     if(row!==480){maxTop=Math.max(maxTop??-1e6,proof[k]);if(!(proof[k]<row-2))issues.push('extent')}
   }
   if(index!==b.length||d.length!==a.length||skipped!==plan.skipped)issues.push('subsequence');
   const compares={};
   for(const l of lanes){
     const sidesL=sides.map(t=>t[l]),imgs=sidesL.map(x=>x.px);
     const width=imgs[0].width,height=imgs[0].height;
     compares[l]={width,height,full:compare(imgs)};
     if(l==='reflection'){
       compares[l].sampled=compare(imgs,row);
       compares[l].outside=compare(imgs,0,row);
     }
     for(const k of sidesL){
       k.pixelHash=await sha(k.px.b);
       if(l==='reflection')k.sampleHash=await sha(k.px.b.subarray(4*row*width));
       k.rowHash=await digest(k.rows);
       if(k.cam)k.viewHash=await digest(k.cam);
       delete k.cam;delete k.rows;delete k.px;
     }
   }
   const report={label,init,end,step,visits,issues:issues.slice(0,15),error,plan,history:diff(prior,retained),baseCount,channelGap:Math.max(...margins),emptyGap,lowerGap,maxTop,skipped,compares,sides};
   console.log('118 triplet '+JSON.stringify([label,plan,issues.slice(0,6),sides.map(x=>lanes.map(k=>[x[k].calls,x[k].tri])),Object.values(compares).map(t=>[t.full.A1B.pixels,t.full.A1A2.pixels,t.sampled?.A1B.pixels])]));
   return report;
 }
 const trips=[],timing=[];
 await next();assert(el.hasPointerCapture(pid),'missing pointer');
 console.log('118 active '+JSON.stringify([w.chain,w.B.__water118()]));
 for(const [label,x,y] of [['grass',203,174],['water',203,209],['away',203,41],['east',440,174],['back',203,174]]){
   pointer(x,y);
   trips.push(await triplet(label));
   if(!['grass','water','away'].includes(label))continue;
   await next();
   for(const path of 'ABBABAAB'){
     const index=timing.length,order=[],ms={},draws={};
     w.dispatch=(sc,cam)=>{
       const k=sc===s?(cam===c?'main':'reflection'):'grade';
       if(k==='reflection')performance.mark('ws118-in-'+index);
       order.push(k);
       const info=r.info.render,x=info.calls,y=info.triangles,t=performance.now();
       try{return w[path].call(r,sc,cam)}finally{
         ms[k]=performance.now()-t;draws[k]=[info.calls-x,info.triangles-y];
         if(k==='grade')performance.mark('ws118-out-'+index);
       }
     };
     try{await next()}finally{w.dispatch=null}
     timing.push({label,path,index,order,ms,draws,plan:path==='B'?w.B.__water118():null,...state()});
   }
   console.log('118 timing '+JSON.stringify([label,timing.slice(-8).map(t=>[t.path,t.draw,t.tri,t.frame,t.raf])]));
 }
 return {chain:w.chain,paths,trips,timing,alive:!g.isContextLost(),error:g.getError()};
}
