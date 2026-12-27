// Read-only geometry rejection test on the original segment. No new host route, ride or save.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {createHash} from 'node:crypto'
import {mkdirSync, symlinkSync, readFileSync, writeFileSync} from 'node:fs'
import {resolve, join} from 'node:path'
import {pathToFileURL} from 'node:url'
process.umask(0o077)
const [root,out]=process.argv.slice(2).map(x=>resolve(x))
const hash=b=>createHash('sha256').update(b).digest('hex')
const files={
 'studio/examples/m02/silver-foothills.earthwork.json':'b23da4199b00a1949c24685118af967e798a46451520481de229307a335fa4c5',
 'studio/examples/m02/silver-foothills.route.json':'047e651407c8af895b4e5455e420009c4fd4ec476e25c18e95bf0c8e588fccc7',
 'src/cartography/m02-earthwork-mount.ts':'a4e3a132abbb438a28a7fef5857392e87a63aac136e39882329443fc4fe20dc5',
 'src/cartography/rail-fixed-track.ts':'869da0038e74900a03f7063fa4ba4fba22f2fc269da37c56e3c233525ac644e9',
 'src/cartography/rail-volume.ts':'8b3fa6055690198327b3f0bc90c54f62239a7586bc92dd610aba3487b087d025',
 'src/cartography/rail-line.ts':'05d0301bf6f1ea6cabf6b0d8cf5db773172a7897fc60892552c9ea7a9a219e38',
 'src/cartography/m02-world-ride.ts':'8b1f7e4df88c020b7166c9c3af9ae254a3ae014d855673188762ed1741bc498b',
 'src/physics.ts':'e01b862a1ed54a67ec2bceabf92f138a50aa686a14ae970ff0e0add41790f00a'
}
const read=k=>readFileSync(join(root,k))
for(const [k,h] of Object.entries(files))assert.equal(hash(read(k)),h)
const json=k=>JSON.parse(read('studio/examples/m02/silver-foothills.'+k+'.json'))
const data=json('earthwork'),map=json('route').map,run=map.runs[0]
assert.equal(map.runs.length,1)
assert(!map.devices.length&&run.layer==='L0'&&map.stops.length===1)
const radius=+read('src/physics.ts').toString().match(/C\.capsule\(0\.56, ([.\d]+)\)/)[1]
const transfer=+read('src/cartography/m02-world-ride.ts').toString().match(/const cargo=new R\.Capsule\(\.545,([.\d]+)\)/)[1]
assert(radius===.3&&transfer===.287)
mkdirSync(out)
symlinkSync(join(root,'node_modules'),join(out,'node_modules'),'dir')
const require=createRequire(join(root,'package.json'))
const bundle=join(out,'geometry.mjs')
require('esbuild').buildSync({
  stdin:{contents:`export * as T from 'three';export {default as R} from '@dimforge/rapier3d-compat';
    export {compileFixedRailLane} from './rail-line';export {railFrame} from './rail-volume';
    export {mountRailTrack} from './rail-fixed-track';export {mountM02Earthwork} from './m02-earthwork-mount'`,
    resolveDir:join(root,'src/cartography')},alias:{'@dimforge/rapier3d-compat':join(root,'node_modules/@dimforge/rapier3d-compat/rapier.es.js')},packages:'external',platform:'node',format:'esm',bundle:true,outfile:bundle
})
const {T,R,mountM02Earthwork,mountRailTrack,railFrame,compileFixedRailLane}=await import(pathToFileURL(bundle))
await R.init()
const w=new R.World({x:0,y:-9.81,z:0})
try{
 const scene=new T.Scene(),parts=[]
 const lane=compileFixedRailLane('main',run.edges,run.maxGrade,run.minRadiusM,0)
 assert(Math.abs(lane.lengthM-data.measuredLengthM)<1e-6)
 const strip=data.strips.find(s=>s.kind==='formation')
 const owned=mountM02Earthwork(scene,{world:w},[strip],[],true)
 assert.equal(owned.supports.size,2)
 const [top]=owned.supports
 const mesh=scene.getObjectByName(strip.id+'.top')
 assert.deepEqual(top.vertices(),mesh.geometry.attributes.position.array)
 assert.deepEqual(Array.from(top.indices()),Array.from(mesh.geometry.index.array))
 const line={routes:{main:lane,siding:lane},gaugeM:run.gaugeM}
 mountRailTrack(line,[],()=>false,true,null,p=>parts.push(p),scene)
 const beds=parts.filter(p=>p.kind==='bed'),ties=parts.filter(p=>p.kind==='tie')
 const bedWidths=[...new Set(beds.map(b=>b.size[2]))].sort()
 assert.deepEqual(bedWidths,[1.83,2.1])
 const tieWidth=Math.max(...ties.map(t=>t.size[2]))
 assert.equal(tieWidth,1.72)
 const V=T.Vector3,down=new V(0,-1,0)
 const sample=v=>{
   const hit=w.castRayAndGetNormal(new R.Ray(v.clone().addScaledVector(down,-.30),down),.48,true,undefined,undefined,undefined,undefined,c=>c.handle===top.handle)
   return hit&&Math.abs(hit.timeOfImpact-.30)<.09&&hit.normal.y>=.84 ? hit.normal.y : null
 }
 const evidence=[],rows=strip.rows.length
 // Exclude the start platform, its approaches and the boundary. This is only a necessary width test.
 for(let i=1;i<rows-1;i++){
  const s=lane.lengthM*i/(rows-1)
  if(s<8||s>lane.lengthM-2)continue
  const {left,right}=strip.rows[i],f=railFrame(lane.at(s))
  const middle=new V(...left).lerp(new V(...right),.5)
  const lateral=new V(...right).sub(new V(...left)).normalize()
  assert(lateral.dot(f.right)>.999&&Math.abs(middle.clone().sub(f.p).dot(f.right))<.001)
  for(const sign of [-1,1]){
   const outer=new V(...(sign<0?left:right)).sub(f.p).dot(f.right)*sign
   // Use the narrower *upper* bed, even ignoring the wider foundation.
   const stripM=outer-bedWidths[0]/2
   const point=middle.clone().addScaledVector(lateral,sign*(outer+bedWidths[0]/2)/2)
   const inward=point.clone().addScaledVector(lateral,-sign*radius)
   const outward=point.clone().addScaledVector(lateral,sign*radius)
   const normalY=sample(point),inner=sample(inward),edge=sample(outward)
   const clear=!w.intersectionWithShape(point.clone().add(new V(0,.922,0)),new T.Quaternion(),new R.Capsule(.545,transfer))
   evidence.push({i,s,sign,outer,stripM,normalY,inner,edge,clear,
    widthOK:stripM>=2*radius,transferWidthOK:stripM>=2*transfer,tieOnlyWidthOK:outer-tieWidth/2>=2*transfer})
  }
 }
 const count=k=>evidence.filter(r=>r[k]).length,span=k=>[Math.min(...evidence.map(r=>r[k])),Math.max(...evidence.map(r=>r[k]))]
 const summary={status:'REJECT_OFF_PLATFORM',scope:'isolated original formation mesh, visible rail footprint and owned Rapier geometry only',
  run:run.id,lengthM:lane.lengthM,countRows:rows,rangeM:span('s'),sides:evidence.length,sectionStepM:lane.lengthM/(rows-1),
  topTriangles:top.indices().length/3,meshMatchesCollider:true,bedWidths,tieWidth,radius,transfer,centerHits:count('normalY'),centerClear:count('clear'),
  innerHits:count('inner'),outerHits:count('edge'),centerNormalY:span('normalY'),upperBedMarginM:span('stripM'),
  fitsStanding:count('widthOK'),fitsTransfer:count('transferWidthOK'),fitsEvenIgnoringBedAtFullTieWidth:count('tieOnlyWidthOK'),
  samplesSha256:hash(JSON.stringify(evidence)),fullWorld:false,authority:false,changes:0}
 assert(evidence.length>250&&summary.centerHits>250&&summary.outerHits===0)
 assert(!summary.fitsStanding&&!summary.fitsTransfer&&!summary.fitsEvenIgnoringBedAtFullTieWidth)
 writeFileSync(join(out,'geometry.local.json'),JSON.stringify(evidence),{flag:'wx'})
 writeFileSync(join(out,'summary.json'),JSON.stringify(summary,null,2)+'\n',{flag:'wx'})
 console.log(JSON.stringify(summary))
}finally{w.free()}
