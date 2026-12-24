import assert from "node:assert/strict";
import {spawnSync} from "node:child_process";
import {WebGLPrograms} from "three/src/renderers/webgl/WebGLPrograms.js";
import {WebGLProgram} from "three/src/renderers/webgl/WebGLProgram.js";
import {hash} from "./pins.mjs";

// Use r180's own include expansion, flags and unroller for the mounted meshes.
// The collector transports shaderSource to real EGL/GLES (no renderer or framebuffer timing).
export function checkPrograms(base,layer){
  const {T,scene}=base;
  assert.equal(T.REVISION,"180");
  const programs=[],rows=[];
  const objects=[...layer.rocks,...layer.tiles.flatMap(t=>t.batches.map(b=>b.mesh))];
  for(const shadows of [false,true]) {
    const lights={directional:[{}],point:[{}],spot:[],spotLightMap:[],rectArea:[],hemi:[{}],
      directionalShadowMap:shadows?[{}]:[],pointShadowMap:[],spotShadowMap:[],numSpotLightShadowsWithMaps:0,numLightProbes:0};
    const caps={precision:"highp",getMaxPrecision:()=>"highp",logarithmicDepthBuffer:false,vertexTextures:true};
    const empty={get:()=>null},levels={numPlanes:0,numIntersection:0};
    const stages=[];
    const io={VERTEX_SHADER:0,FRAGMENT_SHADER:1,createProgram:()=>({}),createShader:kind=>kind,
      shaderSource:(kind,src)=>{stages[kind]=src;},compileShader(){},attachShader(){},linkProgram(){},bindAttribLocation(){}};
    const buffers={depth:{getReversed:()=>false}};
    const renderer={getContext:()=>io,getRenderTarget:()=>null,state:{buffers},shadowMap:{enabled:shadows,type:T.PCFSoftShadowMap},
      outputColorSpace:T.SRGBColorSpace,toneMapping:T.NoToneMapping,debug:{checkShaderErrors:false}};
    const r=WebGLPrograms(renderer,empty,empty,new Set(),caps,{},levels);
    for(const obj of objects){
      const mat=obj.material,opts=r.getParameters(mat,lights,shadows?[{}]:[],scene,obj);
      opts.uniforms={};
      mat.onBeforeCompile(opts,renderer);
      stages.length=0;
      new WebGLProgram(renderer,"m04-a",opts,{});
      assert(stages.length===2 && stages.every(s=>s.startsWith("#version 300 es")&&!s.includes("#include <")));
      const vs=hash(stages[0]),fs=hash(stages[1]);
      if(!rows.some(e=>e.vs===vs&&e.fs===fs)){
        programs.push(stages.slice());
        rows.push({sample:obj.name,material:mat.name||"bloom",shadows,vs,fs});
      }
    }
  }
  assert(rows.length>=8);
  const run=spawnSync("python3",["-B","tools/m04-a/link.py"],{input:JSON.stringify(programs),encoding:"utf8",
    env:{...process.env,LIBGL_ALWAYS_SOFTWARE:"1",EGL_PLATFORM:"surfaceless",LP_NUM_THREADS:"1",MESA_SHADER_CACHE_DISABLE:"true"}});
  assert.equal(run.status,0,run.stderr);
  const result=JSON.parse(run.stdout);
  assert.equal(result.linked,rows.length);
  return {...result,rows,scope:"Three r180 programs on live materials. Representative one directional, hemisphere and point, shadows off/on."};
}
