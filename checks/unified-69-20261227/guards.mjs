// Review exact content, GLB stream layout, input windows and fail-closed launcher behavior.
import assert from 'node:assert/strict'
import {readFileSync as read,writeFileSync as write,mkdirSync,linkSync,unlinkSync,symlinkSync,lstatSync} from 'node:fs'
import {join,dirname,resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {createHash} from 'node:crypto'
import {spawnSync} from 'node:child_process'
import {createRequire} from 'node:module'
process.umask(0o077)
const [k,on,work,pack,ar,out]=process.argv.slice(2).map(p=>resolve(p))
const sha=b=>createHash('sha256').update(b).digest('hex')
const pin=(p,h)=>{const b=read(p);assert.equal(sha(b),h);return b}
const glb=join(ar,'forge/c03-character-art-motion/glb.mjs')
pin(glb,'605dc4e1737cca50f2536bac260a01729257092a55b0dfb7ee5db6375c1a3d01')
const {readGLB}=await import(pathToFileURL(glb))
const check=join(k,'inputs.mjs')
pin(check,'a2430837ec2f331132e46f5c5d8099816e08228e881c7d255349cad56bbb3262')
const {source,webInventory,save,baseEnv,json}=await import(pathToFileURL(check))
const orig=source(join(on,'coach')),src=source(join(work,'coach')),web=webInventory(join(pack,'web'))
assert.equal(orig.sha256,'87aa56313129457671257ca308a2fafa9a08ff3c3e49364aa21604533746c82f')
assert.equal(src.sha256,'103010a000a17d357c240f6bba68414efe27bf473e230861b9af0ddae68a8488')
assert.equal(web.manifest.sha256,'6306e2c92ceeb58afcafb48e907a004604f6ceb8d1e72b531671c0e893af7d56')
const a=readGLB(pin(join(on,'web-coach/liora.glb'),'c2b450c4da6da32c73ddd0527d7e95f69133e4d8b05be9b4452778aa74aa4588'))
const b=readGLB(pin(join(pack,'web/liora.glb'),'cc2b0e4f5699d6973fbde738722dda8aba452e8c2ccc44f9082b25e010363826'))
const same=['nodes','skins','animations','accessors','materials','images','textures','meshes','samplers']
for(const name of same)assert.deepEqual(a.json[name],b.json[name],name)
assert.equal(a.json.bufferViews.length,b.json.bufferViews.length)
const changed=b.json.bufferViews.flatMap((_,i)=>a.packed(i).equals(b.packed(i))?[]:[i])
assert.deepEqual(changed,[2,4,7])
const {skins,meshes,accessors,animations,materials}=b.json,prim=meshes[0].primitives[0],att=prim.attributes
const unchanged=[skins[0].inverseBindMatrices,prim.indices,att.JOINTS_0,att.WEIGHTS_0,...animations.flatMap(c=>c.samplers.flatMap(s=>[s.input,s.output]))]
for(const i of unchanged)assert(!changed.includes(accessors[i].bufferView))
const model={vertices:accessors[att.POSITION].count,triangles:accessors[prim.indices].count/3,bones:skins[0].joints.length,clips:animations.length,materials:materials.length,primitives:meshes[0].primitives.length}
assert.deepEqual(Object.values(model),[91612,169202,65,28,1,1])
const stable=['main','controls','game','character','physics','animation/beats','animation/motion','animation/swordSteps','core/save','core/u01-v2-copy','cartography/m02-coach-service.local','cartography/m02-world-ride','world/sealed-cells','world/p0-coach67','world/p0-owner53','world/p0-dock55','exploration/wayfinding'].map(n=>'src/'+n+'.ts')
for(const n of stable)assert(src.files[n]&&src.files[n]===orig.files[n],n)
const req=createRequire(join(work,'coach/package.json'))
const {code}=req('esbuild').transformSync(read(join(work,'coach/src/animation/beats.ts'),'utf8'),{loader:'ts',format:'esm'})
const {beats}=await import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'))
const windowMs=beats.map(b=>Math.round(b.buffer*1000))
assert.deepEqual(windowMs,[225,233,245,250])
const play=join(pack,'play.mjs')
pin(play,'3309d2f752e70a01d0d1be2a591ef3dbe0addb8d7d5ed44ac2c976a595deea2c')
const launcher=await import(pathToFileURL(play))
launcher.validate()
mkdirSync(out)
const clone=(p)=>{const q=join(out,p);mkdirSync(dirname(q),{recursive:true});linkSync(join(pack,p),q)}
const target='web/liora.glb',runner='runtime/index.js'
for(const dir of ['web','runtime'])for(const f of launcher.inventory(join(pack,dir))){
 const path=dir+'/'+f.name
 if(path!==target&&path!==runner)clone(path)
}
write(join(out,'play.mjs'),read(play),{flag:'wx'})
const test=(ok,why)=>{
 const q=spawnSync(process.execPath,[join(out,'play.mjs'),'--verify'],{env:baseEnv(),encoding:'utf8'})
 assert.equal(q.status,ok?0:1,q.stderr)
 assert((ok?q.stdout:q.stderr).includes(why),q.stderr)
}
const scratch=join(out,target),local=join(out,runner)
write(local,read(join(pack,runner)),{flag:'wx'})
test(false,'完整解压')
write(scratch,read(join(on,'web-coach/liora.glb')),{flag:'wx'})
test(false,'来自不同版本')
assert.equal(lstatSync(scratch).nlink,1)
unlinkSync(scratch)
symlinkSync(join(pack,target),scratch)
test(false,'liora.glb')
unlinkSync(scratch)
write(scratch,read(join(pack,target)),{flag:'wx'})
assert.equal(lstatSync(local).nlink,1)
write(local,'invalid')
test(false,'启动组件校验失败')
write(local,read(join(pack,runner)))
test(true,'OK 101 '+launcher.expected)
assert.deepEqual(launcher.validate(),web.files)
assert.deepEqual(source(join(on,'coach')),orig)
const originalSource=json(join(on,'web-coach.receipt.json')).source
const reviewSource=json(join(pack,'web.receipt.json')).source
assert.deepEqual({...reviewSource,c03Model:originalSource.c03Model},originalSource)
const proof={status:'PASS',web:web.manifest.sha256,source:src.sha256,model,same,changed,unchangedAccessors:unchanged.length,
 checkedModules:stable,bufferMs:windowMs,originalSourceExceptModel:true,negative:['missing D','old R20','symlink','wrong runtime'],recovered:true}
save(join(out,'proof.json'),proof)
console.log(proof)

