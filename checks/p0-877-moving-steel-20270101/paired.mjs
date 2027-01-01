// Compiled 877 steel A/B. No changes to scoping, power, braking, bodies' feedback or route data.
// Fixture coordinates are local chainage within the donor lane. No restored world or grants.
import {readFileSync as read,writeFileSync} from 'node:fs';
import {join,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const [source,base,candidate,out]=process.argv.slice(2),here=dirname(fileURLToPath(import.meta.url));
const json=p=>JSON.parse(read(p,'utf8')), sha=p=>createHash('sha256').update(read(p)).digest('hex');
const pins=json(join(here,'pins.json')), digest=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
async function src(name,pin){const f=join(source,'src/cartography/'+name+'.ts');assert.equal(sha(f),pin);return import(f)}
const {compileFixedRailLane}=await src('rail-line','05d0301bf6f1ea6cabf6b0d8cf5db773172a7897fc60892552c9ea7a9a219e38');
const {railFrame,railSteels}=await src('rail-volume','8b3fa6055690198327b3f0bc90c54f62239a7586bc92dd610aba3487b087d025');
const {makeS43ScopedRoute}=await src('m02-s43-scoped-route','4ac7b62ba54ef4bda9924691815e71755206ef635ebd7b1d5898dfb5b10dc737');
const {createRailCart}=await src('rail-cart','ff5e4d2f1d01ed98fc21c3ff71e185096b91d9488d05c81515e0a6668f1b432d');
const data=(name,id)=>{const f=join(source,'studio/examples/m02/creekwind-'+name+'.json');assert.equal(sha(f),id);return json(f)};
const raw=data('return-foothill-s43.candidate','5f5974e08638741a7b9c1f745c054587e8486c4185f60a56ebbd93663ac800af');
const stock=data('south.route','01af9ed62078c029e11bfd8a07ad72c369e1d1c43675b3fe5d9fff90faa91c0f');
const old=compileFixedRailLane("main",stock.map.runs[0].edges,.16,6,0),joinM=raw.candidate.start;
const branch=compileFixedRailLane("main",[{id:raw.stableDeviceCandidateId+".closed-test",points:raw.candidate.controls}],.16,6,0);
const T=await import(join(source,'node_modules/three/build/three.module.js')), V=T.Vector3,Q=T.Quaternion;
assert.equal(joinM,43);assert.equal(raw.authority.authorityGrant,false);assert.equal(raw.authority.routeConnections.length,0);
const vehicleId='m02.meadow-jade.loaded.cart',dt=1/60,haltM=51.18;
const config={old,branch,startM:joinM,id:raw.stableDeviceCandidateId,prefix:'m02.s43.',vehicleId};
const oldEdge=old.edges.find(e=>e.id===raw.candidate.oldEdge);assert.ok(oldEdge);

const metrics=()=>({entries:[],stats:{calls:0,sections:0,maxExtent:0,maxDelta:0},bodyPose:[]});
async function world(mode,app){
 const dir=join(app,'web/assets'),pin=pins[mode];
 for(const k of ['steel','rap'])assert.equal(sha(join(dir,pin[k+'File'])),pin[k]);
 const {c:mount}=await import(join(dir,pin.steelFile)),{P:R}=await import(join(dir,pin.rapFile));await R.init();
 const scene=new T.Scene(),w=new R.World({x:0,y:-9.81,z:0}),act=mount({...config,world:w,scene}).carriers().engage();
 const f=railFrame(old.at(40.6)),p=f.p.clone().addScaledVector(f.u,.63);
 const body=w.createCollider(R.ColliderDesc.cuboid(1.20,.36,.65).setTranslation(...p.toArray()).setRotation(f.q));
 const signal={s:40.6,v:0,arm:'brake',body};
 const scope=makeS43ScopedRoute({vehicleId,stock:old,west:branch,joinM,testEndM:haltM,carrierEndM:5,
   observer:act.observe,nativeThrow:act.nativeThrow,stockProbe:()=>assert.fail('no drive'),westProbe:()=>assert.fail('no drive')});
 const ledger=metrics(),bound=new Map();
 for(const {body:b,c} of act.rows){
   const key=b.handle,rim=bound.get(key)??{radius:0,count:0,b};
   const r=c.halfExtents(),p=new V().copy(c.translation());
   rim.radius=Math.max(rim.radius,p.distanceTo(b.translation())+Math.hypot(r.x,r.y,r.z));
   rim.count++;bound.set(key,rim)
 }
 ledger.stats.sections=bound.size;
 function verifyBound(){
   for(const {body:b,c}of act.rows){
     const {radius,count}=bound.get(b.handle);assert.equal(b.numColliders(),count);assert(c.isEnabled()&&b.isEnabled()&&!c.isSensor());
     const r=c.halfExtents(),outer=new V().copy(c.translation()).distanceTo(b.translation())+Math.hypot(r.x,r.y,r.z);
     ledger.stats.maxExtent=Math.max(ledger.stats.maxExtent,outer);ledger.stats.maxDelta=Math.max(ledger.stats.maxDelta,outer-radius);
     // Rapier stores positions in single precision. Raw radius excludes the solver's 12 m buffer.
     assert(outer<radius+12);
     ledger.stats.calls++;
   }
 }
 w.step();act.update(dt,signal);scope.refresh();w.step();assert(scope.view().authorized);
 function block(phase,side,warm){
   const entry={phase,side,warm};const schedule={},sample=[];
   if(side)assert(scope.command(side));
   const cpu=process.threadCpuUsage(),begin=performance.now();
   for(let i=0;i<56;i++){
     const t=performance.now();
     if(side){act.update(dt,signal);const status=scope.refresh();assert(status);if(act.stage!=='dock')assert(!scope.view().authorized)}
     const t1=performance.now();w.step();const done=performance.now();
     sample.push([t1-t,done-t1]);schedule[act.stage]=(schedule[act.stage]??0)+1;
     // Only warm probes visit the children. Keep them out of measured timings.
     if(warm)verifyBound()
   }
   entry.wall=performance.now()-begin;const d=process.threadCpuUsage(cpu);entry.thread=(d.user+d.system)/1000;
   entry.times=sample;entry.schedule=schedule;
   const st=act.observe();assert(st.seated===(side||'main')&&st.locked===st.seated&&st.railProved&&!st.moving&&!st.occupied);
   entry.seat=st.seated;entry.decision=scope.view();assert(entry.decision.authorized);
   entry.head=digest(act.rows.filter(r=>r.mesh.scale.y===.032).map(r=>[r.c.translation(),r.c.rotation()]));
   ledger.entries.push(entry)
 }
 return {block,ledger,close:()=>w.free()}
}
const W={A:await world('A',base),B:await world('B',candidate)};
const order=[];
for(const phase of ['warm','bare-step','motion']){
 const cycle=phase==='warm'?'ABBA':'ABBABAAB',seen={A:0,B:0};
 for(const m of cycle){
   const side=phase==='bare-step'?null:seen[m]++%2===0?'west':'main';order.push([phase,m,side]);
   W[m].block(phase,side,phase==='warm')
 }
}
const A=W.A.ledger,B=W.B.ledger;
W.A.close();W.B.close();
for(const [i,a] of A.entries.entries()){
 const b=B.entries[i];for(const k of ['phase','side','schedule','seat','decision','head'])assert.deepEqual(a[k],b[k])
}
const round=x=>Math.round(x*1e6)/1e6;
writeFileSync(join(out,'paired.json'),JSON.stringify({order,A,B},(key,v)=>typeof v==='number'?round(v):v)+'\n');
for(const phase of ['bare-step','motion'])for(const [m,r]of Object.entries({A,B})){
 const e=r.entries.filter(v=>v.phase===phase);console.log(phase,m,'thread',e.map(t=>t.thread),'wall',e.map(t=>round(t.wall)),'body',r.stats)
}
