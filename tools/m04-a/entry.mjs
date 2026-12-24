import assert from "node:assert/strict";
// Extra non-authoritative camera. Use a measured turn on the dry walk, without moving
// the original (occluded or distant) approach or modifying the Forge exclusion field.
export function atTurn(baseline) {
  const index=baseline.zone==="windcomb"?4:3;
  const feet=baseline.route[index].slice(),position=feet.slice(),target=baseline.center.slice();
  assert.equal(baseline.status,"PASS_NATIVE_R8_PRECONSTRUCTION");
  assert.deepEqual([feet[0],feet[2]],baseline.zone==="windcomb"?[-15.6,122]:[-44.92,125.14]);
  position[1]+=1.67;target[1]+=1.32;
  return {position,target,fov:47,feet,index};
}
