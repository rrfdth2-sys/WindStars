// Offline receipt check. No world, external dependencies or user saves needed.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const bytes=f=>readFileSync(new URL(f,import.meta.url));
const get=f=>JSON.parse(bytes(f+'.json'));
const digest=f=>createHash('sha256').update(bytes(f)).digest('hex');
const [a,b,c,old,cut,pre,post,ga,gb,d,e]=['base','head','revised','verified','safe','diag-base','diag-head','guard-base','guard-head','stop-base','stop-head'].map(f=>get('44-'+f));
for(const [file,meta] of [['initial-HOLD.patch','initial-check'],['runtime-from-35.patch','patch-check']]){
 const audit=get(meta);
 assert.equal(audit.runtimeSHA256,digest(file));assert(audit.applied&&audit.reversed);
 assert.equal(audit.default,'OFF');assert.equal(audit.base,'f853b82a3d76727992b400f8ae752fe51e89f0f7');
}
assert.deepEqual([a.stock,b.stock,c.stock,old.stock,cut.stock],[14467,11529,12460,11529,12460]);
assert.deepEqual([cut.ordinary,cut.protectedApproaches,cut.ordinaryAfter,cut.headAfter,cut.all.contained,cut.all.wakeChecked],[4996,646,2989,3635,39968,2755]);
assert.equal(cut.all.corners,cut.all.contained);
for(const item of [b,c,d,e]){
 assert.equal(item.visualHash,a.visualHash);assert.deepEqual(item.sameSeal,a.sameSeal);
 assert.equal(item.dt,Math.fround(1/60));
}
assert.deepEqual(b.drives[1].final.slice(-2),['OBSTACLE','support']);
assert.equal(pre.contact.length,4);assert(pre.contact.every(x=>x.y>=.92)&&post.contact[3].y<.92);
assert.deepEqual(pre.contact,gb.contact);
assert.equal(ga.full.rays,11300);assert.equal(ga.full.failed,742);
assert.deepEqual(ga.failedKeys,gb.failedKeys);assert.deepEqual(ga.full,c.full);
assert.equal(ga.guard.signature,gb.guard.signature);
assert.deepEqual([ga.guard.samples,ga.guard.fail,gb.guard.samples,gb.guard.newFailures],[748,0,748,315]);
assert.equal(d.goal,e.goal);assert.equal(e.goal,gb.guard.examples[0][0][0]);assert.equal(d.startM,e.startM);
assert.equal(d.cartSHA256,e.cartSHA256);assert.equal(d.rideSHA256,e.rideSHA256);
assert.equal(d.trace.length,6);assert.equal(e.trace.length,6);
assert(d.trace.every(t=>t[3]==='RUN'&&t[4]===null));assert(e.trace.every(t=>t[3]==='OBSTACLE'&&t[4]==='support'));
assert.equal(e.hits.length,6);assert(e.hits.every(t=>t.normalY<.92&&Math.abs(t.toi-.174)<=.024));
assert.deepEqual(c.drives.map(t=>t.final[3]),['BRAKE','BRAKE','EMERGENCY','BRAKE']);
assert(c.drives.every(t=>t.deny&&t.final[2]===0&&!t.final[4]));
assert.deepEqual([c.stats.wheel,c.stats.sweeps,c.stats.overlaps,c.clear.rays],[6076,8003,8003,215]);
assert(!c.stats.failures.length&&!c.clear.failures.length);
assert.equal(c.save.filter(t=>t.accepted).length,1);assert.equal(c.save.length,11);assert(c.save[0].accepted);
assert.equal(c.walk.length,5);assert(c.walk.every(t=>t.canStand&&t.rows.length===40&&t.rows.every(x=>x[0]&&!x[1])&&!t.rows.at(-1)[4]));
assert.deepEqual(c.finish.buffers,[true,true]);assert.equal(c.finish.fallback,'');
console.log('HOLD confirmed. Original and revised guards differ on '+gb.guard.newFailures+' targeted end probes. Production cart refused support in all '+e.trace.length+' revised ticks.');
