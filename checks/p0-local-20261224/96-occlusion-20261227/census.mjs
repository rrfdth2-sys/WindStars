// The exact 69 launcher with a fresh offline profile. No replay, hiding or edits to renderer state.
import {boot,menu,save} from './app.mjs';
import {prepare} from './tap.mjs';
import {join} from 'node:path';
import {mkdirSync} from 'node:fs';
import assert from 'node:assert/strict';
process.umask(0o077);
const [runner,out]=process.argv.slice(2);
mkdirSync(out);
const {page,meta,finish}=await boot(runner,join(out,'profile'),prepare);
let data;
try{
 const settings=await page.evaluate(menu,{hour:10.35,q:1});
 data=await page.evaluate(async()=>{
  const w=window.__ws96,{r,scene:s,camera:c}=w,g=r.getContext(),el=r.domElement;
  const gpu=g.getParameter(g.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL);
  if(!s||!c||!w.run||w.run!==w.pending||!gpu.includes('SwiftShader')||navigator.onLine)throw Error('renderer');
  const objects=new Map(),owners=new Map(),mats=new Map(),geos=new Map();
  const id=(m,x)=>{if(!m.has(x))m.set(x,m.size);return m.get(x)};
  const fields='object root family kind material geometry triangles calls flags count passed readySync';
  const out={gpu,fields,main:[],mirror:[],shadow:[],targets:{},totals:{},cameras:{},settings0:[devicePixelRatio,r.getPixelRatio()]};
  const flagNames=['instanced','transparent','cast','receive','dynamic','skin','lod','shader','basic','lambert','bank','opaqueDepth','layers0','unknownTransforms','nonleaf','customCallbacks','morph'];
  out.flagNames=flagNames;
  const queries=[],labels=[],roots=new Map();
  function label(o){
   let root=o,dy=false,lod=false;
   for(let a=o;a&&a!==s;a=a.parent){root=a;if(a.userData.dynamic)dy=true;if(a.isLOD)lod=true}
   let name=root.name||root.type;
   if(name.startsWith('mine-lanterns/'))name='mine-lanterns';
   if(name.startsWith('p0-59/return/'))name='p0-59/return';
   if(o.name.startsWith('p0-59/m02.forge.visual.'))name='p0-59/forge';
   if(name.startsWith('cc0/'))name='cc0';
   if(root.isLOD&&o.material?.name==='valley-floor')name='valley-floor';
   if(!owners.has(name))labels.push(name);
   return [id(objects,root),id(owners,name),dy,lod];
  }
  const proto=Object.getPrototypeOf(Object.getPrototypeOf(s));
  const world=s.matrixWorld.clone().identity();
  let phase='',q0;
  const main=r.render,sm=r.shadowMap.render,orig=r.renderBufferDirect;
  r.render=function(sc,cam,...args){
    if(sc!==s)return main.call(this,sc,cam,...args);
    if(!objects.size)s.traverse(o=>id(objects,o));
    phase=cam===c?'main':'mirror';
    try{return main.call(this,sc,cam,...args)}
    finally{out.cameras[phase]=[...cam.matrixWorld.elements,...cam.projectionMatrix.elements,cam.layers.mask];phase=''}
  };
  r.shadowMap.render=function(...a){const prev=phase;phase='shadow';try{return sm.apply(this,a)}finally{phase=prev}};
  r.renderBufferDirect=function(...a){
    if(!phase)return orig.apply(this,a);
    if(!out.targets[phase])out.targets[phase]=[...g.getParameter(g.VIEWPORT),g.getParameter(g.DEPTH_BITS),g.getParameter(g.SAMPLES)];
    const [cam,sc,geo,m,o]=a,[root,family,dy,lod]=label(o);
    const flags=[o.isInstancedMesh,m.transparent,o.castShadow,o.receiveShadow,dy,o.isSkinnedMesh,lod,m.isShaderMaterial,m.isMeshBasicMaterial,m.isMeshLambertMaterial,
      o.name.startsWith('p0-59/'),m.visible&&!m.transparent&&m.opacity===1&&m.depthWrite&&m.depthTest&&m.colorWrite&&!m.wireframe&&!m.alphaTest&&!m.alphaHash&&!m.displacementMap&&!m.polygonOffset&&m.depthFunc===3,
      o.layers.mask===1,!o.matrixWorld.equals(world),o.children.length,o.onBeforeRender!==proto.onBeforeRender||o.onAfterRender!==proto.onAfterRender,
      !!o.morphTargetInfluences||!!o.morphTexture||Object.keys(geo.morphAttributes||{}).length].reduce((n,x,i)=>n+(x?1<<i:0),0);
    const t=r.info.render,n=t.calls,tr=t.triangles;
    const q=g.createQuery();if(!q)throw Error('query allocation');
    g.beginQuery(g.ANY_SAMPLES_PASSED,q);
    let v;try{v=orig.apply(this,a)}finally{g.endQuery(g.ANY_SAMPLES_PASSED)}
    if(t.calls===n){g.deleteQuery(q);return v}
    const record=[id(objects,o),root,family,o.type,id(mats,m),id(geos,geo),t.triangles-tr,t.calls-n,flags,o.count??1,null,+g.getQueryParameter(q,g.QUERY_RESULT_AVAILABLE)];
    out[phase].push(record);queries.push([q,record]);
    return v;
  };
  try{
    await new Promise((ok,no)=>w.raw(()=>{try{const f=w.pending;w.pending=null;f(w.time+=100);ok()}catch(e){no(e)}}));
    out.readyAtFrameEnd=queries.filter(([q])=>g.getQueryParameter(q,g.QUERY_RESULT_AVAILABLE)).length;
    g.flush();
    for(let i=0;i<180&&queries.some(([q])=>!g.getQueryParameter(q,g.QUERY_RESULT_AVAILABLE));i++)await new Promise(w.raw);
    for(const [q,v] of queries){if(g.getQueryParameter(q,g.QUERY_RESULT_AVAILABLE))v[10]=+g.getQueryParameter(q,g.QUERY_RESULT);g.deleteQuery(q)}
    if(g.getError()||g.isContextLost())throw Error('GL status');
    const f=el.__p0Frames55().at(-1);
    out.trace=Object.fromEntries(['serial','draw','tri','steps','solverCalls','active','fallback','render'].map(k=>[k,f[k]]));
    out.nodes=objects.size;out.roots=s.children.length;out.labels=labels;
    out.eye=c.position.toArray();out.layer=document.querySelector('#en').textContent.split(' ')[0];
    for(const k of ['main','mirror','shadow'])out.totals[k]=[7,6,10,11].map(i=>out[k].reduce((n,a)=>n+a[i],0));
    out.missing=queries.filter(([,row])=>row[10]===null).length;
    return out;
  }finally{r.render=main;r.shadowMap.render=sm;r.renderBufferDirect=orig}
 });
 data.settings=settings;
 console.log('draws, triangles, sample hits, available synchronously',data.totals,'missing',data.missing,'ready by cb end',data.readyAtFrameEnd,'targets',data.targets);
}finally{await finish()}
save(join(out,'census.json'),{...data,entry:meta});
for(const [i,key] of [[0,'draw'],[1,'tri']])assert.equal(data.trace[key],Object.values(data.totals).reduce((n,a)=>n+a[i],0));
assert.equal(data.missing,0);
