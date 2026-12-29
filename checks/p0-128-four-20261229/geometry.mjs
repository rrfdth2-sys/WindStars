// Run the real welded mount with its pinned terrain and direct Rapier observation.
// Inputs are private. Only aggregate evidence and stable digests leave the host.
import {join,resolve,dirname} from 'node:path'
import {pathToFileURL} from 'node:url'
import {createRequire} from 'node:module'
import {readFileSync as read,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const [game,built,inputs,output,variant='stock']=process.argv.slice(2).map((s,i)=>i<4?resolve(s):s)
const root=join(game,'coach'),req=createRequire(join(root,'package.json'))
const dep=async(n,e)=>import(pathToFileURL(join(dirname(req.resolve(n)),e)))
const {createServer}=await dep('vite','index.js'),T=await dep('three','three.module.js')
const rapier=join(dirname(req.resolve('@dimforge/rapier3d-compat')),'rapier.es.js')
const load=p=>JSON.parse(read(p)),hash=b=>createHash('sha256').update(b).digest('hex')
const flags=load(join(built,'observed.json')).effective,proof=load(join(built,'proof.json'))
const disk=join(inputs,'field-habitat-v1/districts.json'),flora=join(inputs,'flora.json')
assert.equal(hash(read(disk)),'5f8dda3f718691496ee73b17378a9d4e8ba35e2ba39e227682b01fe52da21fd4')
assert.equal(hash(read(flora)),'6dfcb5e33583a30bc7e730e3010c4a9a2188f3e94e620caf76ce272f26685b5c')
const source=read(join(built,'runner/web/v01f/return-closed.json'))
assert.equal(hash(source),flags.VITE_WS_U01_RETURN_COLD)
const enabled=flags.VITE_WS_PRIVATE_P0_RETURN_128A==='1'
assert(['stock','listener','off','intercept','failure'].includes(variant))
if(variant==='off')delete flags.VITE_WS_PRIVATE_P0_BRACES_128B
globalThis.location=new URL('https://appassets.androidplatform.net/index.html')
process.env.NODE_ENV='production'
const vite=await createServer({root,cacheDir:join(built,'.mount-vite'),configFile:false,envFile:false,mode:'production',logLevel:'error',
 resolve:{alias:{'@dimforge/rapier3d-compat':rapier}},
 plugins:[{name:'four-districts',enforce:'pre',resolveId(name,src){
  if(src?.endsWith('/cartography/active.ts'))return name==='./districts.json'?disk:name==='./surface-flora-compiled.json'?flora:null
 }}],server:{middlewareMode:true,watch:null,hmr:false},optimizeDeps:{noDiscovery:true,include:[]},
 define:{__WS_PRIVATE_CREEK__:'true',__WS_PRIVATE_FACADES__:'true',...Object.fromEntries(Object.entries(flags).map(([k,v])=>['import.meta.env.'+k,JSON.stringify(v)]))}})
const cpu=()=>{const {user,system}=process.threadCpuUsage();return (user+system)/1000}
const ms=x=>Math.round(x*1000)/1000
const record=x=>{writeFileSync(output,JSON.stringify(x,null,2)+'\n',{flag:'wx'});console.log(x)}
let world
try{
 const mod=name=>vite.ssrLoadModule('/src/'+name+'.ts')
 const R=(await vite.ssrLoadModule(rapier)).default
 await R.init()
 assert.equal(R.version(),'0.17.3')
 const {height}=await mod('land')
 const {prepareUnifiedReturn,mountUnifiedReturnClosed}=await mod('cartography/m02-return-unified-closed')
 const p=await prepareUnifiedReturn(source.buffer.slice(source.byteOffset,source.byteOffset+source.byteLength),height)
 assert(p.welded&&p.compiled.length===30)
 const scene=new T.Scene()
 world=new R.World({x:0,y:-9.81,z:0})
 const sizes=[],first=[],adds=[],quantities={}
 let cpuQ=0,wallQ=0,started=false
 const wrap=(obj,fn,spy)=>{
  const raw=obj[fn];obj[fn]=function(...args){return spy(()=>raw.apply(this,args))}
 }
 wrap(world.queryPipeline,'update',run=>{
   sizes.push(world.colliders.len())
   const a=cpu(),b=performance.now()
   try{return run()}finally{wallQ+=performance.now()-b;cpuQ+=cpu()-a}
 })
 for(const key of ['castRay','castRayAndGetNormal','castShape','intersectionsWithShape','intersectionsWithRay','projectPoint','intersectionWithShape','intersectionsWithPoint','collidersWithAabbIntersectingAabb']){
   if(typeof world[key]!=='function')continue
   wrap(world,key,run=>{
     if(!started){first.push(key,sizes.length,world.colliders.len(),sizes.at(-1));started=true}
     quantities[key]=(quantities[key]||0)+1
     return run()
   })
 }
 if(variant==='listener')scene.addEventListener('childadded',()=>adds.push([scene.children.length,sizes.length,world.colliders.len()]))
 if(variant==='intercept')wrap(world,'createCollider',run=>run())
 if(variant==='failure'){
   const batch=p.compiled[3].groups[0]
   Object.defineProperty(batch[0],'color',{get(){throw Error('isolated failure guard')}})
   assert.throws(()=>mountUnifiedReturnClosed(scene,world,p),/isolated failure guard/)
   assert.equal(sizes.length,1);assert.equal(sizes[0],world.colliders.len());assert(sizes[0]>0&&sizes[0]<6439)
   record({source:proof.source,variant,sizes,partialNeverReturned:true})
 }else{
 const before=process.memoryUsage().rss,a=cpu(),t=performance.now()
 const m=mountUnifiedReturnClosed(scene,world,p)
 const mountMs=ms(performance.now()-t),mountCpuMs=ms(cpu()-a),after=process.memoryUsage().rss
 const startup={updates:sizes.length,work:sizes.reduce((a,b)=>a+b,0),queryWallMs:ms(wallQ),queryCpuMs:ms(cpuQ),mountMs,mountCpuMs,rssBefore:before,rssAfter:after,maxRssKiB:process.resourceUsage().maxRSS}
 const expected=enabled&&variant==='stock'?1:35
 assert.equal(sizes.length,expected);assert.equal(sizes.at(-1),world.colliders.len())
 if(variant==='listener')assert(adds.length===35&&adds.every(([n,c])=>n===c+1))
 assert.deepEqual(first,['castRayAndGetNormal',expected,world.colliders.len(),world.colliders.len()])
 assert.equal(m.physicalObjects,world.colliders.len());assert.equal(m.heldFixtures.length,22)
 assert.equal(m.seams.length,29);assert(m.seams.every(j=>j.proved&&j.negativeWhenMissingMate&&j.checks===16))
 assert.equal(m.releaseIsolatedInterior(()=>false),null)
 const bodies=createHash('sha256'),art=createHash('sha256')
 let total=0,active=0,visible=0,triangles=0,compound=0,originals=0
 const surface=[],soils=[],support=[],marked=new Set(p.compiled.flatMap(s=>s.heads).concat(m.heldFixtures))
 world.forEachCollider(c=>{
   total++;active+=Number(c.isEnabled())
   assert(!c.parent()&&!c.isSensor()&&c.isValid())
   bodies.update(JSON.stringify([m.name(c),c.handle,c.translation(),c.rotation(),c.shapeType(),c.collisionGroups(),c.solverGroups()]))
   const id=m.name(c),o=Object.values(c.translation()),v=c.vertices(),idx=c.indices()
   if(id.startsWith('m02.fixed.')){compound++;originals+=idx.length/36}
   const q=c.rotation();assert(q.x===0&&q.y===0&&q.z===0&&Math.abs(q.w)===1)
   if(marked.has(id)){
     support.push([id,o,hash(v),hash(idx)])
     marked.delete(id)
   }
   const buf=new Float32Array(9)
   for(let i=0;i<idx.length;i+=3){
     for(let k=0;k<9;k++)buf[k]=v[3*idx[i+Math.floor(k/3)]+k%3]+o[k%3]
     surface.push(Buffer.from(buf.buffer).toString('hex'))
   }
   bodies.update(c.vertices());bodies.update(c.indices());triangles+=c.indices().length/3
 })
 scene.traverse(o=>{
  if(!o.isMesh)return
  visible++
  art.update(JSON.stringify([o.parent.name,o.name,o.position,o.quaternion,o.scale,o.visible,o.castShadow,o.receiveShadow,o.material.color.getHex(),o.material.side]))
  for(const b of [o.geometry.attributes.position,o.geometry.attributes.normal,o.geometry.index])art.update(b.array)
 })
 assert.equal(visible,6439);assert.equal(total,active)
 const readings=m.watchReturning(0,m.metres)
 assert(readings.length===29&&readings.every(j=>j.proved))
 const witness=readings.flatMap(j=>[-.78,0,.78].map(offset=>m.witnessReturningWheels(j.positionM+offset)))
 const failed=witness.filter(w=>!w.ready)
 assert.equal(marked.size,0)
 const ride=[]
 for(let i=0;i<=Math.floor(m.metres*5);i++)ride.push(m.witnessReturningWheels(i/5))
 for(const s of p.compiled)for(const group of s.groups)for(const part of group){
   const xyz=[0,0,0],lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity]
   part.positions.forEach((v,i)=>{const k=i%3;xyz[k]+=v/(part.positions.length/3);lo[k]=Math.min(lo[k],v);hi[k]=Math.max(hi[k],v)})
   const hit=world.castRayAndGetNormal(new R.Ray({x:xyz[0],y:hi[1]+.0625,z:xyz[2]},{x:0,y:-1,z:0}),hi[1]-lo[1]+.125,true)
   soils.push(hit?[hit.timeOfImpact,hit.normal.y]:null)
 }
 assert.equal(soils.length,6439)
 const replay={routeDigest:hash(JSON.stringify(ride)),points:ride.length,routeGaps:ride.filter(w=>!w.ready).length,
   orderedTriangles:hash(surface.sort().join('')),runningFaces:hash(JSON.stringify(support)),untouchedHeadsAndCaps:support.length}
 const fixed={...replay,compound,originals,total,active,visible,triangles,firstReader:first[0],availableBeforeRead:first[3],groups:scene.children.length,
  seams:readings.length,jointProbes:m.seams.reduce((n,s)=>n+s.checks,0),negativeControls:m.seams.filter(s=>s.negativeWhenMissingMate).length,
  caps:m.heldFixtures.length,queries:quantities,tests:witness.length,failures:failed.length,
  geometry:bodies.digest('hex'),visual:art.digest('hex'),safety:hash(JSON.stringify([m.heldFixtures,readings,witness]))}
 writeFileSync(output+'.rays',JSON.stringify(soils),{flag:'wx'})
 record({source:proof.source,variant,rapier:R.version(),startup,fixed})
 }
}finally{world?.free();await vite.close()}
