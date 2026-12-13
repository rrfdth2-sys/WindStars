import { routes, layout, networkId, type Feature } from "./layout";
import type { Layer } from "../core/protocol";
export const terraces = layout.features.filter((f) => f.kind === "island");
// Approach side is in world Z, not travel direction. Piers face the bank;
// the same points drive UI, physical transfer, discovery, and save recovery.
const timetable: Record<string, [string, string, number][]> = {
  "ore-lift": [
    ["矿脉下站", "上行到银松林", -1],
    ["银松林站", "下行到矿脉", -1],
  ],
  "ridge-cable": [
    ["古镇索道", "上行到听云栈道", 1],
    ["听云索道", "下行到流灯古镇", -1],
  ],
  "azure-lift": [
    ["栈道升降台", "上行到流芳花园", 1],
    ["花园升降台", "下行到听云栈道", 1],
  ],
  constellation: [
    ["观澜港", "前往浮光岛", 1],
    ["浮光港", "观澜港 / 天衡港", -1],
    ["天衡港", "前往浮光岛", -1],
  ],
};
export type Station = {
  id: string;
  line: Feature;
  index: number;
  title: string;
  dest: string;
  x: number;
  y: number;
  z: number;
  layer: Layer;
  side: number;
  number: number;
};
let n = 0;
export const stations: Station[] = routes.flatMap((line) =>
  line.points.map(([x, y, z, layer], index) => {
    const [title, dest, side] = timetable[line.id]?.[index] ?? [
      line.title + " " + (index + 1) + " 站",
      "",
      line.kind === "cable" && !index ? 1 : -1,
    ];
    return {
      line,
      index,
      id: networkId(line.id + "-" + index),
      title,
      dest,
      x,
      y: y + 0.082,
      z: z + side * 3.55,
      layer,
      side,
      number: ++n,
    };
  }),
);
export const stopsOf = (line: Feature) =>
  stations.filter((s) => s.line === line);
export const stationById = (id: string) =>
  stations.find((stop) => stop.id === id);
export function terraceAt(p: { x: number; y: number; z: number }) {
  return terraces.find((f) => {
    const [x, y, z] = f.points[0];
    return (
      Math.abs(p.y - y) < 6 &&
      Math.hypot(x - p.x, z - p.z) < (f.width ?? 9) + 0.2
    );
  });
}
