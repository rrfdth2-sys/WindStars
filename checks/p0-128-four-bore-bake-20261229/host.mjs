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
const file=n=>new URL(n,import.meta.url)
const changes=load(file('changes.json')), overlay=new Map()
const extra=join(root,'src/cartography/bore-shell128.ts')
const hashes={}
function pin(path,sha){
 const b=read(join(root,path));assert.equal(hash(b),sha,path)
 hashes[path]=sha;return b.toString()
}
pin('src/cartography/m02-return-shared-mesh.ts','9b48d6c53aa5f04910771e490c2c3e567be75f0d03fd4ac2b2fc4ddbcee1d4e8')
pin('src/cartography/m02-return-unified-closed.ts','308217a8ac2857623f5c7e6caf79caa2aac6cdd8d5c11a16ca046f5706832df8')
pin('src/cartography/rail-cart.ts','ff5e4d2f1d01ed98fc21c3ff71e185096b91d9488d05c81515e0a6668f1b432d')
pin('src/cartography/rail-volume.ts','8b3fa6055690198327b3f0bc90c54f62239a7586bc92dd610aba3487b087d025')
pin('src/cartography/rail-line.ts','05d0301bf6f1ea6cabf6b0d8cf5db773172a7897fc60892552c9ea7a9a219e38')
pin('src/physics.ts','7beee52c5558f34252a57da25db0ddc16fcb5590850c75c1696ec313ec8fb89c')
pin('src/animation/swordAssist.ts','f9301e62708f76d71efafb3104ec5e66a6c2e8681a388aa5e01820e9a6e4c1af')
const ride=pin('src/cartography/m02-world-ride.ts','cd88bfde96f255744019171462991b3a99f5e406fbd6786595fac4e801f709f3')
const bay=JSON.parse(pin('studio/examples/m02/jade-s43-return-north-cw-main-inspection.candidate.json','b047b513f3d077bcfe599e070b984d323dd9af43545631cd6f8f467b4e2e4fe7')).geometry.berth
assert(bay.noTeleport&&bay.floorIds.length===1)
const overlayHashes={}
for(const [path,x,y]of changes){
 const id=join(root,path),s=overlay.get(id)??read(id,'utf8')
 assert.equal(s.split(x).length,2)
 overlay.set(id,s.replace(x,y));overlayHashes[path]=hash(overlay.get(id))
}
overlay.set(extra,read(file('bore-shell128.ts'),'utf8'))
overlayHashes['src/cartography/bore-shell128.ts']=hash(overlay.get(extra))
const ts=req('typescript')
const between=(a,b,offset=0)=>{
 const i=ride.indexOf(a,offset),j=ride.indexOf(b,i+a.length)
 assert(i>=0&&j>i,a);return ride.slice(i,j)
}
// Extract only original shell, station and step clearance functions. Leave
// their predicates, margins, samples, frame transforms and shape casts intact.
const driver='export function bind(world,phys,obstacle,game,floorHandles,lane,R,T,railFrame,vehicle){'+
 'const V=T.Vector3,up=new V(0,1,0),down=new V(0,-1,0),upright=new T.Quaternion(),sample={},lift=false,shaft=false;'+
 between('const chassisThicknessM=', '  box(model,')+
 between('const occupiedEnvelopeBottom=', '  const sampleBlocker=')+
 between('const pos=(f:PartCal','  let shapeQueries=')+
 between('const emptySolid=(c:R.Collider)','  function query(')+
 between('function stationFoot(','  let receivingHold:')+
 between('function onPlatform(','  const north=ground')+
 'function query(a,b,empty=false,wide=true){const at=railFrame(lane.at(a));'+
 between('const length=Math.abs(b-a),count=', '    // Stream the actual area')+
 'const bodyShape=wide?bankBody:shape;'+
 between('let prev=at;', '      shapeQueries++;')+
 'if(hit)return {c:hit.collider,freeM:length*(j-1+T.MathUtils.clamp(hit.time_of_impact,0,1))/count};'+
 between('const overlap=', '      if(overlap)',ride.indexOf('let prev=at;'))+
 'if(overlap)return {c:overlap,freeM:length*(j-1)/count};prev=f;}return {freeM:length,c:null};}'+
 'const tideBody=null;let lastObstacleS=NaN,lastObstacleY=NaN;'+
 between('function syncShell(p:PartCal','\n  }\n',ride.indexOf('function syncShell(p:PartCal'))+'\n  }'+
 'return {stationFoot,onPlatform,seat,transferClear,query,bankBody,shape,pos,solid,syncShell}}'
const {bind}=await import('data:text/javascript;base64,'+Buffer.from(ts.transpileModule(driver,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}}).outputText).toString('base64'))
const bytes=b=>b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)
const pack=read(join(output,'private.bore.json'))
const stock=variant==='original'||/^A[01]$/.test(variant)
const handled=new Set()
globalThis.location=new URL('https://appassets.androidplatform.net/index.html')
process.env.NODE_ENV='production'
const vite=await createServer({root,cacheDir:join(output,'.vite-bore'),configFile:false,envFile:false,mode:'production',logLevel:'error',
 resolve:{alias:{'@dimforge/rapier3d-compat':rapier}},
 plugins:[{name:'bore-128',enforce:'pre',resolveId(name){if(!stock&&name==='./bore-shell128')return extra},load(id){if(!stock&&overlay.has(id)){handled.add(id);return overlay.get(id)}}},{name:'four-districts',enforce:'pre',resolveId(name,src){
  if(src?.endsWith('/cartography/active.ts'))return name==='./districts.json'?disk:name==='./surface-flora-compiled.json'?flora:null
 }}],server:{middlewareMode:true,watch:null,hmr:false},optimizeDeps:{noDiscovery:true,include:[]},
 define:{__WS_PRIVATE_CREEK__:'true',__WS_PRIVATE_FACADES__:'true',...Object.fromEntries(Object.entries(flags).map(([k,v])=>['import.meta.env.'+k,JSON.stringify(v)]))}})
const cpu=()=>{const {user,system}=process.threadCpuUsage();return (user+system)/1000}

const mod=name=>vite.ssrLoadModule('/src/'+name+'.ts')
const R=(await vite.ssrLoadModule(rapier)).default
await R.init();assert.equal(R.version(),'0.17.3')
const {height,mountUnifiedReturnOpenings}=await mod('land')
const {Physics}=await mod('physics')
const {SwordAssist}=await mod('animation/swordAssist')
const {createRailCart}=await mod('cartography/rail-cart')
const {compileFixedRailLane}=await mod('cartography/rail-line')
const {railFrame}=await mod('cartography/rail-volume')
const {mountReturnMeshes}=await mod('cartography/m02-return-shared-mesh')
const {prepareUnifiedReturn,mountUnifiedReturnClosed}=await mod('cartography/m02-return-unified-closed')
const {readBore128}=stock?{}:await mod('cartography/bore-shell128')
assert.equal(handled.size,stock?0:3)
const raw=JSON.parse(source)
const site='north-real-cw-main-tunnel',section=raw.sections.find(s=>s.id===site),parts=section.partGroups.flat()
const rows=JSON.parse(pack),names=new Map(rows.flatMap(row=>row.parts.map(id=>[id,row.id])))
const base='m02.north.cw-main.underpass.'
const localLane=compileFixedRailLane('main',section.edges,.16,6,0)
const frame=s=>railFrame(localLane.at(s)),v=(x,y,z)=>new T.Vector3(x,y,z)
const asVec=t=>new T.Vector3().copy(t)
const now=()=>performance.now(),mem=()=>{const {rss,heapUsed,external,arrayBuffers}=process.memoryUsage();return {rss,heapUsed,external,arrayBuffers}}
let opened=false
async function prepare(on,custom){
 const before=mem(),c=cpu(),begin=now()
 const data=await prepareUnifiedReturn(bytes(source),height,on?bytes(custom??pack):undefined)
 const prepareMs=now()-begin,prepareCpuMs=cpu()-c
 assert(data.welded&&data.compiled.length===30&&data.traffic===false)
 assert.equal(data.bore128?.size??0,on&&!custom?55:0)
 if(!opened){mountUnifiedReturnOpenings(data.cuts.groups.map(q=>q.cells));opened=true}
 return {data,prepareMs,prepareCpuMs,before,after:mem()}
}
function local(data,on){
 const phys=new Physics(),w=phys.world,scene=new T.Scene(),objects=new Map(),ids=new Map()
 const row=data.compiled.find(x=>x.owner===site)
 const before=mem(),initial=w.colliders.raw.len(),t=now(),c=cpu()
 for(const batch of row.groups){
  const m=mountReturnMeshes(scene,w,batch,true,data.refs,data.welded,batch===row.groups[0]?data.bore128:undefined)
  for(const [id,collider]of m.colliders){
   assert(collider.isValid()&&!collider.isSensor()&&collider.isEnabled()&&!collider.parent())
   objects.set(id,collider);ids.set(collider.handle,id)
  }
 }
 const mounted={ms:now()-t,cpuMs:cpu()-c,before,after:mem(),initial,site:objects.size,total:w.colliders.raw.len()}
 assert.equal(objects.size,on?413:460);assert.equal(ids.size,objects.size)
 assert.equal(mounted.total,initial+objects.size)
 const heads=new Set(row.heads.map(id=>objects.get(id)));assert.equal(heads.size,64)
 const obstacle=phys.box(0,-999,0,2.4,.72,1.30)
 w.updateSceneQueries() // Publish the separate car fixture before inspecting its index.
 const game={p:v(...bay.center)},floors=new Map([[bay.id,new Set([objects.get(bay.floorIds[0]).handle])]])
 const api=bind(w,phys,obstacle,game,floors,localLane,R,T,railFrame,{at:()=>localLane.at(bay.sM)})
 const place=p=>{
  phys.stream(p)
  const f=p.clone().add(v(0,.86,0))
  phys.body.setTranslation(f,true);phys.body.setNextKinematicTranslation(f)
  w.propagateModifiedBodyPositionsToColliders();w.updateSceneQueries()
 }
 return {w,phys,objects,ids,heads,obstacle,scene,game,api,mounted,place,on,close:()=>w.free()}
}
const receipt={hashes,overlayHashes,rideFragment:hash(driver),inputs:{four:hash(source),offline:hash(pack),districts:hash(read(disk)),flora:hash(read(flora)),flags:hash(JSON.stringify(flags))},
 rapier:R.version(),ts:ts.version,node:process.version}
const save=(name,x)=>writeFileSync(join(output,name),typeof x==='string'?x:JSON.stringify(x,null,1)+'\n',{flag:'wx',mode:0o600})
export {T,R,v,asVec,frame,localLane,site,base,section,parts,rows,names,bay,prepare,local,mountUnifiedReturnClosed,
 readBore128,bytes,pack,createRailCart,SwordAssist,now,mem,cpu,hash,save,receipt,vite,variant}
