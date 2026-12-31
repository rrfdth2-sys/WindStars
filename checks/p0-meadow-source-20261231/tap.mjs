// Measurement-only Vite pre-transform, never present in the production builds or the saved source.
import assert from 'node:assert/strict'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
const {build}=await import(pathToFileURL(resolve('node_modules/vite/dist/node/index.js')))
const [out,mode]=process.argv.slice(2),touched=new Set()
assert(['count','time'].includes(mode))
function mark(s,k,v){assert.equal(s.split(k).length,2,k);return s.replace(k,()=>v)}
const probe={name:'measurement-only',enforce:'pre',transform(s,id){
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
  return s
 }
 if(id===resolve('src/nature.ts')){
  touched.add('grass')
  s=mark(s,'const tiles = new Map<string, T.Mesh>();','const tiles = new Map<string, T.Mesh>(); (globalThis as any).__tiles=()=>tiles;')
  s=mark(s,'scene.add(mesh);','scene.add(mesh); (globalThis as any).__new(a,b,mesh);')
  return s
 }
 if(mode==='count'&&id===resolve('src/land.ts')){
  touched.add('shaft')
  s=mark(s,'scopedTerrain=(x,z)=>','(globalThis as any).__grid("shaft",grades,()=>scopedTerrain,base);scopedTerrain=(x,z)=>')
  return s
 }
 if(mode==='count'&&id===resolve('src/cartography/m02-transfer-ground.ts')){
  touched.add('yard')
  const p=s.indexOf('return (x,z)=>'),e=s.indexOf(';',p)
  assert(p>=0&&e>p&&s.indexOf('return (x,z)=>',p+1)<0)
  return s.slice(0,p)+'const probe:GroundProbe='+s.slice(p+7,e)+';(globalThis as any).__grid("yard",saved,()=>probe,base);return probe'+s.slice(e)
 }
}}
await build({configFile:resolve('vite.m02-world.config.ts'),mode:'production',plugins:[probe],build:{outDir:out,emptyOutDir:false,copyPublicDir:false}})
assert.equal(touched.size,mode==='count'?4:2)
