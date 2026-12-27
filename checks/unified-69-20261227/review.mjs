// Bind the already verified private D asset after the stock builder's R20 checks.
import assert from 'node:assert/strict'
import {readFileSync as read,writeFileSync as write,existsSync,mkdirSync,linkSync} from 'node:fs'
import {join,dirname,resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {createHash} from 'node:crypto'
import {execFileSync as exec} from 'node:child_process'
process.umask(0o077)
const [base,work,art,out]=process.argv.slice(2).map(x=>resolve(x))
assert(out&&!existsSync(out),'BUNDLE69 UNIFIED_WORK PRIVATE_D NEW_PLAY')
const sha=b=>createHash('sha256').update(b).digest('hex')
const json=p=>JSON.parse(read(p)),source=join(work,'raw'),web=join(out,'web')
const ref=read(join(base,'play.mjs'),'utf8'),start='Start-WindStars.cmd'
assert.equal(sha(ref),'146eb26a0792e392f69900dc202acbcd9479891db1453f606d20ef9bfc30bdbf')
assert.equal(sha(read(join(base,start))),'6ef82c9f0cd7f95e2c18e8e116307a3599b03b35697802bf99117cdd44e7d398')
const launcher=await import(pathToFileURL(join(base,'play.mjs')))
const old=launcher.validate(),inventory=launcher.inventory
const proof=json(source+'.proof.json'),stage=json(join(work,'stage.json')),receipt=json(source+'.receipt.json')
assert.equal(stage.mode,'unified')
assert.equal(stage.candidate,'103010a000a17d357c240f6bba68414efe27bf473e230861b9af0ddae68a8488')
assert.equal(proof.source,stage.candidate)
assert.equal(proof.status,'PASS')
assert(proof.typecheck&&proof.scope===30&&proof.refusedBeforeRead===6&&proof.graph===29)
assert.equal(sha(read(source+'.receipt.json')),proof.receipt)
assert.deepEqual(receipt.source,json(join(base,'web.receipt.json')).source)
const raw=inventory(source),sum=rows=>({files:rows.length,bytes:rows.reduce((s,x)=>s+x.bytes,0),sha256:sha(JSON.stringify(rows))})
assert.equal(sum(raw).sha256,'c322a935f0f76f5bf210522f7d87817375772e9cef1684da1f98080e3e52ae95')
assert.deepEqual(sum(raw),proof.web)
const fixed=f=>!f.name.startsWith('assets/')&&f.name!=='index.html'
assert.deepEqual(raw.filter(fixed),old.filter(fixed))
const model=read(join(art,'liora.glb'))
assert.equal(sha(model),'cc2b0e4f5699d6973fbde738722dda8aba452e8c2ccc44f9082b25e010363826')
assert.equal(sha(model),stage.model)
const put=(p,b)=>{mkdirSync(dirname(p),{recursive:true});write(p,b,{flag:'wx'})}
const add=(p,q)=>{mkdirSync(dirname(q),{recursive:true});linkSync(p,q)}
mkdirSync(out)
for(const {name} of raw){
 if(name==='liora.glb')put(join(web,name),model)
 else add(join(source,name),join(web,name))
}
const files=inventory(web),manifest=sum(files)
assert.equal(files.length,101)
assert.deepEqual(files.filter((f,i)=>f.sha256!==raw[i].sha256).map(f=>f.name),['liora.glb'])
assert.equal(files.filter(f=>fixed(f)&&f.name!=='liora.glb').length,69)
const runtime=inventory(join(base,'runtime'))
assert.equal(runtime.length,17)
for(const {name} of runtime)add(join(base,'runtime',name),join(out,'runtime',name))
put(join(out,start),read(join(base,start)))
const script=ref.replace(launcher.expected,manifest.sha256).replace('web.length,100','web.length,101').replace("'R8-69','Profile'","'R8-69-Unified-D','Profile'").replaceAll('WindStars R8-69 ·','WindStars R8-69 Unified D ·')
assert(script.includes("'R8-69-Unified-D','Profile'"))
put(join(out,'play.mjs'),script)
const verify=exec(process.execPath,[join(out,'play.mjs'),'--verify'],{encoding:'utf8'}).trim()
assert.equal(verify,'OK 101 '+manifest.sha256)
const review={status:'PASS',entry:launcher.entry,mode:stage.mode,source:stage.candidate,raw:sum(raw),manifest,model:sha(model),
 sourceReceiptSameExceptModel:true,world:receipt.source.world,staticPreserved:69,runtime:runtime.length,
 profile:'R8-69-Unified-D',launcher:sha(script),highStart:sha(read(join(out,start))),verify,android:'NOT RUN',signing:'NOT RUN'}
const save=(p,v)=>put(p,JSON.stringify(v,null,2)+'\n')
save(join(out,'web.manifest.json'),files)
save(join(out,'web.receipt.json'),{...receipt,source:{...receipt.source,c03Model:{source:'C03 AR2 D (private review)',sha256:sha(model),donor:receipt.source.c03Model}},result:manifest,review})
save(join(work,'review.json'),review)
assert.deepEqual(launcher.validate(),old)
assert.deepEqual(inventory(source),raw)
console.log(JSON.stringify(review,null,2))

