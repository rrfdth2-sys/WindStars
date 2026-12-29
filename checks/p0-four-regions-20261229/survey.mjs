// Every observer calls the original method with the original arguments.
// Keep object names, transforms, trace events and private frames local.
import assert from 'node:assert/strict';
export function install(){
 const w=window.__regionsFour,r=w.r,sm=r.shadowMap,render=r.render,info=r.info.render;
 const seq=[],mappings=new Map(),matIds=new Map();
 const id=(m,k)=>{if(!m.has(k))m.set(k,m.size);return m.get(k)};
 let frame=null,snap=null,serial=0;
 const stamp=p=>performance.mark('region.'+frame.serial+'.'+p);
 const counts=()=>[info.calls,info.triangles];
 const delta=a=>[info.calls-a[0],info.triangles-a[1]];
 const pv=c=>c.projectionMatrix.clone().multiply(c.matrixWorldInverse).elements;
 function load(s){
   const layers=new Map(),ref=new Map();let sun=null;
   s.traverse(o=>{layers.set(o.layers,o.id);ref.set(o.id,o);if(o.castShadow&&o.shadow?.getFrustum)sun=o});
   if(!sun||layers.size!==ref.size)throw Error('world identity');
   return {layers,ref,sun};
 }
 // Private upper-bound probe on the first census only. No geometry writes.
 // The real vertex stream is kept local. Include the largest CC0 wind
 // displacement in both directions, then apply each real instance matrix.
 function extents(data){
   const seen=new Map(),rows=[];
   for(const [i,o]of data.ref){
     const cc=o.name.startsWith('cc0/'),g=o.geometry,m=o.material;
     if(!o.isMesh||o.isSkinnedMesh||o.morphTargetInfluences||!g||!m||m.displacementMap||
        !(m.isMeshLambertMaterial||cc&&m.isMeshStandardMaterial)||o.name.startsWith('p0-59/'))continue;
     const p=g.attributes.position;
     if(!p||!p.count||p.itemSize!==3||p.isGLBufferAttribute)continue;
     let b=seen.get(p);
     if(!b){
       b=[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity];
       for(let j=0;j<p.count;j++){
         const x=p.getX(j),y=p.getY(j),z=p.getZ(j);
         b[0]=Math.min(b[0],x);b[1]=Math.min(b[1],y);b[2]=Math.min(b[2],z);
         b[3]=Math.max(b[3],x);b[4]=Math.max(b[4],y);b[5]=Math.max(b[5],z);
       }
       seen.set(p,b);
     }
     if(!b.every(Number.isFinite))continue;
     const wind=cc ? .018*Math.max(b[4],0):0;
     const mid=[0,1,2].map(k=>(b[k+3]+b[k])/2);
     const half=[0,1,2].map(k=>(b[k+3]-b[k])/2+[wind,0,.31*wind][k]);
     const box=[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity];
     const mx=o.matrixWorld.clone(),tmp=mx.clone(),n=o.isInstancedMesh?o.count:1;
     for(let k=0;k<n;k++){
       if(o.isInstancedMesh){o.getMatrixAt(k,tmp);mx.multiplyMatrices(o.matrixWorld,tmp)}
       const a=mx.elements;
       for(let j=0;j<3;j++){
         const pos=a[j+12]+a[j]*mid[0]+a[j+4]*mid[1]+a[j+8]*mid[2];
         const d=Math.abs(a[j])*half[0]+Math.abs(a[j+4])*half[1]+Math.abs(a[j+8])*half[2]+.05;
         box[j]=Math.min(box[j],pos-d);box[j+3]=Math.max(box[j+3],pos+d);
       }
     }
     if(n>0&&box.every(Number.isFinite))rows.push([i,...box]);
   }
   return rows;
 }
 function columns(data){
   const a=[];
   for(const [i,o]of data.ref){
     const mat=o.material,geo=o.geometry,sp=o.boundingSphere===undefined?geo?.boundingSphere:o.boundingSphere;
     const b=sp?.clone().applyMatrix4(o.matrixWorld);
     const v=o.matrixWorld.elements,prior=mappings.get(i);
     if(!prior)mappings.set(i,v.slice());
     a.push([i,o.parent?.id??-1,o.name,o.isInstancedMesh?'InstancedMesh':o.type,o.children.length,
       o.visible?1:0,o.castShadow?1:0,o.receiveShadow?1:0,o.frustumCulled?1:0,
       o.isInstancedMesh?o.count:0,geo?.type??'',geo?.id??-1,id(matIds,mat),o.matrixAutoUpdate?1:0,
       b?[...b.center.toArray(),b.radius]:null,prior?v.every((x,j)=>x===prior[j]):true,
       mat?.type??'',mat?.name??'',mat?.transparent===true,o.layers.mask,
       mat?.displacementMap?1:0,!!o.isSkinnedMesh,!!o.morphTargetInfluences,o.matrixWorldAutoUpdate]);
   }
   return a;
 }
 function observe(sc,cam,lane,call){
   const list=r.renderLists.get(sc,0),before=sc.onBeforeRender,update=sc.updateMatrixWorld;
   const {init,finish,sort}=list,shadow=sm.render,direct=r.renderBufferDirect;
   const own=Object.hasOwn(sc,'updateMatrixWorld');
   const mark=x=>stamp(lane+'.'+x);
   const data=snap?.data;
   const bucket=()=>({layers:[],checks:[],pre:[],listed:[],draw:[],updates:[]});
   const base=data?bucket():null,shade=data?bucket():null;
   let channel=base,phase='pre',scope=null,details;
   if(data){
     const L=Object.getPrototypeOf(cam.layers),F=Object.getPrototypeOf(data.sun.shadow.getFrustum());
     let O=Object.getPrototypeOf(sc);
     while(O&&!Object.hasOwn(O,'updateMatrixWorld'))O=Object.getPrototypeOf(O);
     const test=L.test,ft=F.intersectsObject,fs=F.intersectsSprite,up=O.updateMatrixWorld;
     L.test=function(b){
       const v=test.call(this,b);
       if(phase==='project'||phase==='shadow'){
         const i=data.layers.get(this);
         channel.layers.push(i===undefined?0:v?i+1:-i-1);
       }
       return v;
     };
     O.updateMatrixWorld=function(force){
       if(phase==='matrix'&&data.ref.has(this.id))base.updates.push(this.id);
       return up.call(this,force);
     };
     for(const [k,native] of [['intersectsObject',ft],['intersectsSprite',fs]]){
       F[k]=function(o){
         const v=native.call(this,o);
         const target=phase==='project'||phase==='shadow'?channel.checks:channel.pre;
         target.push(v?o.id+1:-o.id-1);
         return v;
       };
     }
     r.renderBufferDirect=function(camera,scene,geo,mat,o){
       const n=counts(),res=direct.apply(this,arguments),[d,t]=delta(n);
       if(d||t)channel.draw.push([o.id,d,t]);
       return res;
     };
     scope=()=>{L.test=test;F.intersectsObject=ft;F.intersectsSprite=fs;O.updateMatrixWorld=up;r.renderBufferDirect=direct};
   }
   sc.updateMatrixWorld=function(...a){
     phase='matrix';mark('matrix');try{return update.apply(this,a)}finally{mark('matrixEnd');phase='pre'}
   };
   sc.onBeforeRender=function(...a){
     try{return before.apply(this,a)}finally{mark('select')}
   };
   list.init=function(...a){
     mark('selectEnd');const v=init.apply(this,a);phase='project';mark('project');return v;
   };
   list.finish=function(...a){
     mark('projectEnd');phase='finish';
     if(base)base.listed=[...list.opaque,...list.transmissive,...list.transparent].map(it=>it.object.id);
     return finish.apply(this,a);
   };
   list.sort=function(...a){mark('sort');try{return sort.apply(this,a)}finally{mark('sortEnd')}};
   sm.render=function(lights,...rest){
     const n=counts(),light=lights[0]?.shadow;
     channel=shade;phase='shadow';mark('shadow');
     try{return shadow.call(this,lights,...rest)}
     finally{
       mark('shadowEnd');phase='draw';channel=base;
       details={shadow:delta(n),lights:lights.length,auto:sm.autoUpdate,
         map:[light?.map?.width,light?.map?.height],list:[list.opaque.length,list.transmissive.length,list.transparent.length]};
       if(data&&light)shade.pv=pv(light.camera);
     }
   };
   try{return call()}
   finally{
     scope?.();
     sc.onBeforeRender=before;if(own)sc.updateMatrixWorld=update;else delete sc.updateMatrixWorld;
     list.init=init;list.finish=finish;list.sort=sort;sm.render=shadow;
     frame[lane+'Info']=details;
     if(data){base.pv=pv(cam);snap[lane]=base;snap[lane+'Shadow']=shade}
   }
 }
 r.render=function(scene,cam,...rest){
   const target=r.getRenderTarget(),lane=cam.isOrthographicCamera?'grade':target?'mirror':'main';
   if(lane==='mirror'){
     if(frame)throw Error('unexpected nested render');
     frame={serial:++serial,order:[],target:[target.width,target.height],sample:!!snap};
     if(snap)snap.data=load(scene);
   }
   if(!frame)return render.call(this,scene,cam,...rest);
   frame.order.push(lane);
   if(lane==='main'){frame.yaw=cam.rotation.y;frame.pitch=cam.rotation.x}
   const n=counts(),call=()=>render.call(this,scene,cam,...rest);
   stamp(lane+'.start');
   try{return lane==='grade'?call():observe(scene,cam,lane,call)}
   finally{
     stamp(lane+'.end');frame[lane]=delta(n);
     if(lane==='grade'){
       seq.push(frame);
       if(snap){
         snap.frame=frame;snap.nodes=columns(snap.data);
         if(!snap.x)snap.boxes=extents(snap.data);
         delete snap.data;
       }
       frame=null;
     }
   }
 };
 w.sample=x=>new Promise((resolve,reject)=>{
   if(snap||frame)return reject(Error('busy'));
   // At least one uninstrumented traversal for each actual camera pose.
   const n=seq.length;
   function wait(){
     if(seq.length===n)return requestAnimationFrame(wait);
     if(!snap){snap={x};return requestAnimationFrame(wait)}
     if(!snap.frame)return requestAnimationFrame(wait);
     const d=snap;snap=null;d.state=w.read();
     resolve(d);
   }
   requestAnimationFrame(wait);
 });
 w.stop=()=>{r.render=render;return seq};
 return {sort:r.sortObjects,autoReset:r.info.autoReset,xr:r.xr.enabled,shadow:sm.type,version:r.capabilities.isWebGL2};
}
export async function tracing(ctx,page,save){
 const cdp=await ctx.newCDPSession(page),events=[],main=[];let lost=null;
 cdp.on('Tracing.dataCollected',({value})=>{
   for(const e of value){
     if(e.ph==='M'&&e.name==='thread_name'&&e.args?.name==='CrRendererMain')main.push([e.pid,e.tid]);
     if(e.name.startsWith('region.')||e.name==='FireAnimationFrame'||
         /WaitForGetOffset|WaitForAvailableEntries|WaitForCmd/.test(e.name))
       events.push([e.name,e.ts,e.tts??null,e.tid,e.tdur??null,e.dur??null,e.pid,e.ph]);
   }
 });
 cdp.on('Tracing.tracingComplete',e=>{lost=e.dataLossOccurred??null});
 await cdp.send('Tracing.start',{categories:'blink.user_timing,devtools.timeline,gpu',transferMode:'ReportEvents'});
 return async()=>{
   const done=new Promise(res=>cdp.once('Tracing.tracingComplete',res));
   await cdp.send('Tracing.end');await done;await cdp.detach();
   save('trace',events);save('trace-info',{lost,main});
 };
}
export async function run({ctx,page,cx,cy,save}){
 const stop=await tracing(ctx,page,save);
 const begin=await page.evaluate(install);
 save('begin',begin);
 const see=async x=>{
   const q=await page.evaluate(x=>window.__regionsFour.sample(x),x);
   save('sample'+x,q);
   const a=q.frame,f=q.state.f;
   console.log('Region census',x,a.serial,+a.yaw.toFixed(5),f.serial,f.draw,f.tri,q.nodes.length,q.main.layers.length,q.mirror.layers.length,q.mainShadow.layers.length);
   assert.equal(a.order.join(','),'mirror,main,grade');
   assert(f.pins&&q.state.safe&&!f.fallback&&f.solverCalls===f.steps);
   assert.equal(f.draw,a.main[0]+a.mirror[0]+a.grade[0]);
   assert.equal(f.tri,a.main[1]+a.mirror[1]+a.grade[1]);
   assert(Math.abs(a.yaw+.005*x)<1e-6);
 };
 try{
   await see(0);
   await page.mouse.move(cx,cy);await page.mouse.down({button:'right'});
   try{for(const x of [-75,115,288]){await page.mouse.move(cx+x,cy);await see(x)}}
   finally{await page.mouse.up({button:'right'})}
 }finally{
   save('frames',await page.evaluate(()=>window.__regionsFour.stop()));
   await stop();
 }
}
