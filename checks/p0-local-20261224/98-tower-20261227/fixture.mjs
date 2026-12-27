// CPU-only contract of the original 69 assembler and Three sort. No rendering,
// no new physics step. Both variants receive the same diagnostic drive poses.
import {pathToFileURL} from 'node:url';
import {createRequire} from 'node:module';
import {resolve,join} from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {writeFileSync} from 'node:fs';
const [source,variant,out]=process.argv.slice(2);
const digest=v=>createHash('sha256').update(JSON.stringify(v)).digest('hex');
export async function load(root,on){
 const req=createRequire(resolve(root,'package.json'));
 const esbuild=req('esbuild');
 const code=`
   import * as T from "three";
   import {WebGLRenderLists} from "three/src/renderers/webgl/WebGLRenderLists.js";
   import {mountRailLift} from "./src/cartography/rail-lift-view";
   import {buildShaftLeads} from "./studio/forge/m02-shaft-leads";
   import low from "./studio/examples/m02/tide-ledge.route.json";
   import high from "./studio/examples/m02/silver-ridge.route.json";
   import recipe from "./studio/examples/m02/ridge-tide-link.recipe.json";
   ${on?'import {installTower98} from "./src/world/p0-tower98";':'const installTower98=()=>undefined;'}
   export {T,WebGLRenderLists,mountRailLift,buildShaftLeads,low,high,recipe,installTower98};
 `;
 const bundle=await esbuild.build({stdin:{contents:code,resolveDir:resolve(root),loader:'ts'},bundle:true,write:false,
   format:'esm',platform:'node',define:{'import.meta.env.VITE_WS_PRIVATE_P0_TOWER98':JSON.stringify(on?'1':'0')}});
 return import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].contents).toString('base64'));
}
async function sample(root,on){
 const {T,WebGLRenderLists,mountRailLift,buildShaftLeads,low,high,recipe,installTower98}=await load(root,on);
 const {map,plan,c,g}=buildShaftLeads(low.map.runs[0],high.map.runs[0],recipe);
 const s=new T.Scene(),parent=new T.Group(),cam=new T.PerspectiveCamera(56,16/9,.07,950);
 parent.name=map.id;s.add(parent);
 const colliders=[],writes=[];
 const lift=mountRailLift(parent,{id:c.id,center:g.center,forward:g.forward,riseM:c.measuredRiseM,
   deckLengthM:c.deckLengthM,widthM:c.deckWidthM,gaugeM:1.06},(p,size,yaw,kind,seg)=>{
    const id=colliders.length;colliders.push([p.toArray(),size,yaw,kind,seg]);
    return {setTranslation(v){writes.push([id,v.x,v.y,v.z])}};
   },2.60,plan.sections);
 const shaft=lift.structure,boxes=shaft.children.filter(x=>x.geometry?.type==='BoxGeometry');
 const spans=boxes.filter(x=>x.scale.y>8);
 console.log('assembly',on,boxes.length,'over 8m',spans.length,'eligible',boxes.length-spans.length,'bands',new Set(boxes.map(x=>Math.floor(x.position.y/8))).size);
 const all=[];s.traverse(o=>{if(o.isMesh)all.push(o)});
 const refs=all.map(o=>o.matrixWorld.clone());
 const controls=[],listSet=new WebGLRenderLists(),list=listSet.get(s,0);
 const renderer={capabilities:{isWebGL2:true,maxVertexUniforms:256},getRenderTarget:()=>null,renderLists:listSet,
    sortObjects:true,xr:{enabled:false},localClippingEnabled:false,clippingPlanes:[],shadowMap:{type:T.PCFSoftShadowMap},
    render(){
      s.updateMatrixWorld(true);cam.updateMatrixWorld();
      list.init();for(const o of all)if(o.visible)list.push(o,o.geometry,o.material,0,o.matrixWorld.elements[13],null);
      list.finish();list.sort(null,null);
    }};
 const original=renderer.render,release=installTower98(renderer,s,cam);
 console.log('installed',!!release);
 const compare=()=>{
   const f=list.opaque.flatMap(it=>it.object.__tower98?.rows??[it.object]);
   const selected=list.opaque.filter(it=>it.object.__tower98);
   for(const it of selected){
     const {rows,source,band,data}=it.object.__tower98;
     assert(rows.length>=2&&rows.length<=12);
     assert(rows.every(o=>boxes.includes(o)&&o.material===source&&o.scale.y<=8&&Math.floor(o.position.y/8)===band));
     it.object.onBeforeRender(renderer,s,cam);
     assert.equal(it.geometry.instanceCount,rows.length);
     for(let i=0;i<rows.length;i++){
        const w=rows[i].matrixWorld,mv=new T.Matrix4().multiplyMatrices(cam.matrixWorldInverse,w),nm=new T.Matrix3().getNormalMatrix(mv);
        for(const [mat,uniform] of [[w,data.ws98Model],[mv,data.ws98View],[nm,data.ws98Normal]]){
          const n=mat.elements.length;
          assert.deepEqual(uniform.value.slice(i*n,(i+1)*n),new Float32Array(mat.elements));
        }
     }
   }
   return {order:digest(f.map(o=>all.indexOf(o))),batches:selected.length,draw:list.opaque.length};
 };
 const sequence=[];
 for(const [heightM,rear,front] of [[0,0,1],[0,1,1],[.1,1,1],[plan.riseM/2,1,1],[plan.riseM,1,1],[plan.riseM,1,0],[plan.riseM,1,1],[0,1,1],[0,0,1]]){
   writes.length=0;
   const state=lift.draw({heightM,gate:{rear,front},boardOpen:rear===0,releaseOpen:front===0});
   const c=lift.assembly();
   cam.position.set(3,35-heightM,45);cam.lookAt(...g.center);
   renderer.render(s,cam);
   const q=compare();
   assert(boxes.every(o=>refs[all.indexOf(o)].equals(o.matrixWorld)));
   sequence.push({order:q.order,colliderWrites:writes.length,translation:digest(writes),motion:digest(state),contacts:digest(c),
     matrices:digest(all.map(o=>[o.matrix.elements,o.matrixWorld.elements])),batches:q.batches,draw:q.draw});
 }
 if(on&&release){
   const x=boxes[0],m=x.material;
   const guard=(key,obj,field,value)=>{
      const prev=obj[field];obj[field]=value;
      try{renderer.render(s,cam);assert.equal(compare().batches,0,key);controls.push(key)}
      finally{obj[field]=prev}
   };
   guard('unowned camera',renderer,'xr',{enabled:true});
   guard('override',s,'overrideMaterial',m);
   guard('normal version',x.geometry.attributes.normal,'version',55);
   guard('position version',x.geometry.attributes.position,'version',88);
   guard('index version',x.geometry.index,'version',77);
   guard('uv version',x.geometry.attributes.uv,'version',7);
   guard('alpha',m,'transparent',true);
   guard('depth',m,'depthWrite',false);
   guard('texture',m,'map',new T.Texture());
   guard('emissive',m.emissive,'g',.2);
   guard('colour',m.color,'b',.2);
   guard('cast',x,'castShadow',true);
   guard('receive',x,'receiveShadow',true);
   guard('position',x.position,'z',99);
   guard('render order',x,'renderOrder',4);
   guard('custom callback',x,'onBeforeRender',()=>{});
   guard('visibility',x,'visible',false);
   guard('material',x,'material',m.clone());
   guard('layer',x.layers,'mask',2);
   guard('sort',renderer,'sortObjects',false);
   renderer.render(s,cam);assert(compare().batches>0);
   assert(release()&&renderer.render===original);renderer.render(s,cam);assert.equal(compare().batches,0);
 }
 return {members:boxes.length,over8:spans.length,colliderCount:colliders.length,setup:digest(colliders),sequence,controls};
}
if(import.meta.url===pathToFileURL(process.argv[1]).href)try{
 const a=await sample(source,false),b=await sample(variant,true);
 assert.equal(a.members,274);assert.equal(a.setup,b.setup);
 assert(b.sequence.every(x=>x.batches>0));
 const keep=({batches,draw,...v})=>v;
 assert.deepEqual(a.sequence.map(keep),b.sequence.map(keep));
 const report={scope:'69 source assembler, original mapped pair; synthetic poses. Translation callbacks captured, no Rapier step or player transport.',a,b};
 writeFileSync(out,JSON.stringify(report,null,2)+'\n',{flag:'wx'});
 console.log('pass',b.controls.length,'guards',b.sequence.length,'poses');
}catch(e){console.error(e.message,e.code??'');process.exitCode=1}
