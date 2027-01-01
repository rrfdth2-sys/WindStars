// Reuse the A01 simulation harness with the actual A02 compiled recorder and port.
// Test-only synthetic inputs. No gameplay state, touch device, Android, or GPU session.
import {readFileSync as read,writeFileSync as write} from 'node:fs'
import {createHash} from 'node:crypto'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const [web,kit,out]=process.argv.slice(2)
const sha=b=>createHash('sha256').update(b).digest('hex')
const code=read(resolve(web,'assets/index-CM-Uu2cM.js'),'utf8')
assert.equal(sha(code),'cb70365d12a2bb8c5e959596f1511f0a4d9a8f391d3660bcacded28e8cbdc2e5')
const start=code.indexOf('function Xf()'),end=code.indexOf('const y5=x0',start)
assert(start===723640&&end===737949&&code.slice(726241,726255)==='const j2=Xf();')
const recorder=code.slice(start,end)
const label='D876-A02',root='906370fc1e32ea02dfb4cc3952fe2e159cd37da4e4099956779bed46de560c95'
assert(recorder.includes(root)&&recorder.includes(label)&&recorder.includes('DryBank-876-P1-Driving'))
const js=read(resolve(kit,'ui.mjs'),'utf8').replaceAll('D876-A01',label)
const exported=recorder+'\nexport {j2 as androidTrace876,Qf as attachFrameRecorder}'
const harness=js.slice(0,js.indexOf('const code='))+'const code='+JSON.stringify(exported)+'\n'+js.slice(js.indexOf('const {attachFrameRecorder'))
const test=harness.slice(0,harness.indexOf('writeFileSync(out,'))
const expected=JSON.parse(read(resolve(kit,'ui.json')))
const run=async s=>import('data:text/javascript;base64,'+Buffer.from(s).toString('base64'))
async function check(){
 const fixture=test.slice(0,test.indexOf('tick();mark('))
 const plain=fixture.replace('location:{href:url}',"location:{href:'https://example.invalid/index.html'}")
 const p=await run(plain.replace('const code=',"const code='/*ordinary*/'+")+`
  click(run);click(land);click(download)
  assert(!d.running&&!bridge.pending&&!pressed.length&&!timers.size)
  assert(hint.textContent.includes('不支持安卓诊断'))
  export const tip=hint.textContent
 `)
 const q=await run(test+'\nexport {tests,notices}')
 assert.deepEqual(q.tests,expected.tests)
 assert.deepEqual(q.notices,expected.notices)
 const samples=[]
 for(const [landing,n] of [[false,100],[true,4]]){
  const kind=landing?'synthetic-landing':'synthetic-manual'
  const source=fixture.replace('const code=',"const code='/*"+kind+"*/'+")
    .replace("region:'草原'","region:'SYNTHETIC_FIXTURE'").replace("layer:'L0'","layer:'"+(landing?'L-1':'L0')+"'")
  const gen=await run(source+`
   // Deterministic, synthetic clock for the transport and parser only.
   Object.defineProperty(globalThis,'crypto',{configurable:true,value:{randomUUID:()=>'00000000-0000-4000-8000-00000000000${landing?2:1}'}})
   assert(!d.running&&!bridge.pending)
   if(${landing}){click(land);assert(!d.running);d.land(now-3,now-1,now)}
   else click(run)
   assert(d.running)
   for(let i=0;i<${n};i++){
    const prev=now;now+=100
    d.begin(now,prev,0,1/60,'game')
    const row=d.row
    row.railCalls=6;row.planCalls=6;row.sweepCalls=6
    d.owner({active:106,total:7784,queries:123*(i+1),fullIndexes:0,steps:6*(i+1),fallback:false,buffers:[true,true]},123,0)
    d.stamp({fixed:6,steps:6,solverCalls:6,rapier:0,solver:0,sim:0,render:0,queryStep:0,queryStepCalls:0,queryOther:0,queryOtherCalls:0,
      draw:1,tri:2,colliders:19636,cameraHeld:false,cameraMoves:0,frame:0})
    d.end(0,.1,1)
   }
   if(${landing})click(run)
   const j=report()
   assert(j.frames.length===${n}&&j.frames[0].region==='SYNTHETIC_FIXTURE'&&!d.running&&!j.support.gpuRequested)
   assert(j.status===(${landing}?'manual':'complete')&&j.reason===(${landing}?'travel':'manual'))
   assert(j.frames[0].afterTravel===(${landing}?0:null))
   export const result=raw.value
  `)
  const j=JSON.parse(gen.result)
  assert.equal(j.source,root);assert.equal(j.recorder,label);assert.equal(j.build,'DryBank-876-P1-Driving')
  const bytes=Buffer.byteLength(gen.result)
  assert(landing?bytes<24576:bytes>24576)
  samples.push({kind,bytes,sha256:sha(gen.result),frames:n,status:j.status,afterTravel:j.frames[0].afterTravel})
  if(out)write(resolve(out,kind+'.json'),gen.result,{flag:'wx'})
 }
 console.log(JSON.stringify({scope:'Exact compiled A02 recorder, simulated clock and interface. Fixture data only. No device metrics.',
    input:sha(code),range:[start,end],slice:sha(recorder),ordinaryWeb:p.tip,localUnconnected:q.notices.noBridge,
    matchingCases:q.tests.length,noticesEqual:true,samples},null,1))
}
check().catch(e=>{console.error(e.name,e.message?.slice(0,310),String(e.stack).match(/base64,[^:]+:(\d+:\d+)/)?.[1]);process.exitCode=1})
