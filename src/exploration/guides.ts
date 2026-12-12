import { ensure } from "./common";
export type Grid = "none" | "thirds" | "center" | "both";
export type Line = readonly [number, number, number, number];
export function guideLines(grid: Grid): readonly Line[] {
  ensure(["none", "thirds", "center", "both"].includes(grid), "invalid grid");
  const lines: Line[] = [];
  if (grid === "thirds" || grid === "both")
    for (const n of [1 / 3, 2 / 3]) lines.push([n, 0, n, 1], [0, n, 1, n]);
  if (grid === "center" || grid === "both")
    lines.push([0.47, 0.5, 0.53, 0.5], [0.5, 0.47, 0.5, 0.53]);
  return lines;
}
