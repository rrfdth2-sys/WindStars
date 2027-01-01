// Measure and verify the preflight separately. The full manifest walk is NOT on the game's run path.
import {SourceTextModule} from 'node:vm'
import {readFileSync as read,writeFileSync as write} from 'node:fs'
import {resolve,join} from 'node:path'
import assert from 'node:assert/strict'
import {digest,testDigest,source as srcSha} from './bind.mjs'
import {original,manifest} from './release.mjs'
import {delivered} from './reference.mjs'
import {assemble,undo} from './delta.mjs'
const [tree,app,tablePath,privateOut]=process.argv.slice(2).map(k=>resolve(k))
const main='assets/index-xSwoJ4VJ.js',source=read(join(app,'web',main),'utf8'),body=read(tablePath,'utf8')
assert.equal(digest(source),original)
const rejected=[]
function off(label,s,t,a,b,flag){
 const result=assemble(s,t,a,b,flag)
 assert(!result.enabled);assert.equal(result.source,s)
 rejected.push([label,result.reason])
}
for(const flag of [undefined,null,'true',false,1,'1',{}])off('gate '+String(flag),source,tree,app,body,flag)
off('missing artifact',source,tree,app,null,true)
off('altered artifact',source,tree,app,body.slice(0,-1)+' ',true)
off('module drift',source+' ',tree,app,body,true)
off('unexpected source root',source,app,app,body,true)
off('unexpected app root',source,tree,tree,body,true)
const start=performance.now()
const delta=assemble(source,tree,app,body,true)
const prepareMs=+(performance.now()-start).toFixed(3)
assert(delta.enabled);assert.equal(undo(delta.source,delta),source)
assert.throws(()=>undo(delta.source+' ',delta))
const a=new SourceTextModule(source),b=new SourceTextModule(delta.source)
assert.deepEqual(a.dependencySpecifiers,b.dependencySpecifiers)
const s={schema:1,target:main,encoding:'utf8',offsets:'UTF-16',original,manifest,srcSha,seal:delivered.seal,sha:delta.sha,
 insertDescending:[[delta.query,delta.branch],[delta.insertion,delta.init]]}
const packed=JSON.stringify(s)+'\n'
if(privateOut)write(privateOut,packed,{mode:0o600,flag:'wx'})
const bytes=privateOut?read(privateOut,'utf8'):packed
assert.equal(bytes,packed)
const p=JSON.parse(bytes)
let x=source
for(const [i,v] of p.insertDescending)x=x.slice(0,i)+v+x.slice(i)
assert.equal(x,delta.source);assert.equal(digest(x),p.sha)
for(const [i,v] of [...p.insertDescending].reverse()){
 assert(x.startsWith(v,i));x=x.slice(0,i)+x.slice(i+v.length)
}
assert.equal(x,source)
console.log(JSON.stringify({original,manifest,srcSha,reference:delivered,rejected,prepareMs,enabled:delta.enabled,
 defaultOff:true,digestCases:testDigest(),offsets:p.insertDescending.map(([i,text])=>[i,Buffer.byteLength(text)]),
 bytesAdded:Buffer.byteLength(delta.source)-Buffer.byteLength(source),candidate:delta.sha,undo:digest(x),
 esmSyntax:'parse-only',importsUnchanged:true,changedUndoRejected:true,delta:{bytes:Buffer.byteLength(bytes),sha:digest(bytes),freshRead:!!privateOut}},null,2))
