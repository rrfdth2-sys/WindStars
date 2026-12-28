// Exercise the production P0-59 wrapper, including its own finally block.
// No display, timing, physics or GPU claims are derived from these fixtures.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
const root=resolve(process.argv[2]),req=createRequire(resolve(root,'package.json')),T=req('three');
const out=req('esbuild').buildSync({entryPoints:[resolve(root,'src/world/p0-terrain59.ts')],
  write:false,bundle:true,platform:'node',format:'cjs',external:['three'],
  define:{'import.meta.env':JSON.stringify({VITE_WS_PRIVATE_P0_STATIC132:'1'})}});
const mod={exports:{}};
new Function('require','module','exports',out.outputFiles[0].text)(req,mod,mod.exports);
const scene=new T.Scene(),host=new T.Group(),fixture=new T.Group(),g=new T.BoxGeometry(),mat=new T.MeshLambertMaterial();
host.name='m02.ridge-tide.exchange.physical-lab';
fixture.name='m02.forge.recovered.closed-survey';
scene.add(host,fixture);
const forge=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshLambertMaterial(),52211);
forge.name='m02.forge.visual.a.0,0,0';forge.computeBoundingSphere();fixture.add(forge);
const regular=[];
for(let i=0;i<24;i++){
  const o=new T.Mesh(g,mat);
  o.position.set(.42*i,.35,0);
  o.userData.wsStatic132='yard';
  o.scale.set(.53,.32,.25);
  host.add(o);regular.push(o);
}
// A one-piece neighboring fixed cell stays original. A tied depth
// with this peer must suppress the large batch just like a moving peer.
const sparse=new T.Mesh(g,mat);
sparse.userData.wsStatic132='yard';sparse.position.set(12.6,.35,-1);host.add(sparse);
const actor=new T.Mesh(g,mat);
actor.position.set(1,1,-5);host.add(actor);
const caster=new T.Mesh(g,mat);
caster.position.set(0,0,4);caster.castShadow=true;caster.receiveShadow=true;host.add(caster);
const main=new T.PerspectiveCamera(54,1.6,.1,600),mirror=main.clone();
main.layers.enable(1);main.position.set(6,2,14);mirror.position.set(-5,-2,14);
let target=null,stage='',seen=0,draws=0,errors=0,rejected=0,partial=0,passes=0;
const renderer={capabilities:{isWebGL2:true,maxAttributes:16,logarithmicDepthBuffer:false},
  sortObjects:true,xr:{enabled:false},clippingPlanes:[],localClippingEnabled:false,
  getRenderTarget:()=>target,getContext:()=>({DEPTH_BITS:3414,getParameter:()=>24}),
  shadowMap:{type:T.PCFSoftShadowMap,autoUpdate:true},
  render(s,c){
    s.updateMatrixWorld();c.updateMatrixWorld();
    s.onBeforeRender(this,s,c);
    const f=new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse));
    const expected=regular.filter(o=>f.intersectsObject(o));
    const sources=regular.filter(o=>o.visible&&f.intersectsObject(o));
    const active=host.children.filter(o=>o.isInstancedMesh&&o.visible);
    let n=sources.length;
    for(const batch of active){
      assert(f.intersectsObject(batch)&&batch.material===mat&&batch.geometry===g&&batch.parent===host);
      assert(!batch.castShadow&&!batch.receiveShadow);
      const q=new T.Matrix4();
      for(let i=0;i<batch.count;i++){
        batch.getMatrixAt(i,q);
        const o=expected.find(o=>o.matrix.elements.every((v,j)=>Object.is(Math.fround(v),q.elements[j])));
        assert(o&&!o.visible);sources.push(o);n++;
      }
    }
    assert.equal(n,expected.length);assert.equal(new Set(sources).size,n);
    assert(sparse.visible&&actor.visible&&caster.visible&&caster.castShadow&&caster.receiveShadow);
    if(expected.length>0&&expected.length<regular.length)partial++;
    if(stage==='reject'){assert(!active.length);rejected++}
    if(stage==='enabled')assert(active.length);
    if(stage==='draw-error'){assert(active.length);throw Error(stage)}
    passes++;draws+=active.length;
  }};
const original=renderer.render;
scene.onBeforeRender=()=>{seen++;if(stage==='scene-error')throw Error(stage)};
const before=scene.onBeforeRender;
const dispose=mod.exports.installTerrain59(renderer,scene,main);
assert(dispose&&renderer.__p0Static132&&renderer.render!==original);
const groups=host.children.filter(o=>o.isInstancedMesh),snap=groups.map(o=>o.instanceMatrix.array.slice());
assert(groups.length===1);
let released=0,ownerReleased=0;
groups.forEach(g=>g.addEventListener('dispose',()=>released++));
g.addEventListener('dispose',()=>ownerReleased++);mat.addEventListener('dispose',()=>ownerReleased++);
function run(c,what=''){
  stage=what;target=c===main?null:{};renderer.shadowMap.autoUpdate=c===main;
  try{
    if(stage.endsWith('error')){
      assert.throws(()=>renderer.render(scene,c),new RegExp(stage));errors++;
    }else renderer.render(scene,c);
  }finally{
    assert(scene.onBeforeRender===before&&regular.every(o=>o.visible&&o.parent===host));
    assert(forge.visible&&fixture.children.slice(1).every(o=>!o.visible));
    groups.forEach((o,i)=>{assert(!o.visible&&o.instanceMatrix.version===0);assert.deepEqual(o.instanceMatrix.array,snap[i])});
    assert(sparse.visible&&actor.visible&&caster.visible);
  }
}
run(main,'enabled');run(mirror,'reject');
assert(renderer.__p0Static132.main.batches>0&&renderer.__p0Static132.mirror.batches===0);
run(main,'draw-error');run(mirror,'scene-error');run(main,'enabled');
for(let i=0;i<61;i++){
  main.position.x=6+i*.25;mirror.position.x=6-i*.31;
  run(main);run(mirror);
}
main.position.x=6;
for(const [o,k,v]of [[renderer.shadowMap,'type',T.VSMShadowMap],[renderer.xr,'enabled',true],
  [scene,'overrideMaterial',mat],[renderer,'sortObjects',false],[renderer,'localClippingEnabled',true],
  [renderer.__p0Static132,'active',false],[regular[2].position,'z',.04],[actor.position,'z',0],[sparse.position,'z',0],
  [regular[3],'castShadow',true],[host.position,'x',.2]]){
  const prev=o[k];o[k]=v;run(main,'reject');o[k]=prev;run(main,'enabled');
}
assert(partial>0&&draws>0);
dispose();
assert.equal(renderer.render,original);assert(!renderer.__p0Static132);
assert(host.children.length===27&&fixture.children.length===1);
assert.equal(ownerReleased,0);assert.equal(released,1);run(main,'reject');
console.log(JSON.stringify({calls:seen,completed:passes,exceptionsRestored:errors,partialViews:partial,
  forcedOriginal:rejected,staticDraws:draws,staticDisposals:released,sourceDisposals:ownerReleased}));
