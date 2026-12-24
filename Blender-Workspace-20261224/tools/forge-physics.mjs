// Native Studio trial snapshot with a fresh in-memory Rapier world per batch.
// This does not grant a route, run a ride, change a save, or publish a map.
import assert from 'node:assert/strict';
import {join} from 'node:path';
import {readFileSync,writeFileSync} from 'node:fs';
import {work,source,save,json,sha,hash,glb,encode,verify,lib} from './prepare.mjs';
import {withForge} from './forge-host.mjs';
import {T,loadAsset} from './three-loader.mjs';
import {recordCanvas} from './canvas-record.mjs';
const {PNG}=lib('./node_modules/playwright-core/lib/utilsBundle.js');
const original=join(work,'private/scenery.glb'),output=join(work,'exports/E09.game-candidate.glb');
function reconcile(){
  const native=join(work,'exports/E09.blender.glb');
  assert.equal(sha(native),json(join(work,'checks/assets.json')).exportSHA256['E09.blender.glb']);
  const a=glb(readFileSync(original)),b=glb(readFileSync(native));
  const image=(file,texture)=>{
    const i=file.d.images[file.d.textures[texture.index].source],v=file.d.bufferViews[i.bufferView];
    return file.bytes.subarray(v.byteOffset,v.byteOffset+v.byteLength);
  };
  let restoredNames=0,pixelTests=0,packedRoughness=0;
  for(const n of b.d.nodes){
    const other=a.d.nodes.find(x=>x.name===n.name);
    const old=a.d.meshes[other.mesh].primitives,after=b.d.meshes[n.mesh].primitives;
    assert.equal(old.length,after.length);
    for(const [i,prim] of after.entries()){
      const m=b.d.materials[prim.material],r=a.d.materials[old[i].material];
      assert.equal(m.name.replace(/\.\d{3}$/,''),r.name);
      if(m.name!==r.name){restoredNames++;m.name=r.name;}
      assert.equal(m.alphaMode??'OPAQUE',r.alphaMode??'OPAQUE');
      assert.equal(m.doubleSided??false,r.doubleSided??false);
      assert.equal(!!prim.attributes.COLOR_0||prim.attributes.COLOR_0===0,old[i].attributes.COLOR_0!==undefined);
      assert(Math.abs((m.alphaCutoff??.5)-(r.alphaCutoff??.5))<1e-6);
      for(const key of ['baseColorTexture','normalTexture','metallicRoughnessTexture']){
        const x=r[key]??r.pbrMetallicRoughness[key],y=m[key]??m.pbrMetallicRoughness[key];
        assert.equal(!!x,!!y,key);
        if(!x)continue;
        const xb=image(a,x),yb=image(b,y);pixelTests++;
        if(xb.equals(yb))continue;
        assert(key==='metallicRoughnessTexture'&&m.pbrMetallicRoughness.metallicFactor===0&&r.pbrMetallicRoughness.metallicFactor===0);
        const xa=PNG.sync.read(xb),ya=PNG.sync.read(yb);
        assert(xa.width===ya.width&&xa.height===ya.height);
        for(let k=1;k<xa.data.length;k+=4)assert.equal(xa.data[k],ya.data[k]);
        packedRoughness++;
      }
    }
  }
  writeFileSync(output,encode(b.d,b.bytes));
  return {restoredNames,pixelTests,packedRoughness,stage:sha(native),candidate:sha(output)};
}
export async function trial(districts,fn){
  assert(!globalThis.location&&!globalThis.sessionStorage,'isolated Node process only');
  recordCanvas();
  const data=JSON.stringify({districts,id:districts[0].id,start:districts[0].start});
  globalThis.location=new URL('http://127.0.0.1/?studio=2');
  globalThis.sessionStorage={getItem:k=>k==='windstars.studio.trial.2'?data:null};
  try{
    return await withForge(async load=>{
      const active=await load('/src/cartography/active.ts');
      assert(active.trial&&active.districts.length===districts.length);
      assert.equal(JSON.stringify(active.districts),JSON.stringify(districts));
      const {initPhysics,Physics}=await load('/src/physics.ts');
      await initPhysics();
      const phys=new Physics();
      try{return await fn(load,phys);}finally{phys.world.free();}
    });
  }finally{delete globalThis.location;delete globalThis.sessionStorage;}
}
async function run(){
  const pack=reconcile(),probes=[];
  const reports=json(join(work,'checks/forge-batch.json'));
  const models=await loadAsset(output);
  for(const row of reports.batches){
    const id=row.batch.id;
    const p=join(work,'forge',id+'.project.json');
    assert.equal(sha(p),row.projectSHA256);
    const items=json(join(work,'forge',id+'.instances.json')).items;
    const districts=await withForge(async load=>{
      const f=await load(),built=f.compiler()(json(p));f.assertReady(built);return built.districts;
    });
    assert.equal(hash(Buffer.from(JSON.stringify(districts))),row.districtDigest);
    await trial(districts,async(load,phys)=>{
      const {scenery}=await load('/src/world/scenery.ts'),{height}=await load('/src/land.ts');
      const scene=new T.Scene();
      scenery(scene,phys,models.scene);
      phys.stream(new T.Vector3(...items[0].at.slice(0,3)));phys.world.step();phys.world.updateSceneQueries();
      const transforms=[];
      scene.traverse(o=>{
        if(!o.isInstancedMesh||!o.name.startsWith('cc0/Prop_Crate/'))return;
        for(let i=0;i<o.count;i++){
          const m=new T.Matrix4();o.getMatrixAt(i,m);transforms.push(m.toArray());
        }
      });
      let maxTopErrorM=0,maxSurfaceErrorM=0,maxTransformError=0;
      for(const item of items){
        const [x,y,z]=item.at;
        const candidates=transforms.map(m=>Math.max(...m.map((v,i)=>Math.abs(v-item.matrix[i]))));
        assert.equal(candidates.filter(d=>d<.00002).length,1);
        maxTransformError=Math.max(maxTransformError,Math.min(...candidates));
        const down=new T.Vector3(0,-1,0);
        const top=y+3-phys.ray(new T.Vector3(x,y+3,z),down,5);
        maxTopErrorM=Math.max(maxTopErrorM,Math.abs(top-item.aabb[1][1]));
        for(const delta of [-1.3,1.3]){
          const px=x+delta;
          const surface=y+2-phys.ray(new T.Vector3(px,y+2,z),down,4);
          maxSurfaceErrorM=Math.max(maxSurfaceErrorM,Math.abs(surface-height(px,z)));
        }
      }
      console.log('RAPIER',id,maxTopErrorM,maxSurfaceErrorM,maxTransformError);
      assert(maxTopErrorM<.001&&maxSurfaceErrorM<.01&&maxTransformError<.00002);
      probes.push({id,instances:items.length,uniqueNativeMatches:items.length,maxTopErrorM,maxSurfaceErrorM,maxTransformError,
        rays:items.length*3,colliders:phys.world.colliders.len()});
    });
  }
  save('checks/forge-physics.json',{scope:'scenery, streamed terrain, crate-only physics probes',pack,probes,inventory:verify(),fullRideOrRelease:false});
}
if(process.argv[1]?.endsWith('forge-physics.mjs'))await run();
