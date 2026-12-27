// Snapshot only before the normal sealed guard is armed. No unbounded call on a protected world.
import assert from 'node:assert/strict'
import {readFileSync as read,writeFileSync as write,mkdirSync,symlinkSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {createHash} from 'node:crypto'
import {execFileSync as run} from 'node:child_process'
import {fileURLToPath} from 'node:url'
process.umask(0o077)
const sha=b=>createHash('sha256').update(b).digest('hex')
const hash=v=>sha(JSON.stringify(v,(_,x)=>ArrayBuffer.isView(x)?[x.constructor.name,x.length,sha(Buffer.from(x.buffer,x.byteOffset,x.byteLength))]:x))
const [k,base,work,play,rec,driver,dir]=process.argv.slice(2,9).map(p=>resolve(p)),lane=process.argv[9]
assert.equal(sha(read(join(k,'inputs.mjs'))),'a2430837ec2f331132e46f5c5d8099816e08228e881c7d255349cad56bbb3262')
const {source,webInventory,baseEnv,save,recovery,json}=await import(pathToFileURL(join(k,'inputs.mjs')))
assert.equal(source(join(base,'coach')).sha256,'87aa56313129457671257ca308a2fafa9a08ff3c3e49364aa21604533746c82f')
assert.equal(source(join(work,'coach')).sha256,'103010a000a17d357c240f6bba68414efe27bf473e230861b9af0ddae68a8488')
assert.equal(webInventory(join(base,'raw')).manifest.sha256,'809381dba46ef1643a5ef86352706da4e96d5b29323122f6156e4eb4979e592a')
assert.equal(webInventory(join(play,'web')).manifest.sha256,'6306e2c92ceeb58afcafb48e907a004604f6ceb8d1e72b531671c0e893af7d56')
recovery(rec)
if(!lane){
 mkdirSync(dir)
 for(const mode of ['off','unified'])run(process.execPath,[fileURLToPath(import.meta.url),k,base,work,play,rec,driver,dir,mode],{env:baseEnv(),stdio:'inherit'})
 const a=json(join(dir,'off.json')),b=json(join(dir,'unified.json'))
 assert.equal(a.rows.length,b.rows.length)
 const changed=a.rows.flatMap((v,i)=>v===b.rows[i]?[]:[i])
 assert.deepEqual(changed,[a.board.index])
 assert.equal(a.board.index,b.board.index)
 assert.equal(a.board.id,b.board.id)
 assert.equal(a.board.invariant,b.board.invariant)
 assert.equal(a.bodyHash,b.bodyHash)
 assert.deepEqual(a.guard,b.guard)
 assert(Math.abs(a.board.drop)<1e-5&&Math.abs(b.board.drop-.125)<1e-5)
 assert.deepEqual(a.shapeCounts,b.shapeCounts)
 const result={status:'PASS',scope:'Full native map at blank spawn, before guard activation, geometry and collision settings. No protected reads after activation except normal guard observer.',
  baseSource:a.source,candidateSource:b.source,web:b.web,shapes:b.shapeCounts,colliders:b.rows.length,
  unchanged:b.rows.length-changed.length,changed:changed.length,unchangedHash:hash(b.rows.filter((_,i)=>!changed.includes(i))),
  before:hash(a.rows),after:hash(b.rows),beforeBoard:a.board,afterBoard:b.board,bodies:b.bodies,bodyHash:b.bodyHash,guard:b.guard}
 save(join(dir,'summary.json'),result)
 console.log(result)
}else{
 assert(['off','unified'].includes(lane))
 const src=join(lane==='off'?base:work,'coach'),web=lane==='off'?join(base,'raw'):join(play,'web')
 process.chdir(src)
 let host=read(join(driver,'tools/m04-a/native-host.mjs'),'utf8')
 assert.equal(sha(host),'8eb32ea19faea6de6abfcbb9b0a3cda6ece25c251e8eb807196ea0c867e36b51')
 const key='    (await mod("world/sealed-cells")).armSealedCells(phys,canvas);'
 assert.equal(host.split(key).length,2)
 host=host.replace(key,'    await run({pre:true,scene,phys,T});\n'+key)
 const modPath=join(dir,lane)
 mkdirSync(modPath)
 symlinkSync(join(src,'node_modules'),join(modPath,'node_modules'),'dir')
 symlinkSync(join(driver,'tools/m04-a/pins.mjs'),join(modPath,'pins.mjs'))
 const module=join(modPath,'probe.mjs')
 write(module,host.replace('"../../cache"','"./cache"'),{flag:'wx'})
 const {withHost}=await import(pathToFileURL(module))
 let seed=37121
 Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
 let data
 await withHost(rec,web,async({pre,scene,phys,T,canvas})=>{
  if(!pre){
   const s=canvas.__p0SealedRead(),g=canvas.__p0Guard53()
   assert(!s.fallback&&!g.fallbacks&&s.buffers.length===2&&s.buffers.every(Boolean)&&s.active===106)
   data.guard={owned:g.owned,active:s.active,buffers:s.buffers,vehicles:g.vehicles,lifts:g.lifts,steps:s.steps}
   return
  }
  const pts=[],rows=[],bodies=[],shapeCounts={},boards=[]
  scene.traverse(o=>{if(o.isMesh&&o.name.endsWith('.exit.6'))boards.push(o)})
  const board=boards.find(o=>o.name.startsWith('m02.ridge-tide.'))??(boards.length===1?boards[0]:null)
  assert(board,JSON.stringify(boards.map(o=>o.name)))
  phys.world.forEachRigidBody(b=>bodies.push(hash([b.handle,b.bodyType(),b.numColliders(),b.translation(),b.rotation(),b.isEnabled()])))
  phys.world.forEachCollider(c=>{
   const v=c.translation(),q=c.rotation(),t=c.shapeType()
   shapeCounts[t]=(shapeCounts[t]||0)+1
   const attr=[c.handle,c.parent()?.handle??null,t,c.isSensor(),c.isEnabled(),c.collisionGroups(),c.solverGroups(),c.friction(),c.restitution(),c.density(),c.contactSkin(),c.activeHooks(),c.activeEvents(),c.activeCollisionTypes(),c.frictionCombineRule(),c.restitutionCombineRule()]
   if(board.position.distanceTo(v)<.00005){
    assert(c.isEnabled()&&!c.isSensor()&&!c.parent())
    const extent=new T.Vector3().copy(c.halfExtents()).multiplyScalar(2)
    const err=board.scale.distanceTo(extent),dot=Math.abs(board.quaternion.dot(new T.Quaternion().copy(q)))
    assert(err<1e-5&&dot>.99999)
    const axis=new T.Vector3(board.scale.x,0,0).applyQuaternion(board.quaternion)
    const run=Math.hypot(axis.x,axis.z);assert(Math.abs(run-.365)<1e-5&&Math.abs(board.scale.z-1.45)<1e-5)
    pts.push({index:rows.length,id:board.name,invariant:hash(attr),drop:+(-axis.y).toFixed(6),run:+run.toFixed(6),width:board.scale.z,meshErrorM:err,rotationDot:dot})
   }
   rows.push(hash([attr,v,q,c.shape]))
  })
  assert.equal(pts.length,1)
  assert.equal(rows.length,phys.world.colliders.len())
  assert.equal(bodies.length,1414)
  data={source:source(src).sha256,web:webInventory(web).manifest.sha256,rows,shapeCounts,board:pts[0],bodies:bodies.length,bodyHash:hash(bodies)}
 },'tour')
 save(join(dir,lane+'.json'),data)
}

