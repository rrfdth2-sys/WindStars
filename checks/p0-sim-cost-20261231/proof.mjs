// Use actual Rapier and production solver / edit / pre-query hooks in a small, private world.
// An observer surrounds the real native solve. No game position or permission is injected.
import {readFileSync as read,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {stripTypeScriptTypes} from 'node:module'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const home=resolve(process.argv[2]),out=resolve(process.argv[3])
const stamp=JSON.parse(read(new URL('trial-lock.json',import.meta.url)))
const sha=x=>createHash('sha256').update(x).digest('hex')
const es=pathToFileURL(resolve('node_modules/@dimforge/rapier3d-compat/rapier.es.js')).href
const {default:R}=await import(es)
await R.init()
assert.equal(R.version(),'0.17.3')
const flags=JSON.parse(read('../recipe.json')).flags
function moduleURL(f,dependency){
 let s=stripTypeScriptTypes(read(f,'utf8')).replaceAll('"@dimforge/rapier3d-compat"',JSON.stringify(es))
 if(dependency)s=s.replace('"./p0-query56"',JSON.stringify(dependency))
 s=s.replace(/import\.meta\.env\.([\w]+)/g,(_,k)=>JSON.stringify(flags[k])??"undefined")
 return 'data:text/javascript;base64,'+Buffer.from(s).toString('base64')
}
const proof56=moduleURL('src/world/p0-query56.ts')
const {installLocalIndex}=await import(moduleURL('src/world/local-index.ts',proof56))
const runner=async(mode)=>{
 const file=mode==='A'?stamp.path:resolve(home,'on',stamp.path)
 assert.equal(sha(read(file)),mode==='A'?stamp.original:stamp.member)
 const {createSolverRegions}=await import(moduleURL(file))
 const w=new R.World({x:0,y:-9.81,z:0}),canvas={}
 const C=R.ColliderDesc
 const objects=new Map()
 function add(name,c){const item=w.createCollider(c);objects.set(name,item);return item}
 function box(name,x,y=0,z=0){return add(name,C.cuboid(.06,.05,.05).setTranslation(x,y,z))}
 const floor=add('support',C.cuboid(1,.05,1))
 box('same+',15.74);box('same-',-15.74);box('sameY',0,15.75);box('sameZ',0,0,-15.75)
 box('velocity',29.95)
 box('otherBody',-98)
 box('diagonal',46,0,44)
 const late=box('late',80),remove=box('old',-210)
 const held=box('pinned',137)
 add('sensor',C.cuboid(.1,.04,.1).setTranslation(120,0,10).setSensor(true))
 add('upright',C.cuboid(.05,1,.05).setTranslation(125,0,2))
 add('contactSkin',C.cuboid(.1,.05,.1).setTranslation(-430,0,13).setContactSkin(.01))
 add('edgeMesh',C.trimesh(new Float32Array([-9,0,-.2,1,0,.2,1,0,-.2]),new Uint32Array([0,1,2])).setTranslation(20,0,0))
 add('edgeBox',C.cuboid(3.5,.03,.04).setTranslation(14,0,3).setRotation({x:0,y:Math.sin(.21),z:0,w:Math.cos(.21)}))
 box('far',710)
 const actor=w.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(0,.25,0))
 const ball=w.createCollider(C.ball(.20),actor)
 const ctrl=w.createCharacterController(.012)
 const phys={world:w,capsule:ball,controller:ctrl}
 const regions=createSolverRegions(w,canvas,new Map([[held.handle,true]]))
 assert(regions)
 w.updateSceneQueries()
 let observed,exception=false
 const pp=w.physicsPipeline,solver=pp.step
 pp.step=function(...a){
   observed=[...objects].filter(([,c])=>!c.isEnabled()).map(([n])=>n).sort()
   for(const name of ['pinned','upright','sensor','support','contactSkin','edgeMesh','edgeBox'])assert(!observed.includes(name),name)
   if(exception)throw Error('planned solve rejection')
   return solver.apply(this,a)
 }
 // Include the live local-index setter interceptors. Unknown query extents always select the full refresh.
 installLocalIndex(phys,canvas,[{c:ball,radius:.20}],()=>true,()=>null,regions)
 assert.equal(typeof canvas.__p0LocalRead,'function')
 const band={radius:.25},ballBand={radius:.21},extra={radius:.2}
 const proof=[]
 const step=(label,x=0,y=0,z=0,X=x,Y=y,Z=z,v=0,player=false,second=false)=>{
   const p=actor.translation(),s=actor.linvel(),speed=Math.hypot(s.x,s.y,s.z)
   regions.begin()
   regions.sweep(ballBand,p.x,p.y,p.z,p.x,p.y,p.z,speed,w.timestep)
   if(second)regions.sweep(extra,-98,0,0,-98,0,0,0,w.timestep)
   regions.sweep(band,x,y,z,X,Y,Z,v,w.timestep,player)
   regions.end()
   observed=null
   if(exception)assert.throws(()=>w.step(),/planned solve rejection/)
   else w.step()
   assert(observed)
   for(const c of objects.values())assert(c.isEnabled())
   const st=canvas.__p0SolverRead()
   assert.equal(st.masked,observed.length)
   if(label)proof.push({label,masked:observed,count:st.masked,invalidated:st.invalidated,bypass:st.bypass,restored:st.restored})
   return observed
 }
 const ray=(x,z=0)=>w.castRay(new R.Ray({x,y:1,z},{x:0,y:-1,z:0}),2,true)
 const initial=step('initial')
 assert(initial.includes('far')&&initial.includes('late'))
 for(const c of ['same+','same-','sameY','sameZ'])assert.equal(initial.includes(c),mode==='B')
 const direct=ray(710)
 assert(direct?.collider===objects.get('far')&&Math.abs(direct.timeOfImpact-.95)<.0001)
 assert(!step('positive same coarse span',2).includes('same+'))
 assert(!step('negative same coarse span',-2).includes('same-'))
 assert(!step('rising platform',0,0,0,0,2,0).includes('sameY'))
 assert(!step('reverse Z',0,0,-2).includes('sameZ'))
 assert(!step('three second prediction',0,0,0,0,0,0,6).includes('velocity'))
 assert(!step('second body',0,0,0,0,0,0,0,false,true).includes('otherBody'))
 assert(!step('diagonal next pose',0,0,0,44,0,44).includes('diagonal'))
 const back=step('return')
 assert(!back.includes('same+')&&!back.includes('otherBody')&&!back.includes('diagonal'))
 const invalid=canvas.__p0SolverRead().invalidated
 late.setTranslation({x:2,y:.8,z:0})
 const hit=ray(2)
 assert(hit?.collider===late&&Math.abs(hit.timeOfImpact-.15)<.0001)
 assert(!step('public editor').includes('late'))
 w.removeCollider(remove,false);objects.delete('old')
 const replacement=box('new',-210)
 assert(ray(-210)?.collider===replacement)
 assert(!step('replacement').includes('new'))
 assert.equal(canvas.__p0SolverRead().invalidated,invalid+2)
 assert.deepEqual(step('missing bound',NaN),[])
 assert.deepEqual(step('out of domain',40000),[])
 assert.deepEqual(step('unverified large sweep',0,0,0,0,0,0,85),[])
 assert(step('verified large sweep',0,0,0,0,0,0,85,true).includes('far'))
 assert.equal(canvas.__p0SolverRead().bypass,3)
 for(let n=0;n<28;n++)step('')
 assert(Math.abs(actor.translation().y-.25)<.01)
 assert(ray(.66)?.collider===floor)
 exception=true
 assert(step('throw after mask').includes('far'))
 assert(objects.get('far').isEnabled())
 const final=canvas.__p0SolverRead()
 assert.equal(final.steps,final.restored+final.bypass)
 const result={mode,proof,direct:direct.timeOfImpact,late:hit.timeOfImpact,actor:actor.translation(),final}
 w.free()
 return result
}
const a=await runner('A'),b=await runner('B')
assert.equal(a.final.indexed,b.final.indexed)
assert.deepEqual(a.actor,b.actor)
writeFileSync(out,JSON.stringify({rapier:R.version(),tests:[a,b]},null,1)+'\n',{flag:'wx'})
console.log('passed',a.proof.length,b.proof.length,a.final,b.final)
