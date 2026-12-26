// Prepare the original RX 7700S harness without touching a browser, save or host setting.
// Inputs are the two audited checks directories. Supply unpacked launchers and fixture separately.
import assert from 'node:assert/strict';
import {readFileSync as read,writeFileSync as write,mkdirSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
process.umask(0o077);
const args=process.argv.slice(2);
assert(args.length===3,'node windows.mjs CHECKS69 RX69 NEW');
const [ref,rx,out]=args.map(p=>resolve(p));
const sha=b=>createHash('sha256').update(b).digest('hex');
const files={
  "pair.mjs": "79335d887596d70a979b20222f21957991e80cb06b44101dd04e36a672d80298",
  "monitor.mjs": "4a179f667bd6a495d8228fb8ac5655ba9dfec4ad6e0b7e1d6f3c407b7268318b",
  "adapt.mjs": "a24efb03b63919ed7d463136ccf55ab663913a171496f2ebfa50cb4a76e98644",
  "station.mjs": "4fcd2a27d98a71e8ffaaec7f3cb3a7fccaaab4b77db3ae53175bf35611f019cb",
  "ride.mjs": "f45e7a423a77b80f510ddfd0778f10358f88e3312d762c13449bdb516756fa74"
};
function load(name){
 const b=read(join(['station.mjs','ride.mjs'].includes(name)?ref:rx,name));
 assert.equal(sha(b),files[name],name);
 return b.toString();
}
let src=load('pair.mjs'),probe=load('monitor.mjs');
function sub(s,x,y){assert.equal(s.split(x).length,2,x);return s.replace(x,()=>y)}
const edit=(x,y)=>src=sub(src,x,y),watch=(x,y)=>probe=sub(probe,x,y);
edit('BASE65 PRIVATE_INPUT 65|69 1|2 TAG [depart]','BASE65 PRIVATE_INPUT 69|72 1|2 TAG [brake|round|depart|station]');
edit("variant='station'","variant='brake'");
edit("['65','69']","['69','72']");
edit("['station','depart']","['station','depart','brake','round']");
edit("v==='65'?base:process.cwd()","process.cwd()");
edit("proof=JSON.parse(read('package-proof.json'))","proof={build:'bde0e6f569601be6164cf39578c14a5366b01a53299fc12ac4786003ea210332',launcherSHA:'d4e764f5a3451bd9ef401a6660bc1c15f36f73ed24decb47bb51f522eacda62e'}");
edit("v==='65'?'78b9ad4ab19c476942c7f3f77e6e0d4daf6fa5ff7978bb62a35db7ace4f185be'","v==='69'?'146eb26a0792e392f69900dc202acbcd9479891db1453f606d20ef9bfc30bdbf'");
edit("v==='65'?'d310977ee054925ca7608f2a5bbb91c2ad0ceac30c3ae60be991dc331221b406'","v==='69'?'809381dba46ef1643a5ef86352706da4e96d5b29323122f6156e4eb4979e592a'");
edit("wait==='docked'?1250:120","['docked','east'].includes(wait)?1600:120");
edit("const depart=variant==='depart';","const depart=variant!=='station';assert(variant!=='round'||v==='72');");
edit("await section('outbound',32,0);await mark('short-trip');assert(moving.lock&&moving.seat==='seated');\n }else{",`
   await section('outbound',32,0);
   const short=await mark('short-trip');
   for(const f of [moving,short]){
     assert(f.lock&&!f.door&&!f.fixedBody&&f.seat==='seated'&&!f.capsule&&f.parts===opened.parts+1&&f.point==='through');
     assert(v==='69'?f.reason==='new-attachment'&&f.active===7784:!f.reason&&f.active<7784&&f.guard72?.seals===1);
   }
   assert(short.s>moving.s&&short.s-arrived.s>.1&&short.speed>0&&short.speed<=1.18);
   if(variant==='brake'){
     await press('stop');const stop=await mark('stopped','hold');
     assert(stop.lock&&!stop.door&&!stop.speed&&stop.seat==='seated'&&stop.stop==='user-stop'&&stop.active===7784);
     await section('hold',6,0);const after=await mark('stopped-again','hold');
     assert(after.s===stop.s&&after.lock&&!after.door&&after.stop==='user-stop');
   }
   if(variant==='round'){
     const east=await mark('east','east');assert(!east.speed&&east.lock&&!east.door&&east.zone==='surface'&&!east.reason);
     await press('return');const home=await mark('home','docked');
     assert(!home.speed&&!home.lock&&home.door&&home.fixedBody&&!home.reason&&home.guard72.releases===1&&home.zone==='platform');
   }
 }
 if(!depart||variant==='round'){`);
edit('if(trace)output(\'trace\',trace);',`if(trace){
    output('trace',trace);
    if(data.completed){
     assert(!trace.limit&&trace.events.every(e=>e.downTrusted&&e.clickTrusted&&e.nextRAF>=e.clickEnd));
     assert(trace.samples.every((x,i,a)=>x.pinned&&x.steps===x.solverCalls&&(!i||x.serial===a[i-1].serial+1&&x.step-a[i-1].step===x.steps)));
     for(const x of trace.samples.filter(x=>['outbound','east','inbound'].includes(x.phase))){
      assert(x.lock&&!x.door&&!x.fixedBody&&!x.capsule&&x.seat==='seated'&&x.peakGap<.001&&x.point==='through');
      assert(v==='69'?x.active===7784&&x.reason==='new-attachment':x.active<7784&&!x.reason&&!x.bypass);
     }
    }
   }`);
watch("tick:q?.tick,peakGap:q?.peakGap", "tick:q?.tick,s:q?.s,point:q?.point,rev:q?.seat.revision,stop:q?.hold,guard72:c.__p0Trip72?.(),heads:q?.travel.headChecks,shapes:q?.travel.shapeChecks,peakGap:q?.peakGap");
watch("(!q||(!q.hold&&q.same","(!q||((!q.hold||q.phase==='hold'&&q.hold==='user-stop'&&q.lock&&!q.door&&!q.v&&q.seat.phase==='seated')&&q.same");
watch("name==='depart'?q?.phase==='outbound'&&q.lock:", "name==='depart'?q?.phase==='outbound'&&q.lock:name==='stop'?q?.phase==='hold'&&!q.v&&q.lock:name==='return'?q?.phase==='inbound'&&q.lock:");
watch('t.clickStart=rel(performance.now());','t.beforeParts=c.c03ReadOnly.colliders;t.clickStart=rel(performance.now());');
watch('t.clickEnd=rel(performance.now());','t.clickEnd=rel(performance.now());t.afterParts=c.c03ReadOnly.colliders;');
mkdirSync(out);
for(const [name,data] of [['pair.mjs',src],['monitor.mjs',probe],...['station.mjs','ride.mjs','adapt.mjs'].map(k=>[k,load(k)])]){
 write(join(out,name),data,{flag:'wx'});
}
execFileSync(process.execPath,['adapt.mjs'],{cwd:out});
for(const k of ['pair.mjs','monitor.mjs','adapter.local.mjs']){
 execFileSync(process.execPath,['--check',k],{cwd:out});
 console.log(k,sha(read(join(out,k))));
}
console.log('Prepared only. Run pair.mjs separately on the approved Windows host.');
