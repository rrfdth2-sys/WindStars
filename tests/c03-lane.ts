import * as T from "three";
export function lane(scene: T.Scene, phys: any) {
  const add = (
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    a = 0,
    color = 0x748693,
  ) => {
    const ob = new T.Mesh(
      new T.BoxGeometry(w, h, d),
      new T.MeshLambertMaterial({ color }),
    );
    ob.position.set(x, y, z);
    ob.rotation.x = a;
    scene.add(ob);
    const c = phys.box(x, y, z, w, h, d);
    if (a) c.setRotation(ob.quaternion);
  };
  add(0, 159.8, 8, 5, 0.4, 24);
  add(-7, 159.8, 8, 0.82, 0.4, 24);
  add(7, 160.71, 9.5, 4, 0.4, 9, 0.2);
  add(14, 159.8, 10, 4, 0.4, 10);
  for (let i = 0; i < 6; i++)
    add(
      14,
      160 + (i + 1) * 0.095,
      10 - i * 0.8,
      4,
      0.19 * (i + 1),
      0.8,
      0,
      i % 2 ? 0x988471 : 0xb6a58b,
    );
}
