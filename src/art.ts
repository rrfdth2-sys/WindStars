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
    cyl(o, 0xffedc7, 0, 6, 0, 2.05, 3.35, 13);
    for (let h of [1, 2, 9, 11.9, 12.5])
      cyl(o, 0x673f31, 0, h, 0, 3.55 - h * 0.1, 3.55 - h * 0.1, 0.28);
    for (let i = 0; i < 10; i++) {
      let side = group(o);
      side.rotation.y = (i * PI) / 5;
      mesh(
        side,
        new T.BoxGeometry(0.16, 4, 0.14),
        0x774439,
        0,
        10.2,
        2.41,
      ).rotation.x = -0.09;
      mesh(side, new T.BoxGeometry(0.69, 1.38, 0.28), 0x3b4050, 0, 6, 2.78);
    }
    cyl(o, 0xc44b36, 0, 14.1, 0, 0.12, 3.25, 3.6);
    cyl(o, trim, 0, 16.46, 0, 0.06, 0.09, 1.56);
    let rotor = group(o, 0, 10.4, 3.54);
    rotor.userData.dynamic = true;
    rotors.push(rotor);
    cyl(rotor, 0x573b32, 0, 0, 0, 0.58, 0.58, 1.85).rotation.x = PI / 2;
    for (let i = 0; i < 4; i++) {
      let arm = group(rotor);
      arm.rotation.z = (i * PI) / 2;
      mesh(arm, new T.BoxGeometry(0.24, 8.9, 0.24), 0x60392e, 0, 4.5, 0);
      mesh(arm, new T.BoxGeometry(1.64, 6.5, 0.08), 0xffeeca, 0.85, 5.55, 0);
      for (let j = 0; j < 8; j++)
        mesh(
          arm,
          new T.BoxGeometry(1.86, 0.085, 0.14),
          0xad6041,
          0.81,
          2.34 + j * 0.86,
          0.045,
        );
      mesh(arm, new T.BoxGeometry(1.64, 0.67, 0.13), 0xc74226, 0.85, 7.69, 0);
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
