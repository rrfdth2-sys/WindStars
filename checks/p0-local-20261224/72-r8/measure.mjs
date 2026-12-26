// Build evidence from actual runs. The output omits input fixtures, coordinates, actor handles and all storage contents.
import assert from 'node:assert/strict';
import {readFileSync as read,writeFileSync as write} from 'node:fs';
import {resolve,join} from 'node:path';
import {createHash} from 'node:crypto';
process.umask(0o077);
const [kind,where,...runs]=process.argv.slice(2);
const output=resolve(where);
const src69='87aa56313129457671257ca308a2fafa9a08ff3c3e49364aa21604533746c82f',src72='c00e9c8e2dae55065ae75fa74569572ba42495416d79825c020c863b0a35baf0';
const web69='809381dba46ef1643a5ef86352706da4e96d5b29323122f6156e4eb4979e592a',web72='bde0e6f569601be6164cf39578c14a5366b01a53299fc12ac4786003ea210332';
const hash=o=>createHash('sha256').update(JSON.stringify(o)).digest('hex');
const get=(root,file='private.json')=>JSON.parse(read(join(root,file)));
const sum=(rows,k)=>rows.reduce((n,x)=>n+x[k],0);
const unique=a=>[...new Set(a)];
const round=n=>{assert(Number.isFinite(n));return Number(n.toFixed(5))};
const millis=n=>Number(n.toFixed(3));
const quantile=(seq,q)=>seq.slice().sort((a,b)=>a-b)[Math.ceil(q*seq.length)-1];
const abba=['A','B','B','A'];
const label=['A1','B1','B2','A2'];
const reasons={unknown:'trip72-threshold',geometry:'dock55-unexpected-coSetHalfExtents',door:'dock55-unexpected-coSetEnabled',
 pose:'dock55-unexpected-rbSetNextKinematicTranslation',speed:'trip72-dispatch',pin:'trip72-dispatch',occupied:'trip72-dispatch',owner:'trip72-owner',wrongzone:'trip72-dispatch'};
const faultNames=Object.keys(reasons);
const outputData={kind,status:'HOLD',clock:'one native solve per physics step at 60 Hz, no RAF or game clock changes',runs:[]};
function readNative(root,arm,lane){
 const r=get(root);
 assert.equal(r.arm72,arm);assert.equal(r.lane72,lane);
 assert.equal(r.state,'PASS_RIDE');assert.equal(r.source,arm==='A'?src69:src72);
 assert.equal(r.end72.legacy,8);assert(r.path.noRescueWarp&&r.path.worldSteps===r.ticks&&r.ticks===r.solver.steps);
 assert(r.audit67.penetrations===0&&r.audit67.ungrounded===0);
 assert(r.guards.guard.vehicles===5&&r.guards.guard.lifts===2);
 assert(r.samples.every((t,i)=>t.tick===i+1&&t.solves===1));
 const a=r.samples.filter(x=>x.lock);
 assert(a.every(x=>x.point==='through'&&x.parts===21809&&x.seat==='seated'&&!x.cap&&!x.door&&!x.fixed&&x.gap===0&&
      !x.controls&&x.clock===a[0].clock&&x.v>=0&&x.v<=1.18));
 return r;
}
function nativePart(rows){
 const first=rows[0],last=rows.at(-1),n=rows.length;
 const mean=k=>round(sum(rows,k)/n);
 return {ticks:[first.tick,last.tick],steps:n,solves:sum(rows,'solves'),active:unique(rows.map(t=>t.active)),trees:sum(rows,'trees'),
    simMs:mean('sim'),simP95:round(quantile(rows.map(t=>t.sim),.95)),solveMs:mean('solve'),treeMs:mean('tree'),indexWrapperMs:mean('index'),
    queryMs:mean('query'),worldMs:mean('world'),railMs:mean('rail'),reads:sum(rows,'reads'),
    gameSeconds:[round(first.clock),round(last.clock)],peakMps:round(Math.max(...rows.map(t=>t.v)))};
}
if(kind==='native'){
 assert.equal(runs.length,4);
 outputData.scope='R8 native, simulated DOM. Timers overlap. No GPU or hardware FPS.';
 outputData.columns=['tick','simMs','solveMs','treeMs','queryMs','treeBuilds','activeForge','solverBypassTotal','metresFromSeat','speedMps','isHold','gapM','reads','gameSeconds'];
 let baseline;
 for(const [i,root] of runs.entries()){
   const arm=abba[i],r=readNative(root,arm,'brake'),a=r.samples,rows=a.slice(1644,1902),seat=a[1643],recall=a.filter(x=>x.phase==='calling'),brake=a.slice(1902);
   const first=r.firstFallback,steady=rows.slice(30,222);
   assert.equal(r.ticks,1932);assert.equal(r.end72.lockedTicks,258);assert.equal(a.filter(t=>t.lock).length,288);
   assert(seat.door&&seat.parts===21808&&seat.fixed&&seat.seat==='seated'&&!seat.cap&&r.buttons[0].delta===1);
   assert(first.tick===(arm==='A'?1645:1903)&&first.why===(arm==='A'?'new-attachment':reasons.pose));
   assert(recall.length===691&&recall.every(x=>x.active===106&&!x.fallback)&&sum(recall,'trees')===681);
   assert(rows.every(x=>x.lock&&x.phase==='outbound'&&(arm==='A'?x.active===7784&&x.fallback==='new-attachment':x.active===106&&!x.fallback&&!x.bypass)));
   assert(rows.at(-1).dist-seat.dist>4&&rows.at(-1).v>1);
   assert.equal(sum(steady,'trees'),192);assert.equal(steady.at(-1).full-rows[29].full,192);
   assert(brake.length===30&&brake.every(x=>x.lock&&x.phase==='hold'&&x.v===0&&x.dist===rows.at(-1).dist&&x.active===7784&&x.fallback));
   assert.equal(r.end72.hold,'user-stop');assert.equal(r.end72.brake,'brake');
   const physical=hash(a.map(t=>[t.tick,t.position,t.body72,t.v,t.dist,t.permitted,t.clock,t.point,t.seat,t.door,t.lock,t.cap,t.fixed,t.gap,t.ls,t.heads,t.shapes,t.parts]));
   const signature=[physical,r.state67,r.path.trace,r.path.coachTrace,r.audit67.pairHash];
   baseline??=signature;assert.deepEqual(signature,baseline);
   const buttons=r.buttons.map(b=>({action:b.name,at:b.at,handlerMs:round(b.handler),active:b.active,worldDelta:b.delta,indexes:b.trees,fallback:b.fallback}));
   outputData.runs.push({id:label[i],arm,source:r.source,driver:r.test,physical,coach:r.path.coachTrace,state:r.state67,
     ticks:r.ticks,legacy:r.end72.legacy,gateChecks:a.filter(t=>t.lock).length,seatSame:true,peakGapM:0,through:true,buttons,
     metres:round(rows.at(-1).dist-seat.dist),firstFallback:{tick:first.tick,reason:first.why},
     recall:nativePart(recall),launch:nativePart(rows.slice(0,1)),steady:nativePart(steady),brakeFirst:nativePart(brake.slice(0,1)),brake:nativePart(brake),
     steadyHeadChecks:steady.at(-1).heads-rows[29].heads,steadyShapeChecks:steady.at(-1).shapes-rows[29].shapes,
     route:r.end72.travel,queryRebuilds:r.guards.local.why,contactChecks:r.audit67.checks,penetrations:r.audit67.penetrations,
     series:a.slice(1644).map(t=>[t.tick,millis(t.sim),millis(t.solve),millis(t.tree),millis(t.query),t.trees,t.active,t.bypass,round(t.dist-seat.dist),round(t.v),+(t.phase==="hold"),t.gap,t.reads,round(t.clock)])});
 }
}
if(kind==='faults'){
 assert.equal(runs.length,faultNames.length);
 outputData.scope='Private instrumented driver. Only the proof input or an actual guarded native setter is perturbed. No fault is persisted.';
 for(const [i,name] of faultNames.entries()){
   const r=readNative(runs[i],'B',name),f=r.firstFallback,a=r.samples;
   assert.equal(r.ticks,1692);assert.equal(f.tick,1685);assert.equal(f.why,reasons[name]);
   assert(a.slice(1644,1684).every(t=>t.active===106&&!t.fallback&&!t.bypass&&t.lock));
   assert(a.slice(1684).every(t=>t.fallback===reasons[name]&&t.active===7784&&t.bypass>0&&t.lock));
   assert.equal(r.solver.bypass,8);
   outputData.runs.push({name,source:r.source,driver:r.test,fixture:['geometry','door','pose'].includes(name)?'guarded setter then restore before solve':'isolated witness fault',
      tick:f.tick,reason:f.why,activeBefore:a[1683].active,activeAfter:a[1684].active,locked:true,legacy:r.end72.legacy,
      fullSteps:r.solver.bypass,solves:r.solver.steps,gateChecks:r.end72.lockedTicks,activeAtEnd:a.at(-1).active,state:r.state67});
 }
}
function webPart(rows,prior){
 const first=rows[0],last=rows.at(-1),steps=sum(rows,'steps');
 const mean=k=>round(sum(rows,k)/steps);
 assert(rows.every(x=>x.ms>0&&x.t===x.step&&x.steps===x.solves&&x.safe));
 assert.equal(last.t-prior.t,steps);
 return {frames:rows.length,from:first.i,to:last.i,steps,solves:sum(rows,'solves'),indexes:last.full-prior.full,
    firstStep:prior.t,lastStep:last.t,active:unique(rows.map(x=>x.active)),wallMs:round(sum(rows,'ms')),fps:round(1000*rows.length/sum(rows,'ms')),
    rafP95:round(quantile(rows.map(x=>x.ms),.95)),maxFrameMs:round(Math.max(...rows.map(x=>x.ms))),
    simMs:mean('sim'),solveMs:mean('solve'),cpuMsPerFrame:round(sum(rows,'cpu')/rows.length),
    renderMsPerFrame:round(sum(rows,'render')/rows.length),reads:sum(rows,'reads'),peakMps:round(Math.max(...rows.map(x=>x.v))),
    seat:unique(rows.map(x=>x.seat)),revisions:unique(rows.map(x=>x.rev)),legs:unique(rows.map(x=>x.leg)),capsule:unique(rows.map(x=>x.capsule)),
    door:unique(rows.map(x=>x.door)),lock:unique(rows.map(x=>x.lock)),peakGapM:Math.max(...rows.map(x=>x.gap)),
    headChecks:last.heads-prior.heads,shapeChecks:last.shapes-prior.shapes,metres:round(last.dist-prior.dist)};
}
if(kind==='web'){
 assert.equal(runs.length,4);
 outputData.scope='Real offline production launcher. SwiftShader cloud, 480 x 300. No Windows, GPU or extrapolation.';
 outputData.columns=['frame','ownerStep','steps','solves','rafMs','simMs','rapierMs','cpuMs','renderMs','reads','indexTotal','active','parts',
     'routeMetres','speedMps','revision','seat','door','lock','capsule','peakGapM','brake','phase','bypassTotal','point','triangles','draws'];
 let firstTrace;
 for(const [i,root] of runs.entries()){
   const arm=abba[i],r=get(root,'run/station.json'),a=r.trace.frames,{clicks}=r.trace;
   assert.equal(r.web,arm==='A'?web69:web72);
   assert.equal(r.launcher,arm==='A'?'146eb26a0792e392f69900dc202acbcd9479891db1453f606d20ef9bfc30bdbf':'d4e764f5a3451bd9ef401a6660bc1c15f36f73ed24decb47bb51f522eacda62e');
   assert.equal(r.lane,i===2?'trip':'brake');
   assert.equal(r.protectedKeys,8);assert.deepEqual(r.errors,[]);
   assert(r.fresh&&r.start.offline&&r.start.legacy===8&&r.start.copy&&r.start.receiver&&r.start.canCall&&r.start.quality===0&&
     r.start.platform&&r.start.unselected&&r.start.ground&&r.arrive.active===106&&/SwiftShader/.test(r.start.engine));
   assert.deepEqual(r.viewport,{width:480,height:300});
   assert(a.every((x,j)=>x.t===x.step&&x.steps===x.solves&&x.safe&&x.draw>0&&x.tri>0&&x.point==='through'&&
        (!j||x.i===a[j-1].i+1&&x.t===a[j-1].t+x.steps)));
   assert(clicks.every(x=>x.trusted&&x.end>=x.begin&&x.raf>=x.end));
   const depart=clicks.find(c=>c.name==='depart'),o=a.filter(x=>x.phase==='outbound'),steady=o.slice(5,37),f=o[0];
   const anchor=a[a.indexOf(f)-1],call=a.filter(t=>t.phase==='calling');
   assert(depart.at===anchor.t&&depart.frame===f.i&&depart.parts===21808&&depart.post===21809&&depart.active===106);
   assert(f.parts===21809&&o.length>=37&&anchor.door&&anchor.fixed&&anchor.seat==='seated'&&!anchor.capsule);
   assert(a.filter(x=>['outbound','inbound','east'].includes(x.phase)).every(x=>x.parts===21809&&x.lock&&!x.door&&!x.fixed&&
     x.seat==='seated'&&x.rev===anchor.rev&&!x.gap&&!x.queued&&!x.capsule&&x.v>=0&&x.v<=1.18&&
     (arm==='A'?x.active===7784&&x.fallback==='new-attachment':x.active===106&&!x.fallback&&!x.bypass&&x.r72.seals===1)));
   assert(call.every(x=>!x.fallback&&x.active===106&&!x.door&&x.deck));
   const route=hash(o.slice(0,37).map(x=>[x.dist,x.v,x.seat,x.capsule,x.rev,x.lock,x.leg,x.heads,x.shapes,x.parts]));
   firstTrace??=route;assert.equal(route,firstTrace);
   const buttons=clicks.map(x=>({name:x.name,start:x.at,next:x.next,handlerMs:millis(x.end-x.begin),clickToRafMs:millis(x.raf-x.time),
     clickEndToRafMs:millis(x.raf-x.end),before:x.active,after:x.after,partsDelta:x.post-x.parts,treeDelta:x.tree-x.full,reason:x.reason,trusted:x.trusted}));
   const controls={};
   if(r.lane==='brake'){
     const held=a.filter(x=>x.phase==='hold'),prior=a[a.indexOf(held[0])-1];
     assert(held.length>=6&&held.every(x=>x.seat==='seated'&&x.lock&&!x.door&&x.hold==='user-stop'&&x.active===7784&&!x.v&&
         x.fallback===(arm==='A'?'new-attachment':reasons.pose)&&x.dist===prior.dist&&x.rev===anchor.rev));
     assert(prior.dist-anchor.dist>3&&prior.v>1);
     controls.brake={...webPart(held,prior),reason:held[0].fallback,hold:held[0].hold,distanceBefore:round(prior.dist-anchor.dist)};
   }else{
     const east=a.filter(x=>x.phase==='east'),back=a.filter(x=>x.phase==='inbound'),home=a.find(x=>x.leg===3),exit=a.at(-1);
     assert(east.every(x=>!x.v&&x.lock&&!x.door&&x.brake==='brake')&&east.length>0&&back.length>0);
     assert(home.phase==='docked'&&home.door&&!home.lock&&home.fixed&&!home.v&&home.brake==='brake'&&home.seat==='seated');
     assert(home.fallback==='trip72-transition'&&home.active===7784&&home.parts===21808&&a.slice(0,a.indexOf(home)).every(x=>!x.fallback));
     assert(exit.parts===21793&&!exit.door&&!exit.lock&&exit.seat==='walk'&&exit.ground&&exit.deck&&exit.capsule&&exit.active===7784);
     assert(r.rows.some(x=>x.label==='plate-refused'&&x.door)&&r.rows.some(x=>x.label==='inside-refused'&&x.door));
     assert(Math.abs(east[0].dist-anchor.dist-18.73928984933547)<1e-9&&Math.abs(home.dist-east[0].dist-18.73928984933547)<1e-9);
     controls.roundTrip={outM:round(east[0].dist-anchor.dist),backM:round(home.dist-east[0].dist),eastFrames:east.length,
       eastStoppedLocked:true,backFrames:back.length,firstDockedStep:home.t,firstDockedFrame:home.i,
       totalHeadChecks:exit.heads,totalShapeChecks:exit.shapes,homePartCount:home.parts,seatAtHome:home.seat,
       fullAfterHome:exit.bypass,exitSeat:exit.seat,exitCapsule:exit.capsule,exitGround:exit.ground,exitDeck:exit.deck,exitDoor:exit.door,
       firstFullAfterHomeMs:millis(a[a.indexOf(home)+1].sim),firstFullAfterHomeSolveMs:millis(a[a.indexOf(home)+1].solve),
       releaseReason:home.fallback,solverBypassAtHome:home.bypass,releaseGuard:home.r72,actualUnseal:true,
       refusedTwice:true,safeExit:exit.ground&&exit.deck&&exit.capsule&&!exit.door,endParts:exit.parts,
       movement:r.moves.map(({target,steps,residualMm,displacementMm,ground})=>({target,steps,residualMm,displacementMm,ground}))};
   }
   const data={id:label[i],arm,lane:r.lane,web:r.web,launcher:r.launcher,quality:r.start.quality,engine:r.start.engine,browser:r.browser,
      startFreshOffline:true,viewport:r.viewport,assets:r.assets,originalKeys:r.protectedKeys,errors:r.errors.length,buttons,
      frames:a.length,steps:sum(a,'steps'),solves:sum(a,'solves'),route37SHA256:route,arrival:r.arrive,
      recall:webPart(call.slice(5,-5),call[4]),launch:{serial:f.i,tick:f.t,simMs:millis(f.sim),solveMs:millis(f.solve),cpuMs:millis(f.cpu),
        steps:f.steps,active:f.active,reason:f.fallback,parts:f.parts,indexesAfterClick:f.full-depart.tree,rev:f.rev,seat:f.seat,lock:f.lock},
      steady:webPart(steady,o[4]),...controls,
      series:o.slice(0,37).map(t=>[t.i,t.t,t.steps,t.solves,millis(t.ms),millis(t.sim),millis(t.solve),millis(t.cpu),millis(t.render),
        t.reads,t.full,t.active,t.parts,round(t.dist-anchor.dist),round(t.v),t.rev,t.seat,+t.door,+t.lock,+t.capsule,t.gap,t.brake,t.phase,t.bypass,t.point,t.tri,t.draw])};
   assert.equal(data.steady.steps,192);assert.equal(data.steady.indexes,192);
   outputData.runs.push(data);
 }
}
if(kind==='history'){
 assert.equal(runs.length,8);
 outputData.scope='Three source attempts, no additional candidate. Earlier screening timings are separate from the final build.';
 const expected=['2bc5eaac14eeb043e8f2bb5e6c9f4670f6e0bb6f54f23fe1cb5f8860e24eb37e','80403fddeaa9a415b017692d6628af3eda08f7c841adf2048e58cf91226b2878',src72];
 let signature;
 for(const [i,root] of runs.slice(0,3).entries()){
   const r=get(root),f=r.firstFallback;
   assert.equal(r.state,'PASS_RIDE');assert.equal(r.source,expected[i]);assert.equal(r.ticks,4181);
   assert.equal(f.tick,i===0?2002:3847);assert.equal(r.end72.legacy,8);
   signature??=r.path.coachTrace;assert.equal(signature,r.path.coachTrace);
   outputData.runs.push({id:'R'+(i+1),source:r.source,driver:r.test,ticks:r.ticks,route:signature,
     firstFallback:{reason:f.why,tick:f.tick,active:f.active,phase:f.phase},activeBefore:r.samples[f.tick-2].active,
     travelledM:round(r.end72.metres.outbound+r.end72.metres.inbound),lockedChecks:r.end72.lockedTicks,
     noRescueWarp:r.path.noRescueWarp,penetrations:r.audit67.penetrations,walkOff:r.end72.deck&&!r.end72.door&&!r.end72.lock,
     keysPreserved:r.end72.legacy});
 }
 outputData.screenNative=runs.slice(3,7).map((p,i)=>{
   const r=get(p),rows=r.samples.slice(1674,1866);
   assert.equal(r.source,abba[i]==='A'?src69:expected[1]);assert.equal(r.end72.legacy,8);assert.equal(rows.length,192);
   return {arm:abba[i],source:r.source,driver:r.test,state:r.state67,gate:r.samples[1644].active,firstSolveMs:millis(r.samples[1644].solve),steady:nativePart(rows)};
 });
 const r=get(runs[7],'run/station.json'),o=r.trace.frames.filter(x=>x.phase==='outbound'),c=r.trace.clicks.find(x=>x.name==='depart');
 assert.equal(r.web,'ddc02f1785f700a31cee186c27e6423a6b2737a72addfd1c708df58d721ecc73');assert.equal(r.protectedKeys,8);
 outputData.webR2={web:r.web,active:c.after,firstSolveMs:millis(o[0].solve),clickToRafMs:millis(c.raf-c.time),steady:webPart(o.slice(5,37),o[4])};
}
assert(outputData.runs.length&&['native','web','faults','history'].includes(kind));
write(output,JSON.stringify(outputData)+'\n',{flag:'wx'});
console.log('Verified observations (HOLD)',kind,outputData.runs.map(r=>[r.id??r.name,r.metres,r.steady?.simMs,r.steady?.solveMs,r.steady?.fps]));
