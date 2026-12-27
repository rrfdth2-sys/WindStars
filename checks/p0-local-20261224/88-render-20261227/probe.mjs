// Repeatable observer for a fresh, isolated profile only. No editing of Web responses.
// Keep real trusted input and the game callback. Hold only that callback between samples.
export function prepare(){
 const raw=window.requestAnimationFrame.bind(window),ui=window.__THREE_DEVTOOLS__=new EventTarget();
 const w=window.__ws88={raw,real:[]};
 const slot='windstars.u01-g-m02-unified-copy-v2.windstars.save.2';
 const test=sessionStorage.getItem('test-88-start');
 if(test&&location.href==='https://appassets.androidplatform.net/index.html'){
   const data=JSON.parse(localStorage.getItem(slot));
   if(!data||localStorage.getItem('windstars.save.2')!==null||!['L-1','L-2'].includes(test))throw Error('fixture');
   data.position={region:test==='L-1'?'windstars.base.selenite':'windstars.base.abyss',layer:test,xyz:[0,0,0],yaw:0};
   data.clock.hour=10.35;data.clock.flow=false;
   Object.assign(data.prefs,{quality:1,shake:false,adaptive:false,blur:false});
   localStorage.setItem(slot,JSON.stringify(data));sessionStorage.removeItem('test-88-start');
 }
 window.requestAnimationFrame=fn=>{
   if(fn===w.run){w.pending=fn;return 2147483646}
   return raw(now=>{
     w.current=fn;w.stamp=now+100000;
     try{fn(w.stamp)}finally{w.current=null}
   });
 };
 ui.addEventListener('observe',ev=>{
   const r=ev.detail;if(!r.isWebGLRenderer||r.domElement.id!=='world')return;
   w.r=r;
   const reset=r.info.reset;
   r.info.reset=function(...args){
     if(!w.run&&w.current&&r.domElement.__p0Frames55){w.time=w.stamp;w.run=w.current}
     return reset.apply(this,args);
   };
   const render=r.render;
   r.render=function(s,c,...args){
     if(c.isPerspectiveCamera&&s.isScene&&s.children.length>200){
       w.scene=s;
       if(r.getRenderTarget())w.mirror=r.getRenderTarget();else w.camera=c;
     }
     return render.call(this,s,c,...args);
   };
   for(const type of ['pointerdown','pointermove','pointerup'])r.domElement.addEventListener(type,e=>{
     if(e.isTrusted&&(type!=='pointermove'||e.buttons===2))w.real.push([type,e.clientX,e.clientY,e.buttons])
   },true);
   for(const k of ['keydown','keyup'])window.addEventListener(k,e=>{
     if(e.isTrusted)w.real.push([k,e.code])
   },true);
 });
}
export async function install(){
 const w=window.__ws88,{r,scene:s,camera:c}=w,e=r?.domElement,g=r?.getContext();
 if(!w.run||!w.pending||!s||!c||!g)throw Error('no animation owner');
 const T=await import(document.querySelector('link[rel=modulepreload][href*="three-"]').href);
 const Proto=T.O.prototype,mp=T.p.prototype,fr=T.ap.prototype;
 if(!Proto.updateMatrixWorld||!mp.compose||!fr.intersectsObject)throw Error('Three ABI');
 const ext=g.getExtension('WEBGL_debug_renderer_info'),gl=ext?g.getParameter(ext.UNMASKED_RENDERER_WEBGL):'unknown';
 const sun=s.children.find(o=>o.isDirectionalLight&&o.castShadow);
 if(!sun||!gl.includes('SwiftShader'))throw Error('unexpected renderer');
 const hash=async bytes=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),n=>n.toString(16).padStart(2,'0')).join('');
 const map=new WeakMap(),classification=new WeakMap();
 const isRail=o=>/^m02([.-]|$)/i.test(o.name);
 const measure=()=>{
   const nodes=[];s.traverse(o=>{
     map.set(o,nodes.length);nodes.push(o);
     classification.set(o,o===s?0:o.parent===s?+isRail(o):classification.get(o.parent));
   });
   return nodes;
 };
 const zero=x=>Object.is(x,0);
 const canonical=o=>{
   const p=o.position,q=o.quaternion,k=o.scale;
   return o.updateMatrixWorld===Proto.updateMatrixWorld&&o.updateMatrix===Proto.updateMatrix&&o.matrixAutoUpdate===true&&
    o.matrixWorldAutoUpdate===true&&o.matrixWorldNeedsUpdate===false&&zero(p.x)&&zero(p.y)&&zero(p.z)&&
    zero(q.x)&&zero(q.y)&&zero(q.z)&&q.w===1&&k.x===1&&k.y===1&&k.z===1&&
    o.matrix.compose===mp.compose&&o.matrixWorld.multiplyMatrices===mp.multiplyMatrices;
 };
 const identity=new T.p();
 function candidate(){
   const eligible=[0,0],instanced=[0,0];
   function visit(parent){
     for(const o of parent.children){
       if(o.parent!==parent||!canonical(o))continue;
       const lane=classification.get(o);
       eligible[lane]++;if(o.isInstancedMesh)instanced[lane]++;
       if(o.children.length)visit(o);
     }
   }
   if(s.matrixWorld.equals(identity))visit(s);return {eligible,instanced};
 }
 function snap(nodes){
   const floats=new Float64Array(nodes.length*32),shape=new Int32Array(nodes.length*4);
   const bind=[],im=[];let bytes=0,total=0;
   for(let i=0;i<nodes.length;i++){
     const o=nodes[i];
     floats.set(o.matrix.elements,i*32);floats.set(o.matrixWorld.elements,i*32+16);
     shape[i*4]=o.parent?map.get(o.parent):-1;shape[i*4+1]=o.layers.mask;
     shape[i*4+2]=+o.visible|(+o.matrixWorldNeedsUpdate<<1)|(+o.matrixAutoUpdate<<2)|(+o.matrixWorldAutoUpdate<<3)|(+o.castShadow<<4)|(+o.receiveShadow<<5);
     shape[i*4+3]=o.children.length;
     if(o.isSkinnedMesh)bind.push(...o.bindMatrixInverse.elements);
     if(o.isInstancedMesh){
       const a=o.instanceMatrix.array;bytes+=a.byteLength;total+=o.count;im.push([i,o.count,o.instanceMatrix.version,a]);
     }
   }
   const buf=new Uint8Array(bytes),attrs=new Int32Array(im.length*3);
   let offset=0;
   for(let i=0;i<im.length;i++){
     const [j,n,v,a]=im[i];attrs.set([j,n,v],3*i);buf.set(new Uint8Array(a.buffer,a.byteOffset,a.byteLength),offset);offset+=a.byteLength;
   }
   return {floats,shape,bind:Float64Array.from(bind),attrs,buf,total,bytes};
 }
 function samePair(a,b){
   let worlds=0,locals=0,instances=0,binds=0,topology=0;
   if(a.floats.length!==b.floats.length||a.attrs.length!==b.attrs.length||a.bind.length!==b.bind.length)throw Error('shape changed between cameras');
   for(let j=0;j<a.floats.length;j+=32){
     let x=0,y=0;
     for(let k=0;k<16;k++){
       x|=+!Object.is(a.floats[j+k],b.floats[j+k]);y|=+!Object.is(a.floats[j+16+k],b.floats[j+16+k]);
     }
     locals+=x;worlds+=y;
   }
   for(let j=0;j<a.attrs.length;j+=3)instances+=+(a.attrs[j+2]!==b.attrs[j+2]);
   for(let j=0;j<a.bind.length;j++)binds+=+!Object.is(a.bind[j],b.bind[j]);
   for(let j=0;j<a.shape.length;j+=4)topology+=+(a.shape[j]!==b.shape[j]||a.shape[j+3]!==b.shape[j+3]);
   return {worlds,locals,instances,binds,topology};
 }
 const sign=async a=>({transforms:await hash(a.floats),tree:await hash(a.shape),skin:await hash(a.bind),
   instances:await hash(a.buf),versions:await hash(a.attrs),bytes:a.bytes,count:a.total,nodes:a.shape.length/4});
 const pass=()=>({draw:0,tri:0,tests:0,fail:0,ordinaryDraw:0,ordinaryTri:0,ordinaryTests:0,unknown:0});
 let phase='',f=null;
 const wrap=(o,k,fn)=>{const raw=o[k];o[k]=function(...a){return fn.call(this,raw,a)}};
 wrap(r,'render',function(render,args){
   if(!f||args[0]!==s||!args[1].isPerspectiveCamera)return render.apply(this,args);
   const lane=phase=r.getRenderTarget()?'mirror':'main';
   const own=Object.hasOwn(s,'updateMatrixWorld'),base=s.updateMatrixWorld;
   if(own&&lane==='main')w.actual=base;
   f[lane].oneShot=own;
   if(lane==='mirror')w.target=r.getRenderTarget();
   else {f.eye=[...c.position.toArray(),...c.quaternion.toArray(),c.fov,c.aspect,c.zoom];f.predict=candidate()}
   const restore=()=>{if(s.updateMatrixWorld===wrapped){if(own)s.updateMatrixWorld=base;else delete s.updateMatrixWorld}};
   function wrapped(...a){
     restore();const t=performance.now();
     const value=base.apply(this,a);
     f[lane].matrixDiagnosticMs=+(performance.now()-t).toFixed(3);
     f[lane].snap=snap(measure());return value;
   }
   s.updateMatrixWorld=wrapped;
   try{return render.apply(this,args)}finally{
     restore();phase='';
     if(Object.hasOwn(s,'updateMatrixWorld'))throw Error('leaked owner');
   }
 });
 wrap(r.shadowMap,'render',function(fn,a){const old=phase;if(f&&phase)phase='shadow';try{return fn.apply(this,a)}finally{phase=old}});
 wrap(fr,'intersectsObject',function(fn,a){
   const ok=fn.apply(this,a);
   if(f&&phase){
     const z=f[phase];z.tests++;z.fail+=+!ok;
     if(classification.get(a[0])===0)z.ordinaryTests++;
     if(w.edge&&a[0]===w.edge)z.edge=ok;
   }
   return ok;
 });
 wrap(r,'renderBufferDirect',function(fn,a){
   if(!f||!phase)return fn.apply(this,a);
   const n=r.info.render.calls,t=r.info.render.triangles,o=a[4],z=f[phase];
   try{return fn.apply(this,a)}finally{
     const dn=r.info.render.calls-n,dt=r.info.render.triangles-t;
     z.draw+=dn;z.tri+=dt;
     if(!map.has(o))z.unknown++;
     if(classification.get(o)===0){z.ordinaryDraw+=dn;z.ordinaryTri+=dt}
     z.submissions.push(map.get(o)??-1,dn,dt,a[5]?.start??-1,a[5]?.count??-1);
   }
 });
 // These poses only aim the existing following camera, after its regular update.
 // All movement and turn cases leave the controller alone.
 wrap(c,'updateProjectionMatrix',function(fn,a){
   const result=fn.apply(this,a),p=w.pose;if(!p)return result;
   c.position.fromArray(p.eye);
   if(p.aim)c.lookAt(...p.aim);
   else{
     const b=w.edge.geometry.boundingSphere.clone().applyMatrix4(w.edge.matrixWorld);
     c.lookAt(b.center);const y=c.quaternion.clone(),view=new T.ap(),m=new T.p();
     let lo=0,hi=Math.PI*.75;
     for(let i=0;i<35;i++){
       const turn=(lo+hi)*.5;c.quaternion.copy(y);c.rotateY(turn);c.updateMatrixWorld();
       view.setFromProjectionMatrix(m.multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse));
       if(view.intersectsSphere(b))lo=turn;else hi=turn;
     }
     c.quaternion.copy(y);c.rotateY(p.inside?lo-.00001:hi+.00001);
   }
   return result;
 });
 const objects=measure();
 w.edge=objects.find(o=>o.isMesh&&!o.isInstancedMesh&&o.frustumCulled&&o.geometry.boundingSphere&&o.visible&&
   o.parent?.name?.startsWith('cable-terminal')&&o.matrixWorld.elements[14]<0);
 if(!w.edge){
   const group=s.children.find(o=>o.name.startsWith('cable-terminal')&&o.position.z<0);
   group?.traverseVisible(o=>{if(!w.edge&&o.isMesh&&o.frustumCulled&&o.geometry?.boundingSphere)w.edge=o});
 }
 const pixels=target=>{
   const width=target?.width??g.drawingBufferWidth,height=target?.height??g.drawingBufferHeight;
   const rgba=new Uint8Array(width*height*4);
   if(target)r.readRenderTargetPixels(target,0,0,width,height,rgba);
   else g.readPixels(0,0,width,height,g.RGBA,g.UNSIGNED_BYTE,rgba);
   const error=g.getError();if(error!==g.NO_ERROR)throw Error('WebGL read '+error);
   return {width,height,rgba};
 };
 w.step=async request=>{
   if(!w.pending||!w.run||w.pending!==w.run)throw Error('missing game callback');
   const {tag,pose}=request;
   if(pose&&!pose.aim&&!w.edge)throw Error('no edge probe');
   w.pose=pose;w.target=null;
   const z=()=>({...pass(),submissions:[]});
   measure();
   f={tag,mirror:z(),main:z(),shadow:z()};
   await new Promise((ok,no)=>w.raw(()=>{
     try{const fn=w.pending;w.pending=null;w.time+=100;fn(w.time);ok()}catch(e){no(e)}
   }));
   if(!w.pending||!f.main.snap||g.isContextLost())throw Error('game did not render '+tag);
   const data=f;f=null;
   const a=e.c03ReadOnly,owner=e.__p0SealedRead(),m=e.__p0Frames55().at(-1);
   const fields=['serial','draw','tri','fixed','steps','ownerSteps','active','pins','fallback','cameraMoves','solverCalls','queryStepCalls','reads','colliders'];
   data.trace=Object.fromEntries(fields.map(k=>[k,m[k]]));
   data.actor={p:a.p,anim:a.anim,grounded:a.grounded,busy:a.busy,colliders:a.colliders,bodies:a.bodies,steps:owner.steps,active:owner.active,
    layer:document.getElementById('en').textContent.split(' ')[0],oldSave:localStorage.getItem('windstars.save.2')!==null};
   data.memory={...r.info.memory,programs:r.info.programs.length};
   data.warm=e.__p0Warm59?.();
   data.settings={q:document.getElementById('quality').selectedIndex,clock:document.getElementById('hour').textContent,
    weather:document.getElementById('weather').selectedIndex,scale:r.getPixelRatio(),dpr:devicePixelRatio};
   data.inputs=w.real.splice(0);
   if(!sun.shadow.map)throw Error('no shadow');
   const buffers={main:pixels(null),shadow:pixels(sun.shadow.map)};
   if(w.target)buffers.mirror=pixels(w.target);
   w.pixels=buffers;
   data.images={};
   for(const [k,{width,height,rgba}] of Object.entries(buffers)){
     let varied=0;for(let i=4;i<rgba.length;i+=4)if(rgba[i]!==rgba[0]||rgba[i+1]!==rgba[1]||rgba[i+2]!==rgba[2])varied++;
     data.images[k]={width,height,sha:await hash(rgba),varied};
   }
   if(data.mirror.snap)data.between=samePair(data.mirror.snap,data.main.snap);
   for(const key of ['main','mirror','shadow']){
     const lane=data[key];
     if(lane.snap){lane.signature=await sign(lane.snap);delete lane.snap}
     lane.order=await hash(Int32Array.from(lane.submissions));delete lane.submissions;
   }
   return data;
 };
 // Isolate the exact bundled one-shot on the same live scene, with no drawing or time advance.
 w.cpu=async pairs=>{
   const once=w.actual;
   if(!once||Object.hasOwn(s,'updateMatrixWorld'))throw Error('need real paired pass');
   const before=await sign(snap(measure())),steps=e.__p0SealedRead().steps;
   g.finish();
   const A=()=>s.updateMatrixWorld(),B=()=>{s.updateMatrixWorld=once;s.updateMatrixWorld()};
   const run=kind=>{
     A();const t=performance.now();(kind==='A'?A:B)();return +(performance.now()-t).toFixed(3);
   };
   for(let i=0;i<12;i++){run('A');run('B')}
   const times=[];
   for(let i=0;i<pairs;i++){
     const order=i%2?'BAAB':'ABBA';times.push([order,...[...order].map(run)]);
   }
   const after=await sign(snap(measure()));
   if(Object.hasOwn(s,'updateMatrixWorld')||steps!==e.__p0SealedRead().steps)throw Error('owner or simulation drift');
   return {times,steps,before,after};
 };
 return {nodeCount:objects.length,gl,edge:!!w.edge,owner:!!w.pending,bootSteps:e.__p0SealedRead().steps,backup:localStorage.getItem('windstars.save.2')!==null};
}
export async function compressed(key){
 const a=window.__ws88.pixels[key].rgba;
 const stream=new Blob([a]).stream().pipeThrough(new CompressionStream('deflate'));
 const data=await new Response(stream).blob();
 return await new Promise((resolve,reject)=>{
   const f=new FileReader();f.onload=()=>resolve(f.result.split(',')[1]);f.onerror=reject;f.readAsDataURL(data);
 });
}
