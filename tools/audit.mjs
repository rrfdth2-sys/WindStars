import {NodeIO} from '@gltf-transform/core'
import {EXTMeshoptCompression} from '@gltf-transform/extensions'
import {MeshoptDecoder} from 'meshoptimizer'
import assert from 'node:assert/strict'
await MeshoptDecoder.ready
const io=new NodeIO().registerExtensions([EXTMeshoptCompression]).registerDependencies({'meshopt.decoder':MeshoptDecoder})
for(const file of ['liora','pavilion','pavilion-far']){
 const root=(await io.read('public/'+file+'.glb')).getRoot()
 const mesh=root.listMeshes()[0].listPrimitives()[0]
 const pos=mesh.getAttribute('POSITION')
 console.log(file,pos.getCount(),'vertices,',mesh.getIndices().getCount()/3,'triangles')
 assert(pos.getArray().every(Number.isFinite))
 assert(mesh.getIndices().getArray().every(i=>i<pos.getCount()))
 if(file!=='liora')continue
 const joints=root.listSkins()[0].listJoints()
 const clips=root.listAnimations()
 console.log(joints.length,'joints',clips.map(a=>a.getName()))
 assert(clips.length===28&&new Set(clips.map(a=>a.getName())).size===clips.length)
 const weights=mesh.getAttribute('WEIGHTS_0'),ids=mesh.getAttribute('JOINTS_0')
 let blended=0,err=0
 for(let i=0;i<pos.getCount();i++){
 const w=weights.getElement(i,[])
 if(w.filter(v=>v>.001).length>1)blended++
 err=Math.max(err,Math.abs(w.reduce((a,b)=>a+b)-1))
 assert(ids.getElement(i,[]).every(n=>n<joints.length))
 }
 assert(err<.005&&blended>0)
 for(let clip of clips)for(let s of clip.listSamplers()){
 assert(s.getOutput().getArray().every(Number.isFinite))
 assert(s.getInput().getCount()===s.getOutput().getCount())
 }
 console.log('Blended vertices',blended,'max weight error',err)
}
