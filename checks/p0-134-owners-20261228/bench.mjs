// Drive the supplied high-quality launcher. Use only fresh isolated profiles.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {readFileSync as read,writeFileSync as write} from 'node:fs';
import {join,resolve} from 'node:path';
process.umask(0o077);
const [root,dir,tmp,task='census',size='478x237',...opts]=process.argv.slice(2);
const mode=task,pkg=resolve(root),profile=tmp;
assert(['clock','census','pixels'].includes(mode));
assert(['956x474','478x237'].includes(size));
const [width,height]=size.split('x').map(Number),viewport={width,height},cx=width===478?110:Math.round(width*.47),cy=Math.round(height*.52);
const save=(k,v)=>write(join(dir,k+'.json'),JSON.stringify(v)+'\n',{flag:'wx'});
const hash=b=>createHash('sha256').update(b).digest('hex');
const boot=join(pkg,'play.mjs'),stock='84b734187b5d1213b64965e5cae3a1ad08b603a232fc51af2a4362e9a13f90cb';
const source=read(boot,'utf8');
const app=await import(pathToFileURL(boot));
assert.equal(hash(source.replace(app.expected,stock)),'98e68d631bb61b172671c55c1fa945e51b446c9d84f1d6cc6c45906b2b49be94');
if(mode==='census')assert.equal(app.expected,stock);
const args=['--disable-background-networking','--disable-background-timer-throttling','--disable-renderer-backgrounding',
 '--disable-audio-output','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--enable-angle-features=enableParallelCompileAndLink'];
const {chromium}=createRequire(boot)('./runtime/index.js'),launch=chromium.launchPersistentContext;
chromium.launchPersistentContext=async function(...a){
 const ctx=await launch.apply(this,a);
 await ctx.addInitScript(({mode,url})=>{
  if(location.href!==url||top!==self)return;
  const w=window.__probe134={input:{down:0,move:0,up:0,key:0,release:0},fresh:localStorage.length===0};
  for(const [name,key] of Object.entries({pointerdown:'down',pointermove:'move',pointerup:'up',keydown:'key',keyup:'release'})){
   document.addEventListener(name,e=>{
    if(!e.isTrusted)return;
    if(name.startsWith('pointer')?(e.target?.id!=='world'||name==='pointermove'&&e.buttons!==2):e.code!=='KeyW')return;
    w.input[key]++;
    if(name==='pointerdown')w.pid=e.pointerId;
   },true);
  }
  if(mode==='census'){
// Loader-side hooks, only for the read-only baseline census.
function install(){
 const w=window.__probe134,proto=WebGL2RenderingContext.prototype;
 const stack=()=>String(Error().stack).split('\n').map(s=>s.match(/assets\/([^):\s]+\.js):(\d+):(\d+)/)).filter(Boolean).map(m=>m.slice(1).join(':')).slice(0,8);
 const ids=new WeakMap(),contexts=new WeakMap(),owners=new WeakMap(),life=new Map(),stores=new WeakMap(),dirty=new WeakMap();
 const values=[],refs=new Map(),ref=v=>{const s=JSON.stringify(v);if(!refs.has(s)){refs.set(s,values.length);values.push(v)}return refs.get(s)};
 const state=gl=>{if(!contexts.has(gl))contexts.set(gl,{vao:null,index:new Map(),other:new Map()});return contexts.get(gl)};
 let seq=0,pass='startup',sample,events=[],deletes=0;
 const id=x=>{if(!x)return null;if(!ids.has(x))ids.set(x,++seq);return ids.get(x)};
 const wrap=(k,f)=>{const original=proto[k];proto[k]=function(...a){
   const value=original.apply(this,a);
   if(this.canvas.id==='world')f(this,a,value);
   return value;
 }};
 wrap('createBuffer',(g,a,v)=>life.set(id(v),{first:-1,n:0,sub:0,bytes:0,dead:false}));
 wrap('bindVertexArray',(g,[v])=>state(g).vao=v);
 wrap('bindBuffer',(g,[t,b])=>{const s=state(g);if(t===g.ELEMENT_ARRAY_BUFFER)s.index.set(s.vao,b);else s.other.set(t,b)});
 wrap('deleteBuffer',(g,[b])=>{if(life.has(id(b))){life.get(id(b)).dead=true;deletes++}});
 for(const k of ['bufferData','bufferSubData'])wrap(k,(g,a)=>{
   const alloc=k==='bufferData',v=a[alloc?1:2],s=state(g),target=a[0];
   const obj=target===g.ELEMENT_ARRAY_BUFFER?s.index.get(s.vao):s.other.get(target);
   const no=id(obj),rec=life.get(no);
   if(!rec||rec.dead)throw Error('untracked GL buffer');
   const stride=v?.BYTES_PER_ELEMENT||1;
   const n=typeof v==='number'?v:!v?0:(a[4]||Math.max(0,(v.length??v.byteLength)-(a[3]||0)))*stride;
   if(alloc){rec.n++;rec.size=n;rec.first=sample?.x??-1;rec.usage=a[2]}else rec.sub++;
   rec.bytes+=n;
   if(!sample)return;
   // Verify the tracked target, including per-VAO element bindings. This
   // synchronous query is deliberately absent from the clock run.
   const query=target===g.ELEMENT_ARRAY_BUFFER?g.ELEMENT_ARRAY_BUFFER_BINDING:target===g.ARRAY_BUFFER?g.ARRAY_BUFFER_BINDING:null;
   if(query&&g.getParameter(query)!==obj)throw Error('wrong binding');
   const o=owners.get(v),d=dirty.get(v),attr=o?.a;
   if(!alloc&&a[1]+n>rec.size)throw Error('range');
   events.push({pass,kind:alloc?'new':'sub',target,id:no,n,offset:alloc?0:a[1],src:(a[3]||0)*stride,
      size:rec.size,usage:rec.usage,first:rec.first,allocations:rec.n,updates:rec.sub,
      owner:o?.key??-1,version:attr?.version??-1,stack:ref(stack()),writer:d?.stack??-1,
      region:d?.range,serial:sample.index});
 });
 const sites=new WeakMap(),scenes=[];
 w.observe134=o=>{
   if(!o.isScene)return;
   scenes.push(o);
   if(w.proto)return;
   const p=w.proto=Object.getPrototypeOf(Object.getPrototypeOf(o)),add=w.add=p.add;
   p.add=function(...args){
     const meshes=args.filter(x=>x?.geometry||x?.isLOD);
     if(meshes.length){const k=ref(stack().filter(x=>!x.startsWith('three-')));for(const o of meshes)sites.set(o,k)}
     return add.apply(this,args);
   };
 };
 const copies=[],byDest=new WeakMap();
 w.setup134=()=>{
   let found=0;
   for(const scene of scenes)scene.traverse(o=>{
     if(!o.geometry)return;
     const g=o.geometry,path=[];
     for(let n=o;n&&n.parent;n=n.parent)path.unshift(n.name||n.type);
     for(let [name,a] of Object.entries({...g.attributes,index:g.index,instanceMatrix:o.instanceMatrix,instanceColor:o.instanceColor})){
       if(!a)continue;
       if(a.isInterleavedBufferAttribute)a=a.data;
       const v=a.array;if(!v)continue;
       const meta={path,attr:name,object:o.type,inst:!!o.isInstancedMesh,material:o.material?.name||o.material?.type,geometry:g.type,
                   site:sites.get(o)??-1,cast:o.castShadow,receive:o.receiveShadow,length:v.byteLength};
       if(!owners.has(v))owners.set(v,{key:ref(meta),a});
       if(name==='instanceMatrix'&&o.name.startsWith('m02.forge.visual.'))stores.set(v,++found);
       if(name==='instanceMatrix'&&o.name.startsWith('p0-59/'))byDest.set(v,{no:id(v)});
       let p=a;
       while(p&&!Object.getOwnPropertyDescriptor(p,'needsUpdate'))p=Object.getPrototypeOf(p);
       if(p&&!Object.hasOwn(p,'observed134')){
         Object.defineProperty(p,'observed134',{value:true});
         const old=Object.getOwnPropertyDescriptor(p,'needsUpdate');
         Object.defineProperty(p,'needsUpdate',{...old,set(value){
           if(value&&sample)dirty.set(this.array,{stack:ref(stack()),range:this.updateRanges?.map(r=>[r.start,r.count])});
           return old.set.call(this,value);
         }});
       }
     }
   });
   const original=Float32Array.prototype.set;
   Float32Array.prototype.set=function(v,at=0){
     const s=byDest.get(this);
     if(s&&sample){
       const source=stores.get(v);
       if(!source||at%16||v.length%16)throw Error('unmapped instance');
       const before=new Uint32Array(this.buffer,this.byteOffset+at*4,v.length),after=new Uint32Array(v.buffer,v.byteOffset,v.length);
       let same=0;
       for(let i=0;i<after.length;i+=16){
         let j=0;while(j<16&&before[i+j]===after[i+j])j++;
         if(j===16)same+=64;
       }
       copies.push([pass,s.no,source,at*4,v.byteLength,same,ref(stack())]);
     }
     return original.call(this,v,at);
   };
   const r=w.r,raw=r.render,shadow=r.shadowMap.render;
   r.render=function(scene,cam,...args){
     pass=cam.isOrthographicCamera?'grade':r.getRenderTarget()?'mirror':'main';
     if(sample){sample.order.push(pass);if(pass==='main')sample.yaw=cam.rotation.y}
     try{return raw.call(this,scene,cam,...args)}finally{pass='outside'}
   };
   r.shadowMap.render=function(...a){let p=pass;pass='shadow';try{return shadow.apply(this,a)}finally{pass=p}};
   let draws=0;
   for(const k of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced']){
     const raw=r.getContext()[k];r.getContext()[k]=function(...args){if(sample)draws++;return raw.apply(this,args)};
   }
   w.begin134=(x,index)=>{events=[];copies.length=0;draws=0;sample={x,index,order:[]}};
   w.end134=()=>{
     const result={...sample,events,copies:copies.slice(),draws,state:w.read(),deletes};
     sample=null;return result;
   };
   w.dump134=()=>({values,found,deletes,life:[...life]});
   return {scenes:scenes.length,found};
 };
}

  install();
  }
  if(mode!=='census'){
// Effective API bytes, including all first allocations. No gl.getParameter,
// per-draw JS, stack collection or readback in clock mode.
function meter134(){
 const w=window.__probe134,p=WebGL2RenderingContext.prototype,views=new WeakMap(),marked=new WeakMap();
 const totals={new:0,sub:0,newCalls:0,subCalls:0,table:0,tableCalls:0,slots:0,forge:0,returnIndex:0};
 const history=[],late=[],owner=new WeakMap(),seen=new WeakSet();
 const native=(name,f)=>{
   const raw=p[name];p[name]=function(...a){const value=raw.apply(this,a);if(this.canvas.id==='world')f(a);return value};
 };
 for(const k of ['bufferData','bufferSubData'])native(k,a=>{
   const alloc=k==='bufferData',v=a[alloc?1:2],kind=alloc?'new':'sub';
   const len=typeof v==='number'?v:!v?0:(a[4]||Math.max(0,(v.length??v.byteLength)-(a[3]||0)))*(v.BYTES_PER_ELEMENT||1);
   totals[kind]+=len;totals[kind+'Calls']++;
   if(!ArrayBuffer.isView(v))return;
   if(alloc)views.set(v,(views.get(v)||0)+len);
   if(!alloc&&owner.has(v))totals[owner.get(v)]+=len;
   if(alloc&&marked.has(v))late.push([marked.get(v),len]);
 });
 native('texSubImage2D',a=>{
   if(a[8]!==w.r?.__p0Slots134?.table.image.data||!a[8])return;
   if(a[6]!==p.RGBA||a[7]!==p.FLOAT||a[5]!==1||a[2]+a[4]>2048)throw Error('invalid table region');
   history.push([a[2]+2048*a[3],a[4]]);totals.table+=a[4]*16;totals.tableCalls++;
 });
 const scenes=[];
 w.scene134=o=>{if(o.isScene)scenes.push(o)};
 w.inventory134=()=>{
   let slotInitial=0,forgeInitial=0,parts=0;
   for(const scene of scenes)scene.traverse(o=>{
     const tag=o.name||'';
     if(tag.startsWith('p0-134/')){
       const a=o.geometry.attributes.wsSlot134.array;
       owner.set(a,'slots');slotInitial+=views.get(a)||0;parts++;
     }else if(tag.startsWith('p0-59/m02.forge.visual.')){
       const a=o.instanceMatrix.array;
       owner.set(a,'forge');forgeInitial+=views.get(a)||0;parts++;
     }else if(tag.startsWith('p0-59/return/'))owner.set(o.geometry.index.array,'returnIndex');
   });
   return {slotInitial,forgeInitial,parts,...totals,control:w.r.__p0Slots134?.read(),history:history.slice(),late:late.slice()};
 };
 w.read134=()=>({...totals,control:w.r.__p0Slots134?.read()});
 // Identify newly introduced grass geometry only after the initial scan.
 w.late134=()=>{
   for(const scene of scenes){
     const add=scene.add;
     scene.add=function(...a){
       for(const o of a){
         const g=o?.geometry;
         if(!g||!g.attributes.tint||!g.attributes.sway||g.index||seen.has(g))continue;
         seen.add(g);
         for(const attr of Object.values(g.attributes))marked.set(attr.array,1);
       }
       return add.apply(this,a);
     };
   }
 };
}
meter134();

  }
  const ui=window.__THREE_DEVTOOLS__=new EventTarget();
  ui.addEventListener('observe',event=>{
    const o=event.detail;
    if(o.isWebGLRenderer&&o.domElement.id==='world')w.r=o;
    if(mode==='census')w.observe134(o);else w.scene134(o);
  });
 },{mode,url:app.entry});
 return ctx;
};
const {page,ctx,errors,seen,fresh}=await app.openWorld({high:true,test:{directory:profile,browser:process.env.CHROMIUM_BIN,viewport,args}});
chromium.launchPersistentContext=launch;
const metadata={browser:ctx.browser().version(),web:app.expected,launcher:hash(source),size:[width,height],mode};
try{
 assert(fresh&&app.entry===page.url()&&seen.has('liora.glb')&&seen.has('scenery.glb'));
 page.on('console',m=>{if(m.text().startsWith('129 '))console.log(m.text())});
 const init=await page.evaluate(async()=>{
   const w=window.__probe134;
   if(w.proto)w.proto.add=w.add;
   const $=id=>document.getElementById(id),next=()=>new Promise(requestAnimationFrame);
   $('settings').click();
   if(!document.querySelector('dialog').open||$('quality').selectedIndex!==2)throw Error('high menu');
   for(const key of ['adaptive','flow'])if($(key).checked)$(key).click();
   $('sun').value='9.10';$('sun').dispatchEvent(new Event('input',{bubbles:true}));
   $('weather').selectedIndex=0;$('weather').dispatchEvent(new Event('change',{bubbles:true}));
   $('close').click();
   await next();await next();
   const r=w.r,c=$('world'),gl=c.getContext('webgl2'),ext=gl.getExtension('WEBGL_debug_renderer_info');
   const p=c.c03ReadOnly,s=c.__p0SealedRead(),g=c.__p0Guard53(),t=JSON.parse(c.dataset.m02TideShaft),f=JSON.parse(c.dataset.m02RecoveredForge);
   w.read=()=>{
     const a=c.__p0Frames55().at(-1),p=c.c03ReadOnly,s=c.__p0SealedRead(),g=c.__p0Guard53(),y=JSON.parse(c.dataset.m02UnifiedYard);
     const wat=[$('quality').selectedIndex,!$('adaptive').checked,!$('flow').checked,+$('sun').value,$('weather').selectedIndex,$('shake').checked,$('blur').checked];
     return {f:Object.fromEntries('serial draw tri steps solverCalls ownerSteps active pins fallback frame render sim fixed raf programs colliders'.split(' ').map(k=>[k,a[k]])),
       at:[...p.p],ground:p.grounded,input:{...w.input},size:[c.width,c.height],settings:wat,
       safe:s.buffers.length===2&&s.buffers.every(Boolean)&&s.total===7784&&g.vehicles===5&&g.lifts===2&&!s.fallback&&!g.fallbacks&&
         y.receiver.closed&&!y.receiver.authority&&y.receiver.bufferSolid&&y.receiver.bufferEnabled};
   };
   return {offline:!navigator.onLine,world:$('name').textContent,fresh:w.fresh,debug:!!window.debug,bodies:p.bodies,colliders:p.colliders,
    gpu:gl.getParameter(ext?ext.UNMASKED_RENDERER_WEBGL:gl.RENDERER),sample:gl.getParameter(gl.SAMPLES),depth:gl.getParameter(gl.DEPTH_BITS),
    bone:p.bones,clips:p.clips.length,active:s.active,total:s.total,buffers:s.buffers,vehicles:g.vehicles,lifts:g.lifts,prevented:t.noPublicRouting,
    cap:t.closedPort,routable:f.routable,switches:f.endBuffers,layer:$('en').textContent,dpr:devicePixelRatio,renderer:!!r,state:w.read()};
 });
 metadata.init=init;save('init',metadata);console.log('134 spawn',JSON.stringify(metadata));
 assert(init.sample===4&&init.depth===24&&/SwiftShader/i.test(init.gpu));
 assert(init.offline&&init.fresh&&!init.debug&&init.state.ground&&init.renderer&&init.dpr===1);
 assert.deepEqual(init.state.size,metadata.size);assert.deepEqual(init.state.settings.slice(0,5),[2,true,true,9.1,0]);
 assert(init.clips===28&&init.bone===65&&init.total===7784&&init.buffers.every(Boolean)&&init.buffers.length===2);
 assert(init.prevented&&!init.routable&&init.switches>=2&&init.cap==='m02.ridge-link.run.end'&&init.vehicles===5&&init.lifts===2);
 assert(Math.hypot(init.state.at[0],init.state.at[2]-115)<.25&&init.layer.includes('L0')&&init.state.safe);
 assert.deepEqual(errors,[]);
 const drive=await import('./'+mode+'.mjs');
 const pick=await page.evaluate(({cx,cy})=>{
   for(const y of [cy,cy-24,cy+18,cy-40,cy-60])
     for(const x of [cx,cx+35,cx+55,cx-25])
       if(x+294<innerWidth&&document.elementFromPoint(x,y)?.id==='world')return {cx:x,cy:y};
   throw Error('no canvas pointer origin');
 },{cx,cy});
 save('origin',pick);
 await drive.run({ctx,page,...pick,width,height,save,metadata,opts,dir});
 const end=await page.evaluate(()=>{
   const w=window.__probe134,gl=w.r.getContext();
   return {state:w.read(),lost:gl.isContextLost(),error:gl.getError()};
 });
 console.log('134 complete',mode,JSON.stringify(end.state.input));assert(!end.lost&&!end.error);assert.deepEqual(errors,[]);
 save('end',{...metadata,end,errors,seen:seen.size});
}finally{await ctx.close()}
