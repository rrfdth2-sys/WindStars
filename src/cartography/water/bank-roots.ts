// V1: conservative terrestrial-root exclusion, in metres. A read-only cache
// of the host's STATIC L0 survey (not W11, no buoyancy, no S4 state writes).
// Explicit water plants are rendered elsewhere and are not in these masks.
import type { Scene } from "three";
import type { waters } from "./map";
import { oldWorld, insideRing } from "../exterior";
import { reserveMeadow, type MeadowMask } from "../../nature";
type S4 = typeof waters;
type Port = S4["ports"][number];

// 0.25 m bins. Include all neighbouring bins: meadow blades are splayed
// by up to .13 m from the seed with another .044 m root half-diagonal.
// Derive the clip and sample from S4 itself, including the receiver side.
export function bankMask(field: S4, port: Port) {
  const pitch = 0.25,
    { body, target, ring } = port;
  const xs = body.points.map((p) => p[0]),
    zs = body.points.map((p) => p[2]);
  const edge = Math.max(body.width, target.width) / 2 + 1;
  const bounds: MeadowMask["bounds"] = [
    Math.min(...xs) - edge,
    Math.min(...zs) - edge,
    Math.max(...xs) + edge,
    Math.max(...zs) + edge,
  ];
  const width = Math.ceil((bounds[2] - bounds[0]) / pitch) + 4;
  const depth = Math.ceil((bounds[3] - bounds[1]) / pitch) + 4;
  // Cache on first access; no huge dense allocation for a long diagonal.
  // Low bits: 0 unknown / 1 dry / 2 wet. High: 4 keep / 8 suppress.
  const blocks = new Map<number, Uint8Array>();
  let samples = 0;
  function chunk(n: number) {
    const k = n >>> 10;
    let block = blocks.get(k);
    if (!block) {
      block = new Uint8Array(1024);
      blocks.set(k, block);
    }
    return block;
  }
  if (!Number.isSafeInteger(width * depth) || width * depth > 0xffffffff)
    throw Error("bank survey outside grid budget");
  function wet(i: number, j: number) {
    const n = j * width + i,
      a = chunk(n),
      k = n & 1023;
    if (!(a[k] & 3)) {
      const x = bounds[0] + (i - 1.5) * pitch,
        z = bounds[1] + (j - 1.5) * pitch;
      const col = field.surface(x, z, 0);
      samples++;
      a[k] |=
        col && (col.body === body || col.body === target) && col.depth > 0
          ? 2
          : 1;
    }
    return Boolean(a[k] & 2);
  }
  const mask: MeadowMask = {
    bounds,
    contains(x, z) {
      if (
        x < bounds[0] ||
        x > bounds[2] ||
        z < bounds[1] ||
        z > bounds[3] ||
        oldWorld(x, z) ||
        !insideRing(ring, x, z)
      )
        return false;
      const i = 2 + Math.floor((x - bounds[0]) / pitch),
        j = 2 + Math.floor((z - bounds[1]) / pitch);
      const n = j * width + i,
        a = chunk(n),
        k = n & 1023;
      if (!(a[k] & 12)) {
        let hit = wet(i, j);
        for (let u = i - 1; !hit && u <= i + 1; u++)
          for (let v = j - 1; !hit && v <= j + 1; v++) hit = wet(u, v);
        a[k] |= hit ? 8 : 4;
      }
      return Boolean(a[k] & 8);
    },
  };
  return { mask, stats: () => ({ pitch, samples, bytes: blocks.size * 1024 }) };
}

export function shieldBanks(scene: Scene, field: S4) {
  const handles: ReturnType<typeof reserveMeadow>[] = [];
  const release = () => {
    while (handles.length) handles.pop()!.release();
  };
  try {
    for (const port of field.ports)
      handles.push(reserveMeadow(scene, bankMask(field, port).mask));
  } catch (e) {
    release();
    throw e;
  }
  return release;
}
