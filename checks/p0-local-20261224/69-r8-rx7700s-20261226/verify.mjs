// Rebuild the report using only the exported numeric logs. No private seeds, profiles or assets required.
import {readFileSync as read} from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const round=x=>+x.toFixed(3), digest=s=>createHash('sha256').update(s).digest('hex');
const map=(names,values)=>Object.fromEntries(names.map((k,i)=>[k,values[i]]));
const sum=(a,k)=>a.reduce((n,v)=>n+v[k],0);
const unique=(a,k)=>[...new Set(a.map(r=>r[k]))];
const range=(a,k)=>[Math.min(...a.map(r=>r[k])),Math.max(...a.map(r=>r[k]))];
export function decode(d){
 const states=d.states.map(a=>map(d.fields,a));
 return d.frames.map(a=>{assert.equal(a.length,d.headers.length);const r=map(d.headers,a);return {...states[r.state],...r}});
}
function metrics(rows,before){
 assert(rows.length>0);
 const n=rows.length,first=rows[0],last=rows.at(-1);
 const p=k=>{const a=rows.map(r=>r[k]).sort((a,b)=>a-b);return [round(sum(rows,k)/n),a[Math.ceil(n*.5)-1],a[Math.ceil(n*.95)-1],a[n-1]]};
 const ms=sum(rows,'raf'),steps=sum(rows,'steps'),indexes=sum(rows,'queryStepCalls')+sum(rows,'queryOtherCalls');
 const m={from:first.serial,to:last.serial,n,ms:round(ms),fps:round(n*1000/ms),raf:p('raf'),long50:rows.filter(r=>r.raf>50).length,long100:rows.filter(r=>r.raf>100).length,
  steps,solves:sum(rows,'solverCalls'),indexes,delta:last.fullIndexes-before.fullIndexes,reads:sum(rows,'reads'),
  active:range(rows,'active'),parts:range(rows,'parts'),draw:range(rows,'draw'),tri:range(rows,'tri'),programs:range(rows,'programs'),
  sim:p('sim'),rapier:p('rapier'),solver:p('solver'),cpu:p('frame'),render:p('render'),
  simPerStep:steps?round(sum(rows,'sim')/steps):null,rapierPerStep:steps?round(sum(rows,'rapier')/steps):null};
 assert(m.delta>=indexes&&steps===m.solves&&last.step-before.step===steps);
 return m;
}
export function check(d){
 const {config:c,clicks,stages,moves,milestones,keyboard}=d,rows=decode(d);
 const pre=d.status==='preliminary',depart=c.variant==='depart',is69=c.version===69;
 assert((pre?c.tag==='q1-a1':d.status==='completed')&&[65,69].includes(c.version));
 assert.equal(c.web,is69?'809381dba46ef1643a5ef86352706da4e96d5b29323122f6156e4eb4979e592a':'d310977ee054925ca7608f2a5bbb91c2ad0ceac30c3ae60be991dc331221b406');
 assert.equal(c.launcherSHA,is69?'146eb26a0792e392f69900dc202acbcd9479891db1453f606d20ef9bfc30bdbf':'78b9ad4ab19c476942c7f3f77e6e0d4daf6fa5ff7978bb62a35db7ace4f185be');
 assert(c.powerStart==='Online'&&c.powerEnd==='Online'&&c.fixtureMatch&&c.fresh&&c.browser==='159.0.4402.78'&&!c.errorCount);
 assert.equal(c.entry,'https://appassets.androidplatform.net/index.html');
 assert(c.pre.canCall&&c.pre.platform&&c.pre.receiver&&c.pre.unselected&&c.pre.ground&&c.pre.active===106);
 for(const p of (pre?[c.pre]:[c.pre,c.post])){
   assert(/RX 7700S .*D3D11/.test(p.engine)&&p.visible&&p.context&&p.offline&&p.khr&&p.dpr===1&&p.quality===c.quality);
   assert.deepEqual(p.size,[1280,720]);assert.deepEqual(p.viewport,p.size);
   assert(!p.adaptive&&!p.flow&&!p.shake&&!p.blur&&p.sun===10.35&&p.weather===0&&p.legacy===8&&p.copy);
   assert(p.owners===3&&p.native&&p.pins&&p.parts===52211&&p.regions===10&&p.bones===65&&p.clips===28&&p.total===7784&&p.vehicles===5&&p.lifts===2);
 }
 const at=n=>{const r=rows[n-rows[0].serial];assert(r&&r.serial===n,'frame '+n);return r};
 const mark=Object.fromEntries(milestones.map(([k,i])=>[k,at(i)])),events=Object.fromEntries(clicks.map(r=>[r.label,r]));
 const expected=['passenger','deploy',...(pre?[]:['inside-refused','sit',...(depart?['depart']:['stand','plate-refused','retract'])])];
 assert.deepEqual(clicks.map(r=>r.label),expected);
 const t={};
 for(const e of clicks){
   const r=at(e.nextSerial);
   assert(e.downTrusted&&e.clickTrusted&&e.clickEnd>=e.clickStart&&e.nextRAF>=e.clickEnd&&e.followingRAF>=e.nextRAF&&e.enabledAt>=e.nextRAF);
   assert(e.nextSerial===e.initialSerial+1&&e.nextSteps===r.steps&&e.nextActive===r.active&&e.nextStep===r.step);
   for(const [x,y] of [['nextSim','sim'],['nextRapier','rapier'],['nextCPU','frame'],['nextRender','render']])assert.equal(round(e[x]),r[y]);
   t[e.label]={downRAF:e.nextRAF,clickRAF:round(e.nextRAF-e.clickEvent),handlerRAF:round(e.nextRAF-e.clickStart),
     wait:round(e.clickStart-e.clickEvent),handler:round(e.clickEnd-e.clickStart),downReady:e.enabledAt,clickReady:round(e.enabledAt-e.clickEvent),
     following:e.followingRAF,frame:r.serial,firstSteps:r.steps,firstSim:r.sim,firstRapier:r.rapier,firstSolver:r.solver,
     firstCPU:r.frame,firstRender:r.render,firstActive:r.active,handlerIndex:e.afterHandlerTree-e.initialTree,
     frameIndex:r.fullIndexes-e.afterHandlerTree,handlerAndSim:round(e.clickEnd-e.clickStart+r.sim)};
 }
 const firstDoor=events.deploy.nextSerial,lastDoor=depart?events.depart.nextSerial:pre?Infinity:events.retract.nextSerial;
 let outside=0;
 for(const [i,r] of rows.entries()){
   assert(r.raf>0&&r.frame>0&&r.draw>0&&r.tri>0&&r.mineEpoch===0&&r.pins&&r.bodies===1414&&r.solverCalls===r.steps);
   if(i){
     const prior=rows[i-1];
     assert.equal(r.serial,prior.serial+1);assert.equal(r.step-prior.step,r.steps);
     const gap=r.fullIndexes-prior.fullIndexes-r.queryStepCalls-r.queryOtherCalls;
     assert(gap>=0);outside+=gap;
   }
   if(!pre){
     assert(r.pinned&&!r.hold&&r.vehicles===5&&r.lifts===2&&!r.donor&&!r.authority);
     if(r.phase!=='unselected')assert(r.identity&&r.receiver);
     if(!r.reason)assert.equal(r.bypass,0);
   }
   if(r.phase==='docked')assert(r.zone==='platform'&&r.brake==='brake'&&r.speed===0);
   if(r.serial>=firstDoor&&r.serial<lastDoor)assert(r.door&&r.fixedBody&&r.phase==='docked');
   if(r.serial<firstDoor)assert(r.active===106&&!r.reason&&!r.door);
   if(r.serial>=firstDoor&&!is69)assert(r.active===7784&&r.reason==='dock55-owner');
   if(is69&&(!depart||r.serial<lastDoor))assert(r.active===106&&!r.reason);
   if(depart&&r.serial>=lastDoor)assert(r.active===7784&&r.reason==='new-attachment'&&r.lock&&r.seat==='seated'&&!r.capsule);
 }
 const call=events.passenger,arrival=at(call.enabledSerial);
 assert(at(call.nextSerial).phase==='calling'&&arrival.phase==='docked'&&arrival.legs===1&&arrival.permitted===691&&
   mark.arrived.parts===21793&&mark.opened.parts===21808&&mark.opened.door&&mark.opened.fixedBody);
 if(!pre){
   assert(mark.aisle.cabin&&mark.aisle.parts===21817&&mark['inside-refused'].blocked===1&&mark['inside-refused'].door);
   assert(mark.window.cabin&&mark.seated.seat==='seated'&&!mark.seated.capsule&&!mark['seated-guard'].queue);
   assert.deepEqual(moves.map(x=>x.target),depart?['aisle','window']:['aisle','window','doorway','plate','safe']);
   assert(moves.every(m=>m.residualMm<135&&m.displacementMm>150&&m.ground));
   assert.deepEqual(keyboard.filter(x=>x[0]==='keydown'&&['KeyQ','KeyR','Space'].includes(x[1])).map(x=>x[1]),['KeyQ','KeyR','Space']);
   if(!depart){
     assert(mark.stood.cabin&&mark.stood.ground&&mark.stood.capsule&&mark.stood.seat==='walk');
     assert(mark.plate.deck&&!mark.plate.cabin&&mark['plate-refused'].door&&mark['plate-refused'].blocked===2);
     assert(mark.safe.deck&&!mark.safe.cabin&&!mark.retracted.door&&!mark.retracted.fixedBody&&mark.retracted.parts===21793);
     if(is69)assert(mark.retracted.rebinds===2&&mark.retracted.opens===1&&mark.retracted.closes===1&&mark.retracted.refusals===2&&mark.retracted.coachCount===1);
   }
 }
 const cuts={...stages,calling:[call.nextSerial,call.enabledSerial],opening:[firstDoor,stages.open?.[0]-1||rows.at(-1).serial]};
 if(!pre){
   cuts.board=[stages.open[1]+1,mark.seated.serial];cuts.atDoor=[firstDoor,depart?lastDoor-1:lastDoor];
   if(!depart)cuts.leave=[stages.seated[1]+1,lastDoor];
   for(const name of ['open','seated']){
     const [a,b]=cuts[name];
     if(!depart)assert.equal(b-a+1,96);
     for(let j=a;j<=b;j++){const r=at(j);assert(r.door&&r.fixedBody&&(name==='open'?r.deck&&r.seat==='walk'&&r.ground:r.seat==='seated'&&!r.capsule))}
   }
 }
 const windows=Object.fromEntries(Object.entries(cuts).map(([k,[a,b]])=>[k,metrics(rows.filter(r=>r.serial>=a&&r.serial<=b),at(a-1))]));
 const trip=rows.filter(r=>r.serial>=call.nextSerial&&r.serial<=call.enabledSerial);
 const peak=Math.max(...trip.map(r=>r.speed));assert(peak>0&&peak<=2.400001);
 const [a,b]=[c.start.cpu,c.end.cpu],hostLoad=round(100*(1-(b[0]-a[0])/(b[1]-a[1])));
 return {tag:c.tag,version:c.version,quality:c.quality,variant:c.variant,status:d.status,hostLoad,
   totalFrames:rows.length,totalSteps:sum(rows,'steps'),totalSolve:sum(rows,'solverCalls'),outside,peak,
   dispatch:keyboard.length,clicks:t,windows};
}
if(process.argv.length>2){
 for(const filename of process.argv.slice(2)){
   const s=read(filename),r=check(JSON.parse(s));
   console.log(JSON.stringify({sha256:digest(s),...r}));
 }
}
