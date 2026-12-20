import { instanced } from "./active";
import * as T from "three";
import { layout, type Feature } from "./layout";
import type { Physics } from "../physics";
import { terrace } from "../world/terrace";
import { glow, cyl, mesh, group } from "../art";

export function prefab(source: T.Object3D, f: Feature) {
  const obj = source.getObjectByName(f.model!)!.clone();
  obj.scale.setScalar(f.scale ?? 1);
  obj.rotation.y = T.MathUtils.degToRad(f.yaw ?? 0);
  obj.traverse((child) => {
    if (child instanceof T.Mesh) {
      // The world canopy shader expects instance matrices. Keep authored props independent.
      child.material = child.material.clone();
      child.castShadow = child.receiveShadow = true;
    }
  });
  return obj;
}
export function populate(
  scene: T.Scene,
  phys: Physics,
  hall: T.Group,
  collection: T.Group,
) {
  for (const f of layout.features) {
    const [x, y, z] = f.points[0];
    if (f.kind === "island") {
      terrace(
        scene,
        phys,
        hall,
        {
          kind: "sky-terrace",
          x,
          y,
          z,
          r: f.width ?? 9,
          hall: !["iris", "lookout"].includes(f.id),
        },
        f.id,
      );
    } else if (f.kind === "model") {
      if (instanced.has(f.id)) continue;
      const model = prefab(collection, f);
      model.position.set(x, y, z);
      scene.add(model);
      if (f.solid) {
        const size = new T.Vector3(),
          center = new T.Vector3();
        const b = new T.Box3().setFromObject(model);
        b.getSize(size);
        b.getCenter(center);
        if (/Tree|Pine/.test(f.model!))
          phys.disc(
            x,
            y + size.y * 0.35,
            z,
            0.35 * (f.scale ?? 1),
            size.y * 0.35,
          );
        else phys.box(center.x, center.y, center.z, size.x, size.y, size.z);
      }
    } else if (f.kind === "mark") {
      const o = group(scene, x, y, z);
      cyl(o, 0x457488, 0, 0.08, 0, 0.54, 0.6, 0.16);
      for (const r of [0.51, 0.61])
        mesh(o, new T.TorusGeometry(r, 0.023, 5, 40), 0xffc678, 0, 1.23, 0);
      mesh(
        o,
        new T.OctahedronGeometry(0.26),
        new T.MeshBasicMaterial({ color: 0x8fffff }),
        0,
        1.23,
        0,
      ).scale.y = 1.65;
      glow(o, 0, 1.23, 0, 2, 0x50ebff);
    }
  }
}
