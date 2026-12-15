import * as T from "three";
import { mesh } from "../../src/art";
import { trace } from "../../src/cartography/paths";
import { ribbon } from "../../src/cartography/roads";
import { districtAt } from "../../src/cartography/active";
import type { District } from "../../src/cartography/region";
import type { Point } from "../../src/cartography/layout";
import type { XZ } from "../../src/cartography/exterior";
import { check } from "../../src/core/protocol";
import { height } from "../../src/land";
import type { Physics } from "../../src/physics";
import { roadNear } from "./exterior-siting";

// Existing terrain collision remains the only walking surface. The low
// ribbon is decorative, tightly draped, and connects the real lane to the tread.
export function mountCottageYard(
  scene: T.Scene,
  phys: Physics,
  collection: T.Group,
  area: District,
  id: string,
  road: string,
  to: (x: number, z: number) => XZ,
  yaw: number,
  width: number,
  tread: { min: number[]; max: number[] },
) {
  const porch = to((tread.min[0] + tread.max[0]) / 2, tread.max[2] + 0.025);
  const lane = roadNear(area.ways, ...porch);
  check(
    lane.id === road && lane.edge >= 2 && lane.edge < 6.5,
    "porch has no dry lane",
  );
  const [a, b] = [lane.x, lane.z];
  const point = (x: number, z: number): Point => [x, height(x, z), z, "L0"];
  const middle = point(
    0.57 * a + 0.43 * porch[0] + 0.2,
    0.57 * b + 0.43 * porch[1],
  );
  const points = trace([point(a, b), middle, point(...porch)], 0.28, 0.22);
  let maxGrade = 0;
  for (let i = 1; i < points.length; i++) {
    const p = points[i - 1],
      q = points[i];
    maxGrade = Math.max(
      maxGrade,
      Math.abs(height(q[0], q[2]) - height(p[0], p[2])) /
        Math.hypot(q[0] - p[0], q[2] - p[2]),
    );
  }
  check(maxGrade <= 0.22, "over-steep dry cottage spur");
  const fitsGround = (x: number, z: number, g: number) =>
    districtAt(x, z) === area && Math.abs(phys.surface(x, g, z) - g) < 0.002;
  const trail = ribbon(
    {
      id: id + "-porch",
      title: "石木小屋短径",
      kind: "path",
      width,
      color: 0xa58769,
      support: 0,
      drape: true,
      points,
    },
    (x, z) => height(x, z) - 0.038,
  );
  const undo: (() => void)[] = [() => trail.geometry.dispose()];
  const release = () => {
    while (undo.length) undo.pop()!();
  };
  try {
    for (const row of trail.sides)
      for (const [x, y, z] of row) {
        const g = height(x, z);
        check(
          fitsGround(x, z, g) && Math.abs(y - g - 0.017) < 0.00001,
          "detached cottage spur",
        );
      }
    // Soften both joins and the ragged edges of the same draped strip.
    // Shader only; no terrain cut, texture download or extra physical slab.
    const uv = points.flatMap((_, i) => [
      0,
      i / (points.length - 1),
      1,
      i / (points.length - 1),
    ]);
    trail.geometry.setAttribute(
      "cottageWalkUV",
      new T.Float32BufferAttribute(uv, 2),
    );
    const trailMat = new T.MeshStandardMaterial({
      color: 0xa58a6c,
      roughness: 0.96,
      side: T.DoubleSide,
      transparent: true,
      depthWrite: false,
    });
    trailMat.onBeforeCompile = (shader) => {
      shader.vertexShader =
        "attribute vec2 cottageWalkUV; varying vec2 cottageUV;\n" +
        shader.vertexShader.replace(
          "#include <begin_vertex>",
          "#include <begin_vertex>\ncottageUV = cottageWalkUV;",
        );
      shader.fragmentShader =
        "varying vec2 cottageUV;\n" +
        shader.fragmentShader.replace(
          "#include <color_fragment>",
          "#include <color_fragment>\n" +
            "float rim=min(cottageUV.x,1.-cottageUV.x)-.035*(sin(cottageUV.y*97.)+.6*sin(cottageUV.y*233.));\n" +
            "diffuseColor.a*=smoothstep(0.,.195,rim) * smoothstep(0.,.09,cottageUV.y);\n" +
            "diffuseColor.rgb*=.94+.05*sin(cottageUV.y*103.+sin(cottageUV.x*13.))+.032*sin(cottageUV.y*217.+cottageUV.x*17.);",
        );
    };
    const apron = mesh(scene, trail.geometry, trailMat);
    apron.name = id + "/dry-spur";
    apron.castShadow = false;
    undo.push(() => {
      apron.removeFromParent();
      trailMat.dispose();
    });

    // Exact E09-approved props in the native, already pinned scenery GLB.
    // Clones share immutable buffers; they do not own those source resources.
    for (const [name, lx, lz, offset] of [
      ["Prop_Crate", 1.68, 2.98, -0.22],
      ["Prop_WoodenFence_Single", -2.24, 3.3, 1.57],
    ] as const) {
      const asset = collection.getObjectByName(name);
      check(asset, "missing previously approved yard prop");
      const o = asset.clone();
      if (name === "Prop_Crate") o.scale.multiplyScalar(0.71);
      const [wx, wz] = to(lx, lz);
      o.position.set(wx, 0, wz);
      o.rotation.y = T.MathUtils.degToRad(yaw) + offset;
      const ext = new T.Box3().setFromObject(o),
        levels = [];
      for (const px of [ext.min.x, wx, ext.max.x])
        for (const pz of [ext.min.z, wz, ext.max.z]) {
          const g = height(px, pz);
          check(fitsGround(px, pz, g), "ungrounded cottage yard prop");
          levels.push(g);
        }
      check(
        Math.max(...levels) - Math.min(...levels) < 0.26,
        "yard item needs a different seat",
      );
      o.position.y = Math.min(...levels) - ext.min.y - 0.017;
      scene.add(o);
      undo.push(() => o.removeFromParent());
    }
    return release;
  } catch (e) {
    release();
    throw e;
  }
}
