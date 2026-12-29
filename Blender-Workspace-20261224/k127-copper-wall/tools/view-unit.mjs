// Node component regression only. No Studio page, WebGL context, worker browser,
// web server, or game initialization. The actual UI check remains separate.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {adapt} from './preview.mjs';
import {copperViewport} from './viewport.mjs';

const root=process.env.WS_STUDIO,job=process.env.WS_JOB;
const require=createRequire(join(root,'package.json'));
const ts=require('typescript');
const T=await import(pathToFileURL(join(root,'node_modules/three/build/three.module.js')));
const hash=b=>createHash('sha256').update(b).digest('hex');
const raw=readFileSync(join(job,'assembly.json'));
const data=JSON.parse(raw);
assert.equal(hash(raw),JSON.parse(readFileSync(join(job,'support.json'))).assemblySHA256);
const code=readFileSync(join(root,'studio/forge/viewport.ts'),'utf8');
const patch=adapt(code,data);
assert.throws(()=>adapt(code+' ',data),/Review required/);
assert(patch.indexOf('showCopper.stop();')<patch.indexOf('    clear();'));
const compile=ts.transpileModule(patch,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext},reportDiagnostics:true});
assert.deepEqual(compile.diagnostics,[]);
assert(compile.outputText.includes('showCopper.stop()'));
const controls=new Set();
class Element {
  constructor(){this.children=[];this.dataset={};this.style={};}
  append(child){this.children.push(child);}
  remove(){controls.delete(this);}
  addEventListener(kind,fn){assert.equal(kind,'click');this.click=fn;}
}
assert(!globalThis.document);
globalThis.document={createElement(){return new Element();}};
const camera=new T.OrthographicCamera(-123,123,105,-105,.1,1700);
const overlay=new T.Group(),grid=new T.GridHelper();
const label=new T.Sprite(),other=new T.Group();
other.visible=false;
overlay.add(label,other);
const ctrl={target:new T.Vector3(.5,1.5,2.5),update(){camera.lookAt(this.target);camera.updateMatrixWorld();}};
camera.position.set(14,101,2);camera.zoom=1.3;
const canvas={parentElement:{append(c){controls.add(c);}},clientWidth:720,clientHeight:614};
let frames=0;
function draw(){
  // Pinned native renderer makes direct overlay labels visible in every draw.
  for(const item of overlay.children)if(item.isSprite)item.visible=true;
  overlay.updateMatrixWorld(true);frames++;
}
const component=copperViewport(T,data);
const h={draw,camera,ctrl,overlay,grid,canvas};
const original=()=>[...ctrl.target,...camera.position,camera.zoom];
const start=original();
const assertReset=()=>{
  assert.deepEqual(original(),start);
  assert.equal(overlay.children.length,2);
  assert.equal(overlay.children[0],label);
  assert.equal(overlay.children[1],other);
  assert(!other.visible&&label.visible&&grid.visible);
};
const results=[];
for(const item of data.cases){
  const [d]=JSON.parse(readFileSync(join(job,item.name,'generated/districts.json')));
  await component(h,d,'L0',false);
  await component(h,{...d,title:'other survey'},'L-1',false);
  await component(h,d,'L-1',true);
  assert.equal(controls.size,0);
  const stale=component(h,d,'L-1',false);
  component.stop();await stale;
  assert.equal(controls.size,0);
  await component(h,d,'L-1',false);
  assert.equal(controls.size,1);
  const [box]=controls;
  assert.equal(box.dataset.seed,String(item.seed));
  const click=mode=>box.children.find(o=>o.dataset.copper===mode).click();
  let disposed=0;
  for(const level of item.levels){
    click(level.stats.name);
    assert(!grid.visible&&!label.parent.visible);
    assert.equal(overlay.children.length,2);
    const active=overlay.children[1];
    let meshes=0,triangles=0,shared=0;
    const bounds=new T.Box3().setFromObject(active);
    assert(!bounds.isEmpty()&&Number.isFinite(bounds.max.z));
    for(const m of active.children){
      assert(m.isInstancedMesh&&m.material.isMeshToonMaterial);
      assert.deepEqual([...m.material.gradientMap.image.data],[84,161,239]);
      const g=m.geometry;
      assert.equal(g.attributes.position.count,g.attributes.mineralLift.count);
      assert.equal(g.attributes.position.count,g.attributes.color.count);
      assert(g.attributes.color.normalized);
      assert(m.instanceColor);
      meshes+=m.count;triangles+=g.attributes.position.count*m.count/3;
      if(m.count>1)shared++;
    }
    assert.equal(meshes,level.stats.meshes+1);
    assert.equal(triangles,level.stats.triangles+data.models[item.wall.key].p.length/9);
    assert.equal(shared,Number(box.dataset.shared));
    const mat=active.children[0].material;
    const shader={...T.ShaderLib.toon};
    mat.onBeforeCompile(shader);
    assert(shader.vertexShader.includes('wsLift = mineralLift;'));
    assert(shader.fragmentShader.includes('wsLift * diffuseColor.rgb;'));
    mat.addEventListener('dispose',()=>disposed++);
    results.push({seed:item.seed,lod:level.stats.name,instances:meshes-1,triangles:level.stats.triangles,shared});
  }
  click('survey');assertReset();
  assert.equal(disposed,2);
  click('near');component.stop();assertReset();
  assert.equal(controls.size,0);
}
delete globalThis.document;
console.log(JSON.stringify({test:'Three.js CPU component',browser:'NOT RUN',webGL:'NOT RUN',nativeViewport:'HOLD',
  assemblySHA256:hash(raw),staticTransform:true,staleBindingRejected:true,labelsRestored:true,
  cameraRestored:true,materialCleanup:true,frames,results},null,2));
