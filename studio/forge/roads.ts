import type { Way } from "../../src/cartography/region";
import type { Point } from "../../src/cartography/layout";
import { isBridge, trace, distance, edges } from "../../src/cartography/paths";
import type { Route, Finding } from "./spec";
import { mm, type Terrain } from "./terrain";
const colors = {
  path: 0xd9bb82,
  mountain: 0x957869,
  paving: 0xb2a69a,
  timber: 0xb87442,
  stone: 0x988d85,
  suspension: 0x956345,
};
export function survey(
  route: Route,
  terrain: Terrain,
  findings: Finding[],
): Way {
  const { id, title, kind, width, nodes } = route;
  const bridge = isBridge(route),
    points = trace(nodes, route.tension);
  const report = (
    code: string,
    msg: string,
    at: Point,
    level: "error" | "warning" = "error",
  ) => {
    if (!findings.some((f) => f.item === id && f.code === code))
      findings.push({ level, item: id, code, msg, at });
  };
  for (const [i, p] of points.entries()) {
    const [x, , z, l] = p;
    if (!terrain.inside(x, z, width / 2))
      report("WAY_OUTSIDE", "道路边缘超出区域", p);
    if ((route.drape ?? !bridge) && l === "L0")
      p[1] = mm(terrain.y(x, z) + 0.055);
    const t = i / (points.length - 1);
    p[1] = mm(
      p[1] -
        (route.sag ?? (kind === "suspension" ? 1 : 0)) *
          Math.sin(Math.PI * t) ** 2,
    );
    if (!i) continue;
    const prev = points[i - 1],
      len = distance(prev, p);
    if (len < 0.01 || Math.abs(p[1] - prev[1]) > len * (route.maxGrade ?? 0.6))
      report("GRADE", "过陡或样条退化，请移动控制点", p);
    if (l === "L0" && bridge && terrain.y(x, z) > p[1] + 0.13)
      report("DECK_BURIED", "桥面被地形穿过", p);
  }
  const way: Way = {
    drape: route.drape ?? !bridge,
    id,
    title,
    kind,
    width,
    points,
    support: route.support ?? 5,
    color: route.color ?? colors[kind],
  };
  const sides = edges(way);
  for (let i = 1; i < sides.length; i++) {
    const a = points[i - 1],
      b = points[i];
    for (const k of [0, 1]) {
      const A = sides[i - 1][k],
        B = sides[i][k];
      if ((B[0] - A[0]) * (b[0] - a[0]) + (B[2] - A[2]) * (b[2] - a[2]) <= 0)
        report("BEND", "弯道内缘折返，减小宽度或曲率", b);
      if (
        !bridge &&
        B[3] === "L0" &&
        Math.abs(terrain.y(B[0], B[2]) - B[1]) > 0.44
      )
        report("CROSS_SLOPE", "路侧高差较大，请复查横坡", B, "warning");
    }
  }
  return way;
}
