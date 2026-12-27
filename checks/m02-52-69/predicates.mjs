// A unit test of the *compiled candidate's source predicates*. No game, clock or actor is created.
// Keep the real Web handoff gate separate. These checks cannot turn a missing touch into a pass.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {createHash} from 'node:crypto'
import {join,resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {createRequire} from 'node:module'
import {Script} from 'node:vm'
const root=resolve(process.argv[2],'coach')
const ts=createRequire(join(root,'package.json'))('typescript')
const source=read(join(root,'src/cartography/m02-world-ride.ts'),'utf8')
const hash=createHash('sha256').update(source).digest('hex')
assert.equal(hash,'8b1f7e4df88c020b7166c9c3af9ae254a3ae014d855673188762ed1741bc498b')
const file=ts.createSourceFile('predicates.ts',source,ts.ScriptTarget.Latest,true)
const selected={}
function walk(n){
 if((ts.isVariableDeclaration(n)||ts.isPropertyAssignment(n))&&n.initializer){
   const name=n.name.getText(file)
   if(['riderSpeedEnabled','requestedSpeedMps','mounted','manual'].includes(name)||
        name==='value'&&n.initializer.getText(file).startsWith('riderChoice(')){
     assert(!selected[name])
     selected[name]=n.initializer.getText(file).replaceAll('import.meta.env.VITE_WS_M02_UNIFIED_RIDER_SPEED','flag')
   }
 }
 ts.forEachChild(n,walk)
}
walk(file)
assert.equal(Object.keys(selected).length,5)
const script=new Script('(()=>{'+['riderSpeedEnabled','mounted','manual','requestedSpeedMps','value'].map(k=>'const '+k+'=('+selected[k]+');').join('')+
  'return [riderSpeedEnabled, riderSpeedEnabled?value:null,requestedSpeedMps?.(10,dir,max)]})()')
const {riderChoice,railSpeedEnvelope}=await import(pathToFileURL(join(root,'src/cartography/m02-speed-choice.ts')))
const {compileFixedRailLane}=await import(pathToFileURL(join(root,'src/cartography/rail-line.ts')))
const spec=JSON.parse(read(join(root,'studio/examples/m02/silver-foothills.route.json'))).map.runs[0]
const lane=compileFixedRailLane('main',spec.edges,spec.maxGrade,spec.minRadiusM,1.7)
const base={flag:'1',shaft:null,lift:null,turnout:null,bank:null,trunk:null,sample:null,through:true,spec:{id:'m02.silver-foothills'},
 phase:'ride',trip:'off',chooseOpen:false,controls:{hidden:false},panel:{hidden:false},receivingHold:null,slider:{valueAsNumber:1.8,disabled:false},
 e:{isTrusted:true},riderSpeedSelection:.5,originalLimitMps:3.1,dir:1,max:3.1,lane,riderChoice,railSpeedEnvelope}
const run=(x={})=>Array.from(script.runInNewContext({...base,...x,o:{uiAvailable:()=>true,claimBlocked:()=>false,...x.o},
 stopControl:{view:()=>x.mode?{mode:x.mode}:null}},{timeout:500}))
assert.deepEqual(run(),[true,1.8,.5])
const blocked={off:{flag:'0'},shaft:{shaft:{}},movingShaft:{shaft:{moving:true}},lift:{lift:{}},automaticLap:{o:{lap:{automatic:{}}}},
 turnout:{turnout:{}},owner:{spec:{id:'m02.ridge-tide'}},junction:{o:{pointDrive:true}},independent:{through:false},sample:{sample:{}},bank:{bank:{}},trunk:{trunk:{}}}
for(const d of Object.values(blocked))assert.deepEqual(run(d),[false,null,undefined])
const locked={board:{phase:'board'},exit:{phase:'exit'},walk:{phase:'walk'},incoming:{receivingHold:{}},conflict:{o:{claimBlocked:()=>true}},
 noUI:{o:{uiAvailable:()=>false}},hidden:{controls:{hidden:true}},stationList:{chooseOpen:true},panel:{panel:{hidden:true}},
 disabled:{slider:{disabled:true,valueAsNumber:1.8}},untrusted:{e:{isTrusted:false}},cruise:{trip:'run'},paused:{trip:'pause'},automatic:{mode:'AUTO'}}
for(const d of Object.values(locked))assert.equal(run(d)[1],null)
for(const name of ['automatic','cruise','paused','walk','board','exit']){
 const d=locked[name]
 assert.equal(run(d)[2],3.1)
 assert.equal(run({...d,dir:-1,max:1.25})[2],1.25)
}
assert.equal(run({riderSpeedSelection:3.1})[2],2.6)
assert.equal(run({riderSpeedSelection:3.1,dir:-1,max:1.25})[2],1.25)
assert.equal(run({mode:'MANUAL'})[2],.5)
console.log(JSON.stringify({status:'PASS',scope:'isolated pinned expression truth table only, no host or touch automation',hash,
 excluded:Object.keys(blocked),locked:Object.keys(locked),manualSelected:.5,forwardEnvelope:2.6,reverseEnvelope:1.25,
 automaticAndCruisePassOriginalMaximum:[3.1,1.25]},null,2))
