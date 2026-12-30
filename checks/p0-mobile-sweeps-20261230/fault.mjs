// Extract the actual beforeStep body. A disposable world supplies native motion,
// callbacks below record the guard boundary. These are synthetic tests, not gameplay.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {createRequire} from 'node:module'
import {pathToFileURL,fileURLToPath} from 'node:url'
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
const root=resolve(process.argv[2]),lib=createRequire(join(root,'package.json')),ts=lib('typescript')
const es=join(root,'node_modules/@dimforge/rapier3d-compat/rapier.es.js')
assert.equal(createHash('sha256').update(readFileSync(es)).digest('hex'),'e0f7783dae9d3d175ec62c0cafdad84261d8c64c5f7da6ae5b24e858cf9ab759')
const R=(await import(pathToFileURL(es))).default
await R.init();assert.equal(R.version(),'0.17.3')
const name='src/world/sealed-cells.ts'
const A=readFileSync(join(root,name),'utf8')
const B=JSON.parse(execFileSync('python3',['-B',fileURLToPath(new URL('partial.py',import.meta.url)),root,'json']))[name]
function make(source,on,deps){
 const i=source.indexOf(source===A?'  function beforeStep(':'  const partialSweep=')
 const j=source.indexOf('  // Registration and arm',i)
 assert(i>0&&j>i)
 const text=source.slice(i,j).replaceAll('import.meta.env','flags')
 const c=ts.transpileModule(text,{compilerOptions:{target:ts.ScriptTarget.ES2022},reportDiagnostics:true})
 assert.equal(c.diagnostics.length,0)
 return new Function('flags',...Object.keys(deps),c.outputText+'\nreturn beforeStep;')(
  {VITE_WS_PRIVATE_P0_DOCK_SWEEP:'1',VITE_WS_PRIVATE_P0_SWEEP_PARTIAL:on?'1':'0'},...Object.values(deps))
}
const v=x=>({x,y:1,z:1})
function scenario(source,on,mode){
 const w=new R.World({x:0,y:0,z:0})
 try{
  w.timestep=1/60
  const body=w.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(0,1,1))
  w.createCollider(R.ColliderDesc.capsule(.56,.30),body)
  const band={radius:.86,count:1}
  const cells=[17,21,-17,80].map((x,i)=>{
   const c=w.createCollider(R.ColliderDesc.cuboid(.25,.25,.25).setTranslation(x,1,1))
   c.setEnabled(false)
   return {min:[x-.25,.75,.75],max:[x+.25,1.25,1.25],live:false,id:i,c}
  })
  const state={scans:0,active:0,nearby:0,predicted:0,fallback:''}
  const steps=[],events=[]
  const activate=(q,why)=>{q.live=true;q.c.setEnabled(true);events.push(why+'-'+q.id)}
  const all=why=>{
   state.fallback=why;events.push('fallback-'+why)
   for(const c of cells)if(!c.live)activate(c,'full')
  }
  const reuse=Object.assign(()=>false,{confirmed(){events.push('confirmed')}})
  const regions={begin(){events.push('begin-region')},sweep(){events.push('sweep')},end(){events.push('end-region')}}
  let bad=''
  const guard={begin(){events.push('begin-owner')},observe(){events.push('observe')},close(){events.push('close');if(bad)return {fallback:true,reason:bad}}}
  const deps={armed:true,retirement:true,state,w,total:cells.length,dock:null,regions,guard,all,
   radii:new Map([[body.handle,band]]),reuse,phys:{body},originalPlayer:body,
   union:{min:[-17.25,.75,.75],max:[80.25,1.25,1.25]},cells,activate,
   flush(){events.push('flush')},retire(){events.push('retire')}}
  const step=make(source,on,deps)
  function sample(){
   events.length=0;step()
   w.propagateModifiedBodyPositionsToColliders();w.updateSceneQueries()
   const h=w.castRay(new R.Ray(v(1),vDir),30,true)
   const ids=cells.filter(q=>q.c.isEnabled()).map(q=>q.id)
   steps.push({ids,events:events.slice(),predicted:state.predicted,nearby:state.nearby,reason:state.fallback,hit:h?.timeOfImpact??null})
  }
  const vDir={x:1,y:0,z:0}
  sample();assert.deepEqual(steps[0].ids,[])
  if(mode==='target'){
   const cached=body.setNextKinematicTranslation.bind(body)
   cached(v(6));sample()
   assert.deepEqual(steps.at(-1).ids,[0]);assert.equal(steps.at(-1).hit,15.75)
   cached(v(-8));sample();assert.deepEqual(steps.at(-1).ids,[0,2])
   cached(v(12));sample();assert.deepEqual(steps.at(-1).ids,[0,1,2])
  }else if(mode==='speed'){
   const d=w.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(0,1,1))
   w.createCollider(R.ColliderDesc.ball(.3),d)
   deps.radii.set(d.handle,{radius:.3,count:1})
   const lateSet=d.setLinvel.bind(d)
   lateSet({x:20,y:0,z:0},true);sample()
   assert.equal(steps.at(-1).predicted,3);assert.deepEqual(steps.at(-1).ids,[0,1,2])
  }else if(mode==='late'){
   const q=cells[3];q.c.setTranslation(v(8));q.min[0]=7.75;q.max[0]=8.25
   sample();assert.deepEqual(steps.at(-1).ids,[3]);assert.equal(steps.at(-1).hit,6.75)
  }else{
   if(mode==='unknown-body')w.createRigidBody(R.RigidBodyDesc.dynamic())
   else if(mode==='invalid-motion')body.nextTranslation=()=>v(NaN)
   else if(mode==='changed-player')deps.phys.body=null
   else if(mode==='invalid-step')w.timestep=.2
   else bad=mode
   sample();assert.equal(steps.at(-1).reason,mode);assert.deepEqual(steps.at(-1).ids,[0,1,2,3])
  }
  return steps.slice(1)
 }finally{w.free()}
}
const cases={}
for(const tag of ['target','speed','late','unknown-body','invalid-motion','changed-player','invalid-step','geometry-epoch','incomplete-roster']){
 const expected=scenario(A,false,tag)
 for(const enabled of [false,true])assert.deepEqual(scenario(B,enabled,tag),expected)
 cases[tag]=expected
}
console.log(JSON.stringify({binding:R.version(),modes:['original','off','on'],cases},null,1))
