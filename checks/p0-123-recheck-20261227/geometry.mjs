// Reproject recorded Web positions onto the existing alignment and candidate deck.
// Offline geometry only. Does not run or move a car, open a browser or write game files.
import {readFileSync as read} from 'node:fs'
import {resolve,join} from 'node:path'
import {createRequire} from 'node:module'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const [B,W,rows]=process.argv.slice(2).map(f=>resolve(f)),req=createRequire(join(B,'package.json'))
const T=req('three'),sha=b=>createHash('sha256').update(b).digest('hex')
const input=read(join(W,'v01f/return-closed.json'))
assert.equal(sha(input),'33c3546382de0fc80de75d4b37e500555c8a88d14a4898dff21b6969fe6b0868')
const archive=JSON.parse(input)
function load(name){
 const path=join(B,'src/cartography',name+'.ts'),mod={exports:{}}
 const built=req('esbuild').buildSync({entryPoints:[path],bundle:true,platform:'node',format:'cjs',write:false,mainFields:['module','main'],external:['three']})
 new Function('module','exports','require',built.outputFiles[0].text)(mod,mod.exports,req)
 return mod.exports
}
const {compileFixedRailLane}=load('rail-line'),{railFrame,bogieOffsets}=load('rail-volume')
const {planReturnBands}=load('m02-return-bands.local')
const bands=planReturnBands(archive.sections)
const geo=JSON.parse(read(join(B,'studio/examples/m02/jade-west-return.geometry.json')))
const lane=e=>compileFixedRailLane('main',e,.16,6,0)
const cold=lane(archive.sections.flatMap(q=>q.edges)),west=lane(geo.map.runs[0].edges)
const section=archive.sections[3],before=lane(archive.sections.slice(0,3).flatMap(q=>q.edges))
assert.equal(section.id,'jade-buffer-bore');assert(Math.abs(before.lengthM-20.294010937214384)<1e-9)
const parts=section.partGroups.flat().filter(p=>p.role==='founded-bed'),decks=parts.map(p=>bands.get(p.id)).filter(Boolean)
assert.equal(decks.length,2);assert.equal(parts.filter(p=>bands.has(p.id)).length,23)
const triangleList=[]
for(const q of decks){
 for(let j=0;j<q.indices.length;j+=3){
  const points=[0,1,2].map(h=>new T.Vector3().fromArray(q.positions,q.indices[j+h]*3))
  const n=new T.Triangle(...points).getNormal(new T.Vector3())
  if(Math.abs(n.y)>.85)triangleList.push({points,name:q.id})
 }
}
function hit(pos){
 const ray=new T.Ray(pos.clone().add(new T.Vector3(0,1,0)),new T.Vector3(0,-1,0))
 let best=null
 for(const f of triangleList){
  const q=ray.intersectTriangle(...f.points,false,new T.Vector3())
  if(q&&(!best||q.y>best.y))best={name:f.name,y:q.y}
 }
 return best
}
const at=progress=>{
 const v=progress<0?west.at(west.lengthM+progress):cold.at(progress)
 return railFrame({...v,tangent:v.tangent.map(x=>-x),bankRad:-v.bankRad})
}
const observed=read(rows,'utf8').trim().split('\n').map(s=>JSON.parse(s))
let maxCart=0,maxSeat=0,first=null,firstPair=null,last=null,under=0,under4=0,seated=0,entry=null,sectionEntry=null
const heights=[],regions=new Set(),labels=[]
for(const f of observed){
 const m=f.jade.markers[2]-f.stock[1][1],fr=at(m)
 const err=fr.p.distanceTo(new T.Vector3(...f.cart));maxCart=Math.max(err,maxCart)
 if(f.phase==='ride'){
   seated++
   const seat=new T.Vector3(-.18,.999,0).applyQuaternion(fr.q).add(fr.p)
   maxSeat=Math.max(maxSeat,seat.distanceTo(new T.Vector3(...f.xyz)))
 }
 const point=[f.n,m]
 if(m>=0&&!entry)entry=point
 if(m>=before.lengthM&&!sectionEntry)sectionEntry=point
 const deck=hit(new T.Vector3(...f.cart)),axles=[]
 for(const b of bogieOffsets)for(const side of [-.53,.53]){
   const ff=at(m+b)
   axles.push(!!hit(ff.p.clone().addScaledVector(ff.right,side)))
 }
 if(deck){
   under++;first??=point;last=point;regions.add(deck.name);heights.push(f.cart[1]-deck.y)
 }
 if(axles.every(Boolean)){under4++;firstPair??=point}
 labels.push([f.n,!!deck,axles.filter(Boolean).length])
}
const result={frames:observed.length,seated,firstPort:entry,sectionEntry,firstAboveBand:first,firstFourAboveBand:firstPair,lastAboveBand:last,centerFrames:under,fourFrames:under4,
  centerHeightRange:heights.length?[Math.min(...heights),Math.max(...heights)]:null,crossedBands:regions.size,maxCartM:maxCart,maxSeatM:maxSeat,deckSection:section.id,sectionStart:before.lengthM,aboveHash:sha(JSON.stringify(labels))}
console.log(JSON.stringify(result,null,2))
assert(maxCart<.00001&&maxSeat<1e-7)
