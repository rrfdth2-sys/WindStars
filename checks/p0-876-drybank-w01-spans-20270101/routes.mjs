// Controlled invocation of the actual route, profile and path expressions.
// In-memory request doubles only. No browser, requests, profiles or device.
import {readFileSync as read} from 'node:fs'
import {join,extname,win32} from 'node:path'
import {runInNewContext} from 'node:vm'
import assert from 'node:assert/strict'
import {addLauncher,loadVerified,hash,entry as js,three} from './w01-spans.mjs'
const {api,body,info}=await loadVerified(process.argv[2])
const {root,entry}=api,web=join(root,'web'),files=api.validate()
const old=read(join(root,'trace.mjs'),'utf8'),s=addLauncher(old)
const cut=(src,a,b)=>{
 const i=src.indexOf(a),j=src.indexOf(b,i+a.length)
 assert(i>=0&&i===src.lastIndexOf(a)&&j>i)
 return src.slice(i,j)
}
let corrupt=false,failures=0,delivered=0
const context={url:entry,entry,URL,join,web,root,extname,hash,assert,
 byPath:new Map(files.map(f=>['/'+f.name,f])),seen:new Set(),fail:()=>{failures++},
 read(p){const b=read(p);return corrupt?b.subarray(0,b.length-1):b},qa:{body(n,b){delivered++;return body(n,b)}}}
const build=src=>{
 const pre=cut(src,'const mime=','export function inventory')+cut(src,'const original=name=>','export function validate')
 const route=cut(src,"await ctx.route('**/*',","    page.setDefaultTimeout(").trim()
 assert(route.endsWith(');'))
 const fn=route.slice(route.indexOf('async route=>'),-2)
 return runInNewContext(pre+'\n('+fn+')',{...context},{timeout:1000})
}
const orig=build(old),patched=build(s)
async function call(handler,url,method='GET',nav=false){
 let seen=0,res=null
 await handler({request:()=>({url:()=>url,method:()=>method,isNavigationRequest:()=>nav}),
  async abort(){res={status:'aborted'};seen++},async fulfill(q){res=q;seen++}})
 assert.equal(seen,1);return res
}
const origin=new URL(entry).origin,changed=[]
for(const f of files){
 const url=origin+'/'+f.name,nav=f.name==='index.html'
 const a=await call(orig,url,'GET',nav),b=await call(patched,url,'GET',nav)
 assert(a.status===200&&b.status===200&&hash(a.body)===f.sha256&&a.contentType===b.contentType)
 if(!a.body.equals(b.body)){
  const key=f.name===js?'entry':f.name===three?'three':null
  assert(key&&hash(b.body)===info.derived[key])
  changed.push({key,bytesBefore:a.body.length,bytesAfter:b.body.length})
 }
}
assert.equal(failures,0);assert.equal(delivered,101);assert.equal(context.seen.size,101)
assert.deepEqual(changed.map(x=>x.key).sort(),['entry','three'])
const denied=[]
for(const [tag,url,method,nav]of [
 ['different-origin','https://example.invalid/index.html'],['credentials',entry.replace('https://','https://dummy@')],
 ['post',entry,'POST'],['non-entry-navigation',origin+'/'+js,'GET',true],
 ['unknown-path',origin+'/no-such-module.js'],['bad-encoding',origin+'/%zz']]){
 for(const handler of [orig,patched])assert.equal((await call(handler,url,method,nav)).status,'aborted')
 denied.push(tag)
}
for(const p of ['/favicon.ico','/__windstars_installed_build.json'])
 assert.equal((await call(patched,origin+p)).status,204)
corrupt=true
for(const file of [js,three,'index.html']){
 assert.equal((await call(patched,origin+'/'+file)).status,'aborted')
 denied.push('corrupt-'+file)
}
assert.equal(delivered,101)
const dryPaths=(src,id)=>{
 const p=cut(src,'function profileDir(','export async function openWorld')
 const d=cut(src,'const exports=test?', "page.on('download'")
 return runInNewContext(p+'\n'+d+'\n[profileDir(id),exports]',{
  process:{platform:'win32',env:{LOCALAPPDATA:'Q:\\TempFixture'}},join:win32.join,
  homedir:()=>'Q:\\TempFixture',test:null,id})
}
const [p0,d0]=dryPaths(old,'unused'),[p1,d1]=dryPaths(s,'first'),[p2,d2]=dryPaths(s,'second')
assert(p0!==p1&&p0!==p2&&p1!==p2&&p1.includes('W01-SpanQA-first')&&p2.includes('W01-SpanQA-second'))
assert(d1===d2&&d1!==d0&&d1.endsWith('DryBank-876-W01-S1'))
assert(s.includes('offline:true')&&s.includes("serviceWorkers:'block'")&&s.includes('profileDir(qa.id)'))
console.log(JSON.stringify({scope:'Direct route callbacks and synthetic Windows path expressions. No network, browser, GPU or device.',
 matched:files.length,byteIdentical:files.length-changed.length,changed,denied,routeSelectors:delivered,
 normal204:2,isolatedProfileExpression:true,isolatedExportExpression:true,offlinePreserved:true},null,1))
