// UI adapter only. No import from studio, storage write, physics step,
// destination computation or dispatch. Build on map open/host change, not
// every frame; gesture redraws reuse the snapshot via visibleAtlasItems().
import { check, identifier, type Layer } from "../core/protocol";
import { SITE_IDS } from "../core/save";
import { sites } from "../land";
import type { WorldCore } from "../world/world";
import { districts, withinWorld } from "./active";
import {
  districtAtlas,
  indexAtlas,
  waterAtlas,
  type AtlasItem,
  type AtlasSource,
} from "./atlas-catalog";
import { liveFoundations } from "./ground-trace";
import { stations } from "./stations";
import { diveSites, sitePrefix } from "./water/discovery";
import { pool, waters } from "./water/map";
export {
  visibleAtlasItems,
  type AtlasItem,
  type AtlasCatalog,
} from "./atlas-catalog";

// Existing Stations and later Forge transit stops supply the actual boarding
// anchor, not the vehicle centre. With no corresponding WorldCore marker
// such a stop is informational, never a new warp button or route.
export type AtlasStop = Pick<AtlasSource, "id" | "title" | "x" | "z" | "layer">;

export function atlasCatalog(
  world: WorldCore,
  open: readonly number[],
  siteLayers: readonly Layer[],
  otherStops: readonly AtlasStop[] = [],
) {
  const pins: AtlasSource[] = [
    ...districtAtlas(districts),
    ...waterAtlas(waters, districts),
  ];
  const controls = new Map<string, NonNullable<AtlasItem["travel"]>>();
  const add = (p: AtlasSource, buttonId: string, unlocked: boolean) => {
    identifier(p.id);
    check(withinWorld(p.x, p.z), "星图锚点越界：" + p.id);
    pins.push(p);
    controls.set(p.id, { buttonId, unlocked });
  };
  check(
    sites.length === SITE_IDS.length && sites.length === siteLayers.length,
    "历史观景点索引不匹配",
  );
  sites.forEach(([title, x, z], i) => {
    add(
      { kind: "site", id: SITE_IDS[i], title, x, z, layer: siteLayers[i] },
      "site-" + i,
      open.includes(i) && world.save.unlocked.includes(SITE_IDS[i]),
    );
  });
  for (const d of districts)
    for (const f of liveFoundations(world, d)) {
      pins.push({
        id: "atlas/" + d.id + "/foundation/" + f.id,
        title: "房屋",
        kind: "building",
        layer: "L0",
        x: f.x,
        z: f.z,
      });
    }
  const stops = new Map<string, AtlasStop>();
  for (const s of [...stations, ...otherStops]) {
    check(
      !stops.has(s.id) && withinWorld(s.x, s.z),
      "无效或重复的交通站点：" + s.id,
    );
    stops.set(s.id, s);
  }
  for (const { id, title, at, layer } of world.markers) {
    const { x, z } = at,
      stop = stops.get(id),
      submerged = id.startsWith(sitePrefix);
    check(Number.isFinite(at.y), "无效的锚点高度：" + id);
    if (stop) {
      check(
        stop.layer === layer && stop.x === x && stop.z === z,
        "站点与宿主位置不符：" + id,
      );
      stops.delete(id);
    }
    if (submerged) {
      const site = diveSites.find((d) => d.key === id);
      if (
        !site ||
        site.layer !== layer ||
        site.at[0] !== x ||
        site.at[1] !== at.y ||
        site.at[2] !== z ||
        pool(at)?.body.id !== site.body
      )
        continue;
    }
    add(
      {
        id,
        title,
        x,
        z,
        layer,
        kind: submerged ? "dive" : stop ? "station" : "marker",
      },
      id,
      world.save.visits.includes(id),
    );
  }
  for (const { id, title, x, z, layer } of stops.values())
    pins.push({ id, title, x, z, layer, kind: "station" });
  for (const {
    id,
    title,
    at: { x, z },
    layer,
    region,
  } of world.points) {
    // The loaded, enabled package register is the existing authority. Never
    // enumerate world.origins (which includes inactive or non-visit points).
    check(
      region.entryId === id && region.layer === layer,
      "无效的区域入口：" + id,
    );
    add({ id, title, x, z, layer, kind: "entry" }, id, true);
  }
  return indexAtlas(pins, controls);
}

// Re-resolve on activation. Even a genuine but stale atlas item must fail after
// a layer switch, changed anchor, revoked visit or removal of a content pack.
// The caller still requires an enabled destination in the *current* list;
// the old handlers own all travel, WorldCore.restore and save safeguards.
export function resolveAtlasTravel(
  world: WorldCore,
  open: readonly number[],
  siteLayers: readonly Layer[],
  layer: Layer,
  item: AtlasItem,
  otherStops: readonly AtlasStop[] = [],
): string | undefined {
  if (!item.travel?.unlocked || item.layer !== layer) return;
  const live = atlasCatalog(world, open, siteLayers, otherStops).items.find(
    (p) => p.id === item.id,
  );
  if (
    live?.travel?.unlocked &&
    live.travel.buttonId === item.travel.buttonId &&
    live.kind === item.kind &&
    live.layer === layer &&
    live.x === item.x &&
    live.z === item.z
  )
    return live.travel.buttonId;
}
