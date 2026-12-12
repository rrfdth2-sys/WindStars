import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
// Bake solid material colours into local vertex streams, retaining pivoted meshes and LODs.
export function batch(scene: T.Scene) {
  scene.updateMatrixWorld();
  const cells = new Map<
    string,
    T.Mesh<T.BufferGeometry, T.MeshStandardMaterial>[]
  >();
  scene.traverse((o) => {
    if (
      !(o instanceof T.Mesh) ||
      o instanceof T.InstancedMesh ||
      !(o.material instanceof T.MeshStandardMaterial) ||
      o.material.transparent ||
      o.material.vertexColors
    )
      return;
    let a = o.parent;
    while (a && a !== scene) {
      if (a.userData.dynamic || a instanceof T.LOD) return;
      a = a.parent;
    }
    const v = o.getWorldPosition(new T.Vector3()),
      k = [Math.floor(v.x / 48), Math.floor(v.z / 48)].join();
    if (!cells.has(k)) cells.set(k, []);
    cells.get(k)!.push(o as T.Mesh<T.BufferGeometry, T.MeshStandardMaterial>);
  });
  const palette = new T.MeshLambertMaterial({
    vertexColors: true,
    side: T.DoubleSide,
  });
  for (let meshes of cells.values()) {
    if (meshes.length < 2) continue;
    const chunks = meshes.map((m) => {
      const geo = (
        m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone()
      ).applyMatrix4(m.matrixWorld);
      const colors = new Float32Array(geo.attributes.position.count * 3);
      for (let i = 0; i < colors.length; i += 3)
        m.material.color.toArray(colors, i);
      geo.deleteAttribute("uv");
      geo.setAttribute("color", new T.BufferAttribute(colors, 3));
      return geo;
    });
    const m = new T.Mesh(mergeGeometries(chunks), palette);
    m.castShadow = m.receiveShadow = true;
    scene.add(m);
    meshes.forEach((o) => {
      o.removeFromParent();
      o.geometry.dispose();
    });
  }
}
