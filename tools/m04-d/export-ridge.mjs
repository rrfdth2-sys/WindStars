// The editable silk is a generated visual object only. The registered terrain
// function is sampled in place. No terrain meshes, GLB or foliage are exported.
import {boot,hash,json} from '../../tests/m04-d/world.mjs'
import {readFileSync as read,writeFileSync as write} from 'node:fs'
import assert from 'node:assert/strict'
const output=process.argv[2]
assert(output,'private output required')
const h=await boot({probeOnly:true})
try{
 const {scroll}=await h.mod('preview/m04-d/ridge-cloth')
 const r=json('src/preview/m04-d/ridge-dye.generated.json')
 const a=scroll(h.floor),g=a.geometry(),origin=r.scroll.at
 const parts=a.parts.map((p,i)=>{
   const j=a.parts[i+1]?.start??a.fire.length/3
   return {name:p.name,vertices:a.vertices.slice(9*p.start,9*j),colors:a.colors.slice(9*p.start,9*j),
     fire:a.fire.slice(3*p.start,3*j)}
 })
 const objects=[{name:r.scroll.title+'.LOD0',pivot:origin,parts,tris:g.attributes.position.count/3,
   box:[g.boundingBox.min.toArray(),g.boundingBox.max.toArray()]}]
 const data={schema:1,units:'m',source:hash(read('src/preview/m04-d/ridge-cloth.ts')),origin,
   camera:[origin[0]+9.8,origin[1]+10.8,origin[2]+.01],target:origin,objects}
 write(output,JSON.stringify(data,(_,v)=>typeof v==='number'?+v.toFixed(8):v))
 console.log('silk',objects[0].tris,objects[0].box)
 g.dispose()
}finally{await h.v.close()}
