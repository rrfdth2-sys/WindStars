import * as T from 'three'
import {views,pan,projection} from './m04b-views.local'
import type {makeRelief} from './m04b-lamina.local'

type Request={name:string;mode:'pair'|'steady'|'pan';on:boolean}
type Active=Request&{frame:number;rows:Record<string,unknown>[]}
type Draw={tile:string;lod:string;batch:string;triangles:number}
type Snapshot={calls:number;triangles:number;points:number;lines:number}
const check=(ok:unknown,reason:string)=>{if(!ok)throw Error('M04-B measurement: '+reason)}

/** Only compiled by the instrumented Web test. Uses the full game's actual
 * camera, renderer, light pool and gestures. Never takes a physics handle. */
export function instrumentDryMine(canvas:HTMLCanvasElement,renderer:T.WebGLRenderer,scene:T.Scene,
 camera:T.PerspectiveCamera,made:ReturnType<typeof makeRelief>){
 const {root}=made,backup=camera.clone()
 let current:Active|null=null,rendering:Active|null=null
 let draws:Draw[]=[],prefix:Snapshot
 const counts=()=>{
   const {calls,triangles,points,lines}=renderer.info.render
   return {calls,triangles,points,lines}
 }
 const lights=()=>{
   let total=0,active=0
   scene.traverse(o=>{if(o instanceof T.PointLight)total++})
   scene.traverseVisible(o=>{if(o instanceof T.PointLight&&o.intensity>0)active++})
   return {total,active}
 }
 for(const {lod} of made.tiles)lod.traverse(o=>{
   if(!(o instanceof T.Mesh))return
   const triangles=o.geometry.attributes.position.count/3*(o instanceof T.InstancedMesh?o.count:1)
   const row={tile:lod.name,lod:o.parent!.name,batch:o.name,triangles}
   o.onAfterRender=()=>{if(rendering)draws.push(row)}
 })
 canvas.dataset.m04bSurvey=JSON.stringify({schema:'windstars.m04b.frame.1',views,pan,projection})
 canvas.addEventListener('m04b-measure',event=>{
   const r=(event as CustomEvent<Request>).detail
   if(current||!r||typeof r.on!=='boolean'||!['pair','steady','pan'].includes(r.mode)||
     !views.some(p=>p.name===r.name))return
   current={...r,frame:-2,rows:[]}
 })
 const pose=(r:Active)=>r.mode==='pan'?pan[Math.max(0,r.frame)]:views.find(p=>p.name===r.name)!
 const emit=(result:unknown)=>{
   current=rendering=null
   root.visible=true
   canvas.dispatchEvent(new CustomEvent('m04b-result',{detail:result}))
 }
 return {
  place(quality:number){
   if(!current)return
   const {width,height,near,far,fov}=projection
   check(quality===0&&canvas.width===width&&canvas.height===height,'fixed low quality or backing buffer changed')
   check(!renderer.info.autoReset&&!renderer.shadowMap.enabled,'requires R8 cumulative frame counters and Q0')
   const p=pose(current)
   backup.copy(camera)
   camera.position.fromArray(p.eye)
   camera.lookAt(new T.Vector3(...p.aim))
   camera.near=near;camera.far=far;camera.fov=fov;camera.zoom=1;camera.aspect=width/height
   camera.updateProjectionMatrix();camera.updateMatrixWorld(true)
   root.visible=current.mode==='pair'?false:current.on
   draws=[];rendering=current
  },
  beforeMain(){
   if(rendering)prefix=counts()
  },
  after(now:number,ms:number,hour:number,time:number,p:T.Vector3){
   const r=rendering
   if(!r)return
   try{
    if(r.frame<0){r.frame++;return}
    const q=pose(r)
    check(q.eye.every((x,i)=>Math.abs(camera.position.getComponent(i)-x)<1e-5),'camera drift')
    const view={name:q.name,eye:q.eye,aim:q.aim,frameStartMs:now,player:p.toArray(),hour,time}
    const allPass=counts(),onscreen=draws.slice()
    if(r.mode==='pair'){
      // Low-quality underground views have no shadow, mirror or grade pass.
      // Fail rather than silently lose a newly introduced prepass.
      check(prefix.calls===0&&!onscreen.length&&camera.position.y<0&&renderer.getRenderTarget()===null,'unexpected extra pass')
      const original={allPass,lights:lights(),png:canvas.toDataURL('image/png')}
      const previous={...renderer.info.render}
      let enabled
      try{
        root.visible=true;draws=[];renderer.info.reset()
        renderer.render(scene,camera)
        enabled={allPass:counts(),lights:lights(),draws,png:canvas.toDataURL('image/png')}
      }finally{Object.assign(renderer.info.render,previous)}
      emit({view,original,enabled,prefix})
    }else{
      // Attribute the next rAF interval to the frame that just finished.
      // No PNG readbacks or duplicate renders during this window.
      if(r.rows.length)r.rows[r.rows.length-1].intervalMs=ms
      r.rows.push({...view,prefix,allPass,onscreen})
      if(++r.frame===(r.mode==='pan'?pan.length:8)){
        const out={mode:r.mode,on:r.on,rows:r.rows,lights:lights()}
        emit(out)
      }
    }
   }finally{camera.copy(backup);rendering=null}
  }
 }
}
