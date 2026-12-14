import { Vector3 } from "three";
import { holdTerrain, releaseTerrain } from "./hold-terrain";
// F04: compose already screened B and G trials, never author a second layout.
// Fail closed in the editor and the sealed private build. Never draw a missing home.
import type { Scene } from "three";
import { check, hash } from "../../src/core/protocol";
import type { WorldCore } from "../../src/world/world";
import { step, type Physics } from "../../src/physics";
import { height } from "../../src/land";
import {
  trialSettings,
  exteriorDistricts,
  districtAt,
} from "../../src/cartography/active";
import { bindGroundTrace } from "../../src/cartography/ground-trace";
import { mountRusticLots, homesOf, spanTrial } from "./rustic-lots";
import { mountGarden } from "./rural-cultivation";
import spec from "../examples/creekwind-layout.json";
import land from "../../checks/v01-f/e/layout.json";
import gardenPlan from "../../checks/v01-f/lots/garden-layout.json";

type Batch = Parameters<typeof mountGarden>[2] & {
  base: string;
  district: string;
};
type Survey = {
  center: string;
  fieldY: number;
  surfaceY: number;
  chunks: number;
};
type Garden = Awaited<ReturnType<typeof mountGarden>>;
const live = new WeakMap<
  WorldCore,
  { garden: Garden; stream: Survey[]; release: () => void }
>();
export const settlementOf = (world: WorldCore) => live.get(world);

async function readBlob(id: string, suffix: "json" | "png" | "glb") {
  check(/^[a-f0-9]{64}$/.test(id), "bad trial file ID");
  const response = await fetch(
    (__WS_PRIVATE_CREEK__ ? "./v01f/g/" : "/.studio-build/f04-private/") + id + "." + suffix,
    { credentials: "omit", mode: "same-origin", redirect: "error" },
  );
  check(response.ok, "missing G trial resource");
  const bytes = new Uint8Array(await response.arrayBuffer());
  check((await hash(bytes)) === id, "changed G trial resource");
  return bytes;
}

async function fieldInputs() {
  check(
    gardenPlan.sha256 ===
      "05f3667fc89c521396fcf5c731682adc222ecb340199fa4df7a42a099123bf58" &&
      gardenPlan.admission === "HOLD" &&
      gardenPlan.district === land.source.legacyDry &&
      gardenPlan.layout === land.source.recipeHash &&
      (await hash(JSON.stringify(spec))) === gardenPlan.layout,
    "changed reserve or recipe",
  );
  const batch: Batch = JSON.parse(
    new TextDecoder().decode(await readBlob(gardenPlan.sha256, "json")),
  );
  const reserve = spec.reserves.find(
    (r) => r.id === gardenPlan.reserve && r.role === "field",
  );
  check(
    batch.base === land.source.b24 &&
      reserve &&
      batch.district === spec.district &&
      batch.instances.length === gardenPlan.placed,
    "mismatched trial source",
  );
  for (const {
    instanceId,
    position: [x, , z],
  } of batch.instances) {
    check(
      instanceId.startsWith(batch.district + "/" + reserve.id + "-") &&
        Math.hypot(x - reserve.center[0], z - reserve.center[1]) <
          reserve.radius &&
        districtAt(x, z) === exteriorDistricts[0],
      "planting site not in accepted reserve",
    );
  }
  const blobs = new Map<string, "glb" | "png">();
  for (const model of Object.values(batch.models)) {
    const crop = model.local.asset_type.startsWith("crop_");
    check(!model.approved, "unexpected global asset");
    for (const k of ["lod0", "col", "lod1"] as const) {
      if (k === "lod1" && !crop) continue;
      const { sha256, textures } = model.lods[k];
      if (!sha256) {
        check(k === "col" && crop, "missing collision proxy");
        continue;
      }
      blobs.set(sha256, "glb");
      for (const t of textures) blobs.set(t, "png");
    }
  }
  check(blobs.size === 33, "bad G resource set");
  const files: Record<string, Uint8Array> = {};
  await Promise.all(
    [...blobs].map(async ([id, suffix]) => {
      files[id] = await readBlob(id, suffix);
    }),
  );
  return { batch, files, reserve };
}

export async function mountSettlement(
  scene: Scene,
  phys: Physics,
  world: WorldCore,
  shareGardenPixels = true,
  arm?: Parameters<typeof mountRusticLots>[3],
) {
  check(
    (__WS_PRIVATE_CREEK__ ? (!trialSettings && !!arm && shareGardenPixels) :
      import.meta.env.DEV && trialSettings) &&
      !live.has(world) &&
      exteriorDistricts.length === 1 &&
      (await hash(JSON.stringify(exteriorDistricts))) === spanTrial,
    "unreviewed terrain or duplicate host",
  );
  const { batch, files, reserve } = await fieldInputs();
  const undo = [await mountRusticLots(scene, phys, world, arm)];
  const release = () => {
    if (!undo.length) return;
    if (live.get(world)?.release === release) live.delete(world);
    while (undo.length) undo.pop()!();
  };
  try {
    const homes = homesOf(world);
    check(homes?.length === 2, "unmounted dwellings");
    for (const { probe, key } of homes) {
      const parts = (["foundation_plinth", "entry_step_0"] as const).map(
        (tag, i) => {
          const j = probe.anchors.collision_boxes.findIndex(
            (b) => b.tag === tag,
          );
          check(j >= 0, "missing entry footprint");
          return {
            role: i === 0 ? ("foundation" as const) : ("threshold" as const),
            bounds: probe.anchors.collision_boxes[j],
            collider: probe.colliders[j],
          };
        },
      );
      undo.push(
        bindGroundTrace(world, scene, phys.world, exteriorDistricts[0], {
          version: 1,
          id: key,
          root: probe.root,
          parts,
        }),
      );
    }
    // Ground-contact rays must hit the actual streamed Rapier patch, even
    // when starting back in the legacy region. Warm the normal 3x3 window
    // before restore, then return it to the body. No warp or fallback plane.
    const [x, z] = reserve.center,
      fieldY = height(x, z);
    const read = () => ({
      center: phys.center,
      fieldY,
      surfaceY: phys.surface(x, fieldY, z),
      chunks: phys.chunks.size,
    });
    const stream = [read()],
      prior = new Vector3().copy(phys.body.translation());
    let garden: Garden;
    try {
      if (__WS_NEAR_FIELD__) holdTerrain(phys, new Vector3(x, fieldY, z), arm!.player, prior);
      else phys.stream(new Vector3(x, fieldY, z));
      stream.push(read());
      check(
        Math.abs(stream[1].surfaceY - fieldY) < 0.002,
        "unstreamed garden collision",
      );
      garden = await mountGarden(
        scene,
        phys,
        batch,
        gardenPlan.anchors,
        files,
        height,
        shareGardenPixels,
      );
      undo.push(garden.remove);
    } finally {
      if (__WS_NEAR_FIELD__) releaseTerrain(phys, prior);
      else phys.stream(prior);
      stream.push(read());
    }
    const { tick, interact } = world;
    world.tick = function (p) {
      tick.call(this, p);
      garden.gate.tick(p, step);
    };
    world.interact = function (p) {
      return interact.call(this, p) ?? garden.gate.interaction(p);
    };
    undo.push(() => Object.assign(world, { tick, interact }));
    live.set(world, { garden, stream, release });
    return release;
  } catch (e) {
    release();
    throw e;
  }
}


// A live door or gate is never force-closed, discarded, or represented via a
// new save field. Keep that one resident set until the original pose recurs.
export function restorable(world: WorldCore, token: () => void) {
  const homes = homesOf(world), active = settlementOf(world);
  if (active?.release !== token || !homes || homes.length !== 2) return false;
  const gate = active.garden.gate.state();
  if (gate.phase !== 0 || gate.target !== 0) return false;
  return homes.every(({probe}) => {
    const door = probe.state();
    return door.phase === 0 && door.goal === 0;
  });
}
