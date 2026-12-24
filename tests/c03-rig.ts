import { test } from "node:test";
import assert from "node:assert/strict";
import {
  AnimationClip,
  Group,
  QuaternionKeyframeTrack,
  VectorKeyframeTrack,
  Vector3,
} from "three";
import { MotionSample } from "../src/animation/motion";
import { mapRotations } from "../src/animation/clips";
import { WingRig } from "../src/animation/wings";
import { blinkClosure } from "../src/animation/blink";
import {
  Expression,
  portraits,
  type Portrait,
} from "../src/animation/expression";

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

test("spar chain follows the shoulder and damps into an unpowered glide", () => {
  const wing = new WingRig(4);
  const crossings: number[][] = [[], []];
  const prev = [0, 0];
  let flutter = 0;
  for (let i = 0; i < 600; i++) {
    const joints = wing.update(i < 360 ? "flap" : "glide", 17, 1 / 120);
    const tip = joints.reduce((v, j) => v + j.flap, 0);
    [joints[0].flap, tip].forEach((v, j) => {
      if (i >= 120 && i < 360 && prev[j] <= 0 && v > 0) crossings[j].push(i);
      prev[j] = v;
    });
    if (i > 520) flutter = Math.max(flutter, Math.abs(tip));
  }
  const lag = crossings[0].map(
    (i) => (crossings[1].find((j) => j > i) ?? Infinity) - i,
  );
  assert(lag.length >= 2 && lag.slice(0, -1).every((n) => n >= 8 && n <= 19));
  assert(flutter < 0.061);
});

test("lift and wing twist are stable across render partitions and pause", () => {
  const sample = (hz: number) => {
    const rig = new WingRig(4);
    for (const vy of [0, 11, -17, 8])
      for (let i = 0; i < hz; i++) rig.update("flap", 16, 1 / hz, vy);
    const final = structuredClone(rig.update("flap", 16, 0, 8));
    assert.deepEqual(rig.update("brake", 16, 0), final);
    return final;
  };
  const ref = sample(120);
  for (const hz of [10, 15, 20, 30, 60]) {
    const angles = sample(hz);
    for (let i = 0; i < ref.length; i++)
      for (const key of ["flap", "twist", "fold", "sweep"] as const)
        assert(Math.abs(angles[i][key] - ref[i][key]) < 1e-7, hz + "Hz " + key);
  }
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

test("portrait previews reset all channels and clamp look targets", () => {
  const e = new Expression();
  for (const key of Object.keys(portraits) as Portrait[]) {
    e.preview(key);
    assert.deepEqual(
      [...e.mood.toArray(), ...e.gaze.toArray()],
      portraits[key],
    );
  }
  e.look(-2, 1.5);
  assert.deepEqual(e.gaze.toArray(), [-1, 1, 0, 1]);
  e.reset();
  assert.deepEqual(
    [...e.mood.toArray(), ...e.gaze.toArray()],
    portraits.neutral,
  );
});

test("idle glances precede mouth movement and yield to attacks across frame rates", () => {
  for (const hz of [20, 30, 60, 120]) {
    const e = new Expression();
    const step = (
      time: number,
      action = "idle",
      turn = 0,
      speed = 0,
      vy = 0,
    ) => {
      for (let i = 0; i < Math.round(time * hz); i++)
        e.update(1 / hz, action, turn, speed, vy);
    };
    step(1.2);
    assert(e.gaze.x > 0.62 && e.mood.y === 0);
    step(0.4);
    assert(e.gaze.y > 0.3 && e.mood.y > 0.3 && e.mood.x === 0);
    step(1.4);
    assert(e.mood.x > 0.6 && e.mood.w > 0.32 && e.gaze.x < 0.01);
    step(0.3, "charge");
    assert(e.mood.z > 0.84 && e.mood.x < 0.02);
    step(0.9);
    assert(e.mood.z < 0.01 && e.gaze.x < 0.01);
    step(0.5, "turn", -5, 2);
    assert(e.gaze.x < -0.8);
    step(0.5, "run", 5, 2);
    assert(e.gaze.x > 0.8);
    step(0.4, "jump", 0, 0, 5);
    assert(e.gaze.y > 0.44);
    step(0.4, "air", 0, 0, -6);
    assert(e.gaze.y < -0.5);
    step(0.6, "glide");
    assert(e.mood.x > 0.7);
    step(1, "idle", 0, 0.5);
    assert(e.mood.x < 0.01);
    step(1.5);
    e.reset();
    step(0.1);
    assert.deepEqual(e.gaze.toArray(), [0, 0, 0, 0]);
  }
});

test("both lead legs continue from takeoff into contact without cycling in air", () => {
  for (const [phase, lead] of [
    [0.12, -1],
    [0.68, 1],
  ]) {
    const sample = new MotionSample();
    sample.phase = phase;
    const delta = new Vector3(0, 0, -4.62 / 60);
    for (const [action, vy] of [
      ["jump", 6],
      ["air", 1],
      ["fall", -4],
    ] as const) {
      sample.observe(1 / 60, delta, 0, action, false, vy, vy);
      assert.equal(sample.jumpLead, lead);
      assert.equal(sample.phase, phase);
    }
    sample.observe(1 / 60, delta, 0, "land", true, 0, -6);
    const u = (sample.phase + (lead < 0 ? 0.5 : 0)) % 1;
    assert(u < sample.contact);
    const touch = sample.phase;
    sample.observe(1 / 60, delta, 0, "land", true, 0, 0);
    assert(sample.phase > touch, "landing reset the stride a second time");
  }
});
