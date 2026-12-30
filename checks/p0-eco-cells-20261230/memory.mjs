// Memory-only diagnostic. Do not use these invocations for runtime measurements.
import {writeSync} from "node:fs"
import {createHash} from "node:crypto"
const [dir,label]=process.argv.slice(2)
const receipt=JSON.parse(read(join(dir,"receipt.json"))),checks=JSON.parse(read(join(dir,"checked.json")))
const source=label==="B"?checks.candidate:checks.stock
let entries=0
const probe={name:"pin-memory-input",enforce:"pre",transform(text,id){
 if(id.endsWith("/src/eco.ts")){
  assert.equal(++entries,1)
  assert.equal(createHash("sha256").update(text).digest("hex"),source)
 }
 return null
}}
await withHost(null,null,async({mod,waters,T})=>{
 const {undergrowth}=await mod("eco")
 assert.equal(entries,1)
 const scene=new T.Scene(),eco=undergrowth(scene)
 if(waters.ports.length)(await mod("cartography/water/bank-roots")).shieldBanks(scene,waters)
 const pts=receipt.cameraXZ
 for(let i=0;i<2;i++)for(const [x,z] of pts)eco(x,z,2)
 for(const [x,z] of pts.slice(0,16))eco(x,z,2)
 const [x,z]=pts[16]
 global.gc()
 writeSync(1,"ECO_BEGIN\n")
 global.gc()
 const before=process.memoryUsage()
 eco(x,z,2)
 const after=process.memoryUsage()
 global.gc()
 writeSync(1,"ECO_END\n")
 global.gc()
 const retained=process.memoryUsage()
 const bytes=scene.children.reduce((n,m)=>n+[m.geometry.index,...Object.values(m.geometry.attributes)].reduce((a,b)=>a+b.array.byteLength,0),0)
 assert.equal(bytes,6543436)
 writeSync(1,"ECO_DATA "+JSON.stringify({label,source,before,after,retained,bytes})+"\n")
},"field")
