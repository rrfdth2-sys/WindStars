// Drive the supplied high-quality launcher. Use only fresh isolated profiles.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {readFileSync as read,writeFileSync as write} from 'node:fs';
import {join,resolve} from 'node:path';
process.umask(0o077);
const [root,dir,tmp,task='clock',size='478x237',...opts]=process.argv.slice(2);
const mode=task,pkg=resolve(root),profile=tmp;
assert(['clock','pixels','reference'].includes(mode));
assert(['956x474','478x237'].includes(size));
const [width,height]=size.split('x').map(Number),viewport={width,height},cx=width===478?110:Math.round(width*.47),cy=Math.round(height*.52);
const save=(k,v)=>write(join(dir,k+'.json'),JSON.stringify(v)+'\n',{flag:'wx'});
const hash=b=>createHash('sha256').update(b).digest('hex');
const boot=join(pkg,'play.mjs'),stock='84b734187b5d1213b64965e5cae3a1ad08b603a232fc51af2a4362e9a13f90cb';
const source=read(boot,'utf8');
const app=await import(pathToFileURL(boot));
assert.equal(hash(source.replace(app.expected,stock)),'98e68d631bb61b172671c55c1fa945e51b446c9d84f1d6cc6c45906b2b49be94');
assert.equal(app.expected===stock,mode==='reference'||mode==='clock'&&opts[0]==='A');
const args=['--disable-background-networking','--disable-background-timer-throttling','--disable-renderer-backgrounding',
 '--disable-audio-output','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--enable-angle-features=enableParallelCompileAndLink'];
const {chromium}=createRequire(boot)('./runtime/index.js'),launch=chromium.launchPersistentContext;
chromium.launchPersistentContext=async function(...a){
 const ctx=await launch.apply(this,a);
 await ctx.addInitScript(({mode,url})=>{
  if(location.href!==url||top!==self)return;
  const w=window.__probe136={input:{down:0,move:0,up:0,key:0,release:0},fresh:localStorage.length===0};
  for(const [name,key] of Object.entries({pointerdown:'down',pointermove:'move',pointerup:'up',keydown:'key',keyup:'release'})){
   document.addEventListener(name,e=>{
    if(!e.isTrusted)return;
    if(name.startsWith('pointer')?(e.target?.id!=='world'||name==='pointermove'&&e.buttons!==2):e.code!=='KeyW')return;
    w.input[key]++;
    if(name==='pointerdown')w.pid=e.pointerId;
   },true);
  }
  // Only direct, unnamed, double-sided Lambert batches with the three baked streams.
  // Corroborate all distinct expanded sizes against the original owner trace.
  const scenes=[],tracked=new WeakMap(),alloc=new WeakMap(),p=WebGL2RenderingContext.prototype;
  const stats={new:0,sub:0,newCalls:0,subCalls:0,baked:0,elem:0,bakedSub:0,forge:0,returnIndex:0};
  const log=[];
  for(const k of ['bufferData','bufferSubData']){
    const raw=p[k];p[k]=function(...a){
      const actual=raw.apply(this,a);
      if(this.canvas.id!=='world')return actual;
      const first=k==='bufferData',v=a[first?1:2],key=first?'new':'sub';
      const n=typeof v==='number'?v:!v?0:(a[4]||Math.max(0,(v.length??v.byteLength)-(a[3]||0)))*(v.BYTES_PER_ELEMENT||1);
      stats[key]+=n;stats[key+'Calls']++;
      if(!ArrayBuffer.isView(v))return actual;
      const tag=tracked.get(v);
      if(first)alloc.set(v,(alloc.get(v)||0)+n);
      if(typeof tag==='string'){if(!first)stats[tag]+=n}
      else if(tag){
        if(!first)stats.bakedSub+=n;
        else{
          stats.baked+=n;if(tag[1]==='index')stats.elem+=n;
          if(alloc.get(v)!==v.byteLength||n!==v.byteLength)throw Error('split/reallocated static buffer');
          log.push([...tag,n,w.pass??'between',w.point??-1]);
        }
      }
      return actual;
    };
  }
  w.scene136=o=>{if(o.isScene)scenes.push(o)};
  w.read136=()=>({...stats});
  w.inventory136=()=>{
    const cells=[];
    const expected=[14142,108138,52710,11208,23892,60954,31632,36480,9528,864,1476,67830,98280,5292,2484,61056,4254,9708,24840,29892,11088,3648,3972,7332,6144,169560,5760,19500,1008,246672,3348,6708,8244,384,7584,3384,1848,1824,12072];
    // Require the single shared palette with the original distinct ordered corner counts.
    const palettes=new Map();
    for(const scene of scenes)for(const o of scene.children)if(o.isMesh&&o.material?.isMeshLambertMaterial&&o.material.vertexColors&&o.castShadow&&o.receiveShadow){
      const list=palettes.get(o.material)??[];
      list.push(o.geometry.index?.count??o.geometry.attributes.position.count);
      palettes.set(o.material,list);
    }
    // The old ref(meta) interns equal descriptors, including equal lengths.
    // Preserve each actual mesh reference, even when sizes repeat.
    const matches=[...palettes].filter(([m,a])=>{
      const distinct=[...new Set(a)];
      return distinct.length===expected.length&&distinct.every((x,i)=>x===expected[i]);
    });
    if(matches.length!==1)throw Error('palette mismatch '+JSON.stringify([...palettes.values()].filter(a=>a.length>10)));
    const palette=matches[0][0];
    for(const scene of scenes){
      for(const o of scene.children){
        const g=o.geometry,m=o.material;
        if(o.material!==palette||!o.isMesh||o.isInstancedMesh||o.name||!o.castShadow||!o.receiveShadow||
          g.type!=='BufferGeometry'||!m?.isMeshLambertMaterial||!m.vertexColors||m.side!==2||
          Object.keys(g.attributes).sort().join(',')!=='color,normal,position')continue;
        const id=cells.length,values={...g.attributes,index:g.index};
        let resident=0,bytes=0;
        for(const [k,a] of Object.entries(values))if(a){
          tracked.set(a.array,[id,k]);resident+=alloc.get(a.array)||0;bytes+=a.array.byteLength;
        }
        cells.push({o,g,id,info:{id,vertices:g.attributes.position.count,corners:g.index?.count??g.attributes.position.count,
           index:g.index?.array.BYTES_PER_ELEMENT??0,bytes,resident}});
      }
      scene.traverse(o=>{
        if(o.name.startsWith('p0-59/m02.forge.visual.'))tracked.set(o.instanceMatrix.array,'forge');
        if(o.name.startsWith('p0-59/return/'))tracked.set(o.geometry.index.array,'returnIndex');
      });
    }
    if(cells.length!==42||cells.length!==matches[0][1].length||new Set(cells.map(x=>x.o.material)).size!==1)throw Error('batch set '+cells.length);
    w.cells=cells;
    return {stats:{...stats},cells:cells.map(c=>c.info),log:log.slice()};
  };
  // Offline from the measured frames. Compare expanded IEEE-754 words in original
  // triangle order, including signed zero, as well as the actual bounds.
  w.hash136=async()=>{
    const hash=async v=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',v)),x=>x.toString(16).padStart(2,'0')).join('');
    const result=[],pending=[];
    for(const {g,id,info} of w.cells){
      const sum={id};
      for(const name of ['position','normal','color']){
        const a=g.attributes[name],v=a.array;
        if(!a.isBufferAttribute||a.itemSize!==3||a.normalized||!(v instanceof Float32Array)||a.count!==info.vertices)throw Error('unsupported');
        const raw=new Uint32Array(v.buffer,v.byteOffset,v.length),idx=g.index?.array;
        let stream=raw;
        if(idx){
          stream=new Uint32Array(idx.length*3);
          for(let i=0;i<idx.length;i++){
            const j=idx[i]*3;if(j+2>=raw.length)throw Error('bad element');
            stream[i*3]=raw[j];stream[i*3+1]=raw[j+1];stream[i*3+2]=raw[j+2];
          }
        }
        pending.push(hash(stream).then(h=>sum[name]=h));
      }
      if(g.boundingSphere===null)g.computeBoundingSphere();
      const sphere=g.boundingSphere;
      sum.bound=null;if(sphere)pending.push(hash(new Float64Array([...sphere.center,sphere.radius])).then(h=>sum.bound=h));
      result.push(sum);
    }
    await Promise.all(pending);
    if(result.length!==42||result.some(x=>['position','normal','color','bound'].some(k=>!/^[a-f0-9]{64}$/.test(x[k]))))throw Error('hash incomplete');
    return result;
  };
  const ui=window.__THREE_DEVTOOLS__=new EventTarget();
  ui.addEventListener('observe',event=>{
    const o=event.detail;
    if(o.isWebGLRenderer&&o.domElement.id==='world')w.r=o;
    w.scene136(o);
  });
 },{mode,url:app.entry});
 return ctx;
};
const {page,ctx,errors,seen,fresh}=await app.openWorld({high:true,test:{directory:profile,browser:process.env.CHROMIUM_BIN,viewport,args}});
chromium.launchPersistentContext=launch;
const metadata={browser:ctx.browser().version(),web:app.expected,launcher:hash(source),size:[width,height],mode};
try{
 assert(fresh&&app.entry===page.url()&&seen.has('liora.glb')&&seen.has('scenery.glb'));
 page.on('console',m=>{if(m.text().startsWith('136 '))console.log(m.text())});
 const init=await page.evaluate(async()=>{
   const w=window.__probe136;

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
 metadata.init=init;save('init',metadata);console.log('136 spawn',JSON.stringify(metadata));
 assert(init.sample===4&&init.depth===24&&/SwiftShader/i.test(init.gpu));
 assert(init.offline&&init.fresh&&!init.debug&&init.state.ground&&init.renderer&&init.dpr===1);
 assert.deepEqual(init.state.size,metadata.size);assert.deepEqual(init.state.settings.slice(0,5),[2,true,true,9.1,0]);
 assert(init.clips===28&&init.bone===65&&init.total===7784&&init.buffers.every(Boolean)&&init.buffers.length===2);
 assert(init.prevented&&!init.routable&&init.switches>=2&&init.cap==='m02.ridge-link.run.end'&&init.vehicles===5&&init.lifts===2);
 assert(init.state.at.every(Number.isFinite)&&init.layer.includes('L0')&&init.state.safe);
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
   const w=window.__probe136,gl=w.r.getContext();
   return {state:w.read(),lost:gl.isContextLost(),error:gl.getError()};
 });
 console.log('136 complete',mode,JSON.stringify(end.state.input));assert(!end.lost&&!end.error);assert.deepEqual(errors,[]);
 save('end',{...metadata,end,errors,seen:seen.size});
}finally{await ctx.close()}
