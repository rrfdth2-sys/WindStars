import type { Layer } from "../core/protocol";
import { networkId } from "./layout";
import { ground } from "../land";
import type { Position } from "../world/strata";

export type WayPoint = Position & { layer: Layer };
export type WayKind = "main" | "side" | "loop" | "exit" | "lift" | "wet";
export const wayMarks: Record<
  WayKind,
  { glyph: string; color: string; title: string }
> = {
  main: { glyph: "◆", color: "#ffcf83", title: "干路主线" },
  side: { glyph: "◇", color: "#8fe5ee", title: "观景支路" },
  loop: { glyph: "○", color: "#a0b8ce", title: "环线回主路" },
  exit: { glyph: "↟", color: "#a3e8af", title: "地表出入口" },
  lift: { glyph: "↕", color: "#e2baef", title: "乘梯换层" },
  wet: { glyph: "!", color: "#f5b497", title: "需潜水 · 不纳入干路" },
};

function node(
  x: number,
  y: number,
  z: number,
  layer: Layer,
  title: string,
  detail?: string,
) {
  return { x, y, z, layer, title, detail };
}
// Surveyed walking decision points, not new world/save IDs. Long legs follow
// walked B14/S2-X centre lines; movements with a ride are never drawn as floors.
export const wayNodes = {
  "moon-out": node(
    -144,
    ground(-144, -34),
    -34,
    "L0",
    "月脉矿口",
    "沿坡向南回银月门",
  ),
  "moon-top": node(-144, ground(-144, -38), -38, "L0", "月脉坡口"),
  "moon-ramp": node(-144, -0.7, -56, "L-1", "月脉旧坡"),
  "moon-foot": node(-144, -9.7, -74, "L-1", "银月矿道"),
  crystal: node(-144, -9.7, -91, "L-1", "辉晶洞窟", "沿金轨向东进入折光矿厅"),
  "seam-west": node(-134, -9.7, -91, "L-1", "辉晶东接缝"),
  "ring-west": node(
    -122,
    -9.7,
    -91,
    "L-1",
    "西侧环线岔口",
    "北转进巡矿环线；向西回辉晶洞窟",
  ),
  hub: node(
    -113,
    -9.7,
    -91,
    "L-1",
    "折光矿厅",
    "循灯向北侧环线，南行可回蕨林东口",
  ),
  prism: node(-110, -9.7, -94, "L-1", "折光矿厅"),
  "fern-foot": node(-113, -9.7, -82, "L-1", "蕨林斜井下口"),
  "fern-ramp": node(
    -113,
    2.33,
    -51.65,
    "L-1",
    "蕨林斜井上口",
    "沿露天坡走到地表，不需要飞行",
  ),
  "fern-out": node(-113, 2.6, -50, "L0", "蕨林东口", "原斜井可双向步行"),
  "ring-nw": node(-122, -9.7, -113, "L-1", "巡矿环线西拐角"),
  loop: node(-115, -9.7, -113, "L-1", "巡矿环线"),
  fork: node(
    -106,
    -9.7,
    -113,
    "L-1",
    "沉星岔口",
    "北转进入沉星阶道；继续东西向可绕回矿厅",
  ),
  "ring-ne": node(-92, -9.7, -113, "L-1", "巡矿环线东拐角"),
  "ring-east": node(
    -92,
    -9.7,
    -91,
    "L-1",
    "东侧环线岔口",
    "向东去青铜矿梯；环线可以回矿厅",
  ),
  "ore-turn": node(-86, -9.7, -91, "L-1", "矿梯候台入口"),
  "ore-lower": node(
    -86,
    -9.618,
    -87.55,
    "L-1",
    "矿脉下站",
    "空梯可召回。到站后走入梯厢，点交互上行",
  ),
  "ore-upper": node(
    -86,
    9.282,
    -87.55,
    "L0",
    "银松林站",
    "空梯可召回。到站后走入梯厢，点交互下行",
  ),
  descent: node(-106, -9.7, -120, "L-1", "沉星阶道"),
  "ramp-hi": node(
    -106,
    -17.58,
    -137.4,
    "L-1",
    "沉星阶道 · 上坡界",
    "沿阶道下到 L-2，不进入水道",
  ),
  "ramp-lo": node(
    -106,
    -18.12,
    -138.6,
    "L-2",
    "沉星阶道 · 下坡界",
    "沿阶道上行回 L-1 巡矿环线",
  ),
  "ramp-foot": node(-106, -26, -156, "L-2", "沉星阶道 · 坡底"),
  "balcony-fork": node(
    -106,
    -26,
    -160,
    "L-2",
    "望台岔口",
    "直行向北走干路；向东只到悬瀑望台",
  ),
  cascade: node(
    -94,
    -26,
    -160,
    "L-2",
    "悬瀑望台",
    "到望台后原路返回；继续深入暗河须潜水",
  ),
  "dry-bend": node(
    -106,
    -26,
    -200,
    "L-2",
    "祭场前岔口",
    "西行到星泉密殿，东行到潮汐祭场",
  ),
  "tide-in": node(-101, -26, -200, "L-2", "祭场西廊"),
  tide: node(-97, -26, -201, "L-2", "潮汐祭场", "由西廊进出，干路返程"),
  "vault-seam": node(-134, -26, -200, "L-2", "密殿东廊"),
  "vault-turn": node(-144, -26, -200, "L-2", "星泉密殿东侧"),
  vault: node(
    -144,
    -26,
    -198,
    "L-2",
    "星泉密殿",
    "沿东廊可原路返回，不必走水下石幕",
  ),
} satisfies Record<string, WayPoint & { title: string; detail?: string }>;
export type WayNode = keyof typeof wayNodes;
type Edge = {
  a: WayNode;
  b: WayNode;
  kind: Exclude<WayKind, "wet">;
  length: number;
};
const span = (a: Position, b: Position) =>
  Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
const corridor = (kind: Edge["kind"], ...path: WayNode[]): Edge[] =>
  path.slice(1).map((b, i) => ({
    a: path[i],
    b,
    kind,
    length: span(wayNodes[path[i]], wayNodes[b]),
  }));
export const wayEdges: Edge[] = [
  ...corridor(
    "exit",
    "moon-out",
    "moon-top",
    "moon-ramp",
    "moon-foot",
    "crystal",
  ),
  ...corridor("main", "crystal", "seam-west", "ring-west", "hub"),
  ...corridor("main", "hub", "prism"),
  ...corridor("main", "ring-west", "ring-nw", "loop", "fork"),
  ...corridor("loop", "fork", "ring-ne", "ring-east", "hub"),
  ...corridor(
    "main",
    "fork",
    "descent",
    "ramp-hi",
    "ramp-lo",
    "ramp-foot",
    "balcony-fork",
    "dry-bend",
  ),
  ...corridor("side", "balcony-fork", "cascade"),
  ...corridor("main", "dry-bend", "tide-in", "tide"),
  ...corridor("main", "dry-bend", "vault-seam", "vault-turn", "vault"),
  ...corridor("exit", "hub", "fern-foot", "fern-ramp", "fern-out"),
  ...corridor("loop", "ring-east", "ore-turn", "ore-lower"),
  ...corridor("lift", "ore-lower", "ore-upper"),
];
export type WayGoal = {
  id: string;
  node: WayNode;
  kind: WayKind;
  code: string;
  note: string;
};
export const wayGoals: WayGoal[] = [
  {
    id: networkId("prism"),
    node: "prism",
    kind: "main",
    code: "1",
    note: "金轨与星环 · 各支路从这里分开",
  },
  {
    id: networkId("miners-loop"),
    node: "loop",
    kind: "loop",
    code: "2",
    note: "东、西两侧均可绕回矿厅",
  },
  {
    id: networkId("fork"),
    node: "fork",
    kind: "main",
    code: "3",
    note: "沉星岔口 · 入口接干路下坡",
  },
  {
    id: networkId("dry-descent"),
    node: "descent",
    kind: "main",
    code: "4",
    note: "实体阶道连接 L-1 与 L-2",
  },
  {
    id: networkId("cascade"),
    node: "cascade",
    kind: "side",
    code: "5",
    note: "干地观景，原路返回；不沿暗河走",
  },
  {
    id: networkId("tide"),
    node: "tide",
    kind: "main",
    code: "6",
    note: "走祭场西廊，不穿暗河",
  },
  {
    id: "windstars.base.strata.vault",
    node: "vault",
    kind: "main",
    code: "7",
    note: "由密殿东廊步行，不用潜水",
  },
  {
    id: networkId("fern-mouth"),
    node: "fern-out",
    kind: "exit",
    code: "A",
    note: "步行出地表 · 走原蕨林斜井",
  },
  {
    id: "windstars.base.strata.adit",
    node: "moon-out",
    kind: "exit",
    code: "B",
    note: "步行出地表 · 走月脉旧坡",
  },
  {
    id: "windstars.base.strata.crystal",
    node: "crystal",
    kind: "main",
    code: "C",
    note: "辉晶洞窟 · 接折光矿厅西向金轨",
  },
  {
    id: networkId("ore-lift-0"),
    node: "ore-lower",
    kind: "lift",
    code: "D",
    note: "青铜矿梯下站 · 先召回/登梯，再交互",
  },
  {
    id: networkId("ore-lift-1"),
    node: "ore-upper",
    kind: "lift",
    code: "E",
    note: "青铜矿梯上站 · 到站后步行离梯",
  },
];
export const wayGoal = (id: string) => wayGoals.find((g) => g.id === id);
export type Sign = {
  id: string;
  at: WayPoint;
  title: string;
  lines: [WayKind, string][];
};
// Placement separated from excavation/studio art. All plates are non-solid,
// use the same icon families as the atlas, and do not add light sources.
export const waySigns: Sign[] = [
  {
    id: "mine-room",
    at: { ...wayNodes.hub, x: -114.9, y: -7.3, z: -92.9 },
    title: "折光矿厅",
    lines: [
      ["main", "西北经金轨 · 巡矿环线"],
      ["exit", "南 · 蕨林东口"],
      ["lift", "东 · 青铜矿梯"],
      ["exit", "西 · 辉晶洞窟／月脉矿口"],
    ],
  },
  {
    id: "ring-west",
    at: { ...wayNodes["ring-west"], x: -123.83, y: -7.36, z: -92.8 },
    title: "巡矿环线 · 西入口",
    lines: [
      ["main", "北转后向东 · 沉星岔口"],
      ["loop", "向东 · 回折光矿厅"],
      ["exit", "向西 · 月脉矿口"],
    ],
  },
  {
    id: "star-fork",
    at: { ...wayNodes.fork, x: -107.75, y: -7.35, z: -114.8 },
    title: "沉星岔口",
    lines: [
      ["main", "向北下坡 · 潮汐祭场／星泉密殿"],
      ["loop", "东、西两侧环线 · 可绕回矿厅"],
    ],
  },
  {
    id: "waterfall-fork",
    at: { ...wayNodes["balcony-fork"], x: -107.7, y: -23.82, z: -161.18 },
    title: "望台岔口",
    lines: [
      ["main", "北 · 走干路到祭场／密殿"],
      ["side", "东 · 悬瀑望台（原路返回）"],
      ["exit", "南 · 经沉星阶道返矿厅"],
    ],
  },
  {
    id: "waterfall-end",
    at: { ...wayNodes.cascade, x: -89.3, y: -23.7, z: -161.98 },
    title: "悬瀑望台",
    lines: [
      ["wet", "东侧琉璃暗河 · 潜水选线"],
      ["main", "向西原路返回 · 干路岔口"],
    ],
  },
  {
    id: "tide-fork",
    at: { ...wayNodes["dry-bend"], x: -107.82, y: -23.78, z: -201.82 },
    title: "潮汐祭场 · 西岔口",
    lines: [
      ["main", "西 · 密殿东廊 → 星泉密殿"],
      ["side", "东 · 潮汐祭场"],
      ["exit", "南 · 返沉星阶道"],
    ],
  },
];
const ids = Object.keys(wayNodes) as WayNode[];
const lengthCost = (e: Edge) =>
  e.length * (e.kind === "loop" ? 1.18 : 1) + (e.kind === "lift" ? 13 : 0);
type Order = {
  distance: Map<WayNode, number>;
  step: Map<WayNode, { node: WayNode; edge: Edge }>;
};
const cache = new Map<WayNode, Order>();
function order(goal: WayNode): Order {
  const existing = cache.get(goal);
  if (existing) return existing;
  const remaining = new Set(ids),
    distance = new Map<WayNode, number>([[goal, 0]]);
  const step = new Map<WayNode, { node: WayNode; edge: Edge }>();
  while (remaining.size) {
    let current: WayNode | undefined,
      best = Infinity;
    for (const id of remaining) {
      const d = distance.get(id) ?? Infinity;
      if (d < best) {
        best = d;
        current = id;
      }
    }
    if (!current) break;
    remaining.delete(current);
    for (const edge of wayEdges) {
      const n =
        edge.a === current ? edge.b : edge.b === current ? edge.a : undefined;
      if (!n || !remaining.has(n)) continue;
      const cost = best + lengthCost(edge);
      if (cost < (distance.get(n) ?? Infinity)) {
        distance.set(n, cost);
        step.set(n, { node: current, edge });
      }
    }
  }
  const result = { distance, step };
  cache.set(goal, result);
  return result;
}
export type WayQuery = {
  layerAt(p: Position): Layer;
  joins(from: WayPoint, to: WayPoint): boolean;
};
export type WayPlan = {
  state: "walk" | "lift" | "arrived" | "outside" | "wet" | "riding";
  line: WayPoint[];
  next?: WayPoint;
  nextId?: WayNode;
  label: string;
  detail: string;
  remaining: number;
  kind: WayKind;
};
const bearing = (origin: Position, to: Position) => {
  const i =
    Math.round(
      Math.atan2(to.x - origin.x, -(to.z - origin.z)) / (Math.PI / 4) + 8,
    ) % 8;
  return ["北", "东北", "东", "东南", "南", "西南", "西", "西北"][i];
};
function projection(p: WayPoint, e: Edge, q: WayQuery) {
  const a = wayNodes[e.a],
    b = wayNodes[e.b],
    dx = b.x - a.x,
    dz = b.z - a.z;
  const t = Math.max(
    0,
    Math.min(1, ((p.x - a.x) * dx + (p.z - a.z) * dz) / (dx * dx + dz * dz)),
  );
  const at = {
    x: a.x + dx * t,
    y: a.y + (b.y - a.y) * t,
    z: a.z + dz * t,
    layer: a.layer,
  };
  at.layer = t === 0 ? a.layer : t === 1 ? b.layer : q.layerAt(at);
  return { e, t, at, d: span(p, at) };
}
export function planWay(
  p: WayPoint,
  g: WayGoal,
  q: WayQuery,
  mode: "on-foot" | "wet" | "riding" = "on-foot",
): WayPlan {
  const target = wayNodes[g.node];
  const hint = (
    state: WayPlan["state"],
    label: string,
    detail: string,
  ): WayPlan => ({
    state,
    label,
    detail,
    kind: g.kind,
    line: [],
    remaining: 0,
  });
  if (mode === "riding")
    return hint("riding", "正在换层", "到站后离开梯厢，导航继续。");
  if (mode === "wet")
    return hint("wet", "当前在水中", "先按原水路返回干地；此导航不引导潜水。");
  if (p.layer === target.layer && span(p, target) < 1.65 && q.joins(p, target))
    return hint("arrived", "已抵达 · " + target.title, g.note);
  const { distance, step } = order(g.node);
  const options = wayEdges
    .filter((e) => e.kind !== "lift")
    .map((e) => projection(p, e, q))
    .filter(
      (o) =>
        o.d < (p.layer === "L0" ? 8 : 6.5) &&
        o.at.layer === p.layer &&
        Math.abs(p.y - o.at.y) < 1.6,
    )
    .sort((a, b) => a.d - b.d)
    .filter((o) => q.joins(p, o.at));
  // An isolated terminal on a lift can be joined from its actual landing,
  // without ever snapping to the matching X/Z on the other layer.
  if (
    p.layer === "L0" &&
    span(p, wayNodes["ore-upper"]) < 5 &&
    q.joins(p, wayNodes["ore-upper"])
  ) {
    const n = wayNodes["ore-upper"];
    const route = step.get("ore-upper");
    if (route?.edge.kind === "lift" && span(p, n) < 1.8)
      return {
        ...hint("lift", "↓ 乘青铜矿梯 · L-1", n.detail!),
        next: n,
        nextId: "ore-upper",
        kind: "lift",
      };
    return {
      state: "walk",
      line: [p, n],
      next: n,
      nextId: "ore-upper",
      label: "前往银松林站",
      detail: n.detail!,
      remaining: span(p, n) + (distance.get("ore-upper") ?? 0),
      kind: "lift",
    };
  }
  if (!options.length)
    return hint(
      "outside",
      "未接入干路",
      "先回到已标的矿厅、坡道或候台；岩壁和水道不会被当作捷径。",
    );
  let from = options[0],
    endpoint = from.e.a,
    best = Infinity;
  for (const o of options) {
    // Ties at actual walkable junctions may choose the shorter surveyed
    // onward itinerary, but not jump to another close parallel gallery.
    if (o.d > options[0].d + 0.67) break;
    for (const n of [o.e.a, o.e.b]) {
      const cost =
        o.d * 2 +
        lengthCost(o.e) * (n === o.e.a ? o.t : 1 - o.t) +
        (distance.get(n) ?? Infinity);
      if (cost < best) {
        best = cost;
        from = o;
        endpoint = n;
      }
    }
  }
  let remaining =
    from.d + from.e.length * (endpoint === from.e.a ? from.t : 1 - from.t);
  for (let id = endpoint, s = step.get(id); s; id = s.node, s = step.get(id))
    remaining += s.edge.length;
  const line: WayPoint[] = [p];
  const joinFirst = from.d > 1.03;
  if (joinFirst) line.push(from.at);
  let current = endpoint,
    head: WayNode | undefined,
    kind = from.e.kind as WayKind,
    next: WayPoint | undefined,
    transition: Layer | undefined;
  if (span(p, wayNodes[current]) > 1.38) {
    head = current;
    next = wayNodes[current];
    line.push(next);
    if (next.layer !== p.layer) transition = next.layer;
  }
  for (let i = 0; i < 4 && !transition; i++) {
    const s = step.get(current);
    if (!s) break;
    if (s.edge.kind === "lift") {
      if (!next) {
        const n = wayNodes[current],
          other = wayNodes[s.node];
        return {
          ...hint(
            "lift",
            (other.y > p.y ? "↑" : "↓") + " 乘青铜矿梯 · " + other.layer,
            n.detail!,
          ),
          next: n,
          nextId: current,
          kind: "lift",
          remaining: distance.get(current) ?? 0,
        };
      }
      break;
    }
    if (!next) {
      head = s.node;
      next = wayNodes[s.node];
      kind = s.edge.kind;
    }
    current = s.node;
    line.push(wayNodes[current]);
    if (wayNodes[current].layer !== p.layer) {
      transition = wayNodes[current].layer;
      break;
    }
    // Only show the nearby segment, not a straight ray to the final goal.
    if (line.slice(1).reduce((len, u, j) => len + span(line[j], u), 0) >= 17)
      break;
  }
  const here = joinFirst ? from.at : (next ?? target);
  const title = head ? wayNodes[head].title : target.title;
  const direction = bearing(p, here);
  const name = joinFirst ? "接回已勘定路线" : title;
  const detail = joinFirst
    ? "先走回标线，避免截穿岩壁。"
    : ((head ? wayNodes[head].detail : undefined) ??
      (transition
        ? "沿实体坡道连接 " + transition + "，无需飞行或传送。"
        : "沿标记到下一处转向，别从岩壁切过去。"));
  return {
    state: "walk",
    line,
    next: here,
    nextId: head,
    label: direction + " · " + name + (transition ? " → " + transition : ""),
    detail,
    remaining: Math.round(remaining),
    kind,
  };
}
export function waySlice(line: WayPoint[], layer: Layer) {
  // Show up to the start of the next segment, including the real endpoint
  // on a physical ramp. Do not show unrelated portions across floors.
  if (line[0]?.layer !== layer) return [];
  const crossing = line.findIndex((p) => p.layer !== layer);
  return crossing < 0 ? line : line.slice(0, crossing + 1);
}
