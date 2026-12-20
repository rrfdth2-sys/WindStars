/** Absolute world metres, X east / Z south. The old border includes its edge.
 * Ring is open (no repeated vertex); both endpoints form the shared seam.
 * AABB is storage only. No map projection, region lookup or movement by AABB. */
export type XZ = [number, number];
export type Exterior = {
  version: 1;
  ring: XZ[];
  seam: [XZ, XZ];
};
export const LEGACY_EDGE = 248;
export const RENDER_EDGE = 260;
export const oldWorld = (x: number, z: number) =>
  Math.max(Math.abs(x), Math.abs(z)) <= LEGACY_EDGE;
export function insideRing(ring: XZ[], x: number, z: number): boolean {
  if (!Number.isFinite(x) || !Number.isFinite(z)) return false;
  let hit = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [a, b] = ring[j],
      [c, d] = ring[i];
    const cross = (c - a) * (z - b) - (d - b) * (x - a);
    if (
      Math.abs(cross) < 1e-8 &&
      x >= Math.min(a, c) &&
      x <= Math.max(a, c) &&
      z >= Math.min(b, d) &&
      z <= Math.max(b, d)
    )
      return true;
    if (b > z !== d > z && x < a + ((z - b) * (c - a)) / (d - b)) hit = !hit;
  }
  return hit;
}
export function edgeDistance(
  ring: XZ[],
  x: number,
  z: number,
  open = false,
): number {
  let d2 = Infinity;
  for (let i = 0; i < ring.length - (open ? 1 : 0); i++) {
    const [a, b] = ring[i],
      [c, d] = ring[(i + 1) % ring.length];
    const u = c - a,
      v = d - b;
    const t = Math.max(
      0,
      Math.min(1, ((x - a) * u + (z - b) * v) / (u * u + v * v || 1)),
    );
    d2 = Math.min(d2, (x - a - t * u) ** 2 + (z - b - t * v) ** 2);
  }
  return Math.sqrt(d2);
}
export const insideWorld = (
  x: number,
  z: number,
  exteriors: readonly Exterior[],
) => oldWorld(x, z) || exteriors.some((e) => insideRing(e.ring, x, z));
export function areaM2(ring: XZ[]) {
  let a = 0;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++)
    a += ring[j][0] * ring[i][1] - ring[j][1] * ring[i][0];
  return Math.abs(a) / 2;
}
/** Clip a single short player/free-camera step to the contiguous part of the
 * union. Slide on one axis rather than teleporting to the nearest vertex.
 * Never project a position in a concave notch onto a disconnected arm. */
export function allowedStep(
  x: number,
  z: number,
  dx: number,
  dz: number,
  exteriors: readonly Exterior[],
): XZ {
  const fits = (u: number, v: number) => insideWorld(x + u, z + v, exteriors);
  if (fits(dx, dz)) return [dx, dz];
  if (dx && fits(dx, 0)) return [dx, 0];
  if (dz && fits(0, dz)) return [0, dz];
  let lo = 0,
    hi = 1;
  for (let i = 0; i < 12; i++) {
    const mid = (lo + hi) / 2;
    if (fits(mid * dx, mid * dz)) lo = mid;
    else hi = mid;
  }
  return [dx * lo, dz * lo];
}
