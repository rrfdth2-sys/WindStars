import { insideRing, type Exterior } from "./exterior";
import { trial, districts } from "./active";
import base from "./world.json";
import { LAYERS, type Layer } from "../core/protocol";
export const models =
  "CommonTree_1 CommonTree_5 Pine_2 Pine_5 TwistedTree_1 Bush_Common_Flowers Flower_3_Group Fern_1 RockPath_Round_Wide Rock_Medium_1 Rock_Medium_3 Prop_Wagon Prop_Crate Prop_Vine1 Prop_WoodenFence_Single".split(
    " ",
  );
export const kinds = {
  model: "模型",
  mark: "观景点",
  tunnel: "隧道",
  portal: "出地坡道",
  lift: "升降梯",
  cable: "缆车",
  boat: "云舟",
  island: "浮岛",
};
export type Point = [number, number, number, Layer];
export type Feature = {
  id: string;
  title: string;
  kind: keyof typeof kinds;
  points: Point[];
  model?: string;
  scale?: number;
  yaw?: number;
  solid?: boolean;
  width?: number;
  height?: number;
  curve?: number;
  tint?: number;
};
export type Layout = { world: "windstars"; schema: 1; features: Feature[] };
export const draftKey = "windstars.studio.1";
export const networkId = (id: string) => "windstars.base.network." + id;
export function line(kind: Feature["kind"]) {
  return !["mark", "model", "island"].includes(kind);
}
export function passage(kind: Feature["kind"]) {
  return kind === "tunnel" || kind === "portal";
}
export function validate(raw: unknown, exteriors: readonly Exterior[] = []): Layout {
  const doc = raw as Layout;
  if (
    doc?.world !== "windstars" ||
    doc.schema !== 1 ||
    !Array.isArray(doc.features) ||
    doc.features.length > 600 ||
    Object.keys(doc).length !== 3
  )
    throw Error("世界、版本或对象数量无效");
  const ids = new Set<string>();
  let budget = 0;
  for (const f of doc.features) {
    function test(v: unknown, error: string) {
      if (!v) throw Error((f?.title || "对象") + " · " + error);
    }
    test(
      f &&
        typeof f.id === "string" &&
        /^[a-z][a-z0-9-]{0,38}$/.test(f.id) &&
        !ids.has(f.id),
      "ID 无效或重复",
    );
    ids.add(f.id);
    test(
      typeof f.title === "string" &&
        f.title.trim() &&
        f.title.length <= 32 &&
        typeof f.kind === "string" &&
        Object.hasOwn(kinds, f.kind),
      "名称或类型无效",
    );
    test(
      Object.keys(f).every((k) =>
        "id title kind points model scale yaw solid width height curve tint"
          .split(" ")
          .includes(k),
      ),
      "包含未注册字段",
    );
    test(
      Array.isArray(f.points) &&
        (line(f.kind)
          ? f.points.length >= 2 && f.points.length <= 40
          : f.points.length === 1),
      "节点数不符",
    );
    test(
      f.curve === undefined ||
        (f.kind === "tunnel" &&
          Number.isFinite(f.curve) &&
          f.curve >= 0 &&
          f.curve <= 1),
      "曲率参数只用于样条隧道",
    );
    test(
      f.tint === undefined ||
        (f.kind === "model" &&
          Number.isInteger(f.tint) &&
          f.tint >= 0 &&
          f.tint <= 0xffffff),
      "无效模型着色",
    );
    if (f.kind === "model")
      test(models.includes(f.model!), "仅允许预制库中的模型");
    test(f.solid === undefined || typeof f.solid === "boolean", "碰撞开关无效");
    for (const [n, a, b] of [
      [f.scale, 0.05, 5],
      [f.yaw, -360, 360],
      [f.width, 4, 18],
      [f.height, 3, 10],
    ] as const)
      test(
        n === undefined || (Number.isFinite(n) && n >= a && n <= b),
        "尺寸或角度越界",
      );
    if (passage(f.kind)) test((f.width ?? 4) % 2 === 0, "通道宽度使用偶数米");
    for (const [i, p] of f.points.entries()) {
      test(
        Array.isArray(p) &&
          p.length === 4 &&
          p.slice(0, 3).every(Number.isFinite) &&
          LAYERS.includes(p[3]),
        "坐标或层级无效",
      );
      const [x, y, z, l] = p;
      test(
        (Math.max(Math.abs(x), Math.abs(z)) <= 240 ||
          (l==="L0" && (f.kind==="mark" || f.kind==="model") &&
            exteriors.some(e=>insideRing(e.ring,x,z)))) && y >= -33 && y <= 145,
        "坐标超出世界",
      );
      if (passage(f.kind))
        test(
          Number.isInteger(x) &&
            Number.isInteger(z) &&
            (l.startsWith("L-") ||
              (f.kind === "portal" && i === f.points.length - 1 && l === "L0")),
          "隧道需地下整米网格，出口末端为地表",
        );
      if (!i) continue;
      const [X, Y, Z] = f.points[i - 1],
        d = Math.hypot(x - X, z - Z);
      test(Math.hypot(d, y - Y) >= 2, "相邻节点过近");
      if (passage(f.kind)) {
        test(
          (x === X || z === Z || f.curve !== undefined) &&
            d >= 2 &&
            Math.abs(y - Y) <= d * 0.58,
          "通道需沿网格轴向，坡度不超过 58%",
        );
        budget += d * (f.width ?? 4);
      }
      if (f.kind === "lift")
        test(!d && f.points.length === 2, "升降梯需上下两站同一 XZ");
    }
    if (f.kind === "portal")
      test(
        f.points.length === 2 && f.points[1][3] === "L0",
        "出口需两点，末端地表",
      );
  }
  if (budget > 20000) throw Error("通道面积过大");
  return doc;
}
const originalPreview =
  import.meta.env?.DEV &&
  typeof location !== "undefined" &&
  new URLSearchParams(location.search).get("studio") === "1";
export const preview = originalPreview || trial;
export const layout = validate(
  originalPreview
    ? JSON.parse(localStorage.getItem(draftKey) || "null")
    : {
        ...base,
        features: [...base.features, ...districts.flatMap((d) => d.features)],
      },
  originalPreview ? [] : districts.flatMap(d=>d.exterior?[d.exterior]:[]),
);
export const tunnels = layout.features.filter((f) => passage(f.kind));
export const routes = layout.features.filter((f) =>
  ["cable", "boat", "lift"].includes(f.kind),
);
