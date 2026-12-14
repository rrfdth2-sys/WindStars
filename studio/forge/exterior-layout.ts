import { compile } from "./compile";
import { sculpt, mm } from "./terrain";
import { edges, distance } from "../../src/cartography/paths";
import { requireApproved } from "../../src/resources/registry";
import { LEGACY_EDGE, type XZ } from "../../src/cartography/exterior";
import { check } from "../../src/core/protocol";
import type { Way } from "../../src/cartography/region";
import type { Project, Template } from "./spec";
import type { Point } from "../../src/cartography/layout";
import {
  assessSeat,
  bankDistance,
  roadNear,
  type LotShape,
  type Lot,
} from "./exterior-siting";

type Lane = {
  id: string;
  title: string;
  role: "access" | "loop" | "bank" | "lookout";
  width: number;
  xz: XZ[];
};
type Patch = Omit<Template, "at"> & {
  center: XZ;
  habitat: "dry-slope" | "grove" | "brook-shoulder" | "sun-meadow";
};
export type ExteriorLayout = {
  schema: "windstars.forge.exterior-layout.1";
  district: string;
  units: "m";
  maxGrade: number;
  surface?: Way["surface"];
  maxCrossGrade: number;
  plantTriangles: number;
  sourceBytes: number;
  ways: Lane[];
  patches: Patch[];
  envelopes: Record<string, LotShape>;
  plots: Lot[];
  reserves: { id: string; role: string; center: XZ; radius: number }[];
  landing: XZ;
};
const equal = (p: XZ, q: XZ) => p[0] === q[0] && p[1] === q[1];
const length = (p: XZ, q: XZ) => Math.hypot(p[0] - q[0], p[1] - q[1]);
const finiteXZ = (p: XZ) =>
  Array.isArray(p) && p.length === 2 && p.every(Number.isFinite);
const offset = (x: number, z: number) =>
  Math.max(Math.abs(x), Math.abs(z)) - LEGACY_EDGE;

/** Editor-only composition. Let schema 2 and the normal Forge compiler own all
 * terrain, traces, distribution, registrations, source budgets and collisions.
 * Never writes a District directly, moves the seam or stamps foundations. */
export function previewExterior(input: Project, recipe: ExteriorLayout) {
  const p = structuredClone(input),
    a = p.areas.find((o) => o.id === recipe.district);
  if (!a?.exterior?.channel)
    throw Error("an exterior channel design is required");
  const c = a.exterior.channel;
  check(
    recipe.schema === "windstars.forge.exterior-layout.1" &&
      recipe.units === "m",
    "layout version/units",
  );
  check(
    recipe.maxGrade > 0 &&
      recipe.maxGrade <= 0.22 &&
      recipe.maxCrossGrade > 0 &&
      recipe.maxCrossGrade <= 0.2,
    "access grade policy",
  );
  check(
    recipe.plantTriangles > 0 &&
      recipe.sourceBytes > 0 &&
      recipe.ways.length <= 32 &&
      recipe.plots.length <= 32 &&
      recipe.patches.length <= 32,
    "layout limits",
  );
  const t = sculpt(a);
  function point(q: XZ): Point {
    check(finiteXZ(q) && t.inside(...q), "layout point outside");
    return [q[0], mm(t.y(...q)), q[1], "L0"];
  }
  const keys = ["access", "loop", "lookout", "bank"];
  check(
    recipe.ways.length === keys.length &&
      keys.every((k) => recipe.ways.some((w) => w.role === k)),
    "must provide access, loop and two distinct destinations",
  );
  const connected: XZ[] = [];
  for (const w of recipe.ways) {
    check(
      w.xz.length >= 3 && w.xz.length <= 40 && w.xz.every(finiteXZ),
      "lane control count",
    );
    const q = w.xz[0];
    if (w.role === "access")
      check(connected.length === 0, "one access route first");
    else
      check(
        connected.some((v) => equal(v, q)),
        "disconnected branch",
      );
    if (w.role === "loop")
      check(equal(q, w.xz.at(-1)!) && w.xz.length >= 5, "open loop");
    if (w.role === "bank")
      check(equal(recipe.landing, w.xz.at(-1)!), "bank landing mismatch");
    connected.push(...w.xz);
    a.ways.push({
      id: w.id,
      title: w.title,
      kind: "path",
      width: w.width,
      nodes: w.xz.map(point),
      maxGrade: recipe.maxGrade,
      ...(recipe.surface !== undefined ? { surface: recipe.surface } : {}),
    });
  }
  for (const { center, habitat, ...params } of recipe.patches) {
    check(
      params.count <= 100 && !!params.models?.length,
      "explicit approved habitat palette required",
    );
    for (const key of params.models!)
      check(requireApproved(key).category === "植被", "not a plant");
    a.templates.push({ ...params, at: point(center) });
  }
  // Respect stricter area-level budgets. Existing features retain their full cost.
  a.budget = Math.min(a.budget ?? Infinity, recipe.plantTriangles);
  a.sourceByteBudget = Math.min(
    a.sourceByteBudget ?? Infinity,
    recipe.sourceBytes,
  );
  const result = compile(p);
  const item = result.results.find((r) => r.district.id === a.id)!;
  const { district: d, selected } = item;
  check(
    result.ok &&
      !item.findings.some(
        (f) => f.code === "ROAD_GAP" || f.code === "CROSS_SLOPE",
      ),
    "Forge findings: " +
      item.findings.map((f) => f.item + ":" + f.code).join(", "),
  );
  function stations(w: Way) {
    let along = 0,
      cross = 0,
      l = 0,
      tread = 0,
      minBank = Infinity,
      sideDev = 0;
    const rows = edges(w);
    for (const [i, v] of w.points.entries()) {
      check(
        offset(v[0], v[2]) > w.width / 2 + 1.32,
        "old scatter would be altered",
      );
      if (i) {
        const h = distance(v, w.points[i - 1]),
          rise = Math.abs(v[1] - w.points[i - 1][1]);
        l += h;
        tread += Math.hypot(h, rise);
        along = Math.max(along, rise / h);
      }
      const yy = rows[i].map(([x, , z]) => {
        check(t.inside(x, z), "lane outside");
        minBank = Math.min(minBank, bankDistance(c, x, z).outside);
        return t.y(x, z);
      });
      cross = Math.max(cross, Math.abs(yy[0] - yy[1]) / w.width);
      sideDev = Math.max(
        sideDev,
        Math.abs((yy[0] + yy[1]) / 2 - t.y(v[0], v[2])),
      );
    }
    check(
      along <= recipe.maxGrade &&
        cross <= recipe.maxCrossGrade &&
        minBank >= 1 &&
        sideDev <= 0.05,
      "grade, bank or drape failure: " + w.id,
    );
    return {
      id: w.id,
      n: w.points.length,
      planM: mm(l),
      traceM: mm(tread),
      maxGrade: mm(along),
      maxCrossGrade: mm(cross),
      maxDrapeBiasM: mm(sideDev),
      bankSetbackM: mm(minBank),
      anchors: [w.points[0], w.points.at(-1)],
    };
  }
  const ways = d.ways
    .filter((w) => recipe.ways.some((q) => w.id === q.id))
    .map(stations);
  const occupied: { id: string; center: XZ; radius: number }[] = [];
  function reserve(id: string, center: XZ, radius: number) {
    check(
      /^[a-z][a-z0-9-]{0,38}$/.test(id) &&
        finiteXZ(center) &&
        radius > 0 &&
        Number.isFinite(radius) &&
        t.inside(...center, radius) &&
        roadNear(d.ways, ...center).edge >= radius &&
        bankDistance(c, ...center).outside >= radius + 1.7,
      "lot setback: " + id,
    );
    check(
      !occupied.some(
        (b) => b.id === id || length(b.center, center) < radius + b.radius,
      ),
      "reserved lot overlap: " + id,
    );
    occupied.push({ id, center, radius });
  }
  for (const r of recipe.reserves) reserve(r.id, r.center, r.radius);
  const plots = recipe.plots.map((o) => {
    const env = recipe.envelopes[o.model];
    check(
      !!env &&
        env.visibleX >= env.width / 2 + 0.08 &&
        env.visibleZ >= env.depth / 2 + 0.5 &&
        env.width * env.depth >= 20 &&
        env.width * env.depth <= 45,
      "small envelope: " + o.id,
    );
    reserve(o.id, o.center, Math.hypot(env.visibleX, env.visibleZ) + 0.3);
    const s = assessSeat(t, o, env),
      nearest = roadNear(d.ways, ...s.foot);
    check(
      s.fit && nearest.edge >= 2 && nearest.edge <= 5.25,
      "foundation or step access: " + o.id,
    );
    return {
      id: o.id,
      model: o.model,
      x: o.center[0],
      anchorY: s.anchorY,
      z: o.center[1],
      yaw: o.yaw,
      samples: s.samples,
      reliefM: mm(s.relief),
      riseM: s.frontRise.map(mm),
      frontClearM: mm(nearest.edge),
      to: nearest.id,
      approachXZ: s.foot.map(mm),
      laneXZ: [mm(nearest.x), mm(nearest.z)],
      bankSetbackM: mm(bankDistance(c, ...o.center).outside),
      headroomToUpperM: mm(s.upper - s.anchorY),
    };
  });
  const plants = selected
    .filter((o) => recipe.patches.some((p) => p.id === o.source))
    .map((o) => {
      const def = recipe.patches.find((p) => p.id === o.source)!;
      const [x, y, z] = o.at,
        asset = requireApproved(o.model);
      const bank = bankDistance(c, x, z),
        r = asset.collision === "trunk" ? 3 * o.scale : 1.2 * o.scale;
      check(
        offset(x, z) > r + 1.35 &&
          t.inside(x, z, r) &&
          bank.outside >= r &&
          Math.abs(y - t.y(x, z)) <= 0.00051,
        "root or setback: " + o.id,
      );
      if (def.habitat === "brook-shoulder")
        check(
          bank.outside <= 16 && y > bank.level,
          "not a dry shoulder: " + o.id,
        );
      if (def.habitat === "dry-slope")
        check(
          t.grade(x, z) >= 0.05 && bank.outside >= 6,
          "not a dry slope: " + o.id,
        );
      check(
        !occupied.some((q) => length([x, z], q.center) < q.radius + r),
        "plant/lot: " + o.id,
      );
      return {
        id: o.id,
        bank: bank.outside,
        grade: t.grade(x, z),
        root: Math.abs(t.y(x, z) - y),
      };
    });
  const patches = recipe.patches.map((q) => {
    const group = plants.filter((o) =>
      selected.some((s) => s.id === o.id && s.source === q.id),
    );
    check(group.length > 0, "empty habitat: " + q.id);
    return {
      id: q.id,
      requested: q.count,
      n: group.length,
      minBankM: mm(Math.min(...group.map((g) => g.bank))),
      maxSlope: mm(Math.max(...group.map((g) => g.grade))),
      maxRootAnchorMm: mm(1000 * Math.max(...group.map((g) => g.root))),
    };
  });
  return {
    project: result.project,
    district: d,
    ways,
    plots,
    patches,
    findings: item.findings,
    audit: item.audit,
  };
}
