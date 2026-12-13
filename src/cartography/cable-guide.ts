import * as T from "three";

/** The assessed reference is a continuous rope centre line.  The car floor,
 * gantry support points and raised cables all use this same curve. Its level
 * start and end align the doors with the pier, not the diagonal route chord. */
export class CableGuide extends T.Curve<T.Vector3> {
  arcLengthDivisions = 360;
  constructor(
    readonly a: T.Vector3,
    readonly b: T.Vector3,
  ) {
    super();
  }
  getPoint(t: number, out = new T.Vector3()) {
    const a = this.a,
      b = this.b;
    const x = T.MathUtils.smoothstep(t, 0, 1);
    const rise = Math.sin(Math.PI * t) * Math.min(54, a.distanceTo(b) * 0.26);
    // At each end keep the first few metres level, then ease into the line.
    const ease =
      T.MathUtils.smoothstep(t, 0, 0.035) *
      T.MathUtils.smoothstep(1 - t, 0, 0.035);
    const y = T.MathUtils.lerp(a.y, b.y, t) + rise;
    const terminal = t < 0.5 ? a.y : b.y;
    return out.set(
      T.MathUtils.lerp(a.x, b.x, x),
      T.MathUtils.lerp(terminal, y, ease),
      T.MathUtils.lerp(a.z, b.z, t),
    );
  }
}

// Integral of a half-cosine speed ramp with a constant-speed section.
// r is the fraction of travel time reserved for each end's ramp.
export function motorPosition(t: number, r: number): number {
  const integral = (u: number) =>
    u * 0.5 - (r / (2 * Math.PI)) * Math.sin((Math.PI * u) / r);
  if (t <= r) return integral(t) / (1 - r);
  if (t >= 1 - r) return 1 - integral(1 - t) / (1 - r);
  return (t - r / 2) / (1 - r);
}
