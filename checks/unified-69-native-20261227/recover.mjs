// Small delta recovery only. Requires a complete verified 849, the original ZIP extraction and the original recipes.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync as read,writeFileSync as write,mkdirSync,symlinkSync,realpathSync,readdirSync,lstatSync,existsSync} from 'node:fs'
import {resolve,join,dirname} from 'node:path'
import {pathToFileURL} from 'node:url'
import {execFileSync as run} from 'node:child_process'
process.umask(0o077)
const [base,pkg,fixture,m04,canvas,refs,out]=process.argv.slice(2).map(x=>resolve(x))
assert(out&&!existsSync(out))
const sha=b=>createHash('sha256').update(b).digest('hex')
function pin(path,h){const b=read(path);assert.equal(sha(b),h,path);return b}
const ref=(p,h)=>pin(join(refs,p),h)
const put=(file,bytes)=>{mkdirSync(dirname(file),{recursive:true});write(file,bytes,{flag:'wx'})}
const recipe=JSON.parse(pin(join(base,'recipe.json'),'ddb196216162d709f2f1c582aaf5440b42f73c7e8ad45ac09856a6d355d5d519'))
const list=JSON.parse(pin(join(base,'source.manifest.json'),'d774f45de7612caf63c8d24f0504d4f0f597d2fe883bd5d9c9a75b3f1866068b'))
const manifest=JSON.parse(ref('stage.json','f127849ba8c080ac06bc75b186978480c9f9b0f008834ec9edda6fee9638ed60'))
const ar=JSON.parse(ref('ar3/source-D69.json','6c03b4ff240d7eee1c59eb7faeb45298c4657efd53537ca792026c086981ae59'))
const old=JSON.parse(ref('ar2/source-D.json','c28a699efe48cdece34fae969d6dd7f438a76bc802e034551c105af107732517'))
const tour=JSON.parse(pin(join(m04,'stage.json'),'9327af10994786ec1e39e64b2746f8c9df527afac0892b8cd95bfcf50dc947b1'))
const board=JSON.parse(ref('50/audit.json','f6c42a8d9475f7fe32441df27f6acdbc5c514f9e1c19c6c37ee7208b97286514'))
const src=join(base,'coach'),root=join(out,'coach')
const source=(p,files,expected)=>{
 const names=readdirSync(p).filter(k=>k!=='node_modules').flatMap(k=>{
  const f=join(p,k),s=lstatSync(f)
  if(s.isFile())return [k]
  assert(s.isDirectory())
  return readdirSync(f,{recursive:true}).filter(n=>!lstatSync(join(f,n)).isDirectory()).map(n=>k+'/'+n)
 }).sort()
 assert.deepEqual(names,Object.keys(files).sort())
 const d=createHash('sha256')
 for(const name of names){
  const file=join(p,name)
  assert(lstatSync(file).isFile())
  d.update(name+'\0').update(pin(file,files[name])).update('\0')
 }
 const digest=d.digest('hex');assert.equal(digest,expected);return digest
}
const original=source(src,list,manifest.original)
assert.equal(original,ar.hostDigest)
assert.equal(Object.keys(list).length,849)
assert.equal(Object.keys(recipe.flags).length,34)
const web=JSON.parse(read(join(pkg,'web.manifest.json')))
const webHash=sha(JSON.stringify(web))
assert.equal(webHash,'6306e2c92ceeb58afcafb48e907a004604f6ceb8d1e72b531671c0e893af7d56')
assert.equal(web.length,101)
for(const f of web)assert.equal(pin(join(pkg,'web',f.name),f.sha256).length,f.bytes)
pin(join(pkg,'web/liora.glb'),ar.model.after)
pin(join(pkg,'play.mjs'),'3309d2f752e70a01d0d1be2a591ef3dbe0addb8d7d5ed44ac2c976a595deea2c')
const launch=run(process.execPath,[join(pkg,'play.mjs'),'--verify'],{encoding:'utf8'}).trim()
assert.equal(launch,'OK 101 '+webHash)
const input=pin(join(fixture,'input.json'),'490c5db22ec7ac2588ca9def9423b325d71fcd6d05c278e2fe74b3f579d719a6')
const seed=pin(join(fixture,'seed.json'),'c64ae69d60628d943c991247f6f513e050419756c9abcebb6309933e3f856ed0')
const v2=JSON.parse(seed);v2.position=JSON.parse(input).position;assert.deepEqual(v2,JSON.parse(input))
assert.equal(sha(JSON.stringify(v2)),'6ab836e1b1041f66968c4847a69d25c2fb04f048a684b34d8f4b5254a92223ab')
const refs48=ref('48/inputs.mjs','519ecfc8a2f86ad49782135b2206d92e4a1c19706721701ff4c06a4c12a784a1')
const {recoveryPins}=await import(pathToFileURL(join(refs,'48/inputs.mjs')))
const resources=JSON.parse(read(join(base,'resources.json')))
assert.deepEqual(Object.fromEntries(Object.entries(resources).map(([k,v])=>[k,v.sha256])),recoveryPins)
for(const [name,info] of Object.entries(resources))pin(info.file?join(base,info.file):join(pkg,'web',info.existingWeb),name.endsWith('liora.glb')?ar.model.after:info.sha256)
const mpatch=join(m04,'tour-on-69.patch'),bpatch=join(refs,'50/50-entry.patch')
pin(mpatch,tour.patch);pin(bpatch,board.patch)
assert.equal(ar.model.after,manifest.model)
assert.equal(ar.model.after,old.model.candidate)
assert.deepEqual(manifest.deltas,[...tour.changed,...ar.beforeAfter.map(({name,before,after})=>({file:name,before,after})),{file:board.changes[0],before:board.targetBefore,after:board.targetAfter}])
for(const d of manifest.deltas)assert.equal(list[d.file]??null,d.before)
for(const [name,h] of Object.entries(manifest.preserved))assert.equal(list[name],h)
const versions={node:process.version}
for(const [k,version] of Object.entries(recipe.versions)){
 versions[k]=JSON.parse(read(join(k==='@napi-rs/canvas'?canvas:join(src,'node_modules',k),'package.json'))).version
 assert.equal(versions[k],version,k)
}
for(const [k,h] of Object.entries(recipe.pinnedThree))pin(join(src,'node_modules/three',k),h)
assert.equal(JSON.parse(read(join(src,'node_modules/meshoptimizer/package.json'))).version,'0.22.0')
// Use only the exact AR2 recipe. Undo the three existing effects hunks in memory for compose(), then discard every non-D output.
const ar2dir=join(refs,'forge/c03-r8'),motion=join(refs,'forge/c03-character-art-motion')
const prep=ref('forge/c03-r8/prepare.mjs','0d6bf02c10fe99b808e6d79204b1aebc3df895cfeaf063da61d3c31041165ddb').toString()
ref('forge/c03-r8/follow.mjs','d0988d5b4781581d7c6b33f042d7daf5a7a50bdcab6005af0a12e7db1d073dbd')
ref('forge/c03-character-art-motion/motion.mjs','114dcca081c8d6078c61bab98e9398a7cd96fc8c76caa187672f341d81048acd')
ref('forge/c03-character-art-motion/four-cuts.json','67f64200abc208419180bd1a70cc5eecf85407d48611cbe4420e56bcd3055804')
ref('forge/c03-character-art-motion/glb.mjs','605dc4e1737cca50f2536bac260a01729257092a55b0dfb7ee5db6375c1a3d01')
const curve=ref('forge/c03-r8/follow-D.json',old.follow.curve)
mkdirSync(out)
const deps=join(out,'node_modules')
mkdirSync(deps)
for(const name of readdirSync(join(src,'node_modules')).filter(k=>!k.startsWith('.')&&k!=='@napi-rs'))symlinkSync(realpathSync(join(src,'node_modules',name)),join(deps,name),'dir')
mkdirSync(join(deps,'@napi-rs'))
symlinkSync(realpathSync(canvas),join(deps,'@napi-rs/canvas'),'dir')
symlinkSync(deps,join(refs,'node_modules'),'dir')
const fx='src/effects.ts'
const recipeHelper=join(ar2dir,'skills-only.mjs')
put(recipeHelper,"import {readFileSync as read} from 'node:fs'\nimport assert from 'node:assert/strict'\nimport {sha} from '../c03-character-art-motion/glb.mjs'\nconst fx='src/effects.ts'\nexport "+prep.slice(prep.indexOf('function existingSkills()'),prep.indexOf('function hashes(')))
const {existingSkills}=await import(pathToFileURL(recipeHelper))
const skills=existingSkills(), get=p=>read(join(src,p),'utf8')
const {compose}=await import(pathToFileURL(join(motion,'motion.mjs')))
const {follow}=await import(pathToFileURL(join(ar2dir,'follow.mjs')))
const effects=skills(get(fx),true)
assert.equal(sha(effects),old.effects.R20);assert.equal(skills(effects),get(fx))
const action='src/animation/actions.ts',grip='src/animation/powerGrip.ts',beats='src/animation/beats.ts'
const overlay=compose({[action]:get(action),[grip]:get(grip),[beats]:get(beats),[fx]:effects})
assert.equal(sha(overlay[action]),old.follow.base)
overlay[action]=follow(overlay[action],JSON.parse(curve))
for(const k of [action,grip])assert.equal(sha(overlay[k]),old.files[k])
for(const [file,h] of Object.entries(list))put(join(root,file),pin(join(src,file),h))
symlinkSync(deps,join(root,'node_modules'),'dir')
const patch=file=>{
 const opt={cwd:root,env:{PATH:process.env.PATH,GIT_CEILING_DIRECTORIES:out}}
 for(const flags of [['--check'],[]])run('git',['apply',...flags,file],opt)
}
let expected={...list}
const attest=(deltas,id)=>{
 for(const {file,after} of deltas)expected[file]=after
 return source(root,expected,id)
}
patch(mpatch)
const tourHash=attest(tour.changed,tour.candidate)
for(const k of [action,grip]){const f=join(root,k);assert.equal(lstatSync(f).nlink,1);write(f,overlay[k])}
const tourD=attest(manifest.deltas.slice(7,9),manifest.trail[7].sha256)
patch(bpatch)
const result=attest(manifest.deltas.slice(9),manifest.candidate)
assert.equal(result,'103010a000a17d357c240f6bba68414efe27bf473e230861b9af0ddae68a8488')
assert.equal(Object.keys(expected).length,852)
assert.equal(Object.keys(list).filter(k=>list[k]===expected[k]).length,842)
source(src,list,original)
const proof={scope:'Identity only. No game run.',original,sourceFiles:849,baseFlags:34,unchanged:842,trail:[tourHash,tourD,result],candidate:result,files:852,
  model:ar.model.after,action:sha(overlay[action]),grip:sha(overlay[grip]),board:board.targetAfter,resources:5,web:webHash,webFiles:101,launch,seed:sha(seed),fixture:sha(input),versions}
put(join(out,'manifest.local.json'),JSON.stringify(expected))
put(join(out,'identity.json'),JSON.stringify(proof,null,2)+'\n')
console.log(proof)
