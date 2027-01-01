// Integrity and negative controls, no browser.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {join} from 'node:path'
import {execFileSync} from 'node:child_process'
import {prepare,apply,pins,sha,wrap} from './terrain.mjs'
const [app,file]=process.argv.slice(2)
const d=read(file),source=read(join(app,'web',pins.target))
const base=await prepare(app),b=await prepare(app,file,true)
assert.equal(base.summary.served,pins.original)
assert.equal(b.summary.served,pins.candidate)
const check=()=>execFileSync(process.execPath,['play.mjs','--verify'],{cwd:app,encoding:'utf8'}).trim()
const before=check()
assert.equal(before,'OK 101 '+pins.manifest)
const standard=read(join(app,'play.mjs'),'utf8')
const host=wrap(standard)
for(const k of ['const files=validate()', 'assert.equal(hash(body),f.sha256,f.name)', 'assert.equal(hash(JSON.stringify(web)),expected',
 'assert.equal(hash(JSON.stringify(runtime)),RUNTIME_HASH','offline:true','serviceWorkers:\'block\'','req.method()!==\'GET\'','url.href!==entry'])assert(host.includes(k))
const rejects=[]
for(const [name,probe] of [
 ['missing',()=>apply(source,null,true)],
 ['truncated',()=>apply(source,d.subarray(0,d.length-1),true)],
 ['same-length damage',()=>{const v=Buffer.from(d);v[1519]^=1;apply(source,v,true)}],
 ['substitution',()=>apply(source,Buffer.concat([d.subarray(1),d.subarray(0,1)]),true)],
 ['entry changed',()=>apply(Buffer.concat([source,Buffer.from(' ')]),d,true)],
 ['already patched',()=>apply(b.body,d,true)],
 ['launcher changed',()=>wrap(standard+' ')],
 ['profile moved',()=>wrap(standard.replace('profileDir();','null;'))],
 ['wrong file',()=>b.serve({name:pins.target,sha256:sha(d)},d)],
 ['stale member',()=>b.serve({name:'liora.glb',sha256:sha(source)},d)]
]){
 assert.throws(probe);rejects.push(name)
}
for(const flag of [null,false,'true',1,'1',{},undefined])assert.equal(apply(source,d,flag),source)
const changed=[],candidate=[]
for(const f of base.catalog){
 const bytes=read(join(app,'web',f.name))
 assert(base.serve(f,bytes).equals(bytes))
 const v=b.serve(f,bytes)
 if(!bytes.equals(v))changed.push(f.name)
 candidate.push({name:f.name,bytes:v.length,sha256:sha(v)})
}
assert.deepEqual(changed,[pins.target])
const after=check();assert.equal(after,before)
console.log(JSON.stringify({before,after,base:base.summary,terrain:b.summary,
 equalFiles:candidate.length-changed.length,changed,changedCatalog:sha(JSON.stringify(candidate)),rejects,offVariants:7},null,2))
