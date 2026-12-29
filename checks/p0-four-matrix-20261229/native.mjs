// CPU and equality diagnostics on the original r180 fixture. No GL, RAF or simulation.
import {replay} from './fixture.mjs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {readFileSync as read} from 'node:fs';
import {join,resolve} from 'node:path';
const sha=b=>createHash('sha256').update(b).digest('hex');
const [base,survey]=process.argv.slice(2).map(p=>resolve(p));
const {record,code,T,scene,groups,chosen,shots}=await replay(base,survey);
const patch=read(new URL('candidate.patch',import.meta.url),'utf8');
const path='src/world/p0-four-matrix.ts';
const part=patch.split('+++ b/'+path+'\n')[1].split('diff --git ')[0];
const tsSource=part.split('\n').filter(l=>l.startsWith('+')).map(l=>l.slice(1)).join('\n')+'\n';
assert.equal(sha(tsSource),'5ee4bc824a2c0c74edd24f3060effb472525a37b33f73414a42873ae05b90d2c');
const ts=createRequire(join(code,'package.json'))('typescript'),exports={};
const text=ts.transpileModule(tsSource,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS}}).outputText;
new Function('exports','require',text)(exports,n=>{assert.equal(n,'three');return T});
const {fourMatrix}=exports,plain=T.Object3D.prototype.updateMatrixWorld;
const marker='__fourMatrix';
const fixture={};
const size=record.eligible;
const slot=()=>{const o=new T.Group();o.name='m02.return-heavy-sample';return o};
for(const g of groups)scene.remove(g);
for(let i=0;i<7;i++)scene.add(slot());
scene.add(...groups,slot(),slot());
const bRoots=chosen.map(i=>scene.children[i]);
const a=new T.Scene(),aRoots=bRoots.map(g=>g.clone(true));
a.add(...aRoots);
const aItems=aRoots.flatMap(g=>g.children),bItems=bRoots.flatMap(g=>g.children);
assert.equal(bItems.length,size);assert.equal(aItems.length,size);
const aRoot=aRoots[0],bRoot=bRoots[0],x=aItems[0],y=bItems[0];
const summary={base:record.base,module:sha(tsSource),patch:sha(patch),
  original:record.original,count:size,three:T.REVISION,version:process.version,
  benchmark:'Node only. No new Web frames, GL or simulation.'};
let pairs=0;
function equal(lhs,rhs){
  for(let k=0;k<16;k++)if(!Object.is(lhs.elements[k],rhs.elements[k]))return false;
  return true;
}
function compareOne(u,v){
  assert(equal(u.matrix,v.matrix)&&equal(u.matrixWorld,v.matrixWorld));
  assert(u.matrixWorldNeedsUpdate===v.matrixWorldNeedsUpdate);
  assert(u.matrixAutoUpdate===v.matrixAutoUpdate&&u.matrixWorldAutoUpdate===v.matrixWorldAutoUpdate);
  assert(u.visible===v.visible&&u.castShadow===v.castShadow&&u.receiveShadow===v.receiveShadow);
}
function match(){
  compareOne(a,scene);
  for(let j=0;j<aRoots.length;j++)compareOne(aRoots[j],bRoots[j]);
  for(let j=0;j<size;j++)compareOne(aItems[j],bItems[j]);
  pairs+=size;
}
const changes=[];
function check(label,apply=()=>{},force=false){
  const before=api.skipped;
  apply(x,aRoot,a);apply(y,bRoot,scene);
  a.updateMatrixWorld(force);scene.updateMatrixWorld(force);match();
  changes.push([label,api.skipped-before]);
}
const sleepTurn=()=>new Promise(r=>setImmediate(r));
async function wait(api){
  for(let i=0;i<200&&fixture[marker]===api&&!api.ready;i++)await new Promise(r=>setTimeout(r,1));
  return api;
}
a.updateMatrixWorld(true);scene.updateMatrixWorld(true);match();
assert(global.gc);await crypto.subtle.digest('SHA-256',new Uint8Array(1));await sleepTurn();global.gc();
const before=process.memoryUsage().heapUsed,start=performance.now();
const api=fourMatrix(fixture,scene),registered=performance.now();
assert(api&&!api.ready&&fixture[marker]===api);
await wait(api);
const installed=performance.now();
assert(api.ready&&api.groups===24);global.gc();
summary.cache={registrationMs:+(registered-start).toFixed(3),untilObservationMs:+(installed-start).toFixed(3),
  heapDeltaBytes:process.memoryUsage().heapUsed-before,roots:api.groups,members:size,structuralListeners:72};
assert(!fourMatrix(fixture,scene));
assert(scene.children.every((g,i)=>chosen.includes(i)===(g.updateMatrixWorld!==plain)));
check('first',o=>{o.position.x=1});assert.equal(api.skipped,0);
check('firstReset',o=>{o.position.x=0});
assert.equal(api.skipped,size-1);
check('clean');check('force',()=>{},true);
assert.equal(changes.at(-1)[1],size);
// Restore the actual direct-write failure of the previous visibility experiment.
const frustum=k=>new T.Frustum().setFromProjectionMatrix(new T.Matrix4().fromArray(shots[0][k]));
const into=k=>new T.Vector3(0,0,.96).applyMatrix4(new T.Matrix4().fromArray(shots[0][k]).invert());
const move=k=>o=>o.position.copy(into(k)).sub(o.geometry.boundingSphere.center);
assert(!frustum('main').intersectsObject(y));
const initialCast=y.castShadow;
check('mirrorBeforeMove');
check('rawPosition',move('main'));assert(frustum('main').intersectsObject(y));
assert.equal(changes.at(-1)[1],size-1);
check('mirrorAfterMove',move('mirror'));assert(frustum('mirror').intersectsObject(y));
check('shadowRead',o=>{move('shadow')(o);o.castShadow=true});
assert(frustum('shadow').intersectsObject(y));
check('return',o=>{o.position.set(0,0,0);o.castShadow=initialCast});
check('nextClean');
const reads=[];
for(const s of shots){
  for(const k of ['mirror','main','shadow']){
    if(k!=='shadow'){a.updateMatrixWorld();scene.updateMatrixWorld();match()}
    const pv=new T.Matrix4().fromArray(s[k]),f=new T.Frustum().setFromProjectionMatrix(pv);
    let count=0;
    for(let i=0;i<size;i++){
      const l=f.intersectsObject(aItems[i]),r=f.intersectsObject(bItems[i]);
      assert.equal(l,r);if(l)count++;
    }
    reads.push([s.x,k,size,count]);
  }
}
summary.frusta=reads;
// Flag-only freezing is a negative control, never used by the candidate.
const freeze=y.clone();freeze.updateMatrixWorld(true);
freeze.matrixAutoUpdate=freeze.matrixWorldAutoUpdate=false;
move('main')(freeze);freeze.updateMatrixWorld(true);
assert(!frustum('main').intersectsObject(freeze));
summary.direct={initial:false,frozenMiss:true,originalHit:true,candidateHit:true};

function reset(o){
  o.position.set(0,0,0);o.quaternion.identity();o.scale.set(1,1,1);
  o.matrixAutoUpdate=o.matrixWorldAutoUpdate=true;
}
check('translation',o=>o.position.set(11,-5,4));
check('euler',o=>o.rotation.set(.25,-.2,.1));
check('orientation',o=>o.quaternion.set(.3,.2,.4,.7).normalize());
check('scale',o=>o.scale.set(.2,-1,3));
check('applied',o=>o.applyMatrix4(new T.Matrix4().makeRotationX(.31)));
check('reset',reset);
check('signedZero',o=>{o.position.x=-0});assert(Object.is(y.matrix.elements[12],-0));
check('cleanZero',reset);
check('localWrite',o=>{o.matrix.elements[0]=42});
check('worldWrite',o=>{o.matrixWorld.elements[13]=-45});
check('worldSignedZero',o=>{o.matrixWorld.elements[13]=-0});
check('localDirty',o=>o.updateMatrix());
check('visibility',o=>{o.visible=false});
check('hiddenMove',o=>{o.position.x=8});
check('restoreVisibility',o=>{reset(o);o.visible=true});
check('manualLocal',o=>{o.matrixAutoUpdate=false;o.matrix.makeTranslation(2,-3,4)});
check('manualBoth',o=>{o.matrixWorldAutoUpdate=false;o.matrixWorld.makeScale(4,5,6);o.matrixWorldNeedsUpdate=true});
check('manualWorld',o=>{o.matrixAutoUpdate=true;o.position.x=6});
check('manualReset',reset);
check('leafNested',o=>{const n=new T.Group();n.position.y=5;o.add(n)});
check('leafNestedMove',o=>{o.position.z=8});
compareOne(x.children[0],y.children[0]);
check('leafOnly',o=>{o.remove(o.children[0]);reset(o)});
let hits=0;
check('customLocal',o=>{o.updateMatrix=function(){hits++;T.Object3D.prototype.updateMatrix.call(this)}});
check('customWorld',o=>{delete o.updateMatrix;o.updateMatrixWorld=function(f){hits++;plain.call(this,f)}});
assert.equal(hits,4);check('resetMethod',o=>{delete o.updateMatrixWorld});
check('parent',(_,r)=>r.position.set(2,3,-7));
assert.equal(changes.at(-1)[1],size-bRoot.children.length);
check('rotatedParent',(_,r)=>r.rotation.set(.35,.15,-.4));
check('parentScale',(_,r)=>r.scale.set(.5,-2,1));
check('restoreParent',(_,r)=>reset(r));
check('manualParent',(_,r)=>{r.matrixAutoUpdate=false;r.matrix.makeRotationY(.3);r.matrixWorldNeedsUpdate=true});
check('manualParentWorld',(_,r)=>{r.matrixWorldAutoUpdate=false;r.matrixWorld.makeScale(-3,4,5)});
check('restoreParentAuto',(_,r)=>reset(r));
check('ancestor',(_,r,s)=>s.position.set(8,1,-2));
assert.equal(changes.at(-1)[1],0);
check('ancestorAndChild',(o,r,s)=>{s.rotation.z=.52;r.scale.x=3;o.position.y=4});
check('restoreAncestor',(o,r,s)=>{reset(o);reset(r);reset(s)});
check('cleanParent');
check('inactiveMove',o=>{api.active=false;o.position.y=8});
assert.equal(changes.at(-1)[1],0);
check('resume',o=>{api.active=true;reset(o)});
const old=api.skipped;
for(const o of [x,y]){o.position.x=3;o.updateWorldMatrix(true,true);o.getWorldPosition(new T.Vector3())}
match();assert.equal(api.skipped,old);
check('afterRead',reset);
check('cleanAgain');assert.equal(changes.at(-1)[1],size);
summary.changes=changes;
// Instrument only the leaf matrices, restore prototypes before measuring.
const A=()=>{for(const root of bRoots)plain.call(root,true)};
const B=()=>{for(const root of bRoots)root.updateMatrixWorld(true)};
const targetLocal=new WeakSet(bItems.map(o=>o.matrix)),targetWorld=new WeakSet(bItems.map(o=>o.matrixWorld));
const m=T.Matrix4.prototype,compose=m.compose,multiply=m.multiplyMatrices;
let local=0,world=0;
function writes(run,expect){
  const prev=api.skipped;
  local=world=0;run();run();
  assert.equal(local,expect);assert.equal(world,expect);assert.equal(api.skipped-prev,2*size-expect);
  return {compose:local,multiply:world,skipped:api.skipped-prev};
}
try{
  m.compose=function(...args){if(targetLocal.has(this))local++;return compose.apply(this,args)};
  m.multiplyMatrices=function(...args){if(targetWorld.has(this))world++;return multiply.apply(this,args)};
  summary.clean={stock:writes(A,2*size),trial:writes(B,0)};
  y.position.z=5;
  summary.moved={stock:writes(A,2*size),trial:writes(B,2)};
  reset(y);B();match();
}finally{m.compose=compose;m.multiplyMatrices=multiply}

// Verify interruption and every structural exit before timing. Attach a fresh lease for the sample.
check('beforeDetach');const z=new T.Mesh();
bRoot.add(z);assert.equal(api.groups,23);assert.equal(bRoot.updateMatrixWorld,plain);bRoot.remove(z);
check('addedThenRemoved',o=>o.position.set(2,1,1));check('unhookedReset',reset);
const r1=bRoots[1],child=r1.children[0];
r1.remove(child);assert.equal(api.groups,22);assert.equal(r1.updateMatrixWorld,plain);
r1.add(child);r1.children.unshift(r1.children.pop());
const r2=bRoots[2],owner=new T.Group();owner.add(r2);
assert.equal(api.groups,21);assert.equal(r2.updateMatrixWorld,plain);scene.add(r2);
const changed=bRoots[3],other=function(f){plain.call(this,f)};
changed.updateMatrixWorld=other;api.dispose();api.dispose();
assert.equal(changed.updateMatrixWorld,other);delete changed.updateMatrixWorld;
function dropped(handle){
  assert(!fixture[marker]&&!handle.ready&&!handle.active&&handle.groups===0);
  for(const g of bRoots){
    assert(!Object.hasOwn(g,'updateMatrixWorld')&&g.updateMatrixWorld===plain);
    for(const e of ['removed','childadded','childremoved'])assert(!g._listeners?.[e]?.length);
  }
}
dropped(api);check('afterDispose',move('main'));assert(frustum('main').intersectsObject(y));
check('exitReset',reset);
const reorder=scene.children;
reorder.splice(chosen[2],0,reorder.pop());
const cancelled=fourMatrix(fixture,scene);assert(cancelled);cancelled.dispose();
await sleepTurn();dropped(cancelled);
const label=y.name;y.name+='-mutated';
const bad=fourMatrix(fixture,scene);assert(bad);
await wait(bad);dropped(bad);y.name=label;
summary.recovery=['add','remove','reparent','keepExternalOverride','doubleDispose',
  'restoreMethods','removeListeners','afterDisposeMove','cancelPending','rejectDigest'];
summary.pairs=pairs;
const final=await wait(fourMatrix(fixture,scene));assert(final.ready&&final.groups===24);
B();assert.equal(final.skipped,0);B();assert.equal(final.skipped,size);
if(process.argv.at(-1)!=='--guards-only'){
  const block=24,warm=12,n=20,rows=[];
  const cpu=()=>{const t=process.threadCpuUsage();return t.user+t.system};
  function sample(fn,k){
    const count=final.skipped;
    const start=process.hrtime.bigint(),before=cpu();
    for(let i=0;i<k;i++){fn();fn()}
    const us=cpu()-before,ns=Number(process.hrtime.bigint()-start);
    assert.equal(final.skipped-count,fn===B?2*k*size:0);
    return [us,ns];
  }
  const startUTC=new Date().toISOString();
  global.gc();
  for(let i=0;i<warm;i++){sample(A,2);sample(B,2)}
  for(let i=0;i<n;i++){
    const bFirst=+(i%4===1||i%4===2);
    let left,right;
    if(bFirst){right=sample(B,block);left=sample(A,block)}
    else{left=sample(A,block);right=sample(B,block)}
    rows.push([bFirst,...left,...right]);
  }
  summary.timing={startUTC,endUTC:new Date().toISOString(),warmBlocksOfTwo:warm,block,
    twoPasses:true,columns:['trialFirst','stockThreadUs','stockWallNs','trialThreadUs','trialWallNs'],rows};
  match();
}
final.dispose();dropped(final);
console.log(JSON.stringify(summary));
