// Frozen same-scene diagnostic only. Two in-memory hooks defer the installed 59
// queue and capture the R8 game objects. No alternate Three, shaders or assets.
import assert from 'node:assert/strict';
import {readFileSync as read,writeFileSync as write,mkdirSync} from 'node:fs';
import {createRequire} from 'node:module';
import {resolve,join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
process.umask(0o077);
const [root,route,dir]=process.argv.slice(2).map(p=>resolve(p));
const q=Number(process.env.QUALITY??1);
assert([1,2].includes(q));mkdirSync(dir);
const hash=b=>createHash('sha256').update(b).digest('hex');
const launcher=join(root,'play.mjs'),{expected,entry,openWorld,validate}=await import(pathToFileURL(launcher));
const source=JSON.parse(read(route)),basis=source.trace.frames;
assert.equal(source.web,expected);
assert.equal(source.style,'clusters');assert.deepEqual(source.trace.inputs.slice(0,4).map(e=>e[1]),[65,130,195,-65]);
const poses=[0,1,2,3,7].map(index=>({index,view:basis.find(x=>x.moves===(index===7?4:index)&&x.ready).view}));
assert(poses.every(p=>p.view?.length===8));
const files=validate(),asset=files.find(f=>/^assets\/index-[\w-]+\.js$/.test(f.name));
const bytes=read(join(root,'web',asset.name));assert.equal(hash(bytes),asset.sha256);
const text=bytes.toString();
const call=text.match(/\.then\((\w+)=>\1&&(\w+)\.queueSurface59\((\w+),(\w+),(\w+),(\w+)\)\)\.catch\(.*?shader preparation unavailable"/);
const drivers=[...text.matchAll(/requestAnimationFrame\((\w+)\)/g)].map(v=>v[1]);
assert(drivers.length>=2&&new Set(drivers).size===1);
const render=text.match(/\b(\w+)\.renderBegin\(\),(\w+)\.reflect\((\w+),(\w+),(\w+)>0[^;]*?\.render\((\w+),(\w+)\),\w+>=2&&(\w+)\.apply\((\w+),/);
assert(call&&render&&call[1]===call[2]&&call[3]===render[3]&&call[4]===render[6]&&call[5]===render[4]);
const prime=call[2]+'.queueSurface59('+call.slice(3,7).join(',')+')';
const at=render[1]+'.renderBegin(),'+render[2]+'.reflect(';
assert(text.split(at).length===2&&text.split(prime).length===2);
const hook='window.__capture61('+[call[3],call[4],call[5],render[2],render[8],render[5],drivers[0]].join(',')+'),';
const observed=text.replace(prime,'(window.__install61=()=>'+prime+')').replace(at,hook+at);
const {chromium}=createRequire(launcher)('./runtime/index.js'),original=chromium.launchPersistentContext;
chromium.launchPersistentContext=async function(...a){
 const ctx=await original.apply(this,a);
 const page=ctx.pages()[0];
 await page.route(new URL(asset.name,entry).href,route=>route.fulfill({body:observed,contentType:'text/javascript'}));
 await ctx.addInitScript(q=>{
   const raf=window.requestAnimationFrame.bind(window);
   let frozenDriver,counter=0;
   window.requestAnimationFrame=fn=>frozenDriver&&fn===frozenDriver?0:raf(fn);
   window.__capture61=(r,s,c,sky,grade,quality,fn)=>{
    if(++counter===1){
      for(const id of ['adaptive','shake','blur','flow']){
        const el=document.getElementById(id);if(el.checked)el.click();
      }
      const sun=document.getElementById('sun');sun.value='10.35';sun.dispatchEvent(new Event('input'));
      if(q!==quality){
       const el=document.getElementById('quality');el.selectedIndex=q;
       el.dispatchEvent(new Event('change',{bubbles:true}));
      }
    }
    if(counter>=3&&quality===q&&window.__install61&&document.body.dataset.ready==='1'){
      window.__frozen61={r,s,c,sky,grade,quality,counter};frozenDriver=fn;
    }
   };
 },q);
 page.on('console',m=>{if(m.text().startsWith('check61 '))console.log(m.text())});
 return ctx;
};
const {page,ctx,errors}=await openWorld({test:{directory:dir,browser:process.env.CHROMIUM_BIN,viewport:{width:1280,height:720},
 args:['--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader',
 '--enable-angle-features=enableParallelCompileAndLink','--disable-background-networking','--disable-audio-output']}});
chromium.launchPersistentContext=original;
try{
 await page.waitForFunction(()=>!!window.__frozen61,null,{polling:120,timeout:120000});
 const proof=await page.evaluate(async poses=>{
  const {r,s,c,sky,grade,quality,counter}=window.__frozen61;
  const canvas=r.domElement,g=r.getContext(),step=()=>canvas.__p0SealedRead().steps,start=step();
  const assert=(v,why)=>{if(!v)throw Error(why)};
  const hash=async bytes=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))].map(v=>v.toString(16).padStart(2,'0')).join('');
  const hashJSON=data=>hash(new TextEncoder().encode(JSON.stringify(data)));
  const keys=()=>r.info.programs.map(p=>p.cacheKey).sort();
  const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
  const check=(x,y,label)=>assert(same(x,y),label);
  const next=()=>new Promise(done=>requestAnimationFrame(done));
  assert(r.debug.checkShaderErrors&&g.getExtension('KHR_parallel_shader_compile')&&!canvas.__p0Warm59,'requires unarmed r180');
  assert(canvas.width===1280&&canvas.height===720&&devicePixelRatio===1,'viewport');
  const raw=r.render,draw=r.renderBufferDirect,link=g.linkProgram,materials=new Set(),observed=new Set();
  let object,target,record,cold=false,links=0;
  r.renderBufferDirect=function(cam,scene,geo,m,o,group){
   const pass=cam===c?'main':cam===sky.sun.shadow.camera?'shadow':cam===grade.cam?'post':'reflection';
   if(pass==='reflection')target=r.getRenderTarget();
   const b=r.info.render,tri=b.triangles,n=b.calls;object=m;if(cold)observed.add(m);
   try{return draw.apply(this,arguments)}finally{
    object=null;
    if(record)record[pass].push(o.id,geo.id,m.id,m.side,b.calls-n,b.triangles-tri);
   }
  };
  g.linkProgram=function(program){links++;if(cold&&object)materials.add(object);return link.call(this,program)};
  function capture(t){
   const w=t?.width??canvas.width,h=t?.height??canvas.height,buf=new Uint8Array(4*w*h);
   if(t)r.readRenderTargetPixels(t,0,0,w,h,buf);else g.readPixels(0,0,w,h,g.RGBA,g.UNSIGNED_BYTE,buf);
   assert(g.getError()===g.NO_ERROR,'readback');
   assert(buf.some((v,i)=>i%4!==3&&v!==buf[i%4]),'flat pixels');
   return buf;
  }
  function shot(pose){
   const a=pose.view;
   c.position.fromArray(a);c.quaternion.fromArray(a,3);c.fov=a[7];c.updateProjectionMatrix();c.updateMatrixWorld();
   const shape=()=>[...c.matrixWorld.elements,...c.projectionMatrix.elements],before=shape();
   target=null;record={main:[],reflection:[],shadow:[],post:[]};
   r.info.reset();const n=links;
   sky.reflect(r,c,true);r.render(s,c);if(quality>=2)grade.apply(r,0);
   check(before,shape(),'camera moved');assert(step()===start,'advanced physics');
   const stats={calls:r.info.render.calls,tri:r.info.render.triangles,passes:{}};
   let calls=0,tri=0;
   for(const [k,arr] of Object.entries(record)){
    let count=0,sum=0;
    for(let i=0;i<arr.length;i+=6){count+=arr[i+4];sum+=arr[i+5]}
    stats.passes[k]=[count,sum];calls+=count;tri+=sum;
   }
   assert(calls===stats.calls&&tri===stats.tri,'unaccounted draw');
   assert(target&&target.width===(quality===1?512:768)&&target.height===(quality===1?320:480),'reflection size');
   assert(sky.sun.shadow.map.width===(quality===1?1024:1536),'shadow size');
   const pixels={main:capture(null),reflection:capture(target),shadow:capture(sky.sun.shadow.map)};
   return {record,stats,pixels,links:links-n};
  }
  async function compare(a,b,index){
   check(a.stats,b.stats,'draw or triangle mismatch');check(a.record,b.record,'geometry, material, side or order changed');
   const buffers={};
   for(const [k,x] of Object.entries(a.pixels)){
    const y=b.pixels[k];let changed=0,largest=0;
    for(let i=0;i<x.length;i+=4){
     let e=0;for(let j=0;j<4;j++)e=Math.max(e,Math.abs(x[i+j]-y[i+j]));
     if(e)changed++;largest=Math.max(largest,e);
    }
    buffers[k]={count:x.length/4,changed,largest,before:await hash(x),after:await hash(y)};
   }
   console.log('check61 '+JSON.stringify([index,...Object.values(buffers).map(b=>b.changed),a.links,b.links]));
   return {index,...b.stats,drawOrder:await hashJSON(a.record),coldLinks:a.links,trialLinks:b.links,buffers};
  }
  const out={quality,counter,start,passes:[],during:[],frames:[],restored:false,world:JSON.parse(canvas.dataset.m02RecoveredForge).parts};
  try{
    const a=[shot(poses[0])],initial=keys();
    // Before installing anything, repeat the same unarmed spawn in this
    // browser. This also exposes any render-to-render variation in controls.
    out.repeats=[];
    for(let i=0;i<1;i++){
      out.repeats.push(await compare(a[0],shot(poses[0]),0));await next();
    }
    check(initial,keys(),'unarmed repeat changed program cache');
    cold=true;
    for(const pose of poses.slice(1)){a.push(shot(pose));await next()}
    cold=false;
    const linked=keys();
    out.repeats.push(await compare(a[3],shot(poses[3]),poses[3].index));await next();
    check(linked,keys(),'cold repeat changed program cache');
    const added=new Set(linked.filter(k=>!initial.includes(k))),starters=materials.size;
    for(const m of observed){
      const refs=r.properties.has(m)&&r.properties.get(m).programs;
      if(refs&&[...refs.keys()].some(key=>added.has(key)))materials.add(m);
    }
    console.log('check61 '+JSON.stringify({initial:initial.length,linked:linked.length,starters,materials:materials.size}));
    // Isolated frame only. Release r180 handles of all material owners of
    // new keys, retaining all scene/mesh/texture/material objects.
    for(const m of materials){
      assert((m.isMeshStandardMaterial||m.isMeshBasicMaterial)&&m._listeners?.dispose?.length===1,'unexpected listener');
      m.dispose();
    }
    const remaining=keys();
    assert(remaining.every(k=>initial.includes(k)),'cold key still acquired');
    // Some of these materials own spawn variants too. Re-establish them
    // with a real, unarmed spawn draw before taking the comparison.
    out.spawnCheck=await compare(a[0],shot(poses[0]),0);
    const cleared=keys();
    console.log('check61 '+JSON.stringify({missing:initial.filter(k=>!cleared.includes(k)).length,extra:cleared.filter(k=>!initial.includes(k)).length}));
    check(cleared,initial,'program cache not restored to spawn');
    const cancel=window.__install61();
    assert(typeof cancel==='function'&&r.render!==raw,'actual queue missing');
    for(let i=0;i<22&&canvas.__p0Warm59().state==='active';i++){
      const b=shot(poses[0]);out.during.push(await compare(a[0],b,0));out.frames.push(canvas.__p0Warm59());await next();
    }
    out.queue=canvas.__p0Warm59();
    assert(out.queue.state==='complete'&&r.render===raw,'queue did not release wrapper');
    out.afterPrep=keys().length;
    for(let i=1;i<poses.length;i++){out.passes.push(await compare(a[i],shot(poses[i]),poses[i].index));await next()}
    const after=keys();
    check(linked,after,'different program key set');
    out.programs={spawn:initial.length,cold:linked.length,after:after.length,cleared:cleared.length,
      sameSet:true,hash:await hashJSON(after),starters,clearedMaterials:materials.size};
    out.end=step();out.restored=r.render===raw&&r.debug.checkShaderErrors;
    out.pins=canvas.__p0SealedRead().buffers;out.noOld=localStorage.getItem('windstars.save.2')===null;
    return out;
  }finally{r.renderBufferDirect=draw;g.linkProgram=link}
 },poses);
 assert.deepEqual(errors,[]);
 assert(proof.noOld&&proof.restored&&proof.start===proof.end&&proof.pins.every(Boolean)&&proof.world===52211);
 write(join(dir,'pixels.json'),JSON.stringify({web:expected,entry,version:ctx.browser()?.version(),quality:q,
 routeSource:source.web,poseIndices:poses.map(p=>p.index),sourceQuality:source.quality,entryScript:asset.sha256,
 diagnosticScript:hash(observed),errors,...proof},null,2)+'\n',{flag:'wx'});
 const changes=shots=>Object.fromEntries(['main','reflection','shadow'].map(k=>{
   const bs=shots.map(s=>s.buffers[k]);
   for(const b of bs)assert.equal(b.before===b.after,!b.changed);
   return [k,{count:bs.reduce((a,b)=>a+b.count,0),changed:bs.reduce((a,b)=>a+b.changed,0),max:Math.max(...bs.map(b=>b.largest))}];
 }));
 const before=changes([...proof.repeats,proof.spawnCheck]),after=changes([...proof.during,...proof.passes]);
 console.log('Exact pixel check',JSON.stringify({before,after}));
 if(Object.values(after).some(b=>b.changed))process.exitCode=2;
 else console.log('PASS',proof.quality,proof.queue,proof.programs);
}finally{await ctx.close()}
