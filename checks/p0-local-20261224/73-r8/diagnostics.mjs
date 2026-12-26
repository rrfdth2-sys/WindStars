// Offline correctness checks. Instrumented observations never enter native-ABBA.
import assert from 'node:assert/strict';
import {readFileSync as read} from 'node:fs';
const stopTrace=[
 ['stopped@154.11',false],['stopped@154.57',true],['stopped@154.61',true],
 ['stopped@154.67',true],['stopped@154.77',true],['stopped@155.11',true],['stopped@155.37',true],
 ['stopped@155.65',true],['stopped@156.11',false],['openOK@168.8',true],['run@321.60',true]];
const total=a=>a.reduce((s,x)=>s+x,0);
export function proof(get,verify,row,hash){
 const old=JSON.parse(read(process.argv[5])),a=get('A1'),b=get('B1'),c=get('route'),f=get('fault');
 verify(a,'A');verify(b,'B');verify(c,'C');verify(f,'C');
 assert.equal(old.source,'c00e9c8e2dae55065ae75fa74569572ba42495416d79825c020c863b0a35baf0');
 assert.equal(old.state67,'0bf0784eef03d6bb758aa1f63c137945786bb8398027e4b19a22cf87ed9b3073');
 assert.equal(c.ticks,4181);assert.equal(c.state67,old.state67);
 assert.deepEqual(c.samples.map(row),old.samples.map(row));assert.deepEqual(c.audit67,old.audit67);
 assert.deepEqual(c.samples.slice(0,1902).map(row),a.samples.slice(0,1902).map(row));
 assert.equal(c.path.coachTrace,old.path.coachTrace);assert.deepEqual(c.end72,old.end72);
 const t=c.test73,r=c.samples,l=r.slice(1644,3846),arrival=r[3846],out=r.at(-1);
 assert(t.arm==='C'&&t.lane==='trip'&&t.releaseTick===3847&&t.invalidated===0&&t.rel.length===110&&t.vectors.length===1);
 assert(l.every(x=>x.lock&&!x.fallback&&x.active===106));assert(c.end72.lockedTicks===l.length);
 assert(r[1643].door&&r[1643].fixed&&r[1643].parts===21808);
 assert(r[2740].phase==='east'&&r[2740].v===0&&r[2749].phase==='inbound');
 assert.equal(c.firstFallback.tick,3847);assert.equal(c.firstFallback.why,'trip72-transition');
 assert(arrival.phase==='docked'&&arrival.active===7784&&arrival.door&&arrival.fixed&&!arrival.lock&&!arrival.cap&&
   arrival.seat==='seated'&&arrival.v===0&&arrival.parts===21808&&r.slice(3846).every(x=>x.active===7784&&x.fallback===c.firstFallback.why));
 assert(out.phase==='docked'&&out.seat==='walk'&&out.ground&&out.cap&&!out.door&&!out.fixed&&out.parts===21793);
 const rel=t.rel.map(([k,_,v])=>[k,v]);assert.deepEqual(rel.slice(-11),stopTrace);
 const v=t.vectors[0];
 assert(v.i===0&&v.returned&&!v.fixed&&v.tick===3847&&v.age===0&&v.pendingM===0&&v.omega===0);
 assert(v.speed>.005&&v.estimated<.033&&v.delta>.00001&&Math.abs(Math.hypot(...v.readback.map((x,i)=>x-v.estimate[i]))-v.delta)<1e-12);
 function matching(t){
   assert.equal(total(Object.values(t.byTick)),t.ordered);assert(t.positive>0&&t.nonemptyReplay>0&&t.replayed<=t.reuses);
   return {groups:t.first,used:t.reuses,replayed:t.replayed,nonempty:t.nonemptyReplay,ticks:Object.keys(t.byTick).length,
     queries:t.ordered,hits:t.positive,orderedDigest:t.orderDigest};
 }
 const trip={mode:'72 HOLD + 73, diagnostics only',reference:old.source,source:c.source,ticks:c.ticks,route:hash(r.map(row)),
   referenceRoute:hash(old.samples.map(row)),state:c.state67,coachTrace:c.path.coachTrace,buttons:c.buttons.map(x=>[x.name,x.at]),
   metres:c.end72.metres,phases:c.end72.motions,locked:l.length,liveForge:l[0].active,keys:c.end72.legacy,buffers:c.bootstrap.buffers,
   gateCount:l.filter(x=>x.parts===21809).length,maxGap:Math.max(...l.map(x=>x.gap)),checked:c.audit67.checks,
   penetrations:c.audit67.penetrations,airborne:c.audit67.ungrounded,contactDigest:c.audit67.pairHash,
   replay:matching(t),stage:c.end72.stage,release:{tick:arrival.tick,active:arrival.active,reason:arrival.fallback,locked:arrival.lock,
     door:arrival.door,fixed:arrival.fixed,seat:arrival.seat,parts:arrival.parts,velocity:v,trace:rel},
   exit:{parts:out.parts,seat:out.seat,door:out.door,cap:out.cap,ground:out.ground,health:out.health}};
 const u=f.test73,key=f.firstFallback.why;
 assert(u.arm==='C'&&u.lane==='fault'&&u.edited===1685&&u.invalidated>0&&f.firstFallback.tick===1685&&f.ticks===1692);
 assert.equal(key,'dock55-unexpected-coSetHalfExtents');assert.equal(f.samples[1683].active,106);
 assert(f.samples.slice(1684).every(x=>x.active===7784&&x.lock&&!x.door&&x.fallback===key&&x.v>0));
 assert.deepEqual(f.samples.map(row),r.slice(0,f.ticks).map(row));
 const fault={mode:'72 HOLD + 73, temporary gate half extent edit during the batch, restored before solve',
   tick:u.edited,reRead:u.invalidated,activeBefore:f.samples[1683].active,activeAfter:f.samples[1684].active,
   fullKnownSteps:f.ticks-u.edited+1,reason:key,locked:f.samples.at(-1).lock,keys:f.end72.legacy,
   route:hash(f.samples.map(row)),expected:hash(r.slice(0,f.ticks).map(row))};
 const base=a.samples.map(row),runs=['A','B'].map(arm=>{
   const s=get('shadow'+arm);verify(s,arm);assert.equal(s.state67,a.state67);assert.deepEqual(s.samples.map(row),base);
   assert.equal(s.test73.arm,arm);assert.equal(s.test73.lane,'shadow');
   assert.deepEqual(s.audit67,a.audit67);
   const z=s.test73,counts=Object.values(z.q);
   return {arm,route:hash(s.samples.map(row)),digest:z.queryDigest,counts:z.q,
     queries:total(counts.map(x=>x.reads)),hits:total(counts.map(x=>x.hits)),replay:arm==='B'?matching(z):null};
 });
 assert.equal(runs[0].digest,runs[1].digest);assert.deepEqual(runs[0].counts,runs[1].counts);
 const saved=a.samples.map((x,i)=>x.reads-b.samples[i].reads);
 assert.equal(runs[1].replay.queries,total(saved));assert.equal(runs[1].replay.replayed,runs[1].replay.used);
 const byTick=get('shadowB').test73.byTick;
 assert(saved.every((x,i)=>x===(byTick[i+1]??0)));
 return {scope:'Unclocked tests. Ordered world reads with skipped B observations replayed in place. Overlay C is never timed or released.',runs,trip,fault};
}
