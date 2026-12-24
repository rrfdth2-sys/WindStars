import * as T from 'three'
import {WebGLPrograms} from 'three/src/renderers/webgl/WebGLPrograms.js'
import {WebGLProgram} from 'three/src/renderers/webgl/WebGLProgram.js'
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {writeFileSync} from 'node:fs'
import type {makeRelief} from '../src/cartography/m04b-lamina.local'

// Capture fully expanded Three shader source at shaderSource(). No simulated
// compilation results: tools/m04b-gles.py owns native ES compilation & link.
export function compilePrograms(scene:T.Scene,made:ReturnType<typeof makeRelief>,output:string){
 const lights={directional:[],point:[],spot:[],spotLightMap:[],rectArea:[],hemi:[],directionalShadowMap:[],pointShadowMap:[],
   spotShadowMap:[],numSpotLightShadowsWithMaps:0,numLightProbes:0} as Record<string,any>
 scene.traverse(o=>{
   if(o instanceof T.PointLight)lights.point.push(o)
   if(o instanceof T.DirectionalLight)lights.directional.push(o)
   if(o instanceof T.HemisphereLight)lights.hemi.push(o)
 })
 const maps={get:()=>null},extensions={has:()=>false},caps={precision:'highp',vertexTextures:true,logarithmicDepthBuffer:false}
 const clipping={numPlanes:0,numIntersection:0}
 const programs=[]
 for(const obj of made.tiles[0].lod.levels[0].object.children.slice(0,2) as T.Mesh[]){
   const mat=obj.material as T.MeshToonMaterial
   const stages:Record<string,string>={}
   const sink={VERTEX_SHADER:'vertex',FRAGMENT_SHADER:'fragment',createProgram:()=>({}),createShader:(s:string)=>s,
     shaderSource:(stage:string,source:string)=>stages[stage]=source,compileShader(){},attachShader(){},linkProgram(){},bindAttribLocation(){}}
   const config={getContext:()=>sink,getRenderTarget:()=>null,state:{buffers:{depth:{getReversed:()=>false}}},
     shadowMap:{enabled:false,type:T.PCFSoftShadowMap},toneMapping:T.NoToneMapping,outputColorSpace:T.SRGBColorSpace}
   const manager=WebGLPrograms(config,maps,maps,extensions,caps,{},clipping)
   const args=manager.getParameters(mat,lights,[],scene,obj)
   mat.onBeforeCompile(args,config as any)
   new WebGLProgram(config,manager.getProgramCacheKey(args),args,{})
   assert(stages.vertex.includes('lightLift=mineralLift')&&stages.fragment.includes('diffuseColor.rgb * lightLift'))
   assert.equal(stages.vertex.includes('#define USE_INSTANCING\n'),obj instanceof T.InstancedMesh)
   programs.push({name:obj.name,material:mat.name,pointLights:lights.point.length,...stages})
 }
 const run=spawnSync('python3',['tools/m04b-gles.py'],{input:JSON.stringify(programs),encoding:'utf8',env:{...process.env,
   LP_NUM_THREADS:'1',EGL_PLATFORM:'surfaceless',LIBGL_ALWAYS_SOFTWARE:'true',MESA_SHADER_CACHE_DISABLE:'true'}})
 assert.equal(run.status,0,run.stderr.slice(-1200))
 const receipt=JSON.parse(run.stdout)
 assert.equal(receipt.programs.length,2)
 writeFileSync(output,JSON.stringify(receipt,null,2)+'\n',{flag:'wx'})
 return receipt
}
