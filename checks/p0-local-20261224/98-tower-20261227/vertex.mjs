// Internal child for vertex.py only. Stream local uniforms and expanded original
// attributes through an inherited anonymous pipe. Do not persist shader/mesh data.
import {run} from './replay.mjs';
import {writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';
const {WebGLProgram}=await import(pathToFileURL(resolve(process.argv[2],'node_modules/three/src/renderers/webgl/WebGLProgram.js')));
const data={passes:[]};
function glsl(T,m){
 const output={};
 const gl={VERTEX_SHADER:'vertex',FRAGMENT_SHADER:'fragment',createProgram:()=>({}),createShader:x=>x,
   shaderSource:(k,v)=>{output[k]=v},compileShader(){},attachShader(){},linkProgram(){}};
 const p={...T.ShaderLib.lambert,uniforms:{},shaderType:'MeshLambertMaterial',shaderName:'tower',precision:'highp',
   defines:{},shadowMapEnabled:true,shadowMapType:T.PCFSoftShadowMap,useFog:true,fog:true,fogExp2:true,
   outputColorSpace:T.SRGBColorSpace,toneMapping:T.NoToneMapping,opaque:true,numDirLights:1,numSpotLights:0,numSpotLightMaps:0,
   numSpotLightShadows:0,numSpotLightShadowsWithMaps:0,numRectAreaLights:0,numPointLights:0,numHemiLights:0,
   numDirLightShadows:1,numPointLightShadows:0,numClippingPlanes:0,numClipIntersection:0};
 m.onBeforeCompile(p);
 new WebGLProgram({getContext:()=>gl},'diagnostic',p,{});
 return output;
}
async function sample(T,cam,list,item,shadow){
 const batches=[],draws=[];
 for(const it of list.opaque){
   const a=it.object.__tower98;
   if(!a){
     const o=it.object;
     if(o.parent?.parent?.name==='m02.ridge-tide'&&o.geometry.type==='BoxGeometry'){
       const w=o.matrixWorld,v=new T.Matrix4().multiplyMatrices(cam.matrixWorldInverse,w),nm=new T.Matrix3().getNormalMatrix(v);
       const one=[w,v,nm].map(x=>x.elements.map(Math.fround));
       draws.push({A:[one],B:null,color:o.material.color.toArray()});
     }
     continue;
   }
   if(!data.A){
     data.A=glsl(T,a.source);data.B=glsl(T,it.material);
     assert.equal(data.A.fragment,data.B.fragment);
     const revert=data.B.vertex.replace('uniform mat4 ws98Model[12], ws98View[12];\nuniform mat3 ws98Normal[12];\n','')
       .replaceAll('ws98View[gl_InstanceID]','modelViewMatrix').replaceAll('ws98Normal[gl_InstanceID]','normalMatrix')
       .replaceAll('ws98Model[gl_InstanceID]','modelMatrix');
     // The bundled ShaderChunk drops blank lines and comments, the dependency source has both.
     const canonical=s=>s.replace(/\/\*[\s\S]*?\*\//g,'').split('\n').map(line=>line.replace(/\/\/.*$/,'').trim()).filter(Boolean).join('\n');
     assert.equal(canonical(revert),canonical(data.A.vertex));
     const g=it.geometry;
     data.unit={index:Array.from(g.index.array),position:Array.from(g.attributes.position.array),normal:Array.from(g.attributes.normal.array)};
     for(const k of ['position','normal'])data[k]=Array.from(g.index.array).flatMap(i=>Array.from(g.attributes[k].array.slice(3*i,3*i+3)));
   }
   it.object.onBeforeRender(null,null,cam);
   const n=a.rows.length,uniforms=[a.data.ws98Model.value,a.data.ws98View.value,a.data.ws98Normal.value];
   const A=a.rows.map(o=>{
     const w=o.matrixWorld,v=new T.Matrix4().multiplyMatrices(cam.matrixWorldInverse,w),nm=new T.Matrix3().getNormalMatrix(v);
     return [w,v,nm].map(x=>x.elements.map(Math.fround));
   });
   const B=uniforms.map((x,j)=>Array.from(x.subarray(0,n*(j===2?9:16))));
   A.forEach((row,i)=>row.forEach((m,j)=>assert.deepEqual(m,B[j].slice(i*m.length,(i+1)*m.length))));
   batches.push({A,B});draws.push({A,B,color:a.source.color.toArray()});
 }
 const bias=new T.Matrix4().set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1);
 const shadowMatrix=bias.multiply(new T.Matrix4().fromArray(shadow,16)).multiply(new T.Matrix4().fromArray(shadow).invert());
 data.passes.push({tag:item.tag,k:item.k,draws,projection:cam.projectionMatrix.elements.slice(),view:cam.matrixWorldInverse.elements.slice(),shadow:shadowMatrix.elements,batches});
}
try{
 assert.equal(process.env.WS_VERTEX_PIPE,'1');
 await run(sample);
 writeFileSync(Number(process.env.WS_VERTEX_FD),JSON.stringify(data));
}catch(e){console.error(e.code||e.name,String(e.message).slice(0,120));process.exitCode=1}
