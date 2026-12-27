// In-memory module test of the shared V2 code. Does not claim a game session.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {resolve,join} from 'node:path'
import {createRequire} from 'node:module'
import {createHash} from 'node:crypto'
import {pathToFileURL} from 'node:url'
const [root,fixture]=process.argv.slice(2).map(n=>resolve(n))
const sha=b=>createHash('sha256').update(b).digest('hex')
const src=read(fixture)
assert.equal(sha(src),'490c5db22ec7ac2588ca9def9423b325d71fcd6d05c278e2fe74b3f579d719a6')
const list=read(join(root,'../source.manifest.json'))
assert.equal(sha(list),'d774f45de7612caf63c8d24f0504d4f0f597d2fe883bd5d9c9a75b3f1866068b')
for(const name of ['u01-v2-copy','save','m02-save-scope','protocol']){
 const file='src/core/'+name+'.ts'
 assert.equal(sha(read(join(root,file))),JSON.parse(list)[file])
}
const seed=JSON.stringify(JSON.parse(src)),slot='windstars.save.2'
const pairs=[[slot,seed],['wind-stars-v1','{"open":[0,1],"found":[5,20]}'],['windstars.backup.pre2','{"open":[0],"found":[5]}'],['windstars.backup.import',seed],
 ...['windstars.u01-g-copy-v2.','windstars.u01-g-ridge-link-copy-v2.','windstars.m02-coach47.windstars.u01-g-m02-unified-copy-v2.','windstars.u01-g-jade-mirror-copy-v2.'].map(p=>[p+slot,seed])]
const req=createRequire(join(root,'package.json'))
const {createServer}=await import(pathToFileURL(join(req.resolve('vite/package.json'),'../dist/node/index.js')))
const v=await createServer({root,configFile:false,envFile:false,mode:'production',server:{middlewareMode:true,watch:null,hmr:false},optimizeDeps:{noDiscovery:true,include:[]},logLevel:'error',
  plugins:[{name:'only-unified-storage',configResolved(c){c.env.VITE_WS_M02_UNIFIED='1'}}]})
try{
 const {copyPrefix,prepareV2Copy}=await v.ssrLoadModule('/src/core/u01-v2-copy.ts')
 const url='https://appassets.androidplatform.net/index.html'
 assert.equal(copyPrefix,'windstars.u01-g-m02-unified-copy-v2.')
 assert.equal(pairs.length,8)
 let reads=0
 const data=new Map(pairs),writes=[]
 const store={get length(){return data.size},key:i=>[...data.keys()][i]??null,getItem:k=>{reads++;return data.get(k)??null},setItem(k,val){assert(k.startsWith(copyPrefix));writes.push(k);data.set(k,val)},removeItem(){throw Error('delete')},clear(){throw Error('clear')}}
 assert.throws(()=>prepareV2Copy(store,url+'?other'))
 assert.equal(reads,0)
 const at=JSON.parse(seed).position
 for(const args of [[false,[],at],[true,['wrong'],at],[true,[],null],[true,[],{...at,layer:'L+2'}],[true,[],{...at,xyz:at.xyz.map(n=>n+.5)}]]){
   const c=prepareV2Copy(store,url)
   assert.throws(()=>c.confirm(...args))
   assert.equal(writes.length,0)
 }
 const c=prepareV2Copy(store,url)
 assert.deepEqual(c.book.data,JSON.parse(seed))
 c.confirm(true,[],at)
 assert.equal(data.get(copyPrefix+slot),seed)
 c.book.data.prefs.quality=2
 assert(c.book.persist())
 const reopened=prepareV2Copy(store,url)
 reopened.confirm(true,[],at)
 assert.equal(reopened.book.data.prefs.quality,2)
 assert.deepEqual(reopened.book.data.position,at)
 assert.deepEqual(pairs.map(([k])=>[k,data.get(k)]),pairs)
 assert.deepEqual([...new Set(writes)],[copyPrefix+slot,copyPrefix+'wind-stars-v1'])
 console.log(JSON.stringify({status:'PASS',scope:'Shared source modules in Vite SSR. Synthetic memory storage. No vehicle or live user save.',fixture:sha(src),legacyUnchanged:pairs.length,rejectedBeforeRead:1,rejectedBeforeWrite:5,candidateKeys:2,priorityOnReopen:true,profileFilesRead:0},null,2))
}finally{await v.close()}
