import type { Way } from "../../src/cartography/region";
import type { Point } from "../../src/cartography/layout";
import {
  isBridge,
  trace,
  distance,
  edges,
  onSpan,
} from "../../src/cartography/paths";
import { indexOf, paints } from "../../src/cartography/region";
import { LEGACY_EDGE } from "../../src/cartography/exterior";
import { spanStations } from "../../src/cartography/bank-span";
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
    bearing = route.profile ? spanStations(nodes) : undefined,
    points = bearing?.points ?? trace(nodes, route.tension);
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
      p[1] = mm(terrain.y(x, z) + (route.surface === "earth-v1" ? 0 : 0.055));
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
    ...(route.surface ? { surface: route.surface } : {}),
    ...(bearing ? { span: bearing.span } : {}),
    color:
      route.surface === "earth-v1"
        ? paints.earth
        : (route.color ?? colors[kind]),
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

/** Surveyed centreline and nominal width in metres. Paint only the exact
 * footprint; 1 m vertices and triangle interpolation provide edge feathering.
 * Do not touch heights, old shading samples, reserved surfaces or the apron. */
export function earthTrail(way: Way, terrain: Terrain, findings: Finding[]) {
  if (way.surface !== "earth-v1" || way.kind !== "path") return;
  const { field } = terrain,
    r = way.width / 2;
  const stamps = new Set<number>();
  for (let i = 1; i < way.points.length; i++) {
    const a = way.points[i - 1],
      b = way.points[i];
    const xmax = Math.max(a[0], b[0]) + r,
      zmax = Math.max(a[2], b[2]) + r;
    for (let x = Math.ceil(Math.min(a[0], b[0]) - r); x <= xmax; x++)
      for (let z = Math.ceil(Math.min(a[2], b[2]) - r); z <= zmax; z++) {
        if (onSpan(x, z, a, b).d > r) continue;
        if (Math.max(Math.abs(x), Math.abs(z)) <= LEGACY_EDGE + 2) continue;
        const j = indexOf(field.bounds, x, z),
          tint = field.tints[j];
        if (
          !terrain.inside(x, z) ||
          field.heights[j] == null ||
          (tint !== undefined && tint !== paints.earth && tint !== paints.grass)
        ) {
          findings.push({
            level: "error",
            item: way.id,
            code: "TRAIL_CONFLICT",
            msg: "土路穿过保留地表或缺少实体地形",
            at: [x, terrain.y(x, z), z, "L0"],
          });
          return;
        }
        stamps.add(j);
      }
  }
  // Do not allow the seam protection above to leave the main trace unpainted.
  const gap = way.points.find(
    ([x, , z]) =>
      !stamps.has(indexOf(field.bounds, Math.round(x), Math.round(z))),
  );
  if (gap) {
    findings.push({
      level: "error",
      item: way.id,
      code: "TRAIL_GAP",
      msg: "土路中心线进入旧区保护带或缺少地表颜色",
      at: gap,
    });
    return;
  }
  for (const j of stamps) field.tints[j] = paints.earth;
}
