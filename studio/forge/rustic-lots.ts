// Opt-in DEV trial only. No game-loop, save-file, district or catalogue format change.
import * as T from "three";
import {guardDoorViews,type Arm} from "./rustic-camera";
import type { WorldCore } from "../../src/world/world";
import { step, type Physics } from "../../src/physics";
import { check, hash } from "../../src/core/protocol";
import {
  trialSettings,
  exteriorDistricts,
  districtAt,
} from "../../src/cartography/active";
import { reserveMeadow } from "../../src/nature";
import { porchMask } from "./rustic-clearance";
import { surveyedOuterTread } from "./rustic-step";
import { height } from "../../src/land";
import { mountDwelling, dwellings } from "./rustic-probe";
import seats from "./rustic-seats.json";
import layout from "../../checks/v01-f/e/layout.json";
type Plot = (typeof layout.plots)[number];
type Probe = Awaited<ReturnType<typeof mountDwelling>>;
type Unit = { plot: Plot; probe: Probe; key: string; stopM: number };
const live = new WeakMap<WorldCore, readonly Unit[]>();
export const homesOf = (world: WorldCore) => live.get(world);
type Patch = ReturnType<typeof reserveMeadow>;
const overlays = new WeakMap<
  WorldCore,
  {
    inspect: () => { id: string; tiles: ReturnType<Patch["inspect"]> }[];
    release: () => void;
  }
>();
export const inspectMeadow = (world: WorldCore) =>
  overlays.get(world)?.inspect();
export const unmountRusticLots = (world: WorldCore) =>
  overlays.get(world)?.release();
const B24 = "928ce5750be753d9886bc13ffe125608511c950004550ea55b5514970ea1b080";

export async function verifyGround(base: unknown[], extension: unknown[]) {
  check((await hash(JSON.stringify(base))) === B24, "B24 trial mismatch");
  check(
    (await hash(JSON.stringify(extension))) === layout.source.districts,
    "re-screen altered terrain",
  );
}

async function readPart(id: string, variant: "lod0" | "col") {
  const res = await fetch(
    "/.studio-build/v01b-private/" + id + "_" + variant + ".glb",
    {
      credentials: "omit",
      mode: "same-origin",
      redirect: "error",
    },
  );
  check(res.ok, "private V01-B candidate missing");
  return new Uint8Array(await res.arrayBuffer());
}

export async function mountRusticLots(
  scene: T.Scene,
  phys: Physics,
  world: WorldCore,
  arm?: Arm,
) {
  check(
    import.meta.env.DEV &&
      trialSettings &&
      new URLSearchParams(location.search).get("studio") === "2",
    "isolated trial only",
  );
  check(!live.has(world), "duplicate rustic mount");
  const subset = trialSettings.districts.filter((d) => !d.exterior);
  await verifyGround(subset, exteriorDistricts);
  const mounted: Unit[] = [];
  const masks: { id: string; handle: Patch }[] = [];
  let supportedRestore: ReturnType<typeof surveyedOuterTread>;
  let releaseArm: (()=>void)|undefined;
  const old = {
    tick: world.tick,
    inside: world.inside,
    interact: world.interact,
    restore: world.restore,
  };
  try {
    for (const row of dwellings) {
      const seat = seats.lots[row.template as keyof typeof seats.lots];
      const matches = layout.plots.filter((p) => p.model === row.template);
      check(
        matches.length === 1 &&
          seat?.assetId === row.id &&
          seat.state === "HOLD" &&
          !row.approved,
        "unreviewed or ambiguous plot",
      );
      const plot = matches[0],
        yaw = (plot.yaw * Math.PI) / 180;
      check(
        districtAt(plot.x, plot.z) === exteriorDistricts[0] &&
          plot.bankSetbackM > 0,
        "unplaced exterior plot",
      );
      check(
        seat.collision.proxySha256 === row.colSha &&
          seat.collision.visualSha256 === row.lod0Sha,
        "stale seat",
      );
      const origin = new T.Vector3(plot.x, plot.anchorY, plot.z);
      const key = plot.id + "/" + seat.door.id;
      check(!mounted.some((m) => m.key === key), "duplicate entrance");
      const [lod, col] = await Promise.all([
        readPart(row.id, "lod0"),
        readPart(row.id, "col"),
      ]);
      const probe = await mountDwelling(
        scene,
        phys,
        row.id,
        origin,
        yaw,
        lod,
        col,
        height,
      );
      // E's surveyed approach samples the ground 15 cm from the stair.
      // A standing interaction needs actual capsule radius + clearance at that edge.
      const stopM =
        seat.step.max[2] - seat.threshold[2] + phys.capsule.radius() + 0.08;
      mounted.push({ probe, key, plot, stopM });
      check(
        stopM <= seat.door.interaction_radius &&
          stopM > seat.approachXZ[1] - seat.threshold[2],
        "unreachable stand-off",
      );
      check(
        probe.entry.distanceTo(new T.Vector3().fromArray(seat.threshold)) <
          0.001 && probe.anchors.door_anchors[0].id === seat.door.id,
        "stale door",
      );
      const at = probe.toWorld(
        new T.Vector3(seat.approachXZ[0], 0, seat.approachXZ[1]),
      );
      check(
        Math.hypot(at.x - plot.approachXZ[0], at.z - plot.approachXZ[1]) <=
          0.002,
        "stale approach",
      );
      probe.root.name = "dev.lot." + plot.id;
    }
    for (const unit of mounted) {
      masks.push({
        id: unit.plot.id,
        handle: reserveMeadow(scene, porchMask(unit, phys.capsule.radius())),
      });
    }
    if (new URLSearchParams(location.search).get("rusticStep") === "1") {
      const loft = mounted.find(u => u.plot.id === "cw-loft");
      check(loft, "screened loft step is absent");
      supportedRestore = surveyedOuterTread(world, phys, loft.probe);
      check(supportedRestore, "loft step collider is not the surveyed one");
    }
    if(arm && new URLSearchParams(location.search).get("rusticView")==="1"){
      releaseArm=guardDoorViews(arm,mounted.map(u=>u.probe),phys.capsule.radius());
    }
  } catch (e) {
    releaseArm?.();
    for (const { handle } of masks) handle.release();
    for (const { probe } of mounted) probe.release();
    throw e;
  }
  // Preserve native interaction priority, the same fixed step and actual collision controller.
  world.tick = function (p) {
    old.tick.call(this, p);
    for (const { probe } of mounted) probe.tick(p, step);
  };
  world.inside = function (p) {
    return old.inside.call(this, p) || mounted.some((m) => m.probe.inside(p));
  };
  world.interact = function (p) {
    const first = old.interact.call(this, p);
    if (first) return first;
    for (const { probe } of mounted) {
      const action = probe.interaction(p);
      if (action) return action;
    }
    return undefined;
  };
  if (supportedRestore) {
    const fit = supportedRestore;
    world.restore = function (location) {
      return fit(location, old.restore.call(this, location));
    };
  }
  live.set(world, mounted);
  const release = () => {
    if (live.get(world) !== mounted) return; // a retired slot cannot release its successor
    releaseArm?.();
    for (const { handle } of masks) handle.release();
    overlays.delete(world);
    live.delete(world);
    Object.assign(world, old);
    for (const { probe } of mounted) probe.release();
  };
  overlays.set(world, {
    release,
    inspect: () =>
      masks.map(({ id, handle }) => ({ id, tiles: handle.inspect() })),
  });
  return release;
}
