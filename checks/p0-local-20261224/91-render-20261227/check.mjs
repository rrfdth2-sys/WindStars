// Instrument only isolated measurement profiles. All measured draws come from the production entry.
export async function observe(){
 const w=window.__ws91,{r,scene:s,camera:c}=w,el=r.domElement,g=r.getContext();
 if(!s||!c||!w.run||w.run!==w.pending)throw Error('missing frame owner');
 const gpu=g.getParameter(g.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL);
 const sun=s.children.find(x=>x.isDirectionalLight&&x.castShadow);
 if(!gpu.includes('SwiftShader')||!sun)throw Error('unexpected backend');
 const hash=async bytes=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),n=>n.toString(16).padStart(2,'0')).join('');
 const digest=async data=>hash(new TextEncoder().encode(JSON.stringify(data)));
 const originals=new Map(),pools=new Set(),sources=[],geos=new Map(),mats=new Map(),textures=new Map();
 const id=(m,x)=>{if(!x)return -1;if(!m.has(x))m.set(x,m.size);return m.get(x)};
 const pool=o=>o.name.startsWith('p0-91/');
 const lamp=o=>o.parent?.name.startsWith('mine-lanterns/');
 const register=()=>{
   originals.clear();pools.clear();sources.length=0;
   s.traverse(o=>{
     if(pool(o)){pools.add(o);return}
     id(originals,o);if(lamp(o))sources.push(o);
     if(o.geometry)id(geos,o.geometry);
     for(const m of [o.material].flat())if(m){id(mats,m);for(const k of Object.keys(m))if(m[k]?.isTexture)id(textures,m[k])}
   });
 };
 register();
 const matRow=m=>[id(mats,m),m.type,m.name,m.color?.getHexString(),m.side,m.transparent,m.opacity,m.blending,m.depthTest,m.depthWrite,
    m.depthFunc,m.colorWrite,m.vertexColors,m.alphaTest,m.alphaHash,m.wireframe,m.fog,m.toneMapped,m.flatShading,m.polygonOffset,
    m.emissive?.getHexString(),m.emissiveIntensity,m.roughness,m.metalness,m.transmission,m.premultipliedAlpha,m.visible,
    Object.keys(m).filter(k=>m[k]?.isTexture).sort().map(k=>[k,id(textures,m[k]),m[k].colorSpace,m[k].channel,m[k].matrix.elements.slice()])];
 function snapshot(){
   const x=new Float64Array(originals.size*32),shape=[],inst=[],materials=new Set(),bind=[];
   let size=0;
   for(const [o,i] of originals){
    x.set(o.matrix.elements,i*32);x.set(o.matrixWorld.elements,i*32+16);
    shape.push(o.parent?originals.get(o.parent):-1,o.layers.mask,+o.visible,+o.castShadow,+o.receiveShadow,+o.frustumCulled,o.renderOrder,id(geos,o.geometry));
    for(const m of [o.material].flat())if(m){materials.add(m);shape.push(id(mats,m))}
    if(o.isSkinnedMesh)bind.push(...o.bindMatrixInverse.elements);
    if(o.isInstancedMesh){
     shape.push(o.count,o.instanceMatrix.version,o.instanceColor?.version??-1);
     for(const v of [o.instanceMatrix,o.instanceColor])if(v){
       const a=v.array;inst.push(new Uint8Array(a.buffer,a.byteOffset,a.byteLength));size+=a.byteLength;
     }
    }
   }
   const bytes=new Uint8Array(size);let k=0;for(const a of inst){bytes.set(a,k);k+=a.length}
   return {x,shape:Int32Array.from(shape),bytes,bind:Float64Array.from(bind),m:[...materials].map(matRow)};
 }
 const signing=async a=>({nodes:a.x.length/32,worldLocal:await hash(a.x),structure:await hash(a.shape),skin:await hash(a.bind),
    instanceBytes:a.bytes.length,instancesAndColors:await hash(a.bytes),materials:await digest(a.m),materialCount:a.m.length});
 const isEqual=(a,b,offset)=>{for(let i=0;i<b.length;i++)if(!Object.is(a[i+offset],b[i]))return false;return true};
 function expand(o,material,geometry){
   if(!o.isInstancedMesh||o.material!==material||o.geometry!==geometry||o.castShadow||o.receiveShadow||material.transparent)throw Error('wrong attributes');
   const rows=[];let p=0;
   while(p<o.count){
     const list=sources.filter(a=>a.geometry===geometry&&a.material===material&&a.layers.mask===o.layers.mask&&a.renderOrder===o.renderOrder&&
       a.matrixWorld.equals(o.matrixWorld)&&a.count+p<=o.count&&a.visible===!pool(o)&&a.parent.visible&&
       isEqual(o.instanceMatrix.array,a.instanceMatrix.array,p*16)&&!!o.instanceColor===!!a.instanceColor&&
       (!a.instanceColor||isEqual(o.instanceColor.array,a.instanceColor.array,p*3)));
     if(list.length!==1)throw Error('cannot identify source row '+list.length+' '+o.name);
     const a=list[0];rows.push([originals.get(a),id(geos,geometry),id(mats,material),a.count,+(!!a.instanceColor)]);p+=a.count;
   }
   if(p!==o.count)throw Error('length');
   return rows;
 }
 let phase='',frame=null,queries=[];
 const raw=r.render,sh=r.shadowMap.render,draw=r.renderBufferDirect,projection=c.updateProjectionMatrix;
 r.render=function(scene,cam,...args){
   if(!frame)return raw.call(this,scene,cam,...args);
   if(scene!==s||!cam.isPerspectiveCamera){
     const info=r.info.render,n=info.calls,t=info.triangles;
     try{return raw.call(this,scene,cam,...args)}finally{
       frame.post.draw+=info.calls-n;frame.post.tri+=info.triangles-t;
     }
   }
   // Scene membership changes during animation, including between successive callbacks.
   // Re-register the current objects after simulation at the start of each actual pass.
   register();
   const target=r.getRenderTarget(),key=phase=target?'mirror':'main';
   if(target)w.mirror=target;
   try{return raw.call(this,scene,cam,...args)}finally{
     phase='';const q=frame[key];
     q.camera=[...cam.matrixWorld.elements,...cam.projectionMatrix.elements,cam.layers.mask];
     q.scene=snapshot();
     if([...pools].some(o=>o.visible))throw Error('batch left visible');
   }
 };
 r.shadowMap.render=function(...a){
   const prior=phase;if(phase&&frame)phase='shadow';
   try{return sh.apply(this,a)}finally{phase=prior}
 };
 r.renderBufferDirect=function(...a){
   if(!phase||!frame)return draw.apply(this,a);
   const z=frame[phase],t=r.info.render,k=t.calls,n=t.triangles,o=a[4],m=a[3],geometry=a[2];
   const query=(lamp(o)||pool(o))&&frame.tag.startsWith('fixture')?g.createQuery():null;
   if(query)g.beginQuery(g.ANY_SAMPLES_PASSED,query);
   const val=draw.apply(this,a);
   if(query){g.endQuery(g.ANY_SAMPLES_PASSED);queries.push([query,phase,pool(o)])}
   const dn=t.calls-k,dt=t.triangles-n;
   if(dn){
    z.draw+=dn;z.tri+=dt;
    if(lamp(o)||pool(o)){
     let pieces;try{pieces=expand(o,m,geometry)}catch(e){z.issues.push(e.message);pieces=[]}z.lamps+=dn;z.lampTri+=dt;z.batches+=+pool(o);z.expanded.push(...pieces);
     z.groups.push([dn,dt,pieces.map(x=>x[0])]);
    }else{
     if(!originals.has(o)){z.late.push([o.type,geometry.type,m.type]);id(originals,o)}
     z.other.push([originals.get(o),dn,dt,id(geos,geometry),id(mats,m),a[5]?.start??-1,a[5]?.count??-1]);
    }
   }
   return val;
 };
 c.updateProjectionMatrix=function(...a){
   const val=projection.apply(this,a);
   if(w.pose){c.position.fromArray(w.pose.eye);c.lookAt(...w.pose.aim)}
   return val;
 };
 const read=async target=>{
   const width=target?.width??g.drawingBufferWidth,height=target?.height??g.drawingBufferHeight,bytes=new Uint8Array(width*height*4);
   if(target)r.readRenderTargetPixels(target,0,0,width,height,bytes);else g.readPixels(0,0,width,height,g.RGBA,g.UNSIGNED_BYTE,bytes);
   if(g.getError()||g.isContextLost())throw Error('bad readback');
   let varied=0;for(let i=4;i<bytes.length;i+=4)if(bytes[i]!==bytes[0]||bytes[i+1]!==bytes[1]||bytes[i+2]!==bytes[2])varied++;
   if(!varied)throw Error('constant buffer');
   w.rawPixels[target===sun.shadow.map?'shadow':target?'mirror':'main']=bytes;
   return {width,height,varied,sha:await hash(bytes)};
 };
 w.step=async({tag,pose})=>{
   register();
   const lane=()=>({draw:0,tri:0,lamps:0,lampTri:0,batches:0,expanded:[],other:[],groups:[],late:[],issues:[]});
   frame={tag,post:{draw:0,tri:0},main:lane(),mirror:lane(),shadow:lane()};w.pose=pose;w.mirror=null;
   if(!w.pending||w.pending!==w.run)throw Error('missing callback');
   await new Promise((ok,no)=>w.raw(()=>{try{const f=w.pending;w.pending=null;f(w.time+=100);ok()}catch(e){no(e)}}));
   if(!w.pending||!frame.main.scene)throw Error('missing frame');
   const d=frame;frame=null;
   w.rawPixels={};
   d.images={main:await read(null),shadow:await read(sun.shadow.map)};
   if(w.mirror)d.images.mirror=await read(w.mirror);
   if(queries.length){
     for(let n=0;n<12&&queries.some(([q])=>!g.getQueryParameter(q,g.QUERY_RESULT_AVAILABLE));n++)await new Promise(w.raw);
     d.samples=queries.map(([q,lane,pooled])=>{
       const done=g.getQueryParameter(q,g.QUERY_RESULT_AVAILABLE);
       const v=done?+g.getQueryParameter(q,g.QUERY_RESULT):null;
       g.deleteQuery(q);return [lane,+pooled,v];
     });queries=[];
   }
   d.shadow.camera=[...sun.shadow.camera.matrixWorld.elements,...sun.shadow.camera.projectionMatrix.elements,sun.shadow.camera.layers.mask];
   for(const z of [d.main,d.mirror,d.shadow]){
     if(z.scene){z.signature=await signing(z.scene);delete z.scene}
     z.otherOrder=await digest(z.other);z.otherDraws=z.other.reduce((a,v)=>a+v[1],0);delete z.other;
     z.set=await digest(z.expanded.slice().sort((a,b)=>a[0]-b[0]));
     z.instances=z.expanded.reduce((a,v)=>a+v[3],0);delete z.expanded;
   }
   const f=el.__p0Frames55().at(-1),a=el.c03ReadOnly,b=el.__p0SealedRead();
   const keys=['serial','draw','tri','steps','ownerSteps','solverCalls','reads','colliders','active','pins','fallback'];
   d.trace=Object.fromEntries(keys.map(k=>[k,f[k]]));
   d.actor=[a.p,a.anim,a.bodies,a.colliders,a.grounded,b.total,b.active,b.buffers.every(Boolean),document.querySelector('#en').textContent.split(' ')[0]];
   d.eye=[...c.position.toArray(),...c.quaternion.toArray()];
   d.settings=['quality','weather'].map(k=>document.getElementById(k).selectedIndex).concat(
     ['flow','adaptive','shake','blur'].map(k=>document.getElementById(k).checked),document.getElementById('sun').value,r.getPixelRatio(),devicePixelRatio);
   d.memory=[r.info.memory.geometries,r.info.memory.textures,r.info.programs.length];
   d.input=w.real.splice(0);
   return d;
 };
 w.resume=async n=>{
   w.pose=null;c.updateProjectionMatrix=projection;r.render=raw;r.shadowMap.render=sh;r.renderBufferDirect=draw;
   const from=el.__p0Frames55().at(-1).serial;
   const fn=w.pending;
   if(fn!==w.run||!fn)throw Error('missing game callback');
   w.pending=null;
   await new Promise((ok,no)=>{
     w.raw(t0=>{
      const offset=w.time+100-t0;
      window.requestAnimationFrame=fn=>w.raw(t=>fn(t+offset));
      const next=()=>{if(el.__p0Frames55().at(-1).serial-from>=n+2)ok();else w.raw(next)};
      try{fn(t0+offset);w.raw(next)}catch(e){no(e)}
     });
   });
   return el.__p0Frames55(from+2).slice(0,n).map(f=>Object.fromEntries(['serial','raf','frame','sim','render','draw','tri','ownerSteps','steps','solverCalls','active','pins','fallback'].map(k=>[k,f[k]])));
 };
 return {gpu,nodes:originals.size,pools:pools.size,poolBytes:[...pools].reduce((s,o)=>s+o.instanceMatrix.array.byteLength+(o.instanceColor?.array.byteLength||0),0),source:sources.length,empty:localStorage.getItem('windstars.save.2')===null,
   boot:el.__p0SealedRead().steps,offline:!navigator.onLine,diagnostic:typeof el.__p0Warm59==='function'};
}

export async function compressed(key){
 const a=window.__ws91.rawPixels[key];
 const stream=new Blob([a]).stream().pipeThrough(new CompressionStream('deflate'));
 const data=await new Response(stream).blob();
 return await new Promise((resolve,reject)=>{
   const f=new FileReader();f.onload=()=>resolve(f.result.split(',')[1]);f.onerror=reject;f.readAsDataURL(data);
 });
}
