// In-memory diagnostics only. Observe real calls in original play.mjs. No replacement world, saves or query-based culling.
export async function observe(){
 const w=window.__ws96,{r,scene:s,camera:c}=w,el=r.domElement,g=r.getContext();
 const gpu=g.getParameter(g.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL);
 const sun=s.children.find(x=>x.isDirectionalLight&&x.castShadow);
 const check=(ok,msg)=>{if(!ok)throw Error(msg)};
 check(s&&sun&&c&&w.run&&w.run===w.pending&&gpu.includes('SwiftShader')&&!navigator.onLine,'owner');
 const hash=async bytes=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),n=>n.toString(16).padStart(2,'0')).join('');
 const digest=v=>hash(new TextEncoder().encode(JSON.stringify(v)));
 const ids=new Map(),geos=new Map(),mats=new Map();
 function id(map,o){if(!o)return -1;if(!map.has(o))map.set(o,map.size);return map.get(o)}
 const tag=o=>id(ids,o);
 s.traverse(o=>{tag(o);id(geos,o.geometry);for(const m of [o.material].flat())id(mats,m)});
 const roots=s.children.filter(o=>o.name==='m02.ridge-tide');
 const shafts=roots.flatMap(x=>x.children).filter(o=>o.isGroup&&o.children.filter(m=>m.isGroup).length===2&&
   o.children.filter(m=>m.geometry?.type==='TubeGeometry').length===2&&
   o.children.filter(m=>m.geometry?.type==='CylinderGeometry').length===6&&
   o.children.filter(m=>m.geometry?.type==='BoxGeometry').length===274);
 check(shafts.length===1,'shaft');
 const shaft=shafts[0],root=shaft.parent;
 const boxes=shaft.children.filter(m=>m.geometry?.type==='BoxGeometry'),fixed=new Set(boxes),unit=boxes[0].geometry;
 const [deck,weight]=shaft.children.filter(o=>o.isGroup),[rear,front]=deck.children.filter(o=>o.isGroup);
 const fixtures=root.children.find(o=>o.name==='M02 loaded lift landing fixtures');
 check(deck&&weight&&rear&&front&&fixtures,'lift descendants');
 const family=new Map(),dynamic=[];
 const record=(o,name)=>{family.set(o,name);dynamic.push(o)};
 for(const [node,name] of [[deck,'deck'],[rear,'rear'],[front,'front'],[weight,'weight'],[fixtures,'fixtures']])
   for(const o of node.children)if(o.isMesh)record(o,name);
 for(const o of shaft.children)if(o.isMesh&&!fixed.has(o))record(o,o.geometry.type==='TubeGeometry'?'arcs':o.geometry.parameters.radialSegments===7?'cables':'sheaves');
 const mat=m=>[m.type,...m.color.toArray(),...m.emissive.toArray(),m.emissiveIntensity,m.side,m.opacity,m.visible,m.transparent,m.depthTest,
   m.depthWrite,m.depthFunc,m.colorWrite,m.alphaHash,m.alphaTest,m.alphaToCoverage,m.blending,m.premultipliedAlpha,m.fog,m.toneMapped,m.flatShading,
   m.vertexColors,m.wireframe,m.stencilWrite,m.polygonOffset,m.dithering,m.precision,Object.keys(m).filter(k=>m[k]?.isTexture).sort()];
 check(boxes.every(o=>o.geometry===unit&&o.material.isMeshLambertMaterial&&!o.castShadow&&!o.receiveShadow&&o.layers.mask===1&&
   !o.material.transparent&&!mat(o.material).at(-1).length),'original shape');
 const boxMats=[...new Set(boxes.map(o=>o.material))];
 const geoHashes=async()=>Object.fromEntries(await Promise.all([['index',unit.index],...Object.entries(unit.attributes)].map(async([k,a])=>
   [k,[a.count,a.itemSize,a.version,a.array.constructor.name,await hash(a.array)]])));
 const desc=o=>[tag(o),tag(o.parent),id(geos,o.geometry),id(mats,o.material),+o.visible,o.layers.mask,+o.castShadow,+o.receiveShadow,o.renderOrder,+o.frustumCulled];
 const sig=objects=>new Float64Array(objects.flatMap(o=>[...desc(o),...o.matrix.elements,...o.matrixWorld.elements]));
 const snapshot=()=>({fixed:sig(boxes),moving:sig(dynamic),materials:boxMats.map(mat),active:boxes.filter(o=>o.visible).length});
 const dynCounts={};for(const name of family.values())dynCounts[name]=(dynCounts[name]??0)+1;
 const info={gpu,uniformLimit:r.capabilities.maxVertexUniforms,nodes:ids.size,root:tag(root),shaft:tag(shaft),dynamic:dynCounts,
   fixed:boxes.map(o=>[tag(o),id(mats,o.material),Math.floor(o.position.y/8),+(o.scale.y>8)]),
   materials:boxMats.map(m=>[id(mats,m),m.color.getHexString(),mat(m)]),geometry:await geoHashes(),geometryId:id(geos,unit),
   empty:localStorage.getItem('windstars.save.2')===null,boot:el.__p0SealedRead().steps,offline:!navigator.onLine,
   fields:{fixed:'object, material, floor(localY / 8), over8',runs:'draw ordinal, expanded ordinal, material, band, object ordinals in instance order',
    motion:'expanded ordinal, object, family, calls, triangles',gl:'individual instanced calls, model uploads, view uploads, normal uploads, verified matrix components, errors'}};
 let frame=null,lane=null,audit=null;
 const raw=r.render,shadow=r.shadowMap.render,draw=r.renderBufferDirect,projection=c.updateProjectionMatrix;
 const m4=g.uniformMatrix4fv,m3=g.uniformMatrix3fv,inst=g.drawElementsInstanced;
 g.uniformMatrix4fv=function(loc,t,v,...rest){
   if(audit){if(v===audit.data.ws98Model.value&&!t)audit.t[1]++;else if(v===audit.data.ws98View.value&&!t)audit.t[2]++}
   return m4.call(this,loc,t,v,...rest);
 };
 g.uniformMatrix3fv=function(loc,t,v,...rest){
   if(audit&&v===audit.data.ws98Normal.value&&!t)audit.t[3]++;
   return m3.call(this,loc,t,v,...rest);
 };
 g.drawElementsInstanced=function(mode,count,type,offset,n){
   if(audit){
     audit.t[0]++;
     if(mode!==g.TRIANGLES||count!==36||type!==g.UNSIGNED_SHORT||offset!==0||n!==audit.n)audit.t[5]++;
   }
   return inst.call(this,mode,count,type,offset,n);
 };
 const camera=cam=>[...cam.matrixWorld.elements,...cam.matrixWorldInverse.elements,...cam.projectionMatrix.elements,cam.layers.mask,cam.near,cam.far];
 r.render=function(sc,cam,...args){
   if(!frame)return raw.call(this,sc,cam,...args);
   if(sc!==s||!cam.isPerspectiveCamera){
     const t=r.info.render,n=t.calls,tr=t.triangles;
     try{return raw.call(this,sc,cam,...args)}finally{frame.post.draw+=t.calls-n;frame.post.tri+=t.triangles-tr}
   }
   const target=r.getRenderTarget(),key=cam===c?'main':'mirror',prior=lane;
   check((key==='mirror')===!!target,'camera/target');
   if(target)w.mirror=target;
   lane=frame[key];
   try{
     const value=raw.call(this,sc,cam,...args);
     lane.camera=camera(cam);lane.state=snapshot();
     return value;
   }finally{lane=prior}
 };
 r.shadowMap.render=function(...args){
   const prior=lane;if(frame)lane=frame.shadow;
   try{return shadow.apply(this,args)}finally{lane=prior}
 };
 const mv=c.matrix.clone(),nm=c.normalMatrix.clone();
 r.renderBufferDirect=function(...a){
   if(!frame||!lane)return draw.apply(this,a);
   const [cam,sc,geo,m,o,part]=a,t=r.info.render,n=t.calls,tr=t.triangles;
   const pack=o.__tower98;
   if(pack)audit={data:pack.data,n:pack.rows.length,t:lane.gl};
   let result;
   try{result=draw.apply(this,a)}finally{audit=null}
   const calls=t.calls-n,tri=t.triangles-tr;
   if(!calls)return result;
   if(!lane.target)lane.target=[...g.getParameter(g.VIEWPORT),g.getParameter(g.DEPTH_BITS),g.getParameter(g.SAMPLES)];
   lane.draw+=calls;lane.tri+=tri;
   if(pack||fixed.has(o)){
     const rows=pack?pack.rows:[o],source=pack?pack.source:m,band=Math.floor(rows[0].position.y/8);
     if(pack){
       check(rows.length>=2&&rows.length<=12&&geo.isInstancedBufferGeometry&&geo.instanceCount===rows.length&&pack.band===band&&
         geo.index===unit.index&&['normal','uv','position'].every(k=>geo.attributes[k]===unit.attributes[k])&&
         JSON.stringify(mat(source))===JSON.stringify(mat(m))&&!o.castShadow&&!o.receiveShadow,'batch contract');
       lane.batches++;
     }else check(geo===unit&&o.material===m,'singleton');
     check(lane!==frame.shadow&&calls===1&&tri===rows.length*12&&!part,'fixed shape');
     lane.runs.push([lane.draw,lane.order.length+1,id(mats,source),band,rows.map(tag)]);
     lane.fixedTri+=tri;
     for(let i=0;i<rows.length;i++){
       const x=rows[i];check(fixed.has(x)&&x.geometry===unit&&x.material===source&&x.parent===shaft&&x.visible&&
         Math.floor(x.position.y/8)===band&&(!pack||x.scale.y<=8),'member');
       mv.multiplyMatrices(cam.matrixWorldInverse,x.matrixWorld);
       nm.getNormalMatrix(mv);
       const uniforms=pack?[pack.data.ws98Model.value,pack.data.ws98View.value,pack.data.ws98Normal.value]:null;
       const expected=[x.matrixWorld,mv,nm];
       for(let j=0;j<3;j++){
         const values=expected[j].elements,actual=uniforms?uniforms[j]:[x.matrixWorld,x.modelViewMatrix,x.normalMatrix][j].elements;
         for(let k=0;k<values.length;k++){
           const v=Math.fround(actual[i*values.length+k]);
           if(!Object.is(v,Math.fround(values[k])))lane.gl[5]++;
           lane.components.push(v);
           if(pack)lane.gl[4]++;
         }
       }
       lane.order.push([tag(x),id(geos,unit),id(mats,source),1,12,-1,-1]);
     }
   }else{
     lane.order.push([tag(o),id(geos,geo),id(mats,m),calls,tri,part?.start??-1,part?.count??-1]);
     if(family.has(o))lane.motion.push([lane.order.length,tag(o),family.get(o),calls,tri]);
     if(o.material&&boxMats.includes(o.material))lane.shared++;
   }
   return result;
 };
 c.updateProjectionMatrix=function(...args){
   const value=projection.apply(this,args);
   if(w.pose){c.position.fromArray(w.pose.eye);c.lookAt(...w.pose.aim)}
   return value;
 };
 const read=async target=>{
   const width=target?.width??g.drawingBufferWidth,height=target?.height??g.drawingBufferHeight,bytes=new Uint8Array(width*height*4);
   if(target)r.readRenderTargetPixels(target,0,0,width,height,bytes);else g.readPixels(0,0,width,height,g.RGBA,g.UNSIGNED_BYTE,bytes);
   check(!g.getError()&&!g.isContextLost(),'readback');
   let varied=0;for(let i=4;i<bytes.length;i+=4)if(bytes[i]!==bytes[0]||bytes[i+1]!==bytes[1]||bytes[i+2]!==bytes[2])varied++;
   check(varied,'constant');
   w.rawPixels[target===sun.shadow.map?'shadow':target?'mirror':'main']=bytes;
   return {width,height,varied,sha:await hash(bytes)};
 };
 w.step=async({tag,pose})=>{
   const make=()=>({draw:0,tri:0,runs:[],fixedTri:0,batches:0,shared:0,motion:[],gl:[0,0,0,0,0,0],components:[],order:[]});
   frame={tag,pose,post:{draw:0,tri:0},main:make(),mirror:make(),shadow:make()};w.pose=pose;w.mirror=null;
   check(w.pending&&w.pending===w.run,'pending callback');
   await new Promise((ok,no)=>w.raw(()=>{try{const f=w.pending;w.pending=null;f(w.time+=100);ok()}catch(e){no(e)}}));
   check(w.pending&&frame.main.camera,'missing frame');
   const d=frame;frame=null;w.rawPixels={};
   d.images={main:await read(null),shadow:await read(sun.shadow.map)};
   if(w.mirror)d.images.mirror=await read(w.mirror);
   d.shadow.camera=camera(sun.shadow.camera);
   for(const k of ['main','mirror','shadow']){
     const a=d[k];
     a.expanded=a.order.length;
     a.order=await digest(a.order);a.components=await hash(new Float32Array(a.components));
     if(a.state){const q=a.state;a.state={fixed:await hash(q.fixed),moving:await hash(q.moving),materials:await digest(q.materials),active:q.active}}
   }
   d.geometry=await digest(await geoHashes());
   const f=el.__p0Frames55().at(-1),a=el.c03ReadOnly,b=el.__p0SealedRead();
   d.trace=Object.fromEntries(['serial','draw','tri','steps','ownerSteps','solverCalls','active','pins','fallback','render','sim','frame'].map(k=>[k,f[k]]));
   d.actor=[a.p,a.grounded,a.colliders,b.total,b.active,b.buffers.every(Boolean),document.querySelector('#en').textContent.split(' ')[0]];
   d.settings=['quality','weather'].map(k=>document.getElementById(k).selectedIndex).concat(['flow','adaptive','shake','blur'].map(k=>document.getElementById(k).checked),document.getElementById('sun').value,r.getPixelRatio(),devicePixelRatio);
   d.memory=[r.info.memory.geometries,r.info.memory.textures,r.info.programs.length];
   d.input=w.real.splice(0);return d;
 };
 w.release=()=>{
   w.pose=null;c.updateProjectionMatrix=projection;r.render=raw;r.shadowMap.render=shadow;r.renderBufferDirect=draw;
   g.uniformMatrix3fv=m3;g.uniformMatrix4fv=m4;g.drawElementsInstanced=inst;
 };
 // Same original callback, no pixel reads, list inspection, WebGL wrapping or scene hashing.
 w.timeSample=async()=>{
   await new Promise((ok,no)=>w.raw(()=>{try{const f=w.pending;w.pending=null;f(w.time+=100);ok()}catch(e){no(e)}}));
   const f=el.__p0Frames55().at(-1),a=el.c03ReadOnly;
   return {...Object.fromEntries(['serial','draw','tri','steps','solverCalls','active','pins','fallback','render','sim','frame'].map(k=>[k,f[k]])),camera:await digest(camera(c)),p:a.p};
 };
 return info;
}
