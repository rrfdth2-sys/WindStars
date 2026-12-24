// Exercise the production reflection dispatch and pool with a deterministic Three.js fixture.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),T=require('three');
const root=path.resolve(__dirname,'private/host'),read=p=>fs.readFileSync(path.join(root,p),'utf8');
const sky=read('src/sky.ts'),register=sky.slice(sky.indexOf('type MirrorDraw='),sky.indexOf('export const time '));
const dispatch=sky.slice(sky.indexOf('      if(import.meta.env.VITE_WS_PRIVATE_M03_MIRROR_SUBMIT'),sky.indexOf('      r.setRenderTarget(null);',sky.indexOf('    reflect(r:')));
assert(dispatch.includes('waterDraws.get')&&register.includes('bindWaterDraw'));
function load(src,enabled,hook){
  const code=require('esbuild').transformSync(src,{loader:'ts',format:'cjs',define:{
   'import.meta.env.VITE_WS_PRIVATE_M03_STATIC_SUBMIT':'"1"',
   'import.meta.env.VITE_WS_PRIVATE_M03_MIRROR_SUBMIT':enabled?'"1"':'"0"'
  }}).code;
  const m={exports:{}};
  new Function('module','exports','require',code)(m,m.exports,k=>k==='../sky'?hook:require(k));return m.exports;
}
const outcomes=[];
for(const enabled of [false,true]){
 const hook=load(register+'\nexport function run(r,scene,mirror,target){'+dispatch+'}',enabled);
 const mod=load(read('src/world/m03-static-submit.local.ts'),enabled,hook);
 const scene=new T.Scene(),group=new T.Group(),geo=new T.BoxGeometry(),mat=new T.MeshLambertMaterial();
 group.name='m02.ridge-tide.exchange.physical-lab';scene.add(group);
 const objects=Array.from({length:10},(_,i)=>{
   const o=new T.Mesh(geo,mat);o.name='m02.ridge-tide.exchange.lead.e'+i;
   o.position.set(i*.37,1,-165+i*.5);o.rotation.y=.28*i;
   if(i===6)o.position.z=-9;
   if(i===7)o.castShadow=true;
   if(i===8)o.visible=false;
   if(i===9)o.position.x=490;
   group.add(o);return o;
 });
 const flags=()=>objects.map(o=>o.visible),initial=flags();
 const main=new T.PerspectiveCamera(56,760/420,.07,950),mirror=main.clone();
 main.position.set(-1,8,2);mirror.position.set(-1,-8,2);
 main.rotation.x=-.065;mirror.rotation.x=.065;
 const target=new T.WebGLRenderTarget(256,160);
 let current=target,throwNow=false,expected=false,draws=0,primaryCalls=0;
 const renderer={sortObjects:true,xr:{enabled:false},clippingPlanes:[],localClippingEnabled:false,shadowMap:{autoUpdate:false},
  getRenderTarget:()=>current,render(s,eye){
   draws++;eye.updateMatrixWorld(true);s.updateMatrixWorld(true);s.onBeforeRender(this,s,eye);
   const visible=scene.children.filter(n=>n.name==='m03.static-submit'&&n.visible);
   assert.equal(visible.length,Number(expected));
   if(expected){
    const b=visible[0];assert.equal(b.count,6);assert.equal(b.geometry,geo);assert.equal(b.material,mat);
    assert.deepEqual(b.matrixWorld.elements,eye.matrixWorld.elements);
    const proj=new T.Matrix4().multiplyMatrices(eye.projectionMatrix,eye.matrixWorldInverse);
    const z=o=>new T.Vector4(0,0,0,1).applyMatrix4(o.matrixWorld).applyMatrix4(proj).z;
    objects.slice(0,6).sort((a,b)=>z(a)-z(b)||a.id-b.id).forEach((o,i)=>{
      const m=new T.Matrix4();b.getMatrixAt(i,m);
      assert(!o.visible);
      assert.deepEqual(m.elements,new T.Matrix4().multiplyMatrices(eye.matrixWorldInverse,o.matrixWorld).elements.map(Math.fround));
    });
    assert.deepEqual(flags().slice(6),initial.slice(6));
   }else assert.deepEqual(flags(),initial);
   if(throwNow)throw Error('test mirror failure');
  }};
 const primary=mod.installStaticSubmit(scene,main,renderer,()=>{primaryCalls++;renderer.render(scene,main)});
 const pristine=()=>{assert.deepEqual(flags(),initial);assert.equal(scene.children.filter(o=>o.isInstancedMesh).length,1);
  assert(!scene.children.some(o=>o.isInstancedMesh&&(o.count||o.visible)))};
 const reflect=()=>hook.run(renderer,scene,mirror,target);
 expected=enabled;reflect();pristine();
 throwNow=true;assert.throws(reflect,/test mirror failure/);throwNow=false;pristine();
 expected=false;renderer.shadowMap.autoUpdate=true;reflect();pristine();
 renderer.shadowMap.autoUpdate=false;current=null;reflect();pristine();
 expected=true;primary();pristine();
 current=target;mirror.position.x+=3;expected=enabled;reflect();pristine();
 current=null;expected=true;primary();pristine();
 assert.equal(primaryCalls,2);assert.equal(draws,7);
 outcomes.push({enabled,draws,primaryCalls,pools:1,passes:['mirror','exception','shadow refresh','wrong target','primary','mirror moved','primary restored']});
}
const result={status:'PASS',scope:'Three.js fixture, real pool and sky dispatch, no WebGL',outcomes};
fs.writeFileSync(path.join(__dirname,'private/guards.json'),JSON.stringify(result,null,2)+'\n',{flag:'wx'});
console.log(result.status,outcomes.map(o=>o.draws));
