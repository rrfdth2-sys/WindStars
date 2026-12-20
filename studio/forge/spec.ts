import type { Feature, Point } from "../../src/cartography/layout";
import type { Layer } from "../../src/core/protocol";
import type {
  Atmosphere,
  Bounds,
  Structure,
  Surface,
  Way,
} from "../../src/cartography/region";
export const brushes = {
  raise: "升高",
  lower: "降低",
  smooth: "平滑",
  level: "平整",
  peak: "山峰",
  hill: "丘陵",
  gorge: "峡谷",
  cliff: "悬崖",
  basin: "盆地",
  river: "河道",
  lake: "湖泊",
  shore: "岸线",
  slope: "坡面",
  paint: "材质",
};
export const types = {
  forest: "森林",
  grassland: "草原",
  flowers: "花田",
  alpine: "山地林",
  village: "村庄",
  town: "古镇",
  buildings: "建筑群",
  mine: "矿区",
  ruins: "遗迹",
  chamber: "洞厅",
  island: "天空岛",
  garden: "高空花园",
  lookout: "观景建筑",
};
export const routes = {
  mountain: "山路",
  paving: "石板路",
  path: "林间小径",
  timber: "木桥",
  stone: "石桥",
  suspension: "悬桥",
};
export type Brush = {
  kind: keyof typeof brushes;
  x: number;
  z: number;
  radius: number;
  value: number;
  end?: [number, number];
  inner?: number;
  material?: Surface;
  angle?: number;
  stretch?: number;
};
export type Route = {
  id: string;
  title: string;
  kind: Way["kind"];
  nodes: Point[];
  width: number;
  tension?: number;
  support?: number;
  color?: number;
  maxGrade?: number;
  drape?: boolean;
  surface?: Way["surface"];
  profile?: NonNullable<Way["span"]>["profile"];
  sag?: number;
};
export type Template = {
  id: string;
  kind: keyof typeof types;
  pattern?: "rings"|"ring"|"ridge"|"corners"|"deck"|"deck-loose";
  margin?: number;
  at: Point;
  radius: number;
  count: number;
  seed?: number;
  density?: number;
  spacing?: number;
  scale?: [number, number];
  yaw?: [number, number];
  grade?: number;
  altitude?: [number, number];
  materials?: Surface[];
  models?: string[];
  assetQuery?: {
    text?: string;
    category?: string;
    tags?: string[];
    sourcePack?: "nature" | "village";
    terrain?: string;
    style?: string;
    area?: string;
    maxBytes?: number;
    maxMaterials?: number;
  };
  style?: "jade" | "indigo" | "amber";
  tint?: number;
  budget?: number;
  anchors?: [number, number][];
};
export type Placement = {
  id: string;
  title: string;
  model: string;
  at: Point;
  scale: number;
  yaw: number;
  solid: boolean;
  tint?: number;
  lock?: boolean;
  group?: string;
};
export type Prefab = { id: string; title: string; members: Placement[] };
export type Area = {
  exterior?: import("./exterior").ExteriorDesign;
  caveStudy?: import("./geology").StudyInput;
  dryNooks?: import("../../src/cartography/geology").DryNook[];
  previewWater?: import("./water-api1").WaterPlan;
  sourceByteBudget?: number;
  id: string;
  title: string;
  seed: number;
  bounds: Bounds;
  start: Point;
  strokes: Brush[];
  templates: Template[];
  ways: Route[];
  features: Feature[];
  objects: Placement[];
  structures: Structure[];
  removed: string[];
  atmosphere: Atmosphere[];
  budget?: number;
};
export type Project = {
  schema: 2;
  world: "windstars";
  areas: Area[];
  prefabs: Prefab[];
};
export type Finding = {
  level: "error" | "warning";
  code: string;
  item: string;
  msg: string;
  at?: Point;
};
export type PlanItem = Placement & { source?: string; triangles: number };
export const blank = (
  id: string,
  title: string,
  bounds: Bounds,
  start: Point,
): Area => ({
  id,
  title,
  bounds,
  start,
  seed: 1,
  strokes: [],
  templates: [],
  features: [],
  ways: [],
  objects: [],
  structures: [],
  removed: [],
  atmosphere: [],
});
export function history(initial: Project) {
  let current = structuredClone(initial);
  const past: Project[] = [],
    future: Project[] = [];
  function step(to: Project[], from: Project[]) {
    if (from.length) {
      to.push(current);
      current = from.pop()!;
    }
    return current;
  }
  return {
    get value() {
      return current;
    },
    get canUndo() {
      return !!past.length;
    },
    get canRedo() {
      return !!future.length;
    },
    apply(fn: (p: Project) => void) {
      const next = structuredClone(current);
      fn(next);
      past.push(current);
      if (past.length > 60) past.shift();
      future.length = 0;
      current = next;
      return current;
    },
    undo: () => step(future, past),
    redo: () => step(past, future),
  };
}
export function patch(
  project: Project,
  id: string,
  changes: Partial<Area>,
): Project {
  const out = structuredClone(project),
    area = out.areas.find((a) => a.id === id);
  if (!area || Object.hasOwn(changes, "id"))
    throw Error("找不到区域或不允许改动区域 ID");
  for (const [key, value] of Object.entries(changes)) {
    if (
      !Object.hasOwn(area, key) &&
      !["budget", "previewWater", "sourceByteBudget","caveStudy","dryNooks"].includes(key)
    )
      throw Error("未知区域字段 " + key);
    Object.assign(area, { [key]: structuredClone(value) });
  }
  return out;
}
export const point = (
  x: number,
  y: number,
  z: number,
  layer: Layer = "L0",
): Point => [x, y, z, layer];
