// Isolated controller and input tests. No browser or claims of live occupancy.
import assert from 'node:assert/strict'
import {readFileSync as read,writeFileSync as write} from 'node:fs'
import {createHash} from 'node:crypto'
import {join,resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {execFileSync} from 'node:child_process'
process.umask(0o077)
const [candidate,out]=process.argv.slice(2).map(s=>resolve(s))
const code=join(candidate,'coach')
const hash=b=>createHash('sha256').update(b).digest('hex')
const env={PATH:process.env.PATH,HOME:candidate}
const run=(...args)=>execFileSync(process.execPath,args,{cwd:code,env,encoding:'utf8'})
const orig=JSON.parse(read(join(candidate,'../../base/source.manifest.json')))
const frozen=['src/physics.ts','src/main.ts','src/core/u01-v2-copy.ts','src/core/save.ts','src/world/p0-owner53.ts','src/world/sealed-cells.ts',
 ...['rail-cart','rail-hold','m02-through-service','m02-shaft-entry','m02-loaded-field-preview','m02-jade-mirror-entry','m02-silver-foothills-entry','m02-automatic-lap-host'].map(k=>'src/cartography/'+k+'.ts')]
for(const k of frozen)assert.equal(hash(read(join(code,k))),orig[k])
const check=run('node_modules/typescript/bin/tsc','--noEmit','-p','tsconfig.json');assert(!check)
const original=JSON.parse(run('tests/m02-unified-rider-speed.mjs'))
const auto=run('tests/m02-automatic-lap-host.mjs')
const service=JSON.parse(run('tests/m02-through-service.mjs',out+'.service.local.json','--north-ring'))
assert(original.status==='PASS'&&service.result.startsWith('PASS'))
const {riderChoice,railSpeedEnvelope,riderDemand}=await import(pathToFileURL(join(code,'src/cartography/m02-speed-choice.ts')))
const {compileFixedRailLane}=await import(pathToFileURL(join(code,'src/cartography/rail-line.ts')))
const {createRailCart,railCartPreset}=await import(pathToFileURL(join(code,'src/cartography/rail-cart.ts')))
const {createHoldDriver,holdIntent}=await import(pathToFileURL(join(code,'src/cartography/rail-hold.ts')))
const invalid=[.49,-1,0,3.11,3.2,Infinity,-Infinity,NaN,1.55,undefined,null,'1.2',{},[]]
for(const v of invalid)assert.equal(riderChoice(v,3.1,true),null)
for(const cap of [Infinity,-1,NaN,.49])assert.equal(riderChoice(.5,cap,true),null)
for(let i=5;i<=31;i++){
 assert.equal(riderChoice(i/10,3.1,true),i/10);assert.equal(riderChoice(i/10,3.1,false),null)
}
const foothill=JSON.parse(read(join(code,'studio/examples/m02/silver-foothills.route.json'))).map
const spec=foothill.runs[0],home=foothill.stops[0].sM
const lane=compileFixedRailLane('main',spec.edges,spec.maxGrade,spec.minRadiusM,1.7)
const cap=(s,d)=>railSpeedEnvelope(lane,s,d,d===1?3.1:1.25)
assert.equal(cap(10,1),2.6);assert.equal(cap(10,-1),1.25);assert(cap(home,1)>2.6&&cap(home,1)<3.1)
const intent=holdIntent();intent.press('a',1);intent.press('b',-1);assert.equal(intent.sign(),0)
intent.release('a');assert.equal(intent.sign(),0);intent.release('b');assert.equal(intent.sign(),0)
let chosen=.5
const cart=createRailCart({routes:{main:lane,siding:lane},homeM:home,switchM:lane.lengthM},
 (a,b)=>({freeM:Math.abs(b-a),blockerId:null}),
 {fixedLane:'main',startM:home,endContinuous:true,localReverse:{minimum:()=>home,maxMps:1.25},
 requestedSpeedMps:(s,d,max)=>riderDemand(lane,s,d,max,chosen,cart.view().v,railCartPreset)})
const drive=createHoldDriver(cart)
const step=sign=>{drive.apply(sign,1/60);cart.step(1/60);return {...cart.view(),...drive.view()}}
for(let i=0;i<30;i++)assert.equal(step(0).s,home)
const levels=[]
for(const [target,count] of [[.5,90],[1.8,115],[3.1,180],[.5,115]]){
 chosen=target
 const samples=Array.from({length:count},()=>step(1))
 const final=samples.at(-1),peak=Math.max(...samples.slice(-18).map(x=>x.v))
 const effective=Math.min(chosen,cap(final.s,1))
 assert(Math.abs(final.v-effective)<.055&&peak<=effective+1e-7)
 levels.push({target,cap:cap(final.s,1),last:final.v,peakLast18:peak,s:final.s})
}
const coast=step(0);assert(coast.arm==='coast'&&coast.v>0)
let dwell=0,braking=0
for(let n=0;n<180;n++){
 const row=step(-1)
 if(row.label==='DWELL')dwell++
 if(row.label==='REVERSAL_BRAKE')braking++
 if(row.v<0)break
}
assert(dwell>=8&&braking>0&&cart.view().v<0)
drive.park()
for(let i=0;i<120;i++)step(0)
assert.equal(cart.view().v,0)
const result={status:'PASS',scope:'controller controls, actual first segment geometry, synthetic clear query only',
 frozen:frozen.length,typecheck:true,original,auto: auto.trim().slice(-200),throughTests:service.operations.length,
 valid:27,deniedWhenLocked:27,invalid:invalid.length,invalidCaps:4,conflictingHolds:true,levels,coast:true,
 reversalBrakeTicks:braking,dwellOnlyTicks:dwell,reversalWithEngagementSeconds:(dwell+1)/60}
write(out,JSON.stringify(result,null,2)+'\n',{flag:'wx'})
console.log(JSON.stringify(result))
