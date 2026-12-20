import type { Habitat, WaterPlan, XYZ, Position } from "./schema";
import type { Column } from "./field";
export type Field = {
  plan: WaterPlan;
  sample: (p: Position, time?: number, above?: number) => Column | null;
};
export function sequence(seed: number, key: string) {
  let s = seed >>> 0;
  for (const c of key) s = Math.imul(s ^ c.charCodeAt(0), 16777619) >>> 0;
  return () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296;
}
export type Plant = {
  at: XYZ;
  lean: [number, number];
  angle: number;
  height: number;
  alga: boolean;
};
export type Resident = {
  at: XYZ;
  angle: number;
  size: number;
  phase: number;
  special: boolean;
};
// Generated once for the game or the authoring preview. Site-specific seeds
// allow local changes without reshuffling the remainder of the world.
export function stock(field: Field, h: Habitat) {
  const b = field.plan.bodies.find((v) => v.id === h.body);
  if (!b || b.kind === "waterfall" || b.ecology === "none")
    throw Error(h.id + " 不支持生态");
  const rnd = sequence(field.plan.seed, h.id),
    [cx, cy, cz] = h.at;
  const plants: Plant[] = [],
    fish: Resident[] = [];
  const luminous = b.ecology === "glow" || !!h.glow;
  const blocked = (x: number, z: number, pad: number) =>
    b.obstacles?.some(([a, c, r]) => Math.hypot(x - a, z - c) < r + pad);
  const budget = Math.round(h.plants * (b.density ?? 1)),
    school = Math.round(h.fish * (b.density ?? 1));
  for (let i = 0; i < budget * 4 && plants.length < budget; i++) {
    const a = rnd() * Math.PI * 2,
      r = h.radius * Math.sqrt(rnd()) * 1.19,
      x = cx + Math.cos(a) * r,
      z = cz + Math.sin(a) * r;
    const w = field.sample({ x, y: b.points[0][1] - 0.05, z });
    if (!w || w.body !== b || w.depth < 0.21 || blocked(x, z, -0.06)) continue;
    const flow = field.sample({ x, y: w.bedY + 0.13, z })?.current ?? w.current;
    const speed = Math.hypot(flow.x, flow.z);
    const light = Math.exp(-(0.08 + 0.18 * b.turbidity) * w.depth);
    const alga =
      speed > 1.2 ||
      (!luminous && light < 0.34 && rnd() < 0.42) ||
      rnd() < 0.16;
    const size = alga
      ? 0.23 + rnd() * 0.23
      : Math.min(
          2.25,
          (0.44 + rnd() * 1.55) * (0.63 + light) * (0.8 - 0.16 * speed),
        );
    plants.push({
      at: [x, w.bedY - 0.06, z],
      angle: rnd() * 6.28,
      height: Math.min(w.depth * 0.78, size),
      alga,
      lean: [flow.x, flow.z],
    });
  }
  for (let i = 0; i < school * 6 && fish.length < school; i++) {
    const a = rnd() * Math.PI * 2,
      r = h.radius * 0.65 * Math.sqrt(rnd()),
      x = cx + Math.cos(a) * r,
      z = cz + Math.sin(a) * r;
    const col = field.sample({ x, y: cy, z });
    if (!col || col.body !== b || col.depth < 1.06 || blocked(x, z, 0.53))
      continue;
    const y = Math.max(
      col.bedY + 0.4,
      Math.min(col.surfaceY - 0.45, cy + (rnd() - 0.5) * 1.25),
    );
    const special = luminous && fish.length % 5 === 0;
    fish.push({
      at: [x, y, z],
      size: (special ? 0.84 : 0.48) + rnd() * 0.23,
      phase: rnd() * 6.28,
      angle: a + Math.PI / 2,
      special,
    });
  }
  return { h, b, luminous, fish, plants };
}
