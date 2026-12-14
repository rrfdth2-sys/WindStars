// DEV trial only. Inspect actual post-follow camera and active geometry; never move a mesh or player.
import { Raycaster, Vector2 } from 'three';
import R from '@dimforge/rapier3d-compat';

export function capture(id) {
  const { camera, p, phys } = debug;
  const { probe } = lots.select(id), moving = probe.colliders.at(-1);
  const grid = [41, 23], limit = .7, ray = new Raycaster();
  const info = {
    camera: probe.toLocal(camera.position).toArray(),
    actor: probe.toLocal(p).toArray(), near: camera.near,
    actorVisible: camera.layers.isEnabled(1), door: probe.state().phase,
    doorCentre: probe.toLocal(p.clone().copy(moving.translation())).toArray(),
    inside: probe.inside(p), grounded: phys.grounded, grid, limit, visual: 0,
    contacts: 0, both: 0, nearest: null, maxDrift: 0,
    faces: {}, centre: null,
  };
  for (let i = 0; i < grid[0]; ++i) {
    for (let j = 0; j < grid[1]; ++j) {
      ray.setFromCamera(new Vector2((2*i+1)/grid[0]-1,1-(2*j+1)/grid[1]), camera);
      const { origin, direction } = ray.ray;
      const near = camera.near / -direction.clone().applyQuaternion(camera.quaternion.clone().invert()).z;
      ray.near = near;
      ray.far = limit;
      const hit = ray.intersectObject(probe.root, true)[0];
      const contact = moving.castRay(new R.Ray(origin,direction),limit,true);
      if (contact >= 0) ++info.contacts;
      if (i===20 && j===11) info.centre = { doorHit: contact, visual: hit?.distance ?? null };
      if (!hit) continue;
      const material = hit.object.material;
      const key = material?.name || '#'+material.color.getHexString();
      info.faces[key]=(info.faces[key]||0)+1;
      info.visual++;
      info.nearest = Math.min(info.nearest ?? limit, hit.distance);
      if (contact >= 0) {
        ++info.both;
        info.maxDrift=Math.max(info.maxDrift,Math.abs(contact-hit.distance));
      }
    }
  }
  return info;
}
