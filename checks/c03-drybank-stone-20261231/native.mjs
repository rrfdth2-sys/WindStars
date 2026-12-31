// One matched, fresh open-world sprint per arm. No teleport, state writes or successful-state bypass.
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const arm=process.argv[5],prev=process.argv[6]
assert(['A','C'].includes(arm))
const obs=JSON.parse(readFileSync(new URL('./observers.json',import.meta.url)))
const m=obs[arm]
let s=readFileSync(prev,'utf8')
assert.equal(createHash('sha256').update(s).digest('hex'),'9b99afb0c4a09b1abc14757fb4b9e80f599880b06eedcf38343cf4adccb48923')
function once(before,after){assert.equal(s.split(before).length,2);s=s.replace(before,()=>after)}
once("['edge','clear','switch']","['A','C']")
once("9040000a2119be6af4e44487781c897398890d60aab8d9d20800bdeac1a523b3",m.source)
once("df1be56ee50f45b8656c6f781482c472be0a85fb7af144b202ec68acb158e72e",m.raw)
once("6bf56cd26161375d8fbbfcbf34aab4aa3840d99fbbf3ca4c554be9e2f20e3004",m.observed)
once("4b972c80a74457a3d6d01ea0dd9009a2aab235ae5c06b1e3b87b3c6ca739d4ae",m.dom)
once(' const sample=()=>{',`
 const actor=hero.actor.getObjectByName("Liora")
 const attr=actor.geometry.attributes
 const camera=__snap().camera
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
  const boot=soles.map(indices=>{
   let minY=Infinity,best=null
   for(const i of indices){
    point.fromBufferAttribute(attr.position,i).applyMatrix4(actor.bindMatrix)
    result.setScalar(0)
    for(let j=0;j<4;j++){
     const w=attr.skinWeight.getComponent(i,j)
     if(w)result.addScaledVector(tmp.copy(point).applyMatrix4(mats[attr.skinIndex.getComponent(i,j)]),w)
    }
    if(actor.bindMode!=='attached')result.applyMatrix4(actor.bindMatrixInverse).applyMatrix4(mm)
    if(result.y<minY){minY=result.y;best=xyz(result)}
   }
   return [indices.length,best]
  })
  put(['feet',step(),boot])
 }
 const sample=()=>{`)
once('  last=row',`
  last=row
  if(s.steps%3===0||game.anim==='jump'&&game.motion.age===0)put(['view',s.steps,xyz(camera.position),xyz(hero.root.position),round(camera.fov),camera.layers.mask,xyz(v().set(0,0,-1).applyQuaternion(camera.quaternion))])
  if(a.grounded&&(s.steps%6===0||s.steps===35))footSample()`)
const left=s.indexOf(" if(route==='edge'){"),right=s.indexOf(" guardClear();mark('done')",left)
assert(left>0&&right>left)
s=s.slice(0,left)+`
 const finger=(name,id,x=0,y=0)=>{pointer('pointerdown',name,id,x,y);return id}
 mark('left-sprint')
 axis=finger('stick',pid++,-40/(110*.355),0)
 const run=finger('run',pid++)
 await advance(18)
 mark('jump')
 const jump=finger('jump',pid++)
 up(axis);up(run);up(jump)
 await advance(134)
 mark('settled')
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
 const post=snapshot()
 put(['terminal',pre,post,sphere,vertical])
 assert.deepEqual(pre.buffers,[true,true]);assert.deepEqual(post.buffers,pre.buffers)
 assert(!post.fallback&&pre.step===post.step&&game.p.equals(pos))
`+s.slice(right)
await import('data:text/javascript;base64,'+Buffer.from(s).toString('base64'))
