// Execute the exact idle predicate extracted from our isolated TS diff.
import assert from 'node:assert/strict';
import {readFileSync as read} from 'node:fs';
import {resolve} from 'node:path';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
const dir=resolve(process.argv[2]),req=createRequire(resolve(dir,'package.json')),T=req('three');
const hash=b=>createHash('sha256').update(b).digest('hex');
const yard=read(resolve(dir,'src/cartography/m02-unified-yard.local.ts'),'utf8'),main=read(resolve(dir,'src/main.ts'),'utf8');
assert.equal(hash(yard),'96765d1c6444c83e4e81acbf72b72987ae663f7f374f0c4db9df18e3043af50c');
assert.equal(hash(main),'bc0ababff22c7aaa2d29b04fb404bf8880d921493913e9fb1fa07bd27fd8bed1');
const begin=yard.indexOf('if(host.moreYardSteps?.()'),end=yard.indexOf('\n     return;',begin);
assert(begin>yard.indexOf('button("retract").disabled=')&&end>begin&&end<yard.indexOf('host.canvas.dataset.m02UnifiedYard=JSON.stringify'));
const clause=yard.slice(begin+3,end-1),expanded=main.match(/moreYardSteps:\(\)=>([^}]+)/)[1];
const gate=new Function('T','s','const {host,ui,cmd,plate,pending,authorized,passenger,mine,drives,rig,site}=s;return !!('+clause+')');
const more=new Function('acc','step','return '+expanded);
const make=()=>({host:{moreYardSteps:()=>true,canvas:{dataset:{m02UnifiedYard:'present'}},busy:()=>false,uiAvailable:()=>true,
 phys:{grounded:true},game:{p:new T.Vector3(12,0,0)}},ui:{hidden:true},cmd:{kind:'wait',reason:'idle'},plate:null,pending:null,authorized:false,
 passenger:{busy:()=>false},mine:{target:()=>null,current:()=>({zone:'mine-store'})},
 drives:{passenger:{target:()=>null,current:()=>({zone:'surface'})}},
 rig:{travel:{mine:{stationary:true},passenger:{stationary:true}}},site:{deck:{center:[0,0,0]}}});
assert(gate(T,make()));
const controls={
 noHook:x=>delete x.host.moreYardSteps,unknown:x=>x.host.moreYardSteps=()=>undefined,last:x=>x.host.moreYardSteps=()=>false,
 visible:x=>x.ui.hidden=false,first:x=>delete x.host.canvas.dataset.m02UnifiedYard,
 boarding:x=>x.cmd.kind='board',hold:x=>x.cmd.kind='brake-both',waiting:x=>x.cmd.reason='point',open:x=>x.plate={},
 request:x=>x.pending='mine-to-platform',grant:x=>x.authorized=true,seat:x=>x.passenger.busy=()=>true,
 service:x=>x.host.busy=()=>true,menu:x=>x.host.uiAvailable=()=>false,air:x=>x.host.phys.grounded=false,
 mineTarget:x=>x.mine.target=()=>({}),carTarget:x=>x.drives.passenger.target=()=>({}),
 mineLocation:x=>x.mine.current=()=>({zone:'platform'}),coachLocation:x=>x.drives.passenger.current=()=>({zone:'platform'}),
 movingMine:x=>x.rig.travel.mine.stationary=false,movingCoach:x=>x.rig.travel.passenger.stationary=false,
 boundary:x=>x.host.game.p.set(10,0,0),inside:x=>x.host.game.p.set(0,0,0),badPosition:x=>x.host.game.p.x=NaN};
for(const [label,f] of Object.entries(controls)){
 const s=make();f(s);assert(!gate(T,s),label);
}
const live=make(),switches=[];
for(const x of [12,11,10.00001,10,9,0,11]){
 live.host.game.p.x=x;switches.push(gate(T,live));
}
assert.deepEqual(switches,[true,true,true,false,false,false,true]);
const step=1/60;
let loops=0,total=0,simulated=0,lasts=0;
for(let k=0;k<=1000;k++)for(const bias of [0,Number.EPSILON,-Number.EPSILON]){
 let acc=k*.0001+bias;
 const flags=[];
 for(;acc>=step;acc-=step)flags.push(more(acc,step));
 if(flags.length){
  simulated++;
  assert.deepEqual(flags,flags.map((_,j)=>j<flags.length-1));lasts+=flags.filter(v=>!v).length;
 }
 total+=flags.length;loops++;
}
assert(simulated===lasts);
console.log(JSON.stringify({scope:'unit checks only, extracted source predicate and boundary arithmetic',fallback:Object.keys(controls),
 fallbackCount:Object.keys(controls).length,transitions:switches,accumulators:loops,simulated,steps:total,lasts},null,2))
