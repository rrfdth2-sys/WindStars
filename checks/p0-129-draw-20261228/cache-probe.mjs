import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const req=createRequire(resolve(process.argv[2],'package.json')),T=req('three');
const {WebGLRenderLists}=await import(pathToFileURL(req.resolve('three/src/renderers/webgl/WebGLRenderLists.js')));
const m={exports:{}},js=req('esbuild').buildSync({entryPoints:[process.argv[3]||resolve(process.argv[2],'src/world/p0-draw129.ts')],platform:'node',format:'cjs',bundle:true,external:['three'],write:false});
new Function('require','module','exports',js.outputFiles[0].text)(req,m,m.exports);
const text=readFileSync(new URL('pixels.mjs',import.meta.url),'utf8');
const {witness,verifySource}=new Function('check',text.slice(text.indexOf(' const queues='),text.indexOf(' const px='))+'\nreturn {witness,verifySource}')(assert);
const lists=new WebGLRenderLists(),s=new T.Scene(),cam=new T.PerspectiveCamera(),g1=new T.BoxGeometry(),g2=new T.BoxGeometry(),mat=new T.MeshLambertMaterial();
s.add(new T.Mesh(g1,mat),new T.Mesh(g2,mat));
const boxes=[];
for(let i=0;i<6;i++){
 let mesh=new T.InstancedMesh(g2,mat,10);boxes.push(mesh);mesh.count=3+i;mesh.name='m02.test'+i;
 for(let k=0;k<10;k++){
   mesh.setMatrixAt(k,new T.Matrix4().makeTranslation(0,0,-k-i-1));
   mesh.setColorAt(k,new T.Color(.75,k*.015,i*.05));
 }
 s.add(mesh);
}
let live;
const r={capabilities:{isWebGL2:true,maxAttributes:16,logarithmicDepthBuffer:false},sortObjects:true,xr:{enabled:false},clippingPlanes:[],localClippingEnabled:false,
 renderLists:lists,shadowMap:{type:T.PCFSoftShadowMap,autoUpdate:true},getRenderTarget:()=>null,render(sc,c){
  sc.updateMatrixWorld();c.updateMatrixWorld();
  const list=lists.get(sc,0);list.init();
  function project(x){
    if(x.isLOD)x.update(c);
    else if(x.isMesh)list.push(x,x.geometry,x.material,0,0,null);
    for(const ch of x.children)project(ch);
  }
  project(sc);list.finish();list.sort(null,null);
  for(const row of list.opaque){
    const o=row.object;
    o.modelViewMatrix.multiplyMatrices(c.matrixWorldInverse,o.matrixWorld);o.normalMatrix.getNormalMatrix(o.modelViewMatrix);
    if(o.isInstancedMesh)assert.equal(o.geometry,g2);
    witness(live,c,o.geometry,o.material,o);
  }
 }};
const uninstall=m.exports.installDraw129(r,s,cam);
const ctrl=r.__p0Draw129;
let passes=0,components=0,instances=0;
function check(){
 const src={},dst={stats:{cut:0}};
 live=src;ctrl.active=false;r.render(s,cam);
 live=dst;ctrl.active=true;r.render(s,cam);
 const proof=verifySource(src,dst);
 assert.equal(proof.identicalCopies,0);
 assert.equal(proof.colors,3*proof.instances);
 assert.equal(proof.rejected,0);
 assert.equal(ctrl.main.batches,1);
 passes++;components+=proof.components;instances+=proof.instances;
 return ctrl.main;
}
assert.equal(check().reused,0);
assert.equal(check().reused,33);assert.equal(ctrl.main.dirty,0);
// Source mutation invalidates the optimistic path before the next draw.
const last=boxes[5];
last.setMatrixAt(0,new T.Matrix4().makeTranslation(2,0,-6));last.instanceMatrix.needsUpdate=true;
assert.equal(check().reused,0);assert(ctrl.main.dirty>0);
last.setColorAt(1,new T.Color(.25,.012,.05));last.instanceColor.needsUpdate=true;
assert.equal(check().reused,0);assert(ctrl.main.dirty>0);
s.remove(last);
assert.equal(check().reused,0);
assert.equal(check().reused,25);assert.equal(ctrl.main.dirty,0);
// Changes to membership must not reuse a row whose destination offset moved.
s.remove(boxes[1]);
assert.equal(check().reused,3);assert(ctrl.main.dirty>0);
assert.equal(check().reused,21);
boxes[0].count=5;assert.equal(check().reused,0);assert(ctrl.main.dirty>0);
boxes[0].count=3;check();assert.equal(check().reused,21);
boxes[2].instanceMatrix.array=boxes[2].instanceMatrix.array.slice();
assert.equal(check().reused,0);
uninstall();
console.log(JSON.stringify({passes,components,instances,identity:true,changes:true,removed:true}));
