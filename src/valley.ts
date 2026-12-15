import * as T from "three";
import { bankMesh } from "./cartography/bank-span";
import { timberBend } from "./cartography/timber-bend";
import { riverPass, PI, cos, sin, rand, height, river, hypot } from "./land";
import { group, mesh, glow, cyl, blue, blur, V } from "./art";
import { Physics } from "./physics";
import { day } from "./sky";
export function valley(
  scene: T.Scene,
  physics: Physics,
  house: T.Group,
  far: T.Group,
  collection: T.Group,
) {
  const wood = 0x774f3f,
    stone = 0xc8bc9f;
  const box = (
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    c: number,
  ) => mesh(scene, new T.BoxGeometry(w, h, d), c, x, y, z);
  for (let [x, z, s, a] of [
    [30, 71, 1.11, -0.47],
    [43, 68, 1.38, -0.36],
    [49, 79, 0.87, -0.67],
    [29, 84, 0.74, 0.27],
    [89, 34, 0.93, 0.13],
    [117, -2, 0.82, -0.31],
    [-55, -65, 0.87, 1],
    [-69, -78, 1.2, 1.1],
    [-34, -81, 0.82, 1.52],
  ]) {
    const y = height(x, z),
      o = new T.LOD();
    o.addLevel(house.clone(), 0);
    o.addLevel(far.clone(), 30);
    o.scale.setScalar(s);
    o.position.set(x, y, z);
    o.rotation.y = a;
    o.traverse((m) => {
      if (m instanceof T.Mesh) m.castShadow = m.receiveShadow = true;
    });
    scene.add(o);
    physics.box(x, y + 3.97 * s, z, 7 * s, 8.25 * s, 7 * s, a);
    physics.box(x, y + 8.82 * s, z, 8 * s, 0.48 * s, 8 * s, a);
    physics.box(x, y + 9.7 * s, z, 4 * s, 1.3 * s, 4 * s, a);
    glow(o, 0, 2.2, 3.67, 4, 0xffbd58, 0.34);
  }
  for (let i = -6; i <= 6; i++)
    for (let j = -8; j <= 8; j++) {
      let x = 38 + i * 1.83 + (j % 2) * 0.91,
        z = 76 + j * 1.55;
      if (hypot(x - 38, z - 76) < 14.2)
        box(
          x,
          3.192,
          z,
          1.806,
          0.043,
          1.528,
          (j + i) % 3 ? 0xb4b6ab : 0xd4c7b1,
        );
    }
  for (let s of [-1, 1])
    box(38 + s * 2.68, 3.222, 78, 0.11, 0.019, 20, 0xd59a58);
  for (let s of [-1, 1]) {
    for (let i = 0; i < 5; i++) {
      let x = 38 + s * 3.2,
        z = 74 + i * 3,
        y = 3.23;
      cyl(scene, wood, x, y + 1.52, z, 0.064, 0.084, 3.1);
      const lamp = mesh(
        scene,
        new T.SphereGeometry(0.32, 16, 10),
        0xe53d2a,
        x,
        y + 2.71,
        z,
      );
      lamp.scale.y = 1.32;
      for (let t of [-1, 1])
        cyl(scene, 0xe49f3a, x, y + 2.71 + t * 0.358, z, 0.2, 0.2, 0.08, 12);
      cyl(scene, 0xb72422, x, y + 2.14, z, 0.068, 0.116, 0.39, 8);
      glow(scene, x, y + 2.71, z, 1.8, 0xff9744, 0.67);
    }
  }
  const rz = river(107);
  for (let j = -16; j <= 16; j++) {
    let z = rz + j,
      y = 4.19 + 1.41 * cos((j * PI) / 32);
    box(107, y - 0.41, z, 5, 0.82, 1.03, stone);
    physics.box(107, y - 0.44, z, 5, 0.88, 1.01);
    for (let s of [-1, 1]) {
      let x = 107 + s * 2.26;
      if (j % 2 === 0) box(x, y + 0.45, z, 0.32, 1.1, 0.32, stone);
      box(x, y + 0.86, z, 0.19, 0.21, 1.11, wood);
      if (j % 9 === 0) {
        box(x - s * 0.52, y - 4.4, z, 1.02, 8, 0.87, stone);
        physics.box(x - s * 0.52, y - 4.4, z, 1.02, 8, 0.87);
      }
    }
  }
  if(riverPass){
    const wood=timberBend(riverPass.deck,height);
    scene.add(bankMesh(riverPass.deck,wood));
    physics.shell(wood.positions,wood.indices,0,true);
  } else for (let j = 0; j < 58; j++) {
    let x = 133 + j * 1.23,
      z = river(x) + 9,
      y = 4.3 + j * 0.233;
    box(x, y - 0.14, z, 1.26, 0.28, 3.6, wood);
    physics.box(x, y - 0.14, z, 1.26, 0.28, 3.6);
    if (j % 3 === 0) box(x, y - 3, z - 1.55, 0.21, 8.1, 0.23, wood);
    box(x, y + 0.92, z - 1.55, 1.29, 0.13, 0.13, wood);
  }
  // Forest arch and a gate released by starlight.
  const gy = height(-144, -24);
  for (let s of [-1, 1]) {
    box(-144 + 3 * s, gy + 2, -24, 1.17, 7.5, 1.4, stone);
    physics.box(-144 + 3 * s, gy + 2, -24, 1.17, 7.5, 1.4);
    for (let k = 0; k < 3; k++)
      mesh(
        scene,
        new T.OctahedronGeometry(0.32),
        blue,
        -144 + 3 * s,
        gy + 1 + k,
        -23.26,
      );
  }
  box(-144, gy + 5.74, -24, 8.57, 0.82, 2, stone);
  const gate = group(scene, -144, gy, -24);
  gate.userData.dynamic = true;
  mesh(gate, new T.BoxGeometry(5, 7, 0.58), 0x375670, 0, 1.83, 0);
  for (let r of [1.36, 1.65])
    mesh(gate, new T.TorusGeometry(r, 0.036, 6, 48), blue, 0, 2.62, 0.33);
  // A celestial dial travels with the existing sliding door, while the
  // stationary frame stays outside the opening and the walking capsule.
  const brass = 0xe4b961,
    slate = 0x39405c;
  const dial = group(gate, 0, 2.62, 0.39);
  for (let j = 0; j < 12; j++) {
    const a = (j * PI) / 6;
    const tip = mesh(
      dial,
      new T.OctahedronGeometry(0.17),
      j % 3 ? brass : blue,
      1.52 * sin(a),
      1.52 * cos(a),
      0,
    );
    tip.scale.set(0.52, j % 3 ? 1.04 : 2.4, 0.59);
    tip.rotation.z = -a;
  }
  mesh(dial, new T.TorusGeometry(0.84, 0.068, 8, 48, 4.89), brass).rotation.z =
    0.54;
  for (let side of [-1, 1]) {
    const X = -144 + side * 3;
    for (let h of [0.22, 0.57, 4.65, 5.02]) {
      box(X, gy + h, -23.88, 1.51, 0.27, 1.75, slate);
      box(X, gy + h + 0.13, -23.88, 1.55, 0.05, 1.78, brass);
    }
    for (let dx of [-0.39, 0.39])
      box(X + dx, gy + 2.59, -23.28, 0.087, 4, 0.11, brass);
    for (let i = 0; i < 4; i++) {
      box(
        -144 + side * (1.16 + i * 0.815),
        gy + 6.16 + i * i * 0.039,
        -24,
        2.43,
        0.32,
        2.23,
        0x216267,
      ).rotation.z = side * 0.088 * i;
    }
    for (let i = -4; i <= 4; i += 2) {
      const z = i - 30;
      box(-144 + side * 2.44, gy + 2.43, z, 0.18, 4.86, 0.32, 0x31455d);
      box(
        -144 + side * 2.35,
        gy + 3.97,
        z,
        0.13,
        1.86,
        0.25,
        brass,
      ).rotation.z = side * 0.69;
      box(-144 + side * 2.37, gy + 0.43, z, 0.34, 0.92, 0.51, 0x607383);
      box(-144 + side * 2.37, gy + 0.84, z, 0.36, 0.09, 0.54, brass);
    }
    for (let j = 0; j < 4; j++) {
      const r = collection.getObjectByName("Prop_Vine1")!.clone();
      r.position.set(-144 + side * (1.63 + j * 0.49), gy + 6.32, -22.87);
      r.scale.setScalar(0.39 + 0.22 * j);
      scene.add(r);
    }
  }
  for (let z = -34; z <= -26; z += 2)
    box(-144, gy + 4.66, z, 4.86, 0.24, 0.36, 0x3a4860);
  box(-144, gy + 5.35, -22.96, 8.62, 0.096, 0.15, brass);
  mesh(
    scene,
    new T.TorusGeometry(0.64, 0.075, 6, 48),
    brass,
    -144,
    gy + 5.81,
    -22.76,
  );
  mesh(scene, new T.OctahedronGeometry(0.35), blue, -144, gy + 5.81, -22.75);
  glow(scene, -144, gy + 5.81, -22.64, 2, 0x78fafb);
  const door = physics.box(-144, gy + 1.83, -24, 5, 7, 0.58);
  const tunnel = group(scene, -144, gy, -30);
  for (let s of [-1, 1]) {
    mesh(tunnel, new T.BoxGeometry(1.2, 6, 14), 0x535669, 3.1 * s, 2, 0);
    physics.box(-144 + s * 3.1, gy + 2, -30, 1.2, 6, 14);
    for (let i = -5; i <= 5; i += 2) {
      mesh(tunnel, new T.OctahedronGeometry(0.39), blue, 2.44 * s, 1.65, i);
      glow(tunnel, s * 2.2, 1.72, i, 2.4, 0x83ffe6);
    }
  }
  mesh(tunnel, new T.BoxGeometry(7, 1, 14), 0x59697a, 0, 5.28, 0);
  physics.box(-144, gy + 5.28, -30, 7, 1, 14);
  let open = false;
  // Interactive props stay in the physical world while their simulation sleeps.
  for (let [x, z] of [
    [6, 110],
    [-13, 97],
    [37, 79],
    [39, 70],
    [106, 34],
    [-139, -18],
  ]) {
    for (let k = 0; k < 3; k++) {
      let o = group(scene, x + k * 1.36, height(x + k * 1.36, z) + 0.93, z);
      o.userData.dynamic = true;
      if (k === 0) {
        const crate = collection.getObjectByName("Prop_Crate")!.clone();
        crate.position.y = -0.46;
        crate.scale.setScalar(0.86);
        crate.castShadow = crate.receiveShadow = true;
        o.add(crate);
      } else if (k === 1) {
        cyl(o, 0x91593c, 0, 0, 0, 0.42, 0.42, 1.17, 16);
        for (let y of [-0.46, 0, 0.46])
          cyl(o, 0x3c4851, 0, y, 0, 0.44, 0.44, 0.083, 16);
      } else {
        const stone = collection.getObjectByName("Rock_Medium_1")!.clone();
        stone.position.y = -0.34;
        stone.scale.set(0.26, 0.38, 0.26);
        stone.castShadow = stone.receiveShadow = true;
        o.add(stone);
      }
      physics.addProp(o, k);
    }
  }
  const fauna: ((t: number) => void)[] = [];
  for (let i = 0; i < 38; i++) {
    let bird = i < 15,
      o = group(scene),
      a = i * 2.41;
    o.userData.dynamic = true;
    let left = mesh(
      o,
      new T.SphereGeometry(1, 9, 5),
      bird ? 0x294258 : i % 2 ? 0xffad51 : 0x86eeff,
    );
    let right = left.clone();
    o.add(right);
    for (let s of [-1, 1]) {
      let m = s === 1 ? left : right;
      m.scale.set(bird ? 0.62 : 0.069, 0.021, bird ? 0.17 : 0.056);
      m.position.x = s * m.scale.x * 0.85;
    }
    let x = bird ? 0 : sin(a) * 12,
      z = bird ? 0 : 105 + 8 * cos(a);
    fauna.push((t) => {
      o.position.set(
        x + sin(t * (bird ? 0.19 : 0.62) + a) * (bird ? 47 : 1.7),
        bird
          ? 24 + sin(a) * 9 + 2 * sin(t * 0.6 + a)
          : height(x, z) + 1.2 + 0.38 * sin(t * 3 + a),
        z + cos(t * (bird ? 0.19 : 0.62) + a) * (bird ? 39 : 1.7),
      );
      o.rotation.y = -t * (bird ? 0.19 : 0.62) - a;
      left.rotation.z = sin(a + t * (bird ? 4 : 24)) * 0.77;
      right.rotation.z = -left.rotation.z;
    });
  }
  for (let i = 0; i < 6; i++) {
    let rabbit = group(scene);
    rabbit.userData.dynamic = true;
    function oval(
      x: number,
      y: number,
      z: number,
      r: number,
      h: number,
      d: number,
      c = 0xf8ebd5,
    ) {
      let o = mesh(rabbit, new T.SphereGeometry(1, 12, 9), c, x, y, z);
      o.scale.set(r, h, d);
    }
    oval(0, 0.19, 0.05, 0.21, 0.19, 0.324);
    oval(0, 0.32, -0.193, 0.172, 0.162, 0.16);
    for (let s of [-1, 1]) {
      oval(s * 0.074, 0.523, -0.166, 0.052, 0.191, 0.059);
      oval(s * 0.086, 0.35, -0.33, 0.021, 0.027, 0.021, 0x302232);
      oval(s * 0.126, 0.069, 0.036, 0.09, 0.06, 0.195);
    }
    const x = i < 3 ? 9 + i * 2 : -151 + i,
      z = i < 3 ? 102 - i : -5 + i;
    fauna.push((t) => {
      let f = t * 0.72 + i,
        u = x + 2 * cos(f),
        v = z + 2 * sin(f);
      rabbit.position.set(u, height(u, v) + Math.max(0, sin(f * 9)) * 0.23, v);
      rabbit.rotation.y = PI - f;
    });
  }
  // Dappled sun shafts.
  let rays = [];
  for (let j = 0; j < 19; j++) {
    let x = -154 + rand() * 26,
      z = -30 + rand() * 32;
    let o = mesh(
      scene,
      new T.ConeGeometry(1.41, 12, 14, 1, true),
      new T.MeshBasicMaterial({
        color: 0xfff1b4,
        transparent: true,
        opacity: 0.053,
        blending: T.AdditiveBlending,
        depthWrite: false,
      }),
      x,
      height(x, z) + 4,
      z,
    );
    o.rotation.z = 0.4;
    o.castShadow = false;
    rays.push(o);
  }
  return {
    gate,
    get opened() {
      return open;
    },
    unlock() {
      if (!open) {
        open = true;
        physics.world.removeCollider(door, false);
      }
    },
    tick(t: number, dt: number) {
      if (open) gate.position.y = Math.max(gy - 7, gate.position.y - dt * 4);
      fauna.forEach((f) => f(t));
      for (let m of rays) m.visible = day.value > 0.48;
    },
  };
}
