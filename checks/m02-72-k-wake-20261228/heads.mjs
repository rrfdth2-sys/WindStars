// Run from the verified K/coach via esbuild stdin. Geometry only. No world.
import assert from "node:assert/strict"
import {readFileSync} from "node:fs"
import {createHash} from "node:crypto"
import {BoxGeometry,Group,Matrix4,Vector3} from "three"
import {compileFixedRailLane} from "./src/cartography/rail-line"
import {mountRailTrack} from "./src/cartography/rail-fixed-track"
import {railSteels} from "./src/cartography/rail-volume"
const sha=x=>createHash("sha256").update(x).digest("hex")
const mapPath="studio/examples/m02/ridge-tide-link.candidate.json"
const pin={
 "rail-line":"05d0301bf6f1ea6cabf6b0d8cf5db773172a7897fc60892552c9ea7a9a219e38",
 "rail-volume":"8b3fa6055690198327b3f0bc90c54f62239a7586bc92dd610aba3487b087d025",
 "rail-fixed-track":"869da0038e74900a03f7063fa4ba4fba22f2fc269da37c56e3c233525ac644e9",
 "m02-measured-heads":"9b2613d280369e3a02784f8181d246f2df3d8d33ee39757642f1069cfb9974ed",
 "m02-return-shared-mesh":"9b48d6c53aa5f04910771e490c2c3e567be75f0d03fd4ac2b2fc4ddbcee1d4e8"}
for(const [k,h] of Object.entries(pin))assert.equal(sha(readFileSync("src/cartography/"+k+".ts")),h)
const raw=readFileSync(mapPath)
assert.equal(sha(raw),"3ef3c4e70223d483f389a064224ad93f11b0d702b59cefde8617fc266ef3fa9e")
const upper=JSON.parse(raw).map.runs.find(r=>r.id==="m02.ridge-tide.high")
const lane=compileFixedRailLane("main",upper.edges,upper.maxGrade,upper.minRadiusM,0)
const rows=readFileSync(process.argv[2],"utf8").trim().split("\n").map(s=>JSON.parse(s))
const observed=rows.find(r=>r.n===4334).dropped
const names=["m02.ridge-tide.a8","m02.ridge-tide.a7"]
const parts=names.map(()=>[]),head=railSteels.at(-1)
mountRailTrack({gaugeM:upper.gaugeM,routes:{main:lane,siding:lane}},[],()=>false,true,null,p=>{
 const i=names.indexOf(p.id)
 if(i>=0&&p.kind==="steel"&&p.color===head.color){
  assert.equal(p.size[1],head.height)
  assert.equal(p.size[2],head.width)
  parts[i].push(p)
 }
},new Group())
for(const [i,boxes] of parts.entries()){
 assert.equal(boxes.length,56)
 const positions=[],indices=[]
 for(const b of boxes){
  const shape=new BoxGeometry(1,1,1),base=positions.length/3
  shape.applyMatrix4(new Matrix4().compose(b.position,b.rotation,new Vector3(...b.size)))
  positions.push(...shape.getAttribute("position").array)
  for(const j of shape.index.array)indices.push(j+base)
  shape.dispose()
 }
 const h=sha(JSON.stringify([positions,indices])),c=observed[i]
 assert.equal(c.vertices*3,positions.length)
 assert.equal(c.triangles*3,indices.length)
 assert.equal(h,c.geometry)
 console.log(c.h,names[i],h)
}
