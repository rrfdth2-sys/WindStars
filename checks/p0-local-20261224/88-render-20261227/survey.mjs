// Unpatched 69 only. Separate sampled stacks and instrumented native frame.
import assert from 'node:assert/strict';
import {join} from 'node:path';
import {readFileSync as read} from 'node:fs';
import {deflateSync} from 'node:zlib';
import {boot,menu,save,sha} from './app.mjs';
const [base,out]=process.argv.slice(2);
const {ctx,page,meta,finish}=await boot(base,out,()=>{
  const t=window.__THREE_DEVTOOLS__=new EventTarget(),w=window.__ws88={};
  t.addEventListener('observe',e=>{const r=e.detail;if(r.isWebGLRenderer&&r.domElement.id==='world')w.r=r});
});
try {
 meta.settings=await page.evaluate(menu);
 const tick=n=>page.evaluate(async n=>{for(let i=0;i<n;i++)await new Promise(requestAnimationFrame);
   return document.getElementById('world').__p0Frames55().at(-1).serial},n);
 const cdp=await ctx.newCDPSession(page);
 await cdp.send('Profiler.enable');
 await cdp.send('Profiler.setSamplingInterval',{interval:350});
 await cdp.send('Profiler.start');
 const first=await tick(1),last=await tick(4);
 const {profile:p}=await cdp.send('Profiler.stop');
 await cdp.send('Profiler.disable');await cdp.detach();
 // Only sampled call sites from our bundle, no URLs, host paths, script source or saves.
 const ids=new Map(p.nodes.map(n=>[n.id,n])),parents=new Map();
 for(const n of p.nodes)for(const id of n.children||[])parents.set(id,n.id);
 const frames=new Map(),stacks=new Map();
 const pathKey=id=>{
  const a=ids.get(id).callFrame;
  return [a.url.match(/\/assets\/([\w.-]+\.js)$/)?.[1]||'-',a.lineNumber,a.columnNumber,
    a.url.includes('/assets/')?a.functionName.slice(0,48):'other'];
 };
 const cache=new Map();
 for(const id of p.samples){
   if(!cache.has(id)){
     const stack=[];
     for(let i=id;i;i=parents.get(i)){
       const k=pathKey(i);if(k[0]==='-')continue;
       const hash=JSON.stringify(k);if(!frames.has(hash))frames.set(hash,frames.size);
       stack.push(frames.get(hash));
     }
     cache.set(id,stack.reverse().join(','));
   }
   const k=cache.get(id);stacks.set(k,1+(stacks.get(k)||0));
 }
 const profile={samples:p.samples.length,intervalUS:350,first,last,frames:[...frames.keys()].map(k=>JSON.parse(k)),stacks:[...stacks]};
 save(join(out,'stacks.json'),profile);
 console.log('profile',first,last,p.samples.length,stacks.size);
 const census=await page.evaluate(async()=>{
   const r=window.__ws88.r,e=r.domElement,g=r.getContext(),ext=g.getExtension('WEBGL_debug_renderer_info');
   const T=await import(document.querySelector('link[rel=modulepreload][href*="three-"]').href);
   const proto=T.O.prototype,fr=T.ap.prototype;
   if(!proto.updateMatrixWorld||!fr.intersectsObject)throw Error('Three r180');
   const next=()=>new Promise(requestAnimationFrame);
   let w,c,reflect;
   const render=r.render;
   r.render=function(s,k,...rest){
    if(k.isPerspectiveCamera){if(r.getRenderTarget())reflect=k;else {w=s;c=k}}
    return render.call(this,s,k,...rest);
   };
   try{await next();await next()}finally{r.render=render}
   if(!w||!reflect||!c)throw Error('views');
   const gl=ext?g.getParameter(ext.UNMASKED_RENDERER_WEBGL):'unknown';
   const undo=[],hook=(o,k,f)=>{
    const desc=Object.getOwnPropertyDescriptor(o,k),base=o[k];
    o[k]=function(...a){return f.call(this,base,a)};
    undo.push(()=>{if(desc)Object.defineProperty(o,k,desc);else delete o[k]});
   };
   function role(o){
    if(/^m02([.-]|$)/i.test(o.name))return 'm02';
    if(o.name.startsWith('p0-59/'))return 'pool59';
    if(o.name.startsWith('cc0/'))return 'cc0';
    if(o.isLOD)return 'LOD';
    if(o.name.startsWith('cable-'))return 'cable';
    if(o.name.startsWith('mine-lanterns'))return 'lamps';
    if(o.name.startsWith('cw-')||o.name.startsWith('creekwind/'))return 'village';
    if(o.isSprite)return 'sprite';
    if(o.name)return 'named-'+o.type;
    if(o.userData.dynamic)return 'dynamic-'+o.type;
    return o.type;
   }
   const rows=[],owners=new WeakMap(),rootIds=new WeakMap(),byOwner={},stats={},cells=new Map(),membership=new WeakMap();
   const slot=()=>({tests:0,rejected:0,draw:0,tri:0,sprites:0,spriteReject:0,broad:0,saved:0,unsafe:0,eligible:0,eligibleDraw:0,shadowless:0,world:0});
   const make=()=>({mirror:slot(),main:slot(),shadow:slot()});
   for(const role of ['ordinary','m02','other'])stats[role]=make();
   let serial=0,unknown=0;
   const members=[];
   function add(o){
     const ix=++serial;
     let id;
     if(o.parent===w){
       id=rows.length;rows.push({id,role:role(o),size:0,cas:0,plain:0,classes:{},calls:make(),xyz:o.position.toArray().map(n=>+n.toFixed(1))});
     }else id=rootIds.get(o.parent);
     const row=rows[id];
     if(row){
       row.size++;row.cas+=+o.castShadow;row.classes[o.type]=(row.classes[o.type]||0)+1;
       rootIds.set(o,id);owners.set(o,row.role==='m02'?'m02':'ordinary');
     }else owners.set(o,'ordinary');
     const a=owners.get(o);
     if(a!=='ordinary'||!o.isMesh||o.isInstancedMesh||o.isSkinnedMesh||o.isBatchedMesh||o.boundingSphere!==undefined||
       !o.frustumCulled||o.morphTargetInfluences||!o.geometry?.boundingSphere)return;
     const b=o.geometry.boundingSphere.clone().applyMatrix4(o.matrixWorld),v=b.center,d=b.radius;
     if(!Number.isFinite(v.x+v.y+v.z+d)||d<=0||d>45)return;
     const key=Math.floor(v.x/32)+','+Math.floor(v.z/32);
     if(!cells.has(key))cells.set(key,{key,lo:[Infinity,Infinity,Infinity],hi:[-Infinity,-Infinity,-Infinity],n:0,mask:{}});
     const box=cells.get(key);
     box.n++;if(row)row.plain++;
     v.toArray().forEach((x,i)=>{box.lo[i]=Math.min(box.lo[i],x-d);box.hi[i]=Math.max(box.hi[i],x+d)});
     membership.set(o,box);
     members.push([ix,id,key,+o.castShadow,+o.visible,+!!o.children.length]);
   }
   let lane='',pair=0;const callSites={};
   const site=(tag,o)=>{
     if(!callSites[tag]&&owners.get(o)==='ordinary'&&o.isMesh&&!o.isInstancedMesh)
       callSites[tag]=(new Error()).stack.split('\n').flatMap(x=>{const m=x.match(/\/assets\/([\w.-]+\.js):(\d+):(\d+)/);return m?[[m[1],+m[2]-1,+m[3]-1]]:[]});
   };
   const each=(o,fn)=>{
     const a=owners.get(o)??'other';fn(stats[a][lane]);const row=rows[rootIds.get(o)];if(row)fn(row.calls[lane]);
   };
   const init=()=>{
     w.traverse(add);
     for(const b of cells.values())b.mask={};
   };
   const bits=new Map();
   hook(r,'render',function(base,a){
     if(a[0]!==w||!a[1]?.isPerspectiveCamera||pair>=2)return base.apply(this,a);
     lane=r.getRenderTarget()?'mirror':'main';pair++;
     try{return base.apply(this,a)}finally{lane=''}
   });
   hook(w,'updateMatrixWorld',function(base,a){
     const ans=base.apply(this,a);
     if(lane==='mirror')init();
     if(lane)w.traverse(o=>{each(o,z=>z.world++);if(lane==='mirror')bits.set(o,[o.matrixWorld.clone(),o.parent,o.instanceMatrix?.version]);else{
       const prior=bits.get(o);if(!prior||prior[1]!==o.parent)unknown++;
       else{if(!prior[0].equals(o.matrixWorld))delta.world++;if(prior[2]!==o.instanceMatrix?.version)delta.instances++}
     }});
     return ans;
   });
   const delta={world:0,instances:0};
   hook(r.shadowMap,'render',function(base,a){const prev=lane;if(lane)lane='shadow';try{return base.apply(this,a)}finally{lane=prev}});
   hook(fr,'intersectsObject',function(base,a){
     const ok=base.apply(this,a),o=a[0];if(!lane)return ok;
     site('frustum-'+lane,o);const b=membership.get(o);
     let broad=false,out=false;
     if(b&&b.n>=4){
       const key=lane;
       if(!Object.hasOwn(b.mask,key)){
         broad=true;b.mask[key]=this.planes.some(p=>{
          const n=p.normal;
          return n.x*(n.x<0?b.lo[0]:b.hi[0])+n.y*(n.y<0?b.lo[1]:b.hi[1])+n.z*(n.z<0?b.lo[2]:b.hi[2])+p.constant<-.0001;
         });
       }out=b.mask[key];
     }
     each(o,z=>{
       z.tests++;z.rejected+=+!ok;
       if(b&&b.n>=4){z.eligible++;z.broad+=+broad;z.saved+=+out;z.unsafe+=+(out&&ok)}
     });
     return ok;
   });
   hook(fr,'intersectsSprite',function(base,a){
     const ok=base.apply(this,a);if(lane)each(a[0],z=>{z.sprites++;z.spriteReject+=+!ok});return ok;
   });
   hook(r,'renderBufferDirect',function(base,a){
     if(!lane)return base.apply(this,a);
     const o=a[4];site('submit-'+lane,o);
     const n=r.info.render.calls,t=r.info.render.triangles;
     try{return base.apply(this,a)}finally{
       const dn=r.info.render.calls-n,dt=r.info.render.triangles-t;
       each(o,z=>{z.draw+=dn;z.tri+=dt;if(membership.has(o)){z.eligibleDraw+=dn;if(!o.castShadow)z.shadowless+=dn}});
     }
   });
   try{await next();if(!pair)await next()}finally{while(undo.length)undo.pop()()}
   const native=e.__p0Frames55().at(-1),a=e.c03ReadOnly,p=e.__p0SealedRead();
   if(pair!==2||!native?.pins||native.fallback||p.active!==106)throw Error('unexpected scene');
   const sizes={};for(const row of rows){
     const z=sizes[row.role]??={n:0,max:0,nodes:0,cas:0,plain:0,draw:0,tri:0,tests:0,saved:0,eligibleDraw:0,shadowless:0};
     z.n++;z.max=Math.max(z.max,row.size);z.nodes+=row.size;z.cas+=row.cas;z.plain+=row.plain;
     for(const k in row.calls)for(const v of ['draw','tri','tests','saved','eligibleDraw','shadowless'])z[v]+=row.calls[k][v];
   }
   const prop=()=>({geometries:r.info.memory.geometries,textures:r.info.memory.textures,programs:r.info.programs.length});
   return {gl,world:serial,roots:rows.length,delta,unknown,callSites,stats,sizes,mem:prop(),q:document.getElementById('quality').selectedIndex,
    view:[e.width,e.height],eye:c.position.toArray(),actor:a.p,steps:p.steps,active:p.active,colliders:a.colliders,bodies:a.bodies,
    serial:native.serial,draw:native.draw,tri:native.tri,oldSave:localStorage.getItem('windstars.save.2')!==null,
    cells:[...cells.values()].map(b=>[b.key,b.n,+!!b.mask.main,+!!b.mask.mirror,+!!b.mask.shadow]),members,
    top:rows.filter(x=>x.role!=='m02'&&x.size>=12).sort((a,b)=>b.size-a.size).slice(0,32)};
 });
 const {members,top,...outcome}=census;
 save(join(out,'census.private.json'),{members,top});
 console.log('census',JSON.stringify(outcome.stats),outcome.world,outcome.draw,outcome.tri);
 for(const key of ['draw','tri'])assert.equal(Object.values(census.stats).flatMap(a=>Object.values(a)).reduce((n,z)=>n+z[key],0),census[key],key);
 assert.equal(census.world,14663);assert.equal(census.unknown,0);
 assert.equal(census.q,1);assert.deepEqual(census.view,[1280,720]);assert(!census.oldSave);
 const sets=members.map(([i,id,key,cast,vis,parent])=>[i,id,+cast,+vis,+parent,key]);
 const summary=await finish();
 save(join(out,'census.json'),{meta:summary,...outcome,memberDigest:sha(JSON.stringify(sets)),
   membership:deflateSync(JSON.stringify(sets)).toString('base64')});
} finally {await ctx.close().catch(()=>{})}
