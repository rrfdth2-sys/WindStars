// Offline cross-checks for the two independent Chromium contexts on the exact Web package.
import assert from 'node:assert/strict';
import {join} from 'node:path';
import {json,here,pin,text,sha,slot} from './inputs.mjs';
const read=k=>json(join(here,k+'.json')),digest=k=>sha(text(join(here,k)));
const build=read('web-coach'),d=read('desktop'),t=read('touch'),p=read('package-proof');
assert.equal(d.status,'PASS_DESKTOP_WEB_SMOKE');
assert.equal(d.test,digest('screen.mjs'));assert.equal(d.launcher,digest('play.mjs'));
assert.equal(d.web,build.manifest.sha256);assert.equal(d.web,p.build);
assert.equal(d.game,pin.result.sha256);assert.equal(d.entry,pin.origin);
const named=(rows,name,field='kind')=>{
 const es=rows.filter(e=>e[field]===name);assert.equal(es.length,1,name);return es[0];
};
const at=k=>named(d.events,k,'label');
const a=at('clean-high'),m=at('move-and-save'),b=at('reopened-high'),s=at('pixels'),r=at('persistence');
const distance=(x,y)=>Math.hypot(x[0]-y[0],x[2]-y[2]);
for(const q of [a,b]){
  assert(q.grounded&&q.anim==='idle'&&!q.busy&&q.bones===65&&q.clips===28&&q.renderer.triangles>0);
  assert(!q.serviceWorker&&!q.online&&!q.androidMetadata&&!q.legacy&&q.hidden&&q.closed);
  assert(q.quality===2&&q.prefs===2&&q.schema===2&&q.noOriginal&&q.dpr===1);
  assert.equal(q.region,'windstars.base.site.meadow');
  assert(q.forge.parts===52211&&!q.forge.routable&&q.forge.regions===10);
  assert(q.guarded56&&q.owner===7784&&q.active===106&&q.vehicles===5&&q.lifts===2&&q.retirement&&!q.fallback);
  assert.deepEqual(q.guards,[true,true]);assert.equal(q.authority,'native-services-only');
  assert.equal(new Set(q.services).size,3);assert(q.assets>70);
}
assert(distance(a.position,[0,0,115])<.05);
assert(m.metres>.22&&m.delta<.02&&!m.adaptive&&!b.adaptive&&m.quality===2);
assert.deepEqual(m.canvas,[640,360]);assert.deepEqual(m.openErrors,[]);
assert(s.width===640&&s.height===360&&s.visible>3000&&s.distinct>300&&s.max-s.min>60);
assert(r.residualM<.04&&!r.oldProfileUsed&&r.originalAbsent&&distance(a.position,b.position)>.2);
assert.deepEqual(r.errors,[]);
assert.equal(t.status,'PASS_R8_57_1_WEB_TOUCH');
assert.deepEqual(t.build,build.manifest);assert.equal(t.source,build.source);
assert.deepEqual(t.errors,[]);assert.deepEqual(t.layoutIssues,[]);
assert.equal(t.entry.url,pin.origin);assert.equal(t.entry.namespace,pin.prefix);
assert.equal(t.layoutDriver,digest('touch-actions.mjs'));
assert.equal(t.network.external,0);assert.equal(t.network.owner.length,1);assert.equal(t.network.query.length,1);
for(const key of [...t.network.query,...t.network.owner]){
  assert(read('web.manifest').some(f=>'/'+f.name===key));
}
const get=k=>named(t.events,k),w=get('station-replay'),stop=get('joint-summary');
assert(w.owners.guarded56&&w.owners.mineCertificate&&w.owners.active===106&&!w.owners.fallback);
assert(w.fromTick===read('native-brake').events.find(e=>e.s==='choose').tick&&w.offsetM<.08);
assert(!w.sw.controlled&&!w.sw.registered);
const grids=t.events.filter(q=>q.kind==='touch-grid');
assert.equal(grids.length,6);
let pixels=0,checks=0;
for(const width of [640,960])for(const phase of ['choice','calling','hold']){
  const matches=grids.filter(g=>g.size[0]===width&&g.phase===phase);
  assert.equal(matches.length,1);const g=matches[0];assert.equal(g.size[1],width*9/16);
  assert.equal(g.count,1);assert(!g.clipped&&g.coarse&&g.errors.length===0);
  assert.equal(g.variant,phase==='choice'?'':'m02-coach-panel');assert.equal(g.grid,phase==='choice');
  for(const [, ,width,height,enabled,owned,count,hits] of Object.values(g.items)){
    assert(owned===count&&count>0);if(enabled!==null)assert(width>=44&&height>=44&&hits===5);
    pixels+=count;checks++;
  }
}
const input=t.events.filter(q=>q.kind==='touch-point');
assert(input.length>=16&&input.every(p=>p.receipt.every(e=>e[2])));
assert(input.filter(p=>p.action==='charge'&&p.charge>0).length===2);
assert.deepEqual(input.filter(p=>p.action==='activate').map(e=>e.key),['passenger','stop']);
assert(!get('focus-after-stop').coachButton);
assert(stop.allTrusted&&stop.sealed&&stop.legs===0&&stop.before>0&&stop.after===0&&stop.heldSteps>=24);
assert(stop.stopped==='user-stop'&&stop.grantRefused==='unlocked');
assert.equal(stop.observed,stop.to-stop.from+1);assert.deepEqual(stop.clicks,['passenger','stop']);
assert.equal(get('verified').legacyUnchanged,8);assert.equal(get('verified').existingCandidateSlot,slot);
console.log('PASS exact Web desktop and touch',JSON.stringify({grids:grids.length,checks,pixels,touches:input.length,
  held:stop.heldSteps,metres:m.metres,residualM:r.residualM}));
