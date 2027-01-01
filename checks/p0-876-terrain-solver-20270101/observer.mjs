// Build-only observer. Return the original instance or single-hit result unchanged.
// No patched Rapier prototype or injected game state. Absolute paths and geometry stay local.
import {relative,resolve,basename} from 'node:path'
import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
const ts=createRequire(resolve('package.json'))('typescript')
const seen=new Set(),counts={}
const note={
 'physics:208':'kind','physics:214':'kind',
 'p0-playable-forge:35':'[type,detail876]','p0-playable-forge:38':'kind',
 'm02-underground-batch:65':'[line.id,color]',
 'm02-measured-heads:32':'item.id','m02-return-shared-mesh:61':'id',
 'm02-intertie-switch:48':'id','m02-intertie-switch:57':'q.id','m02-intertie-switch:73':'[id,name]','m02-intertie-switch:76':'[id,name]',
 'm02-shaft-entry:56':'id','m02-jade-west-return-entry:86':'name','m02-jade-west-return-entry:98':'[p.role,p.id]',
 'm02-spread-install:77':'[id,label]','m02-template-structures:20':'id',
 'm02-transfer-native-fixture:44':'[tag,id,color]','m02-transfer-native-fixture:201':'role',
 'm02-s43-carrier:43':'[o.id,o.prefix,label]','m02-s43-carrier:71':'[o.id,o.prefix]','m02-s43-carrier:110':'[o.id,o.prefix]',
 'm02-loaded-field-preview:67':'id','m02-loaded-lift-device:45':'[kind,segment?.role]',
 'm02-loaded-lift-mechanics:34':'id','m02-earthwork-mount:20':'name',
 'traffic:62':'line?.kind','traffic:69':'line?.kind'
}
const creations=new Set(['createCollider','createRigidBody','box','shell','disc'])
const reads=new Set(['castRayAndGetNormal','intersectionWithShape','castRay','castShape','computedCollision','projectPoint','projectPointAndGetFeature','intersectionWithPoint'])
export const probe={name:'desktop-terrain-solver-membership',enforce:'pre',transform(s,id){
 const f=relative(process.cwd(),id)
 if(!/^(src|studio)\/.*\.ts$/.test(f)||f.endsWith('.d.ts'))return null
 function once(k,v){assert.equal(s.split(k).length,2,k);s=s.replace(k,()=>v)}
 function before(k,v){once(k,v+k)}
 function after(k,v){once(k,k+v)}
 if(f==='src/main.ts'){
   once('new T.WebGLRenderer({','new (globalThis as any).CPUOnly({')
   once('boot().catch(fail);','(globalThis as any).__boot=boot();')
   after('async function fail(err: unknown) {','(globalThis as any).failBoot=err;')
   before('  function animate(now: number) {','(globalThis as any).__snap=()=>({canvas,camera,game,phys,scene,rail,world,quality,last,step,resolution,hero,t,acc});\n')
 }
 if(f==='src/physics.ts')after('export const initPhysics = () => R.init();',' (globalThis as any).__rap876=R;')
 if(f==='src/world/sealed-cells.ts'){
  after('pending.set(world, {cells, pins:[...pins], byHandle, shared,registry});',' (globalThis as any).__sealed876={world,byHandle,registry,pins,shared};')
  after('forIndex(true);',' (globalThis as any).__index876(w);')
 }
 if(f==='src/world/solver-regions.ts'){
  after('stats.indexed=cold.size;',' (globalThis as any).__regions876={w,cold,indexed:new Set(cold.keys())};')
  after('for(;i<handles.length;i++)set(handles[i],false);',' (globalThis as any).__duringMask(w,handles,stats.steps);')
  after('        solve();',' (globalThis as any).__narrow(w,stats.steps);')
 }
 if(f==='studio/forge/p0-playable-forge.ts'){
  once('type:keyof typeof types)=>','type:keyof typeof types,detail876?:unknown)=>')
  once('solid(p.position,p.rotation,p.size,"solidTrack")','solid(p.position,p.rotation,p.size,"solidTrack",[k,p.color])')
  once('solid(p,q,size,"civil")','solid(p,q,size,"civil",kind)')
 }
 seen.add(f)
 if(!/\.(createRigidBody|createCollider|box|shell|disc|castRayAndGetNormal|intersectionWithShape|castRay|castShape|computedCollision|projectPoint|projectPointAndGetFeature|intersectionWithPoint)\s*\(/.test(s))return s
 const tree=ts.createSourceFile(id,s,ts.ScriptTarget.Latest,true),edits=[]
 function visit(n){
  if(ts.isCallExpression(n)&&ts.isPropertyAccessExpression(n.expression)){
   const k=n.expression.name.text
   if(creations.has(k)||reads.has(k)){
    const start=n.getStart(tree),line=tree.getLineAndCharacterOfPosition(start).line+1
    const loc=JSON.stringify(f+':'+line),meta=note[basename(id,'.ts')+':'+line]
    const record=creations.has(k)?'__tag876':'__hit876'
    counts[k]=(counts[k]??0)+1
    edits.push([start,'((globalThis as any).'+record+'('+loc+',"'+k+'",'])
    edits.push([n.end,(meta&&creations.has(k)?','+meta:'')+'))'])
   }
  }
  ts.forEachChild(n,visit)
 }
 visit(tree)
 for(const [at,v] of edits.sort((a,b)=>b[0]-a[0]))s=s.slice(0,at)+v+s.slice(at)
 return s
}}
export function verify(){
 for(const f of ['src/main.ts','src/physics.ts','src/world/sealed-cells.ts','src/world/solver-regions.ts','studio/forge/p0-playable-forge.ts'])assert(seen.has(f),f)
 assert(counts.createCollider>25&&counts.createRigidBody>5)
 console.log('observed source call sites',counts)
}
