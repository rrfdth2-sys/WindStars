// Node diagnostic. No WebGL draws or FPS. Retain exact Three r180 projectObject,
// WebGLRenderList and P0-59 selectors; a geometry lookup replaces GPU updates.
import {readFileSync as read} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {join,resolve} from 'node:path';
import {createRequire} from 'node:module';
import {replay,loadTS} from './owner.mjs';
const sha=b=>createHash('sha256').update(b).digest('hex');
const [base,survey,on]=process.argv.slice(2).map(p=>resolve(p));
const {record,T,scene,groups,chosen,shots,code}=await replay(base,survey);
const main='src/world/p0-four-main.ts',path='src/world/p0-return59.ts';
const moduleHash=sha(read(join(on,main)));
assert.equal(moduleHash,'e1afc7e3eef2406ff6b1b76a1ad6f8d7e99b932f1036960f8916fae20fea0b51');
assert.equal(sha(read(join(on,path))),sha(read(join(code,path))));
const {mainOwner}=loadTS(on,main);
const {returnBatches59}=loadTS(code,path);
const native=join(code,'node_modules/three/src/renderers');
const renderer=read(join(native,'WebGLRenderer.js'),'utf8');
const {WebGLRenderLists}=await import(pathToFileURL(join(native,'webgl/WebGLRenderLists.js')));
const start=renderer.indexOf('function projectObject( object,'),end=renderer.indexOf('function renderScene(',start);
assert(start>0&&end>start);
const projectSource=renderer.slice(start,end).trimEnd();
const calls=renderer.split('projectObject( scene, camera, 0, _this.sortObjects );')[1];
assert(calls.indexOf('currentRenderList.finish();')<calls.indexOf('shadowMap.render('));
const lists=new WebGLRenderLists(),list=lists.get(scene,0);
const f=new T.Frustum(),pv=new T.Matrix4(),objects={update:o=>o.geometry};
const project=new Function('_projScreenMatrix','_frustum','_vector4','objects','currentRenderList',
  projectSource+'\nreturn projectObject;')(pv,f,new T.Vector4(),objects,list);
const c=new T.PerspectiveCamera(56,478/237,.07,950),target={};
c.layers.enable(1);c.updateMatrixWorld(true);
const mock={renderLists:lists,sortObjects:true,xr:{enabled:false},getRenderTarget:()=>null,
  shadowMap:{autoUpdate:true,type:T.PCFSoftShadowMap}};
// Exercise the actual coverage helper with one constructed intact r180 tile.
// This is a permission fixture only. All four projection matrices come from stock.
function surface(){
  const contents=read(join(on,'src/world/p0-terrain59.ts'),'utf8');
  const subset=contents.slice(contents.indexOf('const identity ='),contents.indexOf('// Adapted from P0-02'))
    .replaceAll('import.meta.env.VITE_WS_PRIVATE_P0_FOUR_MAIN','"1"');
  assert(subset.includes('function ground('));
  const ts=createRequire(join(on,'package.json'))('typescript');
  const ground=new Function('T',ts.transpileModule(subset,{compilerOptions:{target:ts.ScriptTarget.ES2022}}).outputText+'\nreturn ground;')(T);
  const sc=new T.Scene(),lod=new T.LOD(),m=new T.MeshLambertMaterial(),a=[],near=[],far=[];
  m.name='valley-floor';
  for(let z=0;z<=52;z++)for(let x=0;x<=52;x++)a.push(x-52,0,z);
  for(let z=0;z<52;z++)for(let x=0;x<52;x++){
    const i=53*z+x;near.push(i,i+53,i+1,i+53,i+54,i+1);
  }
  for(let z=0;z<52;z+=4)for(let x=0;x<52;x+=4){
    const i=53*z+x;
    if(x&&z&&x<48&&z<48)far.push(i,i+212,i+4,i+4,i+212,i+216);
    else{
      const corners=[i,i+4,i+216,i+212,i];
      for(let k=0;k<4;k++){
        const n=[!z,x===48,z===48,!x][k]?4:1;
        const d=(corners[k+1]-corners[k])/n;
        for(let j=0;j<n;j++)far.push(i+108,corners[k]+(j+1)*d,corners[k]+j*d);
      }
    }
  }
  const atr=new T.Float32BufferAttribute(a,3);
  for(const ar of [near,far]){
    const g=new T.BufferGeometry().setAttribute('position',atr).setIndex(ar);
    lod.addLevel(new T.Mesh(g,m),ar===near?0:100);
  }
  sc.add(lod);sc.updateMatrixWorld(true);const tile=ground(sc);assert(tile);
  const d=new T.PerspectiveCamera();d.position.set(-26,8,26);d.updateMatrixWorld(true);
  assert(tile.ready(d)&&tile.ordinary(d));
  d.position.x=-4;assert(!tile.ordinary(d));
  d.position.set(-26,.25,26);assert(!tile.ordinary(d));
  d.position.y=-10;assert(!tile.ordinary(d));
  const idx=lod.levels[0].object.geometry.index;
  const original=idx.array[0];idx.array[0]=idx.array[1];assert(!ground(sc));
  idx.array[0]=original;idx.needsUpdate=true;assert(!tile.ready(d));
  const fresh=ground(sc);assert(fresh.ready(d));return fresh.ordinary;
}
const regular=surface();c.position.set(-26,8,26);c.updateMatrixWorld(true);

const layout=[...scene.children];
// Only the original 35 bodies are reconstructed. Nine inert named slots
// stand in for excluded roots. Those stand-ins are never benchmarked.
const stub=()=>{const g=new T.Group();g.name='m02.return-heavy-sample';return g};
for(const g of layout)scene.remove(g);
for(let i=0;i<7;i++)scene.add(stub());
scene.add(...layout,stub(),stub());
const batches=returnBatches59(scene);
scene.updateMatrixWorld(true);
const subjects=chosen.map(i=>scene.children[i]),originalFinish=list.finish;
assert.equal(subjects.reduce((a,b)=>a+b.children.length,0),4026);
const all=subjects.flatMap(r=>r.children),original=all.map(o=>o.geometry);
const marker='__fourMainOwner',load=()=>mainOwner(mock,scene,c);
async function wait(api){
  for(let i=0;i<200&&!api.ready&&!api.dead;i++)await new Promise(resolve=>setTimeout(resolve,1));
  assert(api.ready||api.dead);return api;
}
function pose(s){
  pv.copy(s.pv);f.setFromProjectionMatrix(pv);
}
function init(s,eye=0){
  const masked=[];
  for(const b of batches)b.select(f,pv,eye,masked);
  return ()=>{
    for(const o of masked)o.visible=true;
    for(const b of batches)b.lanes[eye].pool.visible=false;
  };
}
const next=()=>new Promise(resolve=>setImmediate(resolve));
const result={moduleHash,threeProject:sha(projectSource),tools:'Node '+process.version+' / Three '+T.REVISION,
  stock:record.base,actualWeb:false,realFrames:0,units:'microseconds except fields ending Ms, Bytes and counts'};
assert(global.gc);
await crypto.subtle.digest('SHA-256',new Uint8Array(1));
await next();global.gc();
const initial=process.memoryUsage().heapUsed;
let api=load();assert(api);
assert(!api.ready);await wait(api);assert(api.ready);
global.gc();
result.cache={setupMs:+api.setupMs.toFixed(3),readyMs:+api.readyMs.toFixed(3),
  heapDeltaBytes:process.memoryUsage().heapUsed-initial,boxes:24,boxCoordinatesBytes:24*6*8,
  perViewLeafRechecks:0,observerRegistrations:24*3+4026*2+48};
const queue=()=>[...list.opaque,...list.transmissive,...list.transparent].map(a=>[a.object.id,a.material.id,a.geometry.id,a.z]);
const select=()=>{api.permit(true);api.select(f,c,regular)};
function render(selected){
  if(selected)select();
  list.init();
  for(const root of subjects)project(root,c,0,true);
  list.finish();
  if(selected)api.end();
}
function matches(s){
  pose(s);
  const release=init(s);
  const was=all.map(m=>m.visible);
  render(false);const a=queue();
  select();assert.equal(api.groups,s.stat.groupsOut);assert.equal(api.leaves,s.stat.leavesOut);
  const off=subjects.filter(r=>!r.visible);
  assert.equal(off.length,s.stat.groupsOut);
  for(const g of off)for(const o of g.children)assert(!f.intersectsObject(o));
  list.init();
  for(const root of subjects)project(root,c,0,true);
  list.finish();assert.equal(list.finish,originalFinish);assert(subjects.every(o=>o.visible));
  assert.deepEqual(was,all.map(m=>m.visible));
  const b=queue();assert.deepEqual(a,b);api.end();
  assert.equal(a.length,s.stat.submitted);
  release();
  return [s.x,off.length,s.stat.leavesOut,a.length];
}
result.poses=shots.map(matches);
// Verify all cameras with the real Three sphere predicate. The mirror always bypasses.
let tests=0,maskedCount=0,kept=0,mirrorUnchanged=0,missed=0,rootScopes=0;
function checkView(view){
  api.permit(true);api.select(view,c,regular);
  const hidden=subjects.filter(q=>!q.visible);
  for(const root of subjects){
    for(const mesh of root.children){
      const hit=view.intersectsObject(mesh);tests++;
      if(!root.visible){maskedCount++;if(hit)missed++}
      if(hit)kept++;
    }
  }
  assert.equal(hidden.length,api.groups);
  list.init();list.finish();
  assert.equal(list.finish,originalFinish);assert(subjects.every(o=>o.visible));
  api.end();rootScopes++;
}
for(const s of shots){
  pose(s);checkView(f);
  const mirror=c.clone();const reflected=new T.Frustum().setFromProjectionMatrix(new T.Matrix4().fromArray(s.mirror));
  api.permit(true);api.select(reflected,mirror,regular);
  assert(!api.groups&&subjects.every(o=>o.visible));api.end();mirrorUnchanged++;
}
const synthetic=new T.PerspectiveCamera(56,478/237,.07,950);
for(const group of subjects){
  const sphere=new T.Box3().setFromObject(group).getBoundingSphere(new T.Sphere());
  for(let i=0;i<6;i++){
    const z=Math.max(1,sphere.radius*1.7);
    synthetic.position.copy(sphere.center).add(new T.Vector3(0,0,z));
    synthetic.lookAt(sphere.center);
    synthetic.rotateY([0,.47,.95,1.5,2.6,-2.2][i]);
    synthetic.updateMatrixWorld(true);
    f.setFromProjectionMatrix(pv.multiplyMatrices(synthetic.projectionMatrix,synthetic.matrixWorldInverse));
    checkView(f);
  }
}
assert.equal(missed,0);
result.views={tests,maskedCount,kept,missed,rootScopes,fromStock:4,additional:144,mirrorUnchanged};
pose(shots[0]);
const bad=[];
function bypass(name,fn,revert){
  api.permit(true);fn();assert(subjects.every(o=>o.visible));
  assert.equal(list.finish,originalFinish);api.end();revert?.();bad.push(name);
}
bypass('permission',()=>{api.permit(false);api.select(f,c,regular)});
bypass('off',()=>{api.active=false;select()},()=>api.active=true);
bypass('target',()=>{mock.getRenderTarget=()=>target;select()},()=>mock.getRenderTarget=()=>null);
bypass('mirror',()=>api.select(f,c.clone(),regular));
bypass('map',()=>api.select(f,new T.OrthographicCamera(),regular));
bypass('xr',()=>{mock.xr.enabled=true;select()},()=>mock.xr.enabled=false);
bypass('shadow',()=>{mock.shadowMap.autoUpdate=false;select()},()=>mock.shadowMap.autoUpdate=true);
bypass('vsm',()=>{mock.shadowMap.type=T.VSMShadowMap;select()},()=>mock.shadowMap.type=T.PCFSoftShadowMap);
bypass('sort',()=>{mock.sortObjects=false;select()},()=>mock.sortObjects=true);
bypass('override',()=>{scene.overrideMaterial=new T.MeshBasicMaterial();select()},()=>scene.overrideMaterial=null);
bypass('parent',()=>{new T.Group().add(c);select()},()=>c.removeFromParent());
bypass('layers',()=>{c.layers.disable(1);select()},()=>c.layers.enable(1));
bypass('shaftMargin',()=>{c.position.x=-6;select()},()=>c.position.x=-26);
bypass('lowerLayer',()=>{c.position.y=-6;select()},()=>c.position.y=8);
bypass('zoom',()=>{c.zoom=2;select()},()=>c.zoom=1);
bypass('tilt',()=>{c.rotation.x=.8;select()},()=>c.rotation.x=0);
bypass('roll',()=>{c.rotation.z=.3;select()},()=>c.rotation.z=0);
bypass('crop',()=>{c.setViewOffset(478,237,1,0,477,237);select()},()=>c.clearViewOffset());
bypass('nan',()=>{const q=f.clone();q.planes[0].constant=NaN;api.select(q,c,regular)});
bypass('badPlane',()=>{const q=f.clone();q.planes[3].normal.multiplyScalar(2);api.select(q,c,regular)});
bypass('sceneTransform',()=>{scene.matrixWorld.makeTranslation(1,0,0);select()},()=>scene.matrixWorld.identity());
select();assert.equal(api.leaves,4026);api.end(); // aborted project
assert.equal(list.finish,originalFinish);assert(subjects.every(o=>o.visible));bad.push('abort');
subjects[0].visible=false;
select();assert.equal(api.groups,23);list.finish();api.end();assert(!subjects[0].visible);
subjects[0].visible=true;bad.push('preHidden');
const hook=()=>{assert(subjects.every(o=>o.visible));throw Error('test finish')};
list.finish=hook;select();assert.throws(()=>list.finish(),/test finish/);api.end();
assert.equal(list.finish,hook);list.finish=originalFinish;bad.push('throwAfterRestore');
const other=groups.find(g=>!subjects.includes(g));
const unrelated=new T.Group();other.add(unrelated);other.remove(unrelated);assert(api.ready);bad.push('separateOwner');
// Keep stock sides and the index hot before measurements. Each row is
// a balanced, adjacent A/B pair. No runtime shadow/depth passes or WebGL.
function combined(enabled,s){
  scene.updateMatrixWorld();
  const restore=init(s);
  if(enabled)select();
  list.init();
  project(scene,c,0,true);
  list.finish();
  list.sort();
  if(enabled)api.end();
  restore();
}
for(const s of shots){
  pose(s);combined(false,s);const a=queue();combined(true,s);
  assert.deepEqual(a,queue());
}
const clock=process.hrtime.bigint,ticks=()=>{const v=process.threadCpuUsage();return v.user+v.system};
function timed(fn,b,count,s){
  const start=clock(),u=ticks();
  for(let i=0;i<count;i++)fn(b,s);
  const cpu=ticks()-u,wall=Number(clock()-start);
  return [cpu,wall];
}
const repetitions=5,rounds=24;
function run(fn){
  const rows=[];
  for(const s of shots){
    pose(s);const undo=fn===render?init(s):null;
    for(let i=0;i<24;i++){fn(false,s);fn(true,s)}
    for(let i=0;i<rounds;i++){
      const rev=i%4===1||i%4===2;
      const first=timed(fn,rev,repetitions,s),second=timed(fn,!rev,repetitions,s);
      const [a,b]=rev?[second,first]:[first,second];
      rows.push([s.x,+rev,...a,...b]);
      assert.equal(list.finish,originalFinish);
      assert(subjects.every(q=>q.visible)&&api.ready);
    }
    undo?.();
  }
  return rows;
}
const stats=x=>{
  const v=[...x].sort((a,b)=>a-b),n=v.length;
  return [v[n/2-1]/2+v[n/2]/2,v[Math.ceil(n*.95)-1],x.reduce((a,b)=>a+b)];
};
function summary(rows){
  const set=rs=>{
    const x=i=>rs.map(r=>r[i]/repetitions),a=x(2),b=x(4);
    const delta=a.map((t,j)=>b[j]-t);
    return {pairs:rs.length,faster:delta.filter(v=>v<0).length,
      cpuA:stats(a),cpuB:stats(b),cpuDelta:stats(delta),
      wallA:stats(x(3).map(v=>v/1000)),wallB:stats(x(5).map(v=>v/1000))};
  };
  return {all:set(rows),byView:shots.map(s=>[s.x,set(rows.filter(r=>r[0]===s.x))])};
}
function measure(fn){
  const rows=run(fn);return {rows,stats:summary(rows)};
}
result.sample={repetitions,rounds,fields:['view','Bfirst','totalCPUusA','wallNsA','totalCPUusB','wallNsB'],
  summary:['median','nearest-rank P95','sum of normalized block means']};
if(process.argv.includes('--resolution')){
  // Requested time resolution exceeds the virtual host's short CPU ticks.
  // Equal number of alternating blocks, longer inner counts for cheap paths.
  const rows=[];
  for(const s of shots){
    pose(s);const undo=init(s);
    const na=s.stat.leavesOut?128:320,nb=s.stat.leavesOut?4096:320;
    for(let i=0;i<24;i++){render(false,s);render(true,s)}
    assert.equal(api.leaves,s.stat.leavesOut);
    for(let j=0;j<8;j++){
      const rev=j%4===1||j%4===2;
      const u=timed(render,rev,rev?nb:na,s),v=timed(render,!rev,rev?na:nb,s);
      const [a,b]=rev?[v,u]:[u,v];
      assert.equal(list.finish,originalFinish);assert(subjects.every(o=>o.visible)&&api.ready);
      rows.push([s.x,+rev,na,nb,...a,...b]);
    }
    undo();
  }
  api.dispose();
  console.log(JSON.stringify({moduleHash,threeProject:result.threeProject,mode:'projection only, long blocks',
    fields:['view','Bfirst','nA','nB','totalCPUusA','wallNsA','totalCPUusB','wallNsB'],rows}));
}else{
if(!process.argv.includes('--guards-only')){
  result.project=measure(render);
  result.combined=measure(combined);
}
// Read-only matrix attribution. No matrix flag, propagation or dirty state is changed.
function matrixProbe(){
  const refs=new Set(shots[0].lists.flatMap((g,i)=>chosen.includes(i)?g.map(v=>v[0]):[]));
  const observations=[];
  for(const s of shots){
    const q=JSON.parse(read(join(survey,'sample'+s.x+'.json')));
    const row=[s.x];
    for(const eye of ['main','mirror','mainShadow']){
      const visits=q[eye].updates,n=visits.filter(i=>refs.has(i)).length;
      assert.equal(n,eye==='mainShadow'?0:4026);row.push(n,visits.length);
    }
    observations.push(row);
  }
  const unit=new T.Matrix4(),tracked=new Set(all.map(o=>o.matrix)),globalSet=new Set(all.map(o=>o.matrixWorld));
  const originalCompose=T.Matrix4.prototype.compose,multiply=T.Matrix4.prototype.multiplyMatrices;
  let composed=0,multiplied=0;
  T.Matrix4.prototype.compose=function(...args){if(tracked.has(this))composed++;return originalCompose.apply(this,args)};
  T.Matrix4.prototype.multiplyMatrices=function(...args){if(globalSet.has(this))multiplied++;return multiply.apply(this,args)};
  try{scene.updateMatrixWorld();scene.updateMatrixWorld()}finally{
    T.Matrix4.prototype.compose=originalCompose;T.Matrix4.prototype.multiplyMatrices=multiply;
  }
  assert.equal(composed,8052);assert.equal(multiplied,8052);
  assert(all.every(o=>o.matrix.equals(unit)&&o.matrixWorld.equals(unit)));
  const sample=roots=>{
    const run=()=>{for(const r of roots)r.updateMatrixWorld(true)};
    for(let i=0;i<24;i++)run();
    return Array.from({length:24},()=>timed(run,false,5));
  };
  return {observations,composed,multiplied,same:all.length,block:5,
    times24:sample(subjects),times35:sample(groups)};
}
if(!process.argv.includes('--guards-only'))result.matrix=matrixProbe();
// Run the exact source gate in memory. A simulated new writer must fail.
// The three changed readers do not alter the source tree on disk.
function pinProbe(){
  const plugin=read(join(on,'tools/m04-69.mjs'),'utf8');
  const guard=plugin.slice(plugin.indexOf('const owner=env.'),plugin.indexOf('if(env.VITE_WS_PRIVATE_P0_RAIL_127'));
  assert(guard.includes('review static owner writes'));
  const check=new Function('env','pins','active','read','hash','digest','readdirSync','assert',guard);
  const env={...JSON.parse(read(join(on,'../flags.json'))),WS_U01_RETURN_COLD:record.archive};
  const fs=createRequire(join(code,'package.json'))('node:fs');
  function run(file,mutation){
    let total=0;const a={};
    check(env,{cold:record.archive},a,n=>{
      total++;const bytes=read(join(on,n));
      return n===file?Buffer.concat([bytes,Buffer.from(mutation)]):bytes;
    },sha,o=>sha(JSON.stringify(o)),(dir,options)=>fs.readdirSync(join(on,dir),options),assert);
    assert.equal(a.VITE_WS_PRIVATE_P0_FOUR_MAIN,"1");return total;
  }
  const total=run();
  for(const [file,v]of [['src/cartography/m02-return-shared-mesh.ts','\nmesh.position.x+=1;\n'],
    ['src/world/p0-return59.ts','\nmesh.frustumCulled=false;\n'],
    ['src/main.ts','\nmesh.geometry.computeBoundingSphere();\n']])
    assert.throws(()=>run(file,v),/review static owner writes/);
  return {total,changedRejected:3};
}
result.sourcePin=pinProbe();
pose(shots[0]);
const mutations=[];
const first=subjects[0],leaf=first.children[0];
async function swap(){
  api.dispose();assert(!mock[marker]);api=await wait(load());assert(api.ready);
}
async function change(label,alter,undo){
  alter();
  assert(api.dead&&!api.ready);select();assert(!api.groups&&subjects.every(o=>o.visible));
  api.end();assert.equal(list.finish,originalFinish);undo?.();mutations.push(label);await swap();
}
const added=new T.Group();
await change('rootAdd',()=>first.add(added),()=>first.remove(added));
await change('rootRemove',()=>first.removeFromParent(),()=>{scene.add(first);scene.children.splice(scene.children.indexOf(first),1);scene.children.splice(7,0,first)});
await change('leafRemove',()=>first.remove(leaf),()=>{first.add(leaf);first.children.unshift(first.children.pop())});
await change('leafAddChild',()=>leaf.add(added),()=>leaf.remove(added));
await change('disposeGeometry',()=>leaf.geometry.dispose());
await change('disposeMaterial',()=>leaf.material.dispose());
await change('rootWorld',()=>{first.matrixWorld.makeTranslation(2,0,0);select()},()=>first.matrixWorld.identity());
await change('midScopeInvalidation',()=>{select();assert(!first.visible);api.invalidate()});
const point=new T.Vector3(0,0,.95).applyMatrix4(pv.clone().invert());
const moved=()=>{leaf.position.copy(point).sub(leaf.geometry.boundingSphere.center);
  leaf.updateMatrixWorld(true);assert(f.intersectsObject(leaf))};
const back=()=>{leaf.position.set(0,0,0);leaf.updateMatrixWorld(true)};
await change('explicitTransform',()=>{api.invalidate();moved()},back);
const sphere=leaf.geometry.boundingSphere,copy=sphere.clone();
await change('explicitBounds',()=>{api.invalidate();sphere.center.copy(point);assert(f.intersectsObject(leaf))},()=>sphere.copy(copy));
await change('explicitGeometry',()=>{api.invalidate();leaf.geometry=new T.BoxGeometry()},()=>leaf.geometry=original[0]);
await change('explicitMaterial',()=>{api.invalidate();leaf.material.transparent=true},()=>leaf.material.transparent=false);
await change('explicitFrustum',()=>{api.invalidate();leaf.frustumCulled=false},()=>leaf.frustumCulled=true);
await change('explicitShadow',()=>{api.invalidate();leaf.castShadow=true},()=>leaf.castShadow=false);
await change('explicitCallback',()=>{api.invalidate();leaf.onBeforeRender=()=>{}},()=>delete leaf.onBeforeRender);
api.dispose();
const tag=leaf.name;leaf.name+='-test';const wrong=await wait(load());
assert(!wrong.ready&&wrong.dead);wrong.dispose();leaf.name=tag;mutations.push('wrongMember');
const cancelled=load();cancelled.invalidate();await next();
assert(cancelled.dead&&!cancelled.ready);cancelled.dispose();mutations.push('asyncAbort');
leaf.position.x=1;assert(!load());leaf.position.x=0;mutations.push('preexistingTransform');
leaf.castShadow=true;assert(!load());leaf.castShadow=false;mutations.push('preexistingCaster');
api=await wait(load());
// Deliberately break the sealed owner's rules on this in-memory clone only.
// Direct Vector3 writes do not dispatch structural events. Keep this negative
// control visible; it limits this result to the fingerprinted, trusted source.
pose(shots[0]);moved();select();
const directBypass={eventReceived:api.dead,visibleBySphere:f.intersectsObject(leaf),rootMasked:!first.visible};
api.end();back();api.dispose();
assert(subjects.every(o=>o.visible)&&!mock[marker]&&list.finish===originalFinish);
result.controls={bypass:bad,mutations,directBypass,coverage:['intact','edge','near','below','brokenIndices','dirtyIndex']};
console.log(JSON.stringify(result));
}
