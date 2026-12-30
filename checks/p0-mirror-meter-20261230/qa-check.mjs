// Type-check without writing any files in the authorized source tree.
import {createRequire}from'node:module'
import {readFileSync as read}from'node:fs'
import {resolve,join}from'node:path'
import {createHash}from'node:crypto'
import assert from'node:assert/strict'
const root=resolve(process.argv[2]),ts=createRequire(join(root,'package.json'))('typescript')
const sha=b=>createHash('sha256').update(b).digest('hex')
const src=join(root,'src/cartography/m02-full-world-perf.local.ts')
const base=read(src,'utf8')
const code=read(join(resolve(process.argv[3]),'src/cartography/m02-full-world-perf.local.ts'),'utf8')
assert.equal(sha(base),'2dac4a856a44f67cb4cdaa7e7e5064cc85ff709351bd11e50a961fb112f0122e')
assert.equal(sha(code),'8de798af6b8c816b6d62483919cdb97f5dc17dcea8632423abb81cbe864bf880')
const conf=ts.readConfigFile(join(root,'tsconfig.json'),ts.sys.readFile)
assert(!conf.error)
const parsed=ts.parseJsonConfigFileContent(conf.config,ts.sys,root)
assert.equal(parsed.errors.length,0)
const opts={...parsed.options,noEmit:true},host=ts.createCompilerHost(opts),original=host.readFile
assert(opts.strict)
host.readFile=f=>f===src?code:original(f)
const program=ts.createProgram([src,join(root,'src/vite-env.d.ts')],opts,host)
assert.equal(program.getSourceFile(src).text,code)
const diagnostics=ts.getPreEmitDiagnostics(program)
for(const d of diagnostics.slice(0,3))console.error(d.code,ts.flattenDiagnosticMessageText(d.messageText,' ').slice(0,180))
assert.equal(diagnostics.length,0)
assert.equal(sha(read(src)),sha(base))
const out={compiler:ts.version,strict:opts.strict,noEmit:opts.noEmit,files:program.getSourceFiles().length,candidate:sha(code),source:sha(base),diagnostics:0,cases:[]}

import {requestQA55,requireContinuous55}from'./qa-init.mjs'
import {dirname}from'node:path'
import vm from'node:vm'
const req=createRequire(join(root,'package.json'))
const esbuild=req('esbuild'),R=(await import(join(dirname(req.resolve('@dimforge/rapier3d-compat')),'rapier.es.js'))).default
await R.init()
const flags=JSON.parse(read(join(root,'../web1/observed.json'),'utf8')).effective
const compiled=esbuild.buildSync({stdin:{contents:code,loader:'ts',resolveDir:dirname(src)},bundle:true,write:false,format:'cjs',target:'es2022',platform:'node',define:{'import.meta.env':JSON.stringify(flags)}}).outputFiles[0].text
class E extends EventTarget{
 children=[];dataset={};style={};hidden=false;value=''
 append(...e){this.children.push(...e)}
 setAttribute(){}
}
for(const input of ['absent','booleanFalse','stringTrue','explicit']){
 const world=new R.World({x:0,y:-9.8,z:0}),c=new E(),body=new E(),doc=new E(),ui=[]
 try{
   world.createCollider(R.ColliderDesc.ball(1))
   body.dataset.ready='1'
   const find=id=>id==='world'?c:ui.find(x=>x.id===id)
   Object.assign(doc,{head:new E(),body,getElementById:find,createElement:()=>{const e=new E();ui.push(e);return e}})
   Object.assign(c,{id:'world',width:844,height:390})
   let steps=0,clocks=0
   c.__p0SealedRead=()=>({steps,active:1,buffers:[true,true],fallback:''})
   const context=vm.createContext({document:doc,window:new E(),module:{exports:{}},location:{origin:'https://appassets.androidplatform.net'},devicePixelRatio:1,
     performance:{now:()=>{clocks++;return performance.now()}}})
   const call=fn=>vm.runInContext('('+fn.toString()+')()',context)
   if(input==='explicit')call(requestQA55)
   if(input==='stringTrue')context.__WS_QA_HISTORY55='true'
   if(input==='booleanFalse')context.__WS_QA_HISTORY55=false
   const create=vm.runInContext(compiled+';module.exports.createFullWorldPerf',context)
   const meter=create(world,{domElement:c,getPixelRatio:()=>1,info:{render:{calls:0,triangles:0},programs:[]}},()=>({region:'fixture',layer:'L0',quality:2,adaptive:false,xyz:[0,0,0]}))
   const qa=input==='explicit'
   assert.equal(c.__p0HistoryMode55,qa?'continuous':'record-only')
   assert.throws(()=>call(requireContinuous55),/not primed|Expected explicit/)
   assert.throws(()=>call(requestQA55),/before meter installation/)
   context.__WS_QA_HISTORY55=!qa
   const tick=()=>{
     const now=performance.now()
     meter.begin(now);meter.simBegin();meter.fixed()
     world.step();steps++
     world.castRay(new R.Ray({x:0,y:3,z:0},{x:0,y:-1,z:0}),10,true)
     meter.simEnd();meter.renderBegin();meter.end(now)
   }
   clocks=0
   for(let i=0;i<7;i++)tick()
   const idleClocks=clocks,idleRows=c.__p0Frames55().length
   assert.equal(idleRows,qa?6:0)
   if(qa)assert.equal(call(requireContinuous55),6)
   else{assert.equal(idleClocks,0);assert.throws(()=>call(requireContinuous55),/Expected explicit/)}
   const click=()=>find('ws-full-perf-run').dispatchEvent(new Event('click'))
   click()
   for(let i=0;i<5;i++)tick()
   click()
   const r=JSON.parse(find('ws-full-perf-raw').value)
   assert.equal(r.status,'cancelled');assert.equal(r.stats.n,4)
   assert(r.frames.every(x=>x.fixed===1&&x.steps===1&&x.solverCalls===1))
   for(let i=0;i<3;i++)tick()
   const tail=c.__p0Frames55()
   if(qa)assert.equal(call(requireContinuous55),13)
   else assert.throws(()=>call(requireContinuous55),/Expected explicit/)
   assert.equal(tail.length,qa?13:4)
   assert(tail.every(x=>x.reads>0))
   out.cases.push({input,mode:c.__p0HistoryMode55,idleRows,idleClocks,recorded:r.stats.n,tailRows:tail.length,lateRejected:true,missingOrUnprimedRejected:true})
 }finally{world.free()}
}
console.log(JSON.stringify(out,null,2))
