import { test } from "node:test";
import assert from "node:assert/strict";
import {
  AnimationClip,
  Group,
  QuaternionKeyframeTrack,
  VectorKeyframeTrack,
} from "three";
import { mapRotations } from "../src/animation/clips";
import { WingRig } from "../src/animation/wings";
import { blinkClosure } from "../src/animation/blink";

test("upper mask maps rotations without changing the source or importing displacement", () => {
  const actor = new Group();
  for (const name of ["arm1", "calf1"]) {
    const node = new Group();
    node.name = name;
    actor.add(node);
  }
  const source = new AnimationClip("example", 1, [
    new VectorKeyframeTrack("root.position", [0, 1], [0, 0, 0, 0, 1, 0]),
    ...["A", "K"].map(
      (name) =>
        new QuaternionKeyframeTrack(
          name + ".quaternion",
          [0, 1],
          [0, 0, 0, 1, 0, 0, 1, 0],
        ),
    ),
  ]);
  const mapped = mapRotations(
    source,
    actor,
    "climb",
    { A: "arm1", K: "calf1" },
    "upper",
  );
  assert.deepEqual(
    mapped.tracks.map((t) => t.name),
    ["arm1.quaternion"],
  );
  assert.equal(source.tracks[1].name, "A.quaternion");
  assert.throws(() => mapRotations(source, actor, "bad", { K: "root" }));
  assert.throws(() =>
    mapRotations(source, actor, "bad", { A: "arm1", K: "arm1" }),
  );
});

test("wing loading increases climb frequency and folds for dive", () => {
  const sample = (vy: number) => {
    const rig = new WingRig(1);
    let crossings = 0,
      prev = 0,
      max = 0,
      fold = 0;
    for (let i = 0; i < 300; i++) {
      const [p] = rig.update("flap", 15, 1 / 60, vy, 0);
      if (i > 60 && p.flap > 0 && prev <= 0) crossings++;
      max = Math.max(max, Math.abs(p.flap));
      prev = p.flap;
      fold = p.fold;
    }
    return { crossings, max, fold };
  };
  const climb = sample(11),
    dive = sample(-17),
    cruise = sample(0);
  console.log({ climb, cruise, dive });
  assert(
    climb.crossings > cruise.crossings && cruise.crossings > dive.crossings,
  );
  assert(dive.fold > cruise.fold && dive.max < cruise.max);
});

test("blink closes completely even at 20 Hz, opens more slowly and repeats without drift", () => {
  for (const hz of [20, 30, 60, 120]) {
    for (const offset of [0, 0.25, 0.5, 0.75]) {
      let holds = 0,
        previous = 0;
      for (let frame = 0; frame < 24 * hz; frame++) {
        const time = (frame + offset) / hz;
        const current = blinkClosure(time);
        assert(current >= 0 && current <= 1);
        assert(Math.abs(current - blinkClosure(24 + time)) < 1e-10);
        if (current === 1 && previous < 1) holds++;
        previous = current;
      }
      assert.equal(holds, 6);
      assert.equal(previous, 0);
    }
  }
  assert.equal(blinkClosure(2.19), 1);
  assert.equal(blinkClosure(2.4), 0);
  // Equidistant from the two ends of the closed hold.
  assert(blinkClosure(2.221 + 0.06) > blinkClosure(2.169 - 0.06));
});
