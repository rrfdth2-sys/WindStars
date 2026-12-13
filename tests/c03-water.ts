import assert from "node:assert/strict";
import { test } from "node:test";
import { Traversal, defaultConfig, add, vec } from "../src/traversal/index";
import { stepSwim } from "../src/traversal/swim";
const cfg = {
  ...defaultConfig,
  characterHeight: 1.72,
  swim: {
    ...defaultConfig.swim,
    diveAccel: 24,
    floatSubmersion: 0.37,
    speed: 3.54,
    enterAt: 0.23,
    exitAt: 0.15,
  },
};
const controls = {
  moveX: 0,
  moveY: 1,
  ascend: 0,
  yaw: 0,
  boost: false,
  wantsGlide: false,
  wantsFly: false,
  turn: 0,
  pitch: 0,
};
test("two thrust maxima per stroke, drag on release", () => {
  const push = (phase: number) =>
    -stepSwim(vec(), 0.37, vec(), controls, 1 / 120, cfg, phase).z;
  assert(push(0.26) > push(0.01));
  assert(Math.abs(push(0.76) - push(0.26)) < 1e-8);
  const coast = stepSwim(
    vec(0, 0, -3),
    0.37,
    vec(),
    { ...controls, moveY: 0 },
    1 / 60,
    cfg,
  ).z;
  assert(coast > -3 && coast < -2.8);
});
test("dive, trim, ascent and coast at 10, 30, 60 and 120 Hz", () => {
  const paths = [10, 30, 60, 120].map((hz) => {
    const t = new Traversal(cfg);
    let p = vec(0, -0.6364, 0),
      minY = 0,
      maxY = -100;
    for (let i = 0; i < 6 * hz; i++) {
      const sec = i / hz;
      const input = {
        ...controls,
        ascend: sec < 1 ? -1 : sec < 2 ? 0 : 1,
        moveY: sec < 4 ? 1 : 0,
      };
      const c = t.step(
        1 / hz,
        input,
        {
          position: p,
          wind: vec(),
          water: { surfaceY: 0 },
          groundDistance: 20,
        },
        "swim",
      );
      p = add(p, c.displacement);
      t.commit(c.displacement, false);
      minY = Math.min(minY, p.y);
      maxY = Math.max(maxY, p.y);
    }
    console.log({ hz, p, minY, maxY });
    assert(minY < -3 && maxY < -0.4 && Math.abs(p.y + 0.6364) < 0.035);
    return p.z;
  });
  assert(Math.max(...paths) - Math.min(...paths) < 0.04);
});
