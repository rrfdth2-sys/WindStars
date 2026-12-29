// Reuse only the pinned binding fixture. No source copy, game save or model leaves the private installation.
import assert from 'node:assert/strict'
import {readFileSync as read,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {createRequire} from 'node:module'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
const req=createRequire(resolve('package.json')),ts=req('typescript')
const old=path=>new URL('../p0-128-four-native-stream-20261229/'+path,import.meta.url)
const file=path=>new URL(path,import.meta.url)
export const hash=b=>createHash('sha256').update(b).digest('hex')
const str=f=>read(f,'utf8')
const pin=(path,sha)=>{const x=str(path);assert.equal(hash(x),sha);return x}
const mod=js=>'data:text/javascript;base64,'+Buffer.from(js).toString('base64')
const js=src=>ts.transpileModule(src,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}}).outputText
function replace(s,x,y){assert.equal(s.split(x).length,2,x);return s.replace(x,y)}
pin(old('entry.mjs'),'28e24171fcfa7fd787a123525f5259d3ce7035914705d52bec6216efbdf35f36')
pin(old('audit.mjs'),'6917be2fb97eb834cfb6e81c45df2aac5288838ed571d17569d1fb7746856f98')
const baseOwner=pin(old('owner.mjs'),'424b89a045f688f84efac3620e02aa193c8703e5f366ef5c9a94194ac0043b76')
const base=await import(old('entry.mjs'))
export const {R,T,roles,ids,parts,Check,Floor,inputs}=base
export const {audit,roster}=await import(old('audit.mjs'))
// Expose the existing restore path. Registration callbacks run only at the batch boundary.
let src=replace(baseOwner,"'./entry.mjs'",JSON.stringify(old('entry.mjs').href))
src=replace(src,'return {advance,call,borrow','return {abort:fail,advance,call,borrow')
src=replace(src,'reverse.delete(h);objects.delete(id)','reverse.delete(h);objects.delete(id);lab.retire?.(id,c)')
src=replace(src,'objects.set(id,c);reverse.set(c.handle,id)','objects.set(id,c);reverse.set(c.handle,id);lab.bind?.(id,c)')
src=replace(src,"function fail(why){warm(why);stop=why}","function fail(why){warm(why);stop=why;lab.pause?.(why)}")
src=replace(src,"stop='edited-member';return","stop='edited-member';lab.pause?.(stop);return")
src=replace(src,'const start=now(),count=w.colliders.raw.len()', 'lab.inBatch=true;const start=now(),count=w.colliders.raw.len()')
src=replace(src,"stop='edited-member';lab.pause?.(stop);return","lab.inBatch=false;stop='edited-member';lab.pause?.(stop);return")
src=replace(src,'hot=load','hot=load;lab.inBatch=false')
src=replace(src,'function advance(state){','function advance(state){lab.verify?.();')
src=replace(src,'function call(key,...args){','function call(key,...args){lab.verify?.();')
const {pilot}=await import(mod(src))
const U='src/physics.ts',W='src/cartography/m02-world-ride.ts'
const source={[U]:pin(U,inputs[U]),[W]:pin(W,'cd88bfde96f255744019171462991b3a99f5e406fbd6786595fac4e801f709f3')}
const changes=JSON.parse(str(file('changes.json')))
for(const [path,a,b] of changes)source[path]=replace(source[path],a,b)
const d=mod(js(str(file('stable-hits128.ts'))))
export const {ContactBook,activeContacts,shellOverlap,shellCast}=await import(d)
const lib=pathToFileURL(resolve('node_modules/@dimforge/rapier3d-compat/rapier.es.js')).href
const three=pathToFileURL(resolve('node_modules/three/build/three.module.js')).href
const prefix='import R from '+JSON.stringify(lib)+';import * as T from '+JSON.stringify(three)+
 ';import {activeContacts,shellCast,shellOverlap} from '+JSON.stringify(d)+';const V=T.Vector3,Q=T.Quaternion,down=new V(0,-1,0),up=new V(0,1,0),upright=new Q();\n'
const get=(text,c,k)=>{
 const ast=ts.createSourceFile('fixture.ts',text,ts.ScriptTarget.ES2022,true)
 const cls=ast.statements.find(x=>ts.isClassDeclaration(x)&&x.name?.text===c)
 return cls.members.find(x=>ts.isMethodDeclaration(x)&&x.name.getText(ast)===k).getText(ast)
}
const between=(s,a,b,start=0)=>{
 const i=s.indexOf(a,start),j=s.indexOf(b,i+a.length)
 assert(i>=0&&j>i,a);return s.slice(i,j)
}
const body=get(source[U],'Physics','swordFloor')
const move=get(source[U],'Physics','move')
const plant=get(pin('src/game.ts',inputs['src/game.ts']),'Adventure','plantSite')
const rail=source[W],stock=str(W)
const solid=between(rail,'const solid=(c:R.Collider)','  const sampleBlocker=')
const empty=between(rail,'const emptySolid=(c:R.Collider)','  function query(')
const berth=between(rail,'function stationFoot(','  function seat(')+between(rail,'function onPlatform(','  const north=ground')
const shell=s=>between(s,'const hit=', '      shapeQueries++;',s.indexOf('let prev=at;'))+
 '\nreturn hit;}\nfunction obstacleAt(to,f,bodyShape,empty){'+between(s,'const overlap=','      if(overlap)',s.indexOf('let prev=at;'))+'return overlap;}'
const scoped=s=>'export function calls(world,phys,obstacle,game,floorHandles){const cargo=new R.Capsule(.545,.287),shaft=false;'+solid+empty+
 'function probe(start,prev,to,bodyShape,empty){'+shell(s)+berth+
 '\nreturn {probe,obstacleAt,onPlatform,stationFoot,transferClear,solid,emptySolid};}'
const isolated=prefix+
 'const step=1/60,exteriors=[],previewFootDelta=()=>false,__WS_PRIVATE_CREEK__=false;\n'+
 'export class Physics {relative=new V();supportDelta=new V();carriers=[];beforeStepping(){}'+body+'\n'+move.replaceAll('import.meta.env.DEV','false')+'}\n'+
 'const waters={sample:()=>undefined};export class DryPlant{'+plant+'}\n'+scoped(rail)
export const {Physics,DryPlant,calls}=await import(mod(js(isolated)))
export const {calls:stockCalls}=await import(mod(js(prefix+scoped(stock))))
const cart=pin('src/cartography/rail-cart.ts','ff5e4d2f1d01ed98fc21c3ff71e185096b91d9488d05c81515e0a6668f1b432d')
export const {createRailCart}=await import(mod(js(cart)))
const points=pin('src/cartography/m02-s43-scoped-route.ts','4ac7b62ba54ef4bda9924691815e71755206ef635ebd7b1d5898dfb5b10dc737')
const shaft=pin('src/cartography/m02-shaft-host.ts','bcbce91183067103d2cc26ccf4c51fa656d78950c0b7a4e3613b69a100554e5d')
export const {makeS43ScopedRoute}=await import(mod(js(points)))
const gate=between(shaft,'const deny=(why:string)',' junction.bind(checked);')
export const {checkGate}=await import(mod(js('export function checkGate(o,c,ride,device){'+gate+'return checked}')))
export const proof={points:hash(points),shaft:hash(shaft),types:ts.version,rapier:R.version(),node:process.version,sourceHashes:inputs,
 ride:hash(stock),cart:hash(cart),applied:Object.fromEntries(Object.entries(source).map(([k,v])=>[k,hash(v)])),
 core:hash(str(file('stable-hits128.ts'))),ownerAdapter:hash(src),scope:hash(isolated)}
export const emptyStep={known:true,requests:[],reserved:[],occupied:[]}
export const v=(x,y,z)=>new T.Vector3(x,y,z),q=new T.Quaternion()
export function lab({actors=[],off=false}={}){
 const a=base.mount(),{w,objects}=a
 const verify=audit(a)
 const body=w.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(0,4,0))
 const capsule=w.createCollider(R.ColliderDesc.capsule(.56,.30),body)
 const roster=[{body,radius:.86}]
 for(const add of actors)roster.push(add(w))
 w.updateSceneQueries()
 const o=pilot(a,roster,{enabled:!off})
 let book
 const stats={native:{},aborts:[],tickets:0}
 const bridge={colliders:w.colliders,step:()=>o.advance(emptyStep)}
 for(const name of ['castRayAndGetNormal','castShape','intersectionWithShape']){
  bridge[name]=(...args)=>{stats.native[name]=(stats.native[name]??0)+1;return o.call(name,...args)}
 }
 const controller=w.createCharacterController(.012)
 w.timestep=1/60
 controller.enableSnapToGround(.31);controller.enableAutostep(.32,.22,false)
 controller.setMaxSlopeClimbAngle(.88);controller.setMinSlopeSlideAngle(.92)
 controller.setCharacterMass(49);controller.setApplyImpulsesToDynamicBodies(true)
 const phys=Object.assign(new Physics(),{world:bridge,capsule,body,controller})
 const bind=(id,c,kind='ordinary')=>{
  if(book&&!stats.aborts.length){assert(book.attach(id,c,kind));stats.tickets++}
  return c
 }
 const remove=(id,c)=>{
  w.removeCollider(c,false)
  book?.retired(id,c)
 }
 if(!off){
  book=new ContactBook(bridge,why=>{stats.aborts.push(why);o.abort(why)})
  a.pause=why=>{if(why!=='neighbour-fallback')book.suspend()}
  a.retire=(id,c)=>book.retired(id,c)
  a.bind=bind
  for(const [id,c]of objects)bind(id,c,['running-head','closed-physical-engineering-stop'].includes(roles.get(id))?'protected':'ordinary')
  bind('fixture.player',capsule,'protected')
 }
 const create=(id,d,b,kind)=>bind(id,w.createCollider(d,b),kind)
 const place=p=>{
  const t=p.clone();t.y+=.86
  body.setTranslation(t,true);body.setNextKinematicTranslation(t)
  w.updateSceneQueries()
  assert.deepEqual(new T.Vector3().copy(capsule.translation()).toArray(),t.toArray().map(Math.fround))
 }
 const advance=(n,state=emptyStep)=>{for(let i=0;i<n;i++)o.advance(state)}
 const cold=()=>{
  const s=o.snapshot()
  assert(s.hot&&!s.stop)
  advance(Math.max(0,s.ready-s.n))
  assert(o.snapshot().hot)
  advance(1)
  assert(!o.snapshot().hot)
 }
 const restore=()=>{const lease=o.borrow(o.token(ids[0]));lease.release();assert(o.snapshot().hot)}
 const mark=(label,hot=true)=>{
  const m=verify(label,o)
  assert.equal(m.hot,hot,label)
  if(!hot)for(const id of ids)assert(!objects.has(id))
  return m
 }
 const seal=(cover=()=>true)=>{
  if(off)return
  assert(!stats.compile)
  let dirty=false
  // Observe external native mutations in this disposable closed world. Only the
  // verified owner's synchronous batch can recreate its original static members.
  const raw=w.colliders.raw
  for(const key of Object.getOwnPropertyNames(Object.getPrototypeOf(raw))){
   if(!/^(createCollider|remove|coSet.*|coPropagate.*|coCombine.*)$/.test(key))continue
   const prior=raw[key]
   if(typeof prior!=='function')continue
   raw[key]=function(...args){
    if(!(a.inBatch&&(key==='createCollider'||key==='remove')))dirty=true
    return prior.apply(this,args)
   }
  }
  let restored=false
  const complete=()=>!dirty&&!restored&&cover()===true&&w.bodies.len()===1&&body.isValid()&&body.isEnabled()&&
   capsule.isValid()&&capsule.isEnabled()&&capsule.parent()===body
  const full=why=>{
   stats.guard=why
   restored=true
   o.abort('neighbour-fallback')
   w.updateSceneQueries()
   assert.equal(objects.size,554)
  }
  const mem=()=>{const {rss,heapUsed,arrayBuffers}=process.memoryUsage();return {rss,heapUsed,arrayBuffers}}
  const before=mem(),cpu=process.threadCpuUsage(),t=performance.now()
  const data=book.seal({actor:capsule,complete,full})
  const elapsedMs=performance.now()-t,after=process.threadCpuUsage(cpu)
  stats.compile={data,elapsedMs,threadUs:after.user+after.system,before,after:mem()}
  stats.local=book.counts
  a.verify=()=>book.beforeRead()
  return stats.compile
 }
 return {seal,a,w,owner:o,objects,roster,book,stats,phys,capsule,bind,place,create,remove,advance,cold,restore,mark,close:()=>w.free()}
}
