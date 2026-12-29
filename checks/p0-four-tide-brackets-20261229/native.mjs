// Exact source, same Three r180, isolated visual callbacks. No game tick.
import {measure,tree} from './fixture.mjs';
import {readFileSync as read} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {resolve,join} from 'node:path';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const hash=b=>createHash('sha256').update(b).digest('hex');
const [base,survey,trial]=process.argv.slice(2).map(s=>resolve(s));
const result=await measure(base,survey,async({counts,T,plan,spec,moduleFrom,volume,mount,baseline,brackets,sleeves,chosen,cases,movement})=>{
  const code=join(trial,'coach'),proof=JSON.parse(read(join(trial,'proof.json')));
  const patch=hash(read(new URL('candidate.patch',import.meta.url)));
  assert.equal(proof.mode,'on');assert.equal(proof.patch,patch);assert.equal(tree(code).sum,proof.source);
  const raw=p=>read(join(code,'src/cartography',p+'.ts'),'utf8');
  const views=raw('rail-lift-view'),candidate=moduleFrom(raw('p0-tide-forms'));
  const compile=flag=>moduleFrom(views.replaceAll('import.meta.env.VITE_WS_PRIVATE_P0_TIDE_FORMS',JSON.stringify(flag)),
    {'./rail-volume':volume,'./p0-tide-forms':candidate}).mountRailLift;
  const on=compile('1'),off=compile('0'),label='__tideForms';
  const B=mount(on),root=B.structure,api=root[label],lod=root.children.find(o=>o.isLOD);
  assert(api?.active&&lod&&lod.levels.length===0);
  const [old,packed]=lod.children,rows=old.children.slice(),meshes=packed.children.slice();
  assert.equal(rows.length,172);assert.equal(meshes.length,2);
  assert.equal(baseline.structure.children.length,284);assert.deepEqual(B.entries,baseline.entries);
  for(const next of [mount(off),mount(on,undefined,{...spec,id:'other'}),mount(on,null)])assert(!next.structure[label]);
  let callbacks=0;
  for(const {state,result,readback,changes}of movement){
    assert.deepEqual(B.device.draw(state),result);assert.deepEqual(B.device.assembly(),readback);
    assert.deepEqual(B.changes.splice(0),changes);callbacks+=changes.length;
  }
  for(const [i,o]of rows.entries()){
    assert(o.matrixWorld.equals(chosen[i].matrixWorld));
    assert.equal(o.material.color.getHex(),chosen[i].material.color.getHex());
    assert(o.visible&&!o.castShadow&&!o.receiveShadow);
  }
  const report={base:counts.base,source:proof.source,patch,callbacks,contacts:counts.fixture.contacts,
    states:movement.length,colliderInputs:B.entries.length,version:T.REVISION};
  // Original object membership and full geometry. Check positions after local float32 baking.
  const frozen=[];
  let maxLocalM=0,maxWorldM=0,faceIndices=0,vertices=0,bytes=0;
  for(const [i,pieces]of [brackets,sleeves].entries()){
    const mesh=meshes[i],g=mesh.geometry,start=i===0?0:brackets.length;
    assert.equal(mesh.material,rows[start].material);assert(!mesh.castShadow&&!mesh.receiveShadow);
    assert.equal(g.attributes.position.count,24*pieces.length);
    assert.equal(g.index.count,36*pieces.length);
    for(const a of [...Object.values(g.attributes),g.index]){
      assert.equal(a.usage,T.StaticDrawUsage);assert.equal(a.version,0);
      frozen.push([a,hash(a.array)]);bytes+=a.array.byteLength;
    }
    for(const [a,o]of pieces.entries()){
      assert.equal(rows[start+a].material,mesh.material);
      const r=o.geometry;
      for(let j=0;j<36;j++){
        assert.equal(g.index.getX(36*a+j),24*a+r.index.getX(j));faceIndices++;
      }
      for(let j=0;j<24;j++){
        for(const [key,n]of [['uv',2],['normal',3]]){
          const s=r.attributes[key],t=g.attributes[key];
          for(let k=0;k<n;k++)assert(Object.is(t.array[n*(a*24+j)+k],s.array[n*j+k]));
        }
        const p=new T.Vector3().fromBufferAttribute(r.attributes.position,j),
          inRoot=p.clone().applyMatrix4(o.matrix),
          q=new T.Vector3().fromBufferAttribute(g.attributes.position,24*a+j);
        assert.deepEqual(inRoot.toArray().map(Math.fround),q.toArray());
        maxLocalM=Math.max(maxLocalM,inRoot.distanceTo(q));
        maxWorldM=Math.max(maxWorldM,p.applyMatrix4(o.matrixWorld).distanceTo(q.applyMatrix4(mesh.matrixWorld)));
        vertices++;
      }
    }
  }
  assert(maxWorldM<.00001);
  report.geometry={vertices,faceIndices,maxLocalM,maxWorldM,bytes};

  // The two inputs to Three's camera selection are PV and the world-space
  // eye. Recover the latter from inverse PV times the homogeneous eye.
  function recorded(pv){
    const cam=new T.PerspectiveCamera(),v=new T.Vector4(0,0,1,0).applyMatrix4(pv.clone().invert());
    cam.position.set(v.x/v.w,v.y/v.w,v.z/v.w);
    cam.updateMatrixWorld(true);
    cam.projectionMatrix.copy(pv).multiply(cam.matrixWorld);
    const check=cam.projectionMatrix.clone().multiply(cam.matrixWorldInverse);
    assert(Math.max(...check.elements.map((a,i)=>Math.abs(a-pv.elements[i])))<1e-8);
    return cam;
  }
  function frustum(c){return new T.Frustum().setFromProjectionMatrix(
    new T.Matrix4().multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse),c.coordinateSystem,c.reversedDepth)}
  function compare(cam,expected=null){
    baseline.scene.updateMatrixWorld();B.scene.updateMatrixWorld();
    const f=frustum(cam);
    const visible=o=>o.visible&&o.layers.test(cam.layers)&&o.material.visible&&(!o.frustumCulled||f.intersectsObject(o));
    const truth=chosen.map(visible);
    lod.update(cam);
    assert.notEqual(old.visible,packed.visible);
    if(expected!==null)assert.equal(packed.visible,expected);
    let out=rows.map(o=>old.visible&&visible(o));
    let calls=out.filter(Boolean).length;
    if(packed.visible){
      const draw=meshes.map(visible);
      out=rows.map((o,i)=>draw[+(i>=144)]);
      calls=draw.filter(Boolean).length;
    }
    assert.deepEqual(out,truth);
    const count=truth.filter(Boolean).length;
    assert.equal(count*12,packed.visible?meshes.reduce((s,o)=>s+o.geometry.index.count/3,0):calls*12);
    return {merged:packed.visible,count,calls};
  }
  const stock=cases.map(q=>({x:q.x,eye:q.eye,...compare(recorded(q.pv),q.full)}));
  for(const [i,q]of cases.entries())assert.equal(stock[i].count,q.visible.length);
  report.stock=stock;
  const bounds=new T.Box3();
  for(const o of chosen)bounds.expandByObject(o);
  const center=bounds.getCenter(new T.Vector3()),extent=bounds.getSize(new T.Vector3());
  function camera(i,d,yaw=0,high=0){
    const c=new T.PerspectiveCamera(56,478/237,.07,950);
    const dir=new T.Vector3(Math.cos(i*Math.PI/6),0,Math.sin(i*Math.PI/6));
    const look=center.clone().addScaledVector(new T.Vector3(0,1,0),high*extent.y);
    c.position.copy(look).addScaledVector(dir,d);c.lookAt(look);c.rotateY(yaw);c.updateMatrixWorld(true);
    return c;
  }
  report.probes=[];
  for(const [d,offset]of [[5,0],[110,0],[110,.78],[110,1.6]]){
    let full=0,partial=0,out=0,packedViews=0,total=0,calls=0,n=0;
    for(let i=0;i<12;i++)for(const h of [-.4,0,.4]){
      const a=compare(camera(i,d,offset,h));n++;
      if(a.count===172)full++;else if(a.count)partial++;else out++;
      if(a.merged)packedViews++;total+=a.count;calls+=a.calls;
    }
    report.probes.push({d,offset,n,full,partial,out,packedViews,total,calls});
  }
  assert(report.probes[0].partial>0&&report.probes[0].packedViews===0);
  assert(report.probes[1].packedViews>0&&report.probes[3].out>0);
  const home=recorded(cases[0].pv),edge=camera(0,5);
  for(const c of [home,edge,home,edge])compare(c,c===home);
  const changes=[];
  function changed(label,apply,revert){
    compare(home,true);
    const both=fn=>{fn(chosen[0],baseline.structure);fn(rows[0],root)};
    both(apply);compare(home,false);both(revert);compare(home,true);
    changes.push(label);
  }
  const original=chosen[0].position.clone();
  changed('rawPosition',o=>o.position.set(5000,5000,5000),o=>o.position.copy(original));
  changed('rawRotation',o=>{o.rotation.y=.1},o=>o.quaternion.identity());
  changed('hidden',o=>{o.visible=false},o=>{o.visible=true});
  changed('layer',o=>o.layers.set(2),o=>o.layers.set(0));
  changed('shadow',o=>{o.castShadow=true},o=>{o.castShadow=false});
  changed('callback',o=>{o.onBeforeRender=()=>{}},o=>{delete o.onBeforeRender});
  changed('opacity',o=>{o.material.transparent=true},o=>{o.material.transparent=false});
  changed('wireframe',o=>{o.material.wireframe=true},o=>{o.material.wireframe=false});
  const pos=root.position.clone();
  changed('root',(_,r)=>r.position.set(5000,5000,5000),(_,r)=>r.position.copy(pos));
  const materials=new Map(),geos=new Map();
  changed('newMaterial',o=>{materials.set(o,o.material);o.material=o.material.clone()},o=>{o.material=materials.get(o)});
  changed('newGeometry',o=>{geos.set(o,o.geometry);o.geometry=o.geometry.clone()},o=>{o.geometry=geos.get(o)});
  api.active=false;compare(home,false);api.active=true;compare(home,true);changes.push('runtimeOff');
  const o=rows[0],prev=chosen[0],pa=prev.parent,idx=pa.children.indexOf(prev);
  pa.remove(prev);old.remove(o);
  lod.update(home);assert(old.visible&&!packed.visible);
  pa.add(prev);pa.children.splice(idx,0,pa.children.pop());old.add(o);old.children.unshift(old.children.pop());
  compare(home,true);changes.push('removed');
  report.changes=changes;

  // Local pre-submit path. Matrix update, r180 frustum/layers and the actual opaque list.
  // No GL, uniform traffic, GPU waits or application frame rate.
  const {WebGLRenderList}=await import(pathToFileURL(join(code,'node_modules/three/src/renderers/webgl/WebGLRenderLists.js')));
  function stages(env,views){
    const list=new WebGLRenderList(),v=new T.Vector4();
    let f,cam,pv;
    function visit(o,order){
      if(!o.visible)return;
      if(o.layers.test(cam.layers)){
        if(o.isGroup)order=o.renderOrder;
        else if(o.isLOD&&o.autoUpdate)o.update(cam);
        else if(o.isMesh&&(!o.frustumCulled||f.intersectsObject(o))){
          const g=o.geometry,m=o.material;
          if(m.visible){
            v.copy(g.boundingSphere.center).applyMatrix4(o.matrixWorld).applyMatrix4(pv);
            list.push(o,g,m,order,v.z,null);
          }
        }
      }
      for(let i=0;i<o.children.length;i++)visit(o.children[i],order);
    }
    return ()=>{
      let count=0;
      for(const q of views){
        env.scene.updateMatrixWorld();
        f=q.f;cam=q.cam;pv=q.pv;
        list.init();visit(env.scene,0);list.finish();list.sort();
        count+=list.opaque.length;
      }
      return count;
    };
  }
  const cpu=()=>{const q=process.threadCpuUsage();return q.user+q.system};
  function bench(x){
    const views=cases.filter(q=>q.x===x).map(q=>({...q,cam:recorded(q.pv)}));
    const A=stages(baseline,views),B2=stages(B,views),a=A(),b=B2();
    assert.equal(a-b,x===0?340:0);
    const block=80,rows=[];
    function sample(fn,expected){
      const start=process.hrtime.bigint(),t=cpu();
      let sum=0;for(let j=0;j<block;j++)sum+=fn();
      const us=cpu()-t,ns=Number(process.hrtime.bigint()-start);
      assert.equal(sum,block*expected);return [us,ns];
    }
    for(let j=0;j<4;j++){sample(A,a);sample(B2,b)}
    for(let j=0;j<16;j++){
      const reverse=+(j%4===1||j%4===2);
      let lhs,rhs;
      if(reverse){rhs=sample(B2,b);lhs=sample(A,a)}
      else{lhs=sample(A,a);rhs=sample(B2,b)}
      rows.push([reverse,...lhs,...rhs]);
    }
    return {x,items:[a,b],block,rows};
  }
  if(process.argv.at(-1)!=='--no-timing'){
    const begin=new Date().toISOString();
    report.native={begin,unit:'two views per iteration. [Bfirst, A thread us, A wall ns, B thread us, B wall ns] per block',
      blocks:[bench(0),bench(115)],end:new Date().toISOString()};
  }
  assert(frozen.every(([a,h])=>a.version===0&&hash(a.array)===h));
  const oldCount=rows.length;
  rows[0].geometry.attributes.normal.needsUpdate=true;
  compare(home,false);changes.push('sourceVersion');
  let released=0;
  for(const o of meshes)o.geometry.addEventListener('dispose',()=>released++);
  api.dispose();api.dispose();
  assert(!root[label]&&root.children.length===284&&oldCount===172&&released===2);
  assert(rows.every(o=>o.parent===root&&o.visible)&&root.children.every((o,i)=>!i||root.children[i-1].id<o.id));
  assert.deepEqual(B.device.assembly(),baseline.device.assembly());
  report.released=released;
  return report;
});
console.log(JSON.stringify(result));
