// Three r180 CPU submission list, using the pinned projection, sorting, shadow and material dispatch code.
// No WebGL context, shader compilation, rasterisation or timing claims.
import {readFileSync as read} from 'node:fs'
import {resolve} from 'node:path'
import {createHash} from 'node:crypto'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const sha=b=>createHash('sha256').update(b).digest('hex')
const noop=()=>{}
export async function setup(base,observe){
 const mod=k=>import(pathToFileURL(resolve(base,'src',k)).href)
 const pins={
  'WebGLRenderer.js':'35cea4871231c3fddc3517dcd03fc876bdb8f9e73f1a77042b35e3de0498c4cd',
  'webgl/WebGLShadowMap.js':'7c157a05d05d1f3f4d1090dbb923a6f14f0f03e799d64680d278d2a55f915041',
  'webgl/WebGLRenderLists.js':'60355cfaded59c50e2a846eb30702b80bf1b84ae201300685a0889411b032f73',
  'webgl/WebGLInfo.js':'e6c56a02eaed28924ce31b76a67d7cebc717818f1ab5b87bc07320f975debddd'}
 for(const [k,h]of Object.entries(pins))assert.equal(sha(read(resolve(base,'src/renderers',k))),h,k)
 const T=await mod('Three.Core.js')
 assert.equal(T.REVISION,'180')
 const {WebGLRenderList}=await mod('renderers/webgl/WebGLRenderLists.js')
 const {WebGLShadowMap}=await mod('renderers/webgl/WebGLShadowMap.js')
 const {WebGLInfo}=await mod('renderers/webgl/WebGLInfo.js')
 const gl={TRIANGLES:4,LINES:1,POINTS:0,LINE_STRIP:3,LINE_LOOP:2}
 const raw=read(resolve(base,'src/renderers/WebGLRenderer.js'),'utf8')
 const cut=(a,b)=>{const i=raw.indexOf(a),j=raw.indexOf(b,i+1);assert(i>0&&j>i&&i===raw.lastIndexOf(a));return raw.slice(i,j)}
 const factory=new Function('_this','objects','_frustum','_projScreenMatrix','_vector4','currentRenderState','currentRenderList',
  'DoubleSide','BackSide','FrontSide',cut('function projectObject( object, camera, groupOrder, sortObjects )','function renderScene(')+
  cut('function renderObjects( renderList, scene, camera )','function getProgram(')+'\n return {projectObject,renderObjects}')
 const countRange=new Function('geometry','group','index','rangeFactor',
  cut('const drawRange = geometry.drawRange;','bindingStates.setup( object, material, program, geometry, index );')+'\nreturn [drawStart,drawCount]')
 const objects={update(o){return o.geometry}}
 class CommandRenderer extends globalThis.CPUOnly{
  constructor(...args){
   super(...args)
   this.info=WebGLInfo(gl)
   this.capabilities.maxTextureSize=8192
   Object.assign(this.state,{setBlending:noop,setScissorTest:noop,viewport:noop})
   Object.assign(this.state.buffers.depth,{getReversed:()=>false,setTest:noop})
   this.state.buffers.color={setClear:noop}
   this.shadowMap=new WebGLShadowMap(this,objects,this.capabilities)
   this.list=WebGLRenderList()
   this.f=new T.Frustum();this.vp=new T.Matrix4()
   this.shadows=[]
   this.functions=factory(this,objects,this.f,this.vp,new T.Vector4(),{pushLight:noop,pushShadow:l=>this.shadows.push(l)},
      this.list,T.DoubleSide,T.BackSide,T.FrontSide)
  }
  getActiveCubeFace(){return 0}
  getActiveMipmapLevel(){return 0}
  render(scene,camera){
   assert(camera.isCamera&&!camera.isArrayCamera&&(!scene.background||scene.background.isColor)&&!scene.overrideMaterial&&this.sortObjects)
   const which=camera.isOrthographicCamera?'grade':this.getRenderTarget()?'mirror':'main'
   if(scene.matrixWorldAutoUpdate)scene.updateMatrixWorld()
   if(camera.parent===null&&camera.matrixWorldAutoUpdate)camera.updateMatrixWorld()
   if(scene.isScene)scene.onBeforeRender(this,scene,camera,this.getRenderTarget())
   this.vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
   this.f.setFromProjectionMatrix(this.vp,T.WebGLCoordinateSystem,camera.reversedDepth)
   this.shadows.length=0;this.list.init()
   this.functions.projectObject(scene,camera,0,this.sortObjects)
   this.list.finish();this.list.sort(null,null)
   assert.equal(this.list.transmissive.length,0)
   this.info.render.frame++
   observe.begin(which,scene,camera,this)
   this.layer='shadow'
   this.shadowMap.render(this.shadows,scene,camera)
   this.layer=which
   assert(!this.info.autoReset)
   this.functions.renderObjects(this.list.opaque,scene,camera)
   this.functions.renderObjects(this.list.transparent,scene,camera)
   if(scene.isScene)scene.onAfterRender(this,scene,camera)
   observe.end(which,scene,camera,this)
  }
  renderBufferDirect(cam,scene,g,m,o,group){
   assert(!o.isBatchedMesh&&!m.wireframe)
   const range=countRange(g,group,g.index,1)
   if(!range)return
   const [start,count]=range
   const n=o.isInstancedMesh?o.count:g.isInstancedBufferGeometry?Math.min(g.instanceCount,g._maxInstanceCount??Infinity):1
   if(!n)return
   assert(Number.isInteger(n)&&Number.isInteger(count))
   const mode=o.isMesh||o.isSprite?gl.TRIANGLES:o.isPoints?gl.POINTS:o.isLineSegments?gl.LINES:o.isLineLoop?gl.LINE_LOOP:gl.LINE_STRIP
   this.info.update(count,mode,n)
   observe.draw(this.layer,cam,g,m,o,group,start,count,n,mode===gl.TRIANGLES?count*n/3:0,T,this)
  }
 }
 globalThis.CPUOnly=CommandRenderer
 return pins
}
