import catalog from "./rustic-cottages.json";
import seats from "../../checks/v01-f/e/layout.json";
import { sculpt } from "./terrain";
import { compile } from "./compile";
import { assessSeat, bankDistance, localXZ, roadNear } from "./exterior-siting";
import { check } from "../../src/core/protocol";
import type { Project } from "./spec";

type Extent = { min: number[]; max: number[] };
type Spec = {
  rows: {
    id: string;
    sha256: string;
    groundAnchor: string;
    doorWidth: number;
    doorHeight: number;
    supports: {
      plinth: Extent;
      tread: Extent;
      leanTo?: Extent;
      noInteriorFloor: boolean;
    };
    placedInProduction: boolean;
    admission: string;
  }[];
};
type Sites = {
  schema: "windstars.forge.cottage-sites/1";
  units: "m";
  district: string;
  lots: {
    preset: string;
    id: string;
    center: [number, number];
    yawDeg: number;
  }[];
};
const pilot: Sites = {
  schema: "windstars.forge.cottage-sites/1",
  units: "m",
  district: "creekwind",
  lots: [
    { preset: "ridge-stone-v1", id: "cw-inn" },
    { preset: "bench-farm-v1", id: "cw-shop" },
    { preset: "side-lean-v1", id: "cw-store" },
  ].map((s) => {
    const p = seats.plots.find((q) => q.id === s.id)!;
    return { ...s, center: [p.x, p.z] as [number, number], yawDeg: p.yaw };
  }),
};

// Placement feasibility for the existing Forge extension. Does not stamp
// lots, create another scene, supply terrain collider or change road topology.
export function reviewCottages(
  input: Project,
  report: Spec,
  sites: Sites = pilot,
) {
  check(
    sites.schema === "windstars.forge.cottage-sites/1" &&
      sites.units === "m" &&
      Array.isArray(sites.lots) &&
      sites.lots.length >= 1 &&
      sites.lots.length <= 8 &&
      new Set(sites.lots.map((v) => v.id)).size === sites.lots.length,
    "invalid cottage placement recipe",
  );
  const area = input.areas.find((a) => a.id === sites.district);
  check(
    area?.exterior?.channel,
    "cottage siting expects the known exterior channel",
  );
  const terrain = sculpt(area);
  const emitted = compile(input);
  const d = emitted.results.find((r) => r.district.id === area.id)?.district;
  check(
    emitted.ok && d,
    "existing area must compile without this intervention",
  );
  check(
    report.rows.length === catalog.presets.length &&
      new Set(report.rows.map((r) => r.id)).size === report.rows.length,
    "unexpected generated preset set",
  );
  const occupied: { center: [number, number]; radius: number }[] = [];
  return sites.lots.map(({ preset, id, center, yawDeg }) => {
    const q = catalog.presets.find((r) => r.id === preset),
      build = report.rows.find((r) => r.id === preset);
    check(
      q &&
        build &&
        /^[a-f0-9]{64}$/.test(build.sha256) &&
        build.supports.noInteriorFloor &&
        !build.placedInProduction &&
        build.admission === "HOLD" &&
        build.groundAnchor === q.groundAnchor &&
        build.doorWidth === q.door.width &&
        build.doorHeight === q.door.height,
      "unverified preset contract",
    );
    check(
      /^[a-z][a-z0-9-]{0,38}$/.test(id) &&
        center.length === 2 &&
        center.every(Number.isFinite) &&
        Number.isFinite(yawDeg) &&
        Math.abs(yawDeg) <= 180,
      "invalid cottage address",
    );
    const lot = { id, model: q.id, center, yaw: yawDeg };
    const radius = Math.hypot(
      q.width / 2 + (q.leanTo?.width ?? 0) + q.roof_overhang,
      q.length / 2 + q.roof_overhang + 0.5,
    );
    const overlap = occupied.some(
      (a) =>
        Math.hypot(a.center[0] - center[0], a.center[1] - center[1]) <
        a.radius + radius + 0.6,
    );
    occupied.push({ center, radius });
    const s = build.supports,
      px = q.width,
      pz = q.length;
    const local = localXZ(lot.center, lot.yaw);
    const chosen = assessSeat(terrain, lot, {
      width: px,
      depth: pz,
      bottom: s.plinth.min[1],
      floor: s.plinth.max[1],
      doorX: (s.tread.min[0] + s.tread.max[0]) / 2,
      stepWidth: s.tread.max[0] - s.tread.min[0],
      visibleX: px / 2 + q.roof_overhang,
      visibleZ: pz / 2 + q.roof_overhang + 0.13,
    });
    const a = q.roof_overhang + 0.09,
      right = s.leanTo?.max[0] ?? px / 2;
    const box = [
      [-px / 2 - a, -pz / 2 - a],
      [right + a, -pz / 2 - a],
      [right + a, pz / 2 + a],
      [-px / 2 - a, pz / 2 + a],
    ];
    const road = Math.min(
      ...box.map(([x, z]) => roadNear(d.ways, ...local(x, z)).edge),
    );
    const water = Math.min(
      ...box.map(
        ([x, z]) =>
          bankDistance(area.exterior!.channel!, ...local(x, z)).outside,
      ),
    );
    const onPatch = box.every(([x, z]) => terrain.inside(...local(x, z), 0.6));
    let annexFit = true;
    if (s.leanTo) {
      const { min, max } = s.leanTo;
      for (let i = 0; i <= 6; i++)
        for (let j = 0; j <= 12; j++) {
          const y = terrain.y(
            ...local(
              min[0] + (i / 6) * (max[0] - min[0]),
              min[2] + (j / 12) * (max[2] - min[2]),
            ),
          );
          annexFit &&=
            y >= chosen.anchorY + min[1] + 0.02 &&
            y < chosen.anchorY + q.foundation_height - 0.02;
        }
    }
    return {
      preset,
      id,
      xyM: lot.center,
      yawDeg: lot.yaw,
      roadSetbackM: road,
      waterSetbackM: water,
      onPatch,
      terrainFit: chosen.fit && annexFit,
      overlap,
      annexFit,
      suggestedAnchorY: chosen.anchorY,
      decision:
        chosen.fit &&
        annexFit &&
        onPatch &&
        !overlap &&
        road > 0.75 &&
        water > 2
          ? "SEAT_CANDIDATE"
          : "HOLD",
      runtime: "NOT RUN by this command",
      admission: "HOLD",
    };
  });
}
