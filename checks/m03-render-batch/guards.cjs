// Table-driven renderer unit cases. See screen.json for the real map, GPU and pixel counts.
const assert=require("node:assert/strict"),T=require("three"),fs=require("node:fs"),path=require("node:path");
const host=path.join(__dirname,'private/host'),src=path.join(host,'src/world/m03-static-submit.local.ts');
const mod={exports:{}};
const code=require('esbuild').transformSync(fs.readFileSync(src,'utf8'),{loader:'ts',format:'cjs',
  define:{'import.meta.env.VITE_WS_PRIVATE_M03_STATIC_SUBMIT':'"1"'}}).code;
new Function('module','exports','require',code)(mod,mod.exports,require);
const scene=new T.Scene(),yard=new T.Group(),camera=new T.PerspectiveCamera(56,760/420,.07,950);
yard.name='m02.ridge-tide.exchange.physical-lab';scene.add(yard);
camera.position.set(2,7,3);camera.rotation.set(-.081,.062,.012);camera.updateMatrixWorld(true);
const mat=new T.MeshLambertMaterial({color:0x747c79}),geo=new T.BoxGeometry();
function make(i){
  const o=new T.Mesh(geo,mat);o.name='m02.ridge-tide.exchange.lead.e'+i;
  o.scale.set(.634,.12,1.9);o.position.set(i*.7,2,-148);o.rotation.y=.031*i;
  yard.add(o);return o;
}
const ok=Array.from({length:6},(_,i)=>make(i)),skip=Array.from({length:11},(_,i)=>make(i+6));
skip[0].position.z=-45;skip[1].position.x=650;
skip[2].castShadow=true;skip[3].receiveShadow=true;skip[4].onBeforeRender=()=>{};
skip[5].name='m02.ridge-tide.exchange.boarding-plate';
skip[6].visible=false;skip[7].layers.set(1);skip[8].renderOrder=1;
skip[9].position.z=20;
ok[1].position.z-=12;ok[3].position.copy(ok[2].position);
const original=yard.children.slice(),flags=original.map(o=>o.visible);
let target=null,stage='',throwNow=false;
const r={sortObjects:true,xr:{enabled:false},clippingPlanes:[],localClippingEnabled:false,getRenderTarget:()=>target};
const simulatedSampling=skip[10],cases=[];
scene.onBeforeRender=()=>{simulatedSampling.visible=false};
const pass=()=>{
 scene.updateMatrixWorld(true);camera.updateMatrixWorld(true);
 try{
  scene.onBeforeRender(r,scene,camera);
  const draws=scene.children.filter(o=>o.name==='m03.static-submit'&&o.visible);
  assert(!simulatedSampling.visible,'previous exclusion restored too soon');
  if(stage==='batch'||stage==='repeat'||stage==='throw'){
   assert.equal(draws.length,1);
   const b=draws[0];assert.equal(b.count,ok.length);
   assert.equal(b.material,mat);assert.equal(b.geometry,geo);assert(!b.castShadow&&!b.receiveShadow);
   const mv=new T.Matrix4(),actual=new T.Matrix4();
   const proj=new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
   const depth=o=>new T.Vector4(0,0,0,1).applyMatrix4(o.matrixWorld).applyMatrix4(proj).z;
   const ordered=ok.slice().sort((a,b)=>depth(a)-depth(b)||a.id-b.id);
   ordered.forEach((o,i)=>{
    assert(!o.visible);b.getMatrixAt(i,actual);
    mv.multiplyMatrices(camera.matrixWorldInverse,o.matrixWorld);
    assert.deepEqual(actual.elements,mv.elements.map(Math.fround));
   });
   assert.deepEqual(skip.slice(0,-1).map(o=>o.visible),flags.slice(ok.length,-1));
  }else assert.equal(draws.length,0);
  if(throwNow)throw Error('test render failure');
 }finally{simulatedSampling.visible=true}
};
const render=mod.exports.installStaticSubmit(scene,camera,r,pass);assert(render);
function test(name){
 stage=name;
 if(name==='throw'){throwNow=true;assert.throws(render,/test render failure/);throwNow=false}else render();
 assert.deepEqual(ordered(),true);
 assert.deepEqual(original.map(o=>o.visible),flags);
 assert(!scene.children.some(o=>o.name==='m03.static-submit'&&(o.visible||o.count)));
 cases.push(name);
}
function ordered(){return original.length===yard.children.length&&original.every((o,i)=>yard.children[i]===o)}
test('batch');test('throw');
target={};test('other target');target=null;
r.xr.enabled=true;test('XR');r.xr.enabled=false;
mat.transparent=true;test('transparent');mat.transparent=false;
scene.overrideMaterial=mat;test('override');scene.overrideMaterial=null;
camera.layers.set(1);test('layer');camera.layers.set(0);
camera.rotation.y+=Math.PI;test('reverse view');camera.rotation.y-=Math.PI;
yard.visible=false;test('hidden parent');yard.visible=true;
for(const o of ok.slice(2))o.castShadow=true;
test('two remain');
for(const o of ok)o.castShadow=false;
camera.position.x+=1.75;test('repeat');
const result={status:'PASS',scope:'Synthetic unit fixture, original Three.js and real module. No WebGL.',cases,
  identity:'shared material and geometry',submittedMatricesCompared:ok.length*3,unchangedChildren:original.length};
fs.writeFileSync(path.join(__dirname,'private/guards.json'),JSON.stringify(result,null,2)+'\n',{flag:'wx'});
console.log(result);
