// Opt-in station survey. This is not a second water plan and cannot expand API-1.
import { insideRing, oldWorld, RENDER_EDGE, type Exterior } from "../exterior";
import { sample, type Field } from "../region";
import type { Body, WaterPlan, XYZ } from "./schema";

export type TributarySettings = { version: 1; source: "spring"; title: string };
export type Tributary = TributarySettings & {
  id: string;
  flowTo: string;
  points: XYZ[];
  /** metre bed elevation, design width at bankfull, bankfull depth */
  sections: [number, number, number][];
};

export function checkTributary(
  s: Tributary,
  exterior: Exterior,
  field: Field,
  base: WaterPlan,
) {
  const target = base.bodies.find((b) => b.id === s.flowTo);
  if (
    !target ||
    target.kind !== "river" ||
    target.layer !== "L0" ||
    target.bed !== "terrain"
  )
    throw Error("Missing L0 river inlet");
  if (
    s.version !== 1 ||
    s.source !== "spring" ||
    typeof s.title !== "string" ||
    !s.title.trim() ||
    s.title.length > 40 ||
    typeof s.id !== "string" ||
    !/^[a-z][a-z0-9-]{0,38}$/.test(s.id) ||
    base.bodies.some((b) => b.id === s.id) ||
    !Array.isArray(s.points) ||
    s.points.length < 2 ||
    s.points.length > 128 ||
    !Array.isArray(s.sections) ||
    s.sections.length !== s.points.length
  )
    throw Error("Invalid spring survey");
  const [u, v] = exterior.seam;
  const axis = u[0] === v[0] ? 0 : 2,
    lateral = axis === 0 ? 2 : 0,
    sign = Math.sign(u[axis === 0 ? 0 : 1]);
  const inlet = target.points[0],
    station = sign * inlet[axis];
  if (
    station > RENDER_EDGE ||
    station <= Math.abs(u[axis === 0 ? 0 : 1]) ||
    sign * target.points[1][axis] >= station
  )
    throw Error("River inlet outside joining strip");
  let width = 0,
    depth = 0;
  for (const [i, p] of s.points.entries()) {
    const sec = s.sections[i];
    if (
      !Array.isArray(p) ||
      p.length !== 3 ||
      !p.every(Number.isFinite) ||
      !Array.isArray(sec) ||
      sec.length !== 3 ||
      !sec.every(Number.isFinite) ||
      sec[1] <= 0 ||
      sec[1] > 60 ||
      sec[2] <= 0 ||
      sec[2] > 12 ||
      p[1] - sec[0] <= 0.009 ||
      p[1] - sec[0] >= sec[2] ||
      oldWorld(p[0], p[2]) ||
      !insideRing(exterior.ring, p[0], p[2]) ||
      sign * p[axis] < station ||
      (i < s.points.length - 1 && sign * p[axis] === station)
    )
      throw Error("Invalid station");
    width = Math.max(width, sec[1]);
    depth = Math.max(depth, sec[2]);
    if (!i) continue;
    const [x, y, z] = s.points[i - 1],
      bed = s.sections[i - 1][0],
      n = Math.ceil(Math.hypot(p[0] - x, p[2] - z) * 4);
    if (p[1] > y || sec[0] >= bed || n < 4 || n > 4096)
      throw Error("Reverse or invalid tributary");
    let last = Infinity;
    for (let j = 0; j <= n; j++) {
      const t = j / n,
        a = x + (p[0] - x) * t,
        b = z + (p[2] - z) * t;
      const h = sample(field, a, b, () => NaN);
      if (
        !insideRing(exterior.ring, a, b) ||
        !Number.isFinite(h) ||
        h - last > 0.00100001 ||
        y + (p[1] - y) * t - h <= 0.009 ||
        Math.abs(h - (bed + (sec[0] - bed) * t)) > 0.01
      )
        throw Error("Broken tributary bed");
      last = h;
    }
  }
  const end = s.points.at(-1)!,
    prior = s.points.at(-2)!,
    next = target.points[1];
  if (
    Math.hypot(...end.map((n, i) => n - inlet[i])) > 1e-6 ||
    (end[0] - prior[0]) * (next[0] - end[0]) +
      (end[2] - prior[2]) * (next[2] - end[2]) <=
      0
  )
    throw Error("Unmatched river port");
  const body: Body = {
    id: s.id,
    title: s.title,
    kind: "creek",
    layer: "L0",
    bed: "terrain",
    points: s.points,
    width,
    depth,
    speed: target.speed,
    direction: [end[0] - prior[0], end[2] - prior[2]],
    next: target.id,
    clarity: target.clarity,
    turbidity: target.turbidity,
    wave: target.wave,
    ecology: "spring",
  };
  return { body, target, axis, lateral, sign, station, ring: exterior.ring };
}
export type TributaryPort = ReturnType<typeof checkTributary>;
