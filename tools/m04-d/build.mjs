// Private builder for an authorised, recovered source checkout.
// Every source edit is in a new temporary copy. Main without the flag is byte-identical.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {spawnSync} from 'node:child_process'
import {readFileSync as read,writeFileSync as write,cpSync,existsSync,realpathSync,
  symlinkSync,mkdirSync,mkdtempSync,readdirSync} from 'node:fs'
import {resolve,join} from 'node:path'
import {tmpdir} from 'node:os'

const hash=data=>createHash('sha256').update(data).digest('hex')
const option=(key,base='0')=>{
 const value=process.env['WS_M04_D'+key]??base
 assert(['0','1'].includes(value),'Specify an explicit 0 or 1 for WS_M04_D'+key)
 return value==='1'
}
const enabled=option(''),visual=enabled&&option('_VISUAL','1')
const ridge=option('_RIDGE')
if(ridge)assert(enabled,'The S14 visit is an additional opt-in inside M04-D')
const discovery=enabled&&option('_DISCOVERY',visual?'1':'0')
if(!visual)assert(!discovery,'A hidden route must not record discoveries')
const measure=option('_QA')
if(!enabled)assert(!option('_VISUAL')&&!option('_DISCOVERY'),'First enable the private candidate')
assert(process.argv.length===4,'node tools/m04-d/build.mjs AUTHORIZED_RECOVERY NEW_PRIVATE_OUTPUT')
const recovery=realpathSync(process.argv[2]),out=resolve(process.argv[3])
assert(!existsSync(out)&&!existsSync(out+'.receipt.json')&&!existsSync(out+'.m04d.json'))
assert(!out.startsWith(recovery+'/')&&!out.startsWith(realpathSync('.')+'/'))
const main='src/main.ts',baseline=read(main,'utf8')
assert.equal(hash(baseline),'173f581c41e59ff63540a9fa376f3b7df232fb09056382a9ff31cb9a9f8fc835')
const folder=mkdtempSync(join(tmpdir(),'m04d-private-'))
for(const p of ['src','tools','studio','tests','checks','package.json','vite.config.ts','vite.m02-world.config.ts',
 'tsconfig.json','index.html'])cpSync(p,join(folder,p),{recursive:true})
const modules=join(folder,'node_modules')
mkdirSync(modules)
for(const entry of readdirSync('node_modules')){
 if(entry.startsWith('.'))continue
 symlinkSync(realpathSync(join('node_modules',entry)),join(modules,entry),'dir')
}
let code=baseline
function after(marker,snippet){
 assert.equal(code.split(marker).length,2,'unexpected game hook '+marker)
 code=code.replace(marker,marker+'\n'+snippet)
}
if(enabled){
 after('  const route = pilgrimage(world, book.data, p);',
   (ridge?'  const m04d = (await import("./preview/m04-d/ridge")).mountRidge(':
     '  const m04d = (await import("./preview/m04-d/index")).mountM04D(')+
   '{scene,collection:assets.scenery.scene,height,world,toast,\n'+
   '    clearance:(o,d,l)=>lod.clearance(o,d,phys.ray(o,d,l))},'+JSON.stringify({visual,discovery})+(ridge?',canvas.dataset':'')+');')
 after('    world.tick(p);',
   '    m04d.step(p, !transported && !rail?.busy() && phys.grounded && !game.air && !game.climb && !game.glide && !game.fly && !game.swim);')
 after('    lod(camera, quality, underground);',
   '    m04d.draw(camera,quality,underground,!paused&&!lens&&!rail?.busy(),dt);')
}
if(measure){
 // Read-only probe, identical in both builds. renderer.info.autoReset=false;
 // the game's frame resets before simulation and this sample follows grading.
 assert(code.includes('renderer.info.autoReset = false;')&&code.includes('renderer.info.reset();'))
 after('    elapsed += ms;',
   '    (canvas as any).m04dRead={now,ms,quality,size:[canvas.width,canvas.height],eye:camera.position.toArray(),'+
   'q:camera.quaternion.toArray(),fov:camera.fov,p:p.toArray(),grounded:phys.grounded,paused,lens,hour,'+
   'calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,colliders:phys.world.colliders.len()};')
}
if(enabled||measure)write(join(folder,main),code)
const env=Object.fromEntries(Object.entries(process.env).filter(([k])=>!/^(?:VITE_)?WS_/.test(k)))
Object.assign(env,{WS_RECOVERY_SEALED_FORGE:'1',VITE_WS_PRIVATE_FORGE_COLD_COHORT:'1',
 VITE_WS_PRIVATE_FORGE_VISUAL_TILES:'1',WS_PRIVATE_C03_MODEL:join(recovery,'c03-composite-r8-on/liora.glb'),
 GOMAXPROCS:'1',OMP_NUM_THREADS:'1',UV_THREADPOOL_SIZE:'1',RAYON_NUM_THREADS:'1'})
function run(args){
 const proc=spawnSync(process.execPath,args,{env,cwd:folder,stdio:'inherit'})
 assert.equal(proc.status,0,'Private build failed '+args[0]+' '+proc.signal)
}
if(process.env.M04D_CHECK_TYPES==='1')
 run(['node_modules/typescript/bin/tsc','--noEmit','--pretty','false'])
run(['tools/m02-unified-web.mjs',...['field-habitat-v1','return.json','shaft.json','flora.json'].map(p=>join(recovery,p)),out])
const receipt=JSON.parse(read(out+'.receipt.json'))
assert.equal(receipt.source.world,'5f8dda3f718691496ee73b17378a9d4e8ba35e2ba39e227682b01fe52da21fd4')
assert.equal(hash(read(main)),hash(baseline))
const result={lane:'M04-D',enabled,visual,discovery,measure,ridge,base:hash(baseline),entry:hash(code),
  world:receipt.source.world,build:receipt.result}
write(out+'.m04d.json',JSON.stringify(result,null,2)+'\n',{flag:'wx',mode:0o600})
console.log('M04-D',JSON.stringify(result))
