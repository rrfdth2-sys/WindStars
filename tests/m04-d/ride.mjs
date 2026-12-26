import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {Vector3} from 'three'
import {json,recovery} from './world.mjs'
import {engine,fixture} from './fixture.mjs'

export const target='m02.silver-ridge.b'
export const home='m02.tide-ledge.b'
export async function ride(h,{quick=false,onStep}={}){
 const {rail,game,phys,canvas}=h
 const d=canvas.dataset
 const j=k=>JSON.parse(d['m02'+k]||'null')
 // The optional original synthetic file is not bundled in the recovery archive.
 // A fresh test position can be derived from the same M02 construction record.
 const seedFile=recovery+'/review/harness/shaft-seed.synthetic.json'
 const platform=json('studio/examples/m02/tide-ledge.route.json').construction.stops.find(s=>s.id===home)
 assert(platform)
 const origin=new Vector3(...platform.platform.center)
 const source=existsSync(seedFile)?'S12 synthetic file':'S12 construction platform'
 const location=existsSync(seedFile)?json(seedFile).position:h.world.locate(origin,0)
 const first=await fixture(h,location,quick)
 assert(new Vector3(...first).distanceTo(origin)<.12)
 console.log('test origin',source,home,first)
 const clock=engine(h,onStep)
 const site=j('TideShaft')
 const controls=()=>document.body.children.find(c=>c.id==='m02-rail-controls'&&!c.hidden)
 const press=(key,down)=>assert(rail.keyEvent({code:'Key'+key,repeat:false},down))
 const click=b=>{assert(b&&!b.disabled&&!b.hidden,'unavailable input');b.click()}
 const nodes=[]
 function note(event){
   const node={event,tick:clock.ticks,ui:d.m02DualActive,serial:+d.m02RideRevision,
     s:+d.m02RailS,v:+d.m02Speed,phase:d.m02RidePhase,at:d.m02Station,
     car:d.m02Cart.split(',').map(Number),hero:game.p.toArray(),
     collider:phys.capsule.isEnabled(),grounded:phys.grounded}
   nodes.push(node)
   console.log(event,clock.ticks,node.phase,node.s,node.v,node.at,node.serial,node.hero.map(n=>n.toFixed(3)))
 }
 function wait(name,ready,limit=10600){
   for(let i=0;i<limit;i++){
     clock.step()
     if(i%4===0){
       rail.updateUI()
       if(ready()){note(name);return}
       if(i%900===899-3)console.log('approach',name,i,d.m02RailS,d.m02Speed,d.m02Blocker)
     }
   }
   note('timeout: '+name)
   console.log('lock',j('TideSwitch'),j('LiftRide'),j('TideProofs'))
   throw Error('timeout '+[name,d.m02Blocker,d.m02Target,d.m02DualTrains])
 }
 function drive(name,s){
   press('W',true)
   try{wait(name,()=>Math.abs(+d.m02RailS-s)<1e-4&&+d.m02Speed===0)}
   finally{press('W',false)}
   for(let i=0;i<12;i++)clock.step()
   rail.updateUI()
 }
 wait('Tide Hall',()=>d.m02CanBoard==='true'&&d.m02Station===home&&phys.grounded&&clock.ticks>=14,100)
 const parked=()=>j('DualTrains').filter(x=>x[0]!=='m02.ridge-tide')
 const others=parked()
 assert.equal(others.length,2)
 assert(others.every(x=>x[2]===0))
 assert(rail.board())
 wait('board',()=>d.m02RidePhase==='ride',120)
 assert.equal(+d.m02RideRevision,1)
 assert(!phys.capsule.isEnabled())
 drive('stop signal',site.signal)
 console.log('lock at signal',j('TideSwitch'))
 click(controls().children.find(c=>c.dataset.m02Shaft==='west'))
 wait('west locked',()=>{
   const v=j('TideSwitch')
   return v.selected==='west'&&v.real.proved&&v.real.locked==='west'&&!v.real.moving&&v.authorized
 },360)
 drive('carrier',site.deck)
 wait('dock secured',()=>j('LiftRide').ready,360)
 click(controls().children.find(c=>c.dataset.m02==='lift'))
 wait('in transfer',()=>j('LiftRide').phase==='transfer',240)
 assert.deepEqual(j('LiftRide').pins,[false,false])
 assert.deepEqual(j('LiftRide').gate,[false,false])
 press('F',true);press('F',false)
 wait('high dock',()=>{
   const lift=j('LiftRide')
   assert.equal(+d.m02Speed,0)
   assert.equal(d.m02RidePhase,'ride')
   return lift.side==='high'&&lift.phase==='dock'&&lift.permit
 },4000)
 const lift=j('LiftRide')
 assert.equal(lift.id,site.id)
 assert.equal(lift.movingWithPin,0)
 assert(lift.movingSteps>=3000&&lift.align[1]&&lift.gate[1]&&lift.pins[1]&&lift.rider)
 assert.equal(+d.m02RideRevision,1)
 press('W',true)
 try{wait('clear carrier',()=>+d.m02RailS>site.highPort+3.2,900)}finally{press('W',false)}
 assert.equal(j('LiftRide').custody,'rail')
 press('F',true);press('F',false)
 wait('off-station brake',()=>+d.m02Speed===0&&j('LiftRide').brake==='brake',600)
 assert.equal(d.m02RidePhase,'ride')
 assert.equal(+d.m02RideRevision,1)
 click(controls().querySelector('[data-m02="auto"]'))
 rail.updateUI()
 const picker=controls().children.find(c=>c.dataset.m02Picker)
 assert(!picker.hidden)
 click(picker.children.find(c=>c.dataset.m02Destination===target))
 rail.updateUI()
 assert.equal(d.m02Target,target)
 assert.equal(d.m02StopMode,'MANUAL')
 drive('ridge stop',site.stop.find(x=>x[0]===target)[1])
 assert.equal(d.m02Station,target)
 assert(!d.m02Blocker)
 const car=d.m02Cart
 const owner=d.m02DualActive
 press('F',true);press('F',false)
 wait('foot',()=>!rail.busy()&&phys.capsule.isEnabled()&&phys.grounded,180)
 assert.equal(+d.m02RideRevision,2)
 assert.deepEqual(parked(),others)
 const foot=game.p.clone()
 function checkParked(){
   const train=j('DualTrains').find(x=>x[0]==='m02.ridge-tide')
   assert(Math.abs(train[1]-site.stop.find(x=>x[0]===target)[1])<.0001&&train[2]===0)
   assert.deepEqual(parked(),others)
 }
 function reboard(){
   rail.updateUI()
   checkParked()
   assert.equal(d.m02CanBoard,'true')
   assert.equal(d.m02Station,target)
   assert(rail.board())
   wait('same cart',()=>d.m02RidePhase==='ride',120)
   assert.equal(+d.m02RideRevision,3)
   assert.equal(d.m02Cart,car)
   assert.equal(d.m02DualActive,owner)
   assert.equal(j('LiftRide').id,site.id)
   assert(!phys.capsule.isEnabled())
   checkParked()
 }
 return {source,first,foot,clock,site,owner,others,car,nodes,checkParked,reboard,lift}
}
