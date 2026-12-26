// Browser-side observers. Separate wall-time, count and matrix-equality windows.
// No Web response replacement, animation loop modification, writes to game state or forced GPU waits.
export async function observe(){
 const ws=window.__ws84,r=ws.r,c=r.domElement,gl=r.getContext(),next=()=>new Promise(requestAnimationFrame);
 const src=document.querySelector('link[rel=modulepreload][href*="three-"]').href;
 const T=await import(src),proto=T.O.prototype,fr=T.ap.prototype,mixer=T.ad.prototype,m4=T.p.prototype;
 if(!proto.updateMatrixWorld||!fr.intersectsObject||!mixer.clipAction||!m4.multiplyMatrices)throw Error('unexpected r180 exports');
 const timer=gl.getExtension('EXT_disjoint_timer_query_webgl2');
 const prior=r.render;
 let world,camera;
 r.render=function(s,k,...rest){if(k.isPerspectiveCamera&&!this.getRenderTarget()){world=s;camera=k}return prior.call(this,s,k,...rest)};
 try{await next();await next()}finally{r.render=prior}
 if(!world?.isScene||!camera)throw Error('main scene missing');
 const nodes=[],paths=[],matrices=new WeakMap(),index=new WeakMap(),roots=[],categories={};
 function visit(obj,parent,root){
  const j=nodes.length;nodes.push(obj);index.set(obj,j);matrices.set(obj.matrixWorld,j);
  if(obj.parent===world){root=roots.length;roots.push({i:root,type:obj.type,name:obj.name.slice(0,64),n:0,mesh:0,instanced:0,local:0,world:0})}
  paths.push({parent,root});categories[obj.type]=(categories[obj.type]||0)+1;
  if(root>=0){const a=roots[root];a.n++;a.mesh+=+!!obj.isMesh;a.instanced+=+!!obj.isInstancedMesh;a.local+=+obj.matrixAutoUpdate;a.world+=+obj.matrixWorldAutoUpdate}
  for(const child of obj.children)visit(child,j,root);
 }
 visit(world,-1,-1);
 const N=nodes.length,vis=new Uint8Array(N);
 const cache=new Float64Array(16*N),versions=new Int32Array(N);
 function capture(pass){
  const n={compared:0,changed:0,hidden:0,hiddenChanged:0,instanceWrites:0,changedKinds:{},deltas:[]};
  for(let j=0;j<N;j++){
   const obj=nodes[j],p=paths[j],m=obj.matrixWorld.elements;
   vis[j]=Number(obj.visible&&(p.parent===-1||vis[p.parent]));n.hidden+=1-vis[j];
   const offset=16*j;
   let same=true;
   for(let h=0;h<16;h++){if(cache[offset+h]!==m[h])same=false;cache[offset+h]=m[h]}
   if(!same){n.changed++;n.hiddenChanged+=1-vis[j];n.changedKinds[obj.type]=(n.changedKinds[obj.type]||0)+1;
    if(n.deltas.length<12)n.deltas.push([j,p.root,obj.type])}
   const ver=obj.instanceMatrix?.version??0;if(versions[j]!==ver)n.instanceWrites++;versions[j]=ver;
   n.compared++;
  }
  pass.delta=n;
 }
 let kind='',phase='',slot=null,f=null,run=null,queries=[],restores=[],extras=[],serial=0;
 const now=()=>performance.now(),round=x=>+x.toFixed(4);
 function hook(obj,key,call,temporary=false){
  const base=Object.getOwnPropertyDescriptor(obj,key),fn=obj[key];if(typeof fn!=='function')throw Error(key);
  obj[key]=function(...args){return call.call(this,fn,args)};
  (temporary?extras:restores).push(()=>{if(base)Object.defineProperty(obj,key,base);else delete obj[key]});
 }
 const add=(obj,key)=>{obj[key]=(obj[key]||0)+1};
 const endQuery=()=>{
  if(!timer)return;
  const bad=gl.getParameter(timer.GPU_DISJOINT_EXT);if(bad)run.disjoint++;
  for(const q of queries){
   if(bad)q.invalid=true;
   if(gl.getQueryParameter(q.handle,gl.QUERY_RESULT_AVAILABLE)){
    const ns=gl.getQueryParameter(q.handle,gl.QUERY_RESULT);
    if(!q.invalid&&Number.isFinite(ns)&&ns>0)q.entry.gpuMs=round(ns/1e6);
    else run.invalid++;
    gl.deleteQuery(q.handle);q.done=true;
   }
  }
  queries=queries.filter(q=>!q.done);
 };
 hook(r.info,'reset',function(fn,args){
  if(kind){
   f={serial:++serial,passes:[],mixer:0,mixMs:0,radar:0,radarMs:0,ui:0,uiSame:0,gl:{},outside:{}};
   run.rows.push(f);
  }
  return fn.apply(this,args);
 });
 hook(r,'render',function(fn,args){
  if(!f||args[0]!==world||!args[1]?.isPerspectiveCamera)return fn.apply(this,args);
  const old=slot,prev=phase;
  phase=this.getRenderTarget()?'mirror':'screen';
  slot={kind:phase,ms:0,shadowMs:0,matrixMs:0,updates:0,draw:0,tri:0,gpuMs:null};
  if(kind==='count')Object.assign(slot,{main:{},shadow:{},mats:new Set(),geos:new Set(),items:new Set(),groups:{},distant:[0,0,0,0]});
  if(phase==='screen'){const k=args[1];f.view=[...k.position.toArray(),...k.quaternion.toArray(),k.fov].map(x=>+x.toFixed(8));f.pos=c.c03ReadOnly.p}
  f.passes.push(slot);
  const start=r.info.render.calls,tri=r.info.render.triangles;
  let q;
  if(kind==='time'&&timer&&!gl.getQuery(timer.TIME_ELAPSED_EXT,gl.CURRENT_QUERY)){
    q=gl.createQuery();gl.beginQuery(timer.TIME_ELAPSED_EXT,q);
  }
  const t=now();
  try{return fn.apply(this,args)}finally{
   slot.ms=round(now()-t);
   if(q){gl.endQuery(timer.TIME_ELAPSED_EXT);queries.push({handle:q,entry:slot})}
   slot.draw=r.info.render.calls-start;slot.tri=r.info.render.triangles-tri;
   if(kind==='count'){
    for(const k of ['mats','geos','items'])slot[k]=slot[k].size;
    slot.groups=Object.entries(slot.groups).sort((a,b)=>b[1]-a[1]).slice(0,8);
   }
   if(phase==='screen'&&kind==='time')endQuery();
   slot=old;phase=prev;
  }
 });
 hook(world,'updateMatrixWorld',function(fn,args){
  if(!slot)return fn.apply(this,args);
  const t=now();try{return fn.apply(this,args)}finally{
   slot.matrixMs+=round(now()-t);slot.updates++;
   if(kind==='matrix')capture(slot);
  }
 });
 hook(r.shadowMap,'render',function(fn,args){
  if(!slot)return fn.apply(this,args);
  const prev=phase;phase='shadow';const t=now(),n=r.info.render.calls,k=r.info.render.triangles;
  try{return fn.apply(this,args)}finally{
   slot.shadowMs+=round(now()-t);slot.shadowDraw=r.info.render.calls-n;slot.shadowTri=r.info.render.triangles-k;phase=prev;
  }
 });
 hook(mixer,'update',function(fn,args){
   if(!f)return fn.apply(this,args);const t=now();
   try{return fn.apply(this,args)}finally{f.mixer++;f.mixMs+=round(now()-t)}
 });
 const radar=document.querySelector('#radar').getContext('2d');
 let paint=null,depth=0;
 hook(radar,'fillRect',function(fn,a){
  if(f&&a[0]===0&&a[1]===0&&a[2]===280&&a[3]===280){paint=now();depth=0;f.radar++}
  return fn.apply(this,a);
 });
 hook(radar,'save',function(fn,a){if(paint!==null)depth++;return fn.apply(this,a)});
 hook(radar,'restore',function(fn,a){const v=fn.apply(this,a);
   if(paint!==null&&--depth===0&&f)f.radarMs=round(now()-paint);return v;
 });
 function countHooks(){
  const bucket=()=>slot?(phase==='shadow'?slot.shadow:slot.main):f.outside;
  for(const key of ['updateMatrixWorld','updateMatrix','updateWorldMatrix','traverse','traverseVisible']){
   const fn=proto[key];
   proto[key]=function(a,b){if(f)add(bucket(),key);return fn.call(this,a,b)};
   extras.push(()=>{proto[key]=fn});
  }
  const mul=m4.multiplyMatrices;
  m4.multiplyMatrices=function(a,b){
   if(f&&matrices.has(this))add(bucket(),'sceneMultiplies');
   return mul.call(this,a,b);
  };
  extras.push(()=>{m4.multiplyMatrices=mul});
  hook(fr,'intersectsObject',function(fn,args){
   const ok=fn.apply(this,args);
   if(f){const b=bucket();add(b,'tested');if(!ok)add(b,'culled');if(args[0]?.isInstancedMesh)add(b,'instancedTested')}
   return ok;
  },true);
  hook(r,'renderBufferDirect',function(fn,a){
   if(f&&slot){
    const o=a[4],bucketNow=bucket();
    add(bucketNow,'direct');if(o.isInstancedMesh)add(bucketNow,'instanced');
    slot.mats.add(a[3]);slot.geos.add(a[2]);slot.items.add(o);
    const j=index.get(o),path=paths[j];if(path)add(slot.groups,path.root);
    const v=o.matrixWorld.elements,p=camera.position;
    const dist=Math.hypot(v[12]-p.x,v[13]-p.y,v[14]-p.z);
    slot.distant[dist<30?0:dist<100?1:dist<200?2:3]++;
   }
   return fn.apply(this,a);
  },true);
  for(const k of ['bindVertexArray','bindBuffer','bindTexture','useProgram','uniformMatrix4fv','uniform1f','uniform1i','uniform3f','bufferData','bufferSubData','texSubImage2D','linkProgram','compileShader','drawArrays','drawElements','drawElementsInstanced','drawArraysInstanced','readPixels','finish','flush','beginQuery']){
    hook(gl,k,function(fn,a){if(f)add(f.gl,k);return fn.apply(this,a)},true);
  }
  const hud=['name','route','en','read','hour','count','run','jump','context','charge-meter','perf'];
  const prop=Object.getOwnPropertyDescriptor(Node.prototype,'textContent');
  for(const id of hud){
   const el=document.getElementById(id);if(!el||Object.hasOwn(el,'textContent'))continue;
   Object.defineProperty(el,'textContent',{configurable:true,get:prop.get,set(v){
     if(f){f.ui++;if(prop.get.call(this)===v)f.uiSame++}prop.set.call(this,v);
   }});
   extras.push(()=>delete el.textContent);
  }
 }
 ws.start=async function(mode){
  if(kind)throw Error('overlap');if(mode==='count')countHooks();
  await next();
  if(mode==='matrix')capture({});
  serial=c.__p0Frames55().at(-1).serial;
  run={mode,timer:!!timer,disjoint:0,invalid:0,pending:0,rows:[],origin:serial};
  f=null;kind=mode;
 };
 ws.finish=async function(){
  kind='';f=null;slot=null;paint=null;while(extras.length)extras.pop()();
  const a=c.__p0Frames55(run.origin);
  if(a.length!==run.rows.length)throw Error('native boundary mismatch '+a.length+' / '+run.rows.length);
  for(let i=0;i<a.length;i++){
   const row=run.rows[i];if(row.serial!==a[i].serial)throw Error('serial mismatch');
   row.native=a[i];
  }
  for(let i=0;queries.length&&i<10;i++){await next();endQuery()}
  run.pending=queries.length;for(const q of queries)gl.deleteQuery(q.handle);queries=[];
  return run;
 };
 ws.measure=async function(n,mode){await ws.start(mode);while(n-->0)await next();return ws.finish()};
 ws.restore=()=>{kind='';f=null;while(extras.length)extras.pop()();while(restores.length)restores.pop()()};
 return {sceneMembers:N,roots:roots.length,categories,local:nodes.filter(x=>x.matrixAutoUpdate).length,
   world:nodes.filter(x=>x.matrixWorldAutoUpdate).length,frustumOff:nodes.filter(x=>x.isMesh&&!x.frustumCulled).length,
   shadowCasters:nodes.filter(x=>x.castShadow&&x.isMesh).length,instanceCount:nodes.reduce((s,x)=>s+(x.isInstancedMesh?x.count:0),0),
   timer:!!timer,largest:roots.sort((a,b)=>b.n-a.n).slice(0,24)};
}
