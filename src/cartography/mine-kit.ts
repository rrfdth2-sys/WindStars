// Parametric, static mine fittings. Coordinates come from the authoring
// record. No scene, physics object or asset loader lives in this generator.
import { offsetAt, walkingBand, type Fitting, type Bed } from "./geology";
type P = number[];
type Writer = {
  face: (p: P[], tag: number, tint: number) => void;
  glow: (at: P, color: number, r: number) => void;
  ore: (at: P, d: P, r: number, index: number) => void;
};
export function fitMine(
  f: Fitting, base: number, bed: Bed, out: Writer, preserveLegacy = false, raisedReplacement = false,
) {
  const { span } = f;
  function point(u: number, v: number, h: number) {
    const [x, z] = offsetAt(f, u, v);
    const y = !preserveLegacy
      ? h
      : f.kind === "brace"
        ? walkingBand + 0.19 + h * 0.31
        : walkingBand + 0.31 + h * 0.68;
    return [x, base + y, z];
  }
  // local longitudinal s, right a, vertical h. A raised or pitched course
  // is a single closed prism; emit vertex pairs, never an invisible box.
  const timber = 0x91533a,
    edge = 0xc08756,
    heart = 0x633843,
    iron = 0x394056,
    brass = 0xcb8a4a;
  const toMaterial = (c: number) =>
    c === iron || c === brass ? 6 : c === 0xffd48a ? 7 : 5;
  const course = (
    s: number,
    a: number,
    h: number,
    l: number,
    w: number,
    t: number,
    c: number,
    lift = 0,
    flare = 0,
    stretch = 0,
  ) => {
    const p: P[] = [];
    for (const j of [-1, 1])
      for (const [u, v] of [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ]) {
        p.push(
          point(
            s + u * (l + stretch * j) * 0.5,
            a + v * (w + flare * j) * 0.5,
            h + j * t * 0.5 + v * lift * 0.5,
          ),
        );
      }
    const tag = toMaterial(c);
    for (const [i, j, k, m] of [
      [0, 1, 2, 3],
      [4, 7, 6, 5],
      [0, 4, 5, 1],
      [1, 5, 6, 2],
      [2, 6, 7, 3],
      [3, 7, 4, 0],
    ])
      out.face([p[i], p[j], p[k], p[m]], tag, c);
  };
  function lamp(s: number, a: number, h: number, side: number) {
    // Clamp + hook, warm seeded pool baked into the common geometry.
    course(s, a + side * 0.15, h + 0.3, 0.089, 0.46, 0.069, iron);
    course(s, a, h + 0.21, 0.054, 0.054, 0.2, brass);
    course(s, a, h, 0.21, 0.21, 0.31, 0xffd48a, 0, 0.04, 0.04);
    course(s, a, h + 0.18, 0.34, 0.34, 0.1, iron, 0, -0.06, -0.06);
    course(s, a, h - 0.18, 0.25, 0.25, 0.065, brass);
    for (const i of [-1, 1])
      for (const j of [-1, 1])
        course(s + i * 0.108, a + j * 0.108, h, 0.025, 0.025, 0.35, brass);
    out.glow(point(s, a, h), 0xffb958, 2.52);
  }
  if (f.kind === "brace") {
    const lip = span * 0.5,
      h = 3.04;
    const ruin = bed.preset === "ruins";
    if (!raisedReplacement) {
    for (const side of [-1, 1]) {
      const a = side * lip;
      course(0, a, h * 0.5, 0.35, 0.31, h, ruin ? iron : timber);
      course(0, a, 0.18, 0.54, 0.55, 0.38, iron, 0, -0.057, -0.057);
      for (const at of [0.38, 1.98, h - 0.16]) {
        course(0, a, at, 0.39, 0.37, 0.114, iron);
        course(0, a, at + 0.028, 0.414, 0.388, 0.026, brass);
      }
      // Inner diagonal knee. Bottom end starts outside the walking tube.
      course(
        0,
        a - side * 0.47,
        h - 0.47,
        0.28,
        1.02,
        0.29,
        ruin ? brass : edge,
        -side * 0.87,
      );
      for (const k of [-1, 1]) {
        course(k * 0.198, a, h - 0.16, 0.07, 0.18, 0.16, brass);
        course(k * 0.201, a, 1.94, 0.055, 0.119, 0.102, brass);
      }
    }
    }
    // In the west refit this historic course remains an occupied,
    // collision-backed material shelf, not the vault bearing header.
    course(0, 0, h + 0.1, 0.47, span + 0.53, 0.32, ruin ? iron : timber);
    course(0, 0, h + 0.23, 0.49, span + 0.65, 0.073, ruin ? brass : edge);
    for (const k of [-1, 1])
      course(0, k * (lip - 0.88), h + 0.084, 0.492, 0.138, 0.39, iron);
    if (ruin)
      for (const k of [-1, 1])
        course(k * 0.257, 0, h + 0.06, 0.064, 0.62, 0.21, brass);
    const lit = bed.preset === "abandoned" ? 1 : -1;
    lamp(0, lit * (lip - 0.36), 1.61, lit);
    return;
  }
  // A short loading line with gauge, sleepers, end stops and one parked
  // flanged hopper. It intentionally does not register as a transit route.
  const gauge = 0.85,
    rad = 0.225;
  for (const sign of [-1, 1]) {
    const v = sign * gauge * 0.5;
    course(0, v, 0.066, span, 0.076, 0.092, iron);
    course(0, v, 0.112, span, 0.097, 0.027, brass);
    for (const side of [-1, 1])
      course(side * (span * 0.5 - 0.13), v, 0.2, 0.21, 0.23, 0.36, heart);
  }
  if (preserveLegacy) {
    // At floor level the original flat rock carries embedded guide rails
    // (material only). The real parked hopper is on a separate loading
    // gallery. Beam cheeks rise to the vault, leaving an open walk below.
    course(0, 0, -0.117, span + 0.15, 1.55, 0.20, timber);
    for (const side of [-1, 1]) {
      course(0, side * 0.76, -0.17, span + 0.27, 0.15, 0.23, edge);
      for (const s of [-span * 0.42, span * 0.42])
        course(s, side * 0.70, 0.98, 0.16, 0.17, 2.34, iron);
    }
  }
  const ties = Math.max(6, Math.round(span / 0.68));
  for (let i = 0; i < ties; i++)
    course(
      ((i + 0.5) * span) / ties - span * 0.5,
      0,
      0.01,
      0.17,
      1.36,
      0.046,
      i % 2 ? timber : heart,
    );
  const wheel = (
    s: number,
    a: number,
    r: number,
    depth: number,
    mat: number,
  ) => {
    const strip = (k: number, b: number) => {
      const theta = (k * Math.PI) / 6;
      return point(
        s + r * Math.cos(theta),
        a + depth * 0.5 * b,
        0.1255 + rad + r * Math.sin(theta),
      );
    };
    for (let k = 0; k < 12; k++) {
      out.face(
        [strip(k, -1), strip(k + 1, -1), strip(k + 1, 1), strip(k, 1)],
        6,
        mat,
      );
      if (k >= 1 && k <= 9 && k % 2 === 1)
        for (const b of [-1, 1]) {
          const face = [
            strip(0, b),
            strip(k, b),
            strip(k + 1, b),
            strip(k + 2, b),
          ];
          out.face(b < 0 ? face.reverse() : face, 6, mat);
        }
    }
  };
  for (const i of [-1, 1]) {
    course(i * 0.56, 0, 0.354, 0.135, 1.11, 0.135, iron);
    for (const j of [-1, 1]) {
      const a = j * gauge * 0.5;
      wheel(i * 0.56, a, rad, 0.137, iron);
      wheel(i * 0.56, a + j * 0.075, 0.114, 0.057, brass);
      wheel(i * 0.56, a - j * 0.078, rad + 0.025, 0.03, iron);
    }
  }
  course(0, 0, 0.582, 1.89, 1.15, 0.14, iron);
  for (let k = 0; k < 3; k++)
    course(
      0,
      0,
      0.745 + 0.201 * k,
      1.75 + 0.114 * k,
      1.05 + 0.072 * k,
      0.19,
      k === 1 ? timber : edge,
      0,
      0.072,
      0.114,
    );
  for (const i of [-1, 1])
    for (const j of [-1, 1]) {
      course(i * 0.63, j * 0.605, 0.973, 0.085, 0.078, 0.57, iron);
      course(i * 0.63, j * 0.653, 1.13, 0.05, 0.036, 0.05, brass);
    }
  course(0, 0, 1.285, 2.16, 1.34, 0.105, iron);
  course(0, 0, 1.344, 2.176, 1.354, 0.027, brass);
  course(0, 0, 1.38, 1.9, 1.11, 0.064, heart, 0, -0.069, -0.078);
  for (let k = 0; k < 11; k++) {
    const s = ((k % 4) - 1.5) * 0.39 + 0.11 * Math.sin(k * 24),
      a = (Math.floor(k / 4) - 1) * 0.29;
    const p = point(s, a, 1.28);
    const q = point(
      s + s * 0.29,
      a * 1.2,
      1.49 + 0.34 * (0.5 + 0.5 * Math.sin(k * 2.43)),
    );
    out.ore(
      p,
      q.map((v, i) => v - p[i]),
      0.14 + 0.036 * Math.cos(k * 8.54),
      k,
    );
  }
  // Signal post loading end.
  const end = span * 0.5 - 0.14;
  course(end, 0.56, 0.81, 0.15, 0.14, 1.64, heart);
  lamp(end, 0.245, 1.25, 1);
}
