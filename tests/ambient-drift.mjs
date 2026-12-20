import assert from "node:assert/strict";
import * as T from "three";
import { AmbientDrift, ambientPose, ambientSeed, AMBIENT_LIMITS } from "../src/world/ambient-drift.ts";

const seeds = Array.from({length: 36}, (_,i) => ambientSeed(i % 6 - 3, 1, Math.floor(i / 6), 0));
assert.deepEqual(ambientSeed(-2,1,3,0), ambientSeed(-2,1,3,0));
assert.equal(new Set(seeds.map(x => x.phase)).size, seeds.length);
assert.equal(new Set(seeds.map(x => x.rate)).size, seeds.length);
const vector = () => new T.Vector4();
for (const seed of seeds) {
  let t = 3;
  while ((t/seed.period + seed.phase)%1 > .80) t += 1;
  const a = ambientPose(seed,t,.6,vector()), b = ambientPose(seed,t+.15,.6,vector());
  assert(b.y < a.y,"a petal descends between emission cycles");
  assert(Math.hypot(b.x-a.x,b.y-a.y,b.z-a.z) < .20,"bounded travel per sample");
  const wrap = (1 - seed.phase) * seed.period;
  assert(ambientPose(seed,wrap-1e-4,.6,vector()).w < 1e-6);
  assert(ambientPose(seed,wrap+1e-4,.6,vector()).w < 1e-6);
}
const scene = new T.Scene(), field = new AmbientDrift(scene,new T.Texture());
const cam = new T.Vector3(17.999,26,-.002), flat = () => -100;
const draw = (hour=23.4,quality=0,show=true,base=flat) =>
  field.update(cam,4.213,quality,hour,.61,show,0xffdeb1,base);
const m = new T.Matrix4(), xyz = new T.Vector3();
const petals = () => Array.from({length:field.petals.count},(_,i)=>{
  field.petals.getMatrixAt(i,m); return xyz.setFromMatrixPosition(m).toArray().join(",");
});
draw();
const before = petals(), light = field.motes.geometry.getAttribute("aGlow");
const night = Math.max(...light.array.slice(0,field.motes.geometry.drawRange.count));
cam.x += .002; draw();
const after = new Set(petals());
assert(before.length > 8 && before.filter(x=>after.has(x)).length >= before.length - 2,
  "crossing a world-cell boundary cannot relocate existing petals");
draw(12);
assert(Math.max(...light.array.slice(0,field.motes.geometry.drawRange.count)) < night*.35,"daylight reduces motes");
draw(23,3);
assert(field.petals.count <= AMBIENT_LIMITS.petals && field.motes.geometry.drawRange.count <= AMBIENT_LIMITS.motes);
draw(23,0,false);
assert(!field.petals.visible && !field.motes.visible);
draw(23,0,true,()=>100);
assert.equal(field.petals.count+field.motes.geometry.drawRange.count,0);
console.log("PASS seeded variation, gravity-like fall, bounded motion, invisible recycle, world anchoring, budgets, ground and context fades");
