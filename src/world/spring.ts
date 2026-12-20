import * as T from "three";
import { mesh, glow, group, cyl } from "../art";
import { mineX } from "./strata";
import { height, sin, cos } from "../land";
import { time } from "../sky";
import {
  springCenter,
  springDepth,
  springBank,
  crystal,
} from "../cartography/water/catalog";
import type { Physics } from "../physics";
import { mountCrystalSeep } from "./crystal-seep";

type Panel = (corners: number[][], color: number) => void;
const bend = (d: number) => springCenter(d) - mineX;
const level = springBank;
export function streamBed(panel: Panel) {
  // Replace only the gallery's floor panel. Both visual shell and Rapier
  // consume the resulting cross sections. Legacy offsets move at most 32 cm.
  const row = (d: number) => {
    const x = bend(d),
      t = springDepth(d);
    return [
      [-10, level, -d],
      [x - 1.65, level, -d],
      [x - 1, level - t, -d],
      [x + 1, level - t, -d],
      [x + 1.65, level, -d],
      [10, level, -d],
    ];
  };
  for (let d = 79; d < 103; d += 0.5) {
    const a = row(d),
      b = row(d + 0.5);
    for (let j = 0; j < 5; j++)
      panel(
        [a[j], a[j + 1], b[j + 1], b[j]],
        j === 0 || j === 4 ? 0x596983 : 0x226985,
      );
  }
}
export function spring(root: T.Group, phys: Physics) {
  const ribbon = new T.PlaneGeometry(1, 1, 1, 48);
  const p = ribbon.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const d = 91 - 24 * p.getY(i);
    p.setXYZ(i, bend(d) + p.getX(i) * crystal.width, crystal.points[0][1], -d);
  }

  const water = mesh(root, ribbon, flow(false));
  water.castShadow = false;
  const stockFall=new T.Group();stockFall.name="s4/crystal-spring-stock";
  root.add(stockFall);
  const revised=mountCrystalSeep(root,phys,flow(true),flow(false));
  stockFall.visible=!revised;
  const fall = mesh(
    stockFall,
    new T.PlaneGeometry(1.82, 10.62),
    flow(true),
    bend(81),
    -4.35,
    -81.7,
  );
  fall.castShadow = false;
  for (let i = 0; i < 6; i++)
    glow(
      stockFall,
      bend(81) + sin(i * 2.4) * 0.87,
      -9.65,
      -81.9 - i * 0.27,
      2.6,
      0x73fffe,
      0.57,
    );
  // One smooth collision surface under the slats, no gaps to catch the capsule.
  const x = bend(91);
  for (let i = -6; i <= 6; i++) {
    const y = level + 0.048 + 0.021 * cos(i * 0.48);
    mesh(
      root,
      new T.BoxGeometry(0.375, 0.12, 1.86),
      i % 3 ? 0x935548 : 0xba7856,
      x + i * 0.39,
      y,
      -91,
    );
  }
  phys.box(mineX + x, level + 0.035, -91, 5.07, 0.16, 1.86);
  const amber = new T.MeshBasicMaterial({ color: 0xffdc96 });
  for (let side of [-1, 1])
    for (let end of [-1, 1]) {
      const X = x + end * 2.14,
        Z = -91 + side * 0.84;
      cyl(root, 0x53354a, X, level + 0.32, Z, 0.095, 0.146, 0.84, 8);
      cyl(root, 0xf3bf65, X, level + 0.65, Z, 0.126, 0.126, 0.08, 8);
      cyl(root, amber, X, level + 0.823, Z, 0.073, 0.093, 0.163, 8);
      cyl(root, 0x553459, X, level + 0.955, Z, 0.034, 0.157, 0.119, 8);
      glow(root, X, level + 0.81, Z, 0.88, 0xffce76);
    }
}
// A second walkable surface above the old sloping rail bed. Its bottom
// follows the mine grade and tapers into the intact terrain to the north.
export function hillGate(root: T.Group, phys: Physics) {
  const vertices: number[] = [],
    colors: number[] = [],
    indices: number[] = [];
  function face(quad: number[][], c: number) {
    const i = vertices.length / 3;
    for (const v of quad) {
      vertices.push(...v);
      colors.push(...new T.Color(c).toArray());
    }
    indices.push(i, i + 1, i + 2);
    if (quad.length === 4) indices.push(i, i + 2, i + 3);
  }
  function section(d: number) {
    const k = Math.max(0, (55 - d) / 16);
    const crown = 8.3 + 5.47 * k;
    const base = 8.3 - (d - 38) * 0.5 + 4.68;
    return [
      [-3, 8.24],
      [-3, base],
      [3, base],
      [3, 8.24],
      [5.8, height(mineX + 5.8, -d) - 0.15],
      [3.1, crown - 0.55 * k],
      [1.65, crown + 0.06 * k * sin(d)],
      [0, crown + 0.35 * k],
      [-1.8, crown],
      [-3.1, crown - 0.55 * k],
      [-5.8, height(mineX - 5.8, -d) - 0.15],
    ].map(([x, y]) => [x, y, -d]);
  }
  const colorsByFace = [
    0x4e4662, 0x454266, 0x4f4966, 0x4f5367, 0x647565, 0x669454, 0x71af5f,
    0x638a55, 0x59754a, 0x657864, 0x4f5367,
  ];
  for (let d = 39; d < 56; d++) {
    const a = section(d),
      b = section(d + 1);
    for (let j = 0; j < a.length; j++) {
      const u = (j + 1) % a.length;
      face([a[j], b[j], b[u], a[u]], colorsByFace[j]);
    }
    if (d === 39 || d === 55) {
      const f = d === 39 ? a : b;
      face([f[1], f[2], f[5], f[9]], 0x51506b);
      if (d === 39) {
        face([f[9], f[5], f[6], f[8]], 0x6b756c);
        face([f[8], f[6], f[7]], 0x6b756c);
      }
      for (const [i, j, k, l] of [
        [0, 1, 9, 10],
        [3, 4, 5, 2],
      ])
        face([f[i], f[j], f[k], f[l]], 0x5c6c68);
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
  g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  g.setIndex(indices);
  g.computeVertexNormals();
  mesh(
    root,
    g,
    new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }),
  );
  phys.shell(vertices, indices, mineX);
  // Carved archivolt with a brass lunar keystone.
  const arc = group(root, 0, 10.32, -38.62);
  for (let j = 0; j < 17; j++) {
    const wedge = mesh(
      arc,
      new T.RingGeometry(2.13, 2.66, 5, 1, (j * Math.PI) / 17, 0.179),
      [0x576887, 0x697c89, 0x708496][j % 3],
    );
    wedge.position.z = 0.06;
  }
  for (const r of [2.14, 2.61])
    mesh(arc, new T.TorusGeometry(r, 0.046, 6, 48, Math.PI), 0xe7b464);
  const gem = mesh(
    arc,
    new T.OctahedronGeometry(0.38),
    new T.MeshBasicMaterial({ color: 0x83ffff }),
    0,
    2.36,
    0.21,
  );
  gem.scale.set(0.74, 1.5, 0.45);
  glow(arc, 0, 2.36, 0.47, 2.5, 0x6ce4ff);
  for (let s of [-1, 1]) {
    for (let j = 0; j < 6; j++)
      mesh(
        arc,
        new T.BoxGeometry(0.52, 0.363, 0.42),
        j % 2 ? 0x657690 : 0x50667f,
        s * 2.41,
        -0.18 - j * 0.38,
        0,
      );
  }
}

export function flow(fall: boolean) {
  return new T.ShaderMaterial({
    side: T.DoubleSide,
    transparent: true,
    depthWrite: false,
    uniforms: { clock: time, fall: { value: +fall } },
    vertexShader: `varying vec2 flowUV;void main(){flowUV=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec2 flowUV;uniform float clock,fall;
    void main(){
      float x=flowUV.x,y=flowUV.y;
      float v=y*mix(89.,14.,fall)+clock*mix(3.2,9.,fall);
      float f=sin(23.*x+sin(v*.37))+cos(v+4.*sin(6.*x+v*.17));
      float edge=smoothstep(.4,.5,abs(x-.5)+f*.027);
      float lace=smoothstep(1.15,1.84,f);
      float strands=sin(x*79.+.63*sin(v*.58))*.5+.5;
      vec3 col=mix(vec3(.01,.33,.51),vec3(.11,.83,.86),.5+.2*f);
      col+=vec3(.42,.49,.48)*(edge+.51*lace+fall*(.11+.6*strands));
      gl_FragColor=vec4(col,mix(.6+.3*lace,.31+.39*strands,fall));
    }`,
  });
}
