// Count actual WebGL submissions by pass and by original owner. No mutation of scene or materials.
import {boot,menu,save} from './app.mjs';
import {prepare} from './tap.mjs';
import {join} from 'node:path';
import {mkdirSync} from 'node:fs';
import assert from 'node:assert/strict';
const [bundle,out]=process.argv.slice(2);
process.umask(0o077);
mkdirSync(out);
const {page,meta,finish}=await boot(bundle,join(out,'test'),prepare);
let row;
try{
 const settings=await page.evaluate(menu,{q:1,hour:10.35});
 row=await page.evaluate(async()=>{
  const w=window.__ws91,{r,scene:s,camera:c}=w,g=r.getContext(),el=r.domElement;
  const backend=g.getParameter(g.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL);
  if(!w.run||w.run!==w.pending||!s||!c||!backend.includes('SwiftShader'))throw Error('unexpected renderer');
  const registry=new Map(),meta=[],names=[],geometry=new Map(),material=new Map();
  const token=(obj,dict)=>{if(!dict.has(obj))dict.set(obj,dict.size);return dict.get(obj)};
  s.traverse(o=>registry.set(o,registry.size));
  const lampRoots=[],draws={main:[],mirror:[],shadow:[]};
  for(const [o,k] of registry){
    if(o.name.startsWith('mine-lanterns/'))lampRoots.push([k,o.name,registry.get(o.parent),o.children.length]);
    if(!(o.isMesh||o.isSprite||o.isLine||o.isPoints))continue;
    let a=o,dynamic=0,lod=false;
    for(;;){
      if(a.userData.dynamic)dynamic=registry.get(a);
      if(a.isLOD)lod=true;
      if(!a.parent||a.parent===s)break;
      a=a.parent;
    }
    const name=a.name||a.type;
    const family=/^m02[.-]/i.test(name)?'m02':name.split('/')[0];
    const m=o.material,b=o.geometry;
    const dims=b?.attributes.position?.count;
    const item=[k,registry.get(a),family,dynamic,+lod,+!!o.isInstancedMesh,token(b,geometry),token(m,material),m.type||'multi',m.color?.getHexString(),b?.type,dims,+(!!m.transparent),+o.castShadow,+o.receiveShadow,o.layers.mask,o.renderOrder,+(!!m.map),o.count??1,+(!!o.instanceColor)];
    if(family!=='m02'&&!/^p0-59/.test(name))meta.push(item);
  }
  let phase='';
  const raw=r.render,shadow=r.shadowMap.render,draw=r.renderBufferDirect;
  r.render=function(scene,cam,...args){phase=scene===s?r.getRenderTarget()?'mirror':'main':'';try{return raw.call(this,scene,cam,...args)}finally{phase=''}};
  r.shadowMap.render=function(...args){const old=phase;phase='shadow';try{return shadow.apply(this,args)}finally{phase=old}};
  r.renderBufferDirect=function(...args){
    const t=r.info.render,ct=t.calls,tri=t.triangles;
    const v=draw.apply(this,args);
    if(phase&&t.calls!==ct)draws[phase].push([registry.get(args[4])??-1,t.calls-ct,t.triangles-tri]);
    return v;
  };
  await new Promise((ok,no)=>w.raw(()=>{try{const f=w.pending;w.pending=null;f(w.time+=100);ok()}catch(e){no(e)}}));
  const f=el.__p0Frames55().at(-1),lampData=[],probes=[];
  for(const [o,k] of registry){
    if(o.parent?.name.startsWith('mine-lanterns/')){
      const b=o.boundingSphere;lampData.push([k,...b.center.toArray(),b.radius]);
    }
  }
  const sum=(a,i)=>a.reduce((s,x)=>s+x[i],0);
  for(const [key,lane] of Object.entries(draws)){
    const table=new Map(meta.map(v=>[v[0],v]));
    const buckets=new Map();
    for(const [k,n] of lane){
      const a=table.get(k);if(!a)continue;
      const q=[...a.slice(2,8),...a.slice(12,18),a[19]].join('/');
      const o=buckets.get(q)??{ref:a,draw:0};o.draw+=n;buckets.set(q,o);
    }
    probes.push({key,draw:sum(lane,1),tri:sum(lane,2),leading:[...buckets.values()].sort((a,b)=>b.draw-a.draw).slice(0,18)});
  }
  return {backend,nodes:registry.size,roots:s.children.length,clock:document.querySelector('#hour').textContent,eye:c.position.toArray(),
    q:document.querySelector('#quality').selectedIndex,serial:f.serial,draw:f.draw,tri:f.tri,active:f.active,layer:document.querySelector('#en').textContent.split(' ')[0],
    lampRoots,lampData,draws,fields:'index root family dynamicOwner lod instanced geometry material type hex geometryType vertices transparent cast receive mask order map count color',meta,probes};
 });
 row.settings=settings;
 assert.equal(row.draw,row.probes.reduce((s,p)=>s+p.draw,0));
 assert.equal(row.tri,row.probes.reduce((s,p)=>s+p.tri,0));
 console.log('actual',row.draw,row.tri,row.nodes,row.lampRoots.length);
}finally{await finish()}
save(join(out,'survey.json'),{...row,entry:meta});
