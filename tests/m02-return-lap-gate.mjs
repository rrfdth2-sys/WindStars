import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {createServer} from 'vite';
const root=resolveURL("../"),out=process.argv[2];
function resolveURL(p){return new URL(p,import.meta.url);}
const read=(p)=>JSON.parse(readFileSync(new URL(p,root)));
const digest=p=>createHash('sha256').update(readFileSync(new URL(p,root))).digest('hex');
const server=await createServer({configFile:false,server:{middlewareMode:true,watch:null,hmr:false},optimizeDeps:{noDiscovery:true,include:[]}});
try{
const {auditM02ReturnLap,createM02LapObservationGuard}=await server.ssrLoadModule('/src/cartography/m02-return-lap-gate.ts');
const liftFile='studio/examples/m02/meadow-jade.manual-transfer.json',shaft=read(liftFile);
const bridgeFile='studio/examples/m02/jade-s43-return-cw-ring-span-rev2.candidate.json',bridge=read(bridgeFile).geometry;
const pineFile='studio/examples/m02/jade-s43-return-jade-pine-bypass.candidate.json',pine=read(pineFile).geometry;
const east=digest('checks/u01/g-s43-cw-ring-rev2-protected-loft.json'),west=digest('checks/u01/g-return-west-chain-native-hold.json');
const revision=createHash('sha256').update(east+'|'+west+'|'+digest(liftFile)).digest('hex');
const socket=(p)=>({id:p.id,xyz:p.position});
const pin=(id,xyz)=>({id,xyz});
const vehicle='m02.meadow-jade.loaded.cart';
const realLift={id:shaft.id,physicalId:shaft.deviceId,geometry:shaft.geometryFingerprint,kind:'lift',returns:false,
   start:pin(shaft.low.portId,shaft.low.railDatum),end:pin(shaft.high.portId,shaft.high.railDatum),distanceM:shaft.strokeM,direction:1,mechanism:shaft.deviceId};
const realBridge={id:bridge.edges[1].id,physicalId:bridge.edges[1].id,geometry:digest(bridgeFile),kind:'rail',returns:true,
   start:pin(bridge.edges[1].id+'.start',bridge.edges[1].points[0]),end:socket(bridge.sockets[1]),
   distanceM:Math.hypot(...bridge.edges[1].points[0].map((x,i)=>x-bridge.edges[1].points.at(-1)[i])),direction:1,mechanism:null};
const realPine={id:pine.edges[1].id,physicalId:pine.edges[1].id,geometry:digest(pineFile),kind:'rail',returns:true,
   start:pin(pine.edges[1].id+'.start',pine.edges[1].points[0]),end:socket(pine.sockets[1]),
   distanceM:Math.hypot(...pine.edges[1].points[0].map((x,i)=>x-pine.edges[1].points.at(-1)[i])),direction:-1,mechanism:null};
const proof=(e,assignment=revision)=>({assignment,vehicle,edge:e.id,geometry:e.geometry,direction:e.direction,stage:'REAL_HOST_CONTINUOUS',
   inPort:(e.direction===1?e.start:e.end).id,outPort:(e.direction===1?e.end:e.start).id,locks:true,sameVehicle:true,automatic:true});
const known={scope:'M02_ISOLATED',revision,vehicle,start:realLift.start,edges:[realLift,realBridge,realPine],
    proofs:[{...proof(realLift),automatic:false},{...proof(realBridge),stage:'HOLD'},{...proof(realPine),stage:'REAL_HOST_APPROACH'}],boundaries:[]};
const actual=auditM02ReturnLap(known);
assert.equal(actual.status,'HOLD');
assert.equal(actual.reasons.filter(k=>k.startsWith('TRAVERSE_UNVERIFIED:')).length,3);
assert(actual.reasons.some(k=>k.includes(shaft.high.portId)));
assert(!createM02LapObservationGuard(known).read().tractionAllowed);
const fake=(id,x,y)=>pin(id,[x,y,0]);
const a=fake('fixture.base',0,0),b=fake('fixture.high',0,2),c=fake('fixture.return',2,2);
const e=(id,start,end,kind='rail',returns=false)=>({id,physicalId:id,geometry:revision,kind,returns,start,end,mechanism:kind==='lift'?'fixture.lift':null,distanceM:Math.hypot(...start.xyz.map((x,i)=>x-end.xyz[i])),direction:1});
const edges=[e('fixture.hoist',a,b,'lift'),e('fixture.upper',b,c),e('fixture.return-rail',c,a,'rail',true)];
const boundaries=edges.map((p,n)=>{
 const q=edges[(n+1)%edges.length];
 return {from:p.end.id,to:q.start.id,assignment:revision,before:p.id+'@1',after:q.id+'@1',fromMemento:p.geometry,toMemento:q.geometry,geometry:revision,stage:'REAL_HOST_CONTINUOUS',lockVerified:true};
});
const good={scope:'M02_ISOLATED',revision,vehicle,start:a,edges,proofs:edges.map(x=>proof(x)),boundaries};
assert.equal(auditM02ReturnLap(good).status,'READY_FOR_NATIVE_OBSERVATION');
const held=[
 ['empty',{edges:[]}],['roundtrip',{edges:[edges[0],edges[1],{...edges[1],direction:-1},{...edges[0],direction:-1}]}],
 ['aliased reverse physical edge',{edges:[edges[0],edges[1],{...edges[1],id:'fixture.alias',direction:-1}]}],
 ['wrong shaft direction',{edges:[{...edges[0],direction:-1},...edges.slice(1)]}],
 ['wrapped pose not same',{edges:[...edges.slice(0,2),{...edges[2],end:fake(a.id,.04,0)}]}],
 ['manual-only shaft',{proofs:[{...good.proofs[0],automatic:false},...good.proofs.slice(1)]}],
 ['no positive mechanical lock',{proofs:[{...good.proofs[0],locks:false},...good.proofs.slice(1)]}],
 ['handoff replaced cart',{proofs:[{...good.proofs[0],vehicle:'fixture.stolen'},...good.proofs.slice(1)]}],
 ['unbuilt terminal',{boundaries:boundaries.slice(0,-1)}],['stale release',{boundaries:[{...boundaries[0],assignment:'1'.repeat(64)},...boundaries.slice(1)]}],
 ['wrong port direction',{boundaries:[{...boundaries[0],before:edges[0].id+'@-1'},...boundaries.slice(1)]}],
 ['linked but missing physical lock',{boundaries:[{...boundaries[0],lockVerified:false},...boundaries.slice(1)]}],
 ['flat disguised lift',{edges:[{...edges[0],end:fake(b.id,2,0)},...edges.slice(1)]}],
 ['length zero',{edges:[{...edges[0],distanceM:0},...edges.slice(1)]}],
];
for(const [label,config] of held)assert.equal(auditM02ReturnLap({...good,...config}).status,'HOLD',label);
const sample=(e,p,t,n)=>({revision,vehicle,tick:t,edge:e.id,direction:e.direction,port:p.id,pose:p.xyz,odometerM:n,mechanism:e.mechanism,
 portReady:true,locked:true,clear:true,occupant:e.kind==='lift'?vehicle:null,custody:e.kind==='lift'?'lift':'rail',speed:0});
const holder=createM02LapObservationGuard(good);
let n=0,t=1;
for(const e of edges){
 assert(holder.observeIn(sample(e,e.start,t,n),t++));n+=e.distanceM;
 assert(holder.observeOut(sample(e,e.end,t,n),t++));
}
assert.deepEqual(holder.read(),{checked:3,finished:true,revoked:false,tractionAllowed:false});
for(const clause of [{locked:false},{occupant:'fixture.intruder'},{direction:-1},{custody:'rail'},{tick:0},{clear:false},{portReady:false}]){
 const g=createM02LapObservationGuard(good);
 assert(!g.observeIn({...sample(edges[0],a,1,0),...clause},1));assert(g.read().revoked&&!g.read().tractionAllowed);
}
const zero=createM02LapObservationGuard(good);
assert(zero.observeIn(sample(edges[0],a,1,0),1));assert(!zero.observeOut(sample(edges[0],b,2,0),2));
const stopMissing=createM02LapObservationGuard(good);let d=0,u=42;
for(const [i,x] of edges.entries()){
 assert(stopMissing.observeIn(sample(x,x.start,u,d),u++));d+=x.distanceM;
 const observed=sample(x,x.end,u,d);
 assert.equal(stopMissing.observeOut({...observed,speed:i===edges.length-1?.1:0},u++),i!==edges.length-1);
}
assert(!stopMissing.read().finished&&stopMissing.read().revoked);
const takeOver=createM02LapObservationGuard(good);
assert(takeOver.observeIn(sample(edges[0],a,1,0),1));takeOver.revoke();
assert(!takeOver.observeOut(sample(edges[0],b,2,2),2)&&takeOver.read().checked===0);
const stage={result:'HOLD actual 331m world return; isolated readiness gate compiles and denies without authoritative releases',actual:{...actual,metres:null,meaning:"known disjoint probe legs only; no measured loop length or runnable route"},verifiedSource:{shaft:shaft.evidence,shaftM:shaft.strokeM,eastRoof:east,westNative:west},
  actualNaturalMissing:['no middle transfer between eastern rooftop gap and sealed western structure','west ends physically blocked or not commissioned','manual shaft proof is not automatic shaft authorization'],
  syntheticPositive:'one nonzero loop can be reconciled only through all unique oriented physical legs and return to exact start at rest; no actuation path',negativeCases:held.map(x=>x[0]).concat(['physical lock/stale tick/occupied/wrong direction/wrong custody/clearance/receiver fault','zero odometer','nonzero speed at final berth','manual takeover revokes unfinished lap']),
  actualWorldMotion:'not run (this test is an isolated policy verifier)',installed:false,android:'NOT RUN'};
if(out)writeFileSync(out,JSON.stringify(stage,null,2)+'\n');
console.log(JSON.stringify(stage));
}finally{await server.close();}
