// Independent unit inputs to the real controller. These are NOT world observations.
import {createRequire} from 'node:module'
import {resolve,join} from 'node:path'
import {readFileSync as read} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const root=resolve(process.argv[2]),here=createRequire(join(root,'package.json'))
const sha=b=>createHash('sha256').update(b).digest('hex')
const code=here('esbuild').buildSync({stdin:{contents:'export * from "./src/cartography/rail-lift";export * from "./studio/forge/m02-long-shaft"',resolveDir:root},bundle:true,format:'esm',platform:'node',write:false})
const {createLoadedRailLift,compileLongShaft}=await import('data:text/javascript;base64,'+Buffer.from(code.outputFiles[0].contents).toString('base64'))
const vehicle="m02.ridge-tide.loaded",riseM=58.43519482333088,lowerY=-25.936,dt=1/60
const result={scope:'isolated controller fault inputs only',source:sha(read(join(root,'src/cartography/rail-lift.ts'))),rejected:[],retained:[],arrest:[],braking:[]}
const make=(id='m02.ridge-tide.shaft',side='low')=>{
 const lab=compileLongShaft({schema:'windstars.forge.m02-long-shaft.v1',scope:'isolated-lab-only',id,riseM,lowerY,deckLengthM:5.55,deckWidthM:2.5,gaugeM:1.06,maxBayM:8,landingYs:[lowerY,lowerY+riseM]})
 return createLoadedRailLift({id,measuredRiseM:riseM,deckLengthM:5.55,deckWidthM:2.5,sweptHeadroomM:2.8,maxSpeedMps:1.2,accelerationMps2:.65,emergencyDecelMps2:1.05},side,lab)
}
const obs=(tick,free=true)=>({tick,power:true,authority:true,clear:true,
 gateClosed:[!free,true],gateOpen:[free,false],berthLock:[free,false],boltsClear:!free,aligned:[tick<=2,false],
 cart:{id:vehicle,fullyOnDeck:true,riderOnCart:false,emptyTide:true,brakeHeld:true,chockLocked:!free,chockClear:free,vx:0}})
const start=()=>{
 const c=make(),q=obs(1)
 c.step(dt,q)
 assert(!c.request('high',vehicle,1),'passenger command must reject an empty wagon')
 assert(c.requestEmptyTide(1)&&!c.requestEmptyTide(1)&&!c.permitted('low',1))
 return c
}
for(const [k,mutate] of Object.entries({
 missingCar:o=>o.cart=null,wrongCar:o=>o.cart.id+='2',noVacancyProof:o=>delete o.cart.emptyTide,notClear:o=>o.clear=false,
 notWhole:o=>o.cart.fullyOnDeck=false,noBrake:o=>o.cart.brakeHeld=false,velocity:o=>o.cart.vx=.001,
 chockStuck:o=>o.cart.chockLocked=true,chockUnknown:o=>o.cart.chockClear=false,unsafeLanding:o=>o.gateClosed[1]=false,
 lowClosed:o=>o.gateOpen[0]=false,unpowered:o=>o.power=false,noRoute:o=>o.authority=false,missingPin:o=>o.berthLock[0]=false,
 wrongAlignment:o=>o.aligned[0]=false,oppositePin:o=>o.berthLock[1]=true,contradiction:o=>o.gateClosed[0]=true
})){
 const c=make(),q=obs(1);mutate(q);c.step(dt,q)
 assert(!c.requestEmptyTide(1)&&!c.request('high',vehicle,1)&&c.view().y===0,k);result.rejected.push(k)
}
for(const [k,c] of [['foreign',make('m02.other.shaft')],['wrongSide',make(undefined,'high')],['stale',make()]]){
 const q=obs(1)
 if(k==='wrongSide')for(const field of ['gateClosed','gateOpen','aligned','berthLock'])q[field].reverse()
 c.step(dt,q);assert(!c.requestEmptyTide(k==='stale'?2:1));result.rejected.push(k)
}
const faults={openLow:o=>o.gateClosed[0]=false,openHigh:o=>o.gateClosed[1]=false,extendedPin:o=>o.boltsClear=false,
 lowPin:o=>o.berthLock[0]=true,highPin:o=>o.berthLock[1]=true,notClamped:o=>o.cart.chockLocked=false,
 missing:o=>o.cart=null,brakeReleased:o=>o.cart.brakeHeld=false,identity:o=>o.cart.id+='2',obstructed:o=>o.clear=false,
 lossOfProof:o=>delete o.cart.emptyTide,shifted:o=>o.cart.fullyOnDeck=false,clock:o=>o.tick++}
for(const [k,inject]of Object.entries(faults)){
 const c=start();for(let i=2;i<=85;i++)c.step(dt,obs(i,false))
 const y=c.view().y;assert(y>0&&c.view().v>0)
 const fault=obs(86,false);inject(fault);c.step(dt,fault)
 const f=c.view();assert(f.phase==='fault'&&f.y===y&&f.v===0&&f.dy===0&&!f.traction&&f.chockCommand,k)
 c.step(dt,obs(87,false));assert(c.view().phase==='fault');result.arrest.push(k)
}
for(const [k,inject]of Object.entries({low:o=>o.gateClosed[0]=false,high:o=>o.gateClosed[1]=false,
  bolts:o=>o.boltsClear=false,clamp:o=>o.cart.chockLocked=false,alignment:o=>o.aligned[0]=false})){
 const c=start(),q=obs(2,false);inject(q);c.step(dt,q);assert(c.view().phase==='securing'&&!c.view().traction&&c.view().y===0,k)
 result.retained.push(k)
}
for(const k of ['authority','power']){
 const c=start()
 for(let i=2;i<=148;i++)c.step(dt,obs(i,false))
 const from=c.view(),records=[]
 for(let i=149;i<300;i++){
  const q=obs(i,false);q[k]=i>149;c.step(dt,q);const v=c.view()
  assert(!v.traction&&v.chockCommand&&v.gateCommand==='closed'&&v.berthLockCommand===null&&
    (v.phase==='emergencyBrake'||v.phase==='fault')&&v.v>=0&&v.v<(records.at(-1)?.[2]??from.v))
  records.push([i,v.y,v.v,v.dy,v.phase]);if(v.phase==='fault')break
 }
 assert(c.view().phase==='fault'&&c.view().v===0&&c.view().y<riseM&&records.length>1)
 result.braking.push({lost:k,from:[from.y,from.v],records})
}
console.log(JSON.stringify(result))

