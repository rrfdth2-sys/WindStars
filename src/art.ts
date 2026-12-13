import * as T from "three";
import { PI, sin, cos, rand, height, islands, sites, ground } from "./land";
import { blockers } from "./nature";
import { time } from "./sky";
export const V = T.Vector3;
export function group(parent: T.Object3D, x = 0, y = 0, z = 0) {
  let o = new T.Group();
  o.position.set(x, y, z);
  parent.add(o);
  return o;
}
const mats = new Map<number, T.Material>();
export function mesh(
  o: T.Object3D,
  g: T.BufferGeometry,
  c: number | T.Material,
  x = 0,
  y = 0,
  z = 0,
) {
  if (typeof c === "number" && !mats.has(c))
    mats.set(c, new T.MeshStandardMaterial({ color: c, side: T.DoubleSide }));
  let m = new T.Mesh(g, typeof c === "number" ? mats.get(c)! : c);
  o.add(m);
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}
export function cyl(
  o: T.Object3D,
  c: number | T.Material,
  x: number,
  y: number,
  z: number,
  a: number,
  b: number,
  h: number,
  n = 24,
) {
  return mesh(o, new T.CylinderGeometry(a, b, h, n), c, x, y, z);
}
export function ball(
  o: T.Object3D,
  c: number,
  x: number,
  y: number,
  z: number,
  a: number,
  b: number,
  d: number,
) {
  let m = mesh(o, new T.SphereGeometry(1, 20, 14), c, x, y, z);
  m.scale.set(a, b, d);
  return m;
}
export function line(
  o: T.Object3D,
  c: number | T.Material,
  p: number[][],
  r: number,
) {
  return mesh(
    o,
    new T.TubeGeometry(
      new T.CatmullRomCurve3(p.map((v) => new V(...v))),
      16,
      r,
      7,
    ),
    c,
  );
}
export const blue = new T.MeshBasicMaterial({ color: 0x85ffff }),
  gold = new T.MeshBasicMaterial({ color: 0xffe490 });
const canvas = document.createElement("canvas");
canvas.width = canvas.height = 128;
let ctx = canvas.getContext("2d")!,
  gradient = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
gradient.addColorStop(0, "white");
gradient.addColorStop(0.22, "#ffffff88");
gradient.addColorStop(1, "#ffffff00");
ctx.fillStyle = gradient;
ctx.fillRect(0, 0, 128, 128);
export const blur = new T.CanvasTexture(canvas);
export function glow(
  o: T.Object3D,
  x: number,
  y: number,
  z: number,
  r: number,
  c: number,
  opacity = 0.8,
) {
  let m = new T.Sprite(
    new T.SpriteMaterial({
      map: blur,
      color: c,
      blending: T.AdditiveBlending,
      transparent: true,
      depthWrite: false,
      opacity,
    }),
  );
  m.scale.setScalar(r);
  m.position.set(x, y, z);
  o.add(m);
  return m;
}
export function monuments(scene: T.Scene) {
  const rotors: T.Group[] = [],
    gems: T.Mesh[] = [],
    stone = 0xd6d2ba,
    trim = 0x96826b;
  for (let [x, z, s] of [
    [-24, 85, 1.24],
    [73, 114, 0.83],
    [-118, -95, 1],
  ]) {
    let o = group(scene, x, height(x, z) - 1, z);
    o.scale.setScalar(s);
    o.rotation.y = 0.53;
    blockers.push([x, z, 3.2 * s, o.position.y - 3, o.position.y + 14 * s]);
    const oak = 0x653539,
      gold = 0xf3b861,
      tile = 0xa83634;
    // Tapering plaster drum, inset leaded lights and a suspended timber gallery.
    cyl(o, 0xffe9bf, 0, 6, 0, 2.05, 3.35, 13, 40);
    for (let h of [1, 2.46, 8.12, 9, 11.9, 12.45])
      cyl(o, oak, 0, h, 0, 3.49 - h * 0.1, 3.53 - h * 0.1, 0.24);
    for (let j = 0; j < 5; j++)
      for (let i = 0; i < 15; i++) {
        const a = ((i + j * 0.5) * 2 * PI) / 15,
          r = 3.47 - j * 0.05;
        mesh(
          o,
          new T.CylinderGeometry(r - 0.04, r, 0.46, 3, 1, true, a, 0.405),
          [0xa38c81, 0xb29783, 0x887878, 0xc6ac97][(j * 7 + i) % 4],
          0,
          0.25 + j * 0.48,
        );
      }
    cyl(o, oak, 0, 8.22, 0, 3.68, 3.48, 0.35, 16);
    for (const h of [8.38, 9.27])
      mesh(
        o,
        new T.CylinderGeometry(3.62, 3.62, 0.11, 16, 1, true),
        gold,
        0,
        h,
      );
    for (let i = 0; i < 16; i++) {
      const bay = group(o);
      bay.rotation.y = (i * PI) / 8;
      mesh(
        bay,
        new T.BoxGeometry(0.15, 4, 0.19),
        oak,
        0,
        10.3,
        2.39,
      ).rotation.x = -0.1;
      mesh(bay, new T.BoxGeometry(0.12, 1.05, 0.12), oak, 0, 8.86, 3.55);
      mesh(
        bay,
        new T.BoxGeometry(0.15, 1.64, 0.16),
        oak,
        0,
        7.47,
        3.04,
      ).rotation.x = 0.6;
      if (i % 2) continue;
      const light = group(bay, 0, 5.35, 2.8);
      light.rotation.x = -0.1;
      mesh(light, new T.BoxGeometry(0.98, 1.76, 0.21), oak);
      mesh(light, new T.BoxGeometry(0.73, 1.49, 0.23), 0x2c5364);
      for (const sign of [-1, 1]) {
        mesh(
          light,
          new T.BoxGeometry(0.33, 1.65, 0.13),
          0xb44c35,
          sign * 0.66,
          0,
          0.12,
        ).rotation.y = sign * 0.43;
        mesh(
          light,
          new T.BoxGeometry(1.23, 0.13, 0.42),
          0xb26b42,
          0,
          sign * 0.91,
          0.11,
        );
      }
      mesh(light, new T.BoxGeometry(0.064, 1.53, 0.11), gold, 0, 0, 0.13);
      mesh(light, new T.BoxGeometry(0.78, 0.065, 0.11), gold, 0, 0.16, 0.13);
    }
    for (let j = 0; j < 9; j++) {
      const roof = (n: number) => 0.16 + 3.2 * Math.pow(1 - n / 9, 1.48);
      cyl(
        o,
        j % 2 ? 0xbf4537 : tile,
        0,
        12.7 + 0.396 * j,
        0,
        roof(j + 1),
        roof(j) + 0.16,
        0.44,
        32,
      );
    }
    cyl(o, oak, 0, 12.48, 0, 3.37, 3.32, 0.19);
    cyl(o, gold, 0, 12.59, 0, 3.51, 3.49, 0.09);
    cyl(o, trim, 0, 16.75, 0, 0.03, 0.11, 2);
    ball(o, gold, 0, 16.28, 0, 0.36, 0.41, 0.36);
    // Bowed linen, taper-cut at the hub, with a double madder border.
    const rotor = group(o, 0, 10.4, 4.06);
    rotor.userData.dynamic = true;
    rotors.push(rotor);
    cyl(rotor, oak, 0, 0, -0.42, 0.61, 0.61, 2.38).rotation.x = PI / 2;
    cyl(rotor, gold, 0, 0, 0.78, 0.46, 0.46, 0.14).rotation.x = PI / 2;
    ball(rotor, 0x318e9d, 0, 0, 0.89, 0.27, 0.27, 0.16);
    for (let i = 0; i < 4; i++) {
      let arm = group(rotor);
      arm.rotation.z = (i * PI) / 2;
      mesh(arm, new T.BoxGeometry(0.21, 9, 0.23), oak, 0, 4.5, 0);
      const g = new T.PlaneGeometry(1, 1, 6, 32);
      const p = g.attributes.position,
        cols = [];
      for (let j = 0; j < p.count; j++) {
        const u = p.getX(j) + 0.5,
          v = p.getY(j) + 0.5;
        p.setXYZ(
          j,
          u * (0.85 + v * 1.04),
          2.14 + v * 6.58,
          0.28 * sin(u * PI) - u * 0.17 + 0.041 * sin(v * PI * 16),
        );
        cols.push(
          ...new T.Color(
            v > 0.92 || v === 0.875 || u === 1 ? tile : 0xfff4d2,
          ).toArray(),
        );
      }
      g.setAttribute("color", new T.Float32BufferAttribute(cols, 3));
      g.computeVertexNormals();
      mesh(
        arm,
        g,
        new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }),
      );
      for (let j = 0; j <= 8; j++) {
        const w = 1.06 + j * 0.13;
        mesh(
          arm,
          new T.BoxGeometry(w, 0.065, 0.09),
          0x915034,
          w * 0.5 - 0.07,
          2.14 + j * 0.823,
          -0.13,
        ).rotation.y = 0.094;
      }
    }
  }
  function pillar(o: T.Object3D, x: number, z: number, h: number) {
    cyl(o, stone, x, h / 2, z, 0.59, 0.74, h, 12);
    for (let t of [0.35, h - 0.55, h])
      cyl(o, trim, x, t, z, 0.98, 0.98, 0.44, 8);
    mesh(
      o,
      new T.OctahedronGeometry(0.42),
      blue,
      x,
      h - 0.99,
      z + 0.66,
    ).scale.set(0.46, 1.72, 0.21);
    blockers.push([
      o.position.x + x,
      o.position.z + z,
      0.83,
      o.position.y,
      o.position.y + h,
    ]);
  }
  for (let [x, z, y, r] of islands) {
    let o = group(scene, x, y, z);
    cyl(o, 0x73963e, 0, -0.32, 0, r, r, 0.64, 36);
    for (let j = 0; j < 10; j++) {
      let a = j * 2.4,
        h = r * (0.5 + 0.26 * cos(a * 2));
      let m = cyl(
        o,
        0x54617a,
        0.63 * r * cos(a),
        -0.55 * r - h / 2,
        0.63 * r * sin(a),
        r * 0.165,
        0.025,
        h,
        6,
      );
      m.rotation.z = -0.18 * cos(a);
    }
    cyl(o, 0x626b7e, 0, -0.64 * r - 0.45, 0, r, 0.09 * r, 1.28 * r, 15);
    for (let j = 0; j < 18; j++) {
      let a = j * 2.4;
      let m = mesh(
        o,
        new T.DodecahedronGeometry(1),
        0x697487,
        r * 0.81 * cos(a),
        -0.2 * r,
        r * 0.81 * sin(a),
      );
      m.scale.set(0.21 * r, (0.16 + 0.03 * sin(a)) * r, 0.24 * r);
      m.rotation.z = 0.26 * cos(a);
      m.rotation.x = -0.26 * sin(a);
    }
    for (let i = 0; i < 24; i++) {
      let a = i * 2.4,
        f = rand() * 0.51;
      let m = mesh(
        o,
        new T.DodecahedronGeometry(1, 1),
        i % 3 ? 0x56627b : 0x747b8c,
        cos(a) * r * f,
        -r * 1.03,
        sin(a) * r * f,
      );
      m.scale.set(0.42 * r, r * (0.76 - f * 0.67), 0.41 * r);
      m.rotation.y = a;
    }
    if (r >= 8) {
      for (let i = 0; i < 7; i++) {
        let a = (i * PI) / 5;
        pillar(
          o,
          cos(a) * r * 0.76,
          -sin(a) * r * 0.76,
          i === 2 || i === 3 ? 14 : 3 + rand() * 8,
        );
      }
      mesh(o, new T.BoxGeometry(r * 0.63, 1.2, 2), stone, 0, 14.62, -r * 0.723);
      for (let i = 0; i < 2; i++)
        mesh(
          o,
          new T.TorusGeometry(4 + i, 0.115, 8, 56),
          i ? trim : blue,
          0,
          7,
          -r * 0.66,
        );
      glow(o, 0, 7, -r * 0.66, 12, 0x65edff);
    }
  }
  let summit = group(scene, 130, height(130, -142), -142);
  cyl(summit, stone, 0, -1.45, 0, 8, 9, 3);
  for (let r of [2.5, 4.6, 5.1, 7.6])
    mesh(
      summit,
      new T.TorusGeometry(r, 0.055, 5, 72),
      gold,
      0,
      0.062,
      0,
    ).rotation.x = PI / 2;
  for (let j = 0; j < 12; j++) {
    let a = (j * PI) / 6;
    let m = mesh(
      summit,
      new T.OctahedronGeometry(0.33),
      blue,
      3.54 * cos(a),
      0.06,
      3.54 * sin(a),
    );
    m.scale.set(2, 0.12, 0.56);
    m.rotation.y = -a;
  }
  for (let i = 0; i < 6; i++)
    pillar(summit, cos((i * PI) / 3) * 6, sin((i * PI) / 3) * 6, 5);
  const fallMat = new T.ShaderMaterial({
    transparent: true,
    side: T.DoubleSide,
    uniforms: { time },
    vertexShader: `varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `uniform float time;varying vec2 v;void main(){float a=sin(v.x*150.+sin(v.y*25.+time*4.))+sin(v.y*34.+time*5.+v.x*76.);gl_FragColor=vec4(.51+.19*a,.89+.09*a,1.,.68+.12*a);}`,
  });
  cyl(scene, fallMat, 28, 18, 3.8, 1.95, 2.68, 36, 36);
  for (let i = 0; i < 24; i++)
    glow(
      scene,
      28 + rand() * 7 - 3.5,
      rand() * 2,
      2 + rand() * 4,
      5,
      0xcbffff,
      0.37,
    );
  const stream = group(scene, 28, 0, 6);
  for (let j = 0; j < 12; j++) {
    let a = (j * PI) / 6;
    let p = Array.from({ length: 10 }, (_, i) => [
      cos(a + i * 0.124) * 4,
      i * 0.59,
      sin(a + i * 0.124) * 4,
    ]);
    line(
      stream,
      new T.MeshBasicMaterial({
        color: 0xabffff,
        transparent: true,
        opacity: 0.54,
      }),
      p,
      0.045,
    ).position.y = j * 3.5;
  }
  const markers = sites.map(([, x, z], i) => {
    let o = group(
      scene,
      x + (i === 0 ? 6.3 : 3),
      i === 2 ? 36 : ground(x + (i === 0 ? 6.3 : 3), z),
      z,
    );
    for (let j = 0; j < 3; j++)
      cyl(
        o,
        j === 1 ? trim : stone,
        0,
        0.12 + j * 0.21,
        0,
        1.1 - j * 0.24,
        1.14 - j * 0.24,
        0.23,
        8,
      );
    let gem = mesh(o, new T.OctahedronGeometry(0.51), blue, 0, 1.7, 0);
    gem.scale.y = 1.9;
    gems.push(gem);
    mesh(o, new T.TorusGeometry(0.8, 0.04, 6, 32), gold, 0, 1.75, 0);
    glow(o, 0, 1.74, 0, 3, 0x66ffff);
    return o;
  });
  let windTurn = 0;
  return {
    markers,
    animate(t: number, windDt = 0) {
      windTurn += windDt * 2.4;
      stream.rotation.y = t;
      stream.position.y = (t * 3) % 6;
      rotors.forEach((o) => (o.rotation.z = t * 0.38 + 0.64 + windTurn));
      gems.forEach((m) => {
        m.rotation.y = t;
        m.position.y = 1.71 + 0.18 * sin(t * 2);
      });
    },
  };
}
