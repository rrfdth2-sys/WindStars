// Extract the two exact production sites. The fake renderer only models r180's matrix/camera entry.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const ts=require('typescript'),T=require('three');
const priv=path.join(__dirname,'private'),host=path.join(priv,'host');
const main=fs.readFileSync(path.join(host,'src/main.ts'),'utf8'),skyFile=fs.readFileSync(path.join(host,'src/sky.ts'),'utf8');
const pair=main.slice(main.indexOf('    sky.reflect('),main.indexOf('    if (quality >= 2)',main.indexOf('    sky.reflect(')));
const reflection=skyFile.slice(skyFile.indexOf('    reflect(r:'),skyFile.indexOf('    update(',skyFile.indexOf('    reflect(r:')));
const flag='import.meta.env.VITE_WS_PRIVATE_M03_FRAME_MATRICES',conflict='import.meta.env.VITE_WS_PRIVATE_M03_MIRROR_SUBMIT';
assert.equal(pair.split(flag).length,2);assert.equal(reflection.split(flag).length,2);
const anchor='camera.position.y>0&&hypot(camera.position.x,camera.position.z)<163';
assert.equal(pair.replace(/\s/g,'').split(anchor).length,3);
const body='const ctl=((sky)=>({'+reflection+'}))(dome);((sky)=>{'+pair+'})(ctl)';
const code=ts.transpileModule(body.replaceAll(flag,'enabled').replaceAll(conflict,'conflict'),
   {compilerOptions:{target:ts.ScriptTarget.ES2021}}).outputText;
const keys='renderer,scene,camera,quality,water,dome,target,mirror,matrix,hypot,enabled,conflict,useStaticSubmit,renderStatic,useYardSamples,renderSampled,useGroundCover,renderCovered'.split(',');
const run=Function(...keys,code);
const scene=new T.Scene(),camera=new T.PerspectiveCamera(),mirror=new T.PerspectiveCamera(),matrix=new T.Matrix4();
const dome=new T.Mesh(),water=new T.Mesh(),pivot=new T.Group(),moving=new T.Mesh(),target={};
water.material.uniforms={enabled:{value:0}};pivot.add(moving);scene.add(water,dome,pivot);
const base=scene.updateMatrixWorld;let count=0,rt=null,fail=false,last=false;
scene.updateMatrixWorld=function(...args){count++;base.apply(this,args)};
const renderer={xr:{enabled:false},shadowMap:{autoUpdate:true},setRenderTarget(t){rt=t},getRenderTarget(){return rt},
 render(sc,cam){
   if(sc.matrixWorldAutoUpdate)sc.updateMatrixWorld();
   if(!cam.parent&&cam.matrixWorldAutoUpdate)cam.updateMatrixWorld();
   if(cam===mirror){assert(!water.visible&&rt===target&&!this.shadowMap.autoUpdate);return}
   assert(water.visible&&this.shadowMap.autoUpdate);
   last=!sc.matrixWorldAutoUpdate;
   if(fail)throw new Error("submit");
 }};
const outcomes=[];
function test(label,{q=1,x=0,y=20,z=120,on=true,xr=false,parent=false,conf=false,throws=false,staticOK=true}={}){
 const active=q>0&&y>0&&Math.hypot(x,z)<163;
 const reuse=active&&staticOK&&q===1&&on&&!conf&&!xr&&!parent;
 camera.position.set(x,y,z);camera.rotation.y+=Math.PI;
 camera.parent=parent?new T.Group():null;
 renderer.xr.enabled=xr;count=0;rt=null;fail=throws;last=false;
 pivot.position.x+=1;moving.position.y+=.375;dome.position.copy(camera.position);
 const call=()=>run(renderer,scene,camera,q,water,dome,target,mirror,matrix,Math.hypot,on?'1':'',conf?'1':'',staticOK,
  staticOK?()=>renderer.render(scene,camera):undefined,false,null,false,null);
 if(throws)assert.throws(call,/submit/);else call();
 assert.equal(last,reuse);assert.equal(count,+(active)+1-Number(reuse));assert(scene.matrixWorldAutoUpdate&&rt===null&&water.visible);
 assert.deepEqual(new T.Vector3().setFromMatrixPosition(dome.matrixWorld).toArray(),camera.position.toArray());
 assert.deepEqual(new T.Vector3().setFromMatrixPosition(moving.matrixWorld).toArray(),[pivot.position.x,moving.position.y,0]);
 outcomes.push({label,active,reuse,traversals:count});
}
test('OFF',{on:false});test('Q1');test('180-degree turn',{x:-50,z:40});test('Q0',{q:0});test('Q2',{q:2});test('Q3',{q:3});
test('waterline',{y:0});test('163 m',{x:163,z:0});test('just inside',{x:162.999,z:0});test('XR',{xr:true});test('parent camera',{parent:true});
test('no static path',{staticOK:false});test('mirror switch excluded',{conf:true});test('exception',{throws:true});test('next frame');
fs.writeFileSync(path.join(priv,'guards.json'),JSON.stringify({status:'PASS',scope:'Extracted mirror and primary calls, Three r180 native scene, simulated GL entry',outcomes},null,2)+'\n',{flag:'wx'});
console.log('PASS',outcomes.length,'cases');
