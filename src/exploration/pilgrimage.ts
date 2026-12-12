import type { Vector3 } from "three";
import { height } from "../land";
import { record, type Save } from "../core/save";
import type { WorldCore } from "../world/world";
import {
  discoverNearby,
  newExploration,
  type Catalog,
  type Site,
} from "./exploration";

// Positions are world-space here. Only stable IDs are stored in SaveBook.visits.
const stops = [
  [
    "quay",
    "流灯茶棚",
    39.45,
    3.25,
    85,
    3.2,
    "沿湖向西飞，循银月林的萤火找月门",
  ],
  ["moon", "银月门", -144, 8.3, -20, 5, "靠近月门交互，穿过林间石廊"],
  [
    "grove",
    "幽蓝花径",
    -144,
    height(-144, -34),
    -34,
    3,
    "走出石廊，向东北飞至 40 米高的浮岛",
  ],
  ["wind", "渡风台", -72, 40, -86, 6, "借龙翼向东越过湖湾，飞向星落山峰"],
  [
    "summit",
    "星落山巅",
    130,
    height(130, -142),
    -142,
    7,
    "向正北升至 105 米，飞抵小岛后俯冲落地",
  ],
  ["pier", "云栈渡口", 130, 100, -208, 5, "沿悬桥向北走，抵达金色星仪"],
  ["orrery", "天弦星庭", 130, 100, -233, 4, "循星之旅完成，星庭传送已点亮"],
] as const;
export function pilgrimage(world: WorldCore, save: Save, point: Vector3) {
  const sites = stops.map(([key, name, x, y, z, radius, hint]) => {
    const p = point.clone().set(x, y, z);
    const site: Site = {
      id: "windstars.base.trail." + key,
      name,
      kind: "landmark",
      radius,
      at: { region: world.identify(p), layer: world.layer(p), xyz: [x, y, z] },
    };
    return { ...site, x, y, z, hint };
  });
  const catalog: Catalog = { id: "windstars.base.trail", sites };
  const discovered = sites
    .filter((s) => save.visits.includes(s.id))
    .map((s) => s.id);
  let state = {
    ...newExploration(catalog),
    discovered,
    revision: discovered.length,
  } as ReturnType<typeof newExploration>;
  const seen = (site: Site) => save.visits.includes(site.id);
  return {
    sites,
    seen,
    get next() {
      return sites.find((s) => !seen(s));
    },
    get count() {
      return state.discovered.length;
    },
    visit(p: Vector3) {
      // Cheap broad phase before F02 validates region, layer and 3D distance.
      if (
        !sites.some(
          (s) =>
            Math.abs(s.x - p.x) <= s.radius &&
            Math.abs(s.z - p.z) <= s.radius &&
            !seen(s),
        )
      )
        return;
      const result = discoverNearby(catalog, state, {
        region: world.identify(p),
        layer: world.layer(p),
        xyz: [p.x, p.y, p.z],
      });
      if (!result.ok || !result.value.changed) return;
      state = result.value.state;
      return sites.find(
        (s) => state.discovered.includes(s.id) && record(save.visits, s.id),
      );
    },
  };
}
export type Pilgrimage = ReturnType<typeof pilgrimage>;
