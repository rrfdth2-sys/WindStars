// r180 host contract, no Rapier calls, no rendering time claim.
import {strict as assert} from 'node:assert';
import {readFileSync as read} from 'node:fs';
import {resolve,join} from 'node:path';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
const root=resolve(process.argv[2]),req=createRequire(join(root,'package.json'));
const T=req('three'),ts=req('typescript'),impl={};
const code=read(join(root,'src/world/p0-supports64.ts'),'utf8');
const body=ts.transpileModule(code,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS}}).outputText;
new Function('require','exports',body)(req,impl);
const mat=new T.MeshLambertMaterial({color:0x654a36}),geo=new T.BoxGeometry(),scene=new T.Scene(),yard=new T.Group();
yard.name='m02.ridge-tide.exchange.physical-lab';scene.add(yard);
const src=Array.from({length:8},(_,i)=>{
 const o=new T.Mesh(geo,mat);o.position.set(i-4,0,-8);o.name='m02.ridge-tide.exchange.fixture.'+i;yard.add(o);return o;
});
const baseline=mat.onBeforeCompile;
const init=(n=16)=>impl.supports64(scene,{capabilities:{maxAttributes:n}});
assert.equal(init(12).length,0);
const foreign=new T.InstancedMesh(geo,mat,3);foreign.name=src[0].name;yard.add(foreign);
assert.equal(init().length,0);foreign.removeFromParent();
const other=new T.Mesh(geo,mat);scene.add(other);assert.equal(init().length,0);other.removeFromParent();
const groups=init();assert.equal(groups.length,1);
const batch=groups[0],camera=new T.PerspectiveCamera(65,16/9,.07,950);
const masked=[],pv=new T.Matrix4(),fr=new T.Frustum(),view=new T.Matrix4(),normal=new T.Matrix3();
let passes=0,checked=0;
function step(want,i=0){
 scene.updateMatrixWorld(true);camera.updateMatrixWorld(true);
 fr.setFromProjectionMatrix(pv.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
 const pool=batch.lanes[i].pool,seen=src.map(o=>o.visible);
 batch.select(fr,pv,camera,i,masked);passes++;
 assert.equal(pool.visible,want>1);assert.equal(masked.length,want);
 if(want>1){
   const order=src.filter((o,k)=>seen[k]&&fr.intersectsObject(o)).sort((a,b)=>a.id-b.id);
   assert.equal(order.length,want);assert.equal(pool.count,want);
   for(const [n,o] of order.entries()){
     view.multiplyMatrices(camera.matrixWorldInverse,o.matrixWorld);
     normal.getNormalMatrix(view);
     const data=[pool.instanceMatrix,pool.geometry.attributes.wsView64,pool.geometry.attributes.wsNormal64];
     for(const [k,matrix] of [o.matrixWorld,view,normal].entries()){
       const a=data[k],off=n*a.itemSize;
       assert.deepEqual(a.array.slice(off,off+a.itemSize),new Float32Array(matrix.elements));checked++;
     }
   }
 }
 for(const o of masked)o.visible=true;
 masked.length=0;pool.visible=false;
 assert.deepEqual(src.map(o=>o.visible),seen);
}
step(8);const current=batch.lanes[0].pool.instanceMatrix.version;step(8);
assert.equal(batch.lanes[0].pool.instanceMatrix.version,current);
src[0].position.x=30;step(7);src[0].position.x=-4;step(8);
src[3].visible=false;step(7,1);src[3].visible=true;
src[1].position.y=.123;src[1].scale.set(.95,2,.4);step(8);
camera.rotation.y=3.14;step(0);camera.rotation.y=0;step(8);
for(const [o,key,value] of [[mat,'transparent',true],[mat,'wireframe',true],[mat,'stencilWrite',true],[src[1],'castShadow',true],
  [src[1],'receiveShadow',true],[src[0],'renderOrder',5],[yard,'visible',false],[src[0],'onBeforeRender',()=>{}],
  [src[2].scale,'x',-1],[src[3].layers,'mask',2],[geo.drawRange,'count',3],[mat,'onBeforeCompile',baseline]]){
 const saved=o[key];o[key]=value;step(0);o[key]=saved;
}
step(8);geo.attributes.position.needsUpdate=true;step(0);
batch.dispose();
assert.equal(mat.onBeforeCompile,baseline);assert.deepEqual(scene.children,[yard]);assert.deepEqual(yard.children,src);
console.log(JSON.stringify({module:createHash('sha256').update(code).digest('hex'),revision:T.REVISION,passes,checkedMatrices:checked,
 rejected:['low attribute limit','shared with existing instances','shared outside group','transparent','wireframe','stencil','casts','receives','order','hidden parent','callback','negative determinant','layer','draw range','changed shader','geometry edit'],disposed:true},null,2));
