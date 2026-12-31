// Measurement-only Vite pre-transform, never present in the production builds or the saved source.
import assert from 'node:assert/strict'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
const {build}=await import(pathToFileURL(resolve('node_modules/vite/dist/node/index.js')))
const [out,mode]=process.argv.slice(2),touched=new Set()
assert(['profile','A','B'].includes(mode))
function mark(s,k,v){assert.equal(s.split(k).length,2,k);return s.replace(k,()=>v)}
const at=n=>';(globalThis as any).__mark('+n+');'
const pass=mode==='B'?await import(new URL('./trial.mjs',import.meta.url)):null
const probe={name:'measurement-only',enforce:'pre',transform(s,id){
 if(pass)s=pass.apply(s,id)
 if(id===resolve('src/main.ts')){
  touched.add('frame')
  s=mark(s,'new T.WebGLRenderer({','new (globalThis as any).CPUOnly({')
  s=mark(s,'boot().catch(fail);','(globalThis as any).__boot=boot();')
  s=mark(s,'async function fail(err: unknown) {','async function fail(err: unknown) {(globalThis as any).failBoot=err;')
  s=mark(s,'  function animate(now: number) {',
   '  (globalThis as any).__snap=()=>({canvas,camera,game,phys,scene,rail,quality,last,step,resolution,hero,t});\n  function animate(now: number) {')
  for(const [n,k]of ['renderer.info.reset();','let region = area(p.x, p.z, p.y),','grass(camera.position.x,','stars.forEach((m, i) => {\n      m.rotation.y = t + i;'].entries()){
   s=mark(s,k,'(globalThis as any).__timer('+n+');'+k)
  }
  s=mark(s,'simulate(step);',at(0)+'simulate(step);'+at(21))
  for(const [i,k]of [[1,'const transported=rail?.tick(dt);'],[2,'if(!transported)game.tick('],[18,'world.tick(p);'],[19,'school.tick(dt,p,quality);'],[20,'if (zone.opened && record(book.data.visits, gateId)) save();']])s=mark(s,k,at(i)+k)
  return s
 }
 if(id===resolve('src/physics.ts')){
  touched.add('physics')
  for(const [i,k]of [[3,'this.beforeStepping(p,time);\n    const k = this.controller;'],[4,'k.computeColliderMovement('],[5,'let d = k.computedMovement();'],[6,'this.world.step();\n    p.copy(this.body.translation());'],[16,'p.copy(this.body.translation());\n    p.y -= 0.86;']])s=mark(s,k,at(i)+k)
  return s
 }
 if(id===resolve('src/game.ts')){
  touched.add('game')
  const k='const moved = this.phys.move(p, v, this.time, command?.displacement);'
  return mark(s,k,k+at(17))
 }
 if(id===resolve('src/world/sealed-cells.ts')){
  touched.add('seal')
  s=mark(s,'let armed = false, dirty = false;','let armed = false, dirty = false; (globalThis as any).__sealed=state;')
  for(const [i,k]of [[7,'beforeStep();\n      const result=step.apply(this,args);'],[8,'w.forEachRigidBody(b => {\n      if (state.fallback'],[9,'const plan=guard.close();'],[10,'if(plan?.fallback)all(plan.reason);'],[11,'const result=step.apply(this,args);']])s=mark(s,k,at(i)+k)
  if(mode==='profile')s=mark(s,'state.queries++;','state.queries++;(globalThis as any).__query(name,a);')
  return s
 }
 if(id===resolve('src/world/solver-regions.ts')){
  touched.add('region')
  for(const [i,k]of [[12,'if(!apply){stats.bypass++'],[13,'solve();\n      }finally{'],[14,'while(i>0)set(handles[--i],true);']])s=mark(s,k,at(i)+k)
  return s
 }
 if(id===resolve('src/world/local-index.ts')){
  touched.add('index')
  const k='due=this===pp && args[5]===w.bodies && args[6]===w.colliders;'
  s=mark(s,k,k+at(15))
  if(mode==='profile')s=mark(s,'rebuild.apply(this,args);\n      age=0;','(globalThis as any).__rebuild(0);rebuild.apply(this,args);(globalThis as any).__rebuild(1);\n      age=0;')
  return s
 }
 if(id===resolve('src/nature.ts')){
  touched.add('grass')
  s=mark(s,'const tiles = new Map<string, T.Mesh>();','const tiles = new Map<string, T.Mesh>(); (globalThis as any).__tiles=()=>tiles;')
  s=mark(s,'scene.add(mesh);','scene.add(mesh); (globalThis as any).__new(a,b,mesh);')
  return s
 }
}}
if(pass)pass.check?.()
await build({configFile:resolve('vite.m02-world.config.ts'),mode:'production',plugins:[probe],build:{outDir:out,emptyOutDir:false,copyPublicDir:false}})
if(pass)pass.done()
assert.equal(touched.size,7)
