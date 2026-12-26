// R8's real visual tile emitter and the explicitly opted-in Forge adapter.
// Compare Float32 instance order, materials, sphere, geometry and pin shapes.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync as read } from 'node:fs';
import { createRequire } from 'node:module';
import { join, dirname, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
const root=resolve(process.argv[2]), req=createRequire(join(root,'package.json'));
const {createServer}=await import(pathToFileURL(join(dirname(req.resolve('vite/package.json')),'dist/node/index.js')));
const T=await import(pathToFileURL(join(dirname(req.resolve('three')),'three.module.js')));
const es=join(dirname(req.resolve('@dimforge/rapier3d-compat')),'rapier.es.js');
const v=await createServer({root,mode:'production',configFile:false,envFile:false,logLevel:'error',
  resolve:{alias:{'@dimforge/rapier3d-compat':es}},define:{'import.meta.env.VITE_WS_PRIVATE_FORGE_VISUAL_TILES':'"1"'},
  server:{middlewareMode:true,watch:null,hmr:false},optimizeDeps:{noDiscovery:true,include:[]}});
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const id='m02.forge.recovered.closed-survey',batches=['west-trunk','northwest-arc'].map(k=>
  JSON.parse(read(join(root,'studio/examples/m02/bluedepth-'+k+'.candidate.json'))));
try{
  // Use the same Vite module instance for Rapier descriptors and world.
  const {default:R}=await v.ssrLoadModule(es);await R.init();assert.equal(R.version(),'0.17.3');
  const original=await v.ssrLoadModule('/studio/forge/m02-underground-batch.ts');
  const candidate=await v.ssrLoadModule('/studio/forge/p0-playable-forge.ts');
  function analyze(mount,opt){
    const scene=new T.Scene(),world=new R.World({x:0,y:-9.81,z:0});
    try{
      const data=mount(id,batches,{world},scene,opt), rows=[];
      assert.equal(scene.children.length,1);assert.equal(scene.children[0].name,id);
      scene.updateMatrixWorld(true);
      scene.traverse(m=>{
        if(!m.isMesh)return;
        assert(m.isInstancedMesh&&m.name.startsWith('m02.forge.visual.'));
        const a=m.instanceMatrix.array;assert(a instanceof Float32Array&&a.length===16*m.count&&a.every(Number.isFinite));
        rows.push([m.name,m.count,m.material.type,m.material.color.getHex(),m.material.side,m.castShadow,m.receiveShadow,
          m.visible,m.frustumCulled,m.geometry.type,m.geometry.parameters,m.matrixWorld.elements,
          m.boundingSphere.center.toArray(),m.boundingSphere.radius,sha(new Uint8Array(a.buffer,a.byteOffset,a.byteLength))]);
      });
      const parts=rows.reduce((n,r)=>n+r[1],0);
      assert.equal(parts,52211);assert.equal(new Set(rows.map(r=>r[0])).size,rows.length);
      const buffers=data.buffers.map(h=>{
        const c=world.getCollider(h);assert(c.isValid()&&c.isEnabled()&&!c.isSensor()&&!c.parent());
        return [c.shapeType(),c.translation(),c.rotation(),c.halfExtents(),c.collisionGroups(),c.solverGroups()];
      });
      assert.equal(buffers.length,2);
      return {colliders:world.colliders.len(),parts,tiles:rows.length,tileDigest:sha(JSON.stringify(rows)),
        pins:buffers.length,pinDigest:sha(JSON.stringify(buffers)),lengthM:data.line.routes.main.lengthM};
    }finally{world.free()}
  }
  const before=analyze(original.installUndergroundChain),off=analyze(candidate.installUndergroundChainOptIn,false);
  const after=analyze(candidate.installUndergroundChainOptIn,true);
  console.log(JSON.stringify({scope:'R8 isolated Forge tiles and end buffers in Three and Rapier. No frame timing.',
    rapier:R.version(),three:T.REVISION,before,off,after},null,2));
  assert.deepEqual(off,before);
  assert.equal(before.colliders,52211);assert.equal(after.colliders,7784);
  assert.deepEqual({...after,colliders:before.colliders},before);
}finally{await v.close()}
