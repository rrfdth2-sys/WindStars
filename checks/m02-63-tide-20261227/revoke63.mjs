// Unit test only. Extract the candidate decision functions verbatim. Read-only
// captured telemetry supplies the positions. Only outgoing commands are logged,
// so this test neither drives a world nor proves the browser event path.
import assert from 'node:assert/strict'
import {readFileSync as read,readdirSync as dir} from 'node:fs'
import {resolve,join} from 'node:path'
import {createRequire} from 'node:module'
import {createHash} from 'node:crypto'
const [root,records]=process.argv.slice(2).map(x=>resolve(x))
const source=read(join(root,'src/cartography/m02-world-ride.ts'),'utf8')
const sha=s=>createHash('sha256').update(s).digest('hex')
assert.equal(sha(source),'e67ba398e01ba2501b9308de7f39c30cddd06912f631e44984f3d2e31b08391f')
const rows=dir(records).filter(k=>/^events-.*\.jsonl$/.test(k)).sort()
 .flatMap(k=>read(join(records,k),'utf8').trim().split('\n').map(x=>JSON.parse(x)))
const st=JSON.parse(read(join(records,'run.json'),'utf8')).station.st
const cut=(a,b)=>{const i=source.indexOf(a),j=source.indexOf(b,i);assert(i>0&&j>i);return source.slice(i,j)}
const logic=cut('  let block:"signal"','  const callButton=callSite')
const listener=cut('    b.onclick=()=>{if(recall===highCall','\n')
const extract=logic+listener
const setup='const {highCall,shaft,lift,waiting,localStockReady,vehicle,driver,o,west,stopControl,shaftRuntime,railFrame,game,seat,obstacle,recordMotion,syncShell,b,controls}=deps;let hostTick=0,railS,shaftReturnProved=false,stopping=false,recall=highCall;\n'
const program='(function(deps){'+setup+extract+'\nreturn function(seed,button){block=seed.block;age=seed.age;if(button)b.onclick();tickTide(1/60);return {fault,stopping,held:!!recall}}})'
const esbuild=createRequire(join(root,'package.json'))('esbuild')
const generated=esbuild.transformSync('const factory='+program,{loader:'ts',target:'es2022'}).code
const factory=Function(generated+';return factory')()
const result={scope:'isolated decision functions, telemetry plus injected failures, no world or browser',source:sha(source),selection:sha(extract),checks:[]}
for(const n of [960,2880,5280]){
 const r=rows.find(q=>q.n===n),v=r.call,real=r.z.real,lift=r.l
 assert(r.calling&&v.live&&!r.mounted&&!lift.rider&&!real.occupied&&real.locked==='west')
 for(const scenario of ['leave','weather-or-stock','other-service','stop-control','occupied','pin-proof','pending','wrong-direction','user-stop']){
  const calls=[],brakes=[],vertical=v.block==='lift',frame=Object.freeze({s:r.train[0],v:r.train[1],arm:v.arm,
   prev:vertical?r.train[0]:undefined,direction:scenario==='wrong-direction'?-1:v.direction,blockedBy:r.block,reason:v.reason})
  const switchProof=Object.freeze({valid:scenario!=='pin-proof',occupied:scenario==='occupied',owned:false,
   moving:real.moving,lock:r.z.authorized,selected:r.z.selected,pending:scenario==='pending'?'main':r.z.pending,
   side:lift.side,phase:lift.phase,owner:lift.owner})
  const deps={highCall:{sM:dictHigh()},shaft:{centerM:st.deck,signal:st.signal,inspectEmpty:()=>switchProof},lift,
   waiting:()=>scenario!=='leave',localStockReady:()=>scenario!=='weather-or-stock',west:{sM:st.home},
   o:{tideClear:()=>scenario!=='other-service'},stopControl:{view:()=>scenario==='stop-control'},game:{p:r.p},seat:()=>null,obstacle:v.body,
   vehicle:{view:()=>frame,input:k=>brakes.push(k),at:()=>r.cart,step:()=>calls.push('step')},
   driver:{apply:()=>assert.fail('unexpected power'),park:()=>calls.push('park')},
   shaftRuntime:{update:(dt,q)=>{assert.equal(dt,1/60);assert.equal(q.emptyGrant,false);assert.equal(q.seated,false)
     assert.equal(q.body,v.body);calls.push('withdraw');return vertical}},
   railFrame:p=>({p}),recordMotion:s=>assert.equal(s,frame.s),syncShell:()=>{},b:{hidden:false,disabled:false},controls:{hidden:false}}
  const f=factory(deps)(v,scenario==='user-stop')
  const reason=scenario==='leave'?'platform':scenario==='user-stop'?'user-stop':['occupied','pin-proof','pending'].includes(scenario)?'interlock':'stock-or-weather'
  assert(f.held&&f.stopping&&f.fault===reason)
  assert.deepEqual(calls,vertical?['withdraw','park']:['withdraw','step'])
  assert.deepEqual(brakes,vertical?[]:['emergency'])
  result.checks.push([n,v.block,scenario,f.fault,brakes[0]??'park',f.held])
 }
}
function dictHigh(){return st.stop.find(q=>q[0]==='m02.silver-ridge.a')[1]}
console.log(JSON.stringify(result,null,2))
