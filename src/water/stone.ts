import * as T from "three";
import type { Physics } from "../physics";
import type { XYZ } from "../cartography/water/schema";
// Compiled scenery.glb node keys only, checked against E09 by verify-delivery.
// The development catalog and its stable IDs never enter the runtime. No
// arbitrary URL, and a missing resource is an explicit error, not a new mesh.
export const rockIds = [
  "Rock_Medium_1",
  "Rock_Medium_3",
] as const;
export function stoneBatch(
  collection: T.Object3D,
  root: T.Object3D,
  phys: Physics,
  id: (typeof rockIds)[number],
) {
  const model = collection.getObjectByName(id);
  if (!model) throw Error("缺少水域石材 " + id);
  model.updateWorldMatrix(true, true);
  const transform = new T.Matrix4().copy(model.matrixWorld).invert();
  const bounds = new T.Box3(),
    primitive: { part: T.Mesh; local: T.Matrix4 }[] = [];
  model.traverse((part) => {
    if (!(part instanceof T.Mesh)) return;
    const local = transform.clone().multiply(part.matrixWorld);
    part.geometry.computeBoundingBox();
    bounds.union(part.geometry.boundingBox!.clone().applyMatrix4(local));
    primitive.push({ part, local });
  });
  const extent = bounds.getSize(new T.Vector3()),
    origin = bounds.getCenter(new T.Vector3()).negate();
  const toUnit = new T.Matrix4()
    .makeScale(1 / extent.x, 1 / extent.y, 1 / extent.z)
    .multiply(new T.Matrix4().makeTranslation(...origin.toArray()));
  const pack: { m: T.Matrix4; tint: number }[] = [];
  return {
    at(p: XYZ, size: XYZ, yaw: number, solid = false, tint = 0xffffff) {
      pack.push({
        m: new T.Matrix4()
          .makeTranslation(...p)
          .multiply(new T.Matrix4().makeRotationY(yaw))
          .multiply(new T.Matrix4().makeScale(...size))
          .multiply(toUnit),
        tint,
      });
      if (solid) phys.box(...p, ...size, yaw);
    },
    finish() {
      if (!pack.length) return;
      for (const { part, local } of primitive) {
        const inst = new T.InstancedMesh(
          part.geometry,
          part.material,
          pack.length,
        );
        inst.name = "s4/stone/" + id;
        inst.castShadow = true;
        inst.receiveShadow = true;
        pack.forEach(({ m, tint }, i) => {
          inst.setMatrixAt(i, m.clone().multiply(local));
          inst.setColorAt(i, new T.Color(tint));
        });
        inst.computeBoundingSphere();
        root.add(inst);
      }
    },
  };
}
