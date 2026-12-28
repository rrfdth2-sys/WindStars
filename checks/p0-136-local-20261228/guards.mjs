// Exercise the actual opt-in batch entry, including unsupported geometry fallback.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
const root=resolve(process.argv[2]), req=createRequire(resolve(root,'package.json'));
const T=req('three'),es=req('esbuild');
async function load(path,on){
  const out=await es.build({entryPoints:[resolve(root,path)],bundle:true,platform:'node',format:'cjs',write:false,
    define:{'import.meta.env':JSON.stringify(on?{VITE_WS_PRIVATE_P0_BAKED136:'1'}:{})},
    plugins:[{name:'one-three',setup(b){b.onResolve({filter:/^three$/},()=>({path:'three',external:true}))}}]});
  const m={exports:{}};
  new Function('require','module','exports',out.outputFiles[0].text)(req,m,m.exports);
  return m.exports;
}
const compact=(await load('src/world/p0-baked136.ts',true)).indexBaked136;
const [{batch:base},{batch:opt}]=await Promise.all([false,true].map(on=>load('src/batch.ts',on)));
let comparisons=0,words=0,skips=0,planes=0,culls=0,draws=0,negative=0;
function stream(g){
  const index=g.index?.array;
  const data=['position','normal','color'].map(k=>{
    const a=g.attributes[k].array, raw=new Uint32Array(a.buffer,a.byteOffset,a.length);
    if(!index)return raw.slice();
    const out=new Uint32Array(index.length*3);
    for(let i=0;i<index.length;i++){
      assert(index[i]<a.length/3);const j=index[i]*3;
      out[3*i]=raw[j];out[3*i+1]=raw[j+1];out[3*i+2]=raw[j+2];
    }
    return out;
  });
  return data;
}
function compare(a,b){
  for(let j=0;j<a.length;j++){
    assert.deepEqual(a[j],b[j]);words+=a[j].length;
    for(const x of b[j])if(x===0x80000000)negative++;
  }
  comparisons++;
}
function synth(n,distinct){
  const g=new T.BufferGeometry();
  for(const [k,t] of [['position',1],['normal',2],['color',3]]){
    const values=new Float32Array(n*3);
    for(let i=0;i<n;i++){
      const j=i%distinct;
      values[i*3]=t===1?j:t/4;
      values[i*3+1]=j%2===0?-0:0;
      values[i*3+2]=(j%71)/71;
    }
    g.setAttribute(k,new T.BufferAttribute(values,3));
  }
  return g;
}
const tests=[];
for(const n of [3,257,65535,65536,81111]){
  const g=synth(3*n,n),a=stream(g);
  assert(compact(g));assert.equal(g.attributes.position.count,n);
  assert.equal(g.index.array.BYTES_PER_ELEMENT,n<=65535?2:4);
  compare(a,stream(g));tests.push([n,g.index.array.BYTES_PER_ELEMENT]);
}
{
  const g=synth(36,1);
  g.attributes.position.array[1]=0;
  g.attributes.normal.array[4]=0;
  g.attributes.color.array[7]=0;
  g.attributes.normal.array[9]=Math.fround(0.50000006);
  g.attributes.color.array[12]=Math.fround(0.75000006);
  const a=stream(g);assert(compact(g));
  assert.equal(g.attributes.position.count,6);compare(a,stream(g));
}
const reject=(g)=>{
  const attributes={...g.attributes},index=g.index;
  assert.equal(compact(g),false);
  assert.equal(g.index,index);
  for(const k of Object.keys(attributes))assert.equal(g.attributes[k],attributes[k]);
  skips++;
};
for(const mutate of [
  g=>g.setIndex([0,1,2]),g=>g.addGroup(0,3,0),g=>g.setDrawRange(3,6),
  g=>g.deleteAttribute('color'),g=>g.setAttribute('uv',new T.BufferAttribute(new Float32Array(36*2),2)),
  g=>g.morphAttributes.position=[g.attributes.position],g=>g.attributes.normal.normalized=true,
  g=>g.attributes.color.setUsage(T.DynamicDrawUsage),g=>g.attributes.position.gpuType=T.IntType,
  g=>g.setAttribute('normal',new T.BufferAttribute(new Uint16Array(108),3)),
  g=>g.setAttribute('position',new T.BufferAttribute(new Float32Array(108),2)),
  g=>g.setAttribute('color',new T.BufferAttribute(new Float32Array(99),3)),
  g=>g.setAttribute('normal',new T.InterleavedBufferAttribute(new T.InterleavedBuffer(new Float32Array(144),4),3,0)),
]){const g=synth(36,3);mutate(g);reject(g)}
reject(synth(36,36));reject(synth(35,3));reject(synth(0,1));reject(synth(262146,3));
{
  // Deliberately collide: per-component normal and color XORs cancel.
  const g=synth(300,1);
  for(let i=0;i<300;i++)g.attributes.normal.array[3*i]=g.attributes.color.array[3*i]=i%50;
  reject(g);
}
function assemble(batch){
  const scene=new T.Scene(),reserved=[];
  for(let j=-3;j<=3;j++){
    const parent=new T.Group();parent.position.set(j*48+5,0,6);
    scene.add(parent);
    for(let i=0;i<8;i++){
      const geo=i%2?new T.BoxGeometry(1,2,1):new T.SphereGeometry(1,16,12).toNonIndexed();
      const m=new T.Mesh(geo,new T.MeshStandardMaterial({color:i%3?0x506070:0x708060}));
      m.position.set(i,Math.sin(i),i*.5);m.rotation.y=i/8;m.scale.x=i%3?-1.2:2;
      parent.add(m);
    }
  }
  for(const t of ['lod','dynamic','transparent','vertex','instances','single']){
    const mat=new T.MeshStandardMaterial({transparent:t==='transparent',vertexColors:t==='vertex'});
    const parent=t==='lod'?new T.LOD():new T.Group();
    parent.userData.dynamic=t==='dynamic';
    const geo=new T.BoxGeometry();
    const o=t==='instances'?new T.InstancedMesh(geo,mat,2):new T.Mesh(geo,mat);
    if(t==='single')o.position.z=400;
    parent.add(o);scene.add(parent);reserved.push([o,parent,geo,mat]);
  }
  batch(scene);scene.updateMatrixWorld(true);
  for(const [o,p,g,m] of reserved){assert(o.parent===p&&o.geometry===g&&o.material===m)}
  return scene.children.filter(x=>x.isMesh);
}
const a=assemble(base),b=assemble(opt);
assert.equal(a.length,7);assert.equal(a.length,b.length);
for(let i=0;i<a.length;i++){
  const x=a[i],y=b[i];
  assert(!x.geometry.index&&y.geometry.index);
  assert(y.castShadow&&y.receiveShadow&&y.frustumCulled);
  assert(x.material.type===y.material.type&&y.material.vertexColors&&y.material.side===T.DoubleSide);
  compare(stream(x.geometry),stream(y.geometry));
  for(const g of [x.geometry,y.geometry]){g.computeBoundingBox();g.computeBoundingSphere()}
  assert(x.geometry.boundingBox.equals(y.geometry.boundingBox));
  assert(x.geometry.boundingSphere.equals(y.geometry.boundingSphere));
}
const p=new T.PerspectiveCamera(68,2,.08,360),light=new T.OrthographicCamera(-45,45,45,-45,.1,460);
const f=new T.Frustum(),pv=new T.Matrix4();
for(let i=0;i<24;i++){
  for(const camera of [p,p.clone(),light]){
    const pos=i%4===0?0:i*14-147;
    camera.position.set(pos,camera===p?3+i*2:camera===light?140:-12,i%2?70:-70);
    camera.lookAt(pos,0,0);camera.updateMatrixWorld();
    f.setFromProjectionMatrix(pv.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    for(let j=0;j<a.length;j++){
      const visible=f.intersectsObject(a[j]);assert.equal(visible,f.intersectsObject(b[j]));planes++;
      if(visible)draws++;else culls++;
    }
  }
}
assert(draws&&culls&&negative);
console.log(JSON.stringify({revision:T.REVISION,tests,comparisons,words,negative,skips,cells:a.length,
  preserved:6,frustumTests:planes,submitted:draws,culled:culls},null,2));
