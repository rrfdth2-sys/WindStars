// Offline hypothesis test, never called by the candidate. Work entirely in the caller's isolated fixture.
import assert from 'node:assert/strict'
export function assess(api,guide,scene,observed,cases){
 const {Vector:V,Ray,Camera}=api,first=guide.boards[0],mesh=first.mesh,p=mesh.position
 const n=new V().fromArray(mesh.userData.mountNormal),up=new V(0,1,0),right=up.clone().cross(n).normalize()
 const camera=(pos,target)=>{
  const c=new Camera(53,844/390,.07,950)
  c.position.copy(pos)
  c.lookAt(target)
  c.updateMatrixWorld(true)
  return c
 }
 const front=p.clone().addScaledVector(n,3),actor=front.clone().addScaledVector(up,-1.53)
 const aim=camera(front,p)
 function reject(c,body=actor,layer='L-1',on=true,suspended=false){
  if(!on)return 'off'
  if(suspended||!mesh.visible||!mesh.parent.visible||!mesh.material.visible)return 'not shown'
  if(layer!==first.data.at.layer)return 'layer'
  if(!(body.distanceToSquared(p)<100))return 'range'
  if(!c?.isPerspectiveCamera||!c.layers.test(mesh.layers)||!c.projectionMatrix.elements.every(Number.isFinite))return 'unknown'
  if(body.clone().sub(p).dot(n)<=0)return 'player behind'
  if(!(c.position.clone().sub(p).dot(n)>0))return 'camera behind'
  const pos=mesh.geometry.attributes.position
  assert.equal(pos.count,4)
  for(let i=0;i<pos.count;i++){
   const v=new V().fromBufferAttribute(pos,i).applyMatrix4(mesh.matrixWorld).applyMatrix4(c.matrixWorldInverse)
   if(!(-v.z>c.near&&-v.z<c.far))return 'outside depth'
   v.applyMatrix4(c.projectionMatrix)
   if(!(Math.abs(v.x)<1&&Math.abs(v.y)<1&&Math.abs(v.z)<1))return 'clipped'
  }
  return 'projectable only'
 }
 const states=[]
 function test(name,reason,...inputs){
  const result=reject(...inputs)
  assert.equal(result,reason,name)
  const [,p=actor,layer='L-1',signs=true,suspended=false]=inputs
  cases.push({name,p,layer,signs,suspended})
  states.push({name,result})
 }
 test('front','projectable only',aim)
 test('recorded actor behind, even with a front view','player behind',aim,observed)
 test('reverse camera','camera behind',camera(p.clone().addScaledVector(n,-3),p))
 test('looking away','outside depth',camera(front,front.clone().add(n)))
 test('centre in, edge out','clipped',camera(front,p.clone().addScaledVector(up,1.2)))
 test('side view out','clipped',camera(front,p.clone().addScaledVector(right,6)))
 test('off','off',aim,actor,'L-1',false)
 test('other level','layer',aim,actor,'L-2')
 test('at 10m','range',aim,p.clone().addScaledVector(n,10))
 test('suspended','not shown',aim,actor,'L-1',true,true)
 test('missing camera','unknown',null)
 const viewEdge=new V().copy(p).project(camera(front,p.clone().addScaledVector(up,1.2)))
 assert(Math.abs(viewEdge.x)<1&&Math.abs(viewEdge.y)<1)
 // A detached opaque plaque-sized occluder keeps every camera/corner metric the same.
 // Do not put it in the game scene, register a collider, or count it as an observed in-game event.
 const blocker=new api.Mesh(mesh.geometry,mesh.material)
 blocker.position.copy(p).addScaledVector(n,1)
 blocker.quaternion.copy(mesh.quaternion)
 blocker.updateMatrixWorld(true)
 assert(!blocker.parent&&blocker.material.depthWrite&&blocker.material.depthTest&&!blocker.material.transparent)
 const rocks=['network/rock','network/geology'].map(id=>scene.getObjectByName(id))
 const destinations=[p]
 for(let i=0;i<4;i++)destinations.push(new V().fromBufferAttribute(mesh.geometry.attributes.position,i).applyMatrix4(mesh.matrixWorld))
 const hits=objects=>destinations.filter(to=>{
  const direction=to.clone().sub(front)
  return new Ray(front,direction.normalize(),0,to.distanceTo(front)-.001).intersectObjects(objects,false).length>0
 }).length
 const clear=hits(rocks),blocked=hits([...rocks,blocker])
 assert(clear===0&&blocked===5)
 test('same projection with isolated opaque blocker','projectable only',aim)
 const samples=[]
 for(const {data,mesh:sign} of guide.boards){
  const normal=new V().fromArray(sign.userData.mountNormal),side=new V(-normal.z,0,normal.x),anchor=sign.position
  let evaluated=0,hit=0
  for(const [along,cross] of [[3,0],[3,-3],[3,3],[4,-4],[4,4],[5,0],[5,-6],[5,6],[6,-4],[6,4],[6,-6],[6,6],[7,0],[7,-4],[7,4],[8,-5],[8,5],[9,0],[9,3],[9,-3]]){
   const c=anchor.clone().addScaledVector(normal,along).addScaledVector(side,cross)
   if(!api.hint(c.clone().addScaledVector(up,-1.53)))continue
   evaluated++
   const r=new Ray(c,anchor.clone().sub(c).normalize(),0,c.distanceTo(anchor)-.001)
   if(r.intersectObjects(rocks,false).length)hit++
  }
  samples.push({id:data.id,evaluated,hit})
 }
 return {scope:'Posed camera tests only. Occluder is a detached counterexample. Static rocks only. No proof of player reachability or readability.',
     corners:4,centreInsideForClippedCase:true,occlusionControls:{testRaysPerCondition:5,rockHits:clear,rockAndBlockerHits:blocked},
     centreOnly:samples,states}
}
