// Reuse the actual factories and r180 math with small fixtures. No FPS estimate.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const root=resolve(process.argv[2]),req=createRequire(resolve(root,'package.json')),T=req('three');
const R=(await import(pathToFileURL(resolve(root,'node_modules/@dimforge/rapier3d-compat/rapier.es.js')))).default;
await R.init();
assert.equal(R.version(),'0.17.3');assert.equal(T.REVISION,'180');
function load(file,on=true){
  const out=req('esbuild').buildSync({entryPoints:[resolve(root,'src',file+'.ts')],write:false,bundle:true,
    platform:'node',format:'cjs',external:['three','@dimforge/rapier3d-compat'],
    define:{'import.meta.env':JSON.stringify(on?{VITE_WS_PRIVATE_P0_STATIC132:'1'}:{})}});
  const mod={exports:{}},get=name=>name.startsWith('@dimforge')?R:req(name);
  new Function('require','module','exports',out.outputFiles[0].text)(get,mod,mod.exports);
  return mod.exports;
}
const {staticBoxes132}=load('world/p0-static132'),report={};
const renderer=()=>({capabilities:{isWebGL2:true,maxAttributes:16},clippingPlanes:[],localClippingEnabled:false});
const camera=(x,y,z,t=0)=>{
  const c=new T.PerspectiveCamera(60,1.5,.1,400);
  c.position.set(x,y,z);c.lookAt(t,0,0);c.updateMatrixWorld();return c;
};
function install(scene){
  const r=renderer(),ctl=staticBoxes132(r,scene),w=r.__p0Static132;
  assert(ctl&&w);scene.updateMatrixWorld(true);
  const batches=[];
  scene.traverse(o=>{if(o.name.startsWith('p0-132/'))batches.push([o,o.instanceMatrix,o.instanceMatrix.array.slice()])});
  function run(c,main=true,fail=false){
    scene.updateMatrixWorld(true);
    const p=new T.Matrix4().multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse);
    const f=new T.Frustum().setFromProjectionMatrix(p),masked=[];
    let n=0;
    try{
      ctl.select(f,p,main,masked);
      for(const [o,a,v] of batches){
        assert(o.instanceMatrix===a);assert.deepEqual(a.array,v);
        if(o.visible){assert(f.intersectsObject(o));n+=o.count}
      }
      assert.equal(n,masked.length);
      assert.equal(n,w[main?'main':'mirror'].packed);
      for(const o of masked)assert(o.userData.wsStatic132&&!o.visible&&!o.castShadow&&!o.receiveShadow&&f.intersectsObject(o));
      if(fail)throw Error('stop before draw');
      return n;
    }finally{
      for(const o of masked)o.visible=true;
      ctl.clear();
      assert(batches.every(([o])=>!o.visible));
    }
  }
  return {run,w,r,batches,remove(){
    ctl.dispose();assert(!r.__p0Static132);assert(batches.every(([o])=>!o.parent));
  }};
}
{
  const s=new T.Scene(),host=new T.Group(),g=new T.BoxGeometry(),m=new T.MeshLambertMaterial();
  host.name='m02.ridge-tide.exchange.physical-lab';s.add(host);
  const rows=[];
  for(let i=0;i<8;i++){
    const o=new T.Mesh(g,m);o.position.set(.3*i,0,.3*i);o.userData.wsStatic132='yard';host.add(o);rows.push(o);
  }
  const other=new T.Mesh(g,m);other.position.z=-3;host.add(other);
  const a=install(s),c=camera(0,0,10);let guards=0;
  assert.equal(a.run(c),8);
  assert.equal(a.run(camera(40,-10,10,40),false),0);
  assert.equal(a.run(c,true),8);assert.equal(a.w.mirror.packed,0);
  const reject=(o,k,v)=>{
    const x=o[k];o[k]=v;assert.equal(a.run(c),0,k);o[k]=x;assert.equal(a.run(c),8,k);guards++;
  };
  reject(other.position,'z',1);reject(rows[0].position,'z',.2);reject(host.rotation,'y',.15);
  reject(rows[2].scale,'x',-1);reject(rows[4],'visible',false);reject(rows[0],'castShadow',true);
  reject(rows[1],'receiveShadow',true);reject(rows[3],'renderOrder',-1);reject(rows[0].layers,'mask',2);
  reject(rows[0],'onBeforeRender',()=>{});reject(rows[3],'onAfterRender',()=>{});
  reject(rows[6],'geometry',new T.BoxGeometry());reject(rows[1],'material',m.clone());
  reject(rows[0].userData,'wsStatic132','other');reject(m,'transparent',true);reject(m,'depthWrite',false);
  reject(m,'wireframe',true);reject(m,'onBeforeCompile',()=>{});reject(m,'opacity',.4);
  reject(a.w,'active',false);reject(a.r,'localClippingEnabled',true);reject(a.r,'clippingPlanes',[new T.Plane()]);
  reject(a.r.capabilities,'logarithmicDepthBuffer',true);
  rows[1].removeFromParent();assert.equal(a.run(c),0);host.add(rows[1]);guards++;
  assert.throws(()=>a.run(c,true,true),/stop before draw/);assert(rows.every(o=>o.visible));
  const child=new T.Group();rows[6].add(child);assert.equal(a.run(c),0);child.removeFromParent();guards++;
  assert.equal(a.run(c),8);
  let edge=0;
  for(let i=0;i<70;i++){
    const q=camera(-i*.2,0,10,-i*.2);
    const f=new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(q.projectionMatrix,q.matrixWorldInverse));
    const n=rows.filter(o=>f.intersectsObject(o)).length;
    if(n&&n<rows.length){assert.equal(a.run(q,i%2===0),0);edge++}
  }
  assert(edge>0);g.attributes.position.needsUpdate=true;assert.equal(a.run(c),0);guards++;
  a.remove();assert.equal(host.children.length,9);
  report.guards={rejects:guards,partial:edge,exceptionRestored:true,disposed:true};
}
{
  const model=on=>{
    const s=new T.Scene(),host=new T.Group(),records=[];
    host.name='m02.ridge-tide';s.add(host);
    const {mountRailLift}=load('cartography/rail-lift-view',on);
    const lift=mountRailLift(host,{center:[0,0,0],forward:[1,0,0],deckLengthM:6,widthM:3,riseM:25,gaugeM:1.06},
      (world,size,yaw,kind)=>{const rec={kind,at:world.toArray()};records.push(rec);
        return {setTranslation(q){rec.at=[q.x,q.y,q.z]}}},2.60,
        Array.from({length:5},(_,i)=>({index:i,lowM:i*5,highM:(i+1)*5})));
    const tagged=lift.structure.children.filter(o=>o.userData.wsStatic132);
    s.traverse(o=>{if(o.userData.wsStatic132)assert(on&&o.parent===lift.structure&&o.geometry.type==='BoxGeometry')});
    assert.equal(tagged.length,on?records.filter(r=>r.kind==='tower').length:0);
    const check=on?install(s):null;
    return {lift,check,records,tagged:tagged.length};
  };
  const base=model(false),opt=model(true);
  let hidden=0;
  for(let i=0;i<=40;i++){
    const t=1-Math.abs(i/20-1),state={heightM:25*t,gate:{rear:Math.min(1,5*t),front:Math.min(1,5*(1-t))}};
    assert.deepEqual(base.lift.draw(state),opt.lift.draw(state));
    assert.deepEqual(base.lift.assembly(),opt.lift.assembly());assert.deepEqual(base.records,opt.records);
    hidden+=opt.check.run(camera(i%3,10,60),i%2===0);
  }
  assert(hidden>0);opt.check.remove();
  report.lift={poses:41,tagged:opt.tagged,tracked:opt.records.length-opt.tagged,matches:true};
}
{
  function fixture(on){
    const scene=new T.Scene(),world=new R.World({x:0,y:0,z:0});
    const lane=(t,z)=>({lengthM:20,at:x=>({position:[x+t,0,z*x*x],tangent:[1,0,2*z*x]})});
    const {createS43Carrier}=load('cartography/m02-s43-carrier',on);
    const base=createS43Carrier({scene,world,old:lane(-3,0),branch:lane(0,.045),startM:3,
      id:'m02.return.foothill.s43.turnout',prefix:'fixture.',vehicleId:'unit'});
    const fixed=[];
    for(let j=0;j<12;j++){
      const steel=base.beam(base.at(0,-2+j*.1,.121,1),base.at(0,-1.9+j*.1,.121,1));
      fixed.push(base.put(steel,.024,.105,0x516b74,undefined,steel.span,'stock.1.0.121.'+j));
    }
    const mech=base.carriers().engage(),body=world.createCollider(R.ColliderDesc.cuboid(.2,.2,.2).setTranslation(30,0,0));
    assert(mech.rows.length===192&&mech.rows.every(row=>!row.mesh.userData.wsStatic132));
    assert(fixed.every(row=>!!row.mesh.userData.wsStatic132===on));
    assert.equal(scene.children[0].children.filter(o=>o.userData.wsStatic132).length,on?12:0);
    const ctl=on?install(scene):null;
    function step(){
      mech.update(1/60,{s:-8,v:0,arm:'brake',body});world.timestep=1/60;world.step();
      if(ctl)ctl.run(camera(-5,2,15),true);
      return [mech.stage,mech.pin.translation(),...mech.rows.flatMap(row=>[row.mesh.position.toArray(),row.mesh.quaternion.toArray(),row.c.translation(),row.c.rotation()])];
    }
    return {step,mech,ctl,world};
  }
  const a=fixture(false),b=fixture(true);let steps=0;
  const both=()=>{assert.deepEqual(a.step(),b.step());steps++};
  both();const stages=new Set();
  for(const next of ['west','main']){
    assert(a.mech.nativeThrow(next)&&b.mech.nativeThrow(next));
    for(let i=0;i<65;i++){both();stages.add(a.mech.stage)}
    assert.equal(a.mech.stage,'dock');assert.equal(b.mech.stage,'dock');
  }
  assert.deepEqual([...stages].sort(),['dock','lock','move','unlock']);
  report.s43={steps,movingRows:a.mech.rows.length,pins:1,stages:[...stages],same:true};
  b.ctl.remove();a.world.free();b.world.free();
}
console.log(JSON.stringify(report));
