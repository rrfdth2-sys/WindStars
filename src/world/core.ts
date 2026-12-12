import { area } from "../land.ts";
import {
  baseIslands,
  baseSites,
  baseStars,
  layers,
  worldId,
  worldLimit,
  type Layer,
} from "./base.ts";

export type Vec3 = [number, number, number];
export type Point = { x: number; y: number; z: number };
export type Location = { regionId: string; layer: Layer; local: Vec3 };
export type Region = {
  id: string;
  name: string;
  layer: Layer;
  origin: Vec3;
  /** Local minXYZ and maxXYZ in metres. */
  bounds: [number, number, number, number, number, number];
};
export const idPattern = /^[a-z][a-z0-9-]*(?:\.[a-z0-9][a-z0-9-]*)+$/;
export const validId = (id: unknown): id is string =>
  typeof id === "string" && id.length <= 96 && idPattern.test(id);

export const tileSize = 32;
export function chunksAround(x: number, z: number) {
  const a = Math.floor(x / tileSize),
    b = Math.floor(z / tileSize);
  const tiles = new Map<string, [number, number]>();
  for (let i = a - 1; i <= a + 1; i++)
    for (let j = b - 1; j <= b + 1; j++)
      tiles.set(i + "," + j, [i * tileSize, j * tileSize]);
  return tiles;
}

export function inside({ origin, bounds }: Region, p: Point) {
  const x = p.x - origin[0],
    y = p.y - origin[1],
    z = p.z - origin[2];
  return (
    x >= bounds[0] &&
    y >= bounds[1] &&
    z >= bounds[2] &&
    x <= bounds[3] &&
    y <= bounds[4] &&
    z <= bounds[5]
  );
}
export function inWorld(p: Point) {
  return (
    Math.abs(p.x) <= worldLimit &&
    Math.abs(p.z) <= worldLimit &&
    p.y >= -13 &&
    p.y <= 165
  );
}

// Build a complete candidate before switching content. A failed registration
// cannot touch the live world's ID table, colliders, meshes or save.
export class WorldCore {
  readonly id = worldId;
  readonly regions = new Map<string, Region>();
  readonly additions: readonly Region[];
  constructor(extra: readonly Region[] = []) {
    const ids = new Set([...baseStars, ...baseIslands].map((o) => o.id));
    for (const site of baseSites) {
      const { id, name, layer, x, z, y = 0 } = site;
      this.regions.set(id, {
        id,
        name,
        layer,
        origin: [x, y, z],
        bounds: [
          -worldLimit - x,
          -13 - y,
          -worldLimit - z,
          worldLimit - x,
          165 - y,
          worldLimit - z,
        ],
      });
      ids.add(id);
    }
    this.additions = structuredClone(extra);
    for (const region of this.additions) {
      const { id, layer, bounds, origin } = region;
      if (!validId(id) || id.startsWith("base.") || ids.has(id))
        throw Error("区域 ID 冲突或无效 · " + id);
      if (
        !layers.includes(layer) ||
        origin.length !== 3 ||
        bounds.length !== 6 ||
        !origin.every(Number.isFinite) ||
        !bounds.every(Number.isFinite) ||
        origin.some((_, i) => bounds[i] >= bounds[i + 3])
      )
        throw Error("无效区域坐标 · " + id);
      this.regions.set(id, region);
      ids.add(id);
    }
  }
  locate(p: Point): Location {
    const extra = this.additions.find((r) => inside(r, p));
    const isle = baseIslands.some(
      (o) => p.y >= o.y - 0.35 && Math.hypot(p.x - o.x, p.z - o.z) <= o.r,
    );
    const site = baseSites[isle ? 2 : area(p.x, p.z, p.y)];
    const { id, layer, origin } = extra ?? this.regions.get(site.id)!;
    return {
      regionId: id,
      layer,
      local: [p.x - origin[0], p.y - origin[1], p.z - origin[2]],
    };
  }
  resolve({ regionId, layer, local }: Location): Point | undefined {
    const region = this.regions.get(regionId);
    if (
      !region ||
      region.layer !== layer ||
      local.length !== 3 ||
      !local.every(Number.isFinite)
    )
      return;
    const [x, y, z] = region.origin;
    const p = { x: x + local[0], y: y + local[1], z: z + local[2] };
    if (inWorld(p) && inside(region, p) && this.locate(p).regionId === regionId)
      return p;
  }
}
