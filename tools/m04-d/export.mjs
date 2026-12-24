// Export only self-authored geometry. No third-party model or world is included.
import {createServer} from 'vite'
import {writeFileSync,readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'

const output=process.argv[2]
assert(output,'Supply a private output path')
const source='src/preview/m04-d/art.ts'
const v=await createServer({configFile:false,mode:'production',logLevel:'error',
  cacheDir:resolve('.m04d-cache'),server:{middlewareMode:true,watch:null,hmr:false},optimizeDeps:{noDiscovery:true,include:[]}})
try{
 const {wing}=await v.ssrLoadModule('/'+source)
 const r=JSON.parse(readFileSync('src/preview/m04-d/swallow-pass.generated.json'))
 const objects=[]
 function append(name,pivot,a){
   const parts=a.parts.map((part,i)=>{
     const first=part.start, end=a.parts[i+1]?.start??a.fire.length/3
     assert(first<end)
     return {name:part.name,vertices:a.vertices.slice(first*9,end*9),
       colors:a.colors.slice(first*9,end*9),fire:a.fire.slice(first*3,end*3)}
   })
   const g=a.geometry()
   assert([...g.attributes.position.array,...g.attributes.normal.array].every(Number.isFinite))
   const tris=g.attributes.position.count/3
   const box=[g.boundingBox.min.toArray(),g.boundingBox.max.toArray()]
   console.log(name,tris,box)
   objects.push({name,pivot,parts,tris,box})
   g.dispose()
 }
 for(const w of r.wings)for(const coarse of [false,true])
   append('燕翼.'+(w.side===1?'近':'远')+(coarse?'.LOD1':'.LOD0'),w.pivot,wing(w,coarse))
 const origin=r.wings[0].pivot
 const data={schema:1,units:'m',source:createHash('sha256').update(readFileSync(source)).digest('hex'),
   origin,camera:r.sight,target:r.wings[0].center,objects}
 writeFileSync(output,JSON.stringify(data,(_,v)=>typeof v==='number'?+v.toFixed(8):v))
}finally{await v.close()}
