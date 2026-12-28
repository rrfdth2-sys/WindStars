// Isolated production decisions. Real cart/driver, fixed lane, published UI and
// click paths. The station contact, body and shaft ports are fixture inputs.
// No game world, no renderer, no save, no direct assignment to train state.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {createRequire} from 'node:module'
import {createHash} from 'node:crypto'
const [base,next,traceDir]=process.argv.slice(2).map(s=>resolve(s))
const txt=p=>readFileSync(p,'utf8'),json=p=>JSON.parse(txt(p))
const sha=s=>createHash('sha256').update(s).digest('hex')
const rows=path=>txt(join(traceDir,path,'ticks.local.jsonl')).trim().split('\n').map(s=>JSON.parse(s))
const native=rows('low1'),cold=rows('high1')
assert.equal(native.length,413);assert.equal(cold.at(-1).n,98)
const ver=json(join(next,'../stage.json'))
const req=createRequire(join(base,'package.json')),es=req('esbuild'),T=req('three'),V=T.Vector3,Q=T.Quaternion
const test=(root,changed)=>{
 const src=txt(join(root,'src/cartography/m02-world-ride.ts'))
 const digest=sha(src)
 for(const key of ['m02-world-ride','rail-hold']){
  const path='src/cartography/'+key+'.ts'
  assert.equal(sha(txt(join(root,path))),ver.changed[path][+changed])
 }
 const cut=(a,b)=>{
  const i=src.indexOf(a),j=src.indexOf(b,i+a.length)
  assert(i>0&&j>i&&src.lastIndexOf(a)===i,a)
  return src.slice(i,j)
 }
 const group=[
  cut('  let recall:WorldRailPlatform','  const emptySolid='),
  cut('  function stationAt(){','  let receivingHold:'),
  cut('  const available=()=>{','  function transferClear('),
  cut('  const callSite=highCall??north;','  function tickEmpty('),
  cut('  function clear(){','  window.addEventListener("blur"'),
  cut('  function tick(dt:number){','    game.prev.copy(game.p);')+'throw Error("no riding tick in dispatch unit")}',
  cut('  function updateUI(active=true,suppress=false){','    document.body.classList.toggle("m02-riding"')+
   cut('    if(waitingHere&&highCall)output.textContent','    if(waitingHere&&north)output.textContent')+'}'
 ]
 const parts=group.join('\n')
 let build
 const compiled=(deps)=>{
   const names=Object.keys(deps)
   if(!build){
    const code=es.transformSync(parts+'\nconst api={updateUI,callButton,stopTide,clear,tick,calling,parkedForCall,tideReady,waiting,localStockReady,dispatch:()=>!!recall,fail:()=>fault}',{loader:'ts',target:'es2022'}).code
    build=Function(...names,code+';return api')
   }
   return build(...Object.values(deps))
 }
 const load=mod=>{
   const code=es.transformSync(txt(join(root,'src/cartography/'+mod+'.ts')),{loader:'ts',format:'cjs',target:'es2022'}).code
   const m={exports:{}}
   Function('module','exports','require',code)(m,m.exports,req)
   return m.exports
 }
 const {createRailCart,railCartPreset}=load('rail-cart'),{compileFixedRailLane}=load('rail-line'),{railFrame}=load('rail-volume')
 const {createHoldDriver,holdIntent,reversalDwellSeconds}=load('rail-hold')
 const sample=n=>json(join(root,'studio/examples/m02/'+n))
 const tide=sample('tide-ledge.route.json'),r=tide.map.runs[0],lo=tide.construction.stops.at(-1)
 const hi=sample('silver-ridge.route.json').construction.stops[0]
 const main=compileFixedRailLane('main',r.edges,r.maxGrade,r.minRadiusM,0)
 const home=main.lengthM-lo.sM,signal=main.lengthM-sample('ridge-tide-link.recipe.json').takeoffM-2.45
 assert.equal(home,native[0].s);assert.equal(signal,2.55);assert.equal(reversalDwellSeconds,.15)
 const lane={...main,at:s=>{const q=main.at(main.lengthM-s);return {...q,tangent:q.tangent.map(x=>-x),bankRad:-q.bankRad}}}
 const line={id:'m02.ridge-tide.loaded',routes:{main:lane,siding:lane},homeM:home,switchM:main.lengthM}
 const west={sM:home,id:lo.id,center:lo.platform.center,title:lo.title}
 const highCall={sM:131.10034580084422,id:hi.id,center:hi.platform.center,title:hi.title}
 // Exercise the original adapter down to individual sensor ports, not
 // a guessed aggregate departure flag. Positive observation is anchored
 // to the recovered low frame. The mechanical and ground ports are fixtures.
 const shaftSource=txt(join(root,'src/cartography/m02-shaft-entry.ts'))
 assert.equal(sha(shaftSource),'b04b6398fe45f01602097c4eee97a86d8380d2ee5a07e870f05c7c85f308f0a0')
 const begin=shaftSource.indexOf('   inspectEmpty:(s)=>{'),end=shaftSource.indexOf('   reverse:{stopM:junction.far',begin)
 assert(begin>0&&end>begin)
 const inspectSource=shaftSource.slice(begin,end)
 const makeInspect=Function('junction','device','corridor','dryAt','installed','cartId','mainWindow','mainReceiverLocked',
    'return ({'+inspectSource+'}).inspectEmpty')
 const low=native[293]
 assert(low.n===294&&low.lock==='main'&&low.authorized&&!low.occupied&&low.owner===null&&low.ground&&low.cap&&!low.busy&&!low.mounted)
 const sensorFaults=['bad-pin','disabled-pin','sensor-pin','wrong-vehicle','lock-seat','lock-read','rail-proof','wet-route','lost-port',
    'main-receiver','fault','landing-stop','berth-lock','alignment','gate-low','gate-high','both-open','chock-clear','chock-locked']
 const dt=1/60
 const rig=(kind='returned',initial='')=>{
   let condition=initial
   const bad=k=>condition===k
   const log={commands:[],grants:[],sweeps:[],clicks:[],toasts:[],compared:0}
   const probe=(a,b,k)=>{
    assert.equal(k,'main');assert(a>=home&&b>=home&&a<=signal&&b<=signal)
    return {freeM:Math.abs(a-b),blockerId:null}
   }
   const cart=createRailCart(line,probe,{fixedLane:'main',startM:home,speedLimitMps:1.15,singleStopRead:true,
    scopedStop:()=>signal,localReverse:{minimum:()=>home,maxMps:1.25},endContinuous:true,reverseContinuous:true})
   const vehicle={...cart,input:op=>{log.commands.push(op);return cart.input(op)}}
   const driver=createHoldDriver(vehicle),intent=holdIntent(),view=vehicle.view
   // JSON serializes −0 as 0. Compare all finite nonzero values exactly.
   const check=(row,v)=>{
    assert.deepEqual([v.s,v.v===0?0:v.v,v.direction,v.arm,v.reason],[row.s,row.v,row.gear,row.arm,row.reason],'native step '+row.n)
    log.compared++
   }
   const motion=sign=>{driver.apply(sign,dt);vehicle.step(dt)}
   if(kind!=='cold'){
    driver.park()
    for(let n=57;n<=250;n++){
     motion(n<=64?0:n<=107?1:n<=238?-1:0)
     check(native[n-1],view())
     if(kind==='rolling'&&n===201||kind==='last-displacement'&&n===238)break
     if(kind==='short-of-home'&&n===226){driver.park();for(let j=0;j<24;j++)motion(0);break}
    }
    driver.park()
    if(kind==='manual-forward'){
      for(let n=327;n<=369;n++){motion(n<=334||n>342&&n<=348||n>357?0:1);check(native[n-1],view())}
      driver.park()
    }
    if(kind==='unbraked')vehicle.input('coast')
    if(kind==='emergency')vehicle.input('emergency')
   }
   log.commands=[]
   const front=()=>railFrame(vehicle.at(1))
   const tideBody={isValid:()=>!bad('dead-body'),isEnabled:()=>!bad('disabled-body'),isKinematic:()=>!bad('dynamic-body')}
   const obstacle={handle:Number.MIN_VALUE,isValid:()=>!bad('dead-shell'),isEnabled:()=>!bad('disabled-shell'),
    isSensor:()=>bad('sensor'),parent:()=>bad('other-parent')?null:tideBody,
    rotation:()=>bad('rotation')?new Q():front().q,
    translation:()=>{const f=front();return f.p.addScaledVector(f.u,bad('displaced')?.64:.63)}}
   const selected=()=>bad('wrong-branch')?'west':low.lock
   const junction={assembly:{pin:{isValid:()=>!bad('bad-pin'),isEnabled:()=>!bad('disabled-pin'),isSensor:()=>bad('sensor-pin')}},
     lock:()=>({authorized:low.authorized&&!bad('unlocked'),pending:bad('pending')?'west':null,selected:selected(),
      owned:bad('owned'),real:{moving:bad('moving'),locked:bad('lock-read')?null:selected(),seated:bad('lock-seat')?null:selected(),
       railProved:!bad('rail-proof'),vehicleId:bad('wrong-vehicle')?'other':line.id,occupied:low.occupied||bad('occupied')}})}
   const device={view:()=>({side:bad('high')?'high':'low',phase:bad('transfer')?'transfer':bad('fault')?'fault':bad('landing-stop')?'emergencyBrake':'dock',
     owner:bad('loaded')?line.id:low.owner}),
     fixtures:()=>({berthLock:[!bad('berth-lock'),false],aligned:[!bad('alignment'),false],
       gateOpen:[!bad('gate-low'),bad('both-open')],gateClosed:[false,!bad('gate-high')],
       chockClear:!bad('chock-clear'),chockLocked:bad('chock-locked')})}
   const shaft={signal,centerM:36.083307585810985,inspectEmpty:makeInspect(junction,device,{live:()=>!bad('invalid')},
     ()=>!bad('wet-route'),()=>[true,!bad('lost-port')],line.id,true,()=>!bad('main-receiver')),
     request:()=>assert.fail('unexpected throw')}
   const shaftRuntime={probe(a,b,k){
      log.sweeps.push([a,b]);assert(b>a&&b-a<=.25+1e-10)
      if(bad('query-throw'))throw Error('probe unavailable')
      if(bad('obstacle'))return {freeM:0,blockerId:'occupied-track'}
      if(bad('incomplete'))return {freeM:0,blockerId:null}
      if(bad('nonfinite'))return {freeM:NaN,blockerId:null}
      if(bad('lost-after-sweep')&&b===signal)condition='unlocked'
      return probe(a,b,k)
    },update(h,q){assert.equal(h,dt);assert.equal(q.seated,false);assert.equal(q.emptyStart,false)
      log.grants.push(q.emptyGrant);return false}}
   const o={combined:true,uiAvailable:()=>!bad('menu'),claimBlocked:()=>bad('other-rider'),dryRail:()=>!bad('rain'),tideClear:()=>!bad('yard'),
    dryGroundWorld:{layer:()=>bad('layer')?'L-2':'L0',inside:()=>bad('indoors')},toast:t=>log.toasts.push(t)}
   const controls={hidden:true},output={},canvas={dataset:{}},key=()=>({before(){}})
   const document={createElement:()=>({hidden:false,disabled:false,dataset:{}})}
   const phys={get grounded(){return !bad('air')},capsule:{isEnabled:()=>!bad('capsule')},canStand:()=>!bad('blocked-foot'),stream(){}}
   const game={get p(){return bad('left')?new V(...highCall.center).add(new V(2,0,0)):new V(...cold.at(-1).point)},
    get fly(){return bad('fly')}}
   const floor={handle:321},world={castRayAndGetNormal:(_r,dist)=>bad('no-floor')?null:{
     normal:{y:bad('steep')?.8:1},timeOfImpact:dist===.72?.35:.312,collider:bad('foreign-floor')?{handle:99}:floor},
     intersectionWithShape:()=>bad('obstructed-foot')?floor:null}
   const deps={vehicle,driver,intent,game,phys,shaft,shaftRuntime,west,highCall,line,lift:{},tideBody:bad('not-K')?null:tideBody,obstacle,o,output,canvas,
    key,document,controls,world,T,V,Q,railFrame,reversalDwellSeconds,railCartPreset,turnout:null,platforms:[west,highCall],stationToleranceM:.04,
    up:new V(0,1,0),down:new V(0,-1,0),standingSpawnClearanceM:.058,upright:new Q(),cargo:{},solid:()=>true,
    R:{Ray:class{}},i:{floors:new Map([[hi.id,new Set([floor])]])},floorHandles:new Map([[hi.id,new Set([floor.handle])]]),
    waters:{sample:()=>bad('water'),surface:()=>false},busy:()=>bad('passenger'),phase:'walk',crossing:null,receivingHold:null,
    ground:null,north:null,trip:'off',trial:null,chooseOpen:false,stopControl:{view:()=>bad('named-stop')?{}:null,cancel(){}},
    railS:home,hostTick:0,shaftReturnProved:false,motionSteps:0,maxObservedStepM:0,syncShell(){},cancelAutomatic(){},halt(){}}
   const api=compiled(deps)
   const paint=()=>{
    api.updateUI()
    const b=api.callButton,t=api.stopTide
    return {visible:!controls.hidden&&!b.hidden,enabled:!controls.hidden&&!b.hidden&&!b.disabled,
       label:b.textContent,hint:output.textContent,stop:!controls.hidden&&!t.hidden&&!t.disabled,block:JSON.parse(canvas.dataset.m02TideCall).block}
   }
   const click=(button=api.callButton)=>{
    assert(!controls.hidden&&!button.hidden&&!button.disabled&&typeof button.onclick==='function','cannot press '+button.textContent)
    log.clicks.push(button.textContent);button.onclick()
   }
   return {api,paint,click,view,log,deny:k=>{condition=k},tick:(h=dt)=>api.tick(h)}
 }
 const a=rig(),denied=a.paint()
 assert.equal(a.log.compared,194)
 assert(a.api.waiting()&&a.api.localStockReady()&&!a.api.parkedForCall()&&!a.api.tideReady())
 const back=a.view()
 assert(back.s===home&&back.prev===home&&back.arm==='brake'&&back.direction===-1&&back.parked&&!back.v)
 const snapshot=v=>[v.s,v.prev,v.v,v.direction,v.arm,v.reason,v.tick]
 const out={source:digest,logic:sha(parts),inspectEmpty:sha(inspectSource),home,signal,returned:snapshot(back),panel:denied,matchedLow:a.log.compared,
    parkedForCall:a.api.parkedForCall(),waiting:a.api.waiting(),localStockReady:a.api.localStockReady(),clicks:a.log.clicks}
 const manual=rig('manual-forward')
 assert(manual.paint().enabled&&manual.api.parkedForCall()&&manual.api.tideReady())
 out.manual={parked:snapshot(manual.view()),matched:manual.log.compared,ready:manual.paint()}
 if(!changed){
   assert(denied.visible&&!denied.enabled&&!denied.stop&&a.log.clicks.length===0)
   return out
 }
 assert(denied.visible&&denied.enabled&&denied.label==='原地换向'&&!denied.stop)
 a.click()
 const ticks=Math.ceil(railCartPreset.brakeRampS/dt)+Math.ceil(reversalDwellSeconds/dt)
 assert.equal(ticks,23)
 const sequence=[]
 for(let n=1;n<=ticks;n++){
   a.tick()
   const v=a.view(),panel=a.paint()
   assert(v.s===home&&v.prev===home&&v.v===0&&v.arm==='brake'&&v.tick===back.tick+n&&v.direction===(n<ticks?-1:1))
   assert(!a.api.dispatch()&&a.api.calling()===(n<ticks)&&panel.stop===(n<ticks)&&panel.enabled===(n===ticks))
   assert(!a.log.grants.length&&!a.log.commands.includes('power'))
   sequence.push([n,v.direction,v.arm,panel.label,panel.block,panel.stop,a.log.sweeps.length])
 }
 assert.equal(a.log.commands.filter(x=>x==='reverse').length,1);assert.equal(a.log.sweeps.length,3*(ticks+1))
 assert(a.api.parkedForCall()&&a.api.tideReady())
 for(let j=0;j<12;j++){a.tick();assert.deepEqual(snapshot(a.view()),[home,home,0,1,'brake','BERTH',back.tick+ticks]);assert(!a.api.calling())}
 out.alignment={sequence,orders:[...a.log.commands],toasts:[...a.log.toasts],hold:12,grants:a.log.grants.length,ready:a.paint()}
 out.beforeDispatch=[]
 for(const failure of [...sensorFaults,'unlocked','occupied','loaded','yard','rain','left','obstacle','incomplete','nonfinite','query-throw','lost-after-sweep']){
   const pre=rig();assert(pre.paint().enabled);pre.click()
   for(let j=0;j<ticks;j++)pre.tick()
   assert(pre.paint().enabled);pre.deny(failure);pre.click()
   assert(!pre.api.calling()&&!pre.log.grants.length&&!pre.log.commands.includes('power')&&pre.view().direction===1&&pre.view().v===0)
   out.beforeDispatch.push(failure)
 }
 assert(a.paint().enabled);a.click()
 assert(a.api.dispatch()&&a.api.calling()&&!a.log.grants.length)
 const trace=[]
 for(let n=49;n<=98;n++){
   if(n===81){assert(a.paint().stop);a.click(a.api.stopTide)}
   a.tick();const v=a.view(),q=cold.find(x=>x.n===n)
   assert.deepEqual([v.s,v.v,v.arm,v.reason,v.direction,a.api.fail(),a.api.calling()],[q.s,q.v,q.arm,q.reason,q.gear,q.fault,q.calling],'dispatch '+n)
   trace.push([n,v.s,v.v,v.arm,a.api.fail(),a.api.calling()])
 }
 assert(!a.paint().enabled&&a.api.fail()==='user-stop'&&!a.api.calling()&&a.view().v===0)
 out.dispatch={matched:trace.length,depart:trace.find(x=>x[2]>0),stop:trace.find(x=>x[4]&&!x[5]),end:trace.at(-1),grants:a.log.grants.filter(Boolean).length,revoked:a.log.grants.filter(x=>!x).length}
 const bad=[...sensorFaults,'left','menu','air','blocked-foot','capsule','fly','layer','indoors','water','foreign-floor','steep','no-floor','obstructed-foot',
   'dead-body','disabled-body','dynamic-body','dead-shell','disabled-shell','sensor','other-parent','rotation','displaced','rain','yard','other-rider',
   'named-stop','invalid','unlocked','pending','wrong-branch','occupied','owned','moving','high','transfer','loaded','obstacle','incomplete','nonfinite','query-throw','lost-after-sweep']
 const reject=(b,name)=>{
    assert(!b.api.calling()&&!b.api.dispatch()&&!b.log.grants.length&&b.view().direction===-1&&b.view().arm==='brake'&&b.view().s===home&&b.view().v===0,name)
    assert(!b.log.commands.includes('power')&&!b.log.commands.includes('reverse'),name)
 }
 const inUse=rig();assert(inUse.paint().enabled);inUse.deny('passenger');inUse.click();reject(inUse,'passenger')
 const trials=[]
 for(const fault of bad){
   const stale=rig();assert(stale.paint().enabled);stale.deny(fault);stale.click();reject(stale,fault)
   const late=rig();assert(late.paint().enabled);late.click()
   for(let j=0;j<ticks-1;j++)late.tick()
   assert(late.api.calling()&&!late.api.dispatch());late.deny(fault);late.tick();reject(late,fault)
   late.deny('');assert(late.paint().enabled);late.click()
   for(let j=0;j<ticks-1;j++){late.tick();assert(late.view().direction===-1)}
   late.tick();assert(!late.api.calling()&&late.view().direction===1&&late.view().v===0&&!late.log.grants.length)
   trials.push(fault)
 }
 out.denials={occupiedSeatBeforeClick:true,beforeAndLastTickAndFreshRetry:trials}
 const blocks=[]
 for(const what of ['rolling','last-displacement','short-of-home','unbraked','emergency','not-K']){
   const b=what==='not-K'?rig('returned',what):rig(what)
   const ui=b.paint()
   assert(ui.visible&&!ui.enabled&&!b.api.calling()&&!b.log.clicks.length,what)
   if(what==='short-of-home')assert(b.view().s>home&&b.view().s-home<=.04&&b.view().v===0&&b.view().arm==='brake')
   blocks.push([what,snapshot(b.view()),ui.hint])
 }
 out.denials.disabled=blocks
 const interrupted=[]
 for(const k of ['user-stop','blur','zero','negative','long','nan']){
   const b=rig();assert(b.paint().enabled);b.click()
   for(let j=0;j<ticks-1;j++)b.tick()
   if(k==='user-stop'){assert(b.paint().stop);b.click(b.api.stopTide)}
   if(k==='blur')b.api.clear()
   b.tick(({zero:0,negative:-dt,long:1/20,nan:NaN})[k])
   reject(b,k)
   assert.equal(b.api.fail(),k==='user-stop'?'user-stop':'')
   const end=b.paint();assert.equal(end.enabled,k!=='user-stop')
   interrupted.push([k,b.api.fail(),end.enabled])
 }
 out.denials.interrupt=interrupted
 return out
}
console.log(JSON.stringify({scope:'isolated production logic with fixture feedback, no world or Web',original:test(base,false),candidate:test(next,true)},null,1))
