// Reuse the private 48 ride harness, ending at the first service choice. No train motion.
import assert from 'node:assert/strict';
import {readFileSync as read,writeFileSync as write,readdirSync,statSync,mkdirSync,symlinkSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
process.umask(0o077);
const sha=b=>createHash('sha256').update(b).digest('hex');
const [root,r8,rec,seed,out]=process.argv.slice(2,7).map(s=>resolve(s));
const cached=process.argv[7]==='--from-existing';
assert(out&&process.argv.length===(cached?8:7),'ramp.mjs SUBJECT R8_WORK REC SEED OUT [--from-existing]');
const prior=join(r8,'path2'),web=join(r8,'web-coach');
const checked=(file,pin)=>{
  const b=read(file);assert.equal(sha(b),pin,file);return b.toString();
};
const digest=dir=>{
  const files=readdirSync(dir,{recursive:true}).sort().filter(k=>statSync(join(dir,k)).isFile());
  return sha(JSON.stringify(files.map(k=>[k.replaceAll('\\','/'),sha(read(join(dir,k)))])));
};
const src=digest(join(root,'src')),studio=digest(join(root,'studio'));
assert.equal(src,'5fa9c79858cffc0b02abcb9868efe9050013457f46e14a044f796bc479dfdcc6');
assert.equal(studio,'6c52adeab8c404b214322edd5d0182cdde99511c3a96f9e03c815f07cb3186de');
const base=checked(join(prior,'yard.mjs'),'1eb55834336e621bc181d5dce62794aa216981a98de5a04a57becbadb4f43879');
const host=checked(join(prior,'host.ts'),'ec3698a99b01d1c6524917e3342c70f653506d7b13c0cc9814f253b4599770ef');
const input=join(prior,'input.json');
checked(input,'490c5db22ec7ac2588ca9def9423b325d71fcd6d05c278e2fe74b3f579d719a6');
assert.equal(sha(base+host),'dd2c19e5851b8579d8c480c14e96d41960bae32453715c402aec6d3ca1ce8377');
const start=base.indexOf('    const mineStart=status().mine;'),end=base.lastIndexOf('} catch (e) {');
assert(start>0&&end>start);
const head=base.slice(0,start),tail=base.slice(end);
if(!cached)mkdirSync(out);
const runs=[];
for(const flag of ['0','1']){
 const dir=join(out,flag);if(!cached)mkdirSync(dir);
 let code=head+finish()+'\n'+tail;
 function sub(a,b){assert.equal(code.split(a).length,2,a);code=code.replace(a,()=>b)}
 sub('const flags = {','const flags = { PRIVATE_M02_WALK_CLIMB:"'+flag+'",');
 sub('  observe=()=>{',observe());
 sub('source:"02212c45830a701d04b14f91fe687ff3c17fef7a50afb5f34ec97ecef1093c29",','src:"'+src+'",flag:"'+flag+'",');
 sub('R8 P0-55 + M02-48, native three services, settlement and original controls; simulated DOM.',
   'R8 P0-55 + M02-48 + C03 owner + panel/46, native ramp only. Simulated DOM.');
 if(!cached){
 write(join(dir,'host.ts'),host,{flag:'wx'});
 write(join(dir,'yard.mjs'),code,{flag:'wx'});
 symlinkSync(input,join(dir,'input.json'));
 const env={...Object.fromEntries(Object.entries(process.env).filter(([k])=>!/^(VITE_|WS_|NODE_ENV$)/.test(k))),GOMAXPROCS:'2'};
 const p=spawnSync(process.execPath,[join(dir,'yard.mjs'),root,web,join(rec,'field-habitat-v1/districts.json'),join(rec,'flora.json'),seed],
    {env,cwd:dir,encoding:'utf8',stdio:['ignore','pipe',2],timeout:600000,maxBuffer:800000});
 const line=p.stdout?.split('\n').find(s=>s.startsWith('C03_REPORT '));
 assert(line,p.error?.message??'no native report');
 const r=JSON.parse(line.slice(11));write(join(dir,'raw.json'),JSON.stringify(r,null,2)+'\n',{flag:'wx'});
 assert.equal(p.status,0,r.error);
 }
 const r=JSON.parse(read(join(dir,'raw.json')));
 assert.equal(r.state,'PASS_RAMP');assert.equal(r.flag,flag);assert.equal(r.src,src);
 assert.equal(r.test,sha(code+host));assert.equal(read(join(dir,'yard.mjs'),'utf8'),code);
 assert.equal(read(join(dir,'host.ts'),'utf8'),host);
 assert.equal(sha(read(join(dir,'input.json'))),sha(read(input)));
 assert.deepEqual(r.bootstrap.buffers,[true,true]);
 assert(r.bootstrap.restored&&!r.bootstrap.publicRoute&&r.settlement);
 assert.equal(r.bootstrap.vehicles,5);assert.equal(r.bootstrap.lifts,2);
 assert.equal(r.route.station,'m02.ridge-tide.exchange');
 assert.equal(r.main,'50b3562e9223358257691873bc781b1cdf47454336d475c750f7d5ac579c55a7');
 assert.equal(r.inputs.manifest,'67caf48aa6a07f92c6d3628ac1b773169acc1e5e340050d7a00a187f29ef151a');
 const arrival=r.events.at(-1);assert.equal(arrival.s,'choose');
 assert.equal(arrival.p0.active,106);assert(!arrival.p0.fallback);
 const hit=r.ramp.firstWall.hits[0];
 // Match horizontal coordinates against the seven 0.33 m exit steps in forgeTransferCivils.
 const {gate,outer,width,station}=r.route;
 const index=Array.from({length:7},(_,i)=>i).filter(i=>Math.hypot(...[0,2].map(j=>
   gate[j]+outer[j]*(width/2+(i+.5)*.33)-hit.center[j]))<1e-5);
 assert.deepEqual(index,[6]);
 const short={flag,test:r.test,steps:r.ticks,worldSteps:r.worldSteps,walkM:arrival.walkedM,
   matchedByCenter:station+'.exit.'+index[0],
   approach:r.events.find(x=>x.s==='restored').position,
   waypoints:r.events.slice(-4,-1).map(({s,tick,error,grounded})=>({s,tick,error,grounded})),
   ...r.ramp,climb:r.climbObservations??[],allKeys:r.allKeys,active:arrival.p0.active};
 runs.push(short);console.log('flag',flag,short.steps,short.air,short.climb,short.wallSteps);
}
const [a,b]=runs;
assert.deepEqual(a.approach,b.approach);assert.equal(a.prefix,b.prefix);
assert.deepEqual(a.firstWall,b.firstWall);
assert.deepEqual(a.climb.map(q=>[q.tick,q.vy,q.deckM]),[[457,3.28,4.806041]]);
for(const r of runs){assert.equal(r.allKeys,8);assert.equal(r.steps,r.worldSteps);assert(r.steps<850);}
// The acceptance condition (no unintended climb) failed. Keep the counterexample,
 // verify both original outcomes, and do not issue a movement patch.
assert.equal(a.firstWall.tick,456);
assert.deepEqual(b.climb.map(q=>[q.tick,q.vy,q.deckM]),[[468,3.28,4.811942]]);
assert.deepEqual([a.steps,b.steps],[686,697]);
for(const r of runs)assert.deepEqual(r.air,Array.from({length:21},(_,i)=>i+r.climb[0].tick));
write(join(out,'ramp.json'),JSON.stringify({status:'HOLD_CLIMB_REPRODUCED_BOTH',accepted:false,windowColumns:['tick','deckM','footY','vy','wall','grounded','climb','wallPressSteps','anim'],scope:'R8 P0-55 + M02-48 + C03 a6d9b67 + 49-focus + 46, V2 to service choice only. Native, real fixed steps, simulated controls.',src,studio,
  harness:sha(base+host),hz:60,runs},null,2)+'\n',{flag:'wx'});

function finish(){
 return [
 '    assert(!q()&&!rail.busy()&&phys.grounded&&phys.capsule.isEnabled());',
 '    report.allKeys=keysOK();report.worldSteps=worldSteps;',
 '    report.ramp.trace=trace.digest("hex");report.ramp.maxStepM=round(maxStep);report.ramp.maxVerticalM=round(maxVertical);',
 '    report.state="PASS_RAMP";',
 '  }','}'
 ].join('\n');
}
function observe(){
 return [
 '  const z=report.ramp={firstWall:null,wallSteps:0,air:[],peakUp:0,peakYStep:0,stepsByAnim:{},window:[]};',
 '  observe=()=>{',
 '    const n=report.ticks,c=phys.controller;',
 '    if(n>24){',
 '      z.stepsByAnim[game.anim]=(z.stepsByAnim[game.anim]??0)+1;',
 '      if(!phys.grounded)z.air.push(n);',
 '      z.peakUp=Math.max(z.peakUp,round(game.v.y));',
 '      z.peakYStep=Math.max(z.peakYStep,round(game.p.y-last.y));',
 '      if(n>=454&&n<=462)z.window.push([n,round(horizontal(game.p,deck)),round(game.p.y),round(game.v.y),+phys.wall,+phys.grounded,+game.climb,game.wallPressSteps??null,game.anim]);',
 '      if(phys.wall){',
 '        z.wallSteps++;',
 '        if(!z.firstWall){',
 '          z.prefix=trace.copy().digest("hex");',
 '          const hits=[];',
 '          for(let j=0;j<c.numComputedCollisions();j++){',
 '            const h=c.computedCollision(j);if(!h||Math.abs(h.normal1.y)>=.56)continue;',
 '            const t=h.collider?.translation(),w=h.witness1;',
 '            hits.push({witness:[w.x,w.y,w.z].map(round),height:round(w.y-last.y),normalY:round(h.normal1.y),shape:h.collider?.shapeType(),center:t&&[t.x,t.y,t.z].map(round)});',
 '          }',
 '          z.firstWall={tick:n,position:pos(),grounded:phys.grounded,computed:c.computedGrounded(),support:!!phys.support,vy:round(game.v.y),hits};',
 '        }',
 '      }',
 '    }'
 ].join('\n');
}
