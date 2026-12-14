// Compare real host receipts, including the original interior-boundary failure.
// The per-frame limits apply ONLY to these straight 30 Hz input runs.
import { strict as assert } from "node:assert";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
const sha = b => createHash("sha256").update(b).digest("hex");
const read = path => {
  const raw = readFileSync(join(path, "walk.json"));
  const a = JSON.parse(raw);
  assert.equal(a.status, "PASS scoped only"); // walking, not camera
  assert(a.oldSlot && a.cold.length === 2 && a.cold.every(r => r.inside && r.grounded && r.sameProgress && r.guard && r.errMm <= 50));
  assert.equal(a.water, a.waterEnd);
  assert.equal(a.trace.climb + a.trace.air + a.trace.forced + a.trace.fly, 0);
  return {a, sha: sha(raw), path};
};
const before = read(process.argv[2]), after = read(process.argv[3]);
for (const key of ["base","pair","contracts","start","assets","chromium","water","waterEnd","homes"])
  assert.deepEqual(before.a[key], after.a[key], "stale " + key);
const caps = {maxMoveM:0.50, maxBoomChangeM:0.35, maxYawOrPitchDeg:1};
const near = (a,b) => assert(Math.abs(a-b) < 0.000003, a + " vs " + b);
const homes = ["cw-home","cw-loft"];
const summarize = (run, candidate) => {
  const directions = candidate ? ["approach","in","out","leave"] : ["in","out"];
  const expected = homes.flatMap(id => directions.map(d => id + "-" + d));
  assert.deepEqual(run.a.passage.map(r => r.id + "-" + r.direction), expected);
  let frames = 0, hidden = 0;
  const legs = run.a.passage.map(p => {
    const {rows, direction: route, id, hz} = p;
    assert(hz === 30 && rows.length >= 15);
    assert.equal(p.table,"simStep,renderFrame,relativeZ,avatarInside,boomM,cameraStepM,angleDeg,leafDistanceM,leafContainsLens,nearClips,centralHit,grounded,avatarLayer");
    const crossing = ["in","out"].includes(route);
    assert.equal(rows[0][3], +(route === "out"));
    assert.equal(rows.at(-1)[3], +(route === "in"));
    if(route === "approach") assert(rows[0][2] >= 3.40 && rows[0][4] > 6.24 && rows.at(-1)[2] < 1.15);
    if(route === "leave") assert(rows.at(-1)[2] >= 3.40 && rows.at(-1)[4] > 6.24 && rows[0][2] < 1.15);
    if(route === "in") assert(rows[0][2] > .9 && rows.at(-1)[2] < -1.95);
    if(route === "out") assert(rows[0][2] < -1.1 && rows.at(-1)[2] > .85);
    let delta = 0, movement = 0, angle = 0, transitions = 0, crossingM = null;
    for(let i=0; i<rows.length; i++) {
      const row = rows[i], prev = rows[i-1];
      assert(row.length === 13 && row.every(Number.isFinite));
      const [step,frame,,inside,boom,move,deg,gap,impact,clips,centre,grounded,avatar] = row;
      assert(grounded === 1 && impact === 0 && clips === 0 && centre === 0 && gap > 0);
      assert(boom > 0 && boom <= 6.251 && move >= 0 && deg >= 0);
      if (avatar !== 1) hidden++;
      if(prev) {
        assert.equal(step, prev[0]+2, "simulation skipped");
        assert.equal(frame, prev[1]+1, "renderer skipped");
        if(inside !== prev[3]) { transitions++; crossingM = move; }
        delta = Math.max(delta, Math.abs(boom - prev[4]));
      }
      angle = Math.max(angle, deg);
      movement = Math.max(movement, move);
    }
    assert.equal(transitions, +crossing);
    near(delta,p.maxBoomChangeM); near(movement,p.maxMoveM); near(angle,p.maxAngleDeg);
    near(Math.min(...rows.map(r => r[7])), p.minDoorGapM);
    near(p.maxAngleDeg*hz,p.peakDegPerSec);
    assert.equal(p.intersections+p.nearHits+p.centralHits,0);
    if(candidate) {
      assert(movement < caps.maxMoveM && delta < caps.maxBoomChangeM && angle < caps.maxYawOrPitchDeg);
      if(crossing) {
        const name = id + "-" + route;
        assert.equal(p.picture.name,name);
        const png=readFileSync(join(run.path,name + ".png"));
        assert.equal(sha(png), p.picture.sha256);
        assert.equal(png.subarray(0,8).toString("hex"),"89504e470d0a1a0a");
      }
    } else assert(crossingM >= 3.55 && delta > 3.42);
    frames += rows.length;
    return {id,route,frames:rows.length,crossingM,moveM:movement,boomChangeM:+delta.toFixed(6),peakDegPerSec:p.peakDegPerSec,minGapM:p.minDoorGapM,view:p.picture};
  });
  if(candidate) assert.equal(hidden,0); else assert(hidden>0);
  return {sha:run.sha,frames,hidden,steps:run.a.trace.steps,restoreMm:run.a.cold.map(r=>r.errMm),legs};
};
console.log(JSON.stringify({
  schema:"windstars.rustic.portal/1",
  scope:"Two S101 houses; straight neutral-yaw open-door entry and backing out; separate closed-door approach and leave. Simulated 30 Hz RAF; not a frame-rate benchmark. 11x7 lens rays per sample vs current leaf; no G furniture.",
  caps, before:summarize(before,false), after:summarize(after,true),
  status:"PASS scoped only", admission:"HOLD", android:"NOT RUN",
},null,2));
