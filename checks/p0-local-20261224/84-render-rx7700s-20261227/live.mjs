// Observe same-frame equivalence without suppressing the original screen traversal.
// Count only. No performance claim may be based on this heavily instrumented run.
export async function paired(){
 const a=window.__ws84,r=a.r,c=r.domElement,gl=r.getContext(),next=()=>new Promise(requestAnimationFrame);
 const T=await import(document.querySelector('link[rel=modulepreload][href*="three-"]').href);
 let world;
 const capture=r.render;
 r.render=function(s,k,...rest){if(!r.getRenderTarget()&&k.isPerspectiveCamera)world=s;return capture.call(this,s,k,...rest)};
 try{await next();await next()}finally{r.render=capture}
 const nodes=[],groups=new WeakMap(),undo=[],tagged=/^m02([.-]|$)/i;
 world.traverse(o=>{nodes.push(o);groups.set(o,o===world?0:o.parent===world?Number(tagged.test(o.name)):groups.get(o.parent))});
 const skies=nodes.filter(o=>o.parent===world&&o.isMesh&&o.geometry?.parameters?.radius===740&&o.renderOrder===-10);
 if(skies.length!==1)throw Error('sky identity');const sky=skies[0],skyId=nodes.indexOf(sky);
 const prior=nodes.map(o=>o.matrixWorld.clone()),bind=nodes.map(o=>o.isSkinnedMesh?o.bindMatrixInverse.clone():null);
 const parents=nodes.map(o=>o.parent),versions=[],expected=sky.matrixWorld.clone();
 const tracked=new WeakSet(),cells=new Map(),cellOf=new WeakMap(),epoch=new WeakMap();
 let pairSerial=0;
 // 32 m XZ bucket encloses each eligible mesh's world-space bounding sphere, not just its centre.
 // Measured only, without changing layers, visibility, rendering or the native frustum result.
 function consider(o){
  if(!o.isMesh||o.isSkinnedMesh||o.isInstancedMesh||o.isBatchedMesh||!o.frustumCulled||o.morphTargetInfluences||o.boundingSphere!==undefined)return;
  const s=o.geometry?.boundingSphere;
  if(!s||!Number.isFinite(s.radius)||s.radius<=0)return;
  const p=s.center.clone().applyMatrix4(o.matrixWorld),radius=s.radius*o.matrixWorld.getMaxScaleOnAxis();
  if(!Number.isFinite(p.x+p.y+p.z+radius)||radius>45)return;
  const key=group(o)+'/'+Math.floor(p.x/32)+'/'+Math.floor(p.z/32);
  let b=cells.get(key);
  if(!b){b={n:0,lo:[Infinity,Infinity,Infinity],hi:[-Infinity,-Infinity,-Infinity],cache:new Map()};cells.set(key,b)}
  b.n++;let i=0;for(const x of [p.x,p.y,p.z]){b.lo[i]=Math.min(b.lo[i],x-radius);b.hi[i]=Math.max(b.hi[i],x+radius);i++}
  epoch.set(o,pairSerial);cellOf.set(o,b);
 }
 function testBounds(fr,o,actual,z){
  if(epoch.get(o)!==pairSerial)return;
  const box=cellOf.get(o);if(box.n<4)return;
  z.eligible++;
  let saved=box.cache.get(lane);
  if(!saved||saved.fr!==fr){
    const outside=fr.planes.some(({normal:n,constant:d})=>{
     let v=d,i=0;
     for(const x of [n.x,n.y,n.z]){v+=x*(x<0?box.lo[i]:box.hi[i]);i++}
     return v < -0.0001;
    });
    saved={fr,outside};box.cache.set(lane,saved);z.broad++;
  }
  if(saved.outside){z.outside++;if(actual)z.unsafe++}
 }
 let run=null,f=null,pass=null,lane='',materialEvent=null;
 const patch=(obj,k,fn)=>{
   const original=obj[k],prop=Object.getOwnPropertyDescriptor(obj,k);
   obj[k]=function(...args){return fn.call(this,original,args)};
   undo.push(()=>{if(prop)Object.defineProperty(obj,k,prop);else delete obj[k]});
 };
 function counters(){return {test:0,reject:0,direct:0,draw:0,tri:0,key:0,version:0,space:0,shape:0,other:0,instances:0,repeat:0,eligible:0,broad:0,outside:0,unsafe:0}}
 function laneMap(){return [counters(),counters(),counters()]}
 const group=o=>groups.get(o)??2;
 patch(r.info,'reset',function(fn,args){
  if(run){f={serial:run.origin+run.rows.length+1,mirror:laneMap(),screen:laneMap(),shadow:laneMap(),topology:0,versions:0,same:0,changed:0,unexplained:0,skyExact:0,binds:0,bindDiff:0,matchedViews:0,updates:0,churn:0,nonM02Cells:0,m02Cells:0,linked:0};
    run.rows.push(f)}
  return fn.apply(this,args);
 });
 patch(r,'render',function(fn,args){
   if(!f||args[0]!==world||!args[1].isPerspectiveCamera)return fn.apply(this,args);
   lane=r.getRenderTarget()?'mirror':'screen';pass=lane;
   if(sky.position.equals(args[1].position))f.matchedViews++;
   if(lane==='screen'){
    f.p=c.c03ReadOnly.p;f.view=[...args[1].position.toArray(),...args[1].quaternion.toArray(),args[1].fov];
    expected.compose(sky.position,sky.quaternion,sky.scale).premultiply(world.matrixWorld);
   }
   try{return fn.apply(this,args)}finally{lane='';pass=null}
 });
 patch(world,'updateMatrixWorld',function(fn,args){
   const result=fn.apply(this,args);if(!pass||!f)return result;
   f.updates++;let j=0;
   if(pass==='mirror'){cells.clear();pairSerial++}
   world.traverse(o=>{
     const i=j++;
     const v=o.instanceMatrix?.version??0;
     if(pass==='mirror'){
      if(o!==nodes[i]||o.parent!==parents[i])f.churn++;
      groups.set(o,o===world?0:o.parent===world?Number(tagged.test(o.name)):groups.get(o.parent));
      nodes[i]=o;parents[i]=o.parent;
      if(!prior[i])prior[i]=o.matrixWorld.clone();else prior[i].copy(o.matrixWorld);
      versions[i]=v;
      if(o.isSkinnedMesh)bind[i]=o.bindMatrixInverse.clone();else bind[i]=null;
      consider(o);
     }else{
      if(o!==nodes[i]||o.parent!==parents[i]){f.topology++;return}
      if(o.matrixWorld.equals(prior[i]))f.same++;else f.changed++;
      if(o===sky){if(expected.equals(o.matrixWorld))f.skyExact++;else f.unexplained++}
      else if(!prior[i].equals(o.matrixWorld))f.unexplained++;
      if(bind[i]){f.binds++;if(!bind[i].equals(o.bindMatrixInverse))f.bindDiff++}
      if(versions[i]!==v)f.versions++;
     }
   });
   if(pass==='mirror'){
    f.churn+=Math.max(0,nodes.length-j);
    nodes.length=j;f.members=j;
    for(const [k,b] of cells)if(b.n>=4){if(k[0]==='0')f.nonM02Cells++;else if(k[0]==='1')f.m02Cells++}
   }else f.topology+=Math.abs(j-nodes.length);
   return result;
 });
 patch(r.shadowMap,'render',function(fn,args){
  const old=lane;if(pass)lane='shadow';try{return fn.apply(this,args)}finally{lane=old}
 });
 patch(T.ap.prototype,'intersectsObject',function(fn,args){
   const value=fn.apply(this,args);
   if(f&&lane){const z=f[lane][group(args[0])];z.test++;if(!value)z.reject++;testBounds(this,args[0],value,z)}
   return value;
 });
 patch(gl,'linkProgram',function(fn,args){if(f)f.linked++;return fn.apply(this,args)});
 function noteKey(mat){
  if(tracked.has(mat))return;tracked.add(mat);
  patch(mat,'customProgramCacheKey',function(fn,args){
   if(materialEvent&&materialEvent.mat===this)materialEvent.n++;
   return fn.apply(this,args);
  });
 }
 patch(r,'renderBufferDirect',function(fn,args){
   if(!f||!lane)return fn.apply(this,args);
   const obj=args[4],mat=args[3],g=group(obj),z=f[lane][g];
   z.direct++;if(obj.isInstancedMesh)z.instances++;
   const old=materialEvent;noteKey(mat);
   const p=r.properties.get(mat),version=p.__version!==mat.version;
   const space=p.outputColorSpace!==(r.getRenderTarget()?'srgb-linear':r.outputColorSpace);
   const shape=(p.instancing!==!!obj.isInstancedMesh||p.skinning!==!!obj.isSkinnedMesh||
      (obj.isInstancedMesh&&p.instancingColor!==(obj.instanceColor!==null)));
   const before=r.info.render.calls,tri=r.info.render.triangles;
   materialEvent={mat,n:0};
   try{return fn.apply(this,args)}finally{
    z.draw+=r.info.render.calls-before;z.tri+=r.info.render.triangles-tri;
    if(materialEvent.n){z.key++;z.repeat+=materialEvent.n-1;
      if(version)z.version++;else if(space)z.space++;else if(shape)z.shape++;else z.other++;
    }
    materialEvent=old;
   }
 });
 a.start=async function(){await next();run={origin:c.__p0Frames55().at(-1).serial,rows:[]}};
 a.finish=async function(){
   const out=run;run=null;f=null;
   const native=c.__p0Frames55(out.origin);
   if(out.rows.length!==native.length)throw Error('count mismatch');
   out.rows.forEach((v,i)=>{
    const n=native[i];
    if(v.serial!==n.serial||!n.pins||n.fallback||n.active!==106||v.updates!==2)throw Error('frame boundary');
    v.draw=n.draw;v.tri=n.tri;v.moves=n.cameraMoves;v.steps=n.ownerSteps;
   });return out;
 };
 a.restore=()=>{while(undo.length)undo.pop()()};
 return {skyId,radius:sky.geometry.parameters.radius,children:sky.children.length,order:sky.renderOrder,skyAuto:sky.matrixAutoUpdate,worldAuto:world.matrixWorldAutoUpdate,
   nodes:nodes.length,m02:nodes.filter(o=>group(o)===1).length,other:nodes.filter(o=>group(o)===0).length};
}
