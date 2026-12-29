// Unit checks, not real-frame samples. Load only the hashed rendering module.
import assert from 'node:assert/strict';
import {readFileSync as read} from 'node:fs';
import {resolve,join} from 'node:path';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
const code=resolve(process.argv[2]),req=createRequire(join(code,'package.json'));
const T=req('three'),ts=req('typescript'),exports={};
const src=read(join(code,'src/world/p0-four-regions.ts'),'utf8');
const hash=createHash('sha256').update(src).digest('hex');
assert.equal(hash,'fcc1aa4bfe8c946784f817c83a5cb592927516673174b6424f774f2fae064fbc');
assert.equal(T.REVISION,'180');
const js=ts.transpileModule(src,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS}}).outputText;
new Function('exports','require',js)(exports,name=>{assert.equal(name,'three');return T});
const {returnRegions}=exports;
const make=()=>({shadowMap:{type:T.PCFSoftShadowMap}});
const scene=new T.Scene(),r=make(),mat=new T.MeshLambertMaterial({side:T.DoubleSide});
function group(n=2,x=200,y=0,z=-16){
  const root=new T.Group();root.name='m02.return-heavy-sample';
  for(let i=0;i<n;i++){
    const g=new T.BoxGeometry(1+i*.01,2,3).translate(x+i*.8,y-i*.7,z-i*.2);
    g.computeBoundingSphere();
    const o=new T.Mesh(g,mat);o.receiveShadow=true;root.add(o);
  }
  return root;
}
const fixture=group(),other=group();other.name='different';
const invalid=group(),custom=group(),casters=group();
invalid.children[0].frustumCulled=false;custom.children[0].add(new T.Group());casters.children[0].castShadow=true;
scene.add(fixture,other,invalid,custom,casters);
scene.updateMatrixWorld();
const f=new T.Frustum(),camera=new T.PerspectiveCamera(70,478/237,.08,900);
function orient(x,y,z,yaw,pitch){
  camera.position.set(x,y,z);camera.rotation.set(pitch,yaw,0,'YXZ');camera.updateMatrixWorld();
  f.setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
}
orient(0,0,0,0,0);
const api=returnRegions(r,scene),member=fixture.children[0];
assert.equal(api.roots,1);assert.equal(api.capacity,2);
let negatives=0;
function gate(change,revert){
  change();api.select(f,true);
  assert.equal(fixture.visible,true);assert.equal(api.main.fallback,1);api.restore();revert();negatives++;
}
function normallyHidden(){
  api.select(f,false);
  assert.equal(fixture.visible,false);assert.equal(api.mirror.skipped,2);
  assert([invalid,custom,other,casters].every(a=>a.visible));
  api.restore();assert(fixture.visible);
}
normallyHidden();
gate(()=>member.castShadow=true,()=>member.castShadow=false);
gate(()=>member.frustumCulled=false,()=>member.frustumCulled=true);
gate(()=>member.matrixWorld.makeTranslation(-200,0,0),()=>member.matrixWorld.identity());
gate(()=>fixture.matrixWorld.makeScale(1,1,.5),()=>fixture.matrixWorld.identity());
gate(()=>fixture.children.reverse(),()=>fixture.children.reverse());
const child=new T.Group();
gate(()=>member.add(child),()=>member.remove(child));
gate(()=>fixture.add(child),()=>fixture.remove(child));
gate(()=>scene.remove(fixture),()=>scene.add(fixture));
const ball=member.geometry.boundingSphere,old=ball.clone();
gate(()=>ball.radius=1e3,()=>ball.copy(old));
gate(()=>ball.center.x=NaN,()=>ball.copy(old));
gate(()=>ball.center.x=0,()=>ball.copy(old));
gate(()=>member.geometry.boundingSphere=null,()=>member.geometry.boundingSphere=ball);
gate(()=>member.boundingSphere=old,()=>delete member.boundingSphere);
const bypass=(enter,leave)=>{
  enter();api.select(f,true);assert(fixture.visible&&!api.main.skipped);api.restore();leave();negatives++;
};
bypass(()=>r.shadowMap.type=T.VSMShadowMap,()=>r.shadowMap.type=T.PCFSoftShadowMap);
bypass(()=>api.active=false,()=>api.active=true);
bypass(()=>f.planes[0].constant=NaN,()=>orient(0,0,0,0,0));
bypass(()=>f.planes[2].normal.setScalar(0),()=>orient(0,0,0,0,0));
fixture.visible=false;api.select(f,true);api.restore();assert(!fixture.visible);fixture.visible=true;
orient(0,0,0,-Math.PI/2,0);api.select(f,true);assert(fixture.visible&&api.main.skipped===0);api.restore();
orient(0,0,0,0,0);normallyHidden();
api.dispose();assert(!('__fourReturnRegions'in r));
scene.clear();
for(let i=0;i<36;i++){
  const a=i*Math.PI/18,z=Math.sin(a)*180;
  scene.add(group(9,Math.cos(a)*172,(i%6-3)*29,z));
}
scene.updateMatrixWorld();
const ctrl=returnRegions(r,scene);let views=0,outside=0,checked=0,inside=0,fringe=0,splits=0;
for(let i=0;i<216;i++){
  const masks=[];
  for(const mirror of [true,false]){
    const sign=mirror?-1:1,yaw=i*Math.PI/108,pitch=.45*Math.sin(i*.19);
    orient(70*Math.cos(i*.11),sign*(83*Math.sin(i*.08)-7),60*Math.sin(i*.13),yaw,sign*pitch);
    ctrl.select(f,!mirror);views++;
    const mask=[];
    try{
      for(const root of scene.children){
        let visible=0;
        for(const o of root.children){
          if(f.intersectsObject(o))visible++;checked++;
        }
        if(!root.visible){outside++;assert.equal(visible,0)}
        else if(visible===root.children.length)inside++;else fringe++;
        mask.push(+root.visible);
      }
    }finally{ctrl.restore()}
    assert(scene.children.every(a=>a.visible));masks.push(mask.join(''));
  }
  splits+=+(masks[0]!==masks[1]);
}
assert(outside&&inside&&fringe&&splits);
ctrl.dispose();
// Replay only the bounds from the unmodified input and its two cameras.
// Additional synthetic views at each root are geometric checks, never frames.
const source=resolve(process.argv[3]);
const get=x=>JSON.parse(read(join(source,'sample'+x+'.json')));
const original=get(0);
const replay=new T.Scene(),groups=new Map();
for(const node of original.nodes){
  if(node[2]==='m02.return-heavy-sample'){
    const root=new T.Group();root.name=node[2];groups.set(node[0],root);replay.add(root);
  }else if(groups.has(node[1])){
    const shape=new T.BufferGeometry(),[x,y,z,radius]=node[14];
    shape.boundingSphere=new T.Sphere(new T.Vector3(x,y,z),radius);
    const o=new T.Mesh(shape,mat);o.receiveShadow=true;
    groups.get(node[1]).add(o);
  }
}
const audit=returnRegions(r,replay);
assert.equal(audit.capacity,6495);assert.equal(audit.roots,44);
let poses=0,tests=0,rejected=0,partial=0;
function one(main){
  let skip=0;
  audit.select(f,main);
  try{
    for(const top of replay.children){
      let n=0;
      for(const o of top.children){
        tests++;if(f.intersectsObject(o)){n++;assert(top.visible)}
      }
      if(!top.visible)skip+=top.children.length;
      if(n>0&&n!==top.children.length)partial++;
    }
    const s=main?audit.main:audit.mirror;
    assert.equal(skip,s.skipped);assert(!s.fallback);
    poses++;rejected+=skip;
    return [s.hidden,skip];
  }finally{audit.restore();assert(replay.children.every(o=>o.visible))}
}
const originalMasks=[];
for(const x of [0,-75,115,288]){
  const q=x===0?original:get(x);
  for(const lane of ['main','mirror']){
    f.setFromProjectionMatrix(new T.Matrix4().fromArray(q[lane].pv));
    originalMasks.push([x,lane,...one(lane==='main')]);
  }
}
const center=new T.Vector3(),bb=new T.Box3();
for(const root of replay.children){
  bb.makeEmpty();
  for(const o of root.children)bb.expandByPoint(o.geometry.boundingSphere.center);
  bb.getCenter(center);
  for(const [dx,dy,dz]of [[0,1,6],[5,-11,-8],[-55,28,43],[83,-90,34]]){
    camera.position.copy(center).add(new T.Vector3(dx,dy,dz));
    camera.lookAt(center);camera.updateMatrixWorld();
    f.setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    one(true);assert(!audit.main.fallback);
  }
}
assert(partial>0&&rejected>0);
audit.dispose();
console.log(JSON.stringify({hash,revision:T.REVISION,unitOnly:true,negatives,views,checked,outside,inside,fringe,splits,visibleLost:0,
  replay:{poses,tests,rejected,partial,originalMasks,visibleLost:0}},null,2));
