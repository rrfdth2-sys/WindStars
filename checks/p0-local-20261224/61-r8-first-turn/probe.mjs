// Offline, trusted mouse through the distribution launcher. Production resources unmodified.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {pathToFileURL} from 'node:url';
import {readFileSync as read,writeFileSync as write,mkdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {resolve,join} from 'node:path';
process.umask(0o077);
const [bundle,dir]=process.argv.slice(2,4).map(p=>resolve(p));
const [backend='stock',q='1',style='detail',lead='0',laps='2']=process.argv.slice(4);
const quality=Number(q),details=style!=='clean',survey=style==='survey',redacted=process.argv[9]==='summary';
const immediate=['rush','snap'].includes(style);
const short=immediate||['prefix','clean'].includes(style);
assert(['prefix','clean','detail','survey','rush','snap'].includes(style));
assert(!short||(+laps===1&&+lead===0));assert(!immediate||quality===1);
const route=style==='snap'?[195]:short?[65,130,195]:[65,130,195,130,65,0,-65,-130,-195,-130,-65,0];
let early;
assert(['stock','khr','native'].includes(backend)&&[1,2].includes(quality));
const launcher=join(bundle,'play.mjs'),{entry,openWorld,expected}=await import(pathToFileURL(launcher));
const {chromium}=createRequire(launcher)('./runtime/index.js');
const hash=b=>createHash('sha256').update(b).digest('hex');
const conf={backend,quality,style,lead:Number(lead),laps:Number(laps),viewport:{width:1280,height:720}};
const args=['--disable-background-networking','--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-audio-output'];
if(backend!=='native')args.push('--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader');
if(backend==='khr')args.push('--enable-angle-features=enableParallelCompileAndLink');
mkdirSync(dir);
const orig=chromium.launchPersistentContext;
chromium.launchPersistentContext=async function(...a){
 const ctx=await orig.apply(this,a);
 if(immediate)await ctx.exposeBinding('__turnAtReady',({page})=>{
   early=drive(page);
   early.catch(()=>{});return true;
 });
 await ctx.addInitScript(({details,survey,immediate})=>{
  const now=()=>+performance.now().toFixed(2);
  const trace=window.__turnTrace={ready:null,menu:null,inputs:[],frames:[],catalog:[],errors:[],events:[]};
  const onReady=new MutationObserver(()=>{
   if(document.body?.dataset.ready!=='1')return;
   onReady.disconnect();trace.ready=now();
   const el=id=>document.getElementById(id);
   el('settings').click();
   for(const name of ['adaptive','shake','blur','flow'])if(el(name)?.checked)el(name).click();
   el('sun').value='10.35';el('sun').dispatchEvent(new Event('input'));
   el('close').click(); trace.menu=now();
   if(immediate)void window.__turnAtReady();
  });
  onReady.observe(document,{subtree:true,attributes:true,attributeFilter:['data-ready']});
  window.__THREE_DEVTOOLS__=new EventTarget();
  window.__THREE_DEVTOOLS__.addEventListener('observe',ev=>{
   const r=ev.detail;
   if(!r.isWebGLRenderer||r.domElement.id!=='world')return;
   const canvas=r.domElement,g=r.getContext(),ext=g.getExtension('WEBGL_debug_renderer_info');
   trace.engine=ext?g.getParameter(ext.UNMASKED_RENDERER_WEBGL):'WebGL2';
   trace.khr=g.getSupportedExtensions().includes('KHR_parallel_shader_compile');
   trace.checked=r.debug.checkShaderErrors;
   const event=(key,...vals)=>trace.events.push([f?.i??0,now(),key,...vals]);
   let f=null,phase='',leaf=null,world=null,moves=0;
   canvas.addEventListener('pointerdown',e=>{if(e.isTrusted)trace.down=now()},{passive:true});
   canvas.addEventListener('pointermove',e=>{
     if(e.isTrusted&&e.buttons===2)trace.inputs.push([++moves,e.clientX-820,now(),e.timeStamp]);
   },{passive:true});
   canvas.addEventListener('webglcontextlost',()=>trace.errors.push('context-lost'));
   function wrap(o,k,fn){const original=o[k];o[k]=function(...a){return fn.call(this,original,a)}}
   wrap(r.info,'reset',function(old,a){
     f={i:trace.frames.length+1,at:now(),moves,ready:trace.ready!==null,passes:[]};
     trace.frames.push(f);
     return old.apply(this,a)
   });
   wrap(r,'render',function(old,a){
    const [s,c]=a;
    if(!f||!c.isPerspectiveCamera)return old.apply(this,a);
    world=s;
    const pass=r.getRenderTarget()?'mirror':'screen',before=phase;
    phase=pass;const t=now(),calls=r.info.render.calls,tri=r.info.render.triangles;
    try{return old.apply(this,a)}finally{
     const end=now();
     f.passes.push([pass,t,end,r.info.render.calls-calls,r.info.render.triangles-tri]);
     if(pass==='screen'){
      f.yaw=+c.rotation.y.toFixed(5);f.view=[...c.position.toArray(),...c.quaternion.toArray(),c.fov];f.end=end;f.steps=canvas.__p0SealedRead?.()?.steps;
      f.checked=r.debug.checkShaderErrors;f.programs=r.info.programs.length;
     }
     phase=before;
    }
   });
   if(!details&&!survey)return;
   if(survey)wrap(r,'renderBufferDirect',function(old,a){leaf=a;try{return old.apply(this,a)}finally{leaf=null}});
   wrap(r,'compile',function(old,a){
    const before=phase,t=now(),n=r.info.programs.length;
    phase=r.getRenderTarget()?'prepMirror':'prepScreen';
    try{return old.apply(this,a)}finally{event('batch',phase,r.info.programs.length-n,now()-t);phase=before}
   });
   const ids=new WeakMap();let n=0;
   wrap(g,'linkProgram',function(old,a){
    const program=a[0],id=++n;ids.set(program,id);
    const t=now();const ret=old.apply(this,a);event('link',id,phase,now()-t);return ret
   });
   wrap(g,'getProgramInfoLog',function(old,a){
     const t=now(),v=old.apply(this,a),dt=now()-t,id=ids.get(a[0]);
     event('log',id,phase,dt,!!v);
     if(survey&&leaf&&moves){
      const [cam,s,geo,m,o]=leaf;
      let root=o,ix=[];
      while(root.parent&&root.parent!==world){ix.unshift(root.parent.children.indexOf(root));root=root.parent}
      const pos=o.matrixWorld.elements.slice(12,15).map(x=>+x.toFixed(2));
      const p=r.info.programs.find(p=>p.program===a[0]);
      trace.catalog.push({id,moves,phase,root:root.name,kind:root.type,rootIndex:world?.children.indexOf(root),
       ix,oid:o.id,obj:o.type,geo:geo.type,pos,mat:m.name,type:m.type,mid:m.id,side:m.side,
       single:m.forceSinglePass,transparent:m.transparent,features:[!!m.map,!!m.alphaMap,!!m.emissiveMap,m.alphaTest,!!m.vertexColors,!!geo.attributes.tangent],
       key:p?.cacheKey,version:m.version,shadow:[o.castShadow,o.receiveShadow],layer:cam.layers.mask})
     }
     return v;
   });
   wrap(g,'getShaderInfoLog',function(old,a){const t=now(),v=old.apply(this,a);event('shader',phase,now()-t,!!v);return v});
   wrap(g,'getProgramParameter',function(old,a){
     const p=a[1],t=now(),v=old.apply(this,a);
     if([37297,35714,35718,35721].includes(p))event('param',ids.get(a[0]),p,v,now()-t);
     return v;
   });
   window.__turnKeys=()=>r.info.programs.map(p=>[ids.get(p.program),p.cacheKey,p.usedTimes]);
  });
 },{details,survey,immediate});
 return ctx
};
async function drive(page){
 const tick=async n=>page.evaluate(async n=>{
   for(let i=0;i<n;i++)await new Promise(requestAnimationFrame);
   const t=window.__turnTrace,f=t.frames.at(-1);
   return [t.inputs.length,f.i,f.yaw,f.programs,f.end]
 },n);
 if(+lead>0)console.log('lead',await tick(+lead));
 await page.mouse.move(820,340);await page.mouse.down({button:'right'});
 for(let lap=0;lap<+laps;lap++){
   for(const offset of route){
     await page.mouse.move(820+offset,340);
     const sample=await tick(2);
     console.log('turn',lap+1,offset,...(redacted?[]:[sample]));
   }
 }
 await page.mouse.up({button:'right'});await tick(2);
}
const start=performance.now(),test={directory:dir,browser:process.env.CHROMIUM_BIN,viewport:conf.viewport,args};
const run=await openWorld({test,high:quality===2}),{page,ctx,seen,errors}=run;
chromium.launchPersistentContext=orig;
try{
 const first=performance.now()-start;
 assert(run.fresh&&page.url()===entry);assert.deepEqual(errors,[]);
 const pre=await page.evaluate(()=>{
   const el=id=>document.getElementById(id),t=window.__turnTrace,e=el('world');
   return {ready:t.ready,menu:t.menu,engine:t.engine,queue:e.__p0Warm59?.()??null,checked:t.checked,khr:t.khr,n:t.frames.length,
    q:el('quality').selectedIndex,px:[e.width,e.height],dpr:devicePixelRatio,
    toggles:['adaptive','shake','blur','flow'].map(i=>el(i).checked),sun:+el('sun').value,weather:el('weather').selectedIndex,
    p:e.c03ReadOnly?.p,active:e.__p0SealedRead?.().active,offline:!navigator.onLine,old:localStorage.getItem('windstars.save.2')!==null}
 });
 if(!redacted)console.log('pre',pre);
 assert(pre.ready>0&&pre.checked&&pre.q===quality&&pre.toggles.every(x=>!x)&&!pre.old&&pre.offline);
 assert.deepEqual(pre.px,[1280,720]);assert.equal(pre.dpr,1);
 if(immediate){assert(early);await early}else await drive(page);
 const result=await page.evaluate(()=>{
  const e=document.getElementById('world'),s=e.__p0SealedRead(),o=e.c03ReadOnly,y=JSON.parse(e.dataset.m02UnifiedYard);
  const forge=JSON.parse(e.dataset.m02RecoveredForge);
  return {trace:window.__turnTrace,keys:window.__turnKeys?.()??[],rows:e.__p0Frames55(),
   post:{queue:e.__p0Warm59?.()??null,px:[e.width,e.height],active:s.active,total:s.total,fallback:s.fallback,pins:s.buffers,old:localStorage.getItem('windstars.save.2')!==null,
    closed:y.receiver.closed&&y.receiver.bufferSolid&&!y.routeGrant,forge:forge.parts,regions:forge.regions,clips:o.clips.length,bones:o.bones,p:o.p,ready:document.body.dataset.ready}}
 });
 const {post,trace,rows}=result;
 const record={...conf,version:ctx.browser()?.version(),web:expected,launcher:hash(read(launcher)),entry,pre,returnMs:first,
  assets:seen.size,terrain:[...seen].some(s=>s.includes('p0-terrain59')),warm:[...seen].some(s=>s.includes('p0-warm59')),errors,...result};
 if(!redacted){
  write(join(dir,'raw.json'),JSON.stringify(record)+'\n',{flag:'wx'});
  console.log('done',rows.length,trace.frames.length,trace.inputs.length,post);
 }
 assert.deepEqual(errors,[]);assert.deepEqual(trace.errors,[]);assert(record.terrain);
 assert(post.forge===52211&&post.regions===10&&post.bones===65&&post.clips===28&&post.closed&&post.pins.every(Boolean)&&!post.old);
 assert(trace.frames.every(x=>x.checked!==false)&&trace.inputs.length===+laps*route.length);
 if(redacted)(await import('./report.mjs')).report(record,join(dir,'summary.json'));
}finally{await ctx.close()}
