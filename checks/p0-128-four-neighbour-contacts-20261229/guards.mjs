import assert from 'node:assert/strict'
import {lab,shellOverlap,shellCast,activeContacts,R,v,q,T,Check,ids,DryPlant,hash} from './host.mjs'
import {mesh,record} from './sword.mjs'
const down=v(0,-1,0),solid=c=>c.isEnabled()&&!c.isSensor()
const small=(x,y,z)=>R.ColliderDesc.cuboid(.04,.08,.04).setTranslation(x,y,z)
export function boundaries(){
 const rows=[]
 const sets=[
  ['level',[['level',0,0]],'level'],
  ['cross-cell',[['incline',.41,.0002],['lower',0,-.0004]],'lower'],
  ['steep-first',[['wall',1,.0002],['lower',0,-.0004]],null],
  ['no-chain',[['first',.6,.0003],['middle',.3,-.0004],['last',0,-.0011]],'middle'],
  ['sensor',[['touch',0,.0002,true],['lower',0,-.0004]],null],
  ['equal-id',[['b',0,0],['a',0,0]],'a'],
  ['outside-band',[['first',.6,.0004],['lower',0,-.0009]],'first'],
  ['seam',[['wall',1,0],['level',0,0]],'level'],
  ['void',[],null]
 ]
 for(const rev of [false,true]){
  const a=lab(),{book,phys}=a,assist=new Check(),get=record(book)
  // Same edge but different triangles and opposite interiors. Deliberately
  // place one level and one steep triangle on the exact x=40 cell border.
  for(const [i,[label,faces]]of sets.entries())for(const [name,s,h,sensor]of rev?faces.slice().reverse():faces){
   const d=mesh(s).setTranslation(i*4,2+h,0)
   if(sensor)d.setSensor(true)
   a.create(label+'/'+name,d)
  }
  const left=R.ColliderDesc.trimesh(Float32Array.of(0,0,-1,-1,0,0,0,0,1),Uint32Array.of(0,1,2),R.TriMeshFlags.FIX_INTERNAL_EDGES)
  const right=R.ColliderDesc.trimesh(Float32Array.of(0,0,-1,0,0,1,1,1,0),Uint32Array.of(0,1,2),R.TriMeshFlags.FIX_INTERNAL_EDGES)
  const facePairs=[['border.level',left],['border.wall',right]]
  for(const [name,d]of rev?facePairs.reverse():facePairs)a.create(name,d.setTranslation(40,2,0))
  const angle=new T.Quaternion().setFromAxisAngle(v(0,1,0),Math.PI/5)
  const dir=v(.24,0,0).applyQuaternion(angle),origin=v(0,5,24),shape=new R.Cuboid(1.70,1.025,1.145)
  const posts=[]
  for(const s of rev?[-1,1]:[1,-1]){
   const p=origin.clone().add(v(1.91+s*.0002,0,s*.92).applyQuaternion(angle))
   posts.push(a.create('rotated.'+s,small(p.x,p.y,p.z)))
  }
  a.w.updateSceneQueries()
  a.seal();assert(a.stats.compile.data.sharedEdges>=883)
  a.cold()
  const list=[]
  for(const [i,[label,,expected]]of sets.entries()){
   const p=v(i*4,2.22,0);a.place(p)
   const ok=assist.supported(phys,p),h=get()
   assert.equal(ok,expected!==null,label)
   if(expected)assert.equal(h.ticket.id,label+'/'+expected)
   if(label==='level')assert.equal(a.stats.local.localRay,0)
   list.push([label,ok,h?.ticket.id??null,h?.distance??null])
  }
  for(const dx of [0,-.025,.025]){
   const p=v(40+dx,2.22,0);a.place(p)
   const ok=assist.supported(phys,p),h=get()
   assert.equal(ok,dx<=0)
   assert.equal(h.ticket.id,dx<=0?'border.level':'border.wall')
   list.push(['border'+dx,ok,h.ticket.id,h.distance])
  }
  const spiral={point:v(0,0,0),normal:v(0,0,0)}
  const game=Object.assign(new DryPlant(),{motion:{spiral},phys,p:v(7*4-.36,3,-.17),yaw:0,time:0})
  assert.equal(game.plantSite(1),true);assert.equal(game.plantSite(.8),false)
  game.p.x=2*4-.36;assert.equal(game.plantSite(1),false)
  const native=posts.map(c=>{
   const x=a.w.castShape(origin,angle,dir,shape,.022,1,true,undefined,undefined,undefined,undefined,m=>m===c)
   assert(x)
   return [x.time_of_impact,book.identify(c).id]
  }).sort((x,y)=>x[0]-y[0]||(x[1]<y[1]?-1:1))
  const h=shellCast(phys.world,origin,angle,dir,shape,solid)
  assert.deepEqual([h.time_of_impact,book.identify(h.collider).id],native[0])
  assert(!a.stats.guard);assert.deepEqual(a.stats.aborts,[])
  assert.equal(a.stats.native.castShape,1);assert.equal(a.stats.local.localCast,1)
  assert.equal(a.stats.native.castRayAndGetNormal,a.stats.local.rays)
  rows.push({rev,list,native,chosen:native[0],plant:[true,false,false],local:a.stats.local,mark:a.mark('covered',false)})
  a.close()
 }
 for(const field of ['list','native','chosen'])assert.deepEqual(rows[0][field],rows[1][field])
 return rows
}
export function guards(){
 const out=[]
 for(const kind of ['coverage','unclassified','extra-body','late','teleport','protected','range','dense','multi','actor','shape']){
  const a=lab(),{w,book,phys}=a,center=v(-18,5,1),shape=new R.Cuboid(1.70,1.025,1.145)
  const target=[],stale=a.objects.get(ids[0]),t=book.identify(stale)
  const add=(id,x=-18,y=5,z=1,k)=>target.push(a.create(id,small(x,y,z),undefined,k))
  let coverage=true,decision,alias=null
  if(kind==='shape')a.create('unsupported',R.ColliderDesc.ball(.2).setTranslation(-18,5,1))
  else if(kind==='dense'){
   add('dense.main')
   // 25 IDs share a cell. Only dense.main intersects the much smaller query.
   for(let i=0;i<24;i++)add('dense.'+i,-17.22,5.25+i/50,1.35)
  }else if(kind==='multi')for(let i=0;i<9;i++)add('same.'+i)
  else if(kind==='protected'){
   add('post');add('route',-17,5,1,'protected')
  }else if(kind==='teleport')add('moved',-30)
  else if(kind!=='late'&&kind!=='unclassified')add('post')
  w.updateSceneQueries()
  a.seal(()=>coverage)
  if(kind!=='shape')a.cold()
  const before=a.mark('before',kind==='shape')
  if(kind==='coverage')coverage=false
  if(kind==='extra-body')w.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(5,3,0))
  if(kind==='unclassified')target.push(w.createCollider(small(-18,5,1)))
  if(kind==='teleport')target[0].setTranslation(center)
  if(kind==='actor')a.place(v(-15.4,4.14,1))
  if(kind==='late'){
   add('late')
   const fresh=book.identify(target[0])
   alias={rawAlias:w.getCollider(stale.handle)===target[0],rawValid:w.colliders.raw.contains(stale.handle),
    checked:!!book.inspectHandle(stale.handle),old:!!book.resolve(t),copied:!!book.resolve({...fresh}),fresh:fresh.id}
   assert.deepEqual(alias,{rawAlias:true,rawValid:false,checked:false,old:false,copied:false,fresh:'late'})
  }
  if(kind==='range'){
   const ray=new R.Ray(v(-18,5.5,1),down)
   const h=book.floor(ray,13,a.capsule)
   assert.equal(h.ticket.id,'post');assert(h.supports);decision='supported'
  }else{
   const body=kind==='dense'?new R.Cuboid(.1,.1,.1):shape
   const h=shellOverlap(phys.world,center,q,body,solid)
   if(kind==='shape')assert(h&&h.shapeType()===0)
   else assert(target.includes(h),kind)
   decision='blocked'
  }
  assert(a.stats.guard,kind)
  if(kind==='multi'||kind==='unclassified'||kind==='protected')assert(!activeContacts(phys.world),kind)
  if(kind!=='shape')assert(!book.resolve(t)&&!book.inspectHandle(stale.handle))
  const after=a.mark('after')
  assert(after.stop)
  a.advance(94)
  const held=a.mark('sticky')
  assert.equal(held.stop,after.stop)
  assert(!book.table)
  out.push({kind,decision,alias,guard:a.stats.guard,stop:after.stop,aborts:a.stats.aborts,local:a.stats.local,
   before:before.indexed,after:after.indexed,held:held.indexed,retired:kind!=='shape'&&!book.resolve(t)})
  a.close()
 }
 return out
}
