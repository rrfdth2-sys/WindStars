import { layout } from "../../src/cartography/layout";
import { cellAt, cells } from "../../src/cartography/cells";
import { within } from "../../src/cartography/region";
import { baseWater } from "../../src/cartography/water/catalog";
import type { Bed, Lithology, Study } from "../../src/cartography/geology";
import type { Area } from "./spec";
import { check } from "../../src/core/protocol";

// Authoring only. Runtime receives one normalized record for each existing
// passage, never a second map or editor generator.
export const strata: Record<
  Lithology,
  Omit<Bed, "preset" | "target"> & { label: string }
> = {
  mine: {
    label: "矿道 · 云母页岩",
    relief: 0.8,
    clusters: 0.38,
    drips: 0.3,
    shade: 0.85,
  },
  crystal: {
    label: "晶洞 · 青晶脉",
    relief: 1,
    clusters: 0.85,
    drips: 0.63,
    shade: 0.93,
  },
  abandoned: {
    label: "废弃矿道 · 铁染层",
    relief: 1,
    clusters: 0.5,
    drips: 0.86,
    shade: 0.72,
  },
  ruins: {
    label: "遗迹 · 青铜沉积",
    relief: 0.69,
    clusters: 0.22,
    drips: 0.19,
    shade: 0.85,
  },
};
export type StudyInput = {
  beds: (Pick<Bed, "target" | "preset"> & Partial<Bed>)[];
  keep?: Study["keep"];
};
function shape(x: object, names: string) {
  check(
    x &&
      typeof x === "object" &&
      !Array.isArray(x) &&
      Object.keys(x).every((k) => names.split(" ").includes(k)),
    "洞穴模板含未登记字段",
  );
}
export function geology(a: Area): Study | undefined {
  const g = a.caveStudy;
  if (g === undefined) return;
  shape(g, "beds keep");
  check(
    Array.isArray(g.beds) && g.beds.length >= 1 && g.beds.length <= 12,
    "需选择 1…12 条原始通道",
  );
  check(
    a.start[3] === "L-1" &&
      a.strokes.length +
        a.ways.length +
        a.features.length +
        a.structures.length ===
        0 &&
      a.previewWater === undefined,
    "洞穴试样不得更改地形、拓扑、交通、水域或建筑",
  );
  const targets = new Set<string>();
  const beds = g.beds.map((input) => {
    shape(input, "target preset relief clusters drips shade");
    const { target, preset } = input;
    check(
      typeof target === "string" &&
        typeof preset === "string" &&
        Object.hasOwn(strata, preset) &&
        !targets.has(target),
      "岩层预设未知或通道重复",
    );
    const f = layout.features.find((v) => v.id === target);
    check(
      f?.kind === "tunnel" &&
        f.points.every(
          (p) =>
            p[3] === "L-1" &&
            p[1] === f.points[0][1] &&
            within(a.bounds, p[0], p[2]),
        ) &&
        (f.height ?? 4.8) >= 4.5 &&
        !baseWater.bodies.some((w) => w.id === target),
      "仅支持区内已测绘的 L-1 水平干燥矿道",
    );
    targets.add(target);
    const { label: _, ...fallback } = strata[preset],
      bed = { ...fallback, ...input };
    for (const k of ["relief", "clusters", "drips", "shade"] as const)
      check(
        Number.isFinite(bed[k]) && bed[k] >= 0 && bed[k] <= 1,
        "岩层控制值需在 0…1",
      );
    return bed;
  });
  const keep = g.keep ?? [];
  check(
    Array.isArray(keep) &&
      keep.length <= 40 &&
      keep.every(
        (p) =>
          Array.isArray(p) &&
          p.length === 3 &&
          p.every(Number.isFinite) &&
          within(a.bounds, p[0], p[1]) &&
          p[2] >= 0.2 &&
          p[2] <= 7,
      ),
    "净空保护圈有误",
  );
  const used = [...cells.values()].filter((c) => targets.has(c.id));
  check(
    used.length > 0 &&
      used.length <= 1400 &&
      used.every(
        (c) =>
          !c.open && !c.shaft && within(a.bounds, c.x + 0.5, c.z + 0.5, 0.5),
      ),
    "超出洞穴总预算或地块边界",
  );
  const [x, y, z] = a.start,
    c = cellAt(x, z);
  check(
    c && targets.has(c.id) && Math.abs(c.floor(x, z) - y) < 0.16,
    "洞穴起点不在目标通道地面",
  );
  check(
    a.templates.every((t) => t.kind === "mine" && t.at[3] === "L-1") &&
      a.objects.every((o) => o.at[3] === "L-1") &&
      a.atmosphere.every((e) => e.layer === "L-1" && e.lights.length <= 4),
    "洞穴试样仅支持地下矿区物件及四盏以内的同层光源",
  );
  return { seed: a.seed, beds, keep };
}
