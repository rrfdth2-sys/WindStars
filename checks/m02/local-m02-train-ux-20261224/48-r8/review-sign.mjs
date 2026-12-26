// Offline consistency checks only. For actual native replay use sign.mjs.
import assert from 'node:assert/strict';
import {join} from 'node:path';
import {here,json,clean,originalWeb,sha,text} from './inputs.mjs';
const a=json(join(here,'sign.json')),src=json(join(here,'source.json'));
const stage=src.modes.sign;
assert.equal(a.original,clean);assert.equal(a.reference,originalWeb);
assert.equal(a.source,'dbce07458764dd6e1f63fedca2d84631b3eacdca593d0e7e2c5dcaad96421baf');
assert.equal(a.station,'m02.silver-ridge.b');
assert.equal(a.scripts['sign-contact.mjs'],'e08081ef0c16b5da5b9c0802a1de1e2dc4f79559');
assert.equal(a.rail,'0b6808a666444eaa1836702f412977ee68aaa735101139608157eb8c8ec39ca6');
assert.equal(a.physics,'e01b862a1ed54a67ec2bceabf92f138a50aa686a14ae970ff0e0add41790f00a');
assert.deepEqual(a.changed,stage.changes);assert.deepEqual(Object.keys(a.changed),['src/game.ts']);
assert.equal(stage.steps[0].patch,'46-walk-climb.patch');
assert.equal(sha(text(join(here,'../46-walk-climb.patch')).replace(/\r\n/g,'\n')),stage.steps[0].appliedSHA256);
assert(!Object.hasOwn(src.allowList.coach,src.allowList.signOnOnly));
assert.deepEqual(a.runs.map(r=>r.enabled),[false,true]);
const [off,on]=a.runs;
assert.equal(off.trace,'b98aab169ea28c3c10f5bd00e865c003feceff1ba86928f6a98673b6ec13d9f9');
assert.equal(on.trace,'a9c4ea89ac393cd7a48f5c2ed58ce572397efeb9eb48fa665cc0ed3bcd08683a');
for(const k of ['aabb','initial','radius','margin'])assert.deepEqual(on[k],off[k]);
assert.deepEqual(on.rows[0],off.rows[0]);assert.equal(on.rows[0].air,2);
assert.deepEqual(on.rows[1].firstHit,off.rows[1].firstHit);
for(const run of [off,on]){
  const [c,b]=run.rows;
  assert(c.side===0&&!c.contacts&&!c.blocked&&!c.climbs.length);
  assert(b.side===-.14&&b.contacts===4&&b.firstWall===457);
}
const [before,after]=[off.rows[1],on.rows[1]];
assert(before.climbs.length===1&&before.climbs[0].tick===458&&before.climbs[0].vy===3.28);
assert(before.air===40&&before.blocked===22&&before.peak>.58);
assert(!after.climbs.length&&!after.air&&!after.blocked&&after.peak<.018&&!after.maxY);
assert.equal(a.contact,'PASS_THIS_SIGN_BRUSH');assert.equal(a.ground,'HOLD');
console.log(JSON.stringify({station:a.station,sign:a.contact,ground:a.ground,centerAir:on.rows[0].air,offsetAir:[before.air,after.air]}));
