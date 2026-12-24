import R from '@dimforge/rapier3d-compat'
import * as T from 'three'
import assert from 'node:assert/strict'
import {surveyWall,type makeRelief} from '../src/cartography/m04b-lamina.local'
import type {WallSite} from '../studio/forge/m04b-relief'

type P=T.Vector3
type Tile=ReturnType<typeof makeRelief>['tiles'][number]
type Part={first:number;count:number;role:string;name:string}
type Patch={id:string;role:string;facets:T.Triangle[];bounds:T.Box3}
const v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const n=(x:number)=>+x.toFixed(6)
const pack=(box:T.Box3)=>[box.min.toArray().map(n),box.max.toArray().map(n)]
const inside=new T.Vector3(),dir=v(),edge=new T.Ray()
function pierces(a:P,b:P,triangle:T.Triangle){
 const len=dir.subVectors(b,a).length()
 if(!len)return false
 edge.set(a,dir.normalize())
 return !!edge.intersectTriangle(triangle.a,triangle.b,triangle.c,false,inside)&&inside.distanceTo(a)<=len+1e-7
}
const cross=(a:T.Triangle,b:T.Triangle)=>pierces(a.a,a.b,b)||pierces(a.b,a.c,b)||pierces(a.c,a.a,b)
const joins=(lhs:Patch,rhs:Patch)=>lhs.bounds.intersectsBox(rhs.bounds)&&lhs.facets.some(a=>rhs.bounds.intersectsTriangle(a)&&
 rhs.facets.some(b=>lhs.bounds.intersectsTriangle(b)&&(cross(a,b)||cross(b,a))))
function patch(id:string,role:string,facets:T.Triangle[]):Patch{
 const bounds=new T.Box3()
 for(const t of facets)for(const p of [t.a,t.b,t.c])bounds.expandByPoint(p)
 return {id,role,facets,bounds}
}
function materialize(mesh:T.Mesh,site:WallSite){
 const records:Patch[]=[]
 const {geometry:g}=mesh,p=g.attributes.position
 const inst=mesh instanceof T.InstancedMesh
 const box=(inst?mesh.boundingBox:g.boundingBox)?.clone().expandByScalar(1e-6)
 const sphere=(inst?mesh.boundingSphere:g.boundingSphere)
 assert(box&&sphere&&mesh.frustumCulled&&!mesh.castShadow&&!g.index)
 const m=new T.Matrix4()
 for(let copy=0;copy<(inst?mesh.count:1);copy++){
   if(inst)mesh.getMatrixAt(copy,m)
   assert(m.determinant()>0)
   const pt=(i:number)=>{
     const u=v().fromBufferAttribute(p,i).applyMatrix4(m)
     assert(box.containsPoint(u)&&sphere!.center.distanceTo(u)<=sphere!.radius+1e-6,'stale bounds '+mesh.name)
     return u
   }
   const records0=g.userData.parts as Part[]
   assert.equal(records0.reduce((a,p)=>a+p.count,0)*3,p.count)
   for(const {first,count,role,name} of records0){
     if(!count&&role==='vein')continue
     const triangles:T.Triangle[]=[]
     for(let i=3*first;i<(first+count)*3;i+=3){
       const face=new T.Triangle(pt(i),pt(i+1),pt(i+2))
       assert(face.getArea()>1e-10,'degenerate '+name)
       triangles.push(face)
     }
     assert(triangles.length>0)
     // Check the two separately stamped fins on each lamp independently.
     const pieces=role==='brass'?[triangles.slice(0,2),triangles.slice(2)]:[triangles]
     for(const [index,t] of pieces.entries()){
       const item=patch(name+(inst?'/'+copy:role==='brass'?'/'+index:''),role,t)
       assert(item.bounds.min.y>=site.walkingBand||role==='vein'&&item.bounds.max.z<=-.0029,
         'old walking band '+item.id)
       records.push(item)
     }
   }
 }
 return records
}
export function measureTile(shell:T.Mesh,site:WallSite,tile:Tile){
 const profile=surveyWall(shell,site)
 const original=patch('old-wall','original',profile.wall.map(t=>new T.Triangle(...t)))
 const {lod}=tile
 const levels=[],boxes:{name:string;box:T.Box3;role:string}[]=[],solid:T.Triangle[]=[]
 const actual=new T.Box3(),bounds=new T.Box3().setFromObject(lod,true).expandByScalar(1e-6)
 const matrix=lod.matrixWorld
 assert(lod.levels.length===3&&lod.levels[2].object.children.length===0)
 for(const {object,distance,hysteresis} of lod.levels.slice(0,2)){
   const parts=object.children.flatMap(mesh=>materialize(mesh as T.Mesh,site))
   const attached:Patch[]=[original],depth=new Map<Patch,number>([[original,0]])
   const stains=parts.filter(p=>p.role==='vein')
   const need=new Set(parts.filter(p=>p.role!=='vein'))
   const count=need.size
   let maxBias=0
   for(const p of stains)for(const t of p.facets){
     // The whole clipped polygon must belong to a single original wall facet.
     const err=Math.min(...original.facets.map(o=>Math.max(...[t.a,t.b,t.c].map(q=>{
       const point=q.clone();point.z-=.003
       return o.closestPointToPoint(point,inside).distanceTo(point)
     }))))
     assert(err<1e-6)
     maxBias=Math.max(maxBias,err+.003)
   }
   for(const current of attached)for(const other of need)if(joins(current,other)){
     need.delete(other);attached.push(other);depth.set(other,depth.get(current)!+1)
   }
   const loose=[...need].map(p=>p.id)
   const world=new T.Box3()
   let minShoulder=Infinity,outer=0
   for(const part of parts){
     const out=new T.Box3()
     if(part.role!=='vein'){
       minShoulder=Math.min(minShoulder,part.bounds.min.y)
       outer=Math.max(outer,part.bounds.max.z)
     }
     for(const t of part.facets){
       const points=[t.a,t.b,t.c].map(q=>q.clone().applyMatrix4(matrix))
       if(part.role!=='vein')solid.push(new T.Triangle(...points as [P,P,P]))
       for(const q of points)out.expandByPoint(q)
     }
     boxes.push({name:part.id,box:out,role:part.role})
     world.union(out)
   }
   actual.union(world)
   const g=object.children.map(mesh=>{
     const a=mesh as T.Mesh,instances=a instanceof T.InstancedMesh?a.count:1
     return {name:a.name,instances,triangles:a.geometry.attributes.position.count/3*instances}
   })
   const report={name:object.name,fromM:distance,hysteresis,geometry:g,eligibleMeshBatches:g.length,triangles:g.reduce((a,v)=>a+v.triangles,0),
    supportChecks:count,linked:attached.length-1,wallIntersections:[...depth.values()].filter(v=>v===1).length,
    maxChain:Math.max(...depth.values()),loose,stainPatches:stains.length,maxPaintBiasM:n(maxBias),minShoulderM:n(minShoulder),
    outerM:n(outer),worldAABB:pack(world)}
   levels.push(report)
   assert.equal(loose.length,0,'unsupported '+site.id+' '+object.name+' '+JSON.stringify(loose))
 }
 assert(bounds.containsBox(actual))
 const {aabb,...meta}=tile.lod.userData
 const report={...meta,role:'G04 decorative dry-wall relief only',sourceBed:site.sourceBed,worldAABB:pack(actual),
  worldMatrix:matrix.toArray().map(n),boundsVerified:true,levels,originalWallFacets:profile.wall.length,roofFacets:profile.roof.length,
  wallDepthM:[Math.min(...profile.samples.flatMap(t=>t.slice(2))),Math.max(...profile.samples.flatMap(t=>t.slice(2)))]}
 return {boxes,solid,actual,report}
}

import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {MINE_CART_PROFILE,SURFACE_PASSENGER_PROFILE} from '../src/cartography/m02-vehicle-profile'
import {studies} from '../src/cartography/active'
import type {host} from './m04b-runtime'
import {cellAt} from '../src/cartography/cells'

type H=Awaited<ReturnType<typeof host>>
type Result=ReturnType<typeof measureTile>
const gap=(a:T.Box3,b:T.Box3)=>Math.hypot(
 ...(['x','y','z'] as const).map(k=>Math.max(0,a.min[k]-b.max[k],b.min[k]-a.max[k])))
const xyz=(p:number[])=>v().fromArray(p)
const segment=(p:P,q:P)=>new T.Box3().setFromPoints([p,q])
const axes=v(0,.3,0),end=v(0,1.42,0)
function pathway(data:Result,history:number[][],site:WallSite){
 let min=Infinity,step=-1,id='',corridor=Infinity
 const width=site.profile==='karst'?2.2:1.6
 for(let i=0;i<history.length;i++){
   const p=xyz(history[i]),q=xyz(history[Math.max(0,i-1)])
   const path=segment(p.clone().add(axes),q.clone().add(end)).expandByPoint(p.clone().add(end)).expandByPoint(q.clone().add(axes))
   const corridorBox=segment(p,q).expandByVector(v(width*.5,0,width*.5))
   corridorBox.max.y+=1.72
   for(const part of data.boxes){
     const d=gap(part.box,path)-.3
     if(d<min){min=d;step=i;id=part.name}
     corridor=Math.min(corridor,gap(part.box,corridorBox))
   }
 }
 assert(min>=site.minPathClearance,'KCC route too close '+min)
 assert(corridor>=site.minPathClearance,'recipe width too close '+corridor)
 return {minPathClearance:n(min),minRoadEnvelopeGapM:n(corridor),roadWidthM:width,nearestPart:id,step:step+1,
  method:'Conservative swept 0.30 m radius KCC axis and full 1.72 m standing road box vs each actual near/far part AABB. Includes wall inlay.'}
}
const pins={
 below:'8183e91f2a7e38d22d307069af0e16e33cf4efe0201bb9243eebbfbc1f070391',
 surface:'b0911b8d37a33e49e09a3ff4c9d110f7775010e754053a675cd8799b91e8e46f'}
export function railGap(data:Result,atlas:string,sha:Function){
 const segments=[]
 const profiles=[MINE_CART_PROFILE,SURFACE_PASSENGER_PROFILE]
 const sweep=Math.max(...profiles.map(p=>Math.hypot(p.halfLongM+p.stopBufferM,p.halfSweepM,p.topSweepAboveRailM+p.railHeadAboveFrameM)))
 for(const [name,pin] of Object.entries(pins)){
   const bytes=readFileSync(join(atlas,name+'.json'))
   assert.equal(sha(bytes),pin)
   const table=JSON.parse(bytes.toString()) as Record<string,number[]>
   assert.equal(Object.keys(table).length,name==='below'?22:82)
   let min=Infinity,nearest='',nSeg=0,maxStep=0
   for(const [key,row] of Object.entries(table)){
     const a=[0,0,0,0]
     assert(row.length>=8&&row.length%4===0)
     let prev:P|undefined
     for(let i=0;i<row.length;i+=4){
       for(let j=0;j<4;j++)a[j]+=row[i+j]
       const p=v(a[1],a[2],a[3]).multiplyScalar(.0001)
       if(prev){
         const diff=gap(segment(prev,p),data.actual)
         maxStep=Math.max(maxStep,prev.distanceTo(p))
         if(diff<min){min=diff;nearest=key}
         nSeg++
       }
       prev=p
     }
   }
   // Segment boxes contain the full chords. Allow an additional 2 cm for the
   // pinned survey interpolation, then subtract a complete 3D profile sphere.
   assert(maxStep<.76&&min-sweep-.02>1)
   segments.push({name,sha256:pin,paths:Object.keys(table).length,segments:nSeg,maxStepM:n(maxStep),nearest,
     minChordBoxGapM:n(min),maxVehicleSphereM:n(sweep),minRemainingM:n(min-sweep-.02)})
 }
 const siding=studies[0].caveStudy!.fittings!.find(f=>f.id==='loading-bay')!
 assert.deepEqual([siding.at,siding.span,siding.along],[[-113.9,-96.84],6.48,'x'])
 const guide=new T.Box3(v(siding.at[0]-siding.span/2-.075,-9.73,siding.at[1]-.755),v(siding.at[0]+siding.span/2+.075,-9.67,siding.at[1]+.755))
 const inset=new T.Box3(v(-133.8,-9.73,-92.06),v(-86.2,-9.65,-89.94))
 const clear=(b:T.Box3)=>n(Math.min(...data.boxes.map(e=>gap(e.box,b))))
 // The static raised loading shelf includes wider edge rails than
 // the recessed guide. Include timber cheeks, parked hopper and posts.
 const [x,z]=siding.at,half=siding.span/2+.135
 const raised=new T.Box3(v(x-half,-9.7+2.23,z-.835),v(x+half,-9.7+4.32,z+.835))
 assert(clear(guide)>=1&&clear(inset)>=1&&clear(raised)>=1,'raised gallery gap '+clear(raised))
 return {segments,raisedGalleryM:clear(raised),raisedEnvelope:pack(raised),loadingBayFloorGuideM:clear(guide),legacyInsetTrackM:clear(inset),routeGrant:false}
}
export function keys(h:H,tile:Tile){
 const matrix=tile.lod.matrixWorld,normal=v(0,0,1).transformDirection(matrix)
 let worst=0
 const err=[]
 for(const a of tile.contacts){
   const at=xyz(a.local).applyMatrix4(matrix),from=at.clone().addScaledVector(normal,.004)
   const ray=new R.Ray(from,normal.clone().negate())
   // The existing E09 oriented collider may enclose the joint. Verify
   // against the original triangle surface, retaining every collider.
   const hit=h.phys.world.castRay(ray,.008,true,undefined,undefined,h.phys.capsule,undefined,
      c=>c.isEnabled()&&!c.isSensor()&&c.shapeType()===R.ShapeType.TriMesh)
   const d=hit?.timeOfImpact??.008
   const deviation=Math.abs(d-.004)
   if(deviation>.001)err.push([a.role,at.toArray().map(n),d])
   worst=Math.max(worst,deviation)
 }
 return {tested:tile.contacts.length,missing:err,maxRenderRapierDeltaM:n(worst),
  keyDepthM:n(Math.min(...tile.contacts.map(t=>t.keyDepth)))}
}
export function existingStone(h:H,site:WallSite,tile:Tile){
 const shelf=studies[0].features.filter(f=>f.kind==='model'&&f.solid&&
   (site.profile==='karst'?['mica-outcrop-1','mica-outcrop-2']:['mica-outcrop-9']).includes(f.id))
 const report=[]
 for(const row of shelf){
   const pts=row.points[0],p=v(pts[0],pts[1],pts[2]),old:T.Triangle[]=[]
   const m=new T.Matrix4()
   h.scene.traverse(o=>{
     if(!(o instanceof T.InstancedMesh)||!o.name.startsWith('cc0/'+row.model+'/'))return
     for(let i=0;i<o.count;i++){
       o.getMatrixAt(i,m);m.premultiply(o.matrixWorld)
       if(v().setFromMatrixPosition(m).distanceTo(p)>.0001)continue
       const g=o.geometry,a=g.attributes.position
       const point=(j:number)=>v().fromBufferAttribute(a,g.index?.getX(j)??j).applyMatrix4(m)
       for(let j=0;j<(g.index?.count??a.count);j+=3)old.push(new T.Triangle(point(j),point(j+1),point(j+2)))
     }
   })
   assert(old.length,'missing E09 instance '+row.id)
   const stone=patch(row.id,'E09',old)
   const supports=[]
   for(const level of tile.lod.levels.slice(0,2)){
     const pieces=materialize(level.object.children[0] as T.Mesh,site).filter(p=>p.id.startsWith('mica-toe-'))
     let high=-Infinity,interlocks=0
     for(const a of pieces){
       const world=patch(a.id,a.role,a.facets.map(t=>new T.Triangle(...[t.a,t.b,t.c].map(p=>p.clone().applyMatrix4(tile.lod.matrixWorld)) as [P,P,P])))
       if(world.bounds.max.x<stone.bounds.min.x||stone.bounds.max.x<world.bounds.min.x||world.bounds.max.z<stone.bounds.min.z||stone.bounds.max.z<world.bounds.min.z)continue
       high=Math.max(high,world.bounds.max.y)
       if(joins(stone,world))interlocks++
     }
     supports.push({name:level.object.name,interlocks,highestToeY:n(high)})
   }
   report.push({id:row.id,model:row.model,transform:[...p.toArray(),row.yaw,row.scale],worldAABB:pack(stone.bounds),supports})
 }
 assert.equal(report.length,site.profile==='karst'?2:1)
 return report
}
const tip=v(),closest=v(),linePt=v(),pt=v()
const vertical=new T.Ray(v(),v(0,1,0))
function capsuleGap(face:T.Triangle,foot:P){
 const a=vertical.origin.copy(foot);a.y+=.30
 tip.copy(a);tip.y+=1.15
 if(vertical.intersectTriangle(face.a,face.b,face.c,false,pt)&&pt.y<=tip.y)return -.3
 let d2=Math.min(...[a,tip].map(p=>face.closestPointToPoint(p,closest).distanceToSquared(p)))
 for(const [b,c] of [[face.a,face.b],[face.b,face.c],[face.c,face.a]]){
   const gap=vertical.distanceSqToSegment(b,c,linePt)
   if(linePt.y<=tip.y)d2=Math.min(d2,gap)
 }
 return Math.sqrt(Math.max(0,d2))-.30
}

function elevated(h:H,tile:Tile,site:WallSite,data:Result){
 const wall=surveyWall(h.rock,site),m=tile.lod.matrixWorld,p=v(),up=v(0,1,0)
 const checked=new Set<string>(),issues:number[][]=[]
 let casts=0,stands=0,behindWall=0,outsideRoof=0,closest=.08
 let inCell=0
 const front=(u:number,y:number,d:number)=>[.12,.60,1.03,1.49].every(above=>{
   // A capsule entirely behind a solid metre-cell wall can pass Rapier's
   // local empty-space test even though it is outside the mine.
   const skin=wall.probe(v(u,y+above,-.24),v(0,0,1),wall.wall,1.5)
   return !skin||skin.z<=d
 })
 const down=v(0,-1,0)
 const min=-site.halfSpan-.4
 for(let a=0;a<=Math.ceil(-min/.02);a++)for(let j=1;j<=60;j++){
   const u=a*.04+min,d=.04*j
   p.set(u,0,d).applyMatrix4(m)
   const c=cellAt(p.x,p.z)
   if(!c||c.id!==site.target)continue
   inCell++
   const roof=wall.probe(v(u,.2,d),up,wall.roof)
   // An elevated ledge must be above the old walking band and under the
   // actual crown at this x/z, with room for the character.
   if(!roof||roof.y<site.walkingBand+1.71){outsideRoof++;continue}
   for(let height=2.13;height<=roof.y-1.64;height+=.55){
     const from=p.clone();from.y+=height+.59
     const hit=h.phys.world.castRayAndGetNormal(new R.Ray(from,down),1.20,true,undefined,undefined,h.phys.capsule)
     casts++
     if(!hit||hit.normal.y<.12||hit.timeOfImpact<1e-4)continue
     const stand=from.clone();stand.y-=hit.timeOfImpact
     const y=stand.y-p.y
     if(y<site.walkingBand||y+1.71>roof.y)continue
     const key=stand.toArray().map(x=>x.toFixed(3)).join('/')
     if(checked.has(key))continue
     checked.add(key)
     if(!h.phys.canStand(stand))continue
     if(!front(u,y,d)){behindWall++;continue}
     stands++
     const box=new T.Box3(stand.clone().add(v(-.38,-.08,-.38)),stand.clone().add(v(.38,1.83,.38)))
     let dist=.08
     for(const tri of data.solid)if(box.intersectsTriangle(tri))dist=Math.min(dist,capsuleGap(tri,stand))
     if(dist<0)issues.push([...stand.toArray(),dist].map(n))
     closest=Math.min(closest,dist)
   }
 }
 return {gridM:.04,inCell,casts,stands,behindWall,outsideRoof,intersecting:issues.length,first:issues.slice(0,6),
  minCapsuleShellMarginMUpTo8cm:stands?n(closest):null}
}
function lodProof(tile:Tile){
 const {lod}=tile
 const camera=new T.PerspectiveCamera(56,16/9,.05,250)
 const [near,far,empty]=lod.levels
 const checks=[]
 for(const [metres,expect] of [[1,near],[far.distance+.2,far],[far.distance-.1,far],[far.distance*.85,near],
  [empty.distance+1,empty],[empty.distance-.2,empty],[empty.distance*.88,far],[2,near]] as const){
    camera.position.copy(lod.position).add(v(0,0,metres))
    camera.lookAt(lod.position)
    camera.updateMatrixWorld(true)
    lod.update(camera)
    const live=lod.levels.filter(l=>l.object.visible)
    assert.equal(live.length,1)
    assert.equal(live[0].object.name,expect.object.name)
    checks.push([n(metres),expect.object.name,expect.object.children.length])
 }
 return checks
}
export function auditTile(h:H,tile:Tile,site:WallSite,history:number[][],atlas:string,sha:Function){
 const data=measureTile(h.rock,site,tile)
 return {...data.report,wallKeys:keys(h,tile),oldE09:existingStone(h,site,tile),highFaces:elevated(h,tile,site,data),
  path:pathway(data,history,site),rail:railGap(data,atlas,sha),lodSteps:lodProof(tile)}
}

import {views,pan,projection} from '../src/cartography/m04b-views.local'
export function viewsProof(h:H,made:ReturnType<typeof makeRelief>|null){
 const poses=[]
 const {width,height,fov,near,far}=projection
 const camera=new T.PerspectiveCamera(fov,width/height,near,far)
 const ray=new T.Raycaster()
 const read=new T.Frustum()
 for(const p of [...views,...pan]){
   camera.position.fromArray(p.eye)
   camera.lookAt(xyz(p.aim));camera.updateMatrixWorld(true)
   read.setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
   const {x,z}=camera.position,c=cellAt(x,z)!
   assert(c,'camera without a host '+p.name)
   const y=c.floor(x,z),stand=h.phys.canStand(v(x,y,z))
   const list:T.Mesh[]=[],visible=[]
   for(const tile of made?.tiles??[]){
     tile.lod.update(camera)
     const level=tile.lod.levels.find(q=>q.object.visible)!
     const meshes=level.object.children.filter(o=>o instanceof T.Mesh&&read.intersectsObject(o)) as T.Mesh[]
     if(meshes.length)visible.push({id:tile.lod.name,level:level.object.name,eligibleMeshes:meshes.length})
     if(tile.lod.userData.id===p.tile)list.push(...meshes)
   }
   let rays=0,clear=0
   const sample=p.name.startsWith('west-')?6:12
   if(list.length)for(let u=-sample;u<=sample;u++)for(let w=-sample*.5;w<=sample*.5;w++){
     ray.setFromCamera(new T.Vector2(u/(sample+.5),w/(sample*.5+.5)),camera)
     const hit=ray.intersectObjects(list,false)[0]
     if(!hit)continue
     rays++
     const d=h.phys.ray(camera.position,ray.ray.direction,hit.distance+.02)
     if(d+.002>=hit.distance)clear++
   }
   poses.push({...p,feet:[n(x),n(y),n(z)],stand,cell:c.id,visible,rays,unobstructedByOriginalSolids:clear})
 }
 return {projection,method:'Location and projection check. CPU scene frustum and original Rapier solid occlusion only, no framebuffer.',poses}
}

export function resources(made:ReturnType<typeof makeRelief>){
 const naturals=new Set<T.Material>(),buffers=new Set<T.BufferGeometry>(),counts=[]
 const transforms=[]
 let bytes=0
 for(const {lod} of made.tiles){
   const bucket={id:lod.userData.id,batches:0,meshes:0,instances:0}
   lod.traverse(o=>{
     assert(!(o instanceof T.Light))
     if(!(o instanceof T.Mesh))return
     assert(o.material instanceof T.MeshToonMaterial&&!o.material.transparent&&!o.receiveShadow&&!o.castShadow&&o.frustumCulled)
     naturals.add(o.material);bucket.meshes++
     if(!buffers.has(o.geometry)){
       for(const a of Object.values(o.geometry.attributes))bytes+=(a as T.BufferAttribute).array.byteLength
       buffers.add(o.geometry)
     }
     if(o instanceof T.InstancedMesh){
       bytes+=o.instanceMatrix.array.byteLength+o.instanceColor!.array.byteLength
       bucket.batches++;bucket.instances+=o.count
       const sizes=[]
       for(let i=0;i<o.count;i++){
         const m=new T.Matrix4();o.getMatrixAt(i,m)
         const scale=v().setFromMatrixScale(m)
         assert(Math.min(...scale.toArray())>0)
         sizes.push(scale.toArray().map(n))
       }
       transforms.push({tile:bucket.id,part:o.name,scales:sizes})
     }
   })
   counts.push(bucket)
 }
 assert.equal(naturals.size,1)
 assert.equal(buffers.size,2+2*made.tiles.length)
 const [finish]=naturals as Set<T.MeshToonMaterial>
 const s={...T.ShaderLib.toon}
 finish.onBeforeCompile(s as any,{} as T.WebGLRenderer)
 assert(s.vertexShader.includes('lightLift=mineralLift;')&&s.fragmentShader.includes('totalEmissiveRadiance += diffuseColor.rgb * lightLift;'))
 const pixels=finish.gradientMap!.image.data!.byteLength
 assert.equal(pixels,3)
 assert(bytes<450*1024)
 return {counts,transforms,materials:naturals.size,buffers:buffers.size,
   attributeBufferBytes:bytes,gradientTexelBytes:pixels,sameShaderSource:true,pointLights:0,shadowDraws:0,
   measurement:'Unique typed attribute arrays including instance matrix and tint. GPU allocation and renderer draws require a browser.'}
}
