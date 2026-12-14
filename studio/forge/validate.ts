import { validateExterior } from "./exterior";
import { insideRing, type Exterior, LEGACY_EDGE } from "../../src/cartography/exterior";
import { geology } from "./geology";
import { readWater } from "./water-api1";
import { requireApproved } from "../../src/resources/registry";
import { check, LAYERS, text } from "../../src/core/protocol";
import {
  models,
  validate,
  layout,
  type Point,
  type Feature,
} from "../../src/cartography/layout";
import { paints, within, type Bounds } from "../../src/cartography/region";
import { brushes, types, routes, type Project, type Placement } from "./spec";
function keys(v: object, required: string, optional = "") {
  const need = required ? required.split(" ") : [],
    allow = new Set([...need, ...optional.split(" ")]);
  check(
    v &&
      typeof v === "object" &&
      !Array.isArray(v) &&
      need.every((k) => Object.hasOwn(v, k)) &&
      Object.keys(v).every((k) => !!k && allow.has(k)),
    "工程有缺失或未登记字段：" + required,
  );
}
function num(v: unknown, min: number, max: number, int = false) {
  check(
    typeof v === "number" &&
      Number.isFinite(v) &&
      v >= min &&
      v <= max &&
      (!int || Number.isInteger(v)),
    "数值越界：" + String(v) + "，需要 " + min + "…" + max,
  );
}
const opt = (v: unknown, a: number, b: number, int = false) => {
  if (v !== undefined) num(v, a, b, int);
};
function list(v: unknown, max: number, min = 0) {
  check(
    Array.isArray(v) && v.length >= min && v.length <= max,
    "列表数量超限 " + max,
  );
}
function id(value: string) {
  check(
    typeof value === "string" && /^[a-z][a-z0-9-]{0,38}$/.test(value),
    "ID 格式错误：" + value,
  );
}
function pair(v: number[], a: number, b: number) {
  list(v, 2, 2);
  v.forEach((x) => num(x, a, b));
}
function at(p: Point, b?: Bounds, e?:Exterior) {
  list(p, 4, 4);
  const limit=e?LEGACY_EDGE+192:240;
  num(p[0], -limit, limit);
  num(p[2], -limit, limit);
  if(e) check(p[3]==="L0"&&insideRing(e.ring,p[0],p[2])&&
    Math.max(Math.abs(p[0]),Math.abs(p[2]))>LEGACY_EDGE, "新区对象只能位于地表掩膜内");
  num(p[1], -33, 145);
  check(LAYERS.includes(p[3]), "无效图层");
  if (b) check(within(b, p[0], p[2]), "对象中心在区域外：" + p[0] + "," + p[2]);
}
function color(v?: number) {
  opt(v, 0, 0xffffff, true);
}
// Stable E09 IDs are an authoring convenience. Resolve before the immutable
// world validator; do not expose the registry or expand the runtime schema.
export function compiledFeature(f: Feature): Feature {
  return f.kind === "model"
    ? { ...f, model: requireApproved(f.model!).name }
    : f;
}
function placement(o: Placement, b?: Bounds, e?:Exterior) {
  keys(o, "id title model at scale yaw solid", "lock group tint");
  id(o.id);
  text(o.title, 32);
  at(o.at, b, e);
  num(o.scale, 0.05, 5);
  num(o.yaw, -360, 360);
  if (o.group !== undefined) id(o.group);
  check(
    models.includes(requireApproved(o.model).name) &&
      typeof o.solid === "boolean" &&
      (o.lock === undefined || typeof o.lock === "boolean"),
    "预制模型、碰撞或锁定字段无效",
  );
  color(o.tint);
}
export function parseProject(raw: unknown): Project {
  const p = raw as Project;
  keys(p, "schema world areas prefabs");
  check(p.world === "windstars" && p.schema === 2, "不是星图工坊 V2 工程");
  list(p.areas, 12, 1);
  list(p.prefabs, 80);
  const old = new Set(layout.features.map((f) => f.id));
  const unique = (v: string) => {
    id(v);
    check(!old.has(v), "对象 ID 重复或覆盖基线：" + v);
    old.add(v);
  };
  let cells = 0,
    work = 0,
    instances = 0;
  const regions: Bounds[] = [];
  for (const a of p.areas) {
    keys(
      a,
      "id title seed bounds start strokes templates ways features objects structures removed atmosphere",
      "budget previewWater sourceByteBudget caveStudy dryNooks exterior",
    );
    unique(a.id);
    text(a.title, 32);
    num(a.seed, 0, 0xffffffff, true);
    const b = a.bounds;
    list(b, 4, 4);
    const limit=a.exterior?LEGACY_EDGE+192:240;
    b.forEach((v) => num(v, -limit, limit, true));
    if(a.exterior!==undefined){
      validateExterior(a.exterior,b);
      check(!a.caveStudy && !a.dryNooks, "外扩地形不能重写矿道");
    }
    const W = b[2] - b[0],
      D = b[3] - b[1];
    check(W >= 6 && D >= 6 && W <= 192 && D <= 192, "单区边长须为 6…192 米");
    check(
      !regions.some(
        (r) => r[0] < b[2] && r[1] < b[3] && r[2] > b[0] && r[3] > b[1],
      ),
      "区域交叠",
    );
    regions.push(b);
    at(a.start, b, a.exterior);
    cells += (W + 1) * (D + 1);
    list(a.strokes, 300);
    list(a.templates, 60);
    list(a.ways, 60);
    list(a.features, 160);
    list(a.objects, 400);
    list(a.structures, 40);
    list(a.removed, 500);
    list(a.atmosphere, 5);
    opt(a.budget, 100, 3000000, true);
    opt(a.sourceByteBudget, 1, 1e10, true);
    if (a.previewWater !== undefined) {
      const plan = readWater(a.previewWater);
      check(
        plan.bounds.every((v, i) => v === b[i]),
        "预览水域须与区域同界",
      );
      for (const group of [plan.bodies,plan.habitats,plan.relief,plan.vaults,plan.landmarks])
        for (const obj of group ?? []) unique(obj.id);
    }
    if(a.dryNooks!==undefined)check(!!a.caveStudy?.production,"已审干龛仅可增量用于独立合立试样");
    geology(a);
    work += a.strokes.length * W * D;
    for (const s of a.strokes) {
      keys(s, "kind x z radius value", "end inner material angle stretch");
      check(Object.hasOwn(brushes, s.kind), "未知笔刷");
      num(s.x, b[0], b[2]);
      num(s.z, b[1], b[3]);
      num(s.value, -32, 145);
      num(s.radius, 0.5, 128);
      if (s.end !== undefined) {
        pair(s.end, -limit, limit);
        check(within(b, ...s.end), "笔刷终点超界");
      }
      opt(s.inner, 0, 0.98);
      opt(s.angle, -360, 360);
      opt(s.stretch, 0.2, 6);
      check(
        s.material !== undefined
          ? Object.hasOwn(paints, s.material)
          : s.kind !== "paint",
        "材质未指定或未知",
      );
    }
    for (const t of a.templates) {
      keys(
        t,
        "id kind at radius count",
        "seed density spacing scale yaw grade altitude materials models style tint budget anchors assetQuery pattern margin",
      );
      unique(t.id);
      check(Object.hasOwn(types, t.kind), "未知模板");
      at(t.at, b, a.exterior);
      num(t.radius, 0.5, 150);
      num(t.count, 1, 300, true);
      opt(t.seed, 0, 0xffffffff, true);
      opt(t.density, 0, 2);
      opt(t.spacing, 0, 48);
      opt(t.margin,0,2);
      if(t.pattern!==undefined)check(["rings","ring","ridge","corners","deck","deck-loose"].includes(t.pattern),"未知分布");
      opt(t.grade, 0, 8);
      for (const [v, min, max] of [
        [t.scale, 0.05, 5],
        [t.yaw, -360, 360],
        [t.altitude, -33, 145],
      ] as const)
        if (v !== undefined) {
          pair(v, min, max);
          check(v[1] >= v[0], "参数范围颠倒");
        }
      if (t.assetQuery !== undefined) {
        const q = t.assetQuery;
        check(!["village", "town", "buildings", "lookout", "island", "chamber"].includes(t.kind),
          "结构生成器不接收模型筛选器，请用实例模板布置周边物件");
        check(!t.models, "models 和 assetQuery 选一项");
        keys(
          q,
          "",
          "text category tags sourcePack terrain style area maxBytes maxMaterials",
        );
        if (q.sourcePack !== undefined)
          check(
            q.sourcePack === "nature" || q.sourcePack === "village",
            "未知资源包",
          );
        for (const v of [q.text, q.category, q.terrain, q.style, q.area])
          if (v !== undefined) text(v);
        if (q.tags !== undefined) {
          list(q.tags, 16);
          q.tags.forEach((v) => text(v, 24));
        }
        opt(q.maxBytes, 0, 100000000, true);
        opt(q.maxMaterials, 0, 1024, true);
      }
      if (t.models !== undefined) {
        list(t.models, 30, 1);
        t.models.forEach((m) =>
          check(models.includes(requireApproved(m).name), "未登记资源 " + m),
        );
      }
      if (t.materials !== undefined) {
        list(t.materials, 4, 1);
        t.materials.forEach((m) => check(Object.hasOwn(paints, m), "未知表面"));
      }
      if (t.anchors !== undefined) {
        list(t.anchors, 300, 1);
        t.anchors.forEach((v) => {
          pair(v, -limit, limit);
          check(within(b, ...v), "控制点超界");
        });
      }
      if (t.style !== undefined)
        check(["jade", "indigo", "amber"].includes(t.style), "未知风格");
      opt(t.budget, 100, 3000000, true);
      color(t.tint);
      instances += Math.round(t.count * (t.density ?? 1));
    }
    for (const w of a.ways) {
      keys(
        w,
        "id title kind width nodes",
        "tension support color maxGrade drape sag surface profile",
      );
      unique(w.id);
      text(w.title, 32);
      check(Object.hasOwn(routes, w.kind), "未知道路");
      num(w.width, 1, 14);
      opt(w.tension, 0, 1);
      opt(w.support, 2, 35);
      opt(w.maxGrade, 0.02, 1.15);
      opt(w.sag, 0, 8);
      if (w.drape !== undefined)
        check(typeof w.drape === "boolean", "贴地开关无效");
      if (w.surface !== undefined)
        check(
          w.surface === "earth-v1" && !!a.exterior && w.kind === "path" &&
          w.drape !== false && w.width >= Math.SQRT2 && w.sag === undefined &&
          w.support === undefined && w.color === undefined,
          "贴地土路仅适用于外扩区地表步道，宽度不得小于 1m 格网对角线，不能带桥面参数",
        );
      color(w.color);
      list(w.nodes, 40, 2);
      if(w.profile !== undefined)
        check(w.profile==="bank-truss-v1" && !!a.exterior?.channel && !!a.exterior.s4 &&
          w.kind==="timber" && w.nodes.length===4 && w.width>=2.4 && w.width<=3.2 &&
          w.support!==undefined && w.support<=18 && w.maxGrade!==undefined && w.maxGrade<=.22 &&
          w.sag===undefined && w.tension===undefined && !w.drape && w.surface===undefined,
          "桁架试桥需要已量测地表水道、两处桥头和两道支承、明确的跨度与坡度上限");
      let length = 0;
      for (const [i, n] of w.nodes.entries()) {
        at(n, b, a.exterior);
        if (i > 0) {
          const prev = w.nodes[i - 1],
            d = Math.hypot(prev[0] - n[0], prev[2] - n[2]);
          check(d >= 0.8, "路线节点过近");
          length += d;
        }
      }
      if (w.profile) {
        const [start,,,end] = w.nodes;
        const dx = end[0]-start[0], dz = end[2]-start[2];
        let previous = -1;
        const len = Math.hypot(dx,dz);
        for (const node of w.nodes) {
          const along = ((node[0]-start[0])*dx+(node[2]-start[2])*dz)/len;
          check(node[3]==="L0" && along-previous>=0.75, "桥台和支承必须位于地表，并沿主轴依次布置");
          previous = along;
        }
      }
      check(length <= 600, "单条路线超过 600 米");
    }
    for (const f of a.features) {
      unique(f.id);
      text(f.title, 32);
      list(f.points, 40, 1);
      f.points.forEach((p) => at(p, b, a.exterior));
    }
    for (const o of a.objects) {
      unique(o.id);
      placement(o, b, a.exterior);
    }
    for (const o of a.structures) {
      keys(o, "id title kind at scale yaw color");
      unique(o.id);
      text(o.title, 32);
      at(o.at, b, a.exterior);
      num(o.scale, 0.25, 3);
      num(o.yaw, -360, 360);
      num(o.color, 0, 0xffffff, true);
      check(["inn", "hall", "lamp", "platform"].includes(o.kind), "未登记建筑");
      if (o.kind === "inn")
        check(
          o.yaw === 0 && o.scale === 1,
          "可进入木屋使用原联动门楼梯，须原比例与朝向",
        );
    }
    for (const k of a.removed) {
      id(k);
      check(!a.objects.some((o) => o.id === k), "不能同时锁定和移除 " + k);
    }
    const layers = new Set();
    for (const env of a.atmosphere) {
      keys(env, "layer fogColor fog ambient strength lights");
      check(
        LAYERS.includes(env.layer) && !layers.has(env.layer),
        "环境层错误或重复",
      );
      layers.add(env.layer);
      num(env.ambient, 0, 0xffffff, true);
      num(env.fogColor, 0, 0xffffff, true);
      num(env.fog, 0, 0.05);
      num(env.strength, 0, 1);
      list(env.lights, 8);
      for (const l of env.lights) {
        keys(l, "at color intensity range");
        at(l.at, b, a.exterior);
        check(l.at[3] === env.layer, "灯光层不匹配");
        num(l.intensity, 0, 100);
        num(l.range, 1, 40);
        num(l.color, 0, 0xffffff, true);
      }
    }
  }
  check(
    cells <= 55000 && work <= 12000000 && instances <= 1200,
    "区域/笔刷/实例运行预算超限",
  );
  validate({
    ...layout,
    features: [...layout.features, ...p.areas.flatMap((a) => a.features.map(compiledFeature))],
  }, p.areas.flatMap(a=>a.exterior?[a.exterior]:[]));
  const ids = new Set();
  for (const prefab of p.prefabs) {
    keys(prefab, "id title members");
    id(prefab.id);
    check(!ids.has(prefab.id), "预制 ID 重复");
    ids.add(prefab.id);
    text(prefab.title, 32);
    list(prefab.members, 80, 1);
    prefab.members.forEach((o) => placement(o));
  }
  return p;
}
