// Independent device-free tests of the actual three-second sweep and fallback
// paths. Uses native Rapier shapes, synthetic registration and no gameplay claims.
import assert from 'node:assert/strict'
import {readFileSync as read,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {createRequire} from 'node:module'
import {pathToFileURL} from 'node:url'
const req=createRequire(resolve('package.json')),ts=req('typescript')
const url=pathToFileURL(resolve('node_modules/@dimforge/rapier3d-compat/rapier.es.js')).href
const {default:R}=await import(url)
await R.init()
assert.equal(R.version(),'0.17.3')
const file='src/world/solver-regions.ts'
let source=read(file,'utf8')
for(const [name,x,y] of JSON.parse(read(new URL('changes.json',import.meta.url))))if(name===file){
 assert.equal(source.split(x).length,2);source=source.replace(x,y)
}
async function make(on){
 const code=source.replace('"@dimforge/rapier3d-compat"',JSON.stringify(url))
   .replace('import.meta.env.VITE_WS_PRIVATE_P0_STATIC_128',JSON.stringify(on?'1':'0'))
 const js=ts.transpileModule(code,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}}).outputText
 return import('data:text/javascript;base64,'+Buffer.from(js).toString('base64'))
}
const on=await make(true),off=await make(false),result=[]
for(const mode of ['motion','query','edit','unknown','wide','callback','partial','off']){
 const world=new R.World({x:0,y:-9.81,z:0}),host={},api=mode==='off'?off:on
 try{
  // A shared frame at +192. World-space floor is at +43.5 or -43.5.
  function triangle(x,z){
   const points=new Float32Array([x-192-1,0,z-1,x-192,0,z+1,x-192+1,0,z-1])
   return world.createCollider(R.ColliderDesc.trimesh(points,new Uint32Array([0,1,2])).setTranslation(192,0,0))
  }
  const solid=[triangle(43.5,0),triangle(-43.5,0),triangle(-96,0)]
  while(solid.length<4871){const i=solid.length;solid.push(triangle(112+(i%96)*3,90+Math.floor(i/96)*3))}
  const other=triangle(56,100)
  api.registerReturnStatics128(world,mode==='partial'?solid.slice(1):solid)
  const g=api.createSolverRegions(world,host,new Map(),true)
  const read=()=>host.__p0SolverRead()
  const step=(speed=0,allowed=true)=>{
   g.begin();g.sweep({radius:1.5},0,0,0,0,0,0,speed,1/60);g.end()
   let count=-1
   g.run(allowed,()=>{count=solid.filter(c=>c.isEnabled()).length;world.step()})
   return count
  }
  assert.equal(step(),0)
  assert(other.isEnabled())
  const expected=mode!=='off'&&mode!=='partial'
  assert.equal(g.retained,expected)
  if(!expected){assert(solid.every(c=>c.isEnabled()));result.push({mode,retained:false});continue}
  assert.equal(read().stationary.sleeping,4871)
  if(mode==='motion'){
   assert.equal(step(12),2)
   assert(solid[0].isEnabled()&&solid[1].isEnabled()&&!solid[2].isEnabled())
   assert.equal(step(0),2)
   assert.equal(read().stationary.entered,2)
  }
  if(mode==='query'){
   try{g.include(true);assert(solid.every(c=>c.isEnabled()));world.updateSceneQueries()}finally{g.include(false)}
   assert(solid.every(c=>!c.isEnabled()))
   g.reach({min:[-96,0,0],max:[-96,2,0]})
   assert(solid[2].isEnabled())
   const h=world.castRay(new R.Ray({x:-96,y:2,z:0},{x:0,y:-1,z:0}),3,true)
   assert.equal(h?.collider,solid[2])
   // Query activation is independent of the still-distant solver mask.
   assert.equal(step(),0);assert(solid[2].isEnabled())
   assert.equal(read().stationary.asked,1)
  }
  if(mode==='edit'){g.edit(solid[0].handle);solid[0].setTranslation({x:150,y:0,z:0});assert.equal(step(),1)}
  if(mode==='wide')g.reach({min:[-300,-300,-300],max:[300,300,300]})
  if(mode==='unknown')assert.equal(step(NaN),4871)
  if(mode==='callback')assert.equal(step(0,false),4871)
  const {sleeping,entered,asked,stopped}=read().stationary
  if(['edit','wide','unknown','callback'].includes(mode))assert(stopped&&sleeping===0&&solid.every(c=>c.isEnabled()))
  result.push({mode,sleeping,entered,asked,stopped})
 }finally{world.free()}
}
console.log(JSON.stringify(result))
writeFileSync(process.argv[2],JSON.stringify(result,null,2)+'\n',{flag:'wx'})
