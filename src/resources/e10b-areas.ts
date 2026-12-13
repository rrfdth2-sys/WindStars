import * as T from "three";
import type { District } from "../cartography/region";
import type { Feature } from "../cartography/layout";
import type { Physics } from "../physics";
import { artByKey, e10Placement } from "./e10b-approval";
import { ApprovedAssetPool } from "./e10b-loader";

type Lease = ReturnType<ApprovedAssetPool["lease"]>;
type Fixed = ReturnType<Physics["box"]>;
type Draw = { mesh: T.InstancedMesh; center: T.Vector3; radius: number; distance: number };
type Active = { group: T.Group; leases: Lease[]; fixed: Fixed[]; draws: Draw[] };
type Chapter = {
  id: string; features: Feature[]; need: T.Box3;
  active?: Active; promise?: Promise<void>; failed?: boolean;
};
const near = 43, far = 94;

/** Per compiled district; only assets with map instances are loaded. Add the
 * cluster and its exact physical proxies together; failures leave neither. */
export function approvedAreas(
  data: District[], scene: T.Scene, physics: Physics,
  paint: (group: T.Group) => void, notify: (msg: string) => void,
) {
  const chapters: Chapter[] = [];
  for (const district of data) {
    const features = district.features.filter(f => f.kind === "model" && artByKey(f.model!));
    if (!features.length) continue;
    const need = new T.Box3();
    for (const f of features) {
      const art = artByKey(f.model!)!, [x,y,z] = f.points[0];
      if (!e10Placement(art,f.scale,f.solid,f.points[0][3])) throw Error("Invalid compiled E10-B placement: "+f.id);
      need.expandByPoint(new T.Vector3(x,y,z));
    }
    chapters.push({ id: district.id, features, need });
  }
  const pool = chapters.length ? new ApprovedAssetPool() : undefined;
  function leave(ch: Chapter) {
    const a = ch.active;
    if (!a) return;
    a.group.removeFromParent();
    for (const d of a.draws) d.mesh.dispose();
    for (const col of a.fixed) {
      physics.noAutoClimb.delete(col.handle);
      physics.world.removeCollider(col, false);
    }
    for (const item of a.leases) item.release();
    physics.world.updateSceneQueries();
    ch.active = undefined;
  }
  function activate(ch: Chapter): Promise<void> {
    if (ch.active || ch.failed) return Promise.resolve();
    if (ch.promise) return ch.promise;
    const group = new T.Group(), fixed: Fixed[] = [], draws: Draw[] = [];
    const assets = new Map<string, Lease>();
    group.name = "approved-area/" + ch.id;
    for (const f of ch.features)
      if (!assets.has(f.model!)) assets.set(f.model!,pool!.lease(artByKey(f.model!)!));
    const load = async () => {
      try {
        const ready = new Map(await Promise.all([...assets.entries()].map(async ([key,l]) => [key, await l.mesh] as const)));
        const local = new T.Object3D(), temp = new T.Matrix4(), origin = new T.Vector3(), up = new T.Vector3(0,1,0);
        const cells = new Map<string,Feature[]>();
        for (const f of ch.features) {
          const [x,y,z] = f.points[0];
          const key = f.model!+"/"+Math.floor(x/16)+"/"+Math.floor(y/16)+"/"+Math.floor(z/16);
          const features = cells.get(key) ?? [];
          features.push(f); cells.set(key,features);
        }
        for (const [cell, features] of cells) {
          const id = features[0].model!, row = artByKey(id)!;
          const place = (f: Feature) => {
            const [x,y,z] = f.points[0];
            local.position.set(x,y,z);
            local.scale.setScalar(f.scale ?? 1);
            local.rotation.set(0,T.MathUtils.degToRad(f.yaw ?? 0),0);
            local.updateMatrix();
          };
          ready.get(id)!.traverse((body) => {
            if (!(body instanceof T.Mesh)) return;
            const mesh = new T.InstancedMesh(body.geometry,body.material,features.length);
            mesh.name = "approved/" + cell;
            for (let i=0;i<features.length;i++) {
              const f=features[i];
              place(f);
              mesh.setMatrixAt(i,temp.multiplyMatrices(local.matrix,body.matrixWorld));
              if (features.some(x => (x.tint ?? 0xffffff) !== 0xffffff))
                mesh.setColorAt(i,new T.Color(f.tint ?? 0xffffff));
            }
            mesh.castShadow=body.castShadow; mesh.receiveShadow=body.receiveShadow;
            mesh.computeBoundingSphere();
            group.add(mesh);
            const bound=mesh.boundingSphere!;
            draws.push({mesh,center:bound.center.clone(),radius:bound.radius,
                        distance:row.lod.mode==="cull"?row.lod.near:row.lod.far});
          });
          for (const f of features) {
            place(f);
            const scale = f.scale ?? 1, yaw = local.rotation.y;
            for (const col of row.colliders) {
              origin.fromArray(col.center).multiplyScalar(scale).applyAxisAngle(up,yaw).add(local.position);
              const [w,h,d] = col.size.map(v => v*scale);
              const collider = col.shape === "box"
                ? physics.box(origin.x,origin.y,origin.z,w,h,d,yaw)
                : physics.disc(origin.x,origin.y,origin.z,w/2,h/2);
              fixed.push(collider);
              physics.noAutoClimb.add(collider.handle);
            }
          }
        }
        paint(group);
        scene.add(group);
        physics.world.updateSceneQueries();
        ch.active={group,leases:[...assets.values()],fixed,draws};
      } catch (e) {
        for (const d of draws) d.mesh.dispose();
        for (const c of fixed) {
          physics.noAutoClimb.delete(c.handle);
          physics.world.removeCollider(c,false);
        }
        for (const l of assets.values()) l.release();
        physics.world.updateSceneQueries();
        ch.failed=true;
        notify("本区域新增陈设未加载，保留原始道路和物理");
        if (import.meta.env?.DEV) console.warn("Approved scenery", ch.id, e);
      } finally { ch.promise=undefined; }
    };
    ch.promise=load();
    return ch.promise;
  }
  return {
    async warm(point: T.Vector3) {
      await Promise.all(chapters.filter(ch => ch.need.distanceToPoint(point) <= near).map(activate));
    },
    update(p: T.Vector3, camera: T.Camera) {
      for (const ch of chapters) {
        const d=ch.need.distanceToPoint(p);
        if (d <= near) void activate(ch);
        else if (d >= far && ch.active) leave(ch);
        for (const r of ch.active?.draws ?? [])
          r.mesh.visible=r.center.distanceTo(camera.position)<r.radius+r.distance;
      }
    },
    memory() { return pool?.counts(); },
    stats() {
      return chapters.map(ch => ({id:ch.id, assets:new Set(ch.features.map(f=>f.model)).size,
        instances:ch.features.length, draws:ch.active?.draws.length ?? 0,
        fixed:ch.active?.fixed.length ?? 0, status:ch.active?"active":ch.promise?"loading":ch.failed?"failed":"unused"}));
    },
  };
}
