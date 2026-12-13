import { requireApproved } from "../../src/resources/registry";
import type { Point } from "../../src/cartography/layout";
import type { Area, Placement, Prefab, Project } from "./spec";
import type { Built } from "./compile";
import { mm } from "./terrain";
const id = (prefix: string, used: Set<string>) => {
  let i = 1;
  while (used.has(prefix + "-" + i)) i++;
  const value = prefix + "-" + i;
  used.add(value);
  return value;
};
export const nextId = (a: Area, prefix: string) =>
  id(
    prefix,
    new Set(
      [...a.features, ...a.ways, ...a.structures, ...a.templates, ...a.objects]
        .map((o) => o.id)
        .concat(a.removed),
    ),
  );
type Ops = {
  dx?: number;
  dz?: number;
  dy?: number;
  scale?: number;
  angle?: number;
  snap?: number;
  ground?: boolean;
  align?: "x" | "z";
  model?: string;
  tint?: number;
  solid?: boolean;
  lock?: boolean;
};
const clean = (o: Placement): Placement => {
  const { id, title, model, at, scale, yaw, solid, tint, group, lock } = o;
  return {
    id,
    title,
    model,
    at: [...at],
    scale,
    yaw,
    solid,
    ...(tint !== undefined ? { tint } : {}),
    ...(group ? { group } : {}),
    ...(lock ? { lock } : {}),
  };
};
const average = (list: Placement[]) => {
  if (!list.length) throw Error("请先选择一个或多个模型");
  return [0, 1, 2].map(
    (i) => list.reduce((sum, o) => sum + Number(o.at[i]), 0) / list.length,
  );
};
export function transform(
  list: Placement[],
  opts: Ops,
  y: (x: number, z: number) => number,
) {
  const [cx, cy, cz] = average(list),
    deg = opts.angle ?? 0,
    angle = (deg * Math.PI) / 180,
    k = opts.scale ?? 1;
  const snap = (v: number) =>
    opts.snap ? mm(Math.round(v / opts.snap) * opts.snap) : mm(v);
  return list.map((item) => {
    if (item.lock && opts.lock === undefined)
      throw Error(item.title + " 已锁定，须先解锁");
    const o = clean(item),
      [x, h, z, l] = o.at,
      u = (x - cx) * k,
      v = (z - cz) * k;
    const X = snap(
      (opts.align === "x"
        ? cx
        : cx + u * Math.cos(angle) + v * Math.sin(angle)) + (opts.dx ?? 0),
    );
    const Z = snap(
      (opts.align === "z"
        ? cz
        : cz + v * Math.cos(angle) - u * Math.sin(angle)) + (opts.dz ?? 0),
    );
    o.at = [
      X,
      mm(
        (opts.ground && l === "L0" ? y(X, Z) : cy + (h - cy) * k) +
          (opts.dy ?? 0),
      ),
      Z,
      l,
    ];
    o.yaw = mm(((o.yaw + deg + 900) % 360) - 180);
    o.scale = mm(o.scale * k);
    if (opts.model) {
      const m = requireApproved(opts.model);
      o.title = m.title;
      o.model = m.name;
      o.solid = m.collision !== "none";
    }
    if (opts.tint !== undefined) o.tint = opts.tint;
    if (opts.solid !== undefined) o.solid = opts.solid;
    if (opts.lock !== undefined) o.lock = opts.lock;
    return o;
  });
}
export function override(a: Area, items: Placement[]) {
  const ids = new Set(items.map((o) => o.id));
  a.removed = a.removed.filter((id) => !ids.has(id));
  a.objects = a.objects.filter((o) => !ids.has(o.id));
  a.objects.push(...items.map(clean));
}
export function remove(a: Area, items: Placement[]) {
  if (!items.length || items.some((o) => o.lock))
    throw Error("请选择未锁定的对象");
  const ids = new Set(items.map((o) => o.id));
  a.objects = a.objects.filter((o) => !ids.has(o.id));
  a.removed = [...new Set([...a.removed, ...ids])];
}
export function makePrefab(project: Project, list: Placement[], title: string) {
  const [x, y, z] = average(list);
  if (list.some((o) => o.at[3] !== list[0].at[3]))
    throw Error("不同图层请分别建组");
  const prefab: Prefab = {
    id: id("group", new Set(project.prefabs.map((p) => p.id))),
    title,
    members: list.map((o) => ({
      ...clean(o),
      lock: false,
      at: [mm(o.at[0] - x), mm(o.at[1] - y), mm(o.at[2] - z), o.at[3]],
    })),
  };
  project.prefabs.push(prefab);
  return prefab;
}
export function placePrefab(
  a: Area,
  prefab: Prefab,
  target: Point,
  opts: Ops,
  y: (x: number, z: number) => number,
) {
  const [x, h, z, l] = target,
    used = new Set(a.objects.map((o) => o.id).concat(a.removed));
  const group = nextId(a, "set");
  const objects = transform(
    prefab.members.map((o) => ({
      ...o,
      at: [o.at[0] + x, o.at[1] + h, o.at[2] + z, l] as Point,
    })),
    opts,
    y,
  );
  for (const o of objects) {
    o.id = id("placed-" + a.id.slice(0, 14), used);
    o.group = group + "-" + objects[0].id;
  }
  override(a, objects);
  return objects;
}
