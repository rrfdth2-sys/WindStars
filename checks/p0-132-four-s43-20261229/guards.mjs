// Replay actual Four poses privately, using its original Three r180 sorter.
// The final renderer is a checking stub. These are not WebGL measurements.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {readFileSync as read} from 'node:fs';
const [base,on,stock]=process.argv.slice(2).map(x=>resolve(x));
const req=createRequire(resolve(on,'coach/package.json')),T=req('three');
const {WebGLRenderLists}=await import(pathToFileURL(resolve(on,'coach/node_modules/three/src/renderers/webgl/WebGLRenderLists.js')));
const R=(await import(pathToFileURL(resolve(on,'coach/node_modules/@dimforge/rapier3d-compat/rapier.es.js')))).default;
await R.init();assert.equal(R.version(),'0.17.3');assert.equal(T.REVISION,'180');
const json=p=>JSON.parse(read(p));
function load(file,root=on){
 const out=req('esbuild').buildSync({entryPoints:[resolve(root,'coach/src',file+'.ts')],write:false,
  bundle:true,platform:'node',format:'cjs',external:['three','@dimforge/rapier3d-compat'],
  define:{'import.meta.env':JSON.stringify(json(resolve(root,'observed.json')).effective)}});
 const mod={exports:{}},get=name=>name.startsWith('@dimforge')?R:req(name);
 new Function('require','module','exports',out.outputFiles[0].text)(get,mod,mod.exports);
 return mod.exports;
}
const scene=new T.Scene(),host=new T.Group(),fixture=new T.Group();
host.name='m02.return.foothill.s43.turnout';fixture.name='m02.forge.recovered.closed-survey';
scene.add(host,fixture);
const forge=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshLambertMaterial(),52211);
forge.name='m02.forge.visual.a.0,0,0';forge.computeBoundingSphere();fixture.add(forge);
const mat=Array.from({length:8},()=>new T.MeshLambertMaterial()),g=new T.BoxGeometry();
const observations=[0,147,196,245,294].map(x=>json(resolve(stock,'sample'+x+'.json')));
const fixedNames=[];
for(const [route,n]of [['stock',49],['main',42],['west',40]])for(const hand of [-1,1])
 for(const y of [.121,.154,.19])for(let j=0;j<n;j++)fixedNames.push([route,hand,y,j].join('.'));
const keys=new Map();
const key=arr=>new Uint32Array(arr.buffer,arr.byteOffset,arr.length).join('.');
const orig=observations[0].objects.map((row,i)=>{
 const o=new T.Mesh(g,mat[row.material]);o.matrixAutoUpdate=false;o.matrix.fromArray(row.local);host.add(o);
 if(i<786){o.userData.p132FourStrip=fixedNames[i];keys.set(key(new Float32Array(row.local)),o)}
 return o;
});
assert.equal(keys.size,786);
const main=new T.PerspectiveCamera(54,478/237,.1,1000),mirror=main.clone();
main.layers.enable(1);
const lists=WebGLRenderLists(),tmp=new T.Vector4();
function sorted(objects,cam,pv,frustum){
 const list=lists.get(scene,0);list.init();
 for(const o of objects){
  if(!o.layers.test(cam.layers)||!o.material.visible||o.frustumCulled&&!frustum.intersectsObject(o))continue;
  if(!o.geometry.boundingSphere)o.geometry.computeBoundingSphere();
  const c=(o.boundingSphere||o.geometry.boundingSphere).center;
  const z=tmp.copy(c).applyMatrix4(o.matrixWorld).applyMatrix4(pv).z;
  list.push(o,o.geometry,o.material,0,z,null);
 }
 list.finish();list.sort(null,null);
 return list.opaque.concat(list.transparent).map(row=>row.object);
}
let target=null,stage='',seen=0,errors=0,partial=0,active=0,draws=0,items=0,checks=0,depthChecks=0,refused=0;
const expected=[],modes={};
const renderer={capabilities:{isWebGL2:true,maxAttributes:16,logarithmicDepthBuffer:false},
 sortObjects:true,xr:{enabled:false},clippingPlanes:[],localClippingEnabled:false,
 getRenderTarget:()=>target,getContext:()=>({DEPTH_BITS:3414,getParameter:()=>24}),
 shadowMap:{type:T.PCFSoftShadowMap,autoUpdate:true},
 render(s,c){
   const before=orig.filter(o=>o.visible&&o.parent===host);
   s.updateMatrixWorld();c.updateMatrixWorld();s.onBeforeRender(this,s,c);
   const p=new T.Matrix4().multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse);
   const f=new T.Frustum().setFromProjectionMatrix(p);
   const a=sorted(before,c,p,f),b=sorted(host.children.filter(o=>o.visible&&o.isMesh),c,p,f);
   const batches=b.filter(o=>o.isInstancedMesh);
   if(a.length&&a.length<993)partial++;
   if(stage==='reject'){assert.equal(batches.length,0);refused++}
   if(stage==='on'||stage==='draw-error')assert(batches.length>0);
   if(stage==='draw-error')throw Error(stage);
   const expanded=[],masked=new Set();
   for(const o of b){
     if(!o.isInstancedMesh){expanded.push(o);continue}
     assert(o.geometry===g&&o.parent===host&&!o.castShadow&&!o.receiveShadow&&o.instanceMatrix.usage===T.StaticDrawUsage);
     assert(o.count>0&&o.count<=o.instanceMatrix.count);
     for(let i=0;i<o.count;i++){
       const row=keys.get(key(o.instanceMatrix.array.subarray(16*i,16*i+16)));
       assert(row&&!row.visible&&row.material===o.material&&!masked.has(row));
       expanded.push(row);masked.add(row);
     }
   }
   assert.equal(expanded.length,a.length);
   assert.equal(new Set(expanded).size,a.length);
   const rest=[],slots=new Map();
   for(const o of a)if(masked.has(o))slots.set(o,rest.length);else rest.push(o);
   let index=0;
   for(const o of expanded){
     if(masked.has(o)){assert.equal(slots.get(o),index);depthChecks++}
     else assert.equal(o,rest[index++]);
   }
   assert.equal(index,rest.length);
   if(batches.length)active++;
   checks++;draws+=batches.length;items+=masked.size;
   if(stage==='measured'){
     const stats=renderer.__p132FourS43[c===main?'main':'mirror'];
     assert.equal(stats.packed,masked.size);assert.equal(stats.batches,batches.length);
     expected.push([a.length,b.length,masked.size,batches.length,stats.reason]);
   }
 }};
const raw=renderer.render;
scene.onBeforeRender=()=>{seen++;if(stage==='scene-error')throw Error(stage)};
const hook=scene.onBeforeRender;
const {installTerrain59}=load('world/p0-terrain59');
const dispose=installTerrain59(renderer,scene,main);
assert(dispose&&renderer.__p132FourS43&&renderer.render!==raw);
const groups=host.children.filter(o=>o.isInstancedMesh),snap=groups.map(o=>o.instanceMatrix.array.slice());
assert.equal(groups.length,18);assert.equal(groups.reduce((n,o)=>n+o.instanceMatrix.count,0),786);
let releases=0,ownerReleases=0;
groups.forEach(o=>o.addEventListener('dispose',()=>releases++));
for(const o of [g,...mat])o.addEventListener('dispose',()=>ownerReleases++);
function run(c,how=''){
 stage=how;target=c===main?null:{};renderer.shadowMap.autoUpdate=c===main;
 const visibility=orig.map(x=>x.visible);
 try{
  if(stage.endsWith('error')){assert.throws(()=>renderer.render(scene,c),new RegExp(stage));errors++}
  else renderer.render(scene,c);
 }finally{
  assert(scene.onBeforeRender===hook&&orig.every((o,i)=>o.visible===visibility[i]&&o.parent===host));
  assert(forge.visible&&fixture.children.slice(1).every(o=>!o.visible));
  groups.forEach((o,i)=>{assert(!o.visible&&o.instanceMatrix.version===0);assert.deepEqual(o.instanceMatrix.array,snap[i])});
 }
}
for(const row of observations)for(const name of ['mirror','main']){
 const c=name==='main'?main:mirror;c.projectionMatrix.fromArray(row.lanes[name].pv);run(c,'measured');
 assert.equal(expected.at(-1)[0],row.lanes[name].rows.length);
}
assert(expected.slice(0,4).every(x=>x[4]==='edge')&&expected.slice(4).every(x=>x[3]===18));
run(main,'draw-error');run(mirror,'scene-error');run(main,'on');
const fallback=[
 [renderer.shadowMap,'type',T.VSMShadowMap],[renderer.xr,'enabled',true],
 [scene,'overrideMaterial',mat[0]],[renderer,'sortObjects',false],[renderer,'localClippingEnabled',true],
 [renderer.capabilities,'logarithmicDepthBuffer',true],[renderer,'clippingPlanes',[new T.Plane()]],
 [renderer.__p132FourS43,'active',false],[orig[2].matrix.elements,12,orig[2].matrix.elements[12]+.001],
 [orig[7],'visible',false],[orig[3],'castShadow',true],[orig[6],'receiveShadow',true],
 [orig[13],'renderOrder',2],[orig[20].layers,'mask',2],[orig[8].userData,'p132FourStrip','invalid'],
 [orig[10],'frustumCulled',false],[orig[60],'material',mat[7]],[orig[44],'geometry',new T.BoxGeometry()],
 [orig[10],'onBeforeRender',()=>{}],[orig[14],'onAfterRender',()=>{}],[host.position,'x',.2],
 [mat[0],'opacity',.7],[mat[1],'transparent',true],[mat[2],'depthWrite',false],[mat[1],'polygonOffset',true],
 [mat[0],'customProgramCacheKey',()=> 'custom'],[mat[2],'wireframe',true],[orig[800],'castShadow',true],
 [orig[990],'material',mat[0]],[g.drawRange,'count',30],[groups[0],'castShadow',true],
 [groups[0],'instanceColor',new T.InstancedBufferAttribute(new Float32Array(147),3)]
];
for(const [obj,k,value]of fallback){
 const old=obj[k];obj[k]=value;run(main,'reject');obj[k]=old;run(main,'on');
}
const center=new T.Box3().setFromPoints(orig.slice(0,786).map(o=>new T.Vector3().setFromMatrixPosition(o.matrix))).getCenter(new T.Vector3());
const initial=orig[799].matrix.clone();
let tipRuns=0;
for(let j=0;j<16;j++){
 orig[799].matrix.copy(orig[12+j].matrix);
 run(main,'on');tipRuns++;
}
orig[799].matrix.copy(initial);
for(let j=0;j<96;j++)for(let i=0;i<2;i++){
 const c=i?main:mirror,angle=j*Math.PI/48,rad=[4,24,120][j%3];
 c.fov=[37,55,69][(j+1)%3];c.updateProjectionMatrix();
 c.position.copy(center).add(new T.Vector3(rad*Math.cos(angle),rad*(i?.14:-.17),rad*Math.sin(angle)));
 const targetPoint=center.clone();if(j%4===0)targetPoint.z+=rad*.7;
 c.lookAt(targetPoint);run(c);
 const k=renderer.__p132FourS43[i?'main':'mirror'].reason;
 modes[k]=(modes[k]||0)+1;
}
assert(partial>0&&active>0&&modes.ok>0&&modes.edge>0&&modes.order>0);
dispose();
assert.equal(renderer.render,raw);assert(!renderer.__p132FourS43);
assert(host.children.length===993&&fixture.children.length===1);
assert.equal(ownerReleases,0);assert.equal(releases,18);
const report={wrapper:{calls:seen,checks,active,partial,depthChecks,items,draws,releases,ownerReleases,
 errors,refused,tipRuns,measured:expected,sweep:modes}};
function mechanism(root){
 const scene=new T.Scene(),world=new R.World({x:0,y:0,z:0});
 const lane=(t,z)=>({lengthM:20,at:x=>({position:[x+t,0,z*x*x],tangent:[1,0,2*z*x]})});
 const {createS43Carrier}=load('cartography/m02-s43-carrier',root);
 const unit=createS43Carrier({scene,world,old:lane(-3,0),branch:lane(0,.045),startM:3,
   id:host.name,prefix:'fixture.',vehicleId:'unit'});
 for(let i=0;i<786;i++){
   const q=orig[i],z={p:new T.Vector3(),q:new T.Quaternion()},size=new T.Vector3();
   q.matrix.decompose(z.p,z.q,size);z.span=size.x;
   unit.put(z,size.y,size.z,[0x516b74,0x718992,0xc1d4d3][mat.indexOf(q.material)],undefined,z.span,fixedNames[i]);
 }
 const mech=unit.carriers().engage(),body=world.createCollider(R.ColliderDesc.cuboid(.2,.2,.2).setTranslation(30,0,0));
 assert(mech.rows.length===192&&mech.rows.every(row=>!row.mesh.userData.p132FourStrip));
 const marks=scene.children[0].children.filter(o=>o.userData.p132FourStrip);
 assert.deepEqual(marks.map(o=>o.userData.p132FourStrip),root===on?fixedNames:[]);
 const step=()=>{
   mech.update(1/60,{s:-8,v:0,arm:'brake',body});world.timestep=1/60;world.step();
   return [mech.stage,mech.pin.translation(),...mech.rows.flatMap(row=>[row.mesh.position.toArray(),row.mesh.quaternion.toArray(),row.c.translation(),row.c.rotation()])];
 };
 return {step,mech,world,unit};
}
const a=mechanism(base),b=mechanism(on);let steps=0;
assert.deepEqual(a.unit.names,b.unit.names);
const both=()=>{assert.deepEqual(a.step(),b.step());steps++};
both();const stages=new Set();
for(const next of ['west','main']){
 assert(a.mech.nativeThrow(next)&&b.mech.nativeThrow(next));
 for(let i=0;i<65;i++){both();stages.add(a.mech.stage)}
 assert.equal(a.mech.stage,'dock');assert.equal(b.mech.stage,'dock');
}
assert.deepEqual([...stages].sort(),['dock','lock','move','unlock']);
report.mechanism={steps,marks:786,movingRows:a.mech.rows.length,pins:1,stages:[...stages],same:true};
a.world.free();b.world.free();
console.log(JSON.stringify(report));
