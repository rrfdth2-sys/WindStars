import {
  layout,
  passage,
  type Point,
  type Feature,
} from "../../src/cartography/layout";
import { cellAt } from "../../src/cartography/cells";
import { footprintAt, walkingBand } from "../../src/cartography/geology";
import { wallMount } from "../../src/cartography/wall-mount";
import { distance, isBridge, onSpan, track } from "../../src/cartography/paths";
import { within, type District } from "../../src/cartography/region";
import { sites, reserved } from "../../src/land";
import { requireApproved } from "../../src/resources/registry";
import { clearance, footprint, radius } from "./scatter";
import type { Area, Finding } from "./spec";
import type { Terrain } from "./terrain";

export function inspectArea(
  area: Area,
  d: District,
  t: Terrain,
  findings: Finding[],
) {
  const { features, ways, structures, field } = d;
  const issue = (
    code: string,
    item: string,
    msg: string,
    at: Point,
    level: Finding["level"] = "error",
  ) => {
    if (!findings.some((f) => f.item === item && f.code === code))
      findings.push({ code, item, msg, at, level });
  };
  const bounds = field.bounds;
  // Check the authored road network separately from walkable open ground.
  // Spatial buckets compare nearby samples only, never link across floors.
  const linked = new Map(ways.map((w) => [w.id, new Set<string>()]));
  const cells = new Map<string, { p: Point; id: string; r: number }[]>();
  const reached = new Set<string>();
  for (const w of ways) {
    const r = w.width / 2;
    for (const p of w.points) {
      if (
        p[3] === area.start[3] &&
        distance(p, area.start) < r + 1 &&
        Math.abs(p[1] - area.start[1]) < 0.48
      )
        reached.add(w.id);
      const x = Math.floor(p[0] / 14),
        z = Math.floor(p[2] / 14);
      for (let i = x - 1; i <= x + 1; i++)
        for (let j = z - 1; j <= z + 1; j++) {
          for (const q of cells.get([i, j, p[3]].join()) ?? []) {
            if (q.id === w.id || linked.get(w.id)!.has(q.id)) continue;
            if (Math.abs(p[1] - q.p[1]) < 0.32 && distance(p, q.p) < r + q.r) {
              linked.get(w.id)!.add(q.id);
              linked.get(q.id)!.add(w.id);
            }
          }
        }
      const key = [x, z, p[3]].join();
      if (!cells.has(key)) cells.set(key, []);
      cells.get(key)!.push({ id: w.id, p, r });
    }
  }
  for (const id of reached)
    for (const neighbor of linked.get(id)!) reached.add(neighbor);
  for (const w of ways)
    if (!reached.has(w.id))
      issue(
        "ROAD_GAP",
        w.id,
        "未接入起点路网，请检查步行接驳",
        w.points[0],
        "warning",
      );
  for (const [name, x, z] of sites)
    if (within(bounds, x, z))
      issue(
        "BASE_SITE",
        area.id,
        "接近永久地标，必须复查 " + name,
        [x, t.y(x, z), z, "L0"],
        "warning",
      );
  const width = bounds[2] - bounds[0] + 1;
  let changed = 0;
  field.heights.forEach((y, i) => {
    if (y === null) return;
    changed++;
    const x = bounds[0] + (i % width),
      z = bounds[1] + Math.floor(i / width);
    const p: Point = [x, y, z, "L0"];
    if (!Number.isFinite(y) || y < -9 || y > 140)
      issue("TERRAIN_RANGE", area.id, "地形超出世界高度", p);
    if (reserved(x, z))
      issue("PROTECTED", area.id, "不能覆盖已登记永久地块、矿口或街巷", p);
  });
  if (changed)
    issue(
      "RAPIER_REQUIRED",
      area.id,
      "地表按同一米格生成，仍须在游戏检查碰撞、交界与旧存档",
      d.start,
      "warning",
    );
  const obstacles = structures.map((o) => ({
    at: o.at,
    r: radius(o),
    id: o.id,
    solid: true,
  }));
  for (const f of features)
    if (f.kind === "model") {
      const a = requireApproved(f.model!);
      obstacles.push({
        at: f.points[0],
        r: footprint(a, f.scale ?? 1),
        id: f.id,
        solid: !!f.solid,
      });
    }
  const nonmodels = features.filter((f) => f.kind !== "model");
  for (const [i, o] of obstacles.entries()) {
    const [x, y, z, l] = o.at;
    if (!within(bounds, x, z, o.r))
      issue("OUTSIDE", o.id, "碰撞范围超出区域", o.at);
    if (d.caveStudy) {
      const cell = cellAt(x, z);
      const m = features.find((f) => f.id === o.id);
      const mount = d.caveStudy.preserveLegacy && m?.solid;
      const asset = m?.model ? requireApproved(m.model) : undefined;
      const s = m?.scale ?? 1;
      if (
        !cell ||
        !d.caveStudy.beds.some((b) => b.target === cell.id) ||
        l !== cell.layer ||
        (mount
          ? !asset ||
            y < cell.floor(x,z) + walkingBand + 0.24 ||
            y + asset.origin[1] * s < cell.floor(x, z) + walkingBand + 0.06 ||
            !wallMount(x,z, (side) => d.caveStudy!.beds.some((b)=>b.target === side.id)) ||
            y + (asset.origin[1] + asset.size[1]) * s > cell.floor(x, z) + cell.height - 0.04
          : Math.abs(cell.floor(x, z) - y) > 0.14)
      )
        issue("STUDY_BED", o.id, mount ? "原位保护模式的实体模型必须挂在净空带上方" : "模型不在被选中矿道的地面", o.at);
      if (
        !m ||
        m.kind !== "model" ||
        !(
          (m.solid &&
            ["岩石", "家具", "装饰"].includes(
              requireApproved(m.model!).category,
            )) ||
          (!m.solid &&
            m.model === "Fern_1" &&
            (m.scale ?? 1) <= 0.65 &&
            requireApproved(m.model).collision === "none")
        )
      )
        issue("STUDY_PROP", o.id, "仅准入已审核物理小件和低矮无碰撞矿蕨", o.at);
      for (const f of d.caveStudy.fittings ?? [])
        for (const [u, v] of footprintAt(f))
          if (
            Math.hypot(x - u, z - v) <
            o.r + (f.kind === "brace" ? 0.34 : 0.81)
          )
            issue("STUDY_FITTING", o.id, "装置与物件相交：" + f.id, o.at);
      if (o.r > 1.5)
        issue("STUDY_BUDGET", o.id, "物件尺寸超过试样净空预算", o.at);
      for (const f of layout.features) {
        if (
          f.kind === "tunnel" &&
          d.caveStudy.beds.some((b) => b.target === f.id)
        ) {
          for (let i = 1; i < f.points.length; i++)
            if (onSpan(x, z, f.points[i - 1], f.points[i]).d < o.r + 0.95)
              issue("STUDY_PATH", o.id, "侵入保留主路线 " + f.id, o.at);
        } else if (
          f.points.some((q) => q[3] === l && distance(q, o.at) < o.r + 1.9)
        )
          issue("STUDY_EXISTING", o.id, "与旧标记或换乘口过近 " + f.id, o.at);
      }
    }
    if (l === "L0" && Math.abs(t.y(x, z) - y) > 0.38)
      issue("FLOAT", o.id, "底部与地形不一致", o.at);
    if (
      o.solid &&
      o.at[3] === d.start[3] &&
      distance(o.at, d.start) < o.r + 0.5
    )
      issue("SPAWN", o.id, "试走起点被占用", o.at);
    const hit = clearance(o.at, o.r, nonmodels, ways);
    if (o.solid && hit)
      issue("CLEARANCE", o.id, "可能侵入道路、站台、入口或标记：" + hit, o.at);
    for (const other of obstacles.slice(0, i))
      if (
        other.solid &&
        o.solid &&
        other.at[3] === l &&
        Math.abs(other.at[1] - y) < 3 &&
        distance(o.at, other.at) < o.r + other.r - 0.02
      )
        issue("OVERLAP", o.id, "实体外包围重叠：" + other.id, o.at);
  }
  // Sample centerlines (including interior junctions) to connect corridors at
  // the same floor. Different layers cannot connect merely by crossing in plan.
  const links = features.filter(
    (f) => passage(f.kind) || ["lift", "cable", "boat"].includes(f.kind),
  );
  const lines = links.map((f) => ({
    id: f.id,
    points: track(f),
    w: passage(f.kind) ? (f.width ?? 4) / 2 : 1.7,
    transit: !passage(f.kind),
  }));
  const edges = new Map<string, Set<string>>();
  const roots = new Set<string>();
  function connects(p: Point, f: (typeof lines)[number], pad: number) {
    if (
      f.points.some(
        (q) =>
          p[3] === q[3] &&
          distance(p, q) <= pad + f.w &&
          Math.abs(p[1] - q[1]) < 0.48,
      )
    )
      return true;
    return (
      !f.transit &&
      f.points.some((q, i) => {
        if (!i || (q[3] !== p[3] && f.points[i - 1][3] !== p[3])) return false;
        const s = onSpan(p[0], p[2], f.points[i - 1], q);
        return s.d <= pad + f.w && Math.abs(p[1] - s.y) < 0.42;
      })
    );
  }
  for (const a of lines) {
    const adjacent = new Set<string>();
    edges.set(a.id, adjacent);
    if (a.points.some((p) => p[3] === "L0")) roots.add(a.id);
    for (const b of lines)
      if (
        b !== a &&
        (a.points.some((p) => connects(p, b, a.w)) ||
          b.points.some((p) => connects(p, a, b.w)))
      )
        adjacent.add(b.id);
  }
  for (const id of roots) for (const k of edges.get(id) ?? []) roots.add(k);
  for (const f of links) {
    const p = f.points[0];
    if (!roots.has(f.id))
      issue("UNREACHABLE", f.id, "无可确认的地表接入路径", p);
    if (f.kind === "portal") {
      const q = f.points[1];
      if (Math.abs(t.y(q[0], q[2]) - q[1]) > 0.55)
        issue("PORTAL_GAP", f.id, "入口与原地表高差过大", q);
      if (distance(p, q) < 17)
        issue("SHORT_PORTAL", f.id, "出地净空段不足 17m", p);
    }
    if (passage(f.kind)) {
      const pts = track(f);
      for (let i = 1; i < pts.length; i++) {
        const u = pts[i - 1],
          v = pts[i],
          len = distance(u, v);
        if (len < 0.01 || Math.abs(u[1] - v[1]) > 0.58 * len + 0.005)
          issue("TUNNEL_GRADE", f.id, "隧道局部坡度超限", v);
        for (let k = 0; k < Math.ceil(len); k++) {
          const s = k / Math.ceil(len),
            x = u[0] + (v[0] - u[0]) * s,
            z = u[2] + (v[2] - u[2]) * s,
            y = u[1] + (v[1] - u[1]) * s;
          if (!within(bounds, x, z, (f.width ?? 4) / 2))
            issue("CAVE_EDGE", f.id, "洞壁越出地块", [x, y, z, u[3]]);
          if (
            (f.kind !== "portal" ||
              distance([x, y, z, u[3]], f.points[1]) >= 16) &&
            t.y(x, z) < y + (f.height ?? 4.8) + 0.4
          )
            issue("THIN_ROOF", f.id, "洞顶高于地表或覆盖不足", [x, y, z, u[3]]);
        }
      }
    } else {
      if (f.kind === "lift" && f.points[0][1] >= f.points[1][1])
        issue("LIFT_ORDER", f.id, "请从低至高标注升降梯", p);
      for (const [i, q] of f.points.entries()) {
        const [x, y, z, l] = q,
          bank: Point = [
            x,
            y + 0.082,
            z + (f.kind === "cable" && !i ? 3.55 : -3.55),
            l,
          ];
        if (!within(bounds, bank[0], bank[2], 3))
          issue("BERTH", f.id, "泊位净空越界", bank);
        if (
          l.startsWith("L-") &&
          !lines.some(
            (other) => other.id !== f.id && connects(bank, other, 0.65),
          )
        )
          issue("BERTH_GAP", f.id, "地下站口无接入廊道", bank);
        if (l === "L0" && Math.abs(t.y(bank[0], bank[2]) - bank[1]) > 0.55)
          issue("BERTH_HEIGHT", f.id, "站台地面高差过大", bank);
        if (
          l.startsWith("L+") &&
          !features.some(
            (s) =>
              s.kind === "island" &&
              s.points[0][3] === l &&
              distance(s.points[0], bank) < (s.width ?? 9) + 1.5,
          ) &&
          !ways.some((w) =>
            w.points.some((p) => p[3] === l && distance(p, bank) < 3),
          )
        )
          issue("SKY_BERTH", f.id, "高空站缺少落脚点", bank);
      }
      issue(
        "RIDE_REQUIRED",
        f.id,
        "未模拟动态载具包络，须试乘、召回及重载",
        p,
        "warning",
      );
    }
  }
  for (const w of ways) {
    for (const p of [w.points[0], w.points.at(-1)!]) {
      const joined = ways.some(
        (q) =>
          w !== q &&
          q.points.some(
            (v) =>
              v[3] === p[3] &&
              distance(p, v) < (w.width + q.width) / 2 &&
              Math.abs(p[1] - v[1]) < 0.32,
          ),
      );
      if (
        !joined &&
        isBridge(w) &&
        !(p[3] === "L0" && Math.abs(t.y(p[0], p[2]) - p[1]) < 0.32) &&
        !features.some(
          (f) =>
            f.kind === "island" &&
            f.points[0][3] === p[3] &&
            Math.abs(f.points[0][1] - p[1]) < 0.32 &&
            distance(p, f.points[0]) <= (f.width ?? 9),
        )
      )
        issue("BRIDGE_END", w.id, "桥头缺少可踏面", p);
    }
  }
  for (const f of [
    ...features.filter((f) => f.kind === "mark"),
    { id: d.id, points: [d.start] },
  ]) {
    const p = f.points[0];
    if (
      p[3] === "L0" &&
      Math.abs(p[1] - t.y(p[0], p[2])) > 0.42 &&
      !ways.some((w) =>
        w.points.some(
          (q) => distance(q, p) < w.width / 2 && Math.abs(q[1] - p[1]) < 0.28,
        ),
      )
    )
      issue("POINT_HEIGHT", f.id, "标记或起点离地", p);
    if (
      !d.caveStudy &&
      p[3].startsWith("L-") &&
      !lines.some((f) => connects(p, f, 0))
    )
      issue("NO_FLOOR", f.id, "未找到对应地下接入面", p);
  }
  if (d.caveStudy)
    issue(
      "STUDY_PLAY_REQUIRED",
      d.id,
      "不是地表区。须实测旧矿路线、洞顶净空、物件与存档；不得热装。",
      d.start,
      "warning",
    );
  const stations = new Set(
    [...layout.features, ...features]
      .filter((f) => ["lift", "cable", "boat"].includes(f.kind))
      .flatMap((f) => f.points.map((_, i) => f.id + "-" + i)),
  );
  for (const f of features)
    if (stations.has(f.id))
      issue("STATION_ID", f.id, "与站台稳定 ID 冲突", f.points[0]);
  if (structures.some((o) => o.kind === "hall" || o.kind === "inn"))
    issue(
      "ART_REVIEW",
      area.id,
      "建筑外包围不能证明屋檐、楼梯和门扇全部安全，请实际试走",
      d.start,
      "warning",
    );
}
