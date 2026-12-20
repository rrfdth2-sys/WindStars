import data from "./network.json";
import { readWater } from "./schema";
export const baseWater = readWater(data);
export function bodyById(id: string) {
  const b = baseWater.bodies.find((item) => item.id === id);
  if (!b) throw Error("缺少已有水体 " + id);
  return b;
}
export const crystal = bodyById("crystal-creek");
export function springCenter(d: number) {
  const p = crystal.points;
  for (let i = 1; i < p.length; i++) {
    const [x, , z] = p[i - 1],
      [a, , b] = p[i];
    if (d <= -b) return x + (a - x) * Math.max(0, (-d - z) / (b - z));
  }
  return p[p.length - 1][0];
}
export const springBank = crystal.points[0][1] + 0.029;
export const springDepth = (d: number) =>
  crystal.depth *
  Math.max(
    0,
    Math.min(
      1,
      (d + crystal.points[0][2]) * 0.5,
      (-crystal.points.at(-1)![2] - d) * 0.5,
    ),
  );
