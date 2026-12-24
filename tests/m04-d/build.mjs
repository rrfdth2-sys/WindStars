import {readFileSync as read,writeFileSync as write,readdirSync,lstatSync} from 'node:fs'
import {join} from 'node:path'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const hash=x=>createHash('sha256').update(x).digest('hex')
const json=p=>JSON.parse(read(p))
const [base,off,on]=process.argv.slice(2)
assert(base&&off&&on,'Supply three private build directories, absent flag, 0, then 1.')
function inventory(root){
 const meta=json(root+'.m04d.json'),receipt=json(root+'.receipt.json')
 assert.deepEqual(meta.build,receipt.result)
 const files=readdirSync(root,{recursive:true}).sort().flatMap(name=>{
   const p=join(root,name),stat=lstatSync(p)
   assert(!stat.isSymbolicLink())
   return stat.isFile()?[{name,bytes:stat.size,sha256:hash(read(p))}]:[]
 })
 assert.equal(hash(JSON.stringify(files)),meta.build.sha256)
 const assets=files.filter(f=>!f.name.startsWith('assets/')&&!['index.html','sw.js'].includes(f.name))
 const chunks=files.filter(f=>f.name.endsWith('.js')&&read(join(root,f.name),'utf8').includes('windstars.m04d.session.'))
 assert.equal(chunks.length,Number(meta.enabled))
 if(meta.enabled){
   const body=read(join(root,chunks[0].name),'utf8')
   assert(body.includes('归燕隘')&&body.includes('m04d-cloisonne-1'))
   assert(!body.includes('localStorage')&&!body.includes('windstars.save.2')&&!body.includes('warp('))
 }
 return {meta,files,assets,source:receipt.source,chunks}
}
const a=inventory(base),b=inventory(off),c=inventory(on)
assert(!a.meta.enabled&&!b.meta.enabled&&c.meta.enabled&&c.meta.discovery&&c.meta.visual)
assert.deepEqual(a.meta,b.meta)
assert.deepEqual(a.files,b.files)
assert.deepEqual(a.assets,c.assets)
assert.deepEqual(a.source,c.source)
assert.equal(a.meta.measure,c.meta.measure)
const proof={world:a.meta.world,inputs:hash(JSON.stringify(a.source)),flagAbsent:a.meta.build,
 explicitOff:b.meta.build,enabled:c.meta.build,unmodifiedAssets:a.assets.length,
 assetBytes:a.assets.reduce((s,x)=>s+x.bytes,0),assetsHash:hash(JSON.stringify(a.assets)),
 entryBefore:b.meta.entry,entryAfter:c.meta.entry,chunks:c.chunks,deltaBytes:c.meta.build.bytes-a.meta.build.bytes,
 diagnostics:a.meta.measure,android:'NOT RUN',browser:'NOT RUN'}
if(process.env.M04D_AUDIT)write(process.env.M04D_AUDIT,JSON.stringify(proof,null,2)+'\n')
console.log('PASS',proof)
