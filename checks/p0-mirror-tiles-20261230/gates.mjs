// Pure local verification. No Android host, browser, GPU, game actions or real saves.
import {createRequire}from'node:module'
import {readFileSync as read}from'node:fs'
import {resolve,join}from'node:path'
import {createHash,webcrypto}from'node:crypto'
import {execFileSync}from'node:child_process'
import assert from'node:assert/strict'
const [root,patched]=process.argv.slice(2).map(k=>resolve(k))
const req=createRequire(join(root,'package.json')),ts=req('typescript'),es=req('esbuild')
const text=k=>read(k,'utf8')
const file=k=>join(patched,'src',k)
const sha=b=>createHash('sha256').update(b).digest('hex')
const overlay=new Map(['nature.ts','k-root-preview.ts'].map(k=>[join(root,'src',k),text(file(k))]))
const options={strict:true,target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext,moduleResolution:ts.ModuleResolutionKind.Bundler,skipLibCheck:true,noEmit:true}
const host=ts.createCompilerHost(options)
const exists=host.fileExists,readOld=host.readFile
host.fileExists=k=>overlay.has(k)||exists(k)
host.readFile=k=>overlay.get(k)??readOld(k)
const roots=[...overlay.keys(),join(root,'src/vite-env.d.ts')]
const program=ts.createProgram(roots,options,host)
const diagnostics=ts.getPreEmitDiagnostics(program)
if(diagnostics.length){
 for(const d of diagnostics.slice(0,5))console.error(d.file?.fileName?.split('/').pop(),d.code,ts.flattenDiagnosticMessageText(d.messageText,' ').slice(0,190))
 throw Error('TypeScript diagnostics')
}
for(const f of overlay.keys())assert.equal(program.getSourceFile(f).text,overlay.get(f))
const apply=(args,input)=>execFileSync('git',['apply',...args,'-'],{input,cwd:patched})
const original=read(join(root,'src/nature.ts'))
const patch=read(new URL('./candidate.patch',import.meta.url))
apply(['--check','--reverse'],patch)
const reverse=apply(['--reverse','--stat'],patch)
assert(reverse.length)
const checks=[]
const data=Buffer.alloc(12,2),stamp=sha(data)
const meta=JSON.parse(text(join(patched,'../a/staged/index.json')))
const cells={}
for(let i=-3;i<=3;i++){
 cells['4,'+i]=[stamp,12]
 cells[i+',4']=[stamp,12]
}
const book={...meta,cells}
const mods=new Map()
function build({env='1',privateK=true,dev=false,crypto=webcrypto,url='https://appassets.androidplatform.net/index.html',manifest=book,fetcher}={}){
 const id=[env,privateK,dev].join('/')
 if(!mods.has(id)){
  const code=es.transformSync(text(file('k-root-preview.ts')),{loader:'ts',format:'cjs',target:'es2022',define:{__WS_PRIVATE_CREEK__:String(privateK),'import.meta.env.DEV':String(dev),'import.meta.env.VITE_WS_PRIVATE_K_ROOTS':JSON.stringify(env)}}).code
  mods.set(id,new Function('module','exports','fetch','globalThis','crypto','location','__PRIVATE_K_ROOTS__',code))
 }
 const m={exports:{}}
 mods.get(id)(m,m.exports,fetcher??(()=>{throw Error('unexpected IO')}),{crypto},crypto,new URL(url),manifest)
 return m.exports.nearRoots()
}
for(const [name,args]of Object.entries({off:{env:'0'},outside:{privateK:false},editor:{dev:true},origin:{url:'https://example.invalid/'},query:{url:'https://appassets.androidplatform.net/index.html?bad'},crypto:{crypto:null},missing:{manifest:null},wrongSource:{manifest:{...book,source:'bad'}},wrongFlags:{manifest:{...book,env:'bad'}}})){
 assert.equal(build(args),undefined);checks.push(name)
}
const next=()=>new Promise(done=>setImmediate(done))
const response=(body=data,status=200,n=body.length)=>new Response(body,{status,headers:{'content-length':String(n)}})
const until=async fn=>{for(let i=0;i<10000;i++){if(fn())return;await next()}throw Error('IO incomplete')}
const pick='4,0'
for(const [name,make]of Object.entries({status:()=>response(data,404),short:()=>response(data.subarray(0,11)),truncated:()=>response(data.subarray(0,11),200,12),wrongHash:()=>response(Buffer.alloc(12,3)),unavailable:()=>{throw Error('offline')}})){
 let n=0
 const stage=build({manifest:{...book,cells:{[pick]:cells[pick]}},fetcher:async()=>{n++;return make()}})
 stage.hint(9,5,2)
 for(let i=0;i<10;i++)await next()
 assert.equal(n,1);assert.equal(stage.take(4,0),undefined);checks.push(name)
}
for(const [name,spec]of Object.entries({over:[stamp,18732],negative:[stamp,-12],unaligned:[stamp,13],address:['../x',12]})){
 let n=0
 const stage=build({manifest:{...book,cells:{[pick]:spec}},fetcher:async()=>{n++;return response()}})
 stage.hint(9,5,2);await next()
 assert.equal(n,0);assert.equal(stage.take(4,0),undefined);checks.push(name)
}
const pending=[]
let started=0,aborted=0,current=0,peak=0,digests=0
const c={subtle:{digest:async(...args)=>{const ans=await webcrypto.subtle.digest(...args);digests++;return ans}}}
const stage=build({crypto:c,fetcher:(url,opts)=>new Promise(resolve=>{
 assert.equal(url.pathname,'/k-roots/'+stamp+'.bin');assert.equal(opts.mode,'same-origin')
 assert.equal(opts.cache,'no-store');assert.equal(opts.credentials,'omit')
 ++started;peak=Math.max(peak,++current)
 opts.signal.addEventListener('abort',()=>aborted++)
 pending.push(()=>{--current;resolve(response())})
})})
stage.hint(5,5,2);stage.hint(9,9,1);assert.equal(started,0)
stage.hint(9,9,2);stage.hint(9,9,2)
assert.equal(started,4)
stage.hint(109,99,2)
assert.equal(aborted,4)
stage.hint(9,9,2)
while(pending.length)pending.shift()()
await until(()=>pending.length===4)
assert.equal(digests,0)
for(let i=0;i<4;i++){
 while(pending.length)pending.shift()()
 if(i<3)await until(()=>pending.length>0)
}
await until(()=>digests===14)
await next()
let ok=0
for(const k of Object.keys(cells)){
 const args=k.split(',').map(Number)
 const p=stage.take(...args);assert(p instanceof DataView)
 assert.equal(sha(new Uint8Array(p.buffer)),stamp)
 assert.equal(stage.take(...args),undefined);ok++
}
assert.equal(started,18);assert.equal(peak,4);assert.equal(current,0);assert.equal(ok,14)
checks.push('noPrediction','lowQuality','jumpCancels','lateReadIgnored','bounded','oneShot')
stage.hint(5,5,2);stage.hint(9,5,2)
assert.equal(pending.length,4)
const late=stage.take(4,-3)
assert.equal(late,undefined)
stage.hint(9,5,0)
while(pending.length)pending.shift()()
await next();assert.equal(stage.take(4,-3),undefined)
assert.equal(aborted,8)
checks.push('arrivalBeforeReady','qualityFlush')
const report={typescript:ts.version,typeErrors:0,virtualFiles:overlay.size,dependencyCount:program.getSourceFiles().length,checks,passed:checks.length,peakIO:peak,oneShot:ok,aborted,original:sha(original),patch:sha(patch),reverseCheck:true}
console.log(JSON.stringify(report,null,2))
