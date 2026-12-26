// Reuse the pinned real-entry harness and the reached station V2 from a private native walk.
// Assemble a test driver in a fresh directory. Nothing is injected into the Web bundle.
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdirSync,writeFileSync,copyFileSync,existsSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {here,sub,sha,text,json} from './inputs.mjs';
process.umask(0o077);
assert.equal(process.argv.length,4,'node touch-web.mjs UNION NEW_PRIVATE_DIRECTORY');
const [work,out]=process.argv.slice(2).map(x=>resolve(x));
const base=text(join(here,'web.mjs')),joint=json(join(work,'source.json'));
assert.equal(sha(base),'dee43e7c5d7f087309f3b3a0818ae319c0d27860eba976ce3092415218076904');
assert.equal(joint.panel,'m02-coach-panel');assert.equal(joint.commit,'3ad40a218a1bf1841aa4b461dd1887a3fc82de2e');
const survey=json(join(work,'survey','receipt.json')),deck=json(join(work,'brake','receipt.json'));
assert(deck.state==='PASS_BRAKE'&&deck.approachSource===survey.fixture);
assert(deck.events.find(e=>e.s==='choose').walkedM>12&&deck.source===joint.modes.coach.sha256);
const segment=(a,b)=>{
 const x=base.indexOf(a),y=base.indexOf(b,x+1);assert(x>=0&&y>x,a);return base.slice(x,y);
};
let script=segment('import assert',' const initial=await boot();');
const change=(a,b,n=1)=>{script=sub(script,a,b,n)};
change('["blank","sample","ride","brake"]','["touch"]');
change('join(work,"survey",','join(work,"brake",',2);
change('survey.state,"PASS_SURVEY"','survey.state,"PASS_BRAKE"');
change('width:880,height:480','width:960,height:540');
change('deviceScaleFactor:.35','deviceScaleFactor:.5');
change('record.viewport=[880,480,.35]','record.viewport=[960,540,.5]');
change('["pointerdown","click","keydown","keyup"]','["pointerdown","pointerup","pointercancel","click","keydown","keyup"]');
script='import {makeProbes} from "./touch-actions.mjs";\n'+script;
script+=`
 record.layoutDriver=hash(readFileSync(new URL('./touch-actions.mjs',import.meta.url)));
 const initial=await boot();inspect(initial);
 const station=initial.yard.originalStation,playerId='m02.ridge-tide.exchange.car.passenger';
 const reached=survey.events.find(e=>e.s==='choose');
 assert(initial.yard.grounded&&!initial.q&&!initial.hidden&&!initial.busy&&initial.ground);
 assert(horizontal(initial.player,reached.position)<.08);
 assert.equal(initial.yard.passenger.id,playerId);
 assert.equal(initial.p0.active,106);assert(!initial.p0.fallback);
 const sw=await page.evaluate(async()=>({controlled:!!navigator.serviceWorker?.controller,
  registered:(await navigator.serviceWorker?.getRegistrations())?.length??0}));
 assert(!sw.controlled&&!sw.registered);
 mark('station-replay',{source:'synthetic V2 from reached normal deck',fromTick:reached.tick,steps:initial.p0.steps,
   offsetM:horizontal(initial.player,reached.position),owners:initial.p0,sw,stock:initial.trains,forge:initial.forge});
 const original=await save('initial-copy');
 const {route}=survey,{anchor:foot,outer}=route;
 assert.deepEqual(route.origin,station);
 assert(Math.abs(original.yaw-route.yaw)<.001);
 const {grid,press,choice,finish}=makeProbes({page,cdp,record,mark,state,wait,inspect});
 await choice(960);
 const narrow=await choice(640);
 await press(narrow,'passenger','left','activate','choice-640');
`;
script+=segment('   const base=await wait("coach selected"','   if(mode==="brake")');
script+=`
 const small=await grid('calling',640);
 await press(small,'stop','right','cancel','calling-640');
 const large=await grid('calling',960);
 const before=await state();inspect(before);
 assert(before.q.phase==='calling'&&before.q.v>0&&before.q.s<18.739);
 await press(large,'stop','left','activate','calling-960');
 const halted=await wait('real stop',a=>a.q.phase==='hold'&&a.q.v===0,240000,'user-stop');
 assert(halted.q.hold==='user-stop'&&halted.q.legs===0&&halted.q.same&&halted.q.deck&&!halted.q.door);
 assert(halted.q.receiver&&!halted.q.donor&&halted.q.shaft===null&&halted.q.travel.lastFault==='unlocked');
 for(const width of [960,640]){
   const keys=await grid('hold',width);
   await press(keys,'restart',width===640?'top':'bottom','cancel','hold-'+width);
 }
 const final=await wait('stop remains fixed',a=>a.q.tick>=halted.q.tick+24,240000,'user-stop');
 assert.deepEqual(final.q.body,halted.q.body);assert.deepEqual(final.q.mine,base.q.mine);
 assert.deepEqual(final.q.handles,base.q.handles);assert.deepEqual(final.trains,initial.trains);
 const summary=await page.evaluate(()=>{
   const a=window.coachSamples,s=a[0],e=a.at(-1),inputs=window.coachInputs;
   const hit=inputs.find(i=>i.kind==='click'&&i.control==='stop');
   const b=a.find(q=>q.tick===hit.tick),n=a.find(q=>q.tick===hit.tick+1);
   return {from:s.tick,to:e.tick,observed:a.length,emptyM:e.s,legs:e.legs,allTrusted:inputs.every(i=>i.trusted),
     before:b.v,after:n.v,stopped:n.hold,grantRefused:n.travel.lastFault,advanceM:n.s-b.s,heldSteps:e.tick-n.tick,
     down:inputs.filter(i=>i.kind==='pointerdown').length,clicks:inputs.filter(i=>i.kind==='click').map(i=>i.control),
     sealed:a.every(q=>q.same&&!q.donor&&q.receiver&&q.shaft===null&&!q.door&&!q.fixed&&q.seat.capsule&&q.deck)};
 });
 mark('joint-summary',summary);
 assert(summary.observed===summary.to-summary.from+1&&summary.allTrusted&&summary.sealed&&summary.legs===0);
 assert(summary.stopped==='user-stop'&&summary.before>0&&summary.after===0&&summary.heldSteps>=24);
 assert.deepEqual(summary.clicks,['passenger','stop']);
 await save('stopped-copy');assert.deepEqual(record.errors,[]);finish();
`;
script+=base.slice(base.indexOf(' const loaded=[...seen]'));
assert(script.includes('PASS_R8_P55_WEB_')&&!script.includes('await walk(1,-4.1'));
assert(!existsSync(out));mkdirSync(out,{mode:0o700});
for(const f of ['inputs.mjs','touch-actions.mjs'])copyFileSync(join(here,f),join(out,f));
const driver=join(out,'touch-runtime.mjs');
writeFileSync(driver,script,{mode:0o600,flag:'wx'});
const run=spawnSync(process.execPath,[driver,'touch',work,join(out,'result')],{stdio:'inherit'});
assert.equal(run.status,0,run.signal??'joint Web probe');
