// Focused fault tests. Use the real methods and the exact two deckRead implementations.
// These isolated Rapier worlds do not count as player input or performance samples.
import assert from 'node:assert/strict'
import {readFileSync as read,writeFileSync as write} from 'node:fs'
import {resolve} from 'node:path'
import {stripTypeScriptTypes as ts} from 'node:module'
import {pathToFileURL} from 'node:url'
import {createHash} from 'node:crypto'
const root=resolve(process.argv[2])
const lock=JSON.parse(read(new URL('trial-lock.json',import.meta.url)))
const flags=JSON.parse(read(resolve(root,'A/observed.json'))).effective
const sha=s=>createHash('sha256').update(s).digest('hex')
const original=k=>read(resolve(root,'source',k),'utf8')
const path=k=>pathToFileURL(resolve(root,'source/node_modules',k)).href
const es=path('@dimforge/rapier3d-compat/rapier.es.js'),three=path('three/build/three.module.js')
const {default:R}=await import(es),T=await import(three)
await R.init()
assert.equal(R.version(),'0.17.3')
const transpile=s=>ts(s).replace(/import\.meta\.env\.([A-Z0-9_]+)/g,(_,k)=>JSON.stringify(flags[k])??'undefined')
const url=s=>'data:text/javascript;base64,'+Buffer.from(s).toString('base64')
const moduleURL=k=>url(transpile(original('src/world/'+k+'.ts')).replaceAll('"@dimforge/rapier3d-compat"',JSON.stringify(es)).replaceAll('"three"',JSON.stringify(three)))
const local=transpile(original('src/world/local-index.ts')).replace('"./p0-motion83"',JSON.stringify(moduleURL('p0-motion83'))).replace('"./p0-query56"',JSON.stringify(moduleURL('p0-query56')))
const {installLocalIndex}=await import(url(local))
const seal=original('src/world/sealed-cells.ts')
const {queryBounds}=await import(url(transpile(seal.slice(seal.indexOf('type V='),seal.indexOf('export const useSealedCells')))+'\nexport {queryBounds}'))
const rows=[]
for(const mode of ['A','B']){
 const raw=read(resolve(root,mode==='A'?'source':'on',lock.member),'utf8')
 assert.equal(sha(raw),mode==='A'?lock.before:lock.after)
 const start=raw.indexOf(mode==='A'?'  const deckRead=':'  const decks=')
 const end=raw.indexOf('  const floorWitness=',start)
 assert(start>0&&end>start)
 const block=transpile(raw.slice(start,end))
 const factory=new Function('R','T','host','rig','guardedCall','plate','pending','authorized','desk','drives',block+'\nreturn deckRead')
 const trial=(label,kind='empty')=>{
  const w=new R.World({x:0,y:0,z:0}),C=R.ColliderDesc
  const make=(x,y=-.05)=>w.createCollider(C.cuboid(.45,.05,.6).setTranslation(x,y,0))
  const deck=make(110),foreign=make(-65),physical=new Map([[deck.handle,{group:'deck'}]])
  const b=w.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(0,.86,0))
  const capsule=w.createCollider(C.capsule(.56,.30),b),controller=w.createCharacterController(.012)
  const obstruction=w.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(8,-.05,0))
  const other=w.createCollider(C.cuboid(.3,.05,.5),obstruction)
  const phys={world:w,capsule,controller},canvas={},p=new T.Vector3(.85,0,0)
  const host={phys,game:{p},busy:()=>kind==='busy'},rig={physical}
  const desk={state:()=>({phase:kind==='dispatch'?'running':'idle'})}
  const drives={mine:{target:()=>kind==='target'},passenger:{target:()=>false}}
  if(kind==='ambiguous')physical.set(foreign.handle,{group:'deck'})
  if(kind==='identity')physical.set(capsule.handle,{group:'vehicle'})
  if(kind==='near'||kind==='tie'){
   deck.setTranslation({x:p.x,y:-.05,z:0})
   if(kind==='tie'){foreign.setTranslation({x:p.x,y:-.05,z:0});physical.set(foreign.handle,{group:'deck'})}
  }
  w.updateSceneQueries()
  const rawSet=w.colliders.raw.coSetTranslation.bind(w.colliders.raw)
  const sense=factory(R,T,host,rig,true,kind==='plate',kind==='pending',kind==='grant',desk,drives)
  installLocalIndex(phys,canvas,[{c:capsule,radius:.86},{c:other,radius:.6}],()=>true,queryBounds)
  const stat=canvas.__p0LocalRead
  assert(stat)
  let skip=false,calls=0
  const prior=w.castRayAndGetNormal
  w.castRayAndGetNormal=function(...a){if(a[1]===.30){skip=a[5]===capsule;calls++}return prior.apply(this,a)}
  b.setNextKinematicTranslation({x:p.x,y:.86,z:0})
  if(kind==='sweep')obstruction.setNextKinematicTranslation({x:p.x,y:-.05,z:0})
  w.step()
  assert.equal(stat().deferred,1)
  if(kind==='changed')foreign.setTranslation({x:p.x,y:-.05,z:0})
  if(kind==='new')make(p.x)
  if(kind==='deleted')w.removeCollider(deck,false)
  if(kind==='sensor')deck.setSensor(true)
  if(kind==='disabled')deck.setEnabled(false)
  if(kind==='raw-deck')rawSet(deck.handle,p.x,-.05,0)
  if(kind==='raw-foreign')rawSet(foreign.handle,p.x,-.05,0)
  const hit=sense(kind==='anchor'?p.clone():p)
  assert.equal(calls,1)
  const count=stat().demand
  const role=c=>c===deck?'deck':c===other?'moving':c===foreign?'foreign':c?'new':null
  const check=()=>w.castRayAndGetNormal(new R.Ray(new T.Vector3(p.x,.18,0),new T.Vector3(0,-1,0)),.26,true,undefined,undefined,capsule,undefined,c=>c.isEnabled()&&!c.isSensor())
  const follow=check(),first=stat()
  w.updateSceneQueries()
  const sync=check(),again=sense(kind==='anchor'?p.clone():p)
  const pack=h=>h?[role(h.collider),h.timeOfImpact,h.normal.y]:null
  if(kind!=='tie')assert.deepEqual(pack(again),pack(hit))
  if(kind!=='raw-foreign')assert.deepEqual(pack(follow),pack(sync))
  assert(skip===(mode==='B'&&['empty','sweep','changed','new','raw-foreign'].includes(kind)),kind+' '+mode)
  if(kind==='empty')assert.equal(count,mode==='B'?0:1)
  if(['near','tie','raw-deck'].includes(kind))assert(hit&&hit.normal.y>.96&&Math.abs(hit.timeOfImpact-.21)<.001)
  if(['sweep','changed','new'].includes(kind))assert(count>0&&follow)
  if(kind==='raw-foreign')assert(sync?.collider===foreign)
  rows.push({mode,label,kind,skip,demand:count,reasons:first.why,landing:pack(hit),after:pack(follow),full:pack(sync),landingFull:pack(again)})
  w.free()
 }
 for(const k of ['empty','near','anchor','plate','pending','grant','busy','target','dispatch','identity','ambiguous','sensor','disabled','deleted','changed','new','sweep','tie','raw-deck','raw-foreign'])trial(k,k)
}
const pairs=rows.slice(0,rows.length/2).map((v,i)=>[v,rows[i+rows.length/2]])
const mismatch=pairs.filter(([a,b])=>JSON.stringify([a.landing,a.after])!==JSON.stringify([b.landing,b.after])).map(x=>x[0].kind)
write(resolve(root,'fault.json'),JSON.stringify({version:R.version(),mismatch,rows},null,1)+'\n',{flag:'wx'})
console.log('recorded',rows.length,'different outcomes',mismatch)
