// Never overwrite any game object, source, texture or uniform. One animate()
// call per view. Only diagnostic cameras use the same post-update pose as 98.
export async function observe(){
 const w=window.__ws99,{r,s,c}=w,g=r.getContext(),el=r.domElement;
 const check=(ok,k)=>{if(!ok)throw Error(k)};
 const gpu=g.getParameter(g.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL);
 check(s&&c&&w.A&&!!w.B===w.candidate&&w.run===w.pending&&w.run&&gpu.includes('SwiftShader')&&
   !navigator.onLine&&r.autoClear&&r.autoClearColor&&r.autoClearDepth&&!r.info.autoReset,'entry '+JSON.stringify(w.chain));
 const sun=s.children.find(o=>o.isDirectionalLight&&o.castShadow),water=s.getObjectByName('s4/lake-and-river');
 const root=s.children.find(o=>o.name==='m02.ridge-tide');
 const tower=root.children.find(o=>o.isGroup&&o.children.filter(m=>m.geometry?.type==='BoxGeometry').length===274);
 const fixed=new Set(tower.children.filter(m=>m.geometry?.type==='BoxGeometry')),box=[...fixed][0].geometry;
 const steel=new Set([...fixed].map(x=>x.material)),dyn=new Map();
 const [deck,weight]=tower.children.filter(o=>o.isGroup),[rear,front]=deck.children.filter(o=>o.isGroup);
 const fixtures=root.children.find(o=>o.name==='M02 loaded lift landing fixtures');
 for(const [node,k] of [[deck,'deck'],[weight,'weight'],[rear,'rear'],[front,'front'],[fixtures,'fixtures']])
   for(const o of node.children)if(o.isMesh)dyn.set(o,k);
 for(const o of tower.children)if(o.isMesh&&!fixed.has(o))dyn.set(o,o.geometry.type==='TubeGeometry'?'arc':o.geometry.parameters.radialSegments===7?'ropes':'wheels');
 check(sun&&water&&fixed.size===274&&steel.size===5&&dyn.size===88,'tower geometry');
 const names=new Map(),geos=new Map(),mats=new Map(),refs=new Map();
 function number(map,x){if(!x)return -1;if(!map.has(x))map.set(x,map.size);return map.get(x)}
 const name=x=>number(names,x),gid=x=>number(geos,x),mid=x=>number(mats,x),ref=x=>number(refs,x);
 s.traverse(o=>{name(o);gid(o.geometry);for(const m of [o.material].flat())mid(m)});
 const nodeCount=names.size;
 const str=JSON.stringify,enc=new TextEncoder();
 const sha=async bytes=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),v=>v.toString(16).padStart(2,'0')).join('');
 const digest=x=>sha(enc.encode(str(x)));
 const arr=m=>m?.elements?.slice()??null;
 const camKey=o=>[...arr(o.matrixWorld),...arr(o.matrixWorldInverse),...arr(o.projectionMatrix),o.layers.mask,o.near,o.far];
 const vec=x=>x?.toArray?.()??null;
 const scalar=x=>x==null||['string','boolean','number'].includes(typeof x);
 function uniform(v){
   if(scalar(v))return v;
   if(v.isTexture)return ['tex',ref(v),v.colorSpace,v.flipY,v.type,v.format,v.image?.width,v.image?.height];
   if(v.isColor||v.isVector2||v.isVector3||v.isVector4||v.isMatrix3||v.isMatrix4)return vec(v);
   if(Array.isArray(v))return v.map(uniform);
   if(ArrayBuffer.isView(v))return Array.from(v);
   return ['ref',ref(v)];
 }
 // Material versions also change every frame for Three's two-sided transparent
 // draws. Record the actual side and all effective scalar states at submit time.
 function material(m){
   const pars={};
   for(const k of Object.keys(m).sort()){
     if(['name','uuid','version','id','userData','_listeners','uniforms','vertexShader','fragmentShader','uniformsNeedUpdate'].includes(k))continue;
     const v=m[k];if(typeof v==='function')continue;
     if(scalar(v)||v?.isTexture||v?.isColor||v?.isVector2||v?.isVector3||v?.isVector4)pars[k]=uniform(v);
   }
   const us=Object.keys(m.uniforms??{}).sort().map(k=>[k,uniform(m.uniforms[k]?.value)]);
   return str([m.type,m.side,m.transparent,m.opacity,m.depthTest,m.depthWrite,m.blending,vec(m.color),vec(m.emissive),pars,us,m.defines]);
 }
 const desc=o=>[name(o),name(o.parent),o.visible,o.layers.mask,o.castShadow,o.receiveShadow,o.renderOrder,o.frustumCulled];
 const fixtureState=()=>Array.from([...fixed,...dyn.keys()],o=>[desc(o),gid(o.geometry),mid(o.material),arr(o.matrix),arr(o.matrixWorld),material(o.material)]);
 const activation=()=>[el.__p0SealedRead().steps,el.c03ReadOnly.p.slice(),el.c03ReadOnly.grounded,
   el.c03ReadOnly.colliders,water.material.uniforms.time.value,water.material.uniforms.enabled.value,
   water.visible,r.shadowMap.autoUpdate,r.shadowMap.needsUpdate,r.shadowMap.type,
   sun.intensity,vec(sun.position),vec(sun.color),vec(s.fog.color),s.fog.density];
 const bytesOf=a=>new Uint8Array(a.buffer,a.byteOffset,a.byteLength);
 const cursor=(x,l)=>{if(!x)return -1;
   let key=l.buf.get(x);if(key!==undefined)return key;
   key=l.buf.size;
   l.buf.set(x,key);const b=bytesOf(x).slice();
   l.blocks.push(b);l.len+=b.length;return key;
 };
 function attr(a,l){
   if(!a)return null;
   const d=a.isInterleavedBufferAttribute?a.data:a;
   return [ref(a),a.itemSize,a.count,a.normalized,a.offset,d.stride,d.version,d.array?.constructor?.name,
     d.array?.length,d.array?cursor(d.array,l):null];
 }
 function geometry(geo,l){
   if(l.geo.has(geo))return l.geo.get(geo);
   const key=str([geo.type,geo.drawRange.start,geo.drawRange.count,geo.groups,geo.instanceCount,geo.morphTargetsRelative,
     attr(geo.index,l),Object.keys(geo.attributes).sort().map(k=>[k,attr(geo.attributes[k],l)]),
     Object.entries(geo.morphAttributes).map(([k,v])=>[k,v.map(a=>attr(a,l))])]);
   l.geo.set(geo,key);return key;
 }
 function animate(o,l){
   const bones=o.skeleton?.boneMatrices;
   return [o.count,attr(o.instanceMatrix,l),attr(o.instanceColor,l),bones?cursor(bones,l):null,
     o.morphTargetInfluences?.slice(),arr(o.bindMatrix),arr(o.bindMatrixInverse),o.morphTexture?ref(o.morphTexture):null];
 }
 function lane(kind){return {kind,draw:0,tri:0,packed:0,fixed:0,steelDraw:0,shared:0,gl:[0,0,0,0,0,0],runs:[],
   buf:new Map(),geo:new Map(),blocks:[],len:0,rows:[],legacy:[],moving:{},transparent:0,twoSides:0,instances:0,
   copies:0,clears:[],zeroCalls:0,checkpoints:{}}}
 const read=target=>{
   const width=target?.width??g.drawingBufferWidth,height=target?.height??g.drawingBufferHeight;
   const b=new Uint8Array(width*height*4);
   if(target)r.readRenderTargetPixels(target,0,0,width,height,b);
   else g.readPixels(0,0,width,height,g.RGBA,g.UNSIGNED_BYTE,b);
   check(!g.getError()&&!g.isContextLost(),'readback failed');
   return {width,height,b};
 };
 function difference(x,y){
   check(x.width===y.width&&x.height===y.height,'size mismatch');
   const a=x.b,b=y.b;let pixels=0,components=0,peak=0,sum=0,alpha=0,over1=0;
   let x0=x.width,x1=-1,y0=x.height,y1=-1;
   const u=new Uint32Array(a.buffer),v=new Uint32Array(b.buffer);
   for(let j=0;j<u.length;j++)if(u[j]!==v[j]){
     pixels++;const px=j%x.width,py=j/x.width|0;
     x0=Math.min(x0,px);x1=Math.max(x1,px);y0=Math.min(y0,py);y1=Math.max(y1,py);
     let high=0;for(let i=4*j;i<4*j+4;i++){
       const d=Math.abs(a[i]-b[i]);if(d){sum+=d;components++;if(i%4===3)alpha++;high=Math.max(high,d)}
     }
     peak=Math.max(high,peak);if(high>1)over1++;
   }
   return {pixels,components,peak,sum,alpha,over1,bbox:pixels?[x0,y0,x1,y1]:null};
 }
 let L=null,F=null,audit=null,active=null,waiting=null,copyArgs=null;
 const initial={draw:r.renderBufferDirect,shadow:r.shadowMap.render,copy:r.copyFramebufferToTexture,
   projection:c.updateProjectionMatrix,clear:r.clear,u4:g.uniformMatrix4fv,u3:g.uniformMatrix3fv,inst:g.drawElementsInstanced};
 const mv=c.matrix.clone(),nm=c.normalMatrix.clone();
 g.uniformMatrix4fv=function(loc,t,v,...rest){
   if(audit&&!t){if(v===audit.data.ws98Model.value)L.gl[1]++;if(v===audit.data.ws98View.value)L.gl[2]++}
   return initial.u4.call(this,loc,t,v,...rest);
 };
 g.uniformMatrix3fv=function(loc,t,v,...rest){
   if(audit&&!t&&v===audit.data.ws98Normal.value)L.gl[3]++;
   return initial.u3.call(this,loc,t,v,...rest);
 };
 g.drawElementsInstanced=function(mode,count,type,offset,n){
   if(audit){L.gl[0]++;if(mode!==g.TRIANGLES||count!==36||type!==g.UNSIGNED_SHORT||offset||n!==audit.n)L.gl[5]++}
   return initial.inst.call(this,mode,count,type,offset,n);
 };
 r.clear=function(...a){if(L)L.clears.push([a[0]??true,a[1]??true,a[2]??true]);return initial.clear.apply(this,a)};
 r.copyFramebufferToTexture=function(...a){
   if(L)L.copies++;else if(F&&waiting)copyArgs=a;
   return initial.copy.apply(this,a);
 };
 r.shadowMap.render=function(...a){
   if(!L)return initial.shadow.apply(this,a);
   const outer=L;
   if(outer.kind==='mirror'){
     check(!this.autoUpdate&&!this.needsUpdate,'mirror uses old shadow');
     const list=r.renderLists.get(s,0),sel=list.opaque.filter(x=>x.object.__tower98||fixed.has(x.object));
     outer.first=sel[0]?.object;outer.last=sel.at(-1)?.object;
   }
   if(outer.kind==='main')L=active.shadow=lane('shadow');
   try{return initial.shadow.apply(this,a)}finally{L=outer}
 };
 function trace(cam,geo,m,o,part,calls,tri){
   const pack=o.__tower98;
   const members=pack?pack.rows:[o],source=pack?pack.source:m,shape=pack?box:geo;
   const towerPart=!!pack||fixed.has(o);
   if(pack){
     check(active.path==='B'&&pack.rows.length>=2&&pack.rows.length<=12&&geo.isInstancedBufferGeometry&&
       geo.instanceCount===members.length&&geo.index===box.index&&Object.keys(box.attributes).every(k=>box.attributes[k]===geo.attributes[k])&&
       material(source)===material(m)&&o.layers.mask===1&&!o.castShadow&&!o.receiveShadow&&!m.transparent,'batch geometry/material');
     L.packed++;
   }
   if(towerPart){
     check(L.kind!=='shadow'&&!part&&calls===1&&tri===members.length*12&&shape===box&&steel.has(source),'fixed draw');
     L.fixed+=members.length;L.steelDraw++;
     if(pack)L.runs.push([L.rows.length,mid(source),pack.band,members.map(name)]);
   }else if(steel.has(o.material))L.shared++;
   const mat=material(source),geom=geometry(shape,L);
   for(let i=0;i<members.length;i++){
     const x=members[i];let matrices;
     if(towerPart){
       check(fixed.has(x)&&x.geometry===box&&x.material===source&&x.parent===tower&&x.visible&&x.layers.mask===1&&
         !x.castShadow&&!x.receiveShadow&&(!pack||x.scale.y<=8&&Math.floor(x.position.y/8)===pack.band),'member');
       mv.multiplyMatrices(cam.matrixWorldInverse,x.matrixWorld);nm.getNormalMatrix(mv);
       matrices=[];
       const values=pack?[pack.data.ws98Model.value,pack.data.ws98View.value,pack.data.ws98Normal.value]:
         [x.matrixWorld.elements,x.modelViewMatrix.elements,x.normalMatrix.elements];
       for(const [j,key] of [x.matrixWorld,mv,nm].entries()){
         for(let k=0;k<key.elements.length;k++){
           const n=Math.fround(values[j][i*key.elements.length+k]);
           if(!Object.is(n,Math.fround(key.elements[k])))L.gl[5]++;
           if(pack)L.gl[4]++;
           matrices.push(n);
         }
       }
     }else{
       matrices=[...x.matrixWorld.elements,...x.modelViewMatrix.elements];
       // Three's shadow pass uses a depth material. The stale normalMatrix
       // from the preceding camera is not updated or consumed there.
       if(L.kind!=='shadow')matrices.push(...x.normalMatrix.elements);
     }
     const ord=[name(x),gid(shape),mid(source),towerPart?1:calls,towerPart?12:tri,part?.start??-1,part?.count??-1];
     const family=dyn.get(x)??null;
     if(family)L.moving[family]=(L.moving[family]??0)+1;
     if(source.transparent){L.transparent++;if(!source.forceSinglePass)L.twoSides++}
     if(x.isInstancedMesh)L.instances+=x.count;
     L.legacy.push(ord);
     L.rows.push([str(ord),str([desc(x),x.type,part?.materialIndex??-1,family,towerPart]),geom,mat,
       str(matrices),str(animate(x,L)),str([source.transparent,source.side,source.opacity,source.depthWrite,source.blending]),
       str([shape.type,shape.index?.count,shape.attributes.position?.count,source.type,vec(source.color),vec(source.emissive),vec(x.position),x.layers.mask])]);
   }
 }
 r.renderBufferDirect=function(...a){
   if(!L)return initial.draw.apply(this,a);
   const [cam,sc,geo,m,o,part]=a,pack=o.__tower98,info=r.info.render,prior=info.calls,tr=info.triangles;
   if(!L.camera)L.camera=camKey(cam);
   if(L.kind==='mirror'&&active.index===0){
     if(o===L.first)L.checkpoints.pre=read(r.getRenderTarget());
     if(m.transparent&&!L.checkpoints.opaque)L.checkpoints.opaque=read(r.getRenderTarget());
   }
   if(pack)audit={data:pack.data,n:pack.rows.length};
   let x;try{x=initial.draw.apply(this,a)}finally{audit=null}
   const calls=info.calls-prior,tri=info.triangles-tr;
   if(!calls){L.zeroCalls++;return x}
   L.draw+=calls;L.tri+=tri;
   trace(cam,geo,m,o,part,calls,tri);
   if(L.kind==='mirror'&&active.index===0&&o===L.last)L.checkpoints.through=read(r.getRenderTarget());
   return x;
 };
 c.updateProjectionMatrix=function(...args){
   const value=initial.projection.apply(this,args);
   if(w.pose){c.position.fromArray(w.pose.eye);c.lookAt(...w.pose.aim)}
   return value;
 };
 // No intervening game update, input event or promise between passes. During
 // the mirror triplet the game's water is already hidden and shadows read-only.
 function render(path,index,kind,sc,cam){
   const side=F.sides[index],l=side[kind]=lane(kind),target=r.getRenderTarget();
   const before=activation();
   L=l;active=side;
   try{
     check(kind==='mirror'?target&&sc===s&&!water.visible&&!r.shadowMap.autoUpdate:!target,'route');
     const start=performance.now();
     w[path].call(r,sc,cam);
     l.submitMs=performance.now()-start;
     l.px=read(target);l.endMs=performance.now()-start;
     l.state=[before,activation()];
     if(kind!=='grade')l.fixture=fixtureState();
     if(kind==='main'){
       const shadow=side.shadow;check(shadow?.draw&&sun.shadow.map,'sun map');
       shadow.px=read(sun.shadow.map);shadow.state=[camKey(sun.shadow.camera),arr(sun.shadow.matrix)];
     }
     check(r.getRenderTarget()===target,'target changed');
   }finally{L=null;active=null}
 }
 function dispatch(sc,cam){
   const paths=F.paths;
   if(sc===s&&cam!==c){
     check(!F.visited.includes('mirror')&&cam.isPerspectiveCamera,'unexpected mirror');
     F.visited.push('mirror');
     const history=sun.shadow.map;
     if(history)F.previous=read(history);
     F.mirrorTexture=r.getRenderTarget().texture===water.material.uniforms.reflection.value;
     for(let i=0;i<paths.length;i++)render(paths[i],i,'mirror',sc,cam);
     check(sun.shadow.map===history,'history replaced');
     if(history)F.retained=read(history);
   }else if(sc===s&&cam===c){
     F.visited.push('main');
     check(!waiting&&!r.getRenderTarget()&&water.visible&&r.shadowMap.autoUpdate,'main pass');
     if(F.q===2){
       waiting=[sc,cam];render(paths[0],0,'main',sc,cam);
     }else for(let i=0;i<paths.length;i++)render(paths[i],i,'main',sc,cam);
   }else{
     F.visited.push('grade');
     check(waiting&&cam.isOrthographicCamera&&copyArgs&&sc.children[0].material.uniforms.image.value===copyArgs[0],'grade');
     // The first readback texture has already been populated by Grade.apply.
     // Refill that exact texture after each subsequent pre-grade render.
     for(let i=0;i<paths.length;i++){
       if(i){render(paths[i],i,'main',...waiting);initial.copy.apply(r,copyArgs)}
       render(paths[i],i,'grade',sc,cam);
     }
     waiting=null;copyArgs=null;
   }
 }
 w.dispatch=(sc,cam,...args)=>{
   if(!F)return w[w.candidate?'B':'A'].call(r,sc,cam,...args);
   try{return dispatch(sc,cam)}catch(e){w.problem=String(e);throw e}
 };
 const fields=['order','node','geometry','material','matrices','animation','blend','look'];
 function compareRows(a,b){
   const mismatch=Object.fromEntries(fields.map(k=>[k,0])),examples=[];
   const size=Math.max(a.length,b.length);
   for(let i=0;i<size;i++){
     const keys=[];
     for(let k=0;k<fields.length;k++)if(a[i]?.[k]!==b[i]?.[k]){
       mismatch[fields[k]]++;keys.push(fields[k])
     }
     if(keys.length&&examples.length<6)examples.push([i,keys,a[i]?.[0],b[i]?.[0]]);
   }
   return {size,mismatch,examples};
 }
 function compareBuffers(a,b){
   let mismatched=0,bytes=0;
   for(let i=0;i<Math.max(a.length,b.length);i++){
     const x=a[i],y=b[i];
     if(!x||!y||x.byteLength!==y.byteLength){mismatched++;continue}
     bytes+=x.byteLength;
     const n=x.length>>2,ax=new Uint32Array(x.buffer,0,n),by=new Uint32Array(y.buffer,0,n);
     let ok=true;
     for(let j=0;j<n;j++)if(ax[j]!==by[j]){ok=false;break}
     for(let j=n*4;j<x.length;j++)if(x[j]!==y[j])ok=false;
     if(!ok)mismatched++;
   }
   return {mismatched,bytes};
 }
 const compare=(a,b)=>({
   ...compareRows(a.rows,b.rows),buffers:compareBuffers(a.blocks,b.blocks),
   camera:str(a.camera)===str(b.camera),state:str(a.state)===str(b.state),fixture:str(a.fixture)===str(b.fixture),
   pixels:difference(a.px,b.px)
 });
 async function pixels(x){
   const a=new Uint32Array(x.b.buffer);let varied=0;
   for(let i=1;i<a.length;i++)if(a[i]!==a[0])varied++;
   return {width:x.width,height:x.height,varied,sha:await sha(x.b)};
 }
 async function summarize(l){
   const out={};for(const k of ['draw','tri','packed','fixed','steelDraw','shared','gl','runs','moving','transparent',
      'instances','copies','clears','zeroCalls','len','submitMs','endMs'])out[k]=l[k];
   const all=new Uint8Array(l.len);let at=0;
   for(const b of l.blocks){all.set(b,at);at+=b.length}
   return {...out,rows:l.rows.length,geometries:l.geo.size,buffers:l.blocks.length,content:await sha(all),
     camera:await digest(l.camera),state:await digest(l.state),fixture:l.fixture?await digest(l.fixture):null,
     sequence:await digest(l.legacy),full:await digest(l.rows),
     visual:await digest(l.rows.map(row=>[row[4],row[6],row[7]])),image:await pixels(l.px)};
 }
 function encode(a){
   let s='';for(let i=0;i<a.length;i+=24576)s+=String.fromCharCode(...a.subarray(i,i+24576));
   return btoa(s);
 }
 const advance=async()=>new Promise((ok,no)=>w.raw(()=>{try{
   check(w.pending===w.run,'callback');const fn=w.pending;w.pending=null;fn(w.time+=100);check(w.pending===w.run,w.problem??'frame');ok()
 }catch(e){no(e)}}));
 const traceFrame=()=>{
   const f=el.__p0Frames55().at(-1);
   return Object.fromEntries(['serial','draw','tri','steps','ownerSteps','solverCalls','active','pins','fallback','render','sim','frame'].map(k=>[k,f[k]]));
 };
 w.step=async({tag,pose,paths})=>{
   const q=document.getElementById('quality').selectedIndex;
   w.pose=pose;
   check(!F&&!waiting&&paths.every(k=>!!w[k]),'unexpected state');
   F={q,tag,paths,visited:[],sides:paths.map((path,index)=>({path,index}))};
   const old=el.__p0SealedRead().steps;
   await advance();
   const frame=F;F=null;check(!waiting&&!copyArgs,'grade not complete');
   const a=el.c03ReadOnly,b=el.__p0SealedRead();
   const out={tag,q,pose,paths,visited:frame.visited,input:w.real.splice(0),actor:[a.p,a.grounded,a.colliders,b.total,b.active,b.buffers.every(Boolean)],
     steps:b.steps-old,time:water.material.uniforms.time.value,trace:traceFrame(),targets:{},history:null,
     camera:camKey(c),warm:el.__p0Warm59?.(),settings:['quality','weather'].map(k=>document.getElementById(k).selectedIndex)
       .concat(['flow','adaptive','shake','blur'].map(k=>document.getElementById(k).checked),document.getElementById('sun').value,r.getPixelRatio(),devicePixelRatio)};
   if(frame.mirrorTexture!==undefined)out.history={texture:frame.mirrorTexture,previous:frame.previous?await pixels(frame.previous):null,
     retained:frame.retained?await pixels(frame.retained):null,drift:frame.previous?difference(frame.previous,frame.retained):null};
   const transient={};
   for(const kind of ['mirror','main','shadow','grade']){
     const lanes=frame.sides.map(d=>d[kind]);if(!lanes[0])continue;
     const base=lanes[0],pairs=[];
     for(const [i,j] of [[0,1],[0,2],[1,2]])if(lanes[j])pairs.push(compare(lanes[i],lanes[j]));
     const samples=[];
     for(const l of lanes)samples.push(await summarize(l));
     out.targets[kind]={samples,pairs};
     // Old sequential numeric identifiers separately from the visible payload.
     // Return to the offline Node process only, never write a frame or a mesh.
     transient[kind]={order:base.legacy,look:base.rows.map(row=>row[7])};
     if(kind==='mirror'){
       transient[kind].images={};
       out.checkpoints={};
       for(const [key,x] of Object.entries({...base.checkpoints,final:base.px})){
         transient[kind].images[key]=encode(x.b);out.checkpoints[key]=await pixels(x);
       }
     }
   }
   check(!g.getError()&&!g.isContextLost(),'GL error');
   return {out,transient};
 };
 w.release=()=>{
   w.pose=null;c.updateProjectionMatrix=initial.projection;r.shadowMap.render=initial.shadow;r.renderBufferDirect=initial.draw;
   r.clear=initial.clear;r.copyFramebufferToTexture=initial.copy;
   g.uniformMatrix4fv=initial.u4;g.uniformMatrix3fv=initial.u3;g.drawElementsInstanced=initial.inst;
   w.dispatch=null;
 };
 w.timing=async path=>{
   w.dispatch=(...a)=>w[path].apply(r,a);
   const t0=performance.now();await advance();const t1=performance.now();
   const row=traceFrame();w.dispatch=null;
   return {path,...row,ms:t1-t0,camera:await digest(camKey(c)),time:water.material.uniforms.time.value};
 };
 const test={width:2,height:1,b:new Uint8Array(8)},bad={...test,b:new Uint8Array(8)};bad.b[6]=1;
 const minus=difference(test,bad),badRows=compareRows([['x','n','g','a','m','k','t','p']],[['x','n','g','b','m','k','t','p']]);
 const bufferTest=compareBuffers([test.b],[bad.b]);
 check(minus.pixels===1&&minus.peak===1&&badRows.mismatch.material===1&&bufferTest.mismatched===1,'negative controls');
 return {gpu,chain:w.chain,nodes:nodeCount,fixed:fixed.size,dynamic:dyn.size,shaft:name(tower),boot:el.__p0SealedRead().steps,
   terrain:await digest(String(w.A)),tower:w.B?await digest(String(w.B)):null,empty:localStorage.getItem('windstars.save.2')===null,
   negatives:[minus,badRows,bufferTest],variedTime:true,offline:!navigator.onLine};
}
