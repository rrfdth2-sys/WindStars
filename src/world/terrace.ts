import * as T from "three";
import { group, mesh, cyl, glow } from "../art";
import type { SkyData } from "../core/protocol";
import type { Physics } from "../physics";
export function terrace(
  scene: T.Scene,
  phys: Physics,
  hall: T.Group,
  a: SkyData,
  id: string,
) {
  const { x, y, z, r } = a,
    root = group(scene, x, y, z);
  root.name = id;
  cyl(root, 0x607289, 0, -1, 0, r, r * 0.82, 1.9, 64);
  cyl(root, 0x90bb7c, 0, -0.1, 0, r, r, 0.2, 64);
  phys.disc(x, y - 1, z, r, 1);
  const gold = new T.MeshBasicMaterial({ color: 0xffda84 });
  for (const radius of [r - 0.65, r - 0.92, 2.2])
    mesh(
      root,
      new T.TorusGeometry(radius, 0.045, 5, 80),
      gold,
      0,
      0.055,
      0,
    ).rotation.x = Math.PI / 2;
  for (let j = 0; j < 18; j++) {
    let t = (j * Math.PI) / 9,
      h = 3 + Math.sin(15 * t) ** 2 * 4;
    cyl(
      root,
      j % 2 ? 0x435066 : 0x52637b,
      Math.sin(t) * r * 0.61,
      -1 - h / 2,
      Math.cos(t) * r * 0.61,
      r * 0.31,
      0.09,
      h,
      6,
    );
  }
  if (a.hall) {
    const m = hall.clone();
    m.position.z = -r * 0.5;
    m.scale.setScalar(0.63);
    root.add(m);
    phys.box(x, y + 3, z - r * 0.5, 4.6, 6, 4.6);
  }

  const gem = group(root, 0, 1.35, 0);
  mesh(
    gem,
    new T.OctahedronGeometry(0.52),
    new T.MeshBasicMaterial({ color: 0x8fffff }),
  ).scale.y = 1.7;
  glow(gem, 0, 0, 0, 3, 0x62ffff);
  return gem;
}
