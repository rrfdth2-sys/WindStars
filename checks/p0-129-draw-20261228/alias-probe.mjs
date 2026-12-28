// Regression case for ordinary geometry aliases and native references.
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
for(let i=0;i<2;i++){
 let mesh=new T.InstancedMesh(g2,mat,3);mesh.name='m02.test'+i;
 for(let k=0;k<3;k++)mesh.setMatrixAt(k,new T.Matrix4().makeTranslation(0,0,-k-i-1));
 s.add(mesh);
}
const src={},dst={stats:{cut:0}};
let live=src;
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
    witness(live,c,o.geometry,o.material,o);
  }
 }};
const uninstall=m.exports.installDraw129(r,s,cam);
r.__p0Draw129.active=false;r.render(s,cam);live=dst;r.__p0Draw129.active=true;r.render(s,cam);
const result=verifySource(src,dst);
assert.equal(result.instances,6);
assert.equal(result.rejected,0);
console.log(JSON.stringify(result));
uninstall();
