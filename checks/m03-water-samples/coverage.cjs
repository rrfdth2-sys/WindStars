// Bounded probe of the real station boxes only. Never samples or exports game artwork.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),cp=require('node:child_process');
const dir=__dirname,priv=path.join(dir,'private'),host=path.join(priv,'host');
const sha=b=>require('node:crypto').createHash('sha256').update(b).digest('hex');
const read=f=>fs.readFileSync(f,'utf8'),json=f=>JSON.parse(read(f));
const original=read(path.join(host,'tests/m03-water-native-v3.mjs'));
const native=json(path.join(priv,'native.json')),rev=require('./revision.json');
assert.equal(sha(original),native.script);
for(const [f,h]of Object.entries(rev.patch.after))assert.equal(sha(read(path.join(host,f))),h);
const start=original.indexOf('      const sample=omit[0]'),stop=original.indexOf('    }finally{phys.world.free()}');
assert(start>0&&stop>start);
const src=original.slice(0,start)+`
      const geom=omit[0].geometry;
      const batch=boxes.filter(o=>o.geometry===geom&&o.material?.isMeshLambertMaterial&&o.material.visible&&!o.material.wireframe);
      assert(omit.every(m=>batch.includes(m)));
      assert(geom.index.count===36&&geom.attributes.position.count===24);
      assert(geom.drawRange.start===0&&geom.drawRange.count>=36);
      const views=[];
      function record(label){
        const projection=eye.projectionMatrix,m=new T.Matrix4();
        const frustum=new T.Frustum().setFromProjectionMatrix(m.multiplyMatrices(projection,eye.matrixWorldInverse));
        const hidden=new Set(omit);
        const eligible=batch.filter(o=>o.visible&&o.layers.test(eye.layers)&&(!o.frustumCulled||frustum.intersectsObject(o)));
        const calls=eligible.map(o=>[hidden.has(o),m.multiplyMatrices(eye.matrixWorldInverse,o.matrixWorld).toArray().map(Math.fround)]);
        const audit=auditProjection(eye,omit,view.toArray());
        assert.equal(calls.filter(c=>c[0]).length,audit.inView);
        views.push({label,projection:projection.toArray().map(Math.fround),audit,calls});
      }
      record('front');const rot=eye.quaternion.clone();eye.rotateY(Math.PI);check();record('turn');
      eye.quaternion.copy(rot);check();record('back');
      eye.position.set(-65,32,-171);eye.lookAt(-65,30,-195);check();record('near');
      return {views,position:[...geom.attributes.position.array],index:[...geom.index.array],batch:batch.length,fov:camera.fov};
`+original.slice(stop);
const tmp=path.join(host,'tests/m03-water-coverage.mjs');
if(!fs.existsSync(tmp))fs.writeFileSync(tmp,src,{flag:'wx'});
assert.equal(read(tmp),src);
const env={...process.env,M03_INPUTS:path.resolve('inputs'),M03_RAPIER:path.resolve('node_modules/@dimforge/rapier3d-compat/rapier.es.js'),
  M03_BEFORE:path.join(dir,'before.json'),GOMAXPROCS:'1',UV_THREADPOOL_SIZE:'1',LIBGL_ALWAYS_SOFTWARE:'1',EGL_PLATFORM:'surfaceless',LP_NUM_THREADS:'1',MESA_SHADER_CACHE_DISABLE:'true'};
function run(bin,args,input){
 const r=cp.spawnSync(bin,args,{cwd:host,env,encoding:'utf8',maxBuffer:8388608,input});
 if(r.error)throw r.error;
 assert.equal(r.status,0,r.stderr?.slice(-750));return JSON.parse(r.stdout.trim().split('\n').at(-1));
}
const mesh=run(process.execPath,[tmp]).profile,raw=JSON.stringify(mesh);
assert.equal(mesh.fov,56);assert.deepEqual(mesh.views[0].calls,mesh.views[2].calls);
const py=path.join(dir,'coverage.py'),gl=run('python3',['-B',py],raw);
for(const [i,n] of ['first','turn','back','close'].entries()){
 const k=mesh.views[i];assert.deepEqual(k.audit,native.profile[n]);
 const view=gl.views[i];assert.equal(view.original.calls,k.calls.length);
 assert.equal(view.rejected.calls,k.audit.inView);assert.equal(view.original.calls-view.filtered.calls,k.audit.inView);
 assert.equal(view.rejected.pixels,0);assert.equal(view.changed,0);
 assert.equal(view.original.hash,view.filtered.hash);
}
assert(gl.views[0].original.pixels>0&&gl.views[3].original.pixels>0);
assert.equal(gl.views[0].original.hash,gl.views[2].original.hash);
const value={status:'PASS',base:rev.base,patch:rev.patch.sha256,native:sha(read(path.join(priv,'native.json'))),script:sha(src),rendererScript:sha(read(py)),input:sha(raw),
 scope:'Real isolated transfer meshes only. Fixed 56-degree mirror, single-sample coverage with constant color, no cull face or depth rejection. No game material, lighting, shadow, complete frame or timing claim.',
 batch:mesh.batch,fov:mesh.fov,gl};
fs.writeFileSync(path.join(dir,'coverage.json'),JSON.stringify(value,null,2)+'\n',{flag:'wx'});
console.log('PASS',gl.renderer,gl.views.map(v=>[v.label,v.original.calls,v.filtered.calls,v.original.pixels,v.rejected.pixels,v.changed]));
