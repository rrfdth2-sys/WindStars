// Private unsigned candidate. Reuse the Forge S101-derived exteriors without
// mounting a dwelling, room, portal, interaction, save identity, or content pack.
import R from "@dimforge/rapier3d-compat";
import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { V, mesh } from "../../src/art";
import { Resources } from "../../src/assets";
import { districtAt, exteriorDistricts } from "../../src/cartography/active";
import { edgeDistance, LEGACY_EDGE } from "../../src/cartography/exterior";
import { bindGroundTrace } from "../../src/cartography/ground-trace";
import { mountCottageYard } from "./rustic-yard";
import { mountRuralCourt } from "./rural-court";
import { check, hash } from "../../src/core/protocol";
import { height } from "../../src/land";
import { reserveMeadow } from "../../src/nature";
import type { Physics } from "../../src/physics";
import type { WorldCore } from "../../src/world/world";
import layout from "../../checks/v01-f/e/layout.json";
import spec from "../examples/creekwind-layout.json";
import { localXZ, roadNear } from "./exterior-siting";
import catalog from "./rustic-fronts.json";
import medievalAssembly from "./medieval-ridge-assembly.json";
import { waters } from "../../src/cartography/water/map";

type XYZ = [number, number, number];
type Bounds = { min: XYZ; max: XYZ };
const volume = (b: { min: number[]; max: number[] }): Bounds => {
  check(
    b.min.length === 3 &&
      b.max.length === 3 &&
      b.min.every(
        (n, i) =>
          Number.isFinite(n) && Number.isFinite(b.max[i]) && n < b.max[i],
      ),
    "invalid closed facade bounds",
  );
  return { min: b.min.slice() as XYZ, max: b.max.slice() as XYZ };
};

const yards = new WeakMap<T.Scene, T.Group>();
export function registerCottageYardKit(scene: T.Scene, collection: T.Group) {
  check(
    __WS_PRIVATE_FACADES__ && !yards.has(scene),
    "duplicate cottage yard kit",
  );
  yards.set(scene, collection);
}
export async function mountDecorativeFronts(
  scene: T.Scene,
  phys: Physics,
  world: WorldCore,
) {
  const collection = yards.get(scene);
  check(collection, "missing original yard asset collection");
  const area = exteriorDistricts[0];
  check(
    __WS_PRIVATE_FACADES__ &&
      __WS_PRIVATE_CREEK__ &&
      area?.id === spec.district,
    "isolated facade host only",
  );
  check(
    catalog.rows.length === 3 &&
      new Set(catalog.rows.map((q) => q.plot)).size === catalog.rows.length &&
      new Set(catalog.rows.map((q) => q.grammar)).size === catalog.rows.length,
    "ambiguous exterior lot",
  );
  const remove: (() => void)[] = [];
  const release = () => {
    if (!remove.length) return;
    while (remove.length) remove.pop()!();
    phys.world.updateSceneQueries();
  };
  const prior = new V().copy(phys.body.translation());
  try {
    for (const legacy of catalog.rows) {
      const medieval = __WS_PRIVATE_MEDIEVAL__ && legacy.plot === "cw-inn";
      const row = medieval
        ? { ...legacy, ...medievalAssembly.row }
        : legacy;
      const surveyed = layout.plots.find(
        (p) => p.id === row.plot && p.model === row.model,
      );
      const source = spec.plots.find((p) => p.id === row.plot);
      check(
        surveyed &&
          source?.model === row.model &&
          surveyed.x === source.center[0] &&
          surveyed.z === source.center[1] &&
          surveyed.yaw === source.yaw &&
          surveyed.bankSetbackM >= 9 &&
          surveyed.x - LEGACY_EDGE > 65,
        "unverified decorative lot",
      );
      const { x, anchorY, z, yaw } = surveyed;
      const to = localXZ([x, z], yaw);
      const min = new V().fromArray(row.limits.min),
        max = new V().fromArray(row.limits.max);
      const reach = Math.hypot(
        Math.max(-min.x, max.x),
        Math.max(-min.z, max.z),
      );
      check(
        roadNear(area.ways, x, z).edge > reach + 0.15,
        "facade reserve would obstruct a real path",
      );
      for (const lx of [min.x, max.x])
        for (const lz of [min.z, max.z]) {
          const [wx, wz] = to(lx, lz);
          check(
            districtAt(wx, wz) === area &&
              edgeDistance(area.exterior!.ring, wx, wz) > 1 &&
              roadNear(area.ways, wx, wz).edge > 1,
            "decorative shell overlaps access",
          );
        }
      const response = await fetch("./v01f/facades/" + row.visual.file, {
        mode: "same-origin",
        credentials: "omit",
        redirect: "error",
      });
      check(response.ok, "missing decorative facade");
      const bytes = await response.arrayBuffer();
      check(
        bytes.byteLength === row.visual.bytes &&
          (await hash(new Uint8Array(bytes))) === row.visual.sha256,
        "changed decorative facade",
      );
      const resources = new Resources();
      resources.manager.setURLModifier((uri) => {
        check(uri.startsWith("blob:"), "unexpected exterior dependency");
        return uri;
      });
      const g = await resources.gltf.parseAsync(bytes, "");
      const root = g.scene;
      const owned = new Set<T.Material | T.BufferGeometry | T.Texture>();
      const images = new Set<ImageBitmap>();
      const mats = new Map<string, T.MeshStandardMaterial>();
      remove.push(() => {
        root.removeFromParent();
        for (const a of owned) a.dispose();
        for (const image of images) image.close();
      });
      root.traverse((o) => {
        if (!(o instanceof T.Mesh)) return;
        check(
          o.material instanceof T.MeshStandardMaterial,
          "unknown facade material",
        );
        owned.add(o.material);
        owned.add(o.geometry);
        mats.set(o.material.name, o.material);
        for (const v of Object.values(o.material)) {
          if (!(v instanceof T.Texture)) continue;
          owned.add(v);
          if (
            typeof ImageBitmap !== "undefined" &&
            v.image instanceof ImageBitmap
          )
            images.add(v.image);
        }
        check(
          !o.material.transparent && (!o.material.map || o.material.map.image),
          "non-opaque or undecoded facade",
        );
        o.castShadow = o.receiveShadow = true;
      });
      check(
        root.userData.windstars_v01b?.lod === 1 &&
          root.userData.windstars_v01b?.asset_id === row.asset,
        "wrong pinned exterior source revision",
      );
      const bounds = new T.Box3().setFromObject(root);
      check(
        bounds.min.distanceTo(min) < 0.001 &&
          bounds.max.distanceTo(max) < 0.001,
        "facade envelope drift",
      );

      // Same metre field and Rapier surface. Seat the existing stone plinth
      // and single shallow tread, without moving the terrain or source roof.
      phys.stream(new V(x, anchorY, z));
      const base = volume(row.foundation),
        tread = volume(row.step);
      const annex = row.annex ? volume(row.annex) : null;
      if (annex) {
        check(annex.min[1] === base.min[1] && row.annexRoof, "invalid lean-to fit contract");
      }
      const original = base.min[1];
      // The lean-to walls stand on a distinct stone curb, not a box under
      // the full roof projection. Use the exact rendered plinth top.
      const annexBase: Bounds | null = annex
        ? { min: [...annex.min], max: [annex.max[0], base.max[1], annex.max[2]] }
        : null;

      const lowerEdge = (b: Bounds) => {
        let ground = Infinity;
        const nx = Math.ceil((b.max[0] - b.min[0]) / 0.25),
          nz = Math.ceil((b.max[2] - b.min[2]) / 0.25);
        for (let iz = 0; iz <= nz; iz++)
          for (let ix = 0; ix <= nx; ix++) {
            const [wx, wz] = to(
              T.MathUtils.lerp(b.min[0], b.max[0], ix / nx),
              T.MathUtils.lerp(b.min[2], b.max[2], iz / nz),
            );
            const y = height(wx, wz);
            check(
              districtAt(wx, wz) === area &&
                Math.abs(phys.surface(wx, y, wz) - y) < 0.002 &&
                (row.grammar === "ridge-stone-v1" || !waters.sample({ x: wx, y, z: wz })) &&
                y - anchorY <= b.max[1] - 0.0095,
              `unsupported or buried facade seat: ${row.plot} ${wx.toFixed(2)},${wz.toFixed(2)}`,
            );
            ground = Math.min(ground, y - anchorY);
          }
        return ground - 0.025;
      };
      const bottom = Math.min(original, lowerEdge(base), lowerEdge(tread), annexBase ? lowerEdge(annexBase) : Infinity);
      check(bottom >= -0.72 && bottom < base.max[1], "facade needs earthwork");
      base.min[1] = tread.min[1] = bottom;
      if (annexBase) annexBase.min[1] = bottom;
      remove.push(
        mountCottageYard(
          scene,
          phys,
          collection,
          area,
          row.plot,
          row.grammar,
          surveyed.to,
          to,
          yaw,
          row.paving,
          tread,
        ),
      );
      const roofVerts: number[] = [],
        roofIndices: number[] = [];
      const pt = new V();
      let sunk = 0,
        sourceTriangles = 0;
      const leanRoof = new T.Box3();
      let leanRoofFaces = 0;
      root.traverse((o) => {
        if (!(o instanceof T.Mesh)) return;
        const geo = o.geometry,
          attr = geo.getAttribute("position"),
          index = geo.index;
        check(
          index &&
            index.count % 3 === 0 &&
            o.position.lengthSq() < 1e-12 &&
            o.quaternion.equals(new T.Quaternion()) &&
            o.scale.equals(new V(1, 1, 1)),
          "stale authored facade transforms",
        );
        sourceTriangles += index.count / 3;
        if (o.material.name === "mat_stone_masonry") {
          for (let i = 0; i < attr.count; i++)
            if (Math.abs(attr.getY(i) - original) < 1e-5) {
              attr.setY(i, bottom);
              sunk++;
            }
          attr.needsUpdate = true;
          geo.computeBoundingBox();
          geo.computeBoundingSphere();
        }
        // Preserve actual slopes and eaves for airborne contact. Only upper
        // shell triangles; ground-level contact stays as small rotated cuboids.
        for (let i = 0; i < index.count; i += 3) {
          const ids = [index.getX(i), index.getX(i + 1), index.getX(i + 2)];
          const annexFace = row.annexRoof &&
            o.material.name === row.annexRoof.meshMaterial &&
            i / 3 >= row.annexRoof.start &&
            i / 3 < row.annexRoof.start + row.annexRoof.count;
          if (annexFace) {
            for (const n of ids) leanRoof.expandByPoint(pt.fromBufferAttribute(attr, n));
            leanRoofFaces++;
          }
          if (medieval
            ? !o.material.name.endsWith(":roof")
            : !annexFace && !ids.every((n) => attr.getY(n) >= row.eaveY - 0.36)) continue;
          const offset = roofVerts.length / 3;
          for (const n of ids) {
            pt.fromBufferAttribute(attr, n);
            roofVerts.push(pt.x, pt.y, pt.z);
          }
          roofIndices.push(offset, offset + 1, offset + 2);
        }
      });
      check(
        sunk === (medieval ? medievalAssembly.row.seatVertices : row.bottomVertices ?? 24) &&
          sourceTriangles === row.visual.triangles &&
          roofIndices.length === row.roofTriangles * 3,
        `unexpected S101 plinth/roof geometry for ${row.plot}: ${sunk}/${sourceTriangles}/${roofIndices.length / 3}`,
      );
      if (row.annexRoof) check(
        leanRoofFaces === row.annexRoof.count &&
        leanRoof.min.distanceTo(new V().fromArray(row.annexRoof.limits.min)) < .0001 &&
        leanRoof.max.distanceTo(new V().fromArray(row.annexRoof.limits.max)) < .0001,
        "disconnected annex roof source geometry",
      );
      if (!medieval) {
        const dark = mats.get("mat_wood_dark"),
          timber = mats.get(row.grammar === "bench-farm-v1" ? "mat_wood_dark" : "mat_wood_timber"),
          glass = mats.get("mat_glass_window");
        check(dark && timber && glass, "missing stock exterior material for " + row.grammar);
        glass.color.setHex(0x3f5662);
        glass.metalness = 0;
        glass.roughness = 0.8;
        glass.opacity = 1;

        // The doors are permanently closed. Retain the ridge finish; upper
        // trims follow the same grammar without adding retail/stable canopies.
        const trims = new Map<T.Material, T.BufferGeometry[]>();
        const accent = new T.MeshStandardMaterial({
          color:
            row.grammar === "bench-farm-v1"
              ? 0x90674a
              : row.grammar === "ridge-stone-v1"
                ? 0x867763
                : 0x997550,
          roughness: 0.92,
        });
        owned.add(accent);
        const panel = (
          mat: T.Material,
          x: number,
          y: number,
          z: number,
          w: number,
          h: number,
          t: number,
          angle = 0,
          rake = 0,
        ) => {
          const g = new T.BoxGeometry(w, h, t)
            .rotateZ(angle)
            .rotateX(rake)
            .translate(x, y, z);
          const list = trims.get(mat) ?? [];
          list.push(g);
          trims.set(mat, list);
        };
        const [halfW, halfD] = row.wallHalf,
          eave = row.eaveY,
          sill = base.max[1];
        for (const n of [-1, 1]) {
          const z = n * (halfD + 0.022);
          panel(accent, 0, eave - 0.106, z, halfW * 2, 0.155, 0.09);
          for (const side of [-1, 1]) {
            // Posts bear onto the real stone plinth and meet the rim beam.
            panel(
              accent,
              side * (halfW - 0.14),
              (sill + eave - 0.14) / 2,
              z,
              0.25,
              eave - sill - 0.14,
              0.095,
            );
          }
        }
        // Permanently boarded openings, no movable leaf, interior or prompt.
        for (const p of row.shutters.map(volume)) {
          const sign = Math.sign(p.min[2] + p.max[2]);
          const lx = (p.min[0] + p.max[0]) / 2;
          const face = (sign > 0 ? p.max[2] : p.min[2]) + sign * 0.003;
          const w = p.max[0] - p.min[0],
            h = p.max[1] - p.min[1];
          panel(
            timber,
            lx,
            p.min[1] + h / 2,
            face - sign * 0.021,
            w + 0.024,
            h + 0.03,
            0.055,
          );
          for (const dx of [-0.31, -0.1, 0.1, 0.31])
            panel(
              dark,
              lx + w * dx,
              p.min[1] + h / 2,
              face + sign * 0.011,
              0.029,
              h,
              0.025,
            );
          for (const dy of [0.39, 0.72])
            panel(
              accent,
              lx,
              p.min[1] + h * dy,
              face + sign * 0.027,
              w + 0.035,
              0.13,
              0.05,
            );
        }
        // Restore the near-view muntin missing from the lightweight S101 LOD.
        // Derive from the original opaque pane coordinates (12 triangles each).
        root.traverse((o) => {
          if (!(o instanceof T.Mesh) || o.material !== glass) return;
          const g = o.geometry,
            ids = g.index!;
          check(ids.count % 36 === 0, "unrecognized S101 pane");
          for (let i = 0; i < ids.count; i += 36) {
            const b = new T.Box3();
            for (let j = 0; j < 36; j++)
              b.expandByPoint(
                pt.fromBufferAttribute(
                  g.getAttribute("position"),
                  ids.getX(i + j),
                ),
              );
            const size = b.getSize(new V()),
              mid = b.getCenter(new V());
            if (size.z < size.x) {
              const depth = mid.z >= 0 ? b.max.z + 0.012 : b.min.z - 0.012;
              panel(accent, mid.x, mid.y, depth, 0.042, size.y + 0.02, 0.04);
              panel(accent, mid.x, mid.y, depth, size.x + 0.02, 0.038, 0.04);
            } else {
              const edge = mid.x >= 0 ? b.max.x + 0.012 : b.min.x - 0.012;
              panel(accent, edge, mid.y, mid.z, 0.04, size.y + 0.02, 0.042);
              panel(accent, edge, mid.y, mid.z, 0.04, 0.038, size.z + 0.02);
            }
          }
        });
        const trimCount = [...trims.values()].reduce(
          (n, rows) => n + rows.length,
          0,
        );
        check(trimCount <= 34, "decorative detail budget exceeded");
        for (const [m, parts] of trims) {
          const g = mergeGeometries(parts);
          for (const part of parts) part.dispose();
          check(g, "facade trim mismatch");
          mesh(root, g, m);
          owned.add(g);
        }

      }

      root.name = "facade:" + row.plot;
      root.position.set(x, anchorY, z);
      root.rotation.y = T.MathUtils.degToRad(yaw);
      const turned = root.quaternion;
      const add = (c: R.Collider) => {
        phys.nonClimbableDoors.add(c);
        remove.push(() => {
          phys.nonClimbableDoors.delete(c);
          phys.world.removeCollider(c, false);
        });
        return c;
      };
      const box = (b: Bounds) => {
        const p = new V().fromArray(b.min),
          q = new V().fromArray(b.max),
          size = q.clone().sub(p);
        const coord = p.lerp(q, 0.5).applyQuaternion(turned).add(root.position);
        return add(
          phys.box(
            coord.x,
            coord.y,
            coord.z,
            size.x,
            size.y,
            size.z,
            root.rotation.y,
          ),
        );
      };
      const foundation = box(base),
        step = box(tread);
      box({
        min: [
          -row.wallHalf[0] - 0.082,
          base.max[1] - 0.012,
          -row.wallHalf[1] - 0.082,
        ],
        max: [row.wallHalf[0] + 0.082, row.eaveY, row.wallHalf[1] + 0.082],
      });
      if (annex && annexBase) {
        box(annexBase);
        box({ min: [annex.min[0], annexBase.max[1] - .012, annex.min[2]], max: annex.max });
      }
      add(
        phys.world.createCollider(
          R.ColliderDesc.trimesh(
            new Float32Array(roofVerts),
            new Uint32Array(roofIndices),
            R.TriMeshFlags.FIX_INTERNAL_EDGES,
          )
            .setTranslation(x, anchorY, z)
            .setRotation(turned),
        ),
      );
      scene.add(root);
      phys.world.updateSceneQueries();
      remove.push(
        bindGroundTrace(world, scene, phys.world, area, {
          version: 1,
          id: row.plot,
          root,
          parts: [
            { role: "foundation", bounds: base, collider: foundation },
            { role: "threshold", bounds: tread, collider: step },
          ],
        }),
      );
      const meadowBox = new T.Box3(
        new V(...base.min),
        new V(...base.max),
      ).applyMatrix4(root.matrixWorld);
      const inverse = root.matrixWorld.clone().invert();
      remove.push(
        reserveMeadow(scene, {
          bounds: [
            meadowBox.min.x,
            meadowBox.min.z,
            meadowBox.max.x,
            meadowBox.max.z,
          ],
          contains(px, pz, py) {
            pt.set(px, py, pz).applyMatrix4(inverse);
            return (
              pt.x >= base.min[0] &&
              pt.x <= base.max[0] &&
              pt.z >= base.min[2] &&
              pt.z <= base.max[2] &&
              pt.y >= base.min[1] &&
              pt.y <= base.max[1]
            );
          },
        }).release,
      );
    }
    remove.push(mountRuralCourt(scene, phys, collection, area));
    if (__WS_PRIVATE_G15__)
      remove.push(await (await import("./g15-court-prop")).mountG15CourtProp(scene, phys, area));
    return release;
  } catch (e) {
    release();
    throw e;
  } finally {
    phys.stream(prior);
    phys.world.updateSceneQueries();
  }
}
