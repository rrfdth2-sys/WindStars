// Forge-side diagnostics only. No solver, mutable game objects, tick, force or save APIs.
import type { Body, Position, WaterPlan, XYZ } from "./water-api1";
import type { Column } from "../../src/cartography/water/field";

export const hydroPreviewVersion = "forge-hydro-preview/1";
type Row = { id: string; kind: string; hostWaterId?: string };
type Link = Row & { from: string; to: string };
type Mapping = Readonly<{ id: string; type: "reach" | "storage" | "fall" }>;
type Section = {
  bottomWidth_m: number;
  sideSlope: number;
  bankfullDepth_m: number;
};
type Plan = Pick<WaterPlan, "schema" | "world" | "bounds" | "bodies">;
type Network = {
  schema: "w11-hydro/1";
  nodes: readonly Row[];
  links: readonly Link[];
};
export interface HydroReader {
  linkState(id: string): { flow_m3s: number; overbank: boolean };
  sampleReach(
    id: string,
    t: number,
  ): {
    surfaceElevation_m: number;
    depth_m: number;
    meanVelocity_ms: number;
    section: Section;
  };
  storageState(id: string): { level_m: number; volume_m3: number };
  area(section: Section, depth: number): number; // supplied W11 helper, never a second solver
}

const finite = (...v: number[]) => v.every(Number.isFinite);
const validT = (t: number) => Number.isFinite(t) && t >= 0 && t <= 1;

function stationing(points: XYZ[], width: number) {
  let total = 0;
  const lines = points.slice(1).map(([x, y, z], i) => {
    const [x0, y0, z0] = points[i],
      dx = x - x0,
      dz = z - z0,
      length = Math.hypot(dx, dz);
    if (!finite(x, y, z, x0, y0, z0, length) || length <= 0 || y > y0 + 1e-5)
      throw Error("Invalid downstream geometry");
    const start = total;
    total += length;
    return { start, x0, z0, dx: dx / length, dz: dz / length, length };
  });
  if (!lines.length || !finite(total, width) || width <= 0)
    throw Error("Missing reach geometry");
  return {
    // S4 chooses the nearest XZ section, keeping the earlier one on equal distances.
    project(p: Position) {
      if (!finite(p.x, p.y, p.z)) throw RangeError("Non-finite world point");
      let distance = Infinity,
        t = 0,
        lateral_m = 0;
      for (const s of lines) {
        const x = p.x - s.x0,
          z = p.z - s.z0;
        const u = Math.max(0, Math.min(s.length, x * s.dx + z * s.dz));
        const d = Math.hypot(x - s.dx * u, z - s.dz * u);
        if (d < distance) {
          distance = d;
          t = (s.start + u) / total;
          lateral_m = z * s.dx - x * s.dz;
        }
      }
      if (distance > width / 2) throw RangeError("Outside reach");
      return { t, lateral_m };
    },
    // Horizontal downstream tangent, not a second velocity or a force.
    direction(t: number) {
      if (!validT(t)) throw RangeError("Invalid reach station");
      const s =
        lines.find((q) => t <= (q.start + q.length) / total) ?? lines.at(-1)!;
      return { x: s.dx, y: 0, z: s.dz };
    },
  };
}

type Reason =
  | "dry"
  | "unmapped"
  | "unavailable"
  | "outside"
  | "stale"
  | "invalid"
  | "overbank"
  | "fall-not-enabled";
const fallback = (reason: Reason) =>
  Object.freeze({ mode: "s4-only" as const, reason });

// Also usable by an OFFLINE Forge station test before a new S4 body is registered.
export function readHydroReach(
  reader: Pick<HydroReader, "area" | "sampleReach" | "linkState">,
  id: string,
  t: number,
) {
  if (!validT(t)) return fallback("invalid");
  try {
    const { depth_m, meanVelocity_ms, surfaceElevation_m, section } =
      reader.sampleReach(id, t);
    const { flow_m3s, overbank } = reader.linkState(id);
    const { bottomWidth_m, sideSlope, bankfullDepth_m } = section;
    if (
      !finite(
        depth_m,
        meanVelocity_ms,
        surfaceElevation_m,
        flow_m3s,
        bottomWidth_m,
        sideSlope,
        bankfullDepth_m,
      ) ||
      Math.min(depth_m, meanVelocity_ms, flow_m3s, sideSlope) < 0 ||
      bottomWidth_m <= 0 ||
      bankfullDepth_m <= 0 ||
      typeof overbank !== "boolean"
    )
      return fallback("invalid");
    if (overbank || depth_m > bankfullDepth_m) return fallback("overbank");
    const area_m2 = reader.area(section, depth_m);
    if (
      !finite(area_m2) ||
      area_m2 < 0 ||
      depth_m > 0 !== area_m2 > 0 ||
      (!depth_m && meanVelocity_ms !== 0)
    )
      return fallback("invalid");
    // The link flux is the previous step's downstream volume/time, not local discharge.
    return Object.freeze({
      mode: "w11-shadow" as const,
      depth_m,
      meanVelocity_ms,
      surfaceElevation_m,
      area_m2,
      outletFlow_m3s: flow_m3s,
    });
  } catch {
    return fallback("invalid");
  }
}

// plan: validated S4 catalogue. network: validated by W11 before binding.
// The editor can narrow coverage further with the actual exterior mask (x,z metres).
export function createHydroPreview(
  plan: Plan,
  network?: Network,
  inside: (x: number, z: number) => boolean = () => true,
) {
  if (
    plan.world !== "windstars" ||
    plan.schema !== 1 ||
    (network && network.schema !== "w11-hydro/1")
  )
    throw Error("Incompatible water contract");
  const [left, top, right, bottom] = plan.bounds;
  if (!finite(left, top, right, bottom) || left >= right || top >= bottom)
    throw Error("Invalid coverage");
  const hosts = new Map(plan.bodies.map((b) => [b.id, b]));
  if (hosts.size !== plan.bodies.length) throw Error("Duplicate S4 id");
  const mappings = new Map<string, Mapping>();
  const ids = new Set<string>();
  const routes = new Map<string, ReturnType<typeof stationing>>();
  const ends = new Map<string, Readonly<{ from: string; to: string }>>();
  function bind(row: Row, link?: Link) {
    const { id, kind: type, hostWaterId } = row;
    if (typeof id !== "string" || !id.trim() || ids.has(id))
      throw Error("Duplicate or invalid W11 id");
    ids.add(id);
    if (hostWaterId === undefined) return;
    const b = hosts.get(hostWaterId);
    if (!b || mappings.has(hostWaterId))
      throw Error("Unknown or duplicate S4 mapping");
    if (
      type === "reach" &&
      link &&
      ["river", "creek", "underground", "sky"].includes(b.kind)
    ) {
      routes.set(id, stationing(b.points, b.width));
      ends.set(id, Object.freeze({ from: link.from, to: link.to }));
    } else if (
      !(
        type === "storage" &&
        !link &&
        (b.kind === "lake" || b.kind === "pond")
      ) &&
      !(type === "fall" && link && b.kind === "waterfall")
    )
      throw Error("Incompatible water kind");
    mappings.set(hostWaterId, Object.freeze({ type, id }));
  }
  if (network) {
    for (const n of network.nodes) bind(n);
    const nodeIds = new Set(ids);
    for (const l of network.links) {
      if (l.from === l.to || !nodeIds.has(l.from) || !nodeIds.has(l.to))
        throw Error("Unresolved link");
      bind(l, l);
    }
  }
  const route = (id: string) => {
    const r = routes.get(id);
    if (!r) throw RangeError("Unknown reach");
    return r;
  };
  const covered = (p: Position) =>
    finite(p.x, p.y, p.z) &&
    p.x >= left &&
    p.x <= right &&
    p.z >= top &&
    p.z <= bottom &&
    inside(p.x, p.z);
  return Object.freeze({
    version: hydroPreviewVersion,
    resolveWaterId: (hostWaterId: string) => mappings.get(hostWaterId),
    projectToReach(position: Position, linkId: string) {
      if (!covered(position)) throw RangeError("Outside coverage");
      return route(linkId).project(position);
    },
    flowDirection: (linkId: string, t: number) => route(linkId).direction(t),
    // Use the caller's existing S4 query. Return only a detached editor observation.
    observe(position: Position, column: Column | null, reader?: HydroReader) {
      if (!column) return fallback("dry");
      try {
        const b: Body = column.body;
        const mapping = mappings.get(b.id);
        if (!mapping) return fallback("unmapped");
        if (!reader) return fallback("unavailable");
        if (hosts.get(b.id) !== b) return fallback("stale");
        if (!covered(position)) return fallback("outside");
        if (
          !finite(column.surfaceY, column.bedY, column.depth) ||
          column.depth <= 0 ||
          Math.abs(column.surfaceY - column.bedY - column.depth) > 1e-6
        )
          return fallback("invalid");
        const { id, type } = mapping;
        const base = {
          mode: "w11-shadow" as const,
          hostWaterId: b.id,
          layer: b.layer,
          id,
        };
        if (type === "fall") return fallback("fall-not-enabled");
        if (type === "storage") {
          const { level_m, volume_m3 } = reader.storageState(id);
          if (!finite(level_m, volume_m3) || volume_m3 < 0)
            return fallback("invalid");
          return Object.freeze({
            ...base,
            type,
            surfaceElevation_m: level_m,
            volume_m3,
          });
        }
        const { t, lateral_m } = route(id).project(position);
        const candidate = readHydroReach(reader, id, t);
        if (candidate.mode === "s4-only") return candidate;
        return Object.freeze({
          ...base,
          type,
          ...ends.get(id)!,
          t,
          lateral_m,
          ...candidate,
        });
      } catch {
        return fallback("invalid");
      }
    },
  });
}
