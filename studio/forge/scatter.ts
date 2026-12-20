import { compiledFeature } from "./validate";
import {
  type Feature,
  type Point,
  passage,
  layout,
} from "../../src/cartography/layout";
import { distance, onSpan, track } from "../../src/cartography/paths";
import type { Structure, Way } from "../../src/cartography/region";
import {
  requireApproved,
  selectAssets,
  type Asset,
} from "../../src/resources/registry";
import {
  types,
  type Area,
  type Placement,
  type Template,
  type PlanItem,
  type Finding,
} from "./spec";
import { type Terrain, mm } from "./terrain";
import { waters } from "../../src/cartography/water/map";

function rng(seed: number, key: string) {
  let x = seed;
  for (const letter of key) x = Math.imul(x ^ letter.charCodeAt(0), 16777619);
  return () => (x = (Math.imul(1664525, x) + 1013904223) >>> 0) / 4294967296;
}
export function footprint(asset: Asset, scale: number) {
  return asset.collision === "trunk"
    ? 0.48 * scale
    : asset.collision === "box"
      ? Math.hypot(asset.size[0], asset.size[2]) * 0.5 * scale
      : 0.23 * scale;
}
export function radius(obj: Structure) {
  return (
    { inn: 8.15, hall: 4.5, lamp: 0.22, platform: 3.05 }[obj.kind] * obj.scale
  );
}
function palette(t: Template, seed: number) {
  if (t.models) return t.models.map(requireApproved);
  // Styles are variations inside the approved hand-painted collection.
  const roles: Partial<Record<Template["kind"], string>> = {
    forest: "树木",
    grassland: "草地",
    flowers: "花海",
    alpine: "松树",
    mine: "矿区",
    ruins: "岩石",
    garden: "天空花园",
  };
  const assets = selectAssets({
    style: "风格化",
    area: roles[t.kind],
    ...t.assetQuery,
    seed,
    limit: 24,
    maxTriangles: t.budget,
  });
  return assets.filter(
    (a) =>
      !(a.name === "TwistedTree_1" && t.kind !== "garden") &&
      !/_5$/.test(a.name) &&
      (t.kind !== "grassland" || a.collision === "none") &&
      (t.kind !== "mine" || a.collision === "box") &&
      (t.kind !== "garden" || a.category === "植被"),
  );
}
export function clearance(
  at: Point,
  r: number,
  features: Feature[],
  ways: Way[],
) {
  const [x, y, z, l] = at;
  for (const w of ways)
    for (const p of w.points)
      if (
        l === p[3] &&
        distance(p, at) < w.width * 0.5 + r + 0.48 &&
        Math.abs(y - p[1]) < 4
      )
        return w.id;
  for (const f of features) {
    if (f.kind === "island") continue;
    if (passage(f.kind)) {
      if (
        f.kind === "portal" &&
        l === "L0" &&
        distance(at, f.points[1]) < r + 4.4
      )
        return f.id;
      if (!l.startsWith("L-") && f.kind !== "portal") continue;
      const pts = track(f);
      for (let i = 1; i < pts.length; i++) {
        const s = onSpan(x, z, pts[i - 1], pts[i]);
        if (
          Math.abs(s.y - y) < (l === "L0" ? 7 : 2) &&
          s.d < r + (l === "L0" ? (f.width ?? 4) * 0.5 + 0.6 : 1.1)
        )
          return f.id;
      }
      continue;
    }
    for (const p of f.points) {
      if (p[3] !== l) continue;
      const keepout =
        f.kind === "mark"
          ? 1.4
          : f.kind === "model"
            ? f.solid
              ? footprint(requireApproved(f.model!), f.scale ?? 1)
              : 0.1
            : 5.9;
      if (distance(at, p) < r + keepout) return f.id;
    }
  }
}
export function distribute(
  a: Area,
  t: Terrain,
  ways: Way[],
  findings: Finding[],
) {
  const features = structuredClone(a.features.map(compiledFeature)),
    structures = structuredClone(a.structures);
  const selected: PlanItem[] = [],
    reserved = new Set([
      ...a.removed,
      ...a.objects.map((o) => o.id),
      ...a.structures.map((o) => o.id),
    ]);
  let triangles = 0;
  const occupied = structures.map((s) => ({
    at: s.at,
    r: radius(s),
    id: s.id,
    solid: true,
  }));
  function add(o: Placement, source?: string) {
    const asset = requireApproved(o.model),
      r = footprint(asset, o.scale);
    occupied.push({ at: o.at, r, id: o.id, solid: o.solid });
    triangles += asset.triangles;
    selected.push({
      ...o,
      model: asset.name,
      source,
      triangles: asset.triangles,
    });
  }
  for (const o of a.objects) add(o);
  for (const gen of a.templates) {
    const {
      id,
      kind,
      at: [cx, cy, cz, layer],
      count,
      radius: spread,
    } = gen;
    const total = Math.round(count * (gen.density ?? 1)),
      seed = gen.seed ?? a.seed;
    const candidates = palette(gen, seed),
      theme = gen.style ?? "jade";
    const building = ["village", "town", "buildings", "lookout"].includes(kind);
    const zone = ["island", "chamber"].includes(kind);
    let placed = 0,
      cost = 0;
    for (let i = 0; i < total; i++) {
      const uid = id + "-" + (i + 1).toString(36);
      if (reserved.has(uid)) {
        placed++;
        continue;
      }
      const random = rng(seed, uid),
        between = ([lo, hi]: [number, number]) => mm(lo + random() * (hi - lo));
      for (let k = 0; k < (gen.anchors ? 1 : 80); k++) {
        let angle = random() * Math.PI * 2, rad = Math.sqrt(random()) * spread;
        let squeeze=1;
        if(gen.pattern==="rings")rad=spread*(.22+.78*rad/spread);
        if(gen.pattern==="ring")rad=spread*(.72+.22*rad/spread);
        if(gen.pattern==="ridge"){squeeze=.7;angle+=i*.8;}
        if(gen.pattern==="corners"){angle=Math.PI*(i%4+.5)/2+(angle-Math.PI)*.17;rad=spread*(.56+.41*rad/spread);}
        if(gen.pattern==="deck"||gen.pattern==="deck-loose"){
          angle=Math.PI*.18+angle*.63;
          rad=gen.pattern==="deck"?spread*(.71+.22*rad/spread):spread*(.48+.4*rad/spread);
        }
        const [x, z] = gen.anchors?.[i] ?? [
          mm(cx + Math.sin(angle) * rad*squeeze),
          mm(cz + Math.cos(angle) * rad),
        ];
        if (gen.anchors && !gen.anchors[i]) continue;
        const y = layer === "L0" ? mm(t.y(x, z)) : cy;
        if (
          layer === "L0" &&
          (y < 0 ||
            t.grade(x, z) > (gen.grade ?? 0.72) ||
            (gen.materials && !gen.materials.includes(t.material(x, z))))
        )
          continue;
        if (gen.altitude && (y < gen.altitude[0] || y > gen.altitude[1]))
          continue;
        const at: Point = [x, y, z, layer],
          scale = between(gen.scale ?? [0.8, 1.1]),
          yaw = between(gen.yaw ?? [-180, 180]);
        const asset = candidates[Math.floor(random() * candidates.length)];
        if (!asset && !building && !zone) break;
        const inn = kind === "village" || (kind === "town" && i % 3 !== 2);
        const r = building
          ? inn
            ? 8.15
            : 4.5 * scale
          : zone
            ? Math.min(16, Math.max(5, spread / 2))
            : footprint(asset, scale);
        if (
          !t.inside(x, z, r + 0.25) ||
          clearance(at, r+(gen.margin??0), features, ways) ||
          ((gen.pattern||gen.margin!==undefined) && (clearance(at,r,layout.features,[]) ||
            layer==="L0" && !!waters.sample({x,y,z},0,.02))) ||
          distance(at, a.start) < 1 + r ||
          occupied.some(
            (o) =>
              o.at[3] === layer &&
              distance(o.at, at) < Math.max(gen.spacing ?? 0.4, r + o.r + 0.24),
          )
        )
          continue;
        const title = types[kind] + " " + (i + 1);
        if (building) {
          if (
            inn &&
            [
              [6, 6],
              [-6, 6],
              [-6, -6],
              [6, -6],
            ].some(([dx, dz]) => Math.abs(t.y(x + dx, z + dz) - y) > 0.35)
          )
            continue;
          const p: Structure = {
            id: uid,
            title,
            at: [x, mm(y + (inn ? 0.14 : 0)), z, layer],
            kind: inn ? "inn" : "hall",
            yaw: inn ? 0 : yaw,
            scale: inn ? 1 : scale,
            color: theme === "indigo" ? 0x45476f : 0x256268,
          };
          structures.push(p);
          occupied.push({ at, r, id: uid, solid: true });
        } else if (zone) {
          const width = kind === "island" ? r : Math.min(18, Math.round(r) * 2);
          features.push(
            kind === "island"
              ? { kind: "island", id: uid, title, points: [at], width }
              : {
                  kind: "tunnel",
                  id: uid,
                  title,
                  points: [
                    [Math.round(x) - 2, y, Math.round(z), layer],
                    [Math.round(x) + 2, y, Math.round(z), layer],
                  ],
                  width,
                  height: 7,
                },
          );
          occupied.push({ at, r, id: uid, solid: true });
        } else {
          if (
            cost + asset.triangles > (gen.budget ?? Infinity) ||
            triangles + asset.triangles > (a.budget ?? Infinity)
          )
            continue;
          const tint =
            gen.tint ??
            (asset.collision === "trunk"
              ? { jade: 0x79be86, indigo: 0x609991, amber: 0xffbd71 }[theme]
              : 0xffffff);
          add(
            {
              id: uid,
              model: asset.name,
              title,
              scale,
              yaw,
              at,
              solid: asset.collision !== "none",
              tint,
            },
            id,
          );
          cost += asset.triangles;
        }
        placed++;
        break;
      }
    }
    if (placed < total)
      findings.push({
        level: "warning",
        item: id,
        code: "DENSITY",
        msg: "预算/坡度/净空限制：" + placed + " / " + total + "，未强行补满",
        at: gen.at,
      });
  }
  for (const o of selected)
    features.push({
      kind: "model",
      id: o.id,
      title: o.title,
      points: [o.at],
      model: o.model,
      scale: o.scale,
      yaw: o.yaw,
      solid: o.solid,
      ...(o.tint !== undefined ? { tint: o.tint } : {}),
    });
  return { features, structures, selected, triangles };
}
