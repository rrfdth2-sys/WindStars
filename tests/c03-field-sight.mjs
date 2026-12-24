// Trial point coverage. A centred projected eye alone does not distinguish
// a clear shot from a character directly behind a beam or tree. Inspect the
// live, visible scene including instanced leaf meshes, not only Rapier solids.
export const tightViews = new Set(["gate", "prism", "lift", "spire"]);

export async function sight(page, key, phase) {
  const details = await page.evaluate(async () => {
    const { Raycaster, Vector3, Matrix4, Sphere, Mesh } =
      await import("/node_modules/three/build/three.module.js");
    const { scene, camera, hero } = debug;
    scene.updateMatrixWorld(true);
    camera.updateMatrixWorld(true);
    const cast = new Raycaster();
    cast.layers.mask = camera.layers.mask;
    const targets = ["eyes", "chest", "pelvis"].map((joint) => ({
      joint,
      point: hero.bone(joint).getWorldPosition(new Vector3()),
    }));
    // A lower bound on the distance to the mesh can discard whole
    // instances without assuming any fixed camera boom length.
    const far = Math.max(
      ...targets.map(({ point }) => point.distanceTo(camera.position)),
    );
    const sphere = new Sphere(),
      m = new Matrix4();
    const result = {};
    const props = [];
    const walk = (o) => {
      if (!o.visible || o === hero.root || o === hero.actor) return;
      if (
        o.isMesh &&
        !o.isSkinnedMesh &&
        camera.layers.test(o.layers) &&
        o.material?.visible !== false &&
        (!o.material?.transparent || o.material.opacity > 0.8)
      )
        props.push(o);
      for (const child of o.children) walk(child);
    };
    walk(scene);
    const nearby = [];
    for (const mesh of props) {
      const geo = mesh.geometry;
      if (!geo.boundingSphere) geo.computeBoundingSphere();
      if (mesh.isInstancedMesh) {
        if (!mesh.boundingSphere) mesh.computeBoundingSphere();
        if (
          sphere
            .copy(mesh.boundingSphere)
            .applyMatrix4(mesh.matrixWorld)
            .distanceToPoint(camera.position) > far
        )
          continue;
        for (let i = 0; i < mesh.count; i++) {
          mesh.getMatrixAt(i, m);
          m.premultiply(mesh.matrixWorld);
          if (
            sphere
              .copy(geo.boundingSphere)
              .applyMatrix4(m)
              .distanceToPoint(camera.position) > far
          )
            continue;
          const part = new Mesh(geo, mesh.material);
          part.matrixWorld.copy(m);
          part.name = mesh.name;
          nearby.push(part);
        }
      } else if (
        sphere
          .copy(geo.boundingSphere)
          .applyMatrix4(mesh.matrixWorld)
          .distanceToPoint(camera.position) <= far
      )
        nearby.push(mesh);
    }
    for (const { joint, point } of targets) {
      const uv = point.clone().project(camera);
      if (
        !camera.layers.isEnabled(1) ||
        !uv.toArray().every((v) => Math.abs(v) <= 1)
      ) {
        result[joint] = ["off camera", ...uv.toArray()];
        continue;
      }
      cast.far = camera.position.distanceTo(point) - 0.04;
      cast.set(camera.position, point.sub(camera.position).normalize());
      const hit = cast.intersectObjects(nearby, false)[0];
      if (hit) {
        result[joint] = [
          hit.object.name,
          hit.object.material.name,
          hit.object.geometry.type,
          +hit.distance.toFixed(2),
        ];
      }
    }
    return {
      from: camera.position.toArray().map((n) => +n.toFixed(2)),
      blocked: result,
    };
  });
  console.log("sight", key, phase, JSON.stringify(details));
  return !Object.keys(details.blocked).length;
}
