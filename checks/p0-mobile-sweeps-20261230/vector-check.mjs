// A bounded binding test of the exact read loop. This is not a world/step timing.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {execFileSync} from 'node:child_process'
import {readFileSync} from 'node:fs'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {join,resolve} from 'node:path'
import {createHash} from 'node:crypto'
import {getHeapStatistics} from 'node:v8'
import {PerformanceObserver} from 'node:perf_hooks'
const root=resolve(process.argv[2]),lib=createRequire(join(root,'package.json')),ts=lib('typescript')
const es=join(root,'node_modules/@dimforge/rapier3d-compat/rapier.es.js')
const hash=data=>createHash('sha256').update(data).digest('hex')
assert.equal(hash(readFileSync(es)),'e0f7783dae9d3d175ec62c0cafdad84261d8c64c5f7da6ae5b24e858cf9ab759')
const R=(await import(pathToFileURL(es))).default
await R.init();assert.equal(R.version(),'0.17.3')
const override=JSON.parse(execFileSync('python3',['-B',fileURLToPath(new URL('option.py',import.meta.url)),root,'json']))
const path='src/world/dock-sweep.ts'
function compile(on,original=false){
 const src=original?readFileSync(join(root,path),'utf8'):override[path]
 const env={VITE_WS_PRIVATE_P0_S43_62:'1',VITE_WS_PRIVATE_P0_DOCK_LEAVES:'1'}
 if(on)env.VITE_WS_PRIVATE_P0_SWEEP_VECTORS='1'
 const code=ts.transpileModule(src.replaceAll('import.meta.env','env'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022},reportDiagnostics:true})
 assert.equal(code.diagnostics.length,0)
 const e={}
 new Function('exports','require','env',code.outputText)(e,k=>k==='@dimforge/rapier3d-compat'?{default:R}:lib(k),env)
 return e
}
const B=compile(true),off=compile(false),orig=compile(false,true)
const w=new R.World({x:0,y:0,z:0})
const body=w.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(0,1,2))
const other=w.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(-25,4,-28))
const next=body.setNextKinematicTranslation.bind(body),late=other.setLinvel.bind(other)
const snap=p=>[p.x,p.y,p.z]
const r=B.sweepReaders(w)
const nested=B.sweepReaders(w)
assert.equal(off.sweepReaders(w),undefined)
const events=[]
const raw=w.bodies.raw
for(const key of ['rbTranslation','rbNextTranslation','rbLinvel']){
 const f=raw[key]
 raw[key]=function(...args){events.push(key);return f.apply(this,args)}
}
let checks=0
function read(b){
 events.length=0
 const expected=[snap(b.translation()),snap(b.nextTranslation()),snap(b.linvel())],sequence=events.slice()
 events.length=0
 const current=[snap(r.position(b)),snap(r.target(b)),snap(r.velocity(b))]
 assert.deepEqual(current,expected)
 assert.deepEqual(events,sequence)
 assert.deepEqual(sequence,['rbTranslation','rbNextTranslation','rbLinvel'])
 checks++
}
read(body);read(other)
next({x:4.25,y:2,z:9});late({x:10,y:-1,z:0},true)
read(body);read(other)
w.step()
read(body);read(other)
const observed=r.position(body),point=snap(observed)
nested.position(other)
assert.deepEqual(snap(observed),point)
const saved=body.translation
let wrapped=0
body.translation=function(){
 wrapped++;nested.velocity(other)
 return saved.call(body)
}
assert.deepEqual(snap(r.position(body)),point)
assert.equal(wrapped,1)
body.translation=saved
const original=raw.rbLinvel
let release=0
raw.rbLinvel=()=>({get x(){throw Error('synthetic read fault')},free(){release++}})
assert.throws(()=>r.velocity(other),/synthetic read fault/)
assert.equal(release,1)
raw.rbLinvel=original
read(other)
w.free()
console.log(JSON.stringify({candidate:hash(override[path]),checkedReadTriples:checks,rawOrder:events,overriddenGetterCalls:wrapped,nestedIsolated:true,releaseOnFault:release,realHost:'NOT RUN'},null,1))
