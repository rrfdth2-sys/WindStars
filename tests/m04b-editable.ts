import type {makeRelief} from '../src/cartography/m04b-lamina.local'
import {writeFileSync} from 'node:fs'
import * as T from 'three'
import assert from 'node:assert/strict'

type Group=ReturnType<typeof makeRelief>
/** Private construction copy of only the added meshes. No scene, donor or save export. */
export function editableSource(path:string,made:Group,world:object,additions:any[]){
 const assets=new Map<T.BufferGeometry,string>()
 const definitions:Record<string,unknown>={}
 const tiles=made.tiles.map(({lod},i)=>{
   const levels=lod.levels.slice(0,2).map(({object},j)=>{
     const meshes=object.children.map(o=>{
       assert(o instanceof T.Mesh&&o.geometry.userData.parts&&!o.geometry.index)
       const g=o.geometry
       let key=assets.get(g)
       if(!key){
         key='local-'+assets.size
         assets.set(g,key)
         const {position,color,mineralLift}=g.attributes
         definitions[key]={positions:[...position.array],packedColor:[...color.array],lift:[...mineralLift.array],parts:g.userData.parts}
       }
       const copies=[]
       for(let c=0;c<(o instanceof T.InstancedMesh?o.count:1);c++){
         const transform=new T.Matrix4(),tint=new T.Color(0xffffff)
         if(o instanceof T.InstancedMesh){o.getMatrixAt(c,transform);o.getColorAt(c,tint)}
         copies.push({matrix:transform.toArray(),tint:tint.toArray()})
       }
       return {name:o.name,key,copies}
     })
     const {triangles,worldAABB}=additions[i].levels[j]
     return {name:object.name,meshes,triangles,worldAABB}
   })
   return {id:lod.userData.id,meta:lod.userData,matrix:lod.matrixWorld.toArray(),levels}
 })
 assert.equal(assets.size,2+2*tiles.length)
 writeFileSync(path,JSON.stringify({schema:'windstars.m04b.editable.1',world,tiles,definitions}),{flag:'wx',mode:0o600})
}
