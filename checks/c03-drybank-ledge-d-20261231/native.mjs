// One matched, fresh open-world sprint per arm. No teleport, state writes or successful-state bypass.
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const arm=process.argv[5],prev=process.argv[6]
assert(['early','normal'].includes(arm))
const obs=JSON.parse(readFileSync(new URL('./observers.json',import.meta.url)))
const m=obs.D
assert.equal(m.source,'6d216453c11fc514327e0903eaa03cfe4e886a64887c1c096c25eac0c361ff6a')
let s=readFileSync(prev,'utf8')
assert.equal(createHash('sha256').update(s).digest('hex'),'9b99afb0c4a09b1abc14757fb4b9e80f599880b06eedcf38343cf4adccb48923')
function once(before,after){assert.equal(s.split(before).length,2);s=s.replace(before,()=>after)}
once("['edge','clear','switch']","['early','normal']")
once("9040000a2119be6af4e44487781c897398890d60aab8d9d20800bdeac1a523b3",m.source)
once("df1be56ee50f45b8656c6f781482c472be0a85fb7af144b202ec68acb158e72e",m.raw)
once("6bf56cd26161375d8fbbfcbf34aab4aa3840d99fbbf3ca4c554be9e2f20e3004",m.observed)
once("4b972c80a74457a3d6d01ea0dd9009a2aab235ae5c06b1e3b87b3c6ca739d4ae",m.dom)
once(' const sample=()=>{',`
 const actor=hero.actor.getObjectByName("Liora")
 const attr=actor.geometry.attributes
 const camera=__snap().camera
 const selected=new Set(route==='early'?[108,114,120,126,132,144,162,192,228,264,300]:[138,156,162,180,204])
 let rock
 const poses=[]
 const v=()=>game.p.clone(),xyz=p=>p.toArray().map(round)
 const soles=[-1,1].map(side=>{
  const id=bones.findIndex(b=>b.name==='foot'+side),indices=[]
  assert(id>=0)
  for(let i=0;i<attr.position.count;i++){
   for(let j=0;j<4;j++)if(attr.skinIndex.getComponent(i,j)===id&&attr.skinWeight.getComponent(i,j)>=.5){indices.push(i);break}
  }
  assert(indices.length>5);return indices
 })
 // Derive world transforms from the actual final local pose without updating the game graph.
 function world(node){
  const path=[]
  for(let x=node;x;x=x.parent)path.push(x)
  const mat=node.matrix.clone().identity(),part=mat.clone()
  for(const x of path.reverse())mat.multiply(x.matrixAutoUpdate?part.compose(x.position,x.quaternion,x.scale):x.matrix)
  return mat
 }
 function footSample(){
  const tmp=v(),point=v(),result=v()
  const mm=world(actor),inv=mm.clone().invert()
  const mats=bones.map((b,i)=>world(b).multiply(actor.skeleton.boneInverses[i]))
  const wanted=selected.has(step()),cloud=[]
  const boot=soles.map(indices=>{
   const one=[]
   let minY=Infinity,best=null
   for(const i of indices){
    point.fromBufferAttribute(attr.position,i).applyMatrix4(actor.bindMatrix)
    result.setScalar(0)
    for(let j=0;j<4;j++){
     const w=attr.skinWeight.getComponent(i,j)
     if(w)result.addScaledVector(tmp.copy(point).applyMatrix4(mats[attr.skinIndex.getComponent(i,j)]),w)
    }
    if(actor.bindMode!=='attached')result.applyMatrix4(actor.bindMatrixInverse).applyMatrix4(mm)
    if(wanted)one.push(result.clone())
    if(result.y<minY){minY=result.y;best=xyz(result)}
   }
   if(wanted)cloud.push(one)
   return [indices.length,best]
  })
  put(['feet',step(),boot]);if(wanted)poses.push([step(),cloud])
 }
 const sample=()=>{`)
once('  last=row',`
  last=row
  const ctrl=phys.controller,contacts=[]
  for(let i=0;i<ctrl.numComputedCollisions();i++){
   const h=ctrl.computedCollision(i),c=h?.collider
   if(!c)continue
   const p=c.translation(),isRock=c.shapeType()===6&&Math.hypot(p.x+3,p.y-17.761,p.z-114)<1e-4
   if(isRock)rock=c
   const point=t=>[t.x,t.y,t.z].map(round)
   contacts.push([+isRock,c.shapeType(),point(h.normal1),point(h.witness1),+!!c.parent(),+c.isSensor()])
  }
  put(['contact',s.steps,+ctrl.computedGrounded(),+phys.grounded,+phys.wall,xyz(phys.relative),contacts])
  if(s.steps%3===0||game.anim==='jump'&&game.motion.age===0)put(['view',s.steps,xyz(camera.position),xyz(hero.root.position),round(camera.fov),camera.layers.mask,xyz(v().set(0,0,-1).applyQuaternion(camera.quaternion))])
  if(a.grounded&&(s.steps%6===0||s.steps===35))footSample()`)
const left=s.indexOf(" if(route==='edge'){"),right=s.indexOf(" guardClear();mark('done')",left)
assert(left>0&&right>left)
s=s.slice(0,left)+`
 const finger=(name,id,x=0,y=0)=>{pointer('pointerdown',name,id,x,y);return id}
 mark('left-sprint')
 axis=finger('stick',pid++,-40/(110*.355),0)
 const run=finger('run',pid++)
 await advance(route==='early'?18:36)
 mark('jump')
 const jump=finger('jump',pid++)
 up(axis);up(run);up(jump)
 await advance((route==='early'?300:204)-step())
 mark('neutral-end')
 const look=finger('world',pid++)
 const r=canvas.getBoundingClientRect()
 for(let i=1;i<=6;i++){
  pointer('pointermove','world',look,-300*i/(6*r.width*.355),-55*i/(6*r.width*.355))
  await advance(3)
 }
 up(look)
 await advance(12)
 mark('return')
 axis=finger('stick',pid++,.52,0);await advance(13);up(axis)
 await tap('attack',2);await advance(51)
 mark('end-of-input')
 // Isolate extra reads AFTER the input stream. They never drive stance, camera, or pass/fail gameplay.
 const pos=game.p.clone(),after=seal()
 const snapshot=()=>{const t=seal();return {step:t.steps,queries:t.queries,buffers:t.buffers,active:t.active,fallback:t.fallback}}
 const pre=snapshot()
 const sphere=[],vertical=[]
 for(let i=0;i<8;i++){
  const a=Math.PI*i/4,dir=v().set(Math.cos(a),0,Math.sin(a))
  const start=v().set(-3,18.39,114).addScaledVector(dir,3)
  dir.negate()
  const ray=phys.ray(start,dir,6),ball=phys.railCameraRoom(start,dir,6)
  sphere.push([i,xyz(start),xyz(dir),round(ray),round(ball)])
 }
 for(const [x,z]of [[-3,114],[-2.6,114.2],[-3.4,114.2],[-3,113.6],[-3,114.4],[-1.23,115],[-.84,115]]){
  const origin=v().set(x,21,z),down=v().set(0,-1,0),n=v()
  const y=21-phys.ray(origin,down,5),floor=phys.swordFloor(origin,5,n)
  vertical.push([x,z,round(y),floor===undefined?null:round(floor),xyz(n)])
 }
 // Only offline readers follow. Ground and stone poses are fixed. Never write the actor or physics.
 const terrain=phys.chunks.get('-1,3')[0],measurements=[]
 const geometry=rock&&(()=>{
  const verts=rock.vertices(),idx=rock.indices()
  write(join(out,'collider.bin'),Buffer.concat([Buffer.from(verts.buffer,verts.byteOffset,verts.byteLength),Buffer.from(idx.buffer,idx.byteOffset,idx.byteLength)]),{flag:'wx'})
  return {points:verts.length/3,triangles:idx.length/3,signature:digest(read(join(out,'collider.bin'))),enabled:rock.isEnabled(),
   sensor:rock.isSensor(),fixed:!rock.parent(),groups:rock.collisionGroups(),solver:rock.solverGroups(),rotation:rock.rotation()}
 })()
 const clouds=[]
 for(const [ti,group] of poses){
  const info=group.map(one=>{
   const distinct=new Map(one.map(p=>[p.toArray().join(','),p]))
   let gap=Infinity,vertical=Infinity,ground=Infinity,over=0
   for(const p of distinct.values()){
    assert(p.x<0&&p.x> -32&&p.z>96&&p.z<128)
    const ray={origin:v().set(p.x,23,p.z),dir:v().set(0,-1,0)}
    const t=terrain.castRay(ray,12,true)
    assert(t>0&&t<12);ground=Math.min(ground,p.y-(23-t))
    if(rock){
     const q=rock.projectPoint(p,false);assert(q&&Number.isFinite(q.point.y))
     gap=Math.min(gap,p.distanceTo(q.point))
     const z=rock.castRay(ray,12,true)
     if(z>0){over++;vertical=Math.min(vertical,p.y-(23-z))}
    }
   }
   clouds.push([ti,[...distinct.values()].map(x=>x.toArray())])
   return {samples:one.length,unique:distinct.size,ground:round(ground),over,gap:round(gap),vertical:round(vertical)}
  })
  measurements.push([ti,info])
 }
 write(join(out,'private-poses.json'),J(clouds),{flag:'wx'})
 put(['support',{geometry,terrain:terrain.shapeType(),measurements,cloudHash:digest(J(clouds))}])
 const post=snapshot()
 put(['terminal',pre,post,sphere,vertical])
 assert.deepEqual(pre.buffers,[true,true]);assert.deepEqual(post.buffers,pre.buffers)
 assert(!post.fallback&&pre.step===post.step&&game.p.equals(pos))
`+s.slice(right)
await import('data:text/javascript;base64,'+Buffer.from(s).toString('base64'))
